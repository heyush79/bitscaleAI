// Real place data from OpenStreetMap's search API (Nominatim). Free, no API key.
// One call turns the city name into coordinates; one call per kind of place finds real venues around it.

import type { Category } from "./categories";
import { currencyFor } from "./plan-utils";
import type { Geo, Interest, Place } from "./types";

const API = "https://nominatim.openstreetmap.org/search";
const HEADERS = { "User-Agent": "saturday-planner-demo/1.0" };
/** Half-width of the search box around the city centre, in degrees (~7 km). */
const BOX = 0.065;

type Hit = {
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  category: string;
  type: string;
  name: string;
  importance?: number;
  extratags?: Record<string, string> | null;
  address?: Record<string, string>;
};

// The service allows one request per second, so requests are started a second apart.
// Answers are cached, so repeating a city is instant.
let nextSlot = 0;
const cache = new Map<string, Promise<Hit[]>>();

function search(params: Record<string, string>): Promise<Hit[]> {
  const url = `${API}?${new URLSearchParams({ format: "jsonv2", addressdetails: "1", extratags: "1", "accept-language": "en", ...params })}`;
  if (!cache.has(url)) {
    const wait = Math.max(0, nextSlot - Date.now());
    nextSlot = Date.now() + wait + 1000;
    const request = new Promise((resolve) => setTimeout(resolve, wait)).then(async () => {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`Map search failed (${res.status})`);
      return (await res.json()) as Hit[];
    });
    request.catch(() => cache.delete(url)); // don't cache outages
    cache.set(url, request);
  }
  return cache.get(url)!;
}

/** Returns null when the city doesn't exist; throws when the service is unreachable. */
export async function geocodeCity(city: string): Promise<Geo | null> {
  const [hit] = await search({ q: city.trim(), limit: "1", featureType: "settlement" });
  if (!hit) return null;
  return { lat: Number(hit.lat), lon: Number(hit.lon), name: hit.name || city, currency: currencyFor(hit.address?.country_code) };
}

/**
 * Find real, named places of the given categories near the city centre.
 * `keyword` narrows the search by name, e.g. "veg" for vegetarian restaurants.
 */
export async function findPlaces(
  geo: Geo,
  categories: Category[],
  interestFor: (cat: Category) => Interest,
  keyword = "",
): Promise<Place[]> {
  const viewbox = [geo.lon - BOX, geo.lat + BOX, geo.lon + BOX, geo.lat - BOX].join(",");
  const results = await Promise.all(
    categories.map(async (cat) => {
      const hits = await search({ q: `${keyword} ${cat.term}`.trim(), limit: "40", bounded: "1", viewbox });
      return hits.map((hit) => toPlace(hit, cat, interestFor(cat), geo)).filter((p) => p !== null);
    }),
  );

  const seen = new Set<string>();
  return results
    .flat()
    .filter((p) => !seen.has(p.name.toLowerCase()) && seen.add(p.name.toLowerCase()))
    .sort((a, b) => b.notability - a.notability);
}

function toPlace(hit: Hit, cat: Category, interest: Interest, geo: Geo): Place | null {
  // The search can return near-misses (a bus stop named "Museum"); keep only the exact kind we asked for.
  const [tagKey, tagValues] = cat.match;
  if (!hit.name || hit.category !== tagKey || !new RegExp(`^(${tagValues})$`).test(hit.type)) return null;

  const tags = hit.extratags ?? {};
  const vegName = /\bveg(etarian)?\b/i.test(hit.name) && !/non[- ]?veg/i.test(hit.name);
  const caters = (diet: string) => /^(yes|only)$/.test(tags[`diet:${diet}`] ?? "") || (tags.cuisine ?? "").includes(diet);
  const vegan = caters("vegan") || /\bvegan\b/i.test(hit.name);

  return {
    id: `${hit.osm_type}/${hit.osm_id}`,
    name: hit.name,
    kind: cat.kind,
    category: cat.key,
    label: cat.label,
    interest,
    lat: Number(hit.lat),
    lon: Number(hit.lon),
    area: hit.address?.suburb || hit.address?.neighbourhood || hit.address?.road,
    cuisine: tags.cuisine?.replace(/_/g, " ").replace(/;/g, ", "),
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hit.name}, ${geo.name}`)}`,
    baseCost: cat.cost,
    minutes: cat.minutes,
    crowded: !!cat.crowded,
    caveat: cat.caveat,
    // Vegan places are vegetarian too.
    diets: [...(vegan || vegName || caters("vegetarian") ? (["vegetarian"] as const) : []), ...(vegan ? (["vegan"] as const) : [])],
    // How well known a place is: the map's own importance score, plus a little for being well documented.
    notability: (hit.importance ?? 0) * 10 + (tags.wikidata || tags.wikipedia ? 2 : 0) + (tags.website ? 1 : 0) + (tags.opening_hours ? 1 : 0),
    source: "osm",
  };
}
