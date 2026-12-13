import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OrderFlowPage } from "../pages/OrderFlowPage";

function buildFetchMock() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/api/orderflow/overview")) {
      return {
        ok: true,
        json: async () => ({
          reference_time: "2026-12-13T18:00:00",
          total_orders: 1004,
          supplied_orders: 4,
          generated_orders: 1000,
          open_tickets: 2,
          delayed_shipments: 65,
          multi_open_ticket_customers: 0,
          status_counts: { packed: 172, shipped: 202, delivered: 545, returned: 85 },
          sample_delayed_order_id: "DB20005",
          data_limitation_note:
            "Supplied sample orders omit shipped_at; never inferred from created_at.",
        }),
      };
    }

    if (url.includes("/api/orderflow/tickets")) {
      return {
        ok: true,
        json: async () => ({
          reference_time: "2026-12-13T18:00:00",
          total_tickets: 2,
          tickets: [
            {
              ticket: {
                ticket_id: "T501",
                customer_phone: "9876500011",
                created_at: "2026-11-26T11:00:00",
                channel: "whatsapp",
                message: "where is my order??",
                status: "open",
              },
              open_ticket_count: 2,
              has_multiple_open_tickets: true,
              customer_order_count: 2,
              latest_order: {
                order_id: "DB10233",
                customer_phone: "9876500011",
                customer_name: "Asha R",
                created_at: "2026-11-25T09:05:00",
                status: "packed",
                courier: "",
                awb: "",
                pincode: "560034",
                items: "Instant Coffee x3",
                total: 747,
                source: "supplied",
                shipped_at: null,
                direct_match: true,
                delay: {
                  is_delayed: false,
                  delay_status: "awaiting_dispatch",
                  days_since_shipped: null,
                  note: "Order is packed.",
                },
              },
              suggested_reply:
                "Hi Asha R, order DB10233 is currently packed and awaiting pickup.",
            },
          ],
        }),
      };
    }

    if (url.includes("/api/orderflow/search")) {
      const parsed = new URL(url, "http://localhost");
      const q = parsed.searchParams.get("q") ?? "";
      if (q === "NOTFOUND") {
        return {
          ok: true,
          json: async () => ({
            query: "NOTFOUND",
            matched_via: "none",
            total_matches: 0,
            truncated: false,
            reference_time: "2026-12-13T18:00:00",
            orders: [],
            customers: [],
            tickets: [],
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          query: q,
          matched_via: "phone",
          total_matches: 2,
          truncated: false,
          reference_time: "2026-12-13T18:00:00",
          orders: [
            {
              order_id: "DB20005",
              customer_phone: "9876500011",
              customer_name: "Asha R",
              created_at: "2026-12-01T10:00:00",
              status: "shipped",
              courier: "Delhivery",
              awb: "DL555111",
              pincode: "560034",
              items: "Cold Brew 6-pack x1",
              total: 540,
              source: "generated",
              shipped_at: "2026-12-02T10:00:00",
              direct_match: true,
              delay: {
                is_delayed: true,
                delay_status: "delayed",
                days_since_shipped: 11.3,
                note: "Shipped 11.3 days ago (> 7 days).",
              },
            },
            {
              order_id: "DB10231",
              customer_phone: "9876500011",
              customer_name: "Asha R",
              created_at: "2026-11-20T10:12:00",
              status: "shipped",
              courier: "Delhivery",
              awb: "DL883201",
              pincode: "560034",
              items: "Cold Brew 6-pack x1",
              total: 540,
              source: "supplied",
              shipped_at: null,
              direct_match: false,
              delay: {
                is_delayed: false,
                delay_status: "missing_ship_date",
                days_since_shipped: null,
                note: "Ship date unavailable.",
              },
            },
          ],
          customers: [
            {
              customer_phone: "9876500011",
              customer_name: "Asha R",
              order_count: 2,
              open_ticket_count: 2,
              has_multiple_open_tickets: true,
              has_delayed_order: true,
            },
          ],
          tickets: [],
        }),
      };
    }

    return { ok: false, status: 404, json: async () => ({ detail: "Not found" }) };
  });
}

describe("OrderFlowPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders open tickets with multiple-ticket badge and editable suggested reply", async () => {
    vi.stubGlobal("fetch", buildFetchMock());
    render(<OrderFlowPage />);

    await waitFor(() => {
      expect(screen.getByText("T501")).toBeInTheDocument();
    });

    expect(screen.getByText("Multiple open tickets (2)")).toBeInTheDocument();
    expect(screen.getByText("DB10233")).toBeInTheDocument();

    const textarea = screen.getByLabelText("Suggested reply (editable)") as HTMLTextAreaElement;
    expect(textarea.value).toContain("DB10233");

    fireEvent.change(textarea, { target: { value: "Edited custom support message." } });
    expect(textarea.value).toBe("Edited custom support message.");

    fireEvent.click(screen.getByRole("button", { name: "Reset draft" }));
    expect(textarea.value).toContain("DB10233");
  });

  it("searches orders and shows delayed flag vs missing ship date without false alarms", async () => {
    vi.stubGlobal("fetch", buildFetchMock());
    render(<OrderFlowPage />);

    await waitFor(() => {
      expect(screen.getByText("T501")).toBeInTheDocument();
    });

    const input = screen.getByLabelText("Search orders by phone number, order ID, or AWB");
    fireEvent.change(input, { target: { value: "9876500011" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(screen.getAllByText("DB20005").length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText(/Delayed >7d/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ship date unavailable").length).toBeGreaterThan(0);

    fireEvent.change(input, { target: { value: "NOTFOUND" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(screen.getByText(/No orders found for/i)).toBeInTheDocument();
    });
  });
});
