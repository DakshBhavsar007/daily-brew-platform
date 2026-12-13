import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";

function createIntegrationFetchMock({ failHealth = false } = {}) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);

    if (url.endsWith("/api/health")) {
      if (failHealth) {
        throw new Error("Connection refused");
      }
      return {
        ok: true,
        json: async () => ({
          status: "ok",
          service: "daily-brew-api",
          version: "0.1.0",
          environment: "development",
        }),
      };
    }

    if (url.includes("/api/brew-buddy/evaluation")) {
      return {
        ok: true,
        json: async () => ({
          status: "pending_live_evaluation",
          question_count: 15,
          provider: "gemini",
          model: "gemini-2.5-flash",
          has_valid_api_key: false,
          results: null,
        }),
      };
    }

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
          sample_delayed_order_id: "DB20730",
          data_limitation_note: "Supplied sample orders omit shipped_at.",
        }),
      };
    }

    if (url.includes("/api/orderflow/tickets")) {
      return {
        ok: true,
        json: async () => ({
          reference_time: "2026-12-13T18:00:00",
          total_tickets: 2,
          tickets: [],
        }),
      };
    }

    return { ok: false, status: 404, json: async () => ({ detail: "Not found" }) };
  });
}

describe("Platform integration & cross-module navigation", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/");
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("navigates across Overview, Daily Brew Store, Brew Buddy AI, and OrderFlow with live API status", async () => {
    vi.stubGlobal("fetch", createIntegrationFetchMock());
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /Quiet mornings, thoughtfully brewed\./i }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/API connected \(development · v0\.1\.0\)/i)).toBeInTheDocument();
    });

    // Navigate to Daily Brew Store
    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    fireEvent.click(nav.querySelector('a[href="/store"]')!);
    expect(window.location.pathname).toBe("/store");
    expect(
      screen.getByRole("heading", { name: "Small-Batch Cold Brew Packs" }),
    ).toBeInTheDocument();

    // Jump from Store to Brew Buddy support link
    fireEvent.click(
      screen.getByRole("button", { name: /Have a product question\? Ask Brew Buddy/i }),
    );
    expect(window.location.pathname).toBe("/brew-buddy");
    expect(screen.getByRole("heading", { name: "Brew Buddy" })).toBeInTheDocument();

    // Navigate to OrderFlow
    fireEvent.click(nav.querySelector('a[href="/orderflow"]')!);
    expect(window.location.pathname).toBe("/orderflow");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "OrderFlow" })).toBeInTheDocument();
    });
  });

  it("shows backend offline error state and supports retrying healthcheck", async () => {
    const fetchMock = createIntegrationFetchMock({ failHealth: true });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Backend offline \(Connection refused\)/i)).toBeInTheDocument();
    });

    vi.stubGlobal("fetch", createIntegrationFetchMock({ failHealth: false }));
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(screen.getByText(/API connected \(development · v0\.1\.0\)/i)).toBeInTheDocument();
    });
  });

  it("persists shopping bag items when navigating across modules", async () => {
    vi.stubGlobal("fetch", createIntegrationFetchMock());
    window.history.replaceState({}, "", "/store");
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Add to bag/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Add to bag/i }));
    const initialBag = screen.getByRole("complementary", { name: "Shopping bag preview" });
    expect(within(initialBag).getByText(/1 pack\b/i)).toBeInTheDocument();
    expect(within(initialBag).getByText(/₹540/)).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    fireEvent.click(nav.querySelector('a[href="/brew-buddy"]')!);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: /^Brew Buddy$/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(nav.querySelector('a[href="/store"]')!);
    await waitFor(() => {
      expect(
        screen.getByRole("complementary", { name: "Shopping bag preview" }),
      ).toBeInTheDocument();
    });
    const persistedBag = screen.getByRole("complementary", { name: "Shopping bag preview" });
    expect(within(persistedBag).getByText(/1 pack\b/i)).toBeInTheDocument();
    expect(within(persistedBag).getByText(/Subtotal: ₹540/i)).toBeInTheDocument();
  });

  it("renders a 404 page with navigation recovery for unknown URLs", async () => {
    vi.stubGlobal("fetch", createIntegrationFetchMock());
    window.history.replaceState({}, "", "/unknown-brew-path");
    render(<App />);

    expect(
      screen.getByRole("heading", { level: 1, name: /We couldn't find that page\./i }),
    ).toBeInTheDocument();
    expect(screen.getByText("/unknown-brew-path")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back to Overview" }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Quiet mornings, thoughtfully brewed\./i }),
      ).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe("/");
  });
});
