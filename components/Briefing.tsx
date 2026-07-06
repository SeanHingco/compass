"use client";

import { useState } from "react";
import { postJSON, Prose } from "./ui";

// Pre-exercise mini-lesson. Teaches the ingredients (concepts, vocabulary,
// UI orientation) so the exercise is attemptable without googling. For
// predict-gated exercises it stays locked until the guess is committed —
// the server enforces this too.

export function Briefing({
  moduleId,
  exerciseId,
  locked,
}: {
  moduleId: string;
  exerciseId: string;
  locked: boolean;
}) {
  const [content, setContent] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (content) {
      setOpen(!open);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<{ content: string }>("/api/lesson", {
        moduleId,
        exerciseId,
        kind: "briefing",
      });
      setContent(res.content);
      setOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (locked) {
    return (
      <div className="mt-4 rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 text-sm text-neutral-500">
        📖 Briefing locked — commit your prediction first (reading the lesson
        would spoil the guess).
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-lg border border-indigo-300 dark:border-indigo-800 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
          📖 Briefing — learn before you attempt
        </h2>
        <button
          onClick={load}
          disabled={loading}
          className="rounded border border-indigo-400 dark:border-indigo-700 px-3 py-1 text-xs font-medium disabled:opacity-40"
        >
          {loading ? "Writing lesson…" : content ? (open ? "Hide" : "Show") : "Load briefing"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {open && content && (
        <div className="mt-3 border-t border-indigo-200 dark:border-indigo-900 pt-3">
          <Prose>{content}</Prose>
        </div>
      )}
    </div>
  );
}
