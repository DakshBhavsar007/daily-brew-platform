import { useState } from "react";
import type { ProductData } from "../../types/store";
import { computeSavings, formatInr } from "../../utils/productCatalog";
import { ProductVisual } from "./ProductVisual";

interface ProductCatalogGridProps {
  products: readonly ProductData[];
  selectedSlug: string;
  onSelectProduct: (slug: string) => void;
  onAddPack: (product: ProductData, quantity: number) => void;
}

export function ProductCatalogGrid({
  products,
  selectedSlug,
  onSelectProduct,
  onAddPack,
}: ProductCatalogGridProps) {
  const [recentAddedId, setRecentAddedId] = useState<string | null>(null);
  const [collectionImgError, setCollectionImgError] = useState(false);

  const handleQuickAdd = (product: ProductData) => {
    if (product.price === null) {
      return;
    }
    onAddPack(product, 1);
    setRecentAddedId(product.id);
    window.setTimeout(() => {
      setRecentAddedId((curr) => (curr === product.id ? null : curr));
    }, 1600);
  };

  return (
    <section
      id="cold-brew-collection"
      aria-labelledby="store-catalog-heading"
      className="border-b border-border-warm bg-cream"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div
          className={`grid grid-cols-1 items-center gap-6 border-b border-border-warm pb-8 ${
            collectionImgError ? "" : "lg:grid-cols-12 lg:gap-10"
          }`}
        >
          <div className={collectionImgError ? "max-w-2xl" : "lg:col-span-5"}>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-dark">
              The Collection
            </p>
            <h2
              id="store-catalog-heading"
              className="mt-1.5 font-display text-2xl font-medium tracking-tight text-espresso sm:text-3xl"
            >
              Small-Batch Cold Brew Packs
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-coffee/90">
              Both varieties start from our slow-steeped 100% roasted Arabica cold brew base in 200 ml × 6 glass bottle packs (refrigerate at 2–6°C) — choose unflavored Classic Black or Hazelnut with natural hazelnut flavoring.
            </p>
          </div>

          {!collectionImgError && (
            <figure className="m-0 overflow-hidden rounded-lg border border-border-warm bg-[#EFE7DA] lg:col-span-7">
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#EFE7DA]">
                <img
                  src="/images/cold-brew-collection.jpg"
                  alt="Daily Brew Classic Cold Brew and Hazelnut Cold Brew 200 ml amber glass bottles side by side on stone beside iced coffee, roasted beans, and hazelnuts"
                  loading="eager"
                  onError={() => setCollectionImgError(true)}
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </figure>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
          {products.map((product) => {
            const isSelected = product.slug === selectedSlug;
            const savings = computeSavings(product.price, product.mrp);
            const justAdded = recentAddedId === product.id;

            return (
              <article
                key={product.id}
                className={`group flex flex-col justify-between rounded-lg border bg-paper p-5 shadow-[var(--db-shadow-card)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--db-shadow-card-hover)] sm:p-6 ${
                  isSelected
                    ? "border-espresso/80 ring-1 ring-espresso/10"
                    : "border-border-warm hover:border-copper/60"
                }`}
              >
                <div>
                  <ProductVisual
                    image={product.image}
                    productName={product.name}
                    packSize={product.packSize}
                    compact
                  />

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold uppercase tracking-[0.12em] text-terracotta-dark">
                      {product.image.badge} · {product.packSize}
                    </span>
                    {savings ? (
                      <span className="font-semibold text-success">
                        {savings.discountPercent}% off MRP
                      </span>
                    ) : (
                      <span className="text-taupe">No added sugar</span>
                    )}
                  </div>

                  <h3 className="mt-2 font-display text-xl font-medium tracking-tight text-espresso sm:text-2xl">
                    {product.name}
                  </h3>

                  <p className="mt-1 text-xs font-medium text-coffee/80">
                    {product.subtitle}
                  </p>

                  <p className="mt-2.5 text-sm leading-relaxed text-coffee/90">
                    {product.description}
                  </p>
                </div>

                <div className="mt-6 space-y-4 border-t border-border-warm pt-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    {product.price !== null ? (
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="text-2xl font-semibold tabular-nums text-espresso">
                          {formatInr(product.price)}
                        </span>
                        {product.mrp !== null && product.mrp > product.price && (
                          <span className="text-sm tabular-nums text-taupe line-through">
                            MRP {formatInr(product.mrp)}
                          </span>
                        )}
                        {savings && (
                          <span className="text-xs font-semibold text-success">
                            Save {formatInr(savings.savingsAmount)}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm font-semibold text-espresso">
                          Pricing pending in catalog
                        </p>
                        <p className="text-xs text-taupe">
                          Price &amp; MRP omitted in assignment brief
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row md:flex-col lg:flex-row">
                    {product.price !== null ? (
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        className="inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-md bg-espresso px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-coffee"
                      >
                        {justAdded ? "Added to bag ✓" : `Add pack · ${formatInr(product.price)}`}
                      </button>
                    ) : (
                      <span className="inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-md border border-border-warm bg-cream px-4 py-2 text-xs font-medium text-taupe">
                        Price pending confirmation
                      </span>
                    )}

                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectProduct(product.slug)}
                      className={`inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                        isSelected
                          ? "border border-espresso bg-sand text-espresso"
                          : "border border-border-strong bg-paper text-espresso hover:border-espresso/60 hover:bg-cream"
                      }`}
                    >
                      {isSelected ? "Viewing details" : "View details"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
