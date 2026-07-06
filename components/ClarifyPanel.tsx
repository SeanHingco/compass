"use client";

import { useState } from "react";
import { postJSON, Prose } from "./ui";

// The one unrestricted surface: genuine tangent questions ("wait, why does a
// geodesic buffer matter here?"). Visually separate from the gate flow, and
// its prompt refuses to hand over the current exercise's answer.

interface QA {
  question: string;
  answer: string;
}

export function ClarifyPanel({
  moduleId,
  exerciseId,
  activeGate,
}: {
  moduleId: string;
  exerciseId: string;
  activeGate: string;
}) {
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<QA[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask() {
    const q = question.trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<{ answer: string }>("/api/clarify", {
        moduleId,
        exerciseId,
        question: q,
        activeGate,
      });
      setHistory((h) => [...h, { question: q, answer: res.answer }]);
      setQuestion("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside className="rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 p-4">
      <h2 className="text-xs font-bold uppercase tracking-wide text-neutral-500">
        Clarifying questions
      </h2>
      <p className="mt-1 text-xs text-neutral-500">
        For tangents and how-tos — not for the exercise answer (it will
        decline).
      </p>

      <div className="mt-3 space-y-3 max-h-96 overflow-y-auto">
        {history.map((qa, i) => (
          <div key={i} className="text-sm">
            <p className="font-medium">Q: {qa.question}</p>
            <div className="mt-1 text-neutral-700 dark:text-neutral-300">
              <Prose>{qa.answer}</Prose>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={2}
          placeholder="e.g. why does the projection matter here?"
          className="w-full rounded border border-neutral-300 dark:border-neutral-700 bg-transparent p-2 text-sm"
        />
        <button
          onClick={ask}
          disabled={!question.trim() || loading}
          className="self-end rounded border border-neutral-400 dark:border-neutral-600 px-3 py-1 text-xs font-medium disabled:opacity-40"
        >
          {loading ? "…" : "Ask"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </aside>
  );
}
