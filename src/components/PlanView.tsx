// The finished plan: headline, cost and time against what was asked, the day as a timeline,
// then the checks, trade-offs and tips.

import { formatDuration as duration, formatMoney } from "@/lib/plan-utils";
import type { Check, FinalPlan, Stop } from "@/lib/types";

const eyebrow = "text-[11px] font-medium uppercase tracking-[0.14em] text-muted";

/** A labelled figure with a bar showing how much of the allowance is used. */
function Meter({ label, value, allowance, ratio, note }: { label: string; value: string; allowance: string; ratio: number; note: string }) {
  const over = ratio > 1;
  return (
    <div>
      <p className={eyebrow}>{label}</p>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="font-display text-[34px] leading-none text-ink">{value}</span>
        <span className="text-sm text-muted">of {allowance}</span>
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand" role="presentation">
        <div className={`h-full rounded-full ${over ? "bg-clay" : "bg-pine"}`} style={{ width: `${Math.min(100, Math.max(4, ratio * 100))}%` }} />
      </div>
      <p className="mt-2 text-[13px] text-muted">{note}</p>
    </div>
  );
}

const CHECK_STYLE: Record<Check["status"], { ring: string; label: string; path: string }> = {
  pass: { ring: "bg-pine text-cream", label: "Passed", path: "m2.8 6.3 2.2 2.2 4.2-4.8" },
  warn: { ring: "bg-saffron text-pine-deep", label: "Please check", path: "M6 2.8v4M6 9.1v.1" },
  fail: { ring: "bg-clay text-white", label: "Not met", path: "m3.4 3.4 5.2 5.2m0-5.2L3.4 8.6" },
};

