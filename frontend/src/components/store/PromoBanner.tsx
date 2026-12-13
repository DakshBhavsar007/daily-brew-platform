import { useEffect, useState } from "react";
import defaultPromoConfig from "../../data/promoOffer.json";
import { evaluatePromoOffer, formatOfferDateRange } from "../../utils/promo";

interface PromoBannerProps {
  config?: unknown;
  now?: Date;
}

export function PromoBanner({
  config = defaultPromoConfig,
  now,
}: PromoBannerProps) {
  const [copied, setCopied] = useState(false);
  const evaluation = evaluatePromoOffer(config, now ?? new Date());

  useEffect(() => {
    if (evaluation.status === "invalid" && evaluation.error) {
      console.error("[PromoBanner config error]", evaluation.error);
    }
  }, [evaluation.status, evaluation.error]);

  if (!evaluation.isActive || !evaluation.offer) {
    return null;
  }

  const { offer } = evaluation;

  const handleCopyCoupon = async () => {
    if (!offer.couponCode) {
      return;
    }
    try {
      await navigator.clipboard?.writeText(offer.couponCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts; ignore silently.
    }
  };

  return (
    <div
      role="region"
      aria-label="Promotional offer"
      className="border-y border-copper/35 bg-coffee text-paper"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center rounded bg-copper px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-paper">
            Offer
          </span>
          <span className="font-display text-base font-medium text-paper">{offer.title}</span>
          <span className="text-cream/90">{offer.description}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          {offer.couponCode && (
            <button
              type="button"
              onClick={() => void handleCopyCoupon()}
              aria-label={`Copy coupon code ${offer.couponCode}`}
              className="inline-flex min-h-8 items-center gap-1.5 rounded border border-cream/35 bg-espresso/60 px-2.5 py-1 font-mono text-xs font-semibold tracking-wider text-cream transition-colors hover:bg-espresso"
            >
              <span>{offer.couponCode}</span>
              <span className="font-sans text-[11px] font-normal text-cream/80">
                {copied ? "Copied" : "Copy"}
              </span>
            </button>
          )}
          <span className="text-cream/75">
            {formatOfferDateRange(offer.startDate, offer.endDate)}
          </span>
        </div>
      </div>
    </div>
  );
}
