import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  fetchOrderFlowOverview,
  fetchOrderFlowTickets,
  fetchSuggestedReplyForOrder,
  searchOrderFlow,
  type OrderFlowOverview,
  type OrderRecord,
  type OrderSearchResponse,
  type TicketWorkflowItem,
} from "../api/orderflow";
import { OrderResultsPanel } from "../components/orderflow/OrderResultsPanel";
import { TicketWorkflowPanel } from "../components/orderflow/TicketWorkflowPanel";
import { OrderStatusBadge } from "../components/orderflow/OrderFlags";

type SearchState =
  | { status: "idle" }
  | { status: "loading"; query: string }
  | { status: "error"; message: string }
  | { status: "done"; data: OrderSearchResponse };

export function OrderFlowPage() {
  const [overview, setOverview] = useState<OrderFlowOverview | null>(null);
  const [tickets, setTickets] = useState<TicketWorkflowItem[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketsError, setTicketsError] = useState<string | null>(null);

  const [queryInput, setQueryInput] = useState("");
  const [searchState, setSearchState] = useState<SearchState>({ status: "idle" });

  const [selectedOrderForDraft, setSelectedOrderForDraft] =
    useState<OrderRecord | null>(null);
  const [customDraftText, setCustomDraftText] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftCopied, setDraftCopied] = useState(false);

  const loadTicketsAndOverview = useCallback((signal?: AbortSignal) => {
    setTicketsLoading(true);
    setTicketsError(null);

    fetchOrderFlowOverview(signal)
      .then((data) => setOverview(data))
      .catch(() => {
        // Overview strip is supplementary metadata.
      });

    fetchOrderFlowTickets("open", signal)
      .then((res) => {
        setTickets(res.tickets);
        setTicketsLoading(false);
      })
      .catch((error: unknown) => {
        if (signal?.aborted) {
          return;
        }
        setTicketsError(
          error instanceof Error ? error.message : "Failed to load tickets.",
        );
        setTicketsLoading(false);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadTicketsAndOverview(controller.signal);
    return () => controller.abort();
  }, [loadTicketsAndOverview]);

  const runSearch = useCallback(async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) {
      setSearchState({ status: "idle" });
      return;
    }
    setQueryInput(trimmed);
    setSearchState({ status: "loading", query: trimmed });
    try {
      const data = await searchOrderFlow(trimmed);
      setSearchState({ status: "done", data });
    } catch (error: unknown) {
      setSearchState({
        status: "error",
        message:
          error instanceof Error ? error.message : "Failed to search orders.",
      });
    }
  }, []);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runSearch(queryInput);
  };

  const handleDraftReplyForOrder = async (order: OrderRecord) => {
    setSelectedOrderForDraft(order);
    setDraftLoading(true);
    setDraftCopied(false);
    try {
      const res = await fetchSuggestedReplyForOrder(order.order_id);
      setCustomDraftText(res.suggested_reply);
    } catch (error: unknown) {
      setCustomDraftText(
        error instanceof Error
          ? `Unable to generate draft: ${error.message}`
          : "Unable to generate draft.",
      );
    } finally {
      setDraftLoading(false);
    }
  };

  const handleCopyOrderDraft = async () => {
    try {
      await navigator.clipboard?.writeText(customDraftText);
      setDraftCopied(true);
      window.setTimeout(() => setDraftCopied(false), 1800);
    } catch {
      // Ignore if clipboard permission is unavailable.
    }
  };

  const quickQueries: Array<{ label: string; query: string }> = [
    { label: "Asha R (9876500011)", query: "9876500011" },
    { label: "Supplied shipped (DB10231)", query: "DB10231" },
    { label: "AWB lookup (BD772110)", query: "BD772110" },
  ];
  if (overview?.sample_delayed_order_id) {
    quickQueries.push({
      label: `Delayed >7d (${overview.sample_delayed_order_id})`,
      query: overview.sample_delayed_order_id,
    });
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Compact Internal Ops Header */}
      <div className="border-b border-border-warm pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-dark">
              Internal Support Operations
            </p>
            <h1 className="mt-1 font-display text-2xl font-medium tracking-tight text-espresso sm:text-3xl">
              OrderFlow
            </h1>
          </div>

          {overview && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-coffee">
              <span>
                <strong className="font-semibold text-espresso">
                  {overview.total_orders.toLocaleString("en-IN")}
                </strong>{" "}
                orders ({overview.supplied_orders} supplied + {overview.generated_orders} seeded)
              </span>
              <span>
                <strong className="font-semibold text-espresso">
                  {overview.open_tickets}
                </strong>{" "}
                open tickets
              </span>
              <span>
                <strong className="font-semibold text-error">
                  {overview.delayed_shipments}
                </strong>{" "}
                delayed (&gt;7d)
              </span>
            </div>
          )}
        </div>

        {/* Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center"
        >
          <label htmlFor="orderflow-search-input" className="sr-only">
            Search orders by phone number, order ID, or AWB
          </label>
          <input
            id="orderflow-search-input"
            type="search"
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder="Search by phone number, order ID (DB10231), or AWB (DL883201)…"
            className="min-h-11 w-full rounded-md border border-border-strong bg-paper px-3.5 py-2 text-sm text-espresso placeholder:text-taupe"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md bg-espresso px-5 py-2 text-sm font-semibold text-paper transition-colors hover:bg-coffee sm:flex-none"
            >
              Search
            </button>
            {searchState.status !== "idle" && (
              <button
                type="button"
                onClick={() => {
                  setQueryInput("");
                  setSearchState({ status: "idle" });
                }}
                className="inline-flex min-h-11 items-center rounded-md border border-border-strong bg-paper px-4 py-2 text-sm font-medium text-coffee hover:bg-sand"
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {/* Quick Lookup Samples */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-taupe">Quick lookup:</span>
          {quickQueries.map((item) => (
            <button
              key={item.query}
              type="button"
              onClick={() => void runSearch(item.query)}
              className="min-h-8 rounded-full border border-border-warm bg-paper px-3 py-1 font-medium text-coffee transition-colors hover:bg-sand"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Workspace: Search Results (Left) & Open Tickets (Right) */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-7">
          <OrderResultsPanel
            searchState={searchState}
            selectedDraftOrderId={selectedOrderForDraft?.order_id ?? null}
            onDraftReplyForOrder={(order) => void handleDraftReplyForOrder(order)}
            onRetrySearch={() => void runSearch(queryInput)}
          />

          {selectedOrderForDraft && (
            <section
              aria-label="Selected order reply draft"
              className="rounded-[10px] border border-espresso/25 bg-paper p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-warm pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-espresso">
                    Draft for {selectedOrderForDraft.order_id}
                  </span>
                  <OrderStatusBadge status={selectedOrderForDraft.status} />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderForDraft(null)}
                  className="text-taupe hover:text-espresso"
                >
                  Close
                </button>
              </div>

              {draftLoading ? (
                <p className="mt-3 text-taupe">Generating grounded draft…</p>
              ) : (
                <div className="mt-3">
                  <label htmlFor="selected-order-draft" className="sr-only">
                    Editable reply draft for {selectedOrderForDraft.order_id}
                  </label>
                  <textarea
                    id="selected-order-draft"
                    rows={4}
                    value={customDraftText}
                    onChange={(event) => setCustomDraftText(event.target.value)}
                    className="w-full rounded-md border border-border-strong bg-cream px-3 py-2 text-xs leading-relaxed text-espresso"
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-taupe">
                      Editable draft only — does not send messages automatically.
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyOrderDraft()}
                      className="min-h-8 rounded bg-espresso px-3 py-1 text-[11px] font-semibold text-paper hover:bg-coffee"
                    >
                      {draftCopied ? "Copied" : "Copy reply"}
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        <div className="lg:col-span-5">
          <TicketWorkflowPanel
            tickets={tickets}
            isLoading={ticketsLoading}
            errorMessage={ticketsError}
            onRetryTickets={() => loadTicketsAndOverview()}
            onLookupPhone={(phone) => void runSearch(phone)}
          />
        </div>
      </div>

      {/* Explicit Data Limitation Footer Note */}
      <p className="mt-8 border-t border-border-warm pt-4 text-xs leading-relaxed text-taupe">
        {overview?.data_limitation_note ??
          "Supplied sample orders (DB10231–DB10234) omit a shipped_at timestamp; shipment delay flags (>7 days) are never inferred from created_at."}
      </p>
    </section>
  );
}
