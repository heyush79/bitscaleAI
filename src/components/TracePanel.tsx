// The agent's trace: every tool it runs, live, with what each one found or decided.

import type { StepState } from "@/lib/usePlanner";

function StatusIcon({ status }: { status: StepState["status"] }) {
  if (status === "running") {
    return <span className="block size-5 animate-spin rounded-full border-2 border-clay/25 border-t-clay" />;
  }
  if (status === "pending") {
    return <span className="block size-5 rounded-full border border-line bg-white" />;
  }
  const fallback = status === "fallback";
  return (
    <span className={`flex size-5 items-center justify-center rounded-full ${fallback ? "bg-saffron text-pine-deep" : "bg-pine text-cream"}`}>
      <svg viewBox="0 0 12 12" fill="none" className="size-3" aria-hidden>
        {fallback ? (
          // A "detour" arrow: the step finished by its backup route.
          <path d="M2.5 8.5h4a2.5 2.5 0 0 0 0-5h-3m0 0 1.6-1.6M3.5 3.5l1.6 1.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="m2.8 6.3 2.2 2.2 4.2-4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </span>
  );
}

const STATUS_TEXT: Record<StepState["status"], string> = {
  pending: "Waiting",
  running: "Running",
  done: "Done",
  fallback: "Done using a backup",
};

export function TracePanel({ steps }: { steps: StepState[] }) {
  return (
    <aside aria-label="What the agent did" className="rounded-3xl border border-line bg-card p-6 shadow-soft">
      <h3 className="font-display text-2xl leading-none text-ink">How the agent got here</h3>
      <p className="mt-2 text-sm text-muted">Seven tools, run in order. Each one reports what it found.</p>

      <ol className="mt-6" aria-live="polite">
        {steps.map((step, i) => {
          const last = i === steps.length - 1;
          return (
            <li key={step.tool} className="relative flex gap-3.5 pb-5 last:pb-0">
              {/* The line joining this step to the next. */}
              {!last && <span aria-hidden className="absolute left-[9.5px] top-6 h-[calc(100%-1.5rem)] w-px bg-line" />}
              <span className="relative mt-0.5 shrink-0">
                <StatusIcon status={step.status} />
                <span className="sr-only">{STATUS_TEXT[step.status]}:</span>
              </span>
              <div className={`min-w-0 flex-1 transition-opacity ${step.status === "pending" ? "opacity-45" : ""}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[15px] font-medium text-ink">{step.label}</p>
                  {step.ms !== undefined && (
                    <span className="shrink-0 text-xs tabular-nums text-muted/80">
                      {step.ms < 1000 ? `${step.ms} ms` : `${(step.ms / 1000).toFixed(1)} s`}
                    </span>
                  )}
                </div>
                <p className="font-mono text-[11px] text-muted/80">{step.tool}()</p>
                {step.summary && <p className="mt-1.5 text-sm leading-relaxed text-ink/85">{step.summary}</p>}
                {step.details && step.details.length > 0 && (
                  <ul className="mt-1.5 space-y-1">
                    {step.details.map((detail) => (
                      <li key={detail} className="flex gap-2 text-[13px] leading-relaxed text-muted">
                        <span aria-hidden className="mt-[9px] size-1 shrink-0 rounded-full bg-sage" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
