"use client";

// The whole page: hero with the form, then the plan and the agent's trace once a run starts.

import { useRef } from "react";
import type { PlannerInput } from "@/lib/types";
import { usePlanner } from "@/lib/usePlanner";
import { HeroScene } from "./HeroScene";
import { PlannerForm } from "./PlannerForm";
import { PlanSkeleton } from "./PlanSkeleton";
import { PlanView } from "./PlanView";
import { TracePanel } from "./TracePanel";

const FEATURES = [
  { title: "Real places", text: "Looked up live on OpenStreetMap" },
  { title: "Checked", text: "Against your budget, time and constraints" },
  { title: "Transparent", text: "Watch every step the agent takes" },
];

export function Planner() {
  const { state, plan } = usePlanner();
  const results = useRef<HTMLElement>(null);

  function handleSubmit(input: PlannerInput) {
    plan(input);
    // Bring the trace into view once it has rendered.
    requestAnimationFrame(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      results.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    });
  }

  const backToForm = () => window.scrollTo({ top: 0 });

  return (
    <>
      <section className="relative isolate">
        <HeroScene />

        <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
          <header className="flex items-center justify-between py-4">
            <p className="flex items-center gap-2.5 font-display text-[26px] leading-none text-cream">
              <span aria-hidden className="size-2.5 rounded-full bg-saffron shadow-[0_0_14px_2px_rgb(230_173_94/0.7)]" />
              Saturday
            </p>
            <p className="hidden text-[13px] text-cream/60 sm:block">Powered by Gemini &amp; OpenStreetMap</p>
          </header>

          <div className="grid items-center gap-12 pb-28 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16 lg:pb-36 lg:pt-2">
            <div className="rise max-w-xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-cream/5 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-cream/80 backdrop-blur-sm">
                AI day planner
              </p>
              <h1 className="mt-6 font-display text-[52px] leading-[1.02] tracking-[-0.01em] text-cream sm:text-[68px] lg:text-[76px]">
                The perfect Saturday, planned around <em className="text-saffron">you</em>.
              </h1>
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-cream/75">
                Tell us your city, budget, time and mood. Our agent finds real places, checks them against what you asked for, and shows its work.
              </p>

              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-cream/15 pt-6">
                {FEATURES.map((feature) => (
                  <div key={feature.title}>
                    <dt className="font-display text-xl text-cream">{feature.title}</dt>
                    <dd className="mt-1 text-[13px] leading-snug text-cream/60">{feature.text}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <PlannerForm busy={state.status === "running"} onSubmit={handleSubmit} />
          </div>
        </div>
      </section>

      <section ref={results} aria-label="Your plan" className="scroll-mt-6">
        {state.status !== "idle" && (
          <div className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:gap-14 lg:py-20">
            <div className="min-w-0">
              {state.status === "running" && (
                <PlanSkeleton activity={state.steps.find((s) => s.status === "running")?.label ?? "Putting your Saturday together"} />
              )}
              {state.status === "error" && (
                <div role="alert" className="rounded-3xl border border-clay/30 bg-clay/[0.06] p-6 sm:p-7">
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-clay">No plan this time</p>
                  <h2 className="mt-3 font-display text-4xl leading-[1.05] text-ink">That didn&rsquo;t work</h2>
                  <p className="mt-3 max-w-md text-[17px] leading-relaxed text-ink/85">{state.error}</p>
                  <button
                    type="button"
                    onClick={backToForm}
                    className="mt-5 inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-medium text-ink outline-none transition hover:border-sage focus-visible:ring-4 focus-visible:ring-pine/20"
                  >
                    Change your answers
                  </button>
                </div>
              )}
              {state.status === "done" && state.plan && <PlanView plan={state.plan} onEdit={backToForm} />}
            </div>

            {/* While the agent works, the trace stays in view (and goes first on phones): that's where the action is. */}
            <div className={state.status === "running" ? "max-lg:order-first lg:sticky lg:top-6" : ""}>
              <TracePanel steps={state.steps} />
            </div>
          </div>
        )}
      </section>
    </>
  );
}
