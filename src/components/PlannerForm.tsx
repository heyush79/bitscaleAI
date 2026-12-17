"use client";

// The input form. Collects exactly what the assignment asks for (city, budget, time, mood,
// interests, constraints) and hands the agent a PlannerInput.

import { useRef, useState } from "react";
import { INTERESTS, type Interest, type PlannerInput } from "@/lib/types";

const HOURS = [
  { value: 2, label: "2 hrs" },
  { value: 3, label: "3 hrs" },
  { value: 4, label: "4 hrs" },
  { value: 6, label: "6 hrs" },
  { value: 8, label: "All day" },
];

const MOODS = ["Tired, but up for fun", "Full of energy", "Calm and quiet"];

// Constraints the agent can actually check against map data. Anything else goes in the free-text box.
const CONSTRAINTS = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "avoid crowded places", label: "Avoid crowds" },
];

type FormState = {
  city: string;
  budget: string;
  hours: number;
  mood: string;
  interests: Interest[];
  constraints: string[];
  other: string;
};

const EMPTY: FormState = { city: "", budget: "", hours: 4, mood: "", interests: [], constraints: [], other: "" };

// The sample input from the assignment brief.
const EXAMPLE: FormState = {
  city: "Bangalore",
  budget: "2000",
  hours: 4,
  mood: "Tired but want to do something fun",
  interests: ["food", "music", "walks"],
  constraints: ["vegetarian", "avoid crowded places"],
  other: "",
};

const labelClass = "text-[11px] font-medium uppercase tracking-[0.14em] text-muted";
const inputClass =
  "h-10 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink outline-none transition placeholder:text-muted/55 hover:border-sage focus:border-pine focus:ring-4 focus:ring-pine/10 aria-invalid:border-clay aria-invalid:ring-4 aria-invalid:ring-clay/10";

const capitalise = (s: string) => s[0].toUpperCase() + s.slice(1);
const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

/** A pill that behaves as a checkbox, so it works with the keyboard and screen readers. */
function Chip({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="cursor-pointer select-none">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={onChange} />
      <span className="inline-flex h-8 items-center rounded-full border border-line bg-white px-3 text-[13px] text-ink transition hover:border-sage peer-checked:border-pine peer-checked:bg-pine peer-checked:text-cream peer-focus-visible:ring-4 peer-focus-visible:ring-pine/20">
        {label}
      </span>
    </label>
  );
}

