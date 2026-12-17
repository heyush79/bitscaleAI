// Tool 1 — turn the raw form input into clean, structured preferences.
// Gemini handles the fuzzy parts ("tired but wants fun" → low energy, "gigs" → music).
// If Gemini is unavailable we fall back to simple keyword rules so the app still works.

import { geminiJSON } from "../gemini";
import { INTERESTS, type Interest, type PlannerInput, type Preferences } from "../types";

type Parsed = Pick<Preferences, "hours" | "energy" | "interests" | "diet" | "avoidCrowds" | "otherConstraints">;

const isInterest = (s: unknown): s is Interest => INTERESTS.includes(s as Interest);
/** Every later step waits on this one, and the keyword rules are a decent stand-in, so don't wait long. */
const PARSE_TIMEOUT_MS = 8000;
const clampHours = (h: number) => Math.min(14, Math.max(1, h));

// Keyword tests for the two kinds of constraint the agent can act on.
const dietOf = (c: string) => (/\bvegan\b/i.test(c) ? "vegan" : /\bveg/i.test(c) && !/non[- ]?veg/i.test(c) ? "vegetarian" : null);
const aboutCrowds = (c: string) => /crowd|busy|quiet/i.test(c);
/** Constraints that are neither diet nor crowds: the ones we can only pass on as "please check". */
const unhandled = (constraints: string[]) => constraints.filter((c) => !dietOf(c) && !aboutCrowds(c));

async function parseWithGemini(input: PlannerInput): Promise<Parsed> {
  const raw = await geminiJSON<Record<string, unknown>>(
    `You turn a person's request for a Saturday plan into structured data.

Request:
${JSON.stringify(input, null, 2)}

Return JSON with exactly these fields:
- "hours": number of hours they have (e.g. "4 hours" -> 4, "an afternoon" -> 4, "whole day" -> 8)
- "energy": "low", "medium" or "high", judged from their mood
- "interests": map each of their interests to the closest of ${JSON.stringify(INTERESTS)}; drop any that fit none
- "diet": "vegetarian", "vegan" or null
- "avoidCrowds": true if they want to avoid crowds or busy places
- "otherConstraints": array of their constraints that are not about diet or crowds, in their own words`,
    PARSE_TIMEOUT_MS,
  );

  const hours = Number(raw.hours);
  if (!Number.isFinite(hours)) throw new Error("Gemini returned no usable hours");
  return {
    hours: clampHours(hours),
    energy: raw.energy === "low" || raw.energy === "high" ? raw.energy : "medium",
    interests: Array.isArray(raw.interests) ? [...new Set(raw.interests.filter(isInterest))] : [],
    diet: raw.diet === "vegetarian" || raw.diet === "vegan" ? raw.diet : null,
    avoidCrowds: raw.avoidCrowds === true,
    // Gemini sometimes repeats a diet or crowd constraint here even though it has set the flag for it.
    otherConstraints: unhandled(Array.isArray(raw.otherConstraints) ? raw.otherConstraints.map(String) : []),
  };
}

const SYNONYMS: Record<string, Interest> = {
  walk: "walks", hike: "nature", park: "nature", outdoor: "nature", eat: "food", restaurant: "food",
  museum: "history", heritage: "history", gig: "music", concert: "music", cafe: "coffee",
  film: "movies", movie: "movies", cinema: "movies", read: "books", book: "books", shop: "shopping", game: "games",
};

function parseWithRules(input: PlannerInput): Parsed {
  const time = input.available_time.toLowerCase();
  const number = parseFloat(time);
  const hours = Number.isFinite(number) ? number : /full|whole|all/.test(time) ? 8 : 4;

  const interests = input.interests
    .map((i) => i.trim().toLowerCase())
    .map((i) => (isInterest(i) ? i : Object.entries(SYNONYMS).find(([word]) => i.includes(word))?.[1]))
    .filter(isInterest);

  const mood = input.mood.toLowerCase();

  return {
    hours: clampHours(hours),
    energy: /tired|exhaust|lazy|drained|low|chill|relax|slow/.test(mood) ? "low" : /energetic|excited|adventur|active|pumped/.test(mood) ? "high" : "medium",
    interests: [...new Set(interests)],
    diet: input.constraints.map(dietOf).find(Boolean) ?? null,
    avoidCrowds: input.constraints.some(aboutCrowds),
    otherConstraints: unhandled(input.constraints),
  };
}

export async function parseUserPreferences(input: PlannerInput): Promise<Preferences> {
  let parsed: Parsed;
  let parsedBy: Preferences["parsedBy"] = "gemini";
  try {
    parsed = await parseWithGemini(input);
  } catch (err) {
    console.warn("parseUserPreferences: Gemini failed, using keyword rules —", err);
    parsed = parseWithRules(input);
    parsedBy = "rules";
  }
  // No recognisable interests: a walk and a meal is a safe default.
  if (parsed.interests.length === 0) parsed.interests = ["walks", "food"];
  return { city: input.city.trim(), budget: input.budget, mood: input.mood.trim(), ...parsed, parsedBy };
}
