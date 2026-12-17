import type { Interest } from "./types";

/**
 * The kinds of place we look for. Each maps a map search to the user
 * interests it serves, plus a typical cost (INR per person) and visit length.
 * OpenStreetMap has no prices, so `cost` is our own estimate per category.
 */
export type Category = {
  key: string;
  label: string;
  kind: "activity" | "food";
  /** What we type into the map search, e.g. "park". */
  term: string;
  /** The OpenStreetMap tag a result must carry: [key, allowed values separated by |]. */
  match: [string, string];
  interests: Interest[];
  cost: number;
  minutes: number;
  crowded?: boolean;
  /** Something the user should know before relying on this kind of stop. */
  caveat?: string;
};

export const CATEGORIES: Category[] = [
  { key: "performance", label: "Performance venue", kind: "activity", term: "theatre", match: ["amenity", "theatre"], interests: ["music"], cost: 400, minutes: 75, caveat: "Check what's on before you go — we can't see event listings." },
  { key: "park", label: "Park", kind: "activity", term: "park", match: ["leisure", "park|garden"], interests: ["walks", "nature"], cost: 0, minutes: 60 },
  { key: "museum", label: "Museum", kind: "activity", term: "museum", match: ["tourism", "museum"], interests: ["history", "art"], cost: 100, minutes: 75 },
  { key: "gallery", label: "Gallery", kind: "activity", term: "gallery", match: ["tourism", "gallery"], interests: ["art"], cost: 50, minutes: 45 },
  { key: "landmark", label: "Landmark", kind: "activity", term: "attraction", match: ["tourism", "attraction"], interests: ["history"], cost: 50, minutes: 60, crowded: true },
  { key: "market", label: "Market", kind: "activity", term: "marketplace", match: ["amenity", "marketplace"], interests: ["shopping"], cost: 200, minutes: 60, crowded: true },
  { key: "mall", label: "Mall", kind: "activity", term: "mall", match: ["shop", "mall"], interests: ["shopping"], cost: 0, minutes: 75, crowded: true },
  { key: "bookshop", label: "Bookshop", kind: "activity", term: "books", match: ["shop", "books"], interests: ["books"], cost: 0, minutes: 40 },
  { key: "cinema", label: "Cinema", kind: "activity", term: "cinema", match: ["amenity", "cinema"], interests: ["movies"], cost: 350, minutes: 150 },
  { key: "games", label: "Bowling alley", kind: "activity", term: "bowling alley", match: ["leisure", "bowling_alley"], interests: ["games"], cost: 500, minutes: 75 },
  { key: "dessert", label: "Dessert stop", kind: "activity", term: "ice cream", match: ["amenity", "ice_cream"], interests: ["food"], cost: 150, minutes: 30 },
  { key: "coffee_stop", label: "Coffee shop", kind: "activity", term: "cafe", match: ["amenity", "cafe"], interests: ["coffee"], cost: 250, minutes: 45 },

  { key: "restaurant", label: "Restaurant", kind: "food", term: "restaurant", match: ["amenity", "restaurant"], interests: ["food"], cost: 500, minutes: 60 },
  { key: "cafe_meal", label: "Café", kind: "food", term: "cafe", match: ["amenity", "cafe"], interests: ["food"], cost: 300, minutes: 50 },
  { key: "fast_food", label: "Quick bite", kind: "food", term: "fast food", match: ["amenity", "fast_food"], interests: ["food"], cost: 200, minutes: 30 },
];

export const categoryByKey = (key: string) => CATEGORIES.find((c) => c.key === key)!;
