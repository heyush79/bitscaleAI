import { Planner } from "@/components/Planner";

export default function Home() {
  return (
    <>
      <main className="flex-1">
        <Planner />
      </main>
      <footer className="mx-auto w-full max-w-6xl px-5 pb-10 pt-6 text-[13px] text-muted sm:px-8">
        Saturday is a demo AI day planner. Places come from OpenStreetMap, the wording from Gemini.
      </footer>
    </>
  );
}
