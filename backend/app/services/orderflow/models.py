"""Data structures for OrderFlow orders, tickets, and operational flags."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Literal

OrderStatus = Literal["packed", "shipped", "delivered", "returned"]
DataSource = Literal["supplied", "generated"]
DelayStatus = Literal[
    "delayed",
    "on_time",
    "missing_ship_date",
    "awaiting_dispatch",
    "closed_or_delivered",
]


@dataclass(frozen=True)
class OrderRecord:
    """Validated order record loaded from CSV."""

    order_id: str
    customer_phone: str
    customer_name: str
    created_at: datetime
    status: OrderStatus
    courier: str
    awb: str
    pincode: str
    items: str
    total: int
    source: DataSource
    shipped_at: datetime | None = None


@dataclass(frozen=True)
class TicketRecord:
    """Validated support ticket record loaded from CSV."""

    ticket_id: str
    customer_phone: str
    created_at: datetime
    channel: str
    message: str
    status: str
    source: DataSource = "supplied"


@dataclass(frozen=True)
class OrderDelayInfo:
    """Shipment delay assessment for one order at a given reference time."""

    is_delayed: bool
    delay_status: DelayStatus
    days_since_shipped: float | None
    note: str
