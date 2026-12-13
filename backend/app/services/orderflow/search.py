"""Order search service using hash indexes and newest-first customer history."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

from app.services.orderflow.csv_repo import OrderFlowRepository
from app.services.orderflow.flags import evaluate_shipment_delay, has_multiple_open_tickets
from app.services.orderflow.models import OrderDelayInfo, OrderRecord, TicketRecord


@dataclass(frozen=True)
class MatchedOrderResult:
    order: OrderRecord
    delay_info: OrderDelayInfo
    direct_match: bool


@dataclass(frozen=True)
class MatchedCustomerSummary:
    customer_phone: str
    customer_name: str
    order_count: int
    open_ticket_count: int
    has_multiple_open_tickets: bool
    has_delayed_order: bool


@dataclass(frozen=True)
class SearchResponseData:
    query: str
    matched_via: str
    total_matches: int
    truncated: bool
    orders: list[MatchedOrderResult]
    customers: list[MatchedCustomerSummary]
    tickets: list[TicketRecord]


def search_orders(
    repo: OrderFlowRepository,
    query: str,
    *,
    reference_time: datetime,
    limit: int = 50,
) -> SearchResponseData:
    """Search orders by phone number, order ID, or AWB and return newest-first."""
    cleaned = query.strip()
    if not cleaned:
        return SearchResponseData(
            query="",
            matched_via="none",
            total_matches=0,
            truncated=False,
            orders=[],
            customers=[],
            tickets=[],
        )

    q_upper = cleaned.upper()
    q_digits = "".join(ch for ch in cleaned if ch.isdigit())

    # 1. Exact O(1) index lookups first
    exact_order: OrderRecord | None = None
    matched_via = "partial"

    if q_upper in repo.orders_by_id:
        exact_order = repo.orders_by_id[q_upper]
        matched_via = "order_id"
    elif q_upper in repo.orders_by_awb:
        exact_order = repo.orders_by_awb[q_upper]
        matched_via = "awb"

    if exact_order is not None:
        customer_orders = repo.orders_by_phone[exact_order.customer_phone]
        direct_ids = {exact_order.order_id}
        return _build_search_response(
            repo=repo,
            query=cleaned,
            matched_via=matched_via,
            orders=customer_orders,
            direct_ids=direct_ids,
            reference_time=reference_time,
            limit=limit,
        )

    if q_digits and q_digits == cleaned and q_digits in repo.orders_by_phone:
        customer_orders = repo.orders_by_phone[q_digits]
        direct_ids = {o.order_id for o in customer_orders}
        return _build_search_response(
            repo=repo,
            query=cleaned,
            matched_via="phone",
            orders=customer_orders,
            direct_ids=direct_ids,
            reference_time=reference_time,
            limit=limit,
        )

    # 2. Partial case-insensitive search across order_id, awb, and customer_phone
    direct_matches: list[OrderRecord] = []
    matched_phones: list[str] = []
    seen_phones: set[str] = set()

    for order in repo.all_orders_newest_first:
        phone_hit = q_digits and (q_digits in order.customer_phone) if q_digits == cleaned else (cleaned in order.customer_phone)
        id_hit = q_upper in order.order_id.upper()
        awb_hit = bool(order.awb) and (q_upper in order.awb.upper())

        if phone_hit or id_hit or awb_hit:
            direct_matches.append(order)
            if order.customer_phone not in seen_phones:
                seen_phones.add(order.customer_phone)
                matched_phones.append(order.customer_phone)

    if not direct_matches:
        return SearchResponseData(
            query=cleaned,
            matched_via="none",
            total_matches=0,
            truncated=False,
            orders=[],
            customers=[],
            tickets=[],
        )

    direct_ids = {o.order_id for o in direct_matches}

    # For focused queries (<= 15 matching customers), return all orders for matched customers.
    if len(matched_phones) <= 15:
        combined: list[OrderRecord] = []
        seen_order_ids: set[str] = set()
        for phone in matched_phones:
            for order in repo.orders_by_phone[phone]:
                if order.order_id not in seen_order_ids:
                    seen_order_ids.add(order.order_id)
                    combined.append(order)
        combined.sort(key=lambda o: (o.created_at, o.order_id), reverse=True)
    else:
        combined = direct_matches

    return _build_search_response(
        repo=repo,
        query=cleaned,
        matched_via="partial",
        orders=combined,
        direct_ids=direct_ids,
        reference_time=reference_time,
        limit=limit,
    )


def _build_search_response(
    *,
    repo: OrderFlowRepository,
    query: str,
    matched_via: str,
    orders: list[OrderRecord],
    direct_ids: set[str],
    reference_time: datetime,
    limit: int,
) -> SearchResponseData:
    total_matches = len(orders)
    truncated = total_matches > limit
    sliced = orders[:limit]

    enriched_orders: list[MatchedOrderResult] = []
    customer_names: dict[str, str] = {}
    customer_delayed: dict[str, bool] = {}

    for order in sliced:
        delay_info = evaluate_shipment_delay(order, reference_time)
        enriched_orders.append(
            MatchedOrderResult(
                order=order,
                delay_info=delay_info,
                direct_match=order.order_id in direct_ids,
            )
        )
        customer_names.setdefault(order.customer_phone, order.customer_name)
        if delay_info.is_delayed:
            customer_delayed[order.customer_phone] = True

    customers: list[MatchedCustomerSummary] = []
    tickets: list[TicketRecord] = []
    seen_tickets: set[str] = set()

    for phone, name in customer_names.items():
        open_count = repo.open_ticket_count_by_phone.get(phone, 0)
        customers.append(
            MatchedCustomerSummary(
                customer_phone=phone,
                customer_name=name,
                order_count=len(repo.orders_by_phone.get(phone, ())),
                open_ticket_count=open_count,
                has_multiple_open_tickets=has_multiple_open_tickets(open_count),
                has_delayed_order=customer_delayed.get(phone, False),
            )
        )
        for ticket in repo.tickets_by_phone.get(phone, ()):
            if ticket.ticket_id not in seen_tickets:
                seen_tickets.add(ticket.ticket_id)
                tickets.append(ticket)

    tickets.sort(key=lambda t: (t.created_at, t.ticket_id), reverse=True)

    return SearchResponseData(
        query=query,
        matched_via=matched_via,
        total_matches=total_matches,
        truncated=truncated,
        orders=enriched_orders,
        customers=customers,
        tickets=tickets,
    )
