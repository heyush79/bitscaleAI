// Tool 5 — put a price on the plan: each stop plus getting between them.
// These are estimates by type of place (the map has no prices), in the city's local currency.

import { money } from "../plan-utils";
import type { Currency, Plan } from "../types";

/** Auto/cab between stops, in base INR: ₹15 per km, at least ₹30 a ride. */
const rideCost = (km: number) => Math.max(30, km * 15);

export function estimateCost(plan: Plan, currency: Currency): Plan {
  const stops = plan.stops.map((s) => ({ ...s, cost: money(s.place.baseCost, currency) }));
  const travelCost = stops.reduce((sum, s) => sum + (s.travelKm > 0 ? money(rideCost(s.travelKm), currency) : 0), 0);
  const totalCost = travelCost + stops.reduce((sum, s) => sum + s.cost, 0);
  return { ...plan, stops, travelCost, totalCost };
}
