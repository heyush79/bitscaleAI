// Tool 6 — check the draft against the user's budget, time and constraints, and repair what fails.
// Repairs are swaps where possible (a cheaper or quieter place for the same interest) and drops otherwise.
// Every change is recorded in plain words so the final plan can explain the trade-off.

import { distanceKm, formatDuration, formatMoney, money, samePlace, schedule } from "../plan-utils";
import type { Check, Currency, Place, Plan, Preferences, Stop, Validation } from "../types";
import { estimateCost } from "./estimateCost";

/** Going over budget by up to this share is accepted (and flagged) rather than cutting a stop. */
const BUDGET_TOLERANCE = 0.1;

export function validatePlan(
  draft: Plan,
  prefs: Preferences,
  options: { activities: Place[]; food: Place[] },
  currency: Currency,
): Validation {
  const fixes: string[] = [];
  let places = draft.stops.map((s) => s.place);
  const price = () => estimateCost(schedule(places, draft.startMin), currency);
  const fmt = (n: number) => formatMoney(n, currency);

  const alternatives = (p: Place) =>
    (p.kind === "food" ? options.food : options.activities).filter(
      (a) => !places.some((x) => samePlace(x, a)) && !(prefs.avoidCrowds && a.crowded),
    );
  const replace = (p: Place, alt: Place | undefined) => {
    places = alt ? places.map((x) => (x === p ? alt : x)) : places.filter((x) => x !== p);
  };

  /** The best cheaper replacement for a stop: saves enough, serves the same interest, gives up as little as possible. */
  const cheaperAlternative = (stop: Stop, over: number): Place | undefined => {
    const p = stop.place;
    const rank = (a: Place) => {
      const saving = stop.cost - money(a.baseCost, currency);
      return [saving >= over ? 0 : 1, a.interest === p.interest ? 0 : 1, saving >= over ? saving : -saving, distanceKm(p, a)];
    };
    return alternatives(p)
      .filter((a) => a.baseCost < p.baseCost)
      .sort((a, b) => {
        const [ra, rb] = [rank(a), rank(b)];
        const i = ra.findIndex((v, k) => v !== rb[k]);
        return i < 0 ? 0 : ra[i] - rb[i];
      })[0];
  };

  // 1. Crowds: swap out anything that's typically busy.
  if (prefs.avoidCrowds) {
    for (const p of places.filter((x) => x.crowded)) {
      // Prefer the same interest, then whichever is closest to the stop being replaced.
      const alt = alternatives(p).sort(
        (a, b) => Number(b.interest === p.interest) - Number(a.interest === p.interest) || distanceKm(p, a) - distanceKm(p, b),
      )[0];
      replace(p, alt);
      fixes.push(
        alt
          ? `Swapped ${p.name} for ${alt.name} because a ${p.label.toLowerCase()} is usually crowded.`
          : `Removed ${p.name} because a ${p.label.toLowerCase()} is usually crowded and there was no quieter alternative.`,
      );
    }
  }

  // 2. Budget and time: fix one problem per pass until the plan fits or nothing more can be done.
  let plan = price();
  for (let pass = 0; pass < 8; pass++) {
    const over = plan.totalCost - prefs.budget;
    if (over > 0) {
      // Look for a cheaper swap, starting with the priciest stop and working down.
      const paid = plan.stops.filter((x) => x.cost > 0).sort((a, b) => b.cost - a.cost);
      const swap = paid.map((stop) => ({ stop, alt: cheaperAlternative(stop, over) })).find((x) => x.alt);
      // If nothing can be swapped, the stop to cut is the priciest activity — the meal goes last.
      const cut = paid.find((x) => x.place.kind === "activity") ?? paid[0];

      if (swap?.alt) {
        fixes.push(`Swapped ${swap.stop.place.name} for ${swap.alt.name} (${swap.alt.label.toLowerCase()}) to stay within budget.`);
        replace(swap.stop.place, swap.alt);
      } else if (cut && over <= prefs.budget * BUDGET_TOLERANCE) {
        fixes.push(`Kept the plan ${fmt(over)} over budget rather than cutting ${cut.place.name}, which fits what you asked for.`);
        break;
      } else if (cut && places.length > 1) {
        fixes.push(`Removed ${cut.place.name} because nothing cheaper was available and it pushed the plan over budget.`);
        replace(cut.place, undefined);
      } else break;
    } else if (plan.totalMin > prefs.hours * 60) {
      const lastActivity = [...places].reverse().find((x) => x.kind === "activity");
      if (!lastActivity || places.length <= 1) break;
      fixes.push(`Removed ${lastActivity.name} to fit your ${prefs.hours} hours.`);
      replace(lastActivity, undefined);
    } else break;
    plan = price();
  }

  // 3. Report what holds and what the user should double-check.
  const checks: Check[] = [];
  const overBy = plan.totalCost - prefs.budget;
  checks.push({
    name: "Budget",
    status: overBy <= 0 ? "pass" : overBy <= prefs.budget * BUDGET_TOLERANCE ? "warn" : "fail",
    detail: `Estimated ${fmt(plan.totalCost)} of your ${fmt(prefs.budget)}`,
  });
  checks.push({
    name: "Time",
    status: plan.totalMin <= prefs.hours * 60 ? "pass" : "fail",
    detail: `${formatDuration(plan.totalMin)} including travel, of your ${formatDuration(prefs.hours * 60)}`,
  });
  if (prefs.avoidCrowds) {
    const busy = plan.stops.filter((s) => s.place.crowded);
    checks.push({
      name: "Avoid crowds",
      status: busy.length ? "fail" : "pass",
      detail: busy.length ? `${busy.map((s) => s.place.name).join(", ")} may be busy` : "No malls, markets or other typically busy places",
    });
  }
  if (prefs.diet) {
    const meals = plan.stops.filter((s) => s.place.kind === "food");
    const unconfirmed = meals.filter((s) => !s.place.dietVerified);
    if (meals.length)
      checks.push({
        name: prefs.diet === "vegan" ? "Vegan" : "Vegetarian",
        status: unconfirmed.length ? "warn" : "pass",
        detail: unconfirmed.length
          ? `Couldn't confirm ${prefs.diet} options at ${unconfirmed.map((s) => s.place.name).join(", ")}. Ask before ordering.`
          : `Map data confirms ${prefs.diet} food`,
      });
  }
  for (const c of prefs.otherConstraints) {
    checks.push({ name: c, status: "warn", detail: "Can't be verified from map data. Please check before you go." });
  }

  return { plan, checks, fixes };
}