function CheckRow({ check }: { check: Check }) {
  const style = CHECK_STYLE[check.status];
  return (
    <li className="flex gap-3 py-3">
      <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${style.ring}`}>
        <svg viewBox="0 0 12 12" fill="none" className="size-3" aria-hidden>
          <path d={style.path} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="sr-only">{style.label}:</span>
      </span>
      <p className="text-[15px] leading-relaxed text-ink">
        <span className="font-medium">{check.name[0].toUpperCase() + check.name.slice(1)}</span>
        <span className="text-muted"> — {check.detail}</span>
      </p>
    </li>
  );
}

/** A small note attached to a stop: something to check before relying on it. */
function Note({ tone, children }: { tone: "confirmed" | "check"; children: React.ReactNode }) {
  return (
    <p className={`mt-3 flex gap-2 rounded-xl px-3 py-2 text-[13px] leading-relaxed ${tone === "confirmed" ? "bg-pine/[0.06] text-pine" : "bg-saffron/15 text-ink"}`}>
      <svg viewBox="0 0 16 16" fill="none" className={`mt-0.5 size-4 shrink-0 ${tone === "confirmed" ? "text-pine" : "text-clay"}`} aria-hidden>
        {tone === "confirmed" ? (
          <path d="m3.5 8.4 3 3 6-6.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M8 5v3.6M8 11v.1M8 1.8a6.2 6.2 0 1 0 0 12.4A6.2 6.2 0 0 0 8 1.8Z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        )}
      </svg>
      {children}
    </p>
  );
}

function StopCard({ stop, index, plan, money }: { stop: Stop; index: number; plan: FinalPlan; money: (n: number) => string }) {
  const { place } = stop;
  const isMeal = place.kind === "food";
  const next = plan.plan.stops[index + 1];
  const where = [place.area, place.cuisine].filter(Boolean).join(" · ");

  return (
    <li
      className="rise grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[5rem_1.75rem_minmax(0,1fr)]"
      style={{ animationDelay: `${120 + index * 90}ms` }}
    >
      {/* When */}
      <div className="hidden pt-1 text-right sm:block">
        <p className="text-sm font-medium tabular-nums text-ink">{stop.start}</p>
        <p className="mt-0.5 text-xs text-muted">{duration(place.minutes)}</p>
      </div>

      {/* The rail: a numbered marker, joined to the next stop by a line. */}
      <div className="relative flex justify-center">
        {next && <span aria-hidden className="absolute bottom-0 top-8 w-px bg-line" />}
        <span className="relative flex size-7 items-center justify-center rounded-full bg-pine text-xs font-medium text-cream">{index + 1}</span>
      </div>

      <div className={next ? "pb-3" : ""}>
        <article className="rounded-2xl border border-line bg-card p-5 shadow-soft">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className={eyebrow}>
                {place.label}
                <span className="mx-1.5 text-sage">/</span>
                {isMeal ? "Meal" : `For ${place.interest}`}
              </p>
              <h3 className="mt-1.5 font-display text-[27px] leading-[1.1] text-ink">{place.name}</h3>
              {where && <p className="mt-1 text-sm capitalize text-muted">{where}</p>}
            </div>
            <p className="shrink-0 rounded-full bg-sand px-3 py-1 text-[13px] font-medium tabular-nums text-ink">
              {stop.cost === 0 ? "Free" : `≈ ${money(stop.cost)}`}
            </p>
          </div>

          <p className="mt-2 text-[13px] tabular-nums text-muted sm:hidden">
            {stop.start} – {stop.end} · {duration(place.minutes)}
          </p>

          <p className="mt-3 text-[15px] leading-relaxed text-ink/85">{stop.why}</p>

          {place.caveat && <Note tone="check">{place.caveat}</Note>}
          {isMeal && plan.diet && place.dietVerified && <Note tone="confirmed">The map lists this place as {plan.diet}.</Note>}
          {isMeal && plan.diet && !place.dietVerified && <Note tone="check">We couldn&rsquo;t confirm {plan.diet} options here. Ask before you order.</Note>}

          {place.mapUrl && (
            <a
              href={place.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 rounded text-sm font-medium text-pine underline decoration-pine/25 underline-offset-4 outline-none transition hover:decoration-pine focus-visible:ring-4 focus-visible:ring-pine/20"
            >
              View on map
              <svg viewBox="0 0 12 12" fill="none" className="size-3" aria-hidden>
                <path d="M3.5 8.5 8.5 3.5m0 0H4.6m3.9 0v3.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </article>

        {next && (
          <p className="flex items-center gap-2 py-3 pl-1 text-[13px] text-muted">
            <svg viewBox="0 0 12 12" fill="none" className="size-3 text-sage" aria-hidden>
              <path d="M6 2v8m0 0L2.8 6.8M6 10l3.2-3.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            About {next.travelMin} min to the next stop
          </p>
        )}
      </div>
    </li>
  );
}

export function PlanView({ plan, onEdit }: { plan: FinalPlan; onEdit: () => void }) {
  const money = (n: number) => formatMoney(n, plan.currency);
  const { stops, totalCost, travelCost, totalMin } = plan.plan;
  const over = totalCost - plan.budget;

  return (
    <article>
      <div className="rise">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-clay">
          Your Saturday in {plan.city} · {stops[0].start} – {stops[stops.length - 1].end}
        </p>
        <h2 className="mt-3 font-display text-[42px] leading-[1.04] text-ink sm:text-[54px]">{plan.title}</h2>
        <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-muted">{plan.summary}</p>
      </div>

      {plan.fallbackNote && (
        <div className="rise mt-6 flex gap-3 rounded-2xl border border-saffron/60 bg-saffron/15 p-4" style={{ animationDelay: "60ms" }}>
          <svg viewBox="0 0 16 16" fill="none" className="mt-0.5 size-4 shrink-0 text-clay" aria-hidden>
            <path d="M8 5v3.6M8 11v.1M8 1.8a6.2 6.2 0 1 0 0 12.4A6.2 6.2 0 0 0 8 1.8Z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <div className="text-[15px] leading-relaxed text-ink">
            <p className="font-medium">This is a general plan, not specific places.</p>
            <p className="text-ink/80">{plan.fallbackNote}</p>
          </div>
        </div>
      )}

      <div className="rise mt-8 grid gap-8 rounded-3xl border border-line bg-card p-6 shadow-soft sm:grid-cols-2 sm:gap-10 sm:p-7" style={{ animationDelay: "80ms" }}>
        <Meter
          label="Estimated cost"
          value={money(totalCost)}
          allowance={money(plan.budget)}
          ratio={totalCost / plan.budget}
          note={over > 0 ? `${money(over)} over your budget` : `${money(totalCost - travelCost)} at the stops, ${money(travelCost)} getting around`}
        />
        <Meter
          label="Time"
          value={duration(totalMin)}
          allowance={duration(plan.hours * 60)}
          ratio={totalMin / (plan.hours * 60)}
          note={`${stops.length} ${stops.length === 1 ? "stop" : "stops"}, travel included`}
        />
      </div>

      <ol className="mt-10">
        {stops.map((stop, i) => (
          <StopCard key={stop.place.id} stop={stop} index={i} plan={plan} money={money} />
        ))}
      </ol>

      <section className="mt-10 rounded-3xl border border-line bg-card p-6 shadow-soft sm:p-7">
        <h3 className="font-display text-2xl leading-none text-ink">Checked against what you asked for</h3>
        <ul className="mt-3 divide-y divide-line">
          {plan.checks.map((check) => (
            <CheckRow key={check.name} check={check} />
          ))}
        </ul>
      </section>

      {(plan.tradeoffs.length > 0 || plan.tips.length > 0) && (
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {plan.tradeoffs.length > 0 && (
            <section className={`rounded-3xl border border-line bg-sand/50 p-6 ${plan.tips.length === 0 ? "sm:col-span-2" : ""}`}>
              <h3 className="font-display text-2xl leading-none text-ink">Trade-offs we made</h3>
              <ul className="mt-4 space-y-3">
                {plan.tradeoffs.map((item) => (
                  <li key={item} className="flex gap-2.5 text-[15px] leading-relaxed text-ink/85">
                    <span aria-hidden className="mt-[10px] size-1.5 shrink-0 rounded-full bg-clay" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {plan.tips.length > 0 && (
            <section className={`rounded-3xl border border-line bg-sand/50 p-6 ${plan.tradeoffs.length === 0 ? "sm:col-span-2" : ""}`}>
              <h3 className="font-display text-2xl leading-none text-ink">Before you go</h3>
              <ul className="mt-4 space-y-3">
                {plan.tips.map((item) => (
                  <li key={item} className="flex gap-2.5 text-[15px] leading-relaxed text-ink/85">
                    <span aria-hidden className="mt-[10px] size-1.5 shrink-0 rounded-full bg-pine" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <p className="max-w-md text-[13px] leading-relaxed text-muted">
          Costs are estimates by type of place, not real prices. Opening hours aren&rsquo;t checked. Place data ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
            OpenStreetMap
          </a>{" "}
          contributors.
        </p>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink outline-none transition hover:border-sage focus-visible:ring-4 focus-visible:ring-pine/20"
        >
          <svg viewBox="0 0 12 12" fill="none" className="size-3" aria-hidden>
            <path d="M6 10V2m0 0L2.8 5.2M6 2l3.2 3.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Change your answers
        </button>
      </div>
    </article>
  );
}
