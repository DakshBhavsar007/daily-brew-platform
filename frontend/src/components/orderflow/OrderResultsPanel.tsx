import type { OrderRecord, OrderSearchResponse } from "../../api/orderflow";
import { formatInr } from "../../utils/productCatalog";
import {
  DelayFlagBadge,
  MultipleTicketsBadge,
  OrderStatusBadge,
} from "./OrderFlags";

interface OrderResultsPanelProps {
  searchState:
    | { status: "idle" }
    | { status: "loading"; query: string }
    | { status: "error"; message: string }
    | { status: "done"; data: OrderSearchResponse };
  selectedDraftOrderId: string | null;
  onDraftReplyForOrder: (order: OrderRecord) => void;
  onRetrySearch: () => void;
}

function formatDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dt);
}

export function OrderResultsPanel({
  searchState,
  selectedDraftOrderId,
  onDraftReplyForOrder,
  onRetrySearch,
}: OrderResultsPanelProps) {
  if (searchState.status === "idle") {
    return (
      <div className="rounded-[10px] border border-border-warm bg-paper p-6 text-sm text-coffee">
        <h2 className="font-display text-lg font-medium text-espresso">
          Order lookup
        </h2>
        <p className="mt-2 leading-relaxed text-taupe">
          Enter a customer phone number, order ID, or AWB tracking code above to view all
          matching customer orders sorted newest first, along with shipment delay and ticket flags.
        </p>
      </div>
    );
  }

  if (searchState.status === "loading") {
    return (
      <div className="rounded-[10px] border border-border-warm bg-paper p-6 text-sm text-taupe">
        Searching orders for <strong className="text-espresso">{searchState.query}</strong>…
      </div>
    );
  }

  if (searchState.status === "error") {
    return (
      <div
        role="alert"
        className="rounded-[10px] border border-error/40 bg-paper p-5 text-sm text-error"
      >
        <p className="font-semibold">Order lookup failed</p>
        <p className="mt-1 text-xs text-coffee">{searchState.message}</p>
        <button
          type="button"
          onClick={onRetrySearch}
          className="mt-3 min-h-9 rounded-md border border-border-strong bg-cream px-3 py-1.5 text-xs font-medium text-espresso hover:bg-sand"
        >
          Retry search
        </button>
      </div>
    );
  }

  const { data } = searchState;

  if (data.orders.length === 0) {
    return (
      <div className="rounded-[10px] border border-border-warm bg-paper p-6 text-sm text-coffee">
        <p className="font-semibold text-espresso">
          No orders found for &ldquo;{data.query}&rdquo;
        </p>
        <p className="mt-1 text-xs text-taupe">
          Check the phone number, order ID (e.g. DB10231), or AWB code and try again.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Matched Customer Summary Strip */}
      {data.customers.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-border-warm bg-paper px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {data.customers.slice(0, 3).map((cust) => (
              <div key={cust.customer_phone} className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-espresso">{cust.customer_name}</span>
                <span className="font-mono text-taupe">{cust.customer_phone}</span>
                <span className="text-coffee">
                  ({cust.order_count} {cust.order_count === 1 ? "order" : "orders"})
                </span>
                {cust.open_ticket_count > 0 && (
                  <MultipleTicketsBadge openCount={cust.open_ticket_count} />
                )}
              </div>
            ))}
          </div>
          <span className="text-taupe">
            Showing {data.orders.length} of {data.total_matches} (newest first)
            {data.truncated ? " · narrow query to refine" : ""}
          </span>
        </div>
      )}

      {/* Desktop Table (md+) */}
      <div className="hidden overflow-hidden rounded-[10px] border border-border-warm bg-paper md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-warm bg-cream text-[11px] font-semibold uppercase tracking-[0.08em] text-taupe">
                <th className="px-3.5 py-3">Order &amp; Date</th>
                <th className="px-3.5 py-3">Customer</th>
                <th className="px-3.5 py-3">Items &amp; Total</th>
                <th className="px-3.5 py-3">Status &amp; Flags</th>
                <th className="px-3.5 py-3">Courier &amp; AWB</th>
                <th className="px-3.5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-warm">
              {data.orders.map((order) => {
                const isDrafting = selectedDraftOrderId === order.order_id;
                return (
                  <tr
                    key={order.order_id}
                    className={`align-top transition-colors ${
                      isDrafting ? "bg-sand/60" : "hover:bg-cream/60"
                    }`}
                  >
                    <td className="px-3.5 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-espresso">
                          {order.order_id}
                        </span>
                        <span className="rounded border border-border-warm bg-cream px-1.5 py-0.5 text-[10px] text-taupe">
                          {order.source}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-taupe">
                        {formatDateTime(order.created_at)}
                      </p>
                    </td>

                    <td className="px-3.5 py-3">
                      <p className="font-medium text-espresso">{order.customer_name}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-coffee">
                        {order.customer_phone}
                      </p>
                      <p className="mt-0.5 text-[11px] text-taupe">Pin {order.pincode}</p>
                    </td>

                    <td className="px-3.5 py-3">
                      <p className="max-w-[200px] text-coffee">{order.items}</p>
                      <p className="mt-1 font-semibold tabular-nums text-espresso">
                        {formatInr(order.total)}
                      </p>
                    </td>

                    <td className="px-3.5 py-3">
                      <div className="flex flex-col items-start gap-1.5">
                        <OrderStatusBadge status={order.status} />
                        <DelayFlagBadge delay={order.delay} />
                      </div>
                    </td>

                    <td className="px-3.5 py-3">
                      {order.courier || order.awb ? (
                        <div>
                          <p className="font-medium text-espresso">
                            {order.courier || "—"}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-coffee">
                            {order.awb || "No AWB"}
                          </p>
                        </div>
                      ) : (
                        <span className="text-taupe">Not dispatched</span>
                      )}
                    </td>

                    <td className="px-3.5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDraftReplyForOrder(order)}
                        className={`min-h-8 whitespace-nowrap rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          isDrafting
                            ? "border-espresso bg-espresso text-paper"
                            : "border-border-strong bg-cream text-espresso hover:bg-sand"
                        }`}
                      >
                        {isDrafting ? "Drafting" : "Draft reply"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Stacked List (< md) */}
      <ul className="space-y-3 md:hidden">
        {data.orders.map((order) => (
          <li
            key={order.order_id}
            className="rounded-[10px] border border-border-warm bg-paper p-4 text-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-warm pb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-espresso">
                    {order.order_id}
                  </span>
                  <span className="rounded border border-border-warm bg-cream px-1.5 py-0.5 text-[10px] text-taupe">
                    {order.source}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-taupe">
                  {formatDateTime(order.created_at)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <OrderStatusBadge status={order.status} />
                <DelayFlagBadge delay={order.delay} />
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-taupe">Customer</dt>
                <dd className="font-medium text-espresso">{order.customer_name}</dd>
                <dd className="font-mono text-[11px] text-coffee">{order.customer_phone}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-taupe">Total &amp; Pin</dt>
                <dd className="font-semibold tabular-nums text-espresso">
                  {formatInr(order.total)}
                </dd>
                <dd className="text-[11px] text-taupe">Pin {order.pincode}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[10px] uppercase tracking-wider text-taupe">Items</dt>
                <dd className="text-coffee">{order.items}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[10px] uppercase tracking-wider text-taupe">
                  Courier &amp; AWB
                </dt>
                <dd className="text-coffee">
                  {order.courier || order.awb
                    ? `${order.courier || "—"} · ${order.awb || "No AWB"}`
                    : "Not dispatched"}
                </dd>
              </div>
            </dl>

            <div className="mt-3 border-t border-border-warm pt-3">
              <button
                type="button"
                onClick={() => onDraftReplyForOrder(order)}
                className="min-h-10 w-full rounded-md border border-border-strong bg-cream px-3 py-2 text-xs font-medium text-espresso hover:bg-sand"
              >
                Draft reply for {order.order_id}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
