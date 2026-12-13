import type { PromoEvaluationResult, PromoOfferConfig } from "../types/store";

// Require explicit ISO-8601 date + time + offset (e.g. +05:30 or Z) to prevent UTC vs local midnight ambiguity.
const EXPLICIT_TZ_ISO_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

function parseStrictTimestamp(raw: unknown, fieldName: string): number {
  if (typeof raw !== "string" || !EXPLICIT_TZ_ISO_RE.test(raw.trim())) {
    throw new Error(
      `Invalid "${fieldName}": expected ISO-8601 timestamp with timezone offset (e.g. 2026-12-01T00:00:00+05:30).`,
    );
  }
  const ms = Date.parse(raw.trim());
  if (Number.isNaN(ms)) {
    throw new Error(`Invalid calendar date in "${fieldName}": "${raw}".`);
  }
  return ms;
}

export function validatePromoConfig(raw: unknown): {
  offer: PromoOfferConfig;
  startMs: number;
  endMs: number;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Promotional offer configuration is missing or not an object.");
  }

  const obj = raw as Record<string, unknown>;
  if (typeof obj.enabled !== "boolean") {
    throw new Error('Promotional offer "enabled" must be a boolean.');
  }
  if (typeof obj.title !== "string" || !obj.title.trim()) {
    throw new Error('Promotional offer "title" must be a non-empty string.');
  }
  if (typeof obj.description !== "string" || !obj.description.trim()) {
    throw new Error('Promotional offer "description" must be a non-empty string.');
  }

  const startMs = parseStrictTimestamp(obj.startDate, "startDate");
  const endMs = parseStrictTimestamp(obj.endDate, "endDate");
  if (endMs < startMs) {
    throw new Error(
      'Promotional offer "endDate" cannot be earlier than "startDate".',
    );
  }

  const couponCode =
    typeof obj.couponCode === "string" && obj.couponCode.trim()
      ? obj.couponCode.trim()
      : undefined;

  return {
    offer: {
      enabled: obj.enabled,
      title: obj.title.trim(),
      description: obj.description.trim(),
      couponCode,
      startDate: String(obj.startDate).trim(),
      endDate: String(obj.endDate).trim(),
    },
    startMs,
    endMs,
  };
}

/**
 * Evaluate whether a promotional offer should be displayed at `now`.
 * Start and end instants are inclusive: startMs <= nowMs <= endMs.
 * Invalid or missing configurations fail safely with isActive = false and an error message.
 */
export function evaluatePromoOffer(
  raw: unknown,
  now: Date = new Date(),
): PromoEvaluationResult {
  try {
    const { offer, startMs, endMs } = validatePromoConfig(raw);
    if (!offer.enabled) {
      return { status: "disabled", isActive: false, offer, error: null };
    }

    const nowMs = now.getTime();
    if (Number.isNaN(nowMs)) {
      return {
        status: "invalid",
        isActive: false,
        offer: null,
        error: "Evaluation reference Date is invalid.",
      };
    }

    if (nowMs < startMs) {
      return { status: "upcoming", isActive: false, offer, error: null };
    }
    if (nowMs > endMs) {
      return { status: "expired", isActive: false, offer, error: null };
    }
    return { status: "active", isActive: true, offer, error: null };
  } catch (err) {
    return {
      status: "invalid",
      isActive: false,
      offer: null,
      error: err instanceof Error ? err.message : "Invalid promo configuration.",
    };
  }
}

export function formatOfferDateRange(startDateIso: string, endDateIso: string): string {
  const formatter = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  return `${formatter.format(new Date(startDateIso))} – ${formatter.format(new Date(endDateIso))} (IST)`;
}
