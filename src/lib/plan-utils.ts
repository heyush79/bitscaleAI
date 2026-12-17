import type { Currency, Place, Plan, Stop } from "./types";

export const INR: Currency = { code: "INR", symbol: "₹", scale: 1 };

const EURO: Currency = { code: "EUR", symbol: "€", scale: 0.045 };
const BY_COUNTRY: Record<string, Currency> = {
  in: INR,
  us: { code: "USD", symbol: "$", scale: 0.05 },
  gb: { code: "GBP", symbol: "£", scale: 0.04 },
  ca: { code: "CAD", symbol: "CA$", scale: 0.07 },
  au: { code: "AUD", symbol: "A$", scale: 0.08 },
  sg: { code: "SGD", symbol: "S$", scale: 0.07 },
  ae: { code: "AED", symbol: "AED ", scale: 0.2 },
  ...Object.fromEntries(["de", "fr", "es", "it", "nl", "pt", "ie", "at", "be", "fi", "gr"].map((c) => [c, EURO])),
};

/** Local currency for a country code. Unknown countries fall back to INR-scale estimates. */
export const currencyFor = (countryCode?: string) => BY_COUNTRY[countryCode ?? ""] ?? INR;

/** Convert a base (INR) estimate into the local currency, rounded to a believable figure. */
export function money(baseCost: number, currency: Currency): number {
  const v = baseCost * currency.scale;
  return currency.scale === 1 ? Math.round(v / 10) * 10 : Math.round(v);
}

/** "₹2,000" — one format for money everywhere it's shown. */
export const formatMoney = (amount: number, currency: Currency) => `${currency.symbol}${amount.toLocaleString("en-US")}`;

/** 45 → "45 min", 60 → "1 hr", 225 → "3 hr 45 min" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(" ") || "0 min";
}

/** The same venue, or another branch of it: either way, not worth visiting twice in one day. */
export const samePlace = (a: Place, b: Place) => a.id === b.id || a.name.toLowerCase() === b.name.toLowerCase();

/** Road distance in km between two places (straight line × 1.4). 2 km if either has no coordinates. */
export function distanceKm(a: Place, b: Place): number {
  if (a.lat == null || a.lon == null || b.lat == null || b.lon == null) return 2;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h)) * 1.4;
}

/** City travel time: 5 min to get going plus ~4 min per km, rounded to 5. */
const travelMinutes = (km: number) => Math.ceil((5 + km * 4) / 5) * 5;

export function formatTime(min: number): string {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** Lay places out on a clock, adding travel between them. Costs are filled in by estimateCost. */
export function schedule(places: Place[], startMin: number): Plan {
  let clock = startMin;
  const stops: Stop[] = places.map((place, i) => {
    const travelKm = i === 0 ? 0 : distanceKm(places[i - 1], place);
    const travelMin = i === 0 ? 0 : travelMinutes(travelKm);
    clock += travelMin;
    const start = formatTime(clock);
    clock += place.minutes;
    return { place, start, end: formatTime(clock), travelMin, travelKm, cost: 0 };
  });
  return { stops, startMin, totalMin: clock - startMin, travelCost: 0, totalCost: 0 };
}
