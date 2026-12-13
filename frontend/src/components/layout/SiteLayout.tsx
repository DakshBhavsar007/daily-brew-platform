import type { ReactNode } from "react";
import { normalizeRoute, type AppRoute } from "../../utils/routes";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter, type HealthState } from "./SiteFooter";

interface SiteLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onNavigatePath?: (path: string) => void;
  health: HealthState;
  onRetryHealth: () => void;
  children: ReactNode;
}

export function SiteLayout({
  currentRoute,
  onNavigate,
  onNavigatePath,
  health,
  onRetryHealth,
  children,
}: SiteLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-espresso">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-espresso focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-paper"
      >
        Skip to main content
      </a>

      <SiteHeader currentRoute={currentRoute} onNavigate={onNavigate} />

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <SiteFooter
        health={health}
        onRetryHealth={onRetryHealth}
        onNavigatePath={
          onNavigatePath ?? ((path) => onNavigate(normalizeRoute(path)))
        }
      />
    </div>
  );
}