export function PlannerForm({ busy, onSubmit }: { busy: boolean; onSubmit: (input: PlannerInput) => void }) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<{ city?: string; budget?: string }>({});
  const cityRef = useRef<HTMLInputElement>(null);
  const budgetRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (key === "city" || key === "budget") setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const city = form.city.trim();
    const budget = Number(form.budget);
    const found = {
      city: city ? undefined : "Which city are you in?",
      budget: form.budget && budget > 0 ? undefined : "Enter a budget above zero.",
    };
    setErrors(found);
    if (found.city) return cityRef.current?.focus();
    if (found.budget) return budgetRef.current?.focus();

    onSubmit({
      city,
      budget,
      available_time: `${form.hours} hours`,
      mood: form.mood.trim(),
      interests: form.interests,
      constraints: [...form.constraints, ...form.other.split(",").map((c) => c.trim()).filter(Boolean)],
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rise w-full rounded-[28px] bg-card p-6 shadow-card ring-1 ring-black/5"
      style={{ animationDelay: "120ms" }}
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-[28px] leading-none text-ink">Plan your Saturday</h2>
        <button
          type="button"
          onClick={() => {
            setForm(EXAMPLE);
            setErrors({});
          }}
          className="shrink-0 rounded text-sm text-clay underline decoration-clay/30 underline-offset-4 outline-none transition hover:decoration-clay focus-visible:ring-4 focus-visible:ring-clay/20"
        >
          Try an example
        </button>
      </div>

      <div className="mt-5 grid grid-cols-[1.35fr_1fr] gap-3">
        <div>
          <label htmlFor="city" className={labelClass}>
            City
          </label>
          <input
            id="city"
            ref={cityRef}
            value={form.city}
            onChange={(e) => set("city", e.target.value)}
            placeholder="Bangalore"
            autoComplete="address-level2"
            aria-invalid={!!errors.city}
            aria-describedby={errors.city ? "city-error" : undefined}
            className={`${inputClass} mt-1.5`}
          />
        </div>
        <div>
          <label htmlFor="budget" className={labelClass}>
            Budget
          </label>
          <input
            id="budget"
            ref={budgetRef}
            type="number"
            inputMode="numeric"
            min={1}
            value={form.budget}
            onChange={(e) => set("budget", e.target.value)}
            placeholder="2000"
            aria-invalid={!!errors.budget}
            aria-describedby={errors.budget ? "budget-error" : "budget-hint"}
            className={`${inputClass} mt-1.5`}
          />
        </div>
        {/* One line under both fields: an error if there is one, otherwise the budget hint. */}
        <p className="col-span-2 -mt-1 min-h-4 text-xs">
          {errors.city || errors.budget ? (
            <span id={errors.city ? "city-error" : "budget-error"} role="alert" className="text-clay-deep">
              {errors.city ?? errors.budget}
            </span>
          ) : (
            <span id="budget-hint" className="text-muted/80">
              Budget is for one person, in your local currency.
            </span>
          )}
        </p>
      </div>

      <fieldset className="mt-3">
        <legend className={labelClass}>Time you have</legend>
        <div className="mt-1.5 grid grid-cols-5 gap-1 rounded-xl border border-line bg-sand/70 p-1">
          {HOURS.map((option) => (
            <label key={option.value} className="cursor-pointer select-none">
              <input
                type="radio"
                name="hours"
                className="peer sr-only"
                checked={form.hours === option.value}
                onChange={() => set("hours", option.value)}
              />
              <span className="flex h-8 items-center justify-center rounded-lg text-[13px] text-muted transition hover:text-ink peer-checked:bg-white peer-checked:font-medium peer-checked:text-ink peer-checked:shadow-sm peer-focus-visible:ring-4 peer-focus-visible:ring-pine/20">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="mood" className={labelClass}>
          Mood
        </label>
        <input
          id="mood"
          value={form.mood}
          onChange={(e) => set("mood", e.target.value)}
          placeholder="How are you feeling?"
          maxLength={200}
          className={`${inputClass} mt-1.5`}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {MOODS.map((mood) => (
            <button
              key={mood}
              type="button"
              onClick={() => set("mood", mood)}
              className="rounded-full border border-dashed border-line px-2.5 py-1 text-xs text-muted outline-none transition hover:border-sage hover:text-ink focus-visible:ring-4 focus-visible:ring-pine/20"
            >
              {mood}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className={labelClass}>Interests</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {INTERESTS.map((interest) => (
            <Chip
              key={interest}
              label={capitalise(interest)}
              checked={form.interests.includes(interest)}
              onChange={() => set("interests", toggle(form.interests, interest))}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className={labelClass}>Constraints</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CONSTRAINTS.map((c) => (
            <Chip
              key={c.value}
              label={c.label}
              checked={form.constraints.includes(c.value)}
              onChange={() => set("constraints", toggle(form.constraints, c.value))}
            />
          ))}
        </div>
        <input
          aria-label="Other constraints"
          value={form.other}
          onChange={(e) => set("other", e.target.value)}
          placeholder="Anything else? e.g. step-free access"
          maxLength={200}
          className={`${inputClass} mt-2`}
        />
      </fieldset>

      <button
        type="submit"
        disabled={busy}
        className="group mt-5 flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-clay text-[15px] font-medium text-white shadow-[0_10px_24px_-10px_rgb(184_90_51/0.8)] outline-none transition hover:bg-clay-deep focus-visible:ring-4 focus-visible:ring-clay/30 disabled:cursor-progress disabled:bg-clay/80"
      >
        {busy ? (
          <>
            <span className="size-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
            Planning your Saturday…
          </>
        ) : (
          <>
            Plan my Saturday
            <svg viewBox="0 0 20 20" fill="none" className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden>
              <path d="M4 10h12m0 0-4.5-4.5M16 10l-4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </>
        )}
      </button>
    </form>
  );
}
