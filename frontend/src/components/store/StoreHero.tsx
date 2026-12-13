import { useState } from "react";
import type { ProductData } from "../../types/store";
import { formatInr } from "../../utils/productCatalog";

interface StoreHeroProps {
  featuredProduct: ProductData | null;
  onSelectFeatured: (slug: string) => void;
}

export function StoreHero({ featuredProduct, onSelectFeatured }: StoreHeroProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <section
      aria-labelledby="store-hero-heading"
      className="border-b border-border-warm bg-ivory"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-9 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-14">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta-dark">
            Ready-to-Drink Cold Brew · 200 ml × 6
          </p>

          <h1
            id="store-hero-heading"
            className="mt-3 font-display text-3xl font-medium tracking-tight text-espresso sm:text-[2.75rem] sm:leading-[1.09] lg:text-5xl lg:leading-[1.08]"
          >
            Slow-steeped cold brew, bottled for clean mornings.
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-coffee">
            Slow-steeped 100% roasted Arabica cold brew in 200 ml glass bottles — smooth, low-acidity coffee with no added sugar or dairy, ready to pour straight over ice.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#cold-brew-collection"
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-espresso px-5 py-2.5 text-sm font-semibold text-paper transition-colors duration-200 hover:bg-coffee"
            >
              Shop Cold Brew Packs
            </a>

            {featuredProduct && (
              <button
                type="button"
                onClick={() => onSelectFeatured(featuredProduct.slug)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border-strong bg-paper px-5 py-2.5 text-sm font-medium text-espresso transition-colors hover:border-espresso/60 hover:bg-cream"
              >
                <span>View {featuredProduct.image.badge}</span>
                {featuredProduct.price !== null && (
                  <span className="font-semibold tabular-nums text-terracotta-dark">
                    {formatInr(featuredProduct.price)}
                  </span>
                )}
              </button>
            )}
          </div>

          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-border-warm pt-4 text-xs">
            <div>
              <dt className="font-semibold uppercase tracking-[0.1em] text-taupe">Pack</dt>
              <dd className="mt-1 font-semibold text-espresso">200 ml × 6 pack</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-[0.1em] text-taupe">Caffeine</dt>
              <dd className="mt-1 font-semibold text-espresso">~150 mg / bottle</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-[0.1em] text-taupe">Storage</dt>
              <dd className="mt-1 font-semibold text-espresso">Refrigerate 2–6°C</dd>
            </div>
          </dl>
        </div>

        {/* Right Product Photography Column */}
        <div className="lg:col-span-6">
          <figure className="m-0 overflow-hidden rounded-lg border border-border-warm bg-[#EFE7DA] shadow-[var(--db-shadow-card)]">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFE7DA]">
              {heroImgError ? (
                <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                  <p className="font-display text-2xl font-medium text-espresso">
                    Daily Brew Cold Brew
                  </p>
                  <p className="mt-2 max-w-xs text-sm text-coffee">
                    100% roasted Arabica cold-steeped in 200 ml × 6 chilled glass packs.
                  </p>
                </div>
              ) : (
                <img
                  src="/images/hero-cold-brew.jpg"
                  alt="Daily Brew Classic Cold Brew 200 ml dark amber glass bottle beside an iced coffee glass on warm beige stone with roasted Arabica beans"
                  onError={() => setHeroImgError(true)}
                  className="h-full w-full object-cover object-center"
                />
              )}
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
