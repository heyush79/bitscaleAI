// The agent: runs the seven tools in a fixed order and reports each step as it happens.
// The order is fixed on purpose — it's predictable, fast, and every step can be explained.
//
//   parse → (activities ‖ food) → draft → cost → validate → write-up

import { formatMoney } from "./plan-utils";
import { draftPlan } from "./tools/draftPlan";
import { estimateCost } from "./tools/estimateCost";
import { generateFinalPlan } from "./tools/generateFinalPlan";
import { getActivityOptions } from "./tools/getActivityOptions";
import { getFoodOptions } from "./tools/getFoodOptions";
import { parseUserPreferences } from "./tools/parseUserPreferences";
import { validatePlan } from "./tools/validatePlan";
import type { ToolName, TraceEvent } from "./trace";
import type { FinalPlan, Place, PlannerInput } from "./types";

type Outcome = { summary: string; details?: (string | undefined)[]; fallback?: boolean };

/** "18 parks, 35 performance venues" */
function countByLabel(places: Place[]): string {
  const counts = new Map<string, number>();
  for (const p of places) counts.set(p.label, (counts.get(p.label) ?? 0) + 1);
  return [...counts].map(([label, n]) => `${n} ${label.toLowerCase()}${n === 1 ? "" : "s"}`).join(", ");
}

export async function runAgent(input: PlannerInput, emit: (event: TraceEvent) => void): Promise<FinalPlan> {
  /** Run one tool, announcing when it starts and what it concluded. */
  async function step<T>(tool: ToolName, run: () => T | Promise<T>, describe: (result: T) => Outcome): Promise<T> {
    emit({ type: "step", tool, status: "running" });
    const started = Date.now();
    const result = await run();
    const { summary, details = [], fallback } = describe(result);
    emit({
      type: "step",
      tool,
      status: fallback ? "fallback" : "done",
      summary,
      details: details.filter((d): d is string => !!d),
      ms: Date.now() - started,
    });
    return result;
  }

  // 1. Understand the request.
  const prefs = await step(
    "parseUserPreferences",
    () => parseUserPreferences(input),
    (p) => ({
      summary: [
        `${p.hours} hours`,
        `${p.energy} energy`,
        `into ${p.interests.join(", ")}`,
        p.diet,
        p.avoidCrowds && "avoiding crowds",
        ...p.otherConstraints,
      ]
        .filter(Boolean)
        .join(" · "),
      details: [p.parsedBy === "rules" ? "Gemini wasn't available, so keyword rules were used instead." : undefined],
      fallback: p.parsedBy === "rules",
    }),
  );

  // 2 + 3. Look up real places. Independent of each other, so they run side by side.
  const [activities, food] = await Promise.all([
    step(
      "getActivityOptions",
      () => getActivityOptions(prefs.city, prefs.interests),
      (r) => ({
        summary: r.source === "osm" ? `${r.places.length} real places near ${prefs.city}: ${countByLabel(r.places)}` : "Using general ideas instead of specific places",
        details: [r.note],
        fallback: r.source === "fallback",
      }),
    ),
    step(
      "getFoodOptions",
      () => getFoodOptions(prefs.city, prefs.budget, prefs.diet),
      (r) => {
        const confirmed = r.places.filter((p) => p.dietVerified).length;
        return {
          summary:
            r.source === "osm"
              ? `${r.places.length} places to eat within budget${prefs.diet ? `, ${confirmed} confirmed ${prefs.diet}` : ""}`
              : "Using general food ideas instead of specific places",
          details: [r.note],
          fallback: r.source === "fallback",
        };
      },
    ),
  ]);
  const currency = activities.currency;
  const fmt = (n: number) => formatMoney(n, currency);

  // 4. Choose stops and put them on a clock.
  const draft = await step(
    "draftPlan",
    () => draftPlan(prefs, activities.places, food.places),
    (d) => ({ summary: d.plan.stops.map((s) => s.place.name).join(" → ") || "No stops could be chosen", details: d.notes }),
  );
  if (draft.plan.stops.length === 0) throw new Error("No stops could be chosen");

  // 5. Price the draft.
  const priced = await step(
    "estimateCost",
    () => estimateCost(draft.plan, currency),
    (p) => ({
      summary: `About ${fmt(p.totalCost)} of your ${fmt(prefs.budget)}: ${fmt(p.totalCost - p.travelCost)} at the stops, ${fmt(p.travelCost)} getting around`,
      details: ["Prices are estimates by type of place — the map has no price data."],
    }),
  );

  // 6. Check it against what the user asked for, and repair it if needed.
  const validation = await step(
    "validatePlan",
    () => validatePlan(priced, prefs, { activities: activities.places, food: food.places }, currency),
    (v) => {
      const flagged = v.checks.filter((c) => c.status !== "pass");
      return {
        summary:
          v.fixes.length === 0 && flagged.length === 0
            ? `All ${v.checks.length} checks passed, no changes needed`
            : `${v.checks.length - flagged.length} of ${v.checks.length} checks passed · ${v.fixes.length} change${v.fixes.length === 1 ? "" : "s"} made`,
        details: [...v.fixes, ...flagged.map((c) => `${c.name}: ${c.detail}`)],
      };
    },
  );
  if (validation.plan.stops.length === 0) throw new Error("Nothing was left after checking the plan");

  // 7. Write it up.
  // If real places couldn't be looked up, say why once, up front, instead of burying it in the notes.
  const failed = [activities, food].find((r) => r.source === "fallback");
  const fallbackNote = failed?.note;
  const notes = [...draft.notes, ...[activities, food].filter((r) => r.source === "osm").map((r) => r.note)].filter((n): n is string => !!n);

  return step(
    "generateFinalPlan",
    () => generateFinalPlan({ prefs, validation, currency, notes, fallbackNote }),
    (f) => ({
      summary: `"${f.title}" — ${f.plan.stops.length} stops, ${f.tradeoffs.length} trade-off${f.tradeoffs.length === 1 ? "" : "s"} explained`,
      details: [f.writtenBy === "template" ? "Gemini wasn't available, so a plain template was used for the wording." : undefined],
      fallback: f.writtenBy === "template",
    }),
  );
}
