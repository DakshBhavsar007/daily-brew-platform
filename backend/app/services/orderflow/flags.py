"""Deterministic operational flags for OrderFlow (delayed shipments & open tickets)."""

from __future__ import annotations

from datetime import datetime, timedelta

from app.services.orderflow.models import OrderDelayInfo, OrderRecord

DELAY_THRESHOLD = timedelta(days=7)


def _strip_tz(dt: datetime) -> datetime:
    """Normalize datetimes for consistent comparison against local CSV timestamps."""
    return dt.replace(tzinfo=None) if dt.tzinfo is not None else dt


def evaluate_shipment_delay(
    order: OrderRecord,
    reference_time: datetime,
) -> OrderDelayInfo:
    """
    Flag orders shipped strictly more than 7 days ago and still not delivered.

    Never falls back to created_at when shipped_at is missing (returns is_delayed=False
    with delay_status='missing_ship_date' instead).
    """
    if order.status == "packed":
        return OrderDelayInfo(
            is_delayed=False,
            delay_status="awaiting_dispatch",
            days_since_shipped=None,
            note="Order is packed and not yet dispatched.",
        )

    if order.status in ("delivered", "returned"):
        return OrderDelayInfo(
            is_delayed=False,
            delay_status="closed_or_delivered",
            days_since_shipped=None,
            note=f"Order is already {order.status}.",
        )

    # Status is "shipped"
    if order.shipped_at is None:
        return OrderDelayInfo(
            is_delayed=False,
            delay_status="missing_ship_date",
            days_since_shipped=None,
            note="Ship date unavailable in supplied schema; delay cannot be established from created_at.",
        )

    elapsed = _strip_tz(reference_time) - _strip_tz(order.shipped_at)
    days_elapsed = round(elapsed.total_seconds() / 86400.0, 1)

    if elapsed > DELAY_THRESHOLD:
        return OrderDelayInfo(
            is_delayed=True,
            delay_status="delayed",
            days_since_shipped=days_elapsed,
            note=f"Shipped {days_elapsed} days ago (> 7 days) and still undelivered.",
        )

    return OrderDelayInfo(
        is_delayed=False,
        delay_status="on_time",
        days_since_shipped=days_elapsed,
        note=f"Shipped {days_elapsed} days ago (within 7-day threshold).",
    )


def has_multiple_open_tickets(open_ticket_count: int) -> bool:
    """Return True strictly when a customer has more than 1 open ticket."""
    return open_ticket_count > 1
