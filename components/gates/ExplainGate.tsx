"use client";

import { useState } from "react";
import type { ExplainGradeResult } from "@/lib/prompts/explain-grade";
import { SubmitButton, FeedbackList, VerdictBadge, postJSON } from "../ui";

// Explain-it-back: 2-4 sentences in your own words, graded correct/partial/
// missing. "partial" or better passes; "missing" forces a revision.

export function ExplainGate({
  moduleId,
  exerciseId,
  onPassed,
}: {
  moduleId: string;
  exerciseId: string;
  onPassed: () => void;
}) {
  const [explanation, setExplanation] = useState("");
  const [result, setResult] = useState<ExplainGradeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<ExplainGradeResult>(
        "/api/gate/explain-grade",
        { moduleId, exerciseId, explanation }
      );
      setResult(res);
      if (res.grade !== "missing") onPassed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const passed = !!result && result.grade !== "missing";

  return (
    <div className="space-y-4">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Explain what you learned in 2–4 sentences, in your own words. At least
        a &quot;partial&quot; grade unlocks the next step.
      </p>

      <textarea
        value={explanation}
        onChange={(e) => setExplanation(e.target.value)}
        disabled={passed}
        rows={5}
        placeholder="In my own words: …"
        className="w-full rounded border border-neutral-300 dark:border-neutral-700 bg-transparent p-3 text-sm"
      />

      {!passed && (
        <SubmitButton
          onClick={submit}
          disabled={!explanation.trim()}
          loading={loading}
        >
          {result ? "Submit revision" : "Submit for grading"}
        </SubmitButton>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <div className="rounded border border-neutral-300 dark:border-neutral-700 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <VerdictBadge verdict={result.grade} passed={passed} />
            <span className="text-sm">{result.summary}</span>
          </div>
          <FeedbackList title="Captured" items={result.captured} tone="good" />
          <FeedbackList
            title="Reconsider"
            items={result.toRevise}
            tone={passed ? "neutral" : "bad"}
          />
          {!passed && (
            <p className="text-sm text-neutral-500">
              Revise your explanation above and resubmit.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
