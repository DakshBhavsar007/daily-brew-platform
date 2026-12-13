import type { OrderDelayInfo, OrderStatus } from "../../api/orderflow";

const STATUS_STYLES: Record<OrderStatus, string> = {
  packed: "border-warning/40 bg-warning/10 text-warning",
  shipped: "border-terracotta/40 bg-terracotta/10 text-terracotta-dark",
  delivered: "border-success/40 bg-success/10 text-success",
  returned: "border-error/40 bg-error/10 text-error",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
        STATUS_STYLES[status] ?? "border-border-warm bg-cream text-coffee"
      }`}
    >
      {status}
    </span>
  );
}

export function DelayFlagBadge({ delay }: { delay: OrderDelayInfo }) {
  if (delay.is_delayed) {
    return (
      <span
        title={delay.note}
        className="inline-flex items-center rounded-full border border-error/45 bg-error/10 px-2.5 py-0.5 text-[11px] font-semibold text-error"
      >
        Delayed &gt;7d ({delay.days_since_shipped}d)
      </span>
    );
  }

  if (delay.delay_status === "missing_ship_date") {
    return (
      <span
        title={delay.note}
        className="inline-flex items-center rounded-full border border-border-strong bg-cream px-2 py-0.5 text-[11px] font-medium text-taupe"
      >
        Ship date unavailable
      </span>
    );
  }

  return null;
}

export function MultipleTicketsBadge({ openCount }: { openCount: number }) {
  if (openCount <= 1) {
    return (
      <span className="inline-flex items-center rounded-full border border-border-warm bg-cream px-2 py-0.5 text-[11px] font-medium text-taupe">
        {openCount} open ticket
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full border border-warning/50 bg-warning/15 px-2.5 py-0.5 text-[11px] font-semibold text-espresso">
      Multiple open tickets ({openCount})
    </span>
  );
}
