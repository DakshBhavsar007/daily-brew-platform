import { useEffect, useMemo, useRef, useState } from "react";
import type { BagItem, ProductData } from "../types/store";
import {
  addBagItem,
  formatInr,
  loadStoreCatalog,
  removeBagItem,
  updateBagItemQuantity,
} from "../utils/productCatalog";
import type { AppRoute } from "../utils/routes";
import { ProductCatalogGrid } from "../components/store/ProductCatalogGrid";
import { ProductDetailTemplate } from "../components/store/ProductDetailTemplate";
import { PromoBanner } from "../components/store/PromoBanner";
import { StoreBenefitsBar } from "../components/store/StoreBenefitsBar";
import { StoreHero } from "../components/store/StoreHero";

interface StorePageProps {
  selectedSlug: string | null;
  onSelectProductSlug: (slug: string) => void;
  onNavigate: (route: AppRoute) => void;
  bagItems?: readonly BagItem[];
  onAddToBag?: (product: ProductData, quantity: number) => void;
  onUpdateBagQuantity?: (productId: string, delta: number) => void;
  onRemoveBagItem?: (productId: string) => void;
  onClearBag?: () => void;
  promoConfigOverride?: unknown;
  promoNowOverride?: Date;
}

export function StorePage({
  selectedSlug,
  onSelectProductSlug,
  onNavigate,
  bagItems: controlledBagItems,
  onAddToBag: controlledAddToBag,
  onUpdateBagQuantity: controlledUpdateBagQuantity,
  onRemoveBagItem: controlledRemoveBagItem,
  onClearBag: controlledClearBag,
  promoConfigOverride,
  promoNowOverride,
}: StorePageProps) {
  const catalog = useMemo(() => loadStoreCatalog(), []);
  const [internalBagItems, setInternalBagItems] = useState<BagItem[]>([]);
  const detailRef = useRef<HTMLDivElement | null>(null);

  const bagItems = controlledBagItems ?? internalBagItems;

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

  const featuredProduct = useMemo(
    () => catalog.products.find((p) => p.price !== null) ?? catalog.products[0] ?? null,
    [catalog.products],
  );

  const handleSelectProduct = (slug: string) => {
    onSelectProductSlug(slug);
    if (typeof detailRef.current?.scrollIntoView === "function") {
      detailRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleAddToBag = (product: ProductData, quantity: number) => {
    if (controlledAddToBag) {
      controlledAddToBag(product, quantity);
      return;
    }
    setInternalBagItems((prev) => addBagItem(prev, product, quantity));
  };

  const handleUpdateBagQuantity = (productId: string, delta: number) => {
    if (controlledUpdateBagQuantity) {
      controlledUpdateBagQuantity(productId, delta);
      return;
    }
    setInternalBagItems((prev) => updateBagItemQuantity(prev, productId, delta));
  };

  const handleRemoveBagItem = (productId: string) => {
    if (controlledRemoveBagItem) {
      controlledRemoveBagItem(productId);
      return;
    }
    setInternalBagItems((prev) => removeBagItem(prev, productId));
  };

  const handleClearBag = () => {
    if (controlledClearBag) {
      controlledClearBag();
      return;
    }
    setInternalBagItems([]);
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
      {/* 2. Large Storefront Hero */}
      <StoreHero
        featuredProduct={featuredProduct}
        onSelectFeatured={handleSelectProduct}
      />

      {/* 3. Compact Benefits Bar */}
      <StoreBenefitsBar />

      {/* Sample Bag Summary Strip (no fake checkout/payment flow) */}
      {bagItems.length > 0 && (
        <aside
          aria-label="Shopping bag preview"
          className="border-b border-copper/25 bg-sand/85"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 text-xs sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-coffee">
                <strong className="font-semibold text-espresso">
                  Bag preview ({totalCount} {totalCount === 1 ? "pack" : "packs"})
                </strong>
                <span className="font-semibold tabular-nums text-espresso">
                  Subtotal: {formatInr(totalAmount)}
                </span>
                <span className="text-taupe">
                  Preview only — checkout is outside storefront scope
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearBag}
                className="inline-flex min-h-8 self-start items-center rounded border border-border-strong bg-paper px-2.5 py-1 font-medium text-espresso transition-colors hover:bg-cream sm:self-auto"
              >
                Clear bag
              </button>
            </div>

            <ul className="flex flex-wrap gap-2">
              {bagItems.map((item) => (
                <li
                  key={item.product.id}
                  className="flex flex-wrap items-center gap-2 rounded-md border border-border-warm bg-paper px-2.5 py-1.5 text-coffee"
                >
                  <span className="font-medium text-espresso">
                    {item.product.name} × {item.quantity}
                  </span>
                  <div className="inline-flex items-center rounded border border-border-warm bg-cream">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.product.name}`}
                      onClick={() => handleUpdateBagQuantity(item.product.id, -1)}
                      className="min-h-7 min-w-7 px-1.5 font-medium text-espresso transition-colors hover:bg-sand"
                    >
                      −
                    </button>
                    <span className="min-w-5 text-center text-[11px] font-semibold tabular-nums text-espresso">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.product.name}`}
                      onClick={() => handleUpdateBagQuantity(item.product.id, 1)}
                      className="min-h-7 min-w-7 px-1.5 font-medium text-espresso transition-colors hover:bg-sand"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.product.name} from bag`}
                    onClick={() => handleRemoveBagItem(item.product.id)}
                    className="min-h-7 rounded px-1.5 text-[11px] font-medium text-error transition-colors hover:bg-error/10"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      )}

      {/* 4 & 5. Product Collection & Cards */}
      <ProductCatalogGrid
        products={catalog.products}
        selectedSlug={activeProduct.slug}
        onSelectProduct={handleSelectProduct}
        onAddPack={handleAddToBag}
      />

      {/* Reusable Product Detail Template for Active Product (/store or /store/:slug) */}
      <div ref={detailRef} className="border-b border-border-warm">
        <ProductDetailTemplate
          product={activeProduct}
          onAddToBag={handleAddToBag}
          onNavigate={onNavigate}
        />
      </div>

      {/* 6. Date-Controlled Winter Cold Brew Promotional Offer Banner */}
      <PromoBanner config={promoConfigOverride} now={promoNowOverride} />
    </div>
  );
}
