// The trace protocol shared by the server (which emits events) and the UI (which draws them).
// The API streams one JSON event per line as the agent works.

import type { FinalPlan } from "./types";

/** The agent's steps, in the order they run. The UI lists these up front and fills them in live. */
export const STEPS = [
  { tool: "parseUserPreferences", label: "Understanding what you want" },
  { tool: "getActivityOptions", label: "Finding things to do" },
  { tool: "getFoodOptions", label: "Finding places to eat" },
  { tool: "draftPlan", label: "Drafting a route" },
  { tool: "estimateCost", label: "Estimating the cost" },
  { tool: "validatePlan", label: "Checking budget, time and constraints" },
  { tool: "generateFinalPlan", label: "Writing up your plan" },
] as const;

export type ToolName = (typeof STEPS)[number]["tool"];

export type TraceEvent =
  | { type: "step"; tool: ToolName; status: "running" }
  | {
      type: "step";
      tool: ToolName;
      /** "fallback" = the step finished, but had to use its backup path (no AI, or no real map data). */
      status: "done" | "fallback";
      /** One line on what the tool found or decided. */
      summary: string;
      /** Extra lines worth showing: changes made, things it couldn't do. */
      details: string[];
      ms: number;
    }
  | { type: "result"; plan: FinalPlan }
  | { type: "error"; message: string };
