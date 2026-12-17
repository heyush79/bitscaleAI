// Tool 4 — pick stops from the options and put them on a clock.
// Plain code, no AI: it chooses by interest, keeps stops close together, and fits the time available.
// Budget and constraints are deliberately left to validatePlan, which checks and repairs this draft.

import { distanceKm, samePlace, schedule } from "../plan-utils";
import type { Place, Plan, Preferences } from "../types";

export function draftPlan(prefs: Preferences, activities: Place[], food: Place[]): { plan: Plan; notes: string[] } {
  const notes: string[] = [];
  const lowEnergy = prefs.energy === "low";

  // Roughly one activity per 90 minutes; one fewer when the user is tired.
  const byTime = Math.min(4, Math.max(1, Math.round(prefs.hours / 1.5)));
  const maxActivities = lowEnergy && byTime > 1 ? byTime - 1 : byTime;
  // Stops stay within this distance of the first one, so the day isn't spent in traffic.
  const maxHopKm = lowEnergy ? 4 : 7;

  // "food" goes last in the queue for activity slots because the meal already covers it.
  const interests = [...prefs.interests.filter((i) => i !== "food"), ...prefs.interests.filter((i) => i === "food")];

  // Anchor the day on the best-known place for the user's interests (`activities` is sorted best-known first)...
  const anchor = activities.find((a) => a.interest !== "food") ?? activities[0];
  const picks: Place[] = anchor ? [anchor] : [];

  // ...then take turns across the other interests, so the plan covers each one before repeating any.
  for (let round = 0; picks.length > 0 && picks.length < maxActivities; round++) {
    const before = picks.length;
    for (const interest of interests) {
      if (picks.length >= maxActivities) break;
      if (round === 0 && interest === anchor.interest) continue;
      const pool = activities.filter(
        (a) => a.interest === interest && !picks.includes(a) && (round > 0 || !picks.some((p) => p.category === a.category)),
      );
      // Closest first, then best-known first among those within reach (ties stay closest-first).
      pool.sort((x, y) => distanceKm(anchor, x) - distanceKm(anchor, y));
      const nearby = pool.filter((a) => distanceKm(anchor, a) <= maxHopKm).sort((x, y) => y.notability - x.notability)[0];
      // If nothing is within reach, take the closest one as long as it isn't a trek.
      const next = nearby ?? (pool[0] && distanceKm(anchor, pool[0]) <= maxHopKm * 2 ? pool[0] : undefined);
      if (next) picks.push(next);
    }
    if (picks.length === before) break;
  }

  for (const interest of prefs.interests) {
    const covered = activities.some((a) => a.interest === interest) || (interest === "food" && food.length > 0);
    if (!covered) notes.push(`No ${interest} spots turned up nearby.`);
  }

  // Start outdoors if there's a park (walk while it's light), then visit the rest in nearest-next order.
  const first = Math.max(0, picks.findIndex((p) => p.category === "park"));
  const ordered: Place[] = picks.splice(first, 1);
  while (picks.length) {
    const last = ordered[ordered.length - 1];
    picks.sort((a, b) => distanceKm(last, a) - distanceKm(last, b));
    ordered.push(picks.shift()!);
  }

  // Short plans run in the evening and end with dinner; longer ones start mid-morning with lunch in the middle.
  const evening = prefs.hours <= 5;
  const startMin = (evening ? 16 : 10) * 60;
  const mealIndex = evening ? ordered.length : Math.min(2, ordered.length);

  const build = (acts: Place[], withMeal: boolean) => {
    const places = [...acts];
    // A café can be in both lists (coffee stop and meal option); don't visit the same place twice.
    const mealOptions = food.filter((f) => !places.some((p) => samePlace(p, f)));
    if (withMeal && mealOptions.length) {
      const index = Math.min(mealIndex, places.length);
      const near = places[index - 1] ?? places[0];
      // Closest good option: diet-confirmed first, then a blend of distance and how well known it is.
      const score = (f: Place) => (near ? distanceKm(near, f) : 0) - f.notability * 0.5 - (f.dietVerified ? 3 : 0);
      const meal = mealOptions.sort((a, b) => score(a) - score(b))[0];
      places.splice(index, 0, meal);
    }
    return schedule(places, startMin);
  };

  // Trim until it fits the time available: drop trailing activities, then the meal if there's under 2 hours.
  let acts = ordered;
  let withMeal = true;
  let plan = build(acts, withMeal);
  while (plan.totalMin > prefs.hours * 60) {
    if (acts.length > 1) {
      notes.push(`Left out ${acts[acts.length - 1].name} to fit your ${prefs.hours} hours.`);
      acts = acts.slice(0, -1);
    } else if (withMeal && prefs.hours < 2) {
      withMeal = false;
      notes.push("Skipped a sit-down meal because there isn't time for one.");
    } else break;
    plan = build(acts, withMeal);
  }

  return { plan, notes };
}
