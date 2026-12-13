import type { ProductData } from "../../types/store";
import { computeSavings, formatInr } from "../../utils/productCatalog";
import { ProductVisual } from "./ProductVisual";

interface ProductCatalogGridProps {
  products: readonly ProductData[];
  selectedSlug: string;
  onSelectProduct: (slug: string) => void;
}

export function ProductCatalogGrid({
  products,
  selectedSlug,
  onSelectProduct,
}: ProductCatalogGridProps) {
  return (
    <section aria-labelledby="store-catalog-heading" className="border-b border-border-warm bg-paper">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-dark">
              Daily Brew Storefront
            </p>
            <h1
              id="store-catalog-heading"
              className="mt-1 font-display text-2xl font-medium tracking-tight text-espresso sm:text-3xl"
            >
              Small-Batch Cold Brew Packs
            </h1>
          </div>
          <p className="text-sm text-taupe">
            Select a product below to inspect details loaded from its JSON file.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {products.map((product) => {
            const isSelected = product.slug === selectedSlug;
            const savings = computeSavings(product.price, product.mrp);

            return (
              <article
                key={product.id}
                className={`flex flex-col justify-between rounded-[10px] border p-4 transition-colors sm:p-5 ${
                  isSelected
                    ? "border-espresso bg-cream"
                    : "border-border-warm bg-paper hover:border-border-strong"
                }`}
              >
                <div>
                  <ProductVisual
                    image={product.image}
                    productName={product.name}
                    packSize={product.packSize}
                    compact
                  />

                  <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-xl font-medium text-espresso">
                      {product.name}
                    </h2>
                    <span className="text-xs font-medium text-taupe">
                      {product.packSize}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-coffee/90">
                    {product.description}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-warm pt-4">
                  <div>
                    {product.price !== null ? (
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-lg font-semibold tabular-nums text-espresso">
                          {formatInr(product.price)}
                        </span>
                        {product.mrp !== null && product.mrp > product.price && (
                          <span className="text-sm tabular-nums text-taupe line-through">
                            MRP {formatInr(product.mrp)}
                          </span>
                        )}
                        {savings && (
                          <span className="text-xs font-medium text-success">
                            Save {formatInr(savings.savingsAmount)}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-taupe">
                        Pricing pending in brief
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectProduct(product.slug)}
                    className={`inline-flex min-h-10 items-center rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                      isSelected
                        ? "bg-espresso text-paper"
                        : "border border-border-strong bg-paper text-espresso hover:bg-sand"
                    }`}
                  >
                    {isSelected ? "Viewing details" : "View details"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
