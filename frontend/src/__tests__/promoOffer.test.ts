import { describe, expect, it } from "vitest";
import promoOfferConfig from "../data/promoOffer.json";
import { evaluatePromoOffer } from "../utils/promo";

describe("Promotional offer date-window and config validation", () => {
  it("hides the banner before the configured start date", () => {
    const beforeStart = new Date("2026-11-30T23:59:59+05:30");
    const result = evaluatePromoOffer(promoOfferConfig, beforeStart);

    expect(result.isActive).toBe(false);
    expect(result.status).toBe("upcoming");
  });

  it("shows the banner at the exact start date, during the window, and through the final second", () => {
    const atStart = new Date("2026-12-01T00:00:00+05:30");
    const during = new Date("2026-12-13T18:30:00+05:30");
    const atEndSecond = new Date("2026-12-31T23:59:59+05:30");
    const atEndSubsecond = new Date("2026-12-31T23:59:59.500+05:30");
    const atEndMillisecond = new Date("2026-12-31T23:59:59.999+05:30");

    expect(evaluatePromoOffer(promoOfferConfig, atStart).isActive).toBe(true);
    expect(evaluatePromoOffer(promoOfferConfig, during).isActive).toBe(true);
    expect(evaluatePromoOffer(promoOfferConfig, atEndSecond).isActive).toBe(true);
    expect(evaluatePromoOffer(promoOfferConfig, atEndSubsecond).isActive).toBe(true);
    expect(evaluatePromoOffer(promoOfferConfig, atEndMillisecond).isActive).toBe(true);
  });

  it("handles UTC vs IST timezone boundaries consistently", () => {
    // 2026-11-30T18:30:00Z equals 2026-12-01T00:00:00+05:30
    expect(
      evaluatePromoOffer(promoOfferConfig, new Date("2026-11-30T18:30:00Z")).isActive,
    ).toBe(true);
    expect(
      evaluatePromoOffer(promoOfferConfig, new Date("2026-11-30T18:29:59Z")).isActive,
    ).toBe(false);
  });

  it("hides the banner after the configured end date", () => {
    const afterEnd = new Date("2027-01-01T00:00:00+05:30");
    const result = evaluatePromoOffer(promoOfferConfig, afterEnd);

    expect(result.isActive).toBe(false);
    expect(result.status).toBe("expired");
  });

  it("hides the banner when disabled even inside the date window", () => {
    const disabled = { ...promoOfferConfig, enabled: false };
    const result = evaluatePromoOffer(disabled, new Date("2026-12-13T18:30:00+05:30"));

    expect(result.isActive).toBe(false);
    expect(result.status).toBe("disabled");
  });

  it("fails safely on invalid or missing offer configuration", () => {
    expect(evaluatePromoOffer(null).status).toBe("invalid");
    expect(evaluatePromoOffer(null).isActive).toBe(false);

    const noTimezone = { ...promoOfferConfig, startDate: "2026-12-01" };
    expect(evaluatePromoOffer(noTimezone).status).toBe("invalid");

    const invertedDates = {
      ...promoOfferConfig,
      startDate: "2026-12-20T00:00:00+05:30",
      endDate: "2026-12-10T00:00:00+05:30",
    };
    const invertedResult = evaluatePromoOffer(invertedDates);
    expect(invertedResult.isActive).toBe(false);
    expect(invertedResult.status).toBe("invalid");
    expect(invertedResult.error).toMatch(/earlier than/i);
  });
});
