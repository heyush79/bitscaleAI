// POST /api/plan — takes the planner input, runs the agent, and streams its trace.
// The response is newline-delimited JSON: one TraceEvent per line, ending with a
// "result" (the finished plan) or an "error".

import { runAgent } from "@/lib/agent";
import type { TraceEvent } from "@/lib/trace";
import type { PlannerInput } from "@/lib/types";

// A run makes several map lookups spaced a second apart, plus two Gemini calls.
export const maxDuration = 60;

const MAX_TEXT = 200;
const MAX_LIST = 10;

/** Returns clean input, or a message saying what's wrong with it. */
function readInput(body: unknown): PlannerInput | string {
  if (typeof body !== "object" || body === null) return "Send the plan details as a JSON object.";
  const b = body as Record<string, unknown>;

  const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, MAX_TEXT) : "");
  // Accept a list or a comma-separated string, so both the form and hand-written JSON work.
  const list = (v: unknown) =>
    (Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [])
      .map(text)
      .filter(Boolean)
      .slice(0, MAX_LIST);

  const city = text(b.city);
  if (!city) return "Tell us which city you're in.";

  const budget = Number(b.budget);
  if (!Number.isFinite(budget) || budget <= 0) return "Budget needs to be a number above zero.";

  // "4" and 4 are both fine; the parser reads "4 hours", "an afternoon" and so on.
  const available_time = typeof b.available_time === "number" ? `${b.available_time} hours` : text(b.available_time);
  if (!available_time) return "Tell us how much time you have.";

  return { city, budget, available_time, mood: text(b.mood), interests: list(b.interests), constraints: list(b.constraints) };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const input = readInput(body);
  if (typeof input === "string") return Response.json({ error: input }, { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const emit = (event: TraceEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          open = false; // the browser went away; let the run finish quietly
        }
      };

      try {
        const plan = await runAgent(input, emit);
        emit({ type: "result", plan });
      } catch (err) {
        console.error("Planner run failed:", err);
        emit({ type: "error", message: "We couldn't put a plan together this time. Please try again, or loosen a constraint." });
      }
      if (open) controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
