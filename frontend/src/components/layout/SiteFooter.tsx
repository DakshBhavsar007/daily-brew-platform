import type { HealthStatus } from "../../api/health";

export type HealthState =
  | { status: "loading" }
  | { status: "ok"; data: HealthStatus }
  | { status: "error"; message: string };

interface SiteFooterProps {
  health: HealthState;
  onRetryHealth: () => void;
  onNavigatePath?: (path: string) => void;
}

const FOOTER_STORE_LINKS = [
  { href: "/store", label: "Cold Brew Store" },
  { href: "/store/classic-cold-brew", label: "Classic Cold Brew" },
  { href: "/store/hazelnut-cold-brew", label: "Hazelnut Cold Brew" },
] as const;

const FOOTER_PLATFORM_LINKS = [
  { href: "/", label: "Brand Overview" },
  { href: "/brew-buddy", label: "Brew Buddy AI" },
  { href: "/orderflow", label: "OrderFlow Ops" },
] as const;

export function SiteFooter({
  health,
  onRetryHealth,
  onNavigatePath,
}: SiteFooterProps) {
  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    if (!onNavigatePath) {
      return;
    }
    event.preventDefault();
    onNavigatePath(href);
  };

  return (
    <footer className="border-t border-coffee/80 bg-espresso text-cream/85">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 border-b border-coffee pb-8 md:grid-cols-12">
          <div className="space-y-2 md:col-span-6 lg:col-span-4">
            <p className="font-display text-lg font-medium text-paper">
              Daily Brew
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-cream/70">
              Cold-steeped 100% roasted Arabica cold brew bottles, roasted coffee beans, and support operations built for the Daily Brew Platform assignment.
            </p>
            <p className="pt-1 text-[11px] text-caramel">
              Storefront preview only — no live payment or checkout flow.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 text-xs md:col-span-6 lg:col-span-4">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cream/60">
                Store
              </h2>
              <ul className="mt-3 space-y-2">
                {FOOTER_STORE_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(event) => handleLinkClick(event, link.href)}
                      className="text-cream/85 transition-colors hover:text-caramel"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cream/60">
                Workspace
              </h2>
              <ul className="mt-3 space-y-2">
                {FOOTER_PLATFORM_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(event) => handleLinkClick(event, link.href)}
                      className="text-cream/85 transition-colors hover:text-caramel"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 md:col-span-12 lg:col-span-4 lg:items-end">
            <div className="text-left text-xs lg:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cream/60">
                Service Status
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 lg:justify-end">
                {health.status === "loading" && (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-coffee bg-coffee/70 px-3 py-1.5 text-cream">
                    <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
                    Checking backend API…
                  </span>
                )}

                {health.status === "ok" && (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-success/45 bg-success/20 px-3 py-1.5 font-medium text-[#CBE4D4]">
                    <span className="h-2 w-2 rounded-full bg-[#68B088]" aria-hidden="true" />
                    API connected ({health.data.environment} · v{health.data.version})
                  </span>
                )}

                {health.status === "error" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      role="status"
                      className="inline-flex items-center gap-2 rounded-full border border-error/50 bg-error/20 px-3 py-1.5 font-medium text-[#FAD3CE]"
                    >
                      <span className="h-2 w-2 rounded-full bg-[#E07A70]" aria-hidden="true" />
                      Backend offline ({health.message})
                    </span>
                    <button
                      type="button"
                      onClick={onRetryHealth}
                      className="inline-flex min-h-8 items-center rounded-md border border-cream/30 bg-coffee px-2.5 py-1 text-xs font-medium text-paper transition-colors hover:bg-coffee/70"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 text-[11px] text-cream/60 sm:flex-row sm:items-center sm:justify-between">
          <span>Daily Brew Platform · Coffee &amp; Support Operations</span>
          <span>Cold Brew: 200 ml × 6 Glass Bottles · Keep Refrigerated at 2–6°C</span>
        </div>
      </div>
    </footer>
  );
}
