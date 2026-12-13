import { useEffect, useState } from "react";
import type { ProductData } from "../../types/store";
import { computeSavings, formatInr } from "../../utils/productCatalog";
import type { AppRoute } from "../../utils/routes";
import { FaqAccordion } from "./FaqAccordion";
import { ProductVisual } from "./ProductVisual";

interface ProductDetailTemplateProps {
  product: ProductData;
  onAddToBag: (product: ProductData, quantity: number) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ProductDetailTemplate({
  product,
  onAddToBag,
  onNavigate,
}: ProductDetailTemplateProps) {
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setAddedFeedback(false);
  }, [product.id]);

  const savings = computeSavings(product.price, product.mrp);

  const handleAdd = () => {
    if (product.price === null) {
      return;
    }
    onAddToBag(product, quantity);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <article aria-labelledby="product-detail-title" className="bg-cream">
      {/* Main Product Hero */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Visual & Spec Strip */}
          <div className="lg:col-span-5">
            <div className="mx-auto max-w-[420px] lg:mx-0">
              <ProductVisual
                image={product.image}
                productName={product.name}
                packSize={product.packSize}
              />
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-border-warm pt-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="font-semibold uppercase tracking-[0.1em] text-taupe">
                  Pack Size
                </dt>
                <dd className="mt-1 font-medium text-espresso">{product.packSize}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-[0.1em] text-taupe">
                  Caffeine
                </dt>
                <dd className="mt-1 font-medium text-espresso">{product.caffeineInfo}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-[0.1em] text-taupe">
                  Storage
                </dt>
                <dd className="mt-1 font-medium text-espresso">{product.storageNote}</dd>
              </div>
            </dl>
          </div>

          {/* Product Details & Add to Bag */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-dark">
              {product.category} · {product.packSize}
            </p>
            <h2
              id="product-detail-title"
              className="mt-2 font-display text-3xl font-medium tracking-tight text-espresso sm:text-4xl"
            >
              {product.name}
            </h2>
            <p className="mt-2 text-base font-medium text-coffee">{product.subtitle}</p>
            <p className="mt-4 text-sm leading-relaxed text-coffee sm:text-base">
              {product.description}
            </p>

            {/* Price Presentation */}
            <div className="mt-6 rounded-[10px] border border-border-warm bg-paper p-5">
              {product.price !== null ? (
                <div>
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-3xl font-semibold tabular-nums text-espresso">
                      {formatInr(product.price)}
                    </span>
                    {product.mrp !== null && product.mrp > product.price && (
                      <span className="text-base tabular-nums text-taupe line-through">
                        MRP {formatInr(product.mrp)}
                      </span>
                    )}
                    {savings && (
                      <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
                        Save {formatInr(savings.savingsAmount)} ({savings.discountPercent}% off)
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-taupe">
                    Ships in 1–2 business days · Delivery takes 3–7 business days
                  </p>

                  {/* Quantity & Add to Bag */}
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center rounded-md border border-border-strong bg-cream">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="min-h-11 min-w-11 text-base font-medium text-espresso transition-colors hover:bg-sand"
                      >
                        −
                      </button>
                      <span
                        aria-live="polite"
                        className="min-w-8 text-center text-sm font-semibold tabular-nums text-espresso"
                      >
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQuantity((q) => Math.min(6, q + 1))}
                        className="min-h-11 min-w-11 text-base font-medium text-espresso transition-colors hover:bg-sand"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleAdd}
                      className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md bg-espresso px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-coffee sm:flex-none"
                    >
                      {addedFeedback
                        ? "Added to bag"
                        : `Add to bag · ${formatInr(product.price * quantity)}`}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-semibold text-espresso">
                    Pricing pending in catalog
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-taupe">
                    {product.pricingNote ??
                      "Price and MRP are not yet configured for this product JSON."}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate("/brew-buddy")}
                    className="mt-4 inline-flex min-h-10 items-center rounded-md border border-border-strong bg-cream px-4 py-2 text-xs font-medium text-espresso transition-colors hover:bg-sand"
                  >
                    Ask Brew Buddy about this pack
                  </button>
                </div>
              )}
            </div>

            {/* Quick Ingredients Preview */}
            <div className="mt-6 border-t border-border-warm pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-taupe">
                Ingredients
              </h3>
              <p className="mt-1.5 text-sm font-medium text-espresso">
                {product.ingredients.join(" · ")}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-taupe">
                {product.dietaryNotes}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Product Benefits */}
      <section
        aria-labelledby="benefits-heading"
        className="border-t border-border-warm bg-paper"
      >
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <h3
            id="benefits-heading"
            className="font-display text-xl font-medium text-espresso sm:text-2xl"
          >
            Why this cold brew
          </h3>
          <ol className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {product.benefits.map((benefit, idx) => (
              <li
                key={benefit.title}
                className="border-t border-border-strong pt-4"
              >
                <span className="text-xs font-semibold tracking-[0.14em] text-terracotta-dark">
                  0{idx + 1}
                </span>
                <h4 className="mt-2 text-base font-semibold text-espresso">
                  {benefit.title}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-coffee/90">
                  {benefit.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Serving Instructions & Ingredients Detail */}
      <section className="border-t border-border-warm bg-cream">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:px-8">
          <div>
            <h3 className="font-display text-xl font-medium text-espresso sm:text-2xl">
              How to serve
            </h3>
            <ol className="mt-4 space-y-3 text-sm leading-relaxed text-coffee">
              {product.servingInstructions.map((step, idx) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border-strong bg-paper text-xs font-semibold text-espresso">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-[10px] border border-border-warm bg-paper p-5 sm:p-6">
            <h3 className="font-display text-xl font-medium text-espresso">
              Ingredients &amp; care
            </h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-coffee">
              {product.ingredients.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-4 border-t border-border-warm pt-3 text-xs leading-relaxed text-taupe">
              {product.dietaryNotes}
            </p>
          </div>
        </div>
      </section>

      {/* Four Product FAQs */}
      <section
        aria-labelledby="faqs-heading"
        className="border-t border-border-warm bg-paper"
      >
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
          <h3
            id="faqs-heading"
            className="font-display text-xl font-medium text-espresso sm:text-2xl"
          >
            Frequently asked questions
          </h3>
          <div className="mt-5">
            <FaqAccordion faqs={product.faqs} />
          </div>
        </div>
      </section>

      {/* Reviews Block (Explicitly Marked Sample Layout) */}
      <section
        aria-labelledby="reviews-heading"
        className="border-t border-border-warm bg-cream"
      >
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3
                id="reviews-heading"
                className="font-display text-xl font-medium text-espresso sm:text-2xl"
              >
                Customer reviews
              </h3>
              <p className="mt-1 text-xs text-taupe">{product.reviewsNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/brew-buddy")}
              className="self-start text-xs font-semibold text-terracotta-dark underline-offset-4 hover:underline sm:self-auto"
            >
              Have a product question? Ask Brew Buddy
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {product.reviews.map((review) => (
              <blockquote
                key={review.id}
                className="m-0 rounded-[10px] border border-border-warm bg-paper p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-espresso">
                    {review.author}
                  </span>
                  <span className="text-[11px] font-medium text-taupe">
                    {review.sampleLabel} · {review.rating}/5
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-semibold text-espresso">
                  {review.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-coffee/90">
                  {review.comment}
                </p>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
