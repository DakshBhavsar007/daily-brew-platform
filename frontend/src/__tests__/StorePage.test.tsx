import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import promoOfferConfig from "../data/promoOffer.json";
import { PromoBanner } from "../components/store/PromoBanner";
import { BrewBuddyPage } from "../pages/BrewBuddyPage";
import { StorePage } from "../pages/StorePage";
import { getStoreProductSlug, normalizeRoute } from "../utils/routes";

function StatefulStoreWrapper({
  initialSlug = null,
  promoNow = new Date("2026-12-13T18:30:00+05:30"),
  promoConfig = promoOfferConfig,
}: {
  initialSlug?: string | null;
  promoNow?: Date;
  promoConfig?: unknown;
}) {
  const [slug, setSlug] = useState<string | null>(initialSlug);
  return (
    <StorePage
      selectedSlug={slug}
      onSelectProductSlug={setSlug}
      onNavigate={() => {}}
      promoConfigOverride={promoConfig}
      promoNowOverride={promoNow}
    />
  );
}

describe("Daily Brew Store UI & PromoBanner", () => {
  it("renders Classic Cold Brew by default with price, MRP, benefits, FAQs, and sample reviews", () => {
    render(<StatefulStoreWrapper />);

    expect(screen.getByRole("region", { name: "Promotional offer" })).toBeInTheDocument();
    expect(screen.getByText(/Winter Cold Brew Offer/i)).toBeInTheDocument();

    const detail = screen.getByRole("article", { name: "Daily Brew Classic Cold Brew" });
    expect(within(detail).getByText("₹540")).toBeInTheDocument();
    expect(within(detail).getByText("MRP ₹600")).toBeInTheDocument();
    expect(within(detail).getByText(/Save ₹60 \(10% off\)/)).toBeInTheDocument();
    expect(within(detail).getByText("Ready to pour anytime")).toBeInTheDocument();
    expect(within(detail).getByText(/Filtered water · 100% roasted Arabica coffee/)).toBeInTheDocument();
    expect(
      within(detail).getByText("How should I store Daily Brew Classic Cold Brew?"),
    ).toBeInTheDocument();
    expect(
      within(detail).getByText(/not verified customer reviews/i),
    ).toBeInTheDocument();
  });

  it("supports switching from Classic Cold Brew to Hazelnut Cold Brew through the same template", () => {
    render(<StatefulStoreWrapper />);

    const viewButtons = screen.getAllByRole("button", { name: "View details" });
    fireEvent.click(viewButtons[0]);

    const detail = screen.getByRole("article", { name: "Daily Brew Hazelnut Cold Brew" });
    expect(detail).toBeInTheDocument();
    expect(within(detail).getByText("Pricing pending in catalog")).toBeInTheDocument();
    expect(within(detail).getByText("Roasted hazelnut finish")).toBeInTheDocument();
    expect(within(detail).getByText("Natural hazelnut flavoring")).toBeInTheDocument();
    expect(
      within(detail).getByText("How is Hazelnut Cold Brew different from Classic Cold Brew?"),
    ).toBeInTheDocument();
  });

  it("toggles FAQ accordion items and normalizes /store/:slug routes", () => {
    expect(normalizeRoute("/store")).toBe("/store");
    expect(normalizeRoute("/store/hazelnut-cold-brew")).toBe("/store");
    expect(getStoreProductSlug("/store")).toBeNull();
    expect(getStoreProductSlug("/store/hazelnut-cold-brew")).toBe("hazelnut-cold-brew");

    render(<StatefulStoreWrapper />);
    const secondFaqButton = screen.getByRole("button", {
      name: /How much caffeine is in one bottle\?/i,
    });
    expect(secondFaqButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(secondFaqButton);
    expect(secondFaqButton).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText(/One 200 ml bottle of Daily Brew cold brew contains about 150 mg/i),
    ).toBeInTheDocument();
  });

  it("updates the shopping bag preview without fake checkout", () => {
    render(<StatefulStoreWrapper />);

    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: /Add to bag/i }));

    const bag = screen.getByRole("complementary", { name: "Shopping bag preview" });
    expect(within(bag).getByText(/2 packs/)).toBeInTheDocument();
    expect(within(bag).getByText(/Subtotal: ₹1,080/)).toBeInTheDocument();
  });

  it("hides PromoBanner outside dates, when disabled, and on malformed config", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { rerender } = render(
      <PromoBanner
        config={promoOfferConfig}
        now={new Date("2026-11-25T10:00:00+05:30")}
      />,
    );
    expect(screen.queryByRole("region", { name: "Promotional offer" })).toBeNull();

    rerender(
      <PromoBanner
        config={promoOfferConfig}
        now={new Date("2027-01-05T10:00:00+05:30")}
      />,
    );
    expect(screen.queryByRole("region", { name: "Promotional offer" })).toBeNull();

    rerender(
      <PromoBanner
        config={{ ...promoOfferConfig, enabled: false }}
        now={new Date("2026-12-13T18:30:00+05:30")}
      />,
    );
    expect(screen.queryByRole("region", { name: "Promotional offer" })).toBeNull();

    rerender(<PromoBanner config={{ enabled: true, title: "" }} />);
    expect(screen.queryByRole("region", { name: "Promotional offer" })).toBeNull();
    expect(errorSpy).toHaveBeenCalled();

    errorSpy.mockRestore();
  });

  it("preserves Brew Buddy page rendering cleanly", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: "pending_live_evaluation",
          question_count: 15,
          provider: "gemini",
          model: "gemini-2.5-flash",
          has_valid_api_key: false,
          results: null,
        }),
      }),
    );

    render(<BrewBuddyPage />);
    expect(screen.getByRole("heading", { name: "Brew Buddy" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Optimized (BM25)" })).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
