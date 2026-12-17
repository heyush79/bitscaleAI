"use client";

// Browser side of the agent: sends the form to /api/plan and reads the trace as it streams in.

import { useCallback, useEffect, useRef, useState } from "react";
import { STEPS, type ToolName, type TraceEvent } from "./trace";
import type { FinalPlan, PlannerInput } from "./types";

export type StepState = {
  tool: ToolName;
  label: string;
  status: "pending" | "running" | "done" | "fallback";
  summary?: string;
  details?: string[];
  ms?: number;
};

export type PlannerState = {
  status: "idle" | "running" | "done" | "error";
  steps: StepState[];
  plan?: FinalPlan;
  error?: string;
};

const freshSteps = (): StepState[] => STEPS.map((s) => ({ ...s, status: "pending" }));
const GENERIC_ERROR = "Something went wrong while planning. Please try again.";

/** A failed run: show the message, and stop any step still showing as in progress. */
function failed(state: PlannerState, error: string): PlannerState {
  const steps = state.steps.map((s) => (s.status === "running" ? { ...s, status: "pending" as const } : s));
  return { ...state, status: "error", error, steps };
}

function applyEvent(state: PlannerState, event: TraceEvent): PlannerState {
  switch (event.type) {
    case "step":
      return { ...state, steps: state.steps.map((s) => (s.tool === event.tool ? { ...s, ...event } : s)) };
    case "result":
      return { ...state, status: "done", plan: event.plan };
    case "error":
      return failed(state, event.message);
  }
}

export function usePlanner() {
  const [state, setState] = useState<PlannerState>({ status: "idle", steps: freshSteps() });
  const request = useRef<AbortController | null>(null);

  // Stop listening if the page goes away mid-run.
  useEffect(() => () => request.current?.abort(), []);

  const plan = useCallback(async (input: PlannerInput) => {
    request.current?.abort(); // a new request replaces any run still in flight
    const controller = new AbortController();
    request.current = controller;
    setState({ status: "running", steps: freshSteps() });

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? GENERIC_ERROR);
      }

      // The response is one JSON event per line; lines can arrive split across chunks.
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as TraceEvent;
          finished ||= event.type === "result" || event.type === "error";
          setState((s) => applyEvent(s, event));
        }
      }
      if (!finished) throw new Error("The connection dropped before the plan was finished. Please try again.");
    } catch (err) {
      if (controller.signal.aborted) return;
      setState((s) => failed(s, err instanceof Error ? err.message : GENERIC_ERROR));
    }
  }, []);

  return { state, plan };
}
