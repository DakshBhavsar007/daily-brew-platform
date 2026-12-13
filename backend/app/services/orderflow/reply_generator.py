"""Grounded status-based reply draft generator for OrderFlow support tickets."""

from __future__ import annotations

from app.services.orderflow.models import OrderDelayInfo, OrderRecord


def generate_suggested_reply(
    order: OrderRecord,
    delay_info: OrderDelayInfo,
) -> str:
    """
    Create an editable support reply strictly grounded in known order fields.

    Never invents courier names, AWB numbers, or delivery dates, and never claims
    an order was shipped or delivered unless order.status supports it.
    """
    greeting = f"Hi {order.customer_name},"
    order_ref = f"order {order.order_id} ({order.items})"
    has_tracking = bool(order.courier and order.awb)

    if order.status == "packed":
        return (
            f"{greeting}\n\n"
            f"Thank you for reaching out about {order_ref}. Your order is currently packed "
            f"and awaiting courier pickup from our facility. We will share your courier and "
            f"AWB tracking details as soon as it is dispatched."
        )

    if order.status == "shipped":
        tracking_sentence = (
            f"It was shipped via {order.courier} with AWB {order.awb}."
            if has_tracking
            else "It is marked as shipped, and our team is confirming the courier tracking reference for you."
        )
        if delay_info.is_delayed:
            followup = (
                "Because this shipment has been in transit for over 7 days, I am flagging it "
                "with our logistics team to check directly with the courier and share an update."
            )
        else:
            followup = (
                "It is currently in transit to pincode "
                f"{order.pincode or 'your delivery address'}. Let us know if you need any further update."
            )
        return f"{greeting}\n\nThank you for checking in on {order_ref}. {tracking_sentence} {followup}"

    if order.status == "delivered":
        courier_note = (
            f" via {order.courier} (AWB {order.awb})" if has_tracking else ""
        )
        return (
            f"{greeting}\n\n"
            f"Our records show {order_ref} as delivered{courier_note}. If you have not "
            f"received the package yet, please check with household members or building security "
            f"and reply here so our support team can investigate with the courier."
        )

    # status == "returned"
    courier_note = f" (courier: {order.courier}, AWB: {order.awb})" if has_tracking else ""
    return (
        f"{greeting}\n\n"
        f"Our records show {order_ref} has been marked as returned{courier_note}. "
        f"Please let us know whether you would prefer a reshipment or a refund for ₹{order.total}, "
        f"and our support team will assist you right away."
    )
