"use client";

import { useState } from "react";
import { postJSON, Prose } from "./ui";

// The payoff for clearing a spec gate: a concrete, step-by-step walkthrough
// generated from the learner's own approved plan. The server refuses to
// generate it until a plan has passed review.

export function Walkthrough({
  moduleId,
  exerciseId,
}: {
  moduleId: string;
  exerciseId: string;
}) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<{ content: string }>("/api/lesson", {
        moduleId,
        exerciseId,
        kind: "walkthrough",
      });
      setContent(res.content);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 rounded border border-green-300 dark:border-green-800 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wide text-green-700 dark:text-green-400">
          🗺️ Walkthrough — built from your approved plan
        </p>
        {!content && (
          <button
            onClick={load}
            disabled={loading}
            className="rounded border border-green-500 dark:border-green-700 px-3 py-1 text-xs font-medium disabled:opacity-40"
          >
            {loading ? "Writing walkthrough…" : "Generate walkthrough"}
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {content && (
        <div className="mt-3 border-t border-green-200 dark:border-green-900 pt-3">
          <Prose>{content}</Prose>
        </div>
      )}
    </div>
  );
}
