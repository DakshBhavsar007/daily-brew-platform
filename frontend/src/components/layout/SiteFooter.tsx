import type { HealthStatus } from "../../api/health";

export type HealthState =
  | { status: "loading" }
  | { status: "ok"; data: HealthStatus }
  | { status: "error"; message: string };

interface SiteFooterProps {
  health: HealthState;
  onRetryHealth: () => void;
}

export function SiteFooter({ health, onRetryHealth }: SiteFooterProps) {
  return (
    <footer className="border-t border-border-warm bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-sm text-taupe sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <p className="font-medium text-coffee">
            Daily Brew Platform
          </p>
          <p className="text-xs text-taupe">
            Fictional D2C coffee brand built for the Tech Intern take-home workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {health.status === "loading" && (
            <span className="inline-flex items-center gap-2 rounded-full border border-border-warm bg-cream px-3 py-1.5 text-coffee">
              <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
              Checking backend API…
            </span>
          )}

          {health.status === "ok" && (
            <span className="inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1.5 font-medium text-success">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
              API connected ({health.data.environment} · v{health.data.version})
            </span>
          )}

          {health.status === "error" && (
            <div className="flex flex-wrap items-center gap-2">
              <span
                role="status"
                className="inline-flex items-center gap-2 rounded-full border border-error/30 bg-error/10 px-3 py-1.5 font-medium text-error"
              >
                <span className="h-2 w-2 rounded-full bg-error" aria-hidden="true" />
                Backend offline ({health.message})
              </span>
              <button
                type="button"
                onClick={onRetryHealth}
                className="inline-flex min-h-8 items-center rounded-md border border-border-warm bg-cream px-2.5 py-1 text-xs font-medium text-coffee transition-colors hover:bg-sand"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
