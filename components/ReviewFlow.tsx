"use client";

import { useState } from "react";
import type { SrsCard } from "@/lib/srs";
import type { ExplainGradeResult } from "@/lib/prompts/explain-grade";
import { SubmitButton, FeedbackList, VerdictBadge, postJSON } from "./ui";

// Steps through due SRS cards one at a time: answer → LLM grade → SM-2 reschedule.

type GradedResult = ExplainGradeResult & { nextDue: string };

export function ReviewFlow({
  cards,
  labels,
}: {
  cards: SrsCard[];
  /** concept_tag → human label */
  labels: Record<string, string>;
}) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<GradedResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [grades, setGrades] = useState<string[]>([]);

  if (cards.length === 0) return null;

  if (index >= cards.length) {
    const counts = grades.reduce<Record<string, number>>((acc, g) => {
      acc[g] = (acc[g] ?? 0) + 1;
      return acc;
    }, {});
    return (
      <div className="mt-8 rounded-lg border border-green-400 dark:border-green-700 bg-green-50 dark:bg-green-950/30 p-5 text-sm">
        <p className="font-semibold">🎉 Review session done.</p>
        <p className="mt-1 text-neutral-600 dark:text-neutral-400">
          {cards.length} cards: {counts["correct"] ?? 0} correct,{" "}
          {counts["partial"] ?? 0} partial, {counts["missing"] ?? 0} missing.
          Each card was rescheduled based on your grade.
        </p>
      </div>
    );
  }

  const card = cards[index];

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<GradedResult>("/api/review", {
        conceptTag: card.concept_tag,
        question: card.question,
        answer,
      });
      setResult(res);
      setGrades((g) => [...g, res.grade]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function next() {
    setIndex((i) => i + 1);
    setAnswer("");
    setResult(null);
  }

  return (
    <div className="mt-6 space-y-4">
      <p className="text-xs text-neutral-500">
        Card {index + 1} of {cards.length} ·{" "}
        {labels[card.concept_tag] ?? card.concept_tag}
      </p>

      <div className="rounded-lg border border-neutral-300 dark:border-neutral-700 p-5">
        <p className="text-sm font-medium">{card.question}</p>

        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={!!result}
          rows={4}
          placeholder="From memory: …"
          className="mt-3 w-full rounded border border-neutral-300 dark:border-neutral-700 bg-transparent p-3 text-sm"
        />

        {!result && (
          <div className="mt-3">
            <SubmitButton onClick={submit} disabled={!answer.trim()} loading={loading}>
              Submit answer
            </SubmitButton>
          </div>
        )}

        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

        {result && (
          <div className="mt-4 space-y-3 border-t border-neutral-200 dark:border-neutral-800 pt-4">
            <div className="flex items-center gap-2">
              <VerdictBadge
                verdict={result.grade}
                passed={result.grade !== "missing"}
              />
              <span className="text-sm">{result.summary}</span>
            </div>
            <FeedbackList title="Captured" items={result.captured} tone="good" />
            <FeedbackList title="Reconsider" items={result.toRevise} tone="neutral" />
            <p className="text-xs text-neutral-500">
              Next review: {result.nextDue}
            </p>
            <button
              onClick={next}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {index + 1 < cards.length ? "Next card →" : "Finish session"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
