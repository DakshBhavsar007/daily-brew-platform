import { useEffect, useMemo, useRef, useState } from "react";
import type { ProductData } from "../types/store";
import { formatInr, loadStoreCatalog } from "../utils/productCatalog";
import type { AppRoute } from "../utils/routes";
import { ProductCatalogGrid } from "../components/store/ProductCatalogGrid";
import { ProductDetailTemplate } from "../components/store/ProductDetailTemplate";
import { PromoBanner } from "../components/store/PromoBanner";

interface BagItem {
  product: ProductData;
  quantity: number;
}

interface StorePageProps {
  selectedSlug: string | null;
  onSelectProductSlug: (slug: string) => void;
  onNavigate: (route: AppRoute) => void;
  promoConfigOverride?: unknown;
  promoNowOverride?: Date;
}

export function StorePage({
  selectedSlug,
  onSelectProductSlug,
  onNavigate,
  promoConfigOverride,
  promoNowOverride,
}: StorePageProps) {
  const catalog = useMemo(() => loadStoreCatalog(), []);
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const detailRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (catalog.errors.length > 0) {
      console.error("[Store catalog validation errors]", catalog.errors);
    }
  }, [catalog.errors]);

  const activeProduct = useMemo(() => {
    if (catalog.products.length === 0) {
      return null;
    }
    if (selectedSlug) {
      const matched = catalog.products.find((p) => p.slug === selectedSlug);
      if (matched) {
        return matched;
      }
    }
    return catalog.products[0];
  }, [catalog.products, selectedSlug]);

  const handleSelectProduct = (slug: string) => {
    onSelectProductSlug(slug);
    if (typeof detailRef.current?.scrollIntoView === "function") {
      detailRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleAddToBag = (product: ProductData, quantity: number) => {
    setBagItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: Math.min(12, item.quantity + quantity) }
            : item,
        );
      }
      return [...prev, { product, quantity }];
    });
  };

  const totalCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = bagItems.reduce(
    (sum, item) => sum + (item.product.price ?? 0) * item.quantity,
    0,
  );

  if (!activeProduct) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div
          role="alert"
          className="rounded-[10px] border border-error/40 bg-paper p-6 text-sm text-coffee"
        >
          <p className="font-semibold text-error">Store catalog unavailable</p>
          <p className="mt-1">
            No valid product JSON entries could be loaded. Check console logs for schema details.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div>
      <PromoBanner config={promoConfigOverride} now={promoNowOverride} />

      {/* Sample Bag Summary Strip (no fake checkout/payment flow) */}
      {bagItems.length > 0 && (
        <aside
          aria-label="Shopping bag preview"
          className="border-b border-border-warm bg-sand/70"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-coffee">
              <strong className="font-semibold text-espresso">
                Bag preview ({totalCount} {totalCount === 1 ? "pack" : "packs"})
              </strong>
              <span>
                {bagItems
                  .map((item) => `${item.product.name} × ${item.quantity}`)
                  .join(", ")}
              </span>
              <span className="font-semibold tabular-nums text-espresso">
                Subtotal: {formatInr(totalAmount)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-taupe">
                Preview only — checkout is outside storefront scope
              </span>
              <button
                type="button"
                onClick={() => setBagItems([])}
                className="min-h-8 rounded border border-border-strong bg-paper px-2.5 py-1 font-medium text-espresso hover:bg-cream"
              >
                Clear bag
              </button>
            </div>
          </div>
        </aside>
      )}

      <ProductCatalogGrid
        products={catalog.products}
        selectedSlug={activeProduct.slug}
        onSelectProduct={handleSelectProduct}
      />

      <div ref={detailRef}>
        <ProductDetailTemplate
          product={activeProduct}
          onAddToBag={handleAddToBag}
          onNavigate={onNavigate}
        />
      </div>
    </div>
  );
}
