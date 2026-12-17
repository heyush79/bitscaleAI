// Tool 2 — real things to do in the city that match the user's interests.

import { CATEGORIES } from "../categories";
import { fallbackActivities } from "../fallback";
import { findPlaces, geocodeCity } from "../osm";
import { INR } from "../plan-utils";
import type { Interest, OptionsResult } from "../types";

export async function getActivityOptions(city: string, interests: Interest[]): Promise<OptionsResult> {
  const fallback = (note: string, currency = INR): OptionsResult => ({
    places: fallbackActivities(interests),
    source: "fallback",
    currency,
    note,
  });

  try {
    const geo = await geocodeCity(city);
    if (!geo) return fallback(`Couldn't find "${city}" on the map, so these are general ideas rather than specific places.`);

    const categories = CATEGORIES.filter((c) => c.kind === "activity" && c.interests.some((i) => interests.includes(i)));
    // Tag each place with the first of the user's interests it serves (their order = their priority).
    const places = await findPlaces(geo, categories, (cat) => interests.find((i) => cat.interests.includes(i))!);

    if (places.length < 2) return fallback(`Found almost nothing matching your interests around ${geo.name}.`, geo.currency);
    return { places, source: "osm", currency: geo.currency };
  } catch {
    return fallback("The map service didn't respond, so these are general ideas rather than specific places.");
  }
}
