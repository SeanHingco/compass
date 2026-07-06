"use client";

import { useState } from "react";
import type { PredictRevealResult } from "@/lib/prompts/predict-reveal";
import { SubmitButton, FeedbackList, postJSON, Prose } from "../ui";

// Predict-then-reveal: the explanation does not exist client-side until a
// guess is committed — the reveal endpoint requires the guess.

export function PredictGate({
  moduleId,
  exerciseId,
  onPassed,
}: {
  moduleId: string;
  exerciseId: string;
  onPassed: () => void;
}) {
  const [guess, setGuess] = useState("");
  const [result, setResult] = useState<PredictRevealResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function commit() {
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<PredictRevealResult>(
        "/api/gate/predict-reveal",
        { moduleId, exerciseId, guess }
      );
      setResult(res);
      onPassed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const ASSESSMENT_LABEL: Record<PredictRevealResult["assessment"], string> = {
    strong: "🎯 Strong guess",
    partial: "🟡 Partially there",
    "off-track": "🔴 Off track — read closely",
  };

  return (
    <div className="space-y-4">
      {!result && (
        <>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Write your best guess first. The explanation is only revealed after
            you commit — that&apos;s the point.
          </p>
          <textarea
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            rows={6}
            placeholder="My best guess: …"
            className="w-full rounded border border-neutral-300 dark:border-neutral-700 bg-transparent p-3 text-sm"
          />
          <SubmitButton onClick={commit} disabled={!guess.trim()} loading={loading}>
            Commit guess &amp; reveal
          </SubmitButton>
        </>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <div className="space-y-4">
          <p className="text-sm font-semibold">
            {ASSESSMENT_LABEL[result.assessment]}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded border border-neutral-300 dark:border-neutral-700 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 mb-2">
                Your guess
              </p>
              <p className="whitespace-pre-wrap text-sm">{guess}</p>
            </div>
            <div className="rounded border border-blue-300 dark:border-blue-800 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400 mb-2">
                The explanation
              </p>
              <Prose>{result.explanation}</Prose>
            </div>
          </div>
          <div className="rounded border border-neutral-300 dark:border-neutral-700 p-4 space-y-3">
            <FeedbackList title="You got right" items={result.right} tone="good" />
            <FeedbackList title="You got wrong" items={result.wrong} tone="bad" />
            <FeedbackList title="You missed" items={result.missed} tone="neutral" />
          </div>
        </div>
      )}
    </div>
  );
}
