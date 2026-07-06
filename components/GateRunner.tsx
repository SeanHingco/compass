"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { GateType } from "@/lib/curriculum/types";
import { SpecGate } from "./gates/SpecGate";
import { PredictGate } from "./gates/PredictGate";
import { BugGate } from "./gates/BugGate";
import { ExplainGate } from "./gates/ExplainGate";
import { Walkthrough } from "./Walkthrough";

// Runs an exercise's gates strictly in order. Gate N+1 does not render its
// input surface until gate N has passed — the mechanical enforcement the
// whole tool is built around.

const GATE_LABELS: Record<GateType, string> = {
  "spec-before-code": "Spec before code",
  "predict-then-reveal": "Predict, then reveal",
  "seeded-bug": "Seeded bug hunt",
  "explain-it-back": "Explain it back",
};

export function GateRunner({
  moduleId,
  exerciseId,
  gates,
  initialPassed,
  nextHref,
}: {
  moduleId: string;
  exerciseId: string;
  gates: GateType[];
  /** Server-derived: which gates already have a passing submission. */
  initialPassed: boolean[];
  /** Link to the next exercise in the module, if any. */
  nextHref: string | null;
}) {
  const router = useRouter();
  const [passed, setPassed] = useState<boolean[]>(initialPassed);
  const allPassed = passed.every(Boolean);

  function markPassed(index: number) {
    setPassed((prev) => prev.map((p, i) => (i === index ? true : p)));
    // Refresh server components (home progress, lock states) in background.
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {gates.map((gate, i) => {
        const unlocked = i === 0 || passed[i - 1];
        const done = passed[i];
        return (
          <section
            key={gate}
            className={`rounded-lg border p-5 ${
              done
                ? "border-green-300 dark:border-green-800"
                : unlocked
                  ? "border-neutral-300 dark:border-neutral-700"
                  : "border-neutral-200 dark:border-neutral-800 opacity-50"
            }`}
          >
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide">
              {done ? "✅" : unlocked ? "🚧" : "🔒"} Gate {i + 1}:{" "}
              {GATE_LABELS[gate]}
            </h2>

            {done && initialPassed[i] && (
              <p className="text-sm text-neutral-500">
                Passed in a previous session.
              </p>
            )}
            {!unlocked && (
              <p className="text-sm text-neutral-500">
                Locked until the previous gate is passed.
              </p>
            )}

            {/* Render the active gate (and freshly-passed gates keep their feedback visible). */}
            {unlocked && !initialPassed[i] && (
              <GateBody
                gate={gate}
                moduleId={moduleId}
                exerciseId={exerciseId}
                onPassed={() => markPassed(i)}
              />
            )}

            {/* The payoff for a cleared plan: a walkthrough of THEIR approach. */}
            {done && gate === "spec-before-code" && (
              <Walkthrough moduleId={moduleId} exerciseId={exerciseId} />
            )}
          </section>
        );
      })}

      {allPassed && (
        <div className="rounded-lg border border-green-400 dark:border-green-700 bg-green-50 dark:bg-green-950/30 p-5 text-sm">
          <p className="font-semibold">🎉 Exercise complete.</p>
          <p className="mt-1 text-neutral-600 dark:text-neutral-400">
            Its concepts are now queued for spaced repetition.
          </p>
          <div className="mt-3 flex gap-3">
            {nextHref && (
              <Link
                href={nextHref}
                className="rounded bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700"
              >
                Next exercise →
              </Link>
            )}
            <Link
              href="/"
              className="rounded border border-neutral-300 dark:border-neutral-700 px-4 py-2"
            >
              All modules
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function GateBody({
  gate,
  moduleId,
  exerciseId,
  onPassed,
}: {
  gate: GateType;
  moduleId: string;
  exerciseId: string;
  onPassed: () => void;
}) {
  const props = { moduleId, exerciseId, onPassed };
  switch (gate) {
    case "spec-before-code":
      return <SpecGate {...props} />;
    case "predict-then-reveal":
      return <PredictGate {...props} />;
    case "seeded-bug":
      return <BugGate {...props} />;
    case "explain-it-back":
      return <ExplainGate {...props} />;
  }
}
