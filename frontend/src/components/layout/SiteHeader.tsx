import { useState } from "react";
import { NAV_ITEMS, type AppRoute } from "../../utils/routes";

interface SiteHeaderProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function SiteHeader({ currentRoute, onNavigate }: SiteHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="border-b border-copper/25 bg-espresso text-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <a
          href="/"
          onClick={(event) => {
            event.preventDefault();
            handleNavClick("/");
          }}
          className="inline-flex min-h-11 items-center gap-3 rounded-md pr-2 text-paper transition-opacity hover:opacity-90"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-terracotta/50 bg-coffee text-cream"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3c4.5 0 7.5 3.6 7.5 8.5S16.5 21 12 21 4.5 16.4 4.5 11.5 7.5 3 12 3Z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3.5c-1.4 2.8-1.4 5.7 0 8.5s1.4 5.7 0 8.5"
              />
            </svg>
          </span>
          <span className="flex flex-col">
            <span className="font-display text-lg font-medium tracking-tight leading-none">
              Daily Brew
            </span>
            <span className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em] text-cream/70">
              Coffee &amp; Operations
            </span>
          </span>
        </a>

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex md:items-center md:gap-1">
          {NAV_ITEMS.map((item) => {
            const active = currentRoute === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  handleNavClick(item.path);
                }}
                className={`inline-flex min-h-10 items-center rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-coffee text-paper"
                    : "text-cream/80 hover:bg-coffee/60 hover:text-paper"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-primary-nav"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-coffee bg-coffee/50 text-cream transition-colors hover:bg-coffee md:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-5 w-5"
            aria-hidden="true"
          >
            {mobileMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen ? (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile navigation"
          className="border-t border-coffee bg-espresso px-4 py-3 md:hidden"
        >
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = currentRoute === item.path;
              return (
                <li key={item.path}>
                  <a
                    href={item.path}
                    aria-current={active ? "page" : undefined}
                    onClick={(event) => {
                      event.preventDefault();
                      handleNavClick(item.path);
                    }}
                    className={`flex min-h-11 items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-coffee text-paper"
                        : "text-cream/85 hover:bg-coffee/60 hover:text-paper"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs text-cream/65">{item.shortNote}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
