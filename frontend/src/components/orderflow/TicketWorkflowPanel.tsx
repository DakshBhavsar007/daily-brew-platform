import { useState } from "react";
import type { TicketWorkflowItem } from "../../api/orderflow";
import { formatInr } from "../../utils/productCatalog";
import {
  DelayFlagBadge,
  MultipleTicketsBadge,
  OrderStatusBadge,
} from "./OrderFlags";

interface TicketWorkflowPanelProps {
  tickets: readonly TicketWorkflowItem[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetryTickets: () => void;
  onLookupPhone: (phone: string) => void;
}

export function TicketWorkflowPanel({
  tickets,
  isLoading,
  errorMessage,
  onRetryTickets,
  onLookupPhone,
}: TicketWorkflowPanelProps) {
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [copiedTicketId, setCopiedTicketId] = useState<string | null>(null);

  const handleCopy = async (ticketId: string, text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedTicketId(ticketId);
      window.setTimeout(() => setCopiedTicketId(null), 1800);
    } catch {
      // Clipboard may be blocked in restricted contexts.
    }
  };

  const handleReset = (ticketId: string) => {
    setDraftEdits((prev) => {
      const next = { ...prev };
      delete next[ticketId];
      return next;
    });
  };

  return (
    <aside aria-labelledby="open-tickets-heading" className="space-y-4">
      <div className="flex items-baseline justify-between border-b border-border-warm pb-2.5">
        <h2
          id="open-tickets-heading"
          className="font-display text-lg font-medium text-espresso"
        >
          Open support tickets
        </h2>
        <span className="text-xs text-taupe">
          {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}
        </span>
      </div>

      {isLoading && (
        <div className="rounded-[10px] border border-border-warm bg-paper p-4 text-xs text-taupe">
          Loading open tickets…
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[10px] border border-error/40 bg-paper p-4 text-xs text-error"
        >
          <p className="font-semibold">Unable to load tickets</p>
          <p className="mt-1 text-coffee">{errorMessage}</p>
          <button
            type="button"
            onClick={onRetryTickets}
            className="mt-2.5 min-h-8 rounded border border-border-strong bg-cream px-3 py-1 text-xs font-medium text-espresso"
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && tickets.length === 0 && (
        <div className="rounded-[10px] border border-border-warm bg-paper p-4 text-xs text-taupe">
          No open support tickets found.
        </div>
      )}

      {tickets.map((item) => {
        const { ticket, latest_order: latest } = item;
        const originalDraft =
          item.suggested_reply ??
          "No order found for this phone number. Please ask the customer for their order ID.";
        const currentDraft = draftEdits[ticket.ticket_id] ?? originalDraft;
        const isEdited = draftEdits[ticket.ticket_id] !== undefined &&
          draftEdits[ticket.ticket_id] !== originalDraft;

        return (
          <article
            key={ticket.ticket_id}
            className="rounded-[10px] border border-border-warm bg-paper p-4 text-xs"
          >
            {/* Ticket Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-espresso">
                  {ticket.ticket_id}
                </span>
                <span className="rounded border border-border-warm bg-cream px-2 py-0.5 text-[11px] uppercase tracking-wider text-coffee">
                  {ticket.channel}
                </span>
                <MultipleTicketsBadge openCount={item.open_ticket_count} />
              </div>

              <button
                type="button"
                onClick={() => onLookupPhone(ticket.customer_phone)}
                className="text-[11px] font-semibold text-terracotta-dark underline-offset-4 hover:underline"
              >
                Lookup {ticket.customer_phone}
              </button>
            </div>

            <blockquote className="mt-2.5 rounded-md border-l-2 border-terracotta bg-cream px-3 py-2 text-sm text-espresso">
              &ldquo;{ticket.message}&rdquo;
            </blockquote>

            {/* Latest Order Context */}
            {latest ? (
              <div className="mt-3 rounded-md border border-border-warm bg-cream/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                      Latest order:
                    </span>
                    <span className="font-mono font-semibold text-espresso">
                      {latest.order_id}
                    </span>
                    <OrderStatusBadge status={latest.status} />
                    <DelayFlagBadge delay={latest.delay} />
                  </div>
                  <span className="text-[11px] text-taupe">
                    {item.customer_order_count} total orders
                  </span>
                </div>

                <p className="mt-1.5 text-coffee">
                  {latest.items} ·{" "}
                  <strong className="font-semibold tabular-nums text-espresso">
                    {formatInr(latest.total)}
                  </strong>
                  {latest.courier || latest.awb
                    ? ` · ${latest.courier} (${latest.awb})`
                    : " · Awaiting courier dispatch"}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-taupe">
                No matching order found for {ticket.customer_phone}.
              </p>
            )}

            {/* Editable Suggested Reply */}
            <div className="mt-3">
              <label
                htmlFor={`reply-draft-${ticket.ticket_id}`}
                className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-taupe"
              >
                Suggested reply (editable)
              </label>
              <textarea
                id={`reply-draft-${ticket.ticket_id}`}
                rows={6}
                value={currentDraft}
                onChange={(event) =>
                  setDraftEdits((prev) => ({
                    ...prev,
                    [ticket.ticket_id]: event.target.value,
                  }))
                }
                className="mt-1.5 w-full rounded-md border border-border-strong bg-cream px-3 py-2 text-xs leading-relaxed text-espresso"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-taupe">
                  Draft only — does not send WhatsApp or email.
                </span>
                <div className="flex items-center gap-2">
                  {isEdited && (
                    <button
                      type="button"
                      onClick={() => handleReset(ticket.ticket_id)}
                      className="min-h-8 rounded border border-border-strong bg-cream px-2.5 py-1 text-[11px] font-medium text-coffee hover:bg-sand"
                    >
                      Reset draft
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleCopy(ticket.ticket_id, currentDraft)}
                    className="min-h-8 rounded bg-espresso px-3 py-1 text-[11px] font-semibold text-paper hover:bg-coffee"
                  >
                    {copiedTicketId === ticket.ticket_id ? "Copied" : "Copy reply"}
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </aside>
  );
}
