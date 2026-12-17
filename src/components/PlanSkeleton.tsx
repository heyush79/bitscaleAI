// Shown while the agent works: the step it's on, in words, over a faint outline of the plan to come.

export function PlanSkeleton({ activity }: { activity: string }) {
  return (
    <div aria-busy="true">
      <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-clay">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-clay/60" />
          <span className="relative inline-flex size-2 rounded-full bg-clay" />
        </span>
        The agent is working
      </p>
      <h2 className="mt-3 font-display text-[42px] leading-[1.04] text-ink sm:text-[54px]">{activity}…</h2>
      <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">
        Usually ten to twenty seconds. Real places take a moment to look up, and you can watch each step as it happens.
      </p>

      <div className="mt-10 space-y-4" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[5rem_1.75rem_minmax(0,1fr)]" style={{ opacity: 1 - i * 0.28 }}>
            <div className="hidden justify-end pt-2 sm:flex">
              <span className="h-3 w-14 animate-pulse rounded bg-sand" />
            </div>
            <span className="size-7 animate-pulse rounded-full bg-sand" />
            <div className="rounded-2xl border border-line bg-card p-5">
              <div className="h-2.5 w-28 animate-pulse rounded bg-sand" />
              <div className="mt-3 h-6 w-3/5 animate-pulse rounded bg-sand" />
              <div className="mt-5 h-2.5 w-full animate-pulse rounded bg-sand" />
              <div className="mt-2.5 h-2.5 w-4/5 animate-pulse rounded bg-sand" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
