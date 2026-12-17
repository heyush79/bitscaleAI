// Generic ideas used when we can't get real places (unknown city, map service down,
// or nothing nearby). Deliberately unnamed: we never invent a specific venue.

import { categoryByKey } from "./categories";
import type { Interest, Place } from "./types";

const ACTIVITY_IDEAS: [Interest, string, string][] = [
  ["walks", "park", "Your nearest big park or lakeside path"],
  ["nature", "park", "The greenest spot within a short ride"],
  ["food", "dessert", "A dessert place you've been meaning to try"],
  ["music", "performance", "A café or small venue with a live set tonight"],
  ["art", "gallery", "A small local gallery or art café"],
  ["history", "museum", "A local museum or the old-town quarter"],
  ["shopping", "market", "A local street market"],
  ["books", "bookshop", "An independent bookshop with a reading corner"],
  ["coffee", "coffee_stop", "A quiet specialty coffee shop"],
  ["movies", "cinema", "A matinee at the nearest cinema"],
  ["games", "games", "A board-game café or bowling alley"],
];

const FOOD_IDEAS: [string, string][] = [
  ["restaurant", "A well-reviewed local restaurant near you"],
  ["cafe_meal", "A cosy neighbourhood café"],
  ["fast_food", "A quick local snack counter"],
];

function idea(categoryKey: string, name: string, interest: Interest): Place {
  const cat = categoryByKey(categoryKey);
  return {
    id: `fallback/${categoryKey}/${interest}`,
    name,
    kind: cat.kind,
    category: cat.key,
    label: cat.label,
    interest,
    lat: null,
    lon: null,
    baseCost: cat.cost,
    minutes: cat.minutes,
    crowded: !!cat.crowded,
    caveat: cat.caveat,
    notability: 0,
    source: "fallback",
  };
}

export function fallbackActivities(interests: Interest[]): Place[] {
  const picks = ACTIVITY_IDEAS.filter(([interest]) => interests.includes(interest));
  // Nothing matched: a walk suits almost everyone.
  return (picks.length ? picks : ACTIVITY_IDEAS.slice(0, 1)).map(([interest, key, name]) => idea(key, name, interest));
}

export function fallbackFood(): Place[] {
  return FOOD_IDEAS.map(([key, name]) => idea(key, name, "food"));
}
