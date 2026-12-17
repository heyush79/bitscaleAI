// Shared types for the Saturday planner agent.

export const INTERESTS = [
  "food",
  "music",
  "walks",
  "nature",
  "art",
  "history",
  "shopping",
  "books",
  "coffee",
  "movies",
  "games",
] as const;
export type Interest = (typeof INTERESTS)[number];

/** Raw input, exactly as the assignment specifies it. */
export type PlannerInput = {
  city: string;
  budget: number;
  available_time: string;
  mood: string;
  interests: string[];
  constraints: string[];
};

/** Cleaned-up input the rest of the pipeline works from. */
export type Preferences = {
  city: string;
  budget: number;
  hours: number;
  mood: string;
  energy: "low" | "medium" | "high";
  interests: Interest[];
  diet: "vegetarian" | "vegan" | null;
  avoidCrowds: boolean;
  /** Constraints we can't verify from map data; surfaced to the user as "please check". */
  otherConstraints: string[];
  /** Whether Gemini or the keyword rules produced this. */
  parsedBy: "gemini" | "rules";
};

/** `scale` converts our base (INR) cost estimates into the local currency. */
export type Currency = { code: string; symbol: string; scale: number };

export type Geo = { lat: number; lon: number; name: string; currency: Currency };

export type Place = {
  id: string;
  name: string;
  kind: "activity" | "food";
  category: string;
  /** Human label for the category, e.g. "Park". */
  label: string;
  /** Which of the user's interests this place serves. */
  interest: Interest;
  lat: number | null;
  lon: number | null;
  area?: string;
  cuisine?: string;
  mapUrl?: string;
  /** Typical spend per person in INR, before currency scaling. An estimate, not a real price. */
  baseCost: number;
  minutes: number;
  crowded: boolean;
  /** Something the user should know before relying on this stop. */
  caveat?: string;
  /** Diets the map data explicitly confirms this place caters for. */
  diets?: ("vegetarian" | "vegan")[];
  /** Food only, when the user has a diet: whether `diets` confirms it. */
  dietVerified?: boolean;
  /** Rough "is this a well-known place" score from how well documented it is on the map. */
  notability: number;
  source: "osm" | "fallback";
};

export type OptionsResult = {
  places: Place[];
  source: "osm" | "fallback";
  currency: Currency;
  note?: string;
};

export type Stop = {
  place: Place;
  start: string;
  end: string;
  /** Travel from the previous stop. Zero for the first stop. */
  travelMin: number;
  travelKm: number;
  cost: number;
  why?: string;
};

export type Plan = {
  stops: Stop[];
  startMin: number;
  totalMin: number;
  travelCost: number;
  totalCost: number;
};

export type Check = { name: string; status: "pass" | "warn" | "fail"; detail: string };

export type Validation = {
  plan: Plan;
  checks: Check[];
  /** What the validator changed, in plain words. */
  fixes: string[];
};

export type FinalPlan = {
  title: string;
  summary: string;
  plan: Plan;
  tradeoffs: string[];
  tips: string[];
  checks: Check[];
  currency: Currency;
  /** What the user asked for, repeated here so the results can show cost and time against it. */
  city: string;
  budget: number;
  hours: number;
  diet: Preferences["diet"];
  /** Set when real places couldn't be looked up and the plan uses general ideas instead. Says why. */
  fallbackNote?: string;
  writtenBy: "gemini" | "template";
};
