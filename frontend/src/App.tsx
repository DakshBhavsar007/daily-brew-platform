import { useCallback, useEffect, useState } from "react";
import { fetchHealth } from "./api/health";
import { SiteLayout } from "./components/layout/SiteLayout";
import type { HealthState } from "./components/layout/SiteFooter";
import { BrewBuddyPage } from "./pages/BrewBuddyPage";
import { LandingPage } from "./pages/LandingPage";
import { OrderFlowPage } from "./pages/OrderFlowPage";
import { StorePage } from "./pages/StorePage";
import type { BagItem, ProductData } from "./types/store";
import {
  addBagItem,
  removeBagItem,
  updateBagItemQuantity,
} from "./utils/productCatalog";
import {
  getStoreProductSlug,
  isKnownRoute,
  normalizeRoute,
  type AppRoute,
} from "./utils/routes";

export function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const route = normalizeRoute(pathname);
  const knownRoute = isKnownRoute(pathname);
  const selectedStoreSlug = getStoreProductSlug(pathname);
  const [health, setHealth] = useState<HealthState>({ status: "loading" });
  const [bagItems, setBagItems] = useState<BagItem[]>([]);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const loadHealth = useCallback((signal?: AbortSignal) => {
    setHealth({ status: "loading" });
    fetchHealth(signal)
      .then((data) => {
        setHealth({ status: "ok", data });
      })
      .catch((error: unknown) => {
        if (signal?.aborted) {
          return;
        }
        const message =
          error instanceof Error ? error.message : "Unable to reach backend";
        setHealth({ status: "error", message });
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadHealth(controller.signal);
    return () => controller.abort();
  }, [loadHealth]);

  const handleNavigate = (nextRoute: AppRoute) => {
    if (nextRoute === pathname) {
      return;
    }
    window.history.pushState({}, "", nextRoute);
    setPathname(nextRoute);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectStoreSlug = (slug: string) => {
    const nextPath = `/store/${slug}`;
    if (nextPath === pathname) {
      return;
    }
    window.history.pushState({}, "", nextPath);
    setPathname(nextPath);
  };

  const handleNavigatePath = (nextPath: string) => {
    if (nextPath === pathname) {
      return;
    }
    window.history.pushState({}, "", nextPath);
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddToBag = (product: ProductData, quantity: number) => {
    setBagItems((prev) => addBagItem(prev, product, quantity));
  };

  const handleUpdateBagQuantity = (productId: string, delta: number) => {
    setBagItems((prev) => updateBagItemQuantity(prev, productId, delta));
  };

  const handleRemoveBagItem = (productId: string) => {
    setBagItems((prev) => removeBagItem(prev, productId));
  };

  const handleClearBag = () => {
    setBagItems([]);
  };

  return (
    <SiteLayout
      currentRoute={route}
      onNavigate={handleNavigate}
      onNavigatePath={handleNavigatePath}
      health={health}
      onRetryHealth={() => loadHealth()}
    >
      {!knownRoute ? (
        <section
          aria-labelledby="not-found-heading"
          className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-dark">
            404 · Page Not Found
          </p>
          <h1
            id="not-found-heading"
            className="mt-2 font-display text-3xl font-medium text-espresso"
          >
            We couldn&apos;t find that page.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-coffee">
            The path <code className="rounded bg-sand px-1.5 py-0.5">{pathname}</code> does not match an active Daily Brew route.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleNavigate("/")}
              className="inline-flex min-h-11 items-center rounded-md bg-espresso px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-coffee"
            >
              Back to Overview
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("/store")}
              className="inline-flex min-h-11 items-center rounded-md border border-border-strong bg-paper px-5 py-2.5 text-sm font-medium text-espresso transition-colors hover:bg-sand"
            >
              Visit Daily Brew Store
            </button>
          </div>
        </section>
      ) : route === "/" ? (
        <LandingPage onNavigate={handleNavigate} />
      ) : route === "/store" ? (
        <StorePage
          selectedSlug={selectedStoreSlug}
          onSelectProductSlug={handleSelectStoreSlug}
          onNavigate={handleNavigate}
          bagItems={bagItems}
          onAddToBag={handleAddToBag}
          onUpdateBagQuantity={handleUpdateBagQuantity}
          onRemoveBagItem={handleRemoveBagItem}
          onClearBag={handleClearBag}
        />
      ) : route === "/brew-buddy" ? (
        <BrewBuddyPage />
      ) : (
        <OrderFlowPage />
      )}
    </SiteLayout>
  );
}

export default App;
