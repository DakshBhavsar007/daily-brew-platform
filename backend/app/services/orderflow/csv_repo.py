"""CSV loading, validation, and in-memory indexing for OrderFlow."""

from __future__ import annotations

import csv
from collections import defaultdict
from datetime import datetime
from pathlib import Path

from app.services.orderflow.models import (
    DataSource,
    OrderRecord,
    OrderStatus,
    TicketRecord,
)

VALID_STATUSES: frozenset[str] = frozenset(
    {"packed", "shipped", "delivered", "returned"}
)
DEFAULT_SUPPLIED_ORDER_IDS: frozenset[str] = frozenset(
    {"DB10231", "DB10232", "DB10233", "DB10234"}
)


class OrderFlowDataError(ValueError):
    """Raised when required CSV files cannot be read."""


def _parse_iso_datetime(value: str) -> datetime | None:
    cleaned = value.strip()
    if not cleaned:
        return None
    try:
        return datetime.fromisoformat(cleaned)
    except ValueError:
        return None


def _load_supplied_ids(supplied_orders_path: Path | None) -> frozenset[str]:
    if supplied_orders_path is None or not supplied_orders_path.exists():
        return DEFAULT_SUPPLIED_ORDER_IDS
    ids: set[str] = set()
    with supplied_orders_path.open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            oid = (row.get("order_id") or "").strip().upper()
            if oid:
                ids.add(oid)
    return frozenset(ids) if ids else DEFAULT_SUPPLIED_ORDER_IDS


def _load_shipment_events(
    shipments_path: Path | None,
    supplied_ids: frozenset[str],
) -> dict[str, datetime]:
    """Load generated shipment timestamps, ignoring any accidental supplied-row overrides."""
    if shipments_path is None or not shipments_path.exists():
        return {}
    shipments: dict[str, datetime] = {}
    with shipments_path.open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            oid = (row.get("order_id") or "").strip().upper()
            if not oid or oid in supplied_ids:
                continue
            dt = _parse_iso_datetime(row.get("shipped_at") or "")
            if dt is not None:
                shipments[oid] = dt
    return shipments


class OrderFlowRepository:
    """In-memory indexed view over OrderFlow CSV records."""

    def __init__(
        self,
        orders: list[OrderRecord],
        tickets: list[TicketRecord],
        *,
        skipped_order_rows: list[str] | None = None,
        skipped_ticket_rows: list[str] | None = None,
    ) -> None:
        self.all_orders_newest_first = sorted(
            orders,
            key=lambda o: (o.created_at, o.order_id),
            reverse=True,
        )
        self.all_tickets_newest_first = sorted(
            tickets,
            key=lambda t: (t.created_at, t.ticket_id),
            reverse=True,
        )
        self.skipped_order_rows = skipped_order_rows or []
        self.skipped_ticket_rows = skipped_ticket_rows or []

        self.orders_by_id: dict[str, OrderRecord] = {}
        self.orders_by_awb: dict[str, OrderRecord] = {}
        self.orders_by_phone: dict[str, list[OrderRecord]] = defaultdict(list)

        for order in self.all_orders_newest_first:
            self.orders_by_id[order.order_id.upper()] = order
            if order.awb:
                self.orders_by_awb[order.awb.upper()] = order
            self.orders_by_phone[order.customer_phone].append(order)

        self.tickets_by_phone: dict[str, list[TicketRecord]] = defaultdict(list)
        self.open_ticket_count_by_phone: dict[str, int] = defaultdict(int)
        self.open_tickets_newest_first: list[TicketRecord] = []

        for ticket in self.all_tickets_newest_first:
            self.tickets_by_phone[ticket.customer_phone].append(ticket)
            if ticket.status.lower() == "open":
                self.open_tickets_newest_first.append(ticket)
                self.open_ticket_count_by_phone[ticket.customer_phone] += 1

    def get_latest_order_for_phone(self, phone: str) -> OrderRecord | None:
        """Return the newest order for a customer phone number in O(1)."""
        customer_orders = self.orders_by_phone.get(phone)
        if not customer_orders:
            return None
        return customer_orders[0]


