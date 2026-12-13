import type { AppRoute } from "../utils/routes";

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

const COFFEE_LINEUP = [
  {
    category: "Ready-to-Drink Cold Brew",
    format: "200 ml glass bottles",
    note: "Steeped slowly in small batches for clean, low-acidity sweetness.",
  },
  {
    category: "Roasted Coffee Beans",
    format: "Whole bean & coarse grind",
    note: "Packed in airtight batches for home cold brew, pour-over, and espresso.",
  },
  {
    category: "Instant Coffee",
    format: "Single-serve & pantry jars",
    note: "Dissolves cleanly in cold water or hot milk in under a minute.",
  },
] as const;

const WORKSPACE_MODULES: ReadonlyArray<{
  part: string;
  name: string;
  route: AppRoute;
  description: string;
  status: string;
}> = [
  {
    part: "Part A",
    name: "Daily Brew Store",
    route: "/store",
    description:
      "Reusable JSON-driven product pages for Classic and Hazelnut Cold Brew with a date-controlled promotional banner.",
    status: "Available",
  },
  {
    part: "Part B",
    name: "Brew Buddy AI",
    route: "/brew-buddy",
    description:
      "Knowledge-grounded customer assistant comparing full-context baseline spend against top-k retrieval.",
    status: "Available",
  },
  {
    part: "Part C",
    name: "OrderFlow",
    route: "/orderflow",
    description:
      "Internal customer support lookup by phone, order ID, or AWB with delay flags and editable reply drafts.",
    status: "Available",
  },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  return (
    <div>
      {/* Editorial Brand Hero */}
      <section className="border-b border-border-warm bg-cream">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-start lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta-dark">
              Small-Batch D2C Coffee · India
            </p>
            <h1 className="mt-4 font-display text-3xl font-medium tracking-tight text-espresso sm:text-5xl sm:leading-[1.1]">
              Quiet mornings, thoughtfully brewed.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-coffee sm:text-lg">
              Daily Brew makes dependable everyday coffee — slow-steeped cold brew bottles,
              whole coffee beans, and quick instant blends — alongside the support tools that
              keep every order straightforward.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#platform-modules"
                className="inline-flex min-h-11 items-center rounded-md bg-espresso px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-coffee"
              >
                Explore workspace modules
              </a>
              <button
                type="button"
                onClick={() => onNavigate("/store")}
                className="inline-flex min-h-11 items-center rounded-md border border-border-strong bg-paper px-5 py-2.5 text-sm font-medium text-espresso transition-colors hover:bg-sand"
              >
                Visit Daily Brew Store
              </button>
            </div>
          </div>

          {/* House Lineup Spec Sheet */}
          <aside
            aria-label="Daily Brew coffee lineup"
            className="rounded-[10px] border border-border-warm bg-paper p-6 shadow-xs lg:col-span-5"
          >
            <div className="flex items-baseline justify-between border-b border-border-warm pb-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-taupe">
                House Lineup
              </h2>
              <span className="text-xs text-taupe">Illustrative brand overview</span>
            </div>

            <dl className="divide-y divide-border-warm">
              {COFFEE_LINEUP.map((item) => (
                <div key={item.category} className="py-4 first:pt-4 last:pb-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <dt className="text-sm font-semibold text-espresso">{item.category}</dt>
                    <dd className="text-xs font-medium text-terracotta-dark">{item.format}</dd>
                  </div>
                  <dd className="mt-1.5 text-sm leading-relaxed text-taupe">{item.note}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </section>

      {/* Workspace Module Ledger */}
      <section id="platform-modules" className="bg-paper">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex flex-col gap-2 border-b border-border-warm pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-taupe">
                Platform Architecture
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-medium tracking-tight text-espresso">
                Three focused modules, built step by step
              </h2>
            </div>
            <p className="text-sm text-taupe">
              All three workspace modules are live and connected.
            </p>
          </div>

          <ul className="divide-y divide-border-warm">
            {WORKSPACE_MODULES.map((mod) => (
              <li
                key={mod.route}
                className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-terracotta-dark">
                      {mod.part}
                    </span>
                    <h3 className="text-base font-semibold text-espresso">{mod.name}</h3>
                    <span className="rounded-full border border-border-warm bg-cream px-2.5 py-0.5 text-xs font-medium text-taupe">
                      {mod.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-coffee/85">
                    {mod.description}
                  </p>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(mod.route)}
                    className="inline-flex min-h-10 items-center rounded-md border border-border-strong bg-cream px-4 py-2 text-sm font-medium text-espresso transition-colors hover:bg-sand"
                  >
                    Open {mod.name}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
