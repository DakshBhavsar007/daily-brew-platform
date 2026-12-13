"""Pydantic request and response schemas for OrderFlow API routes."""

from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, Field


class OrderDelaySchema(BaseModel):
    is_delayed: bool
    delay_status: str
    days_since_shipped: float | None = None
    note: str


class OrderItemSchema(BaseModel):
    order_id: str
    customer_phone: str
    customer_name: str
    created_at: datetime
    status: str
    courier: str
    awb: str
    pincode: str
    items: str
    total: int
    source: str
    shipped_at: datetime | None = None
    direct_match: bool = True
    delay: OrderDelaySchema


class CustomerSummarySchema(BaseModel):
    customer_phone: str
    customer_name: str
    order_count: int
    open_ticket_count: int
    has_multiple_open_tickets: bool
    has_delayed_order: bool


class TicketItemSchema(BaseModel):
    ticket_id: str
    customer_phone: str
    created_at: datetime
    channel: str
    message: str
    status: str


class TicketWorkflowSchema(BaseModel):
    ticket: TicketItemSchema
    open_ticket_count: int
    has_multiple_open_tickets: bool
    customer_order_count: int
    latest_order: OrderItemSchema | None = None
    suggested_reply: str | None = None


class OrderSearchResponse(BaseModel):
    query: str
    matched_via: str
    total_matches: int
    truncated: bool
    reference_time: datetime
    orders: list[OrderItemSchema]
    customers: list[CustomerSummarySchema]
    tickets: list[TicketWorkflowSchema]


class TicketsResponse(BaseModel):
    reference_time: datetime
    total_tickets: int
    tickets: list[TicketWorkflowSchema]


class SuggestedReplyRequest(BaseModel):
    order_id: str = Field(..., min_length=1)
    as_of: datetime | None = None


class SuggestedReplyResponse(BaseModel):
    order_id: str
    status: str
    delay: OrderDelaySchema
    suggested_reply: str


class OrderFlowOverviewResponse(BaseModel):
    reference_time: datetime
    total_orders: int
    supplied_orders: int
    generated_orders: int
    open_tickets: int
    delayed_shipments: int
    multi_open_ticket_customers: int
    status_counts: dict[str, int]
    sample_delayed_order_id: str | None = None
    data_limitation_note: str