def load_orderflow_repository(
    *,
    orders_csv_path: Path,
    tickets_csv_path: Path,
    shipment_events_csv_path: Path | None = None,
    supplied_orders_csv_path: Path | None = None,
) -> OrderFlowRepository:
    """Load orders and tickets from CSV files into an indexed repository."""
    if not orders_csv_path.exists():
        raise OrderFlowDataError(f"Orders CSV not found: {orders_csv_path}")
    if not tickets_csv_path.exists():
        raise OrderFlowDataError(f"Tickets CSV not found: {tickets_csv_path}")

    supplied_ids = _load_supplied_ids(supplied_orders_csv_path)
    shipments = _load_shipment_events(shipment_events_csv_path, supplied_ids)

    orders: list[OrderRecord] = []
    seen_order_ids: set[str] = set()
    skipped_orders: list[str] = []

    with orders_csv_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for line_num, row in enumerate(reader, start=2):
            oid = (row.get("order_id") or "").strip()
            phone = (row.get("customer_phone") or "").strip()
            name = (row.get("customer_name") or "").strip()
            created_dt = _parse_iso_datetime(row.get("created_at") or "")
            raw_status = (row.get("status") or "").strip().lower()
            raw_total = (row.get("total") or "").strip()

            if not oid or not phone or not name or created_dt is None:
                skipped_orders.append(f"line {line_num}: missing required field or invalid created_at")
                continue
            if oid.upper() in seen_order_ids:
                skipped_orders.append(f"line {line_num}: duplicate order_id '{oid}'")
                continue
            if raw_status not in VALID_STATUSES:
                skipped_orders.append(f"line {line_num}: invalid status '{raw_status}'")
                continue
            try:
                total = int(raw_total)
                if total < 0:
                    raise ValueError
            except ValueError:
                skipped_orders.append(f"line {line_num}: invalid total '{raw_total}'")
                continue

            seen_order_ids.add(oid.upper())
            source: DataSource = (
                "supplied" if oid.upper() in supplied_ids else "generated"
            )
            shipped_at = None if source == "supplied" else shipments.get(oid.upper())

            orders.append(
                OrderRecord(
                    order_id=oid,
                    customer_phone=phone,
                    customer_name=name,
                    created_at=created_dt,
                    status=raw_status,  # type: ignore[arg-type]
                    courier=(row.get("courier") or "").strip(),
                    awb=(row.get("awb") or "").strip(),
                    pincode=(row.get("pincode") or "").strip(),
                    items=(row.get("items") or "").strip(),
                    total=total,
                    source=source,
                    shipped_at=shipped_at,
                )
            )

    tickets: list[TicketRecord] = []
    seen_ticket_ids: set[str] = set()
    skipped_tickets: list[str] = []

    with tickets_csv_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for line_num, row in enumerate(reader, start=2):
            tid = (row.get("ticket_id") or "").strip()
            phone = (row.get("customer_phone") or "").strip()
            created_dt = _parse_iso_datetime(row.get("created_at") or "")
            channel = (row.get("channel") or "").strip()
            message = (row.get("message") or "").strip()
            t_status = (row.get("status") or "").strip().lower()

            if not tid or not phone or created_dt is None or not message or not t_status:
                skipped_tickets.append(f"line {line_num}: missing required field or invalid date")
                continue
            if tid.upper() in seen_ticket_ids:
                skipped_tickets.append(f"line {line_num}: duplicate ticket_id '{tid}'")
                continue

            seen_ticket_ids.add(tid.upper())
            tickets.append(
                TicketRecord(
                    ticket_id=tid,
                    customer_phone=phone,
                    created_at=created_dt,
                    channel=channel or "unknown",
                    message=message,
                    status=t_status,
                )
            )

    return OrderFlowRepository(
        orders=orders,
        tickets=tickets,
        skipped_order_rows=skipped_orders,
        skipped_ticket_rows=skipped_tickets,
    )
