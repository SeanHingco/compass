import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getExercise } from "@/lib/curriculum";
import { getAllStatuses, gatePassed } from "@/lib/progress";
import { GateRunner } from "@/components/GateRunner";
import { ClarifyPanel } from "@/components/ClarifyPanel";
import { Briefing } from "@/components/Briefing";

export const dynamic = "force-dynamic";

export default async function ExercisePage({
  params,
}: {
  params: Promise<{ moduleId: string; exerciseId: string }>;
}) {
  const { moduleId, exerciseId } = await params;
  const found = getExercise(moduleId, exerciseId);
  if (!found) notFound();
  const { module, exercise } = found;

  // Enforce within-module sequential locking server-side, not just in the UI.
  const status = getAllStatuses().find(
    (s) => s.moduleId === moduleId && s.exerciseId === exerciseId
  );
  if (status && !status.unlocked) redirect("/");

  const initialPassed = exercise.gates.map((g) =>
    gatePassed(moduleId, exerciseId, g)
  );
  const activeGate =
    exercise.gates[initialPassed.findIndex((p) => !p)] ??
    exercise.gates[exercise.gates.length - 1];

  const idx = module.exercises.findIndex((e) => e.id === exerciseId);
  const next = module.exercises[idx + 1];
  const nextHref = next ? `/modules/${module.id}/${next.id}` : null;

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <Link href="/" className="text-sm text-neutral-500 hover:underline">
        ← All modules
      </Link>
      <h1 className="mt-3 text-xl font-bold">{exercise.title}</h1>
      <p className="text-sm text-neutral-500">{module.title}</p>

      {exercise.accountNote && (
        <div className="mt-4 rounded border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-3 text-sm">
          ⚠️ {exercise.accountNote}
        </div>
      )}

      <div className="mt-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 p-4 whitespace-pre-wrap text-sm leading-6">
        {exercise.prompt}
      </div>

      {exercise.resources && exercise.resources.length > 0 && (
        <p className="mt-3 text-xs text-neutral-500">
          Official docs:{" "}
          {exercise.resources.map((r, i) => (
            <span key={r.url}>
              {i > 0 && " · "}
              <a
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-neutral-700 dark:hover:text-neutral-300"
              >
                {r.label}
              </a>
            </span>
          ))}
        </p>
      )}

      <Briefing
        moduleId={moduleId}
        exerciseId={exerciseId}
        locked={
          exercise.gates.includes("predict-then-reveal") &&
          !gatePassed(moduleId, exerciseId, "predict-then-reveal")
        }
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_280px]">
        <GateRunner
          moduleId={moduleId}
          exerciseId={exerciseId}
          gates={exercise.gates}
          initialPassed={initialPassed}
          nextHref={nextHref}
        />
        <ClarifyPanel
          moduleId={moduleId}
          exerciseId={exerciseId}
          activeGate={activeGate}
        />
      </div>
    </main>
  );
}
