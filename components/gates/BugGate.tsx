"use client";

import { useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import type { BugCheckResult, SeededBug } from "@/lib/prompts/seeded-bug";
import { SubmitButton, postJSON } from "../ui";

// Seeded-bug hunt: LLM generates a solution + seeds 1-3 bugs server-side.
// The learner only ever receives the buggy code and the expected behavior;
// the bug list is revealed on solve.

interface GeneratedBug {
  buggyCode: string;
  expectedBehavior: string;
  bugCount: number;
}

type CheckResponse = BugCheckResult & { bugs?: SeededBug[] };

export function BugGate({
  moduleId,
  exerciseId,
  onPassed,
}: {
  moduleId: string;
  exerciseId: string;
  onPassed: () => void;
}) {
  const [instance, setInstance] = useState<GeneratedBug | null>(null);
  const [code, setCode] = useState("");
  const [check, setCheck] = useState<CheckResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<GeneratedBug>("/api/gate/seeded-bug", {
        moduleId,
        exerciseId,
        action: "generate",
      });
      setInstance(res);
      setCode(res.buggyCode);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function submitFix() {
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<CheckResponse>("/api/gate/seeded-bug", {
        moduleId,
        exerciseId,
        action: "check",
        code,
      });
      setCheck(res);
      if (res.verdict === "fixed") onPassed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const solved = check?.verdict === "fixed";

  if (!instance) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          A working script will be generated, then broken with 1–3 deliberate
          bugs. You get the buggy version and a description of what it should
          do. Find and fix the bugs.
        </p>
        <SubmitButton onClick={generate} disabled={false} loading={loading}>
          Generate my buggy script
        </SubmitButton>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded border border-blue-300 dark:border-blue-800 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
          Expected behavior ({instance.bugCount}{" "}
          {instance.bugCount === 1 ? "bug" : "bugs"} hidden)
        </p>
        <p className="mt-1 whitespace-pre-wrap text-sm">
          {instance.expectedBehavior}
        </p>
      </div>

      <div className="overflow-hidden rounded border border-neutral-300 dark:border-neutral-700 text-sm">
        <CodeMirror
          value={code}
          onChange={setCode}
          extensions={[python()]}
          editable={!solved}
          minHeight="200px"
        />
      </div>

      {!solved && (
        <SubmitButton onClick={submitFix} disabled={!code.trim()} loading={loading}>
          Submit my fix
        </SubmitButton>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {check && (
        <div className="rounded border border-neutral-300 dark:border-neutral-700 p-4 space-y-3 text-sm">
          <p className="font-semibold">
            {solved
              ? "✅ All bugs fixed"
              : check.verdict === "partial"
                ? "🟡 Some bugs remain"
                : "🔴 Bugs still present"}{" "}
            — {check.summary}
          </p>
          <ul className="space-y-2">
            {check.bugResults.map((b, i) => (
              <li key={i} className="flex gap-2">
                <span>{b.found ? "✅" : "❌"}</span>
                <span>
                  <span className="text-xs text-neutral-500">[{b.category}]</span>{" "}
                  {b.feedback}
                </span>
              </li>
            ))}
          </ul>
          {check.newIssues.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
                New issues you introduced
              </p>
              <ul className="mt-1 list-disc list-inside">
                {check.newIssues.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {solved && check.bugs && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-green-700 dark:text-green-400">
                The seeded bugs were
              </p>
              <ul className="mt-1 list-disc list-inside">
                {check.bugs.map((b, i) => (
                  <li key={i}>
                    <span className="text-xs text-neutral-500">[{b.category}]</span>{" "}
                    {b.description}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
