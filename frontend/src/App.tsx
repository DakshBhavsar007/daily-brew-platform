import { useCallback, useEffect, useState } from "react";
import { fetchHealth } from "./api/health";
import { SiteLayout } from "./components/layout/SiteLayout";
import type { HealthState } from "./components/layout/SiteFooter";
import { BrewBuddyPage } from "./pages/BrewBuddyPage";
import { LandingPage } from "./pages/LandingPage";
import { OrderFlowPage } from "./pages/OrderFlowPage";
import { StorePage } from "./pages/StorePage";
import {
  getStoreProductSlug,
  normalizeRoute,
  type AppRoute,
} from "./utils/routes";

export function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const route = normalizeRoute(pathname);
  const selectedStoreSlug = getStoreProductSlug(pathname);
  const [health, setHealth] = useState<HealthState>({ status: "loading" });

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

  return (
    <SiteLayout
      currentRoute={route}
      onNavigate={handleNavigate}
      health={health}
      onRetryHealth={() => loadHealth()}
    >
      {route === "/" ? (
        <LandingPage onNavigate={handleNavigate} />
      ) : route === "/store" ? (
        <StorePage
          selectedSlug={selectedStoreSlug}
          onSelectProductSlug={handleSelectStoreSlug}
          onNavigate={handleNavigate}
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
