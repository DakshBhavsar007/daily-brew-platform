"""FastAPI routes for OrderFlow internal order search and support ticket workflow."""

from __future__ import annotations

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.config import Settings, get_settings
from app.schemas.orderflow import (
    CustomerSummarySchema,
    OrderDelaySchema,
    OrderFlowOverviewResponse,
    OrderItemSchema,
    OrderSearchResponse,
    SuggestedReplyRequest,
    SuggestedReplyResponse,
    TicketItemSchema,
    TicketsResponse,
    TicketWorkflowSchema,
)
from app.services.orderflow.csv_repo import (
    OrderFlowDataError,
    OrderFlowRepository,
    load_orderflow_repository,
)
from app.services.orderflow.flags import (
    evaluate_shipment_delay,
    has_multiple_open_tickets,
)
from app.services.orderflow.models import OrderRecord, TicketRecord
from app.services.orderflow.reply_generator import generate_suggested_reply
from app.services.orderflow.search import search_orders

router = APIRouter(prefix="/api/orderflow", tags=["orderflow"])


def get_app_settings(request: Request) -> Settings:
    """Return app-scoped settings if set on app.state, else global settings."""
    return getattr(request.app.state, "settings", get_settings())


def get_orderflow_repo(
    request: Request,
    settings: Settings = Depends(get_app_settings),
) -> OrderFlowRepository:
    """Load and cache the indexed OrderFlow repository on app.state."""
    cache_key = (
        str(settings.orders_csv_path),
        str(settings.tickets_csv_path),
        str(settings.shipment_events_csv_path),
        str(settings.supplied_orders_csv_path),
    )
    cached = getattr(request.app.state, "orderflow_repo_cache", None)
    if cached is not None and cached[0] == cache_key:
        return cached[1]

    try:
        repo = load_orderflow_repository(
            orders_csv_path=settings.orders_csv_path,
            tickets_csv_path=settings.tickets_csv_path,
            shipment_events_csv_path=settings.shipment_events_csv_path,
            supplied_orders_csv_path=settings.supplied_orders_csv_path,
        )
    except OrderFlowDataError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc

    request.app.state.orderflow_repo_cache = (cache_key, repo)
    return repo


def _resolve_reference_time(as_of: datetime | None) -> datetime:
    return as_of if as_of is not None else datetime.now()


def _serialize_order(
    order: OrderRecord,
    reference_time: datetime,
    *,
    direct_match: bool = True,
) -> OrderItemSchema:
    delay_info = evaluate_shipment_delay(order, reference_time)
    return OrderItemSchema(
        order_id=order.order_id,
        customer_phone=order.customer_phone,
        customer_name=order.customer_name,
        created_at=order.created_at,
        status=order.status,
        courier=order.courier,
        awb=order.awb,
        pincode=order.pincode,
        items=order.items,
        total=order.total,
        source=order.source,
        shipped_at=order.shipped_at,
        direct_match=direct_match,
        delay=OrderDelaySchema(
            is_delayed=delay_info.is_delayed,
            delay_status=delay_info.delay_status,
            days_since_shipped=delay_info.days_since_shipped,
            note=delay_info.note,
        ),
    )


def _serialize_ticket_workflow(
    ticket: TicketRecord,
    repo: OrderFlowRepository,
    reference_time: datetime,
) -> TicketWorkflowSchema:
    open_count = repo.open_ticket_count_by_phone.get(ticket.customer_phone, 0)
    latest_order = repo.get_latest_order_for_phone(ticket.customer_phone)
    customer_orders = repo.orders_by_phone.get(ticket.customer_phone, ())

    latest_schema: OrderItemSchema | None = None
    suggested_reply: str | None = None
    if latest_order is not None:
        delay_info = evaluate_shipment_delay(latest_order, reference_time)
        latest_schema = _serialize_order(latest_order, reference_time)
        suggested_reply = generate_suggested_reply(latest_order, delay_info)

    return TicketWorkflowSchema(
        ticket=TicketItemSchema(
            ticket_id=ticket.ticket_id,
            customer_phone=ticket.customer_phone,
            created_at=ticket.created_at,
            channel=ticket.channel,
            message=ticket.message,
            status=ticket.status,
        ),
        open_ticket_count=open_count,
        has_multiple_open_tickets=has_multiple_open_tickets(open_count),
        customer_order_count=len(customer_orders),
        latest_order=latest_schema,
        suggested_reply=suggested_reply,
    )


