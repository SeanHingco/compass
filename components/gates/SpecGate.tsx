"use client";

import { useState } from "react";
import type { SpecReviewResult } from "@/lib/prompts/spec-review";
import { SubmitButton, FeedbackList, VerdictBadge, postJSON } from "../ui";

// Spec-before-code: write a plan → LLM reviews for gaps → revise until "ready".
// Nothing gets built/generated until the plan clears.

export function SpecGate({
  moduleId,
  exerciseId,
  onPassed,
}: {
  moduleId: string;
  exerciseId: string;
  onPassed: () => void;
}) {
  const [plan, setPlan] = useState("");
  const [result, setResult] = useState<SpecReviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<SpecReviewResult>("/api/gate/spec-review", {
        moduleId,
        exerciseId,
        plan,
        priorFeedback: result
          ? `${result.summary}\nGaps raised: ${result.gaps.join("; ")}`
          : undefined,
      });
      setResult(res);
      if (res.verdict === "ready") onPassed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const passed = result?.verdict === "ready";

  return (
    <div className="space-y-4">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Write your plan in your own words: what steps, what tools/methods, and
        what output you expect. It gets reviewed for gaps before you build
        anything.
      </p>

      <textarea
        value={plan}
        onChange={(e) => setPlan(e.target.value)}
        disabled={passed}
        rows={8}
        placeholder="My plan: …"
        className="w-full rounded border border-neutral-300 dark:border-neutral-700 bg-transparent p-3 text-sm font-mono"
      />

      {!passed && (
        <SubmitButton onClick={submit} disabled={!plan.trim()} loading={loading}>
          {result ? "Submit revised plan" : "Submit plan for review"}
        </SubmitButton>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <div className="rounded border border-neutral-300 dark:border-neutral-700 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <VerdictBadge verdict={result.verdict} passed={passed} />
            <span className="text-sm">{result.summary}</span>
          </div>
          <FeedbackList title="Solid" items={result.strengths} tone="good" />
          <FeedbackList
            title="Think about"
            items={result.gaps}
            tone={passed ? "neutral" : "bad"}
          />
          {passed && (
            <p className="text-sm text-green-700 dark:text-green-400">
              Plan cleared — a walkthrough of your approach is now available
              below. Build it, then come back for the next step.
            </p>
          )}
          {!passed && (
            <p className="text-sm text-neutral-500">
              Revise your plan above to address the gaps, then resubmit.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
