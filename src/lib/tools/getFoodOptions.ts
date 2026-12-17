// Tool 3 — real places to eat that respect the user's diet and budget.

import { CATEGORIES, categoryByKey } from "../categories";
import { fallbackFood } from "../fallback";
import { findPlaces, geocodeCity } from "../osm";
import { INR, money } from "../plan-utils";
import type { OptionsResult, Preferences } from "../types";

/** A meal shouldn't eat more than this share of the whole budget. */
const MEAL_BUDGET_SHARE = 0.6;

export async function getFoodOptions(city: string, budget: number, diet: Preferences["diet"]): Promise<OptionsResult> {
  const fallback = (note: string, currency = INR): OptionsResult => ({ places: fallbackFood(), source: "fallback", currency, note });

  try {
    const geo = await geocodeCity(city);
    if (!geo) return fallback(`Couldn't find "${city}" on the map, so food suggestions are general.`);

    // Restaurants and cafés always; quick bites only when the budget can't stretch to a restaurant.
    const cap = budget * MEAL_BUDGET_SHARE;
    const tight = money(categoryByKey("restaurant").cost, geo.currency) > cap;
    const categories = CATEGORIES.filter((c) => c.kind === "food" && (tight || c.key !== "fast_food"));
    // With a diet, also search by name ("veg restaurant") to pull in places that clearly cater for it.
    const [general, byDiet] = await Promise.all([
      findPlaces(geo, categories, () => "food"),
      diet ? findPlaces(geo, [categoryByKey("restaurant")], () => "food", diet === "vegan" ? "vegan" : "veg") : [],
    ]);
    let places = [...byDiet, ...general.filter((p) => !byDiet.some((d) => d.id === p.id))];
    if (places.length === 0) return fallback(`Found no places to eat around ${geo.name}.`, geo.currency);

    const notes: string[] = [];

    // Budget: keep places a meal budget can cover; if none, keep only the cheapest kind.
    const affordable = places.filter((p) => money(p.baseCost, geo.currency) <= cap);
    if (affordable.length) {
      places = affordable;
    } else {
      const cheapest = Math.min(...places.map((p) => p.baseCost));
      places = places.filter((p) => p.baseCost === cheapest);
      notes.push("Your budget is tight for a sit-down meal, so only the cheapest food options are included.");
    }

    // Diet: prefer places the map confirms. If too few, keep the rest but flag them as unconfirmed.
    if (diet) {
      places = places.map((p) => ({ ...p, dietVerified: !!p.diets?.includes(diet) }));
      const verified = places.filter((p) => p.dietVerified);
      if (verified.length >= 3) places = verified;
      else notes.push(`Few places are confirmed ${diet} on the map, so some options need a quick check before ordering.`);
    }

    return { places, source: "osm", currency: geo.currency, note: notes.join(" ") || undefined };
  } catch {
    return fallback("The map service didn't respond, so food suggestions are general.");
  }
}