@router.get("/overview", response_model=OrderFlowOverviewResponse)
def get_orderflow_overview(
    as_of: datetime | None = Query(default=None),
    repo: OrderFlowRepository = Depends(get_orderflow_repo),
) -> OrderFlowOverviewResponse:
    """Return factual inventory counts and flag summaries across loaded CSV records."""
    ref_time = _resolve_reference_time(as_of)
    status_counts = {"packed": 0, "shipped": 0, "delivered": 0, "returned": 0}
    supplied_count = 0
    generated_count = 0
    delayed_count = 0
    sample_delayed_id: str | None = None

    for order in repo.all_orders_newest_first:
        status_counts[order.status] = status_counts.get(order.status, 0) + 1
        if order.source == "supplied":
            supplied_count += 1
        else:
            generated_count += 1

        delay = evaluate_shipment_delay(order, ref_time)
        if delay.is_delayed:
            delayed_count += 1
            if sample_delayed_id is None:
                sample_delayed_id = order.order_id

    multi_ticket_customers = sum(
        1 for count in repo.open_ticket_count_by_phone.values() if count > 1
    )

    return OrderFlowOverviewResponse(
        reference_time=ref_time,
        total_orders=len(repo.all_orders_newest_first),
        supplied_orders=supplied_count,
        generated_orders=generated_count,
        open_tickets=len(repo.open_tickets_newest_first),
        delayed_shipments=delayed_count,
        multi_open_ticket_customers=multi_ticket_customers,
        status_counts=status_counts,
        sample_delayed_order_id=sample_delayed_id,
        data_limitation_note=(
            "Supplied sample orders (DB10231–DB10234) do not include a shipped_at column; "
            "shipment delay flags (>7 days) apply only where a genuine shipped_at timestamp exists."
        ),
    )


@router.get("/search", response_model=OrderSearchResponse)
def search_orderflow(
    q: str = Query(default=""),
    as_of: datetime | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    repo: OrderFlowRepository = Depends(get_orderflow_repo),
) -> OrderSearchResponse:
    """Search orders by phone number, order ID, or AWB (newest first)."""
    ref_time = _resolve_reference_time(as_of)
    result = search_orders(repo, q, reference_time=ref_time, limit=limit)

    return OrderSearchResponse(
        query=result.query,
        matched_via=result.matched_via,
        total_matches=result.total_matches,
        truncated=result.truncated,
        reference_time=ref_time,
        orders=[
            _serialize_order(
                item.order,
                ref_time,
                direct_match=item.direct_match,
            )
            for item in result.orders
        ],
        customers=[
            CustomerSummarySchema(
                customer_phone=c.customer_phone,
                customer_name=c.customer_name,
                order_count=c.order_count,
                open_ticket_count=c.open_ticket_count,
                has_multiple_open_tickets=c.has_multiple_open_tickets,
                has_delayed_order=c.has_delayed_order,
            )
            for c in result.customers
        ],
        tickets=[
            _serialize_ticket_workflow(ticket, repo, ref_time)
            for ticket in result.tickets
        ],
    )


@router.get("/tickets", response_model=TicketsResponse)
def list_orderflow_tickets(
    ticket_status: str = Query(default="open", alias="status"),
    as_of: datetime | None = Query(default=None),
    repo: OrderFlowRepository = Depends(get_orderflow_repo),
) -> TicketsResponse:
    """List tickets (open by default) paired with latest order and suggested reply."""
    ref_time = _resolve_reference_time(as_of)
    normalized = ticket_status.strip().lower()

    if normalized == "open":
        selected = repo.open_tickets_newest_first
    elif normalized == "all":
        selected = repo.all_tickets_newest_first
    else:
        selected = [
            t for t in repo.all_tickets_newest_first if t.status.lower() == normalized
        ]

    return TicketsResponse(
        reference_time=ref_time,
        total_tickets=len(selected),
        tickets=[_serialize_ticket_workflow(t, repo, ref_time) for t in selected],
    )


@router.post("/suggested-reply", response_model=SuggestedReplyResponse)
def create_suggested_reply(
    payload: SuggestedReplyRequest,
    repo: OrderFlowRepository = Depends(get_orderflow_repo),
) -> SuggestedReplyResponse:
    """Generate an editable grounded reply draft for a specific order ID."""
    order = repo.orders_by_id.get(payload.order_id.strip().upper())
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order '{payload.order_id}' not found.",
        )

    ref_time = _resolve_reference_time(payload.as_of)
    delay_info = evaluate_shipment_delay(order, ref_time)
    draft = generate_suggested_reply(order, delay_info)

    return SuggestedReplyResponse(
        order_id=order.order_id,
        status=order.status,
        delay=OrderDelaySchema(
            is_delayed=delay_info.is_delayed,
            delay_status=delay_info.delay_status,
            days_since_shipped=delay_info.days_since_shipped,
            note=delay_info.note,
        ),
        suggested_reply=draft,
    )
