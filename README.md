# Saturday — a Perfect Saturday Planner agent

Tell it your city, budget, time, mood, interests and constraints. It finds real places, builds a plan that fits, checks the plan against what you asked for, and shows every step it took.

**Live:** https://saturday-planner-woad.vercel.app

## How it works

The agent runs seven tools in a fixed order and streams a trace of each one to the page as it happens.

| # | Tool | Powered by | What it does |
|---|------|-----------|--------------|
| 1 | `parseUserPreferences` | Gemini | Turns the form into structured preferences: hours, energy level from the mood, interests mapped to known categories, diet, crowd preference. |
| 2 | `getActivityOptions` | OpenStreetMap | Looks up real parks, museums, venues and so on near the city centre for the user's interests. |
| 3 | `getFoodOptions` | OpenStreetMap | Looks up real places to eat, filtered by budget and diet. |
| 4 | `draftPlan` | Code | Picks stops by interest, keeps them close together, and puts them on a clock. |
| 5 | `estimateCost` | Code | Prices each stop and the travel between them. |
| 6 | `validatePlan` | Code | Checks budget, time and constraints, and repairs the draft by swapping or dropping stops. |
| 7 | `generateFinalPlan` | Gemini | Writes the title, the summary, why each stop fits this person, the trade-offs and the tips. |

Tools 2 and 3 run side by side. The code lives in [`src/lib/tools/`](src/lib/tools), one file per tool, and [`src/lib/agent.ts`](src/lib/agent.ts) runs them in order.

### Why a fixed pipeline

Letting the model choose which tool to call next would be more "agentic", but for this task the order never changes. A fixed order is faster, cheaper on a free API key, and every step can be explained.

Gemini is used only where language matters: reading the mood at the start, and writing the plan at the end. It never chooses places, times or prices. Those come from the map data and plain code, so the model cannot invent a venue.

## What the brief asked for

| Requirement | Where |
|---|---|
| Hosted UI | Next.js app on Vercel |
| Understands preferences | `parseUserPreferences` (mood → energy level, free-text interests → categories) |
| At least 3 tools | Seven |
| Realistic, specific plan | Real, named places with times, travel between stops and cost estimates |
| Explains why each part fits | A "why" on every stop, written against the user's mood, interests and constraints |
| Handles a failure case | See below |
| Shows a trace | Live panel listing each tool, what it found, and how long it took |

Bonus items:

- **Real data.** Places come live from OpenStreetMap's search API (Nominatim). No API key needed.
- **Streaming trace.** The API streams one event per line; the page fills in each step as it arrives.
- **Fallback plan.** If the city isn't found, or the map service is down, the agent switches to general, unnamed ideas and says so in a banner. It never makes up a venue.
- **Trade-offs.** Every swap or cut the validator makes is recorded and explained, for example "swapped the mall for a museum because malls are usually crowded".
- **Avoids unrealistic suggestions.** Stops stay within a few kilometres of each other, travel time counts against the time available, and venues that depend on an event carry a "check what's on" note.
- **Clarifying questions** are not implemented.

### Failure handling

| What goes wrong | What happens |
|---|---|
| City not found, or map service down | General ideas instead of named places, with a banner explaining why |
| Gemini slow or unavailable | One retry, then keyword rules for parsing and a plain template for the write-up. The trace marks the step as a fallback. |
| Plan over budget or over time | The validator swaps in cheaper or nearer places, or drops a stop, and lists what it changed |
| A constraint that can't be checked (e.g. "wheelchair accessible") | Shown as "please check" rather than silently ignored |
| Invalid input | A message under the field; the API also returns a 400 with a plain reason |

## Run it locally

Needs Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local   # then put your Gemini key in .env.local
npm run dev
```

Open http://localhost:3000.

A free Gemini key comes from [Google AI Studio](https://aistudio.google.com/apikey). The app still runs without one: both Gemini steps fall back to their non-AI paths.

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Recommended | Gemini API key |
| `GEMINI_MODEL` | No | Defaults to `gemini-flash-lite-latest` |

To call the API directly:

```bash
curl -N -X POST http://localhost:3000/api/plan \
  -H "Content-Type: application/json" \
  -d '{
    "city": "Bangalore",
    "budget": 2000,
    "available_time": "4 hours",
    "mood": "tired but wants to do something fun",
    "interests": ["food", "music", "walks"],
    "constraints": ["vegetarian", "avoid crowded places"]
  }'
```

The response is newline-delimited JSON: one event per tool step, then the finished plan.

## Project layout

```
src/
  app/
    page.tsx, layout.tsx      the page shell
    api/plan/route.ts         POST endpoint: validates input, streams the trace
  components/                 hero, form, timeline, trace panel
  lib/
    agent.ts                  runs the tools in order and emits trace events
    tools/                    the seven tools, one file each
    osm.ts                    OpenStreetMap lookups
    gemini.ts                 Gemini client
    categories.ts             kinds of place, with cost and duration estimates
    fallback.ts               general ideas used when lookups fail
    types.ts, trace.ts        shared types
```

## Known limits

- **Costs are estimates.** OpenStreetMap has no prices, so each type of place has a typical cost (a restaurant about ₹500, a park free). Currencies other than a handful of common ones are treated as rupees.
- **Opening hours and events aren't checked.** "Music" maps to performance venues, with a note to check what's on.
- **A run takes 10–20 seconds.** The map service allows one request per second and a plan needs seven to nine. Repeat cities are cached in memory.
- **Results vary between runs.** The search returns a sample of up to 40 places per category, so the same input can give different stops, and a famous place is sometimes missing.
- **Budget is for one person**, and the plan assumes a late-afternoon start for short outings and a mid-morning start for long ones.

## How I used AI tools

_Draft — edit to match how you'd describe it._

I built this with Claude Code as a pair programmer. I set the scope and the build order (plan, tools, API, form, results), chose Gemini and the visual direction, and reviewed each step before moving on. Claude wrote most of the code and tested it against real inputs in the browser.
