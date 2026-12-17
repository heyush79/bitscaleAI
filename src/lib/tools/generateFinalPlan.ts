// Tool 7 — write the plan up for the user: a title, a summary, why each stop fits, and any trade-offs.
// Gemini only writes words. The stops, times and costs come from the earlier tools and are never changed
// here, so it can't invent a place. If Gemini is unavailable a plain template is used instead.

import { geminiJSON } from "../gemini";
import type { Currency, FinalPlan, Preferences, Validation } from "../types";

export type FinalPlanContext = {
  prefs: Preferences;
  validation: Validation;
  currency: Currency;
  /** Notes from earlier tools: interests with no match, unconfirmed diets, stops left out and so on. */
  notes: string[];
  /** Set when real places couldn't be looked up and the stops are general ideas. Says why. */
  fallbackNote?: string;
};

type Writing = { title: string; summary: string; whys: string[]; tradeoffs: string[]; tips: string[] };

async function writeWithGemini(ctx: FinalPlanContext): Promise<Writing> {
  const { prefs, validation } = ctx;
  const stops = validation.plan.stops.map((s) => ({
    name: s.place.name,
    type: s.place.label,
    servesInterest: s.place.interest,
    cuisine: s.place.cuisine,
    caveat: s.place.caveat,
    time: `${s.start}–${s.end}`,
    estimatedCost: s.cost,
    travelMinutesFromPrevious: s.travelMin,
  }));

  const raw = await geminiJSON<Record<string, unknown>>(`You are writing up a Saturday plan for someone. The stops are already chosen and fixed.

About them:
${JSON.stringify({ city: prefs.city, mood: prefs.mood, energy: prefs.energy, interests: prefs.interests, diet: prefs.diet, avoidCrowds: prefs.avoidCrowds, otherConstraints: prefs.otherConstraints, hours: prefs.hours, budget: prefs.budget }, null, 2)}

The stops, in order:
${JSON.stringify(stops, null, 2)}

Changes made while checking the plan: ${JSON.stringify(validation.fixes)}
Other notes: ${JSON.stringify(ctx.notes)}
Things that could not be confirmed: ${JSON.stringify(validation.checks.filter((c) => c.status !== "pass"))}
${ctx.fallbackNote ? `Important: ${ctx.fallbackNote} The stops are general ideas, not named venues — write about them that way.` : ""}

Return JSON:
- "title": a short, warm title for the day (max 8 words)
- "summary": 2 sentences that speak to their mood and how the plan suits it
- "whys": one entry per stop, in the same order: 1–2 sentences on why this stop fits THIS person (their mood, interests, constraints)
- "tradeoffs": plain-language trade-offs worth knowing, based only on the changes and notes above; empty array if none
- "tips": up to 3 short practical tips

Rules:
- Do not add, rename or reorder stops.
- You know only what is listed above about each place. Do not describe its reputation, quality, atmosphere, speed, menu, prices, opening hours or what is on there.
- Explain the fit using the person's mood, interests and constraints, the type of place, and where it falls in the day.
- If a stop has a "caveat", respect it. For a performance venue, tell them to check what's on; never promise live music or a show, in the summary either.
- Tips must be general and practical. No claims about the weather or about specific places.
- Costs are estimates; don't present them as exact.`);

  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  const whys = strings(raw.whys);
  if (typeof raw.title !== "string" || typeof raw.summary !== "string" || whys.length !== stops.length) {
    throw new Error("Gemini's write-up didn't match the plan");
  }
  return { title: raw.title, summary: raw.summary, whys, tradeoffs: strings(raw.tradeoffs), tips: strings(raw.tips).slice(0, 3) };
}

function writeWithTemplate(ctx: FinalPlanContext): Writing {
  const { prefs, validation } = ctx;
  const pace = prefs.energy === "low" ? "an easy-going" : prefs.energy === "high" ? "a full" : "a relaxed";
  return {
    title: `Your Saturday in ${prefs.city}`,
    summary: `Here's ${pace} ${prefs.hours}-hour plan built around ${prefs.interests.join(", ")}. Stops are close together so more of the time goes on the fun part.`,
    whys: validation.plan.stops.map((s) => {
      const p = s.place;
      if (p.kind === "food") return p.dietVerified ? `A ${prefs.diet} meal close to your other stops.` : "A meal close to your other stops.";
      const calm = prefs.avoidCrowds ? " and it's usually not crowded" : "";
      return `Matches your interest in ${p.interest}${calm}.`;
    }),
    tradeoffs: [...validation.fixes, ...ctx.notes],
    tips: ["Opening hours can change — check before you set off.", "Costs are estimates by type of place, not exact prices."],
  };
}

export async function generateFinalPlan(ctx: FinalPlanContext): Promise<FinalPlan> {
  let writing: Writing;
  let writtenBy: FinalPlan["writtenBy"] = "gemini";
  try {
    writing = await writeWithGemini(ctx);
  } catch (err) {
    console.warn("generateFinalPlan: Gemini failed, using the template —", err);
    writing = writeWithTemplate(ctx);
    writtenBy = "template";
  }
  const { plan, checks } = ctx.validation;
  return {
    title: writing.title,
    summary: writing.summary,
    plan: { ...plan, stops: plan.stops.map((s, i) => ({ ...s, why: writing.whys[i] })) },
    // If the write-up skipped the trade-offs, show the tools' own notes rather than lose them.
    tradeoffs: writing.tradeoffs.length ? writing.tradeoffs : [...ctx.validation.fixes, ...ctx.notes],
    tips: writing.tips,
    checks,
    currency: ctx.currency,
    city: ctx.prefs.city,
    budget: ctx.prefs.budget,
    hours: ctx.prefs.hours,
    diet: ctx.prefs.diet,
    fallbackNote: ctx.fallbackNote,
    writtenBy,
  };
}
