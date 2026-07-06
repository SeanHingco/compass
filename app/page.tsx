import Link from "next/link";
import { getCurriculum } from "@/lib/curriculum";
import { getAllStatuses } from "@/lib/progress";
import { countDueCards } from "@/lib/srs";

export const dynamic = "force-dynamic";

const GATE_LABELS: Record<string, string> = {
  "spec-before-code": "Spec first",
  "predict-then-reveal": "Predict → reveal",
  "seeded-bug": "Seeded bug",
  "explain-it-back": "Explain it back",
};

const TIER_LABELS: Record<string, string> = {
  none: "no account needed",
  "public-free": "free public account",
  "location-platform-free": "Location Platform free tier",
  "org-account": "org account required",
};

export default function Home() {
  const curriculum = getCurriculum();
  const statuses = getAllStatuses();
  const dueCount = countDueCards();
  const statusOf = (m: string, e: string) =>
    statuses.find((s) => s.moduleId === m && s.exerciseId === e)!;

  const completed = statuses.filter((s) => s.status === "completed").length;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-bold">Compass</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Anti-offloading ArcGIS learning. {completed}/{statuses.length}{" "}
          exercises completed.
        </p>
        <Link
          href="/review"
          className={`mt-3 inline-block rounded px-3 py-1.5 text-sm font-medium ${
            dueCount > 0
              ? "bg-amber-500 text-white"
              : "bg-neutral-200 dark:bg-neutral-800 text-neutral-500"
          }`}
        >
          Review queue{dueCount > 0 ? ` — ${dueCount} due` : " — nothing due"}
        </Link>
      </header>

      <div className="space-y-8">
        {curriculum.modules.map((mod) => (
          <section key={mod.id}>
            <h2 className="text-lg font-semibold">{mod.title}</h2>
            <p className="text-sm text-neutral-500 mb-3">{mod.description}</p>
            <ul className="space-y-2">
              {mod.exercises.map((ex) => {
                const st = statusOf(mod.id, ex.id);
                const locked = !st.unlocked;
                const inner = (
                  <div
                    className={`rounded border p-3 ${
                      locked
                        ? "opacity-50 border-neutral-200 dark:border-neutral-800"
                        : "border-neutral-300 dark:border-neutral-700 hover:border-neutral-500"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm">
                        {st.status === "completed" ? "✓ " : locked ? "🔒 " : ""}
                        {ex.title}
                      </span>
                      <span className="text-xs text-neutral-500 shrink-0">
                        ~{ex.estimatedMinutes}m
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-xs text-neutral-500">
                      {ex.gates.map((g) => (
                        <span
                          key={g}
                          className="rounded bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5"
                        >
                          {GATE_LABELS[g]}
                        </span>
                      ))}
                      <span className="px-1.5 py-0.5">
                        {TIER_LABELS[ex.accountTier]}
                      </span>
                    </div>
                  </div>
                );
                return (
                  <li key={ex.id}>
                    {locked ? (
                      inner
                    ) : (
                      <Link href={`/modules/${mod.id}/${ex.id}`}>{inner}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
