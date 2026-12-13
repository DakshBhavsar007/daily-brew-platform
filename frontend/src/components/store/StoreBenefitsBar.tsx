const STORE_BENEFITS = [
  {
    id: "arabica",
    title: "100% Roasted Arabica",
    detail: "Filtered water and roasted Arabica base; Hazelnut adds natural flavoring.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3.5c4.2 0 7.2 3.5 7.2 8.5s-3 8.5-7.2 8.5-7.2-3.5-7.2-8.5S7.8 3.5 12 3.5Z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 4c-1.4 2.7-1.4 5.3 0 8s1.4 5.3 0 8"
        />
      </svg>
    ),
  },
  {
    id: "steep",
    title: "Slow-Steeped Extraction",
    detail: "Cold water extraction yields a smooth, low-acidity black coffee.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3.5c-2.8 4-5.5 7.1-5.5 10.5a5.5 5.5 0 0 0 11 0C17.5 10.6 14.8 7.5 12 3.5Z"
        />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.8 14.8a2.3 2.3 0 0 0 2.2 2" />
      </svg>
    ),
  },
  {
    id: "unsweetened",
    title: "No Added Sugar or Dairy",
    detail: "Vegetarian, dairy-free, unsweetened, and free from artificial preservatives.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M6 8h10v6a5 5 0 0 1-5 5 5 5 0 0 1-5-5V8Z"
        />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 9.5h2a2.2 2.2 0 0 1 0 4.4h-2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 19.5h12" />
      </svg>
    ),
  },
  {
    id: "storage",
    title: "Refrigerate at 2–6°C",
    detail: "Keep bottles chilled at 2–6°C; finish within 7 days of opening.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18M5.5 6.8l13 10.4M18.5 6.8l-13 10.4" />
      </svg>
    ),
  },
] as const;

export function StoreBenefitsBar() {
  return (
    <section
      aria-label="Daily Brew craft highlights"
      className="border-b border-border-warm bg-paper"
    >
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STORE_BENEFITS.map((item) => (
            <div key={item.id} className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-copper/25 bg-ivory text-terracotta-dark">
                {item.icon}
              </div>
              <div>
                <h2 className="text-sm font-semibold text-espresso">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-taupe">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
