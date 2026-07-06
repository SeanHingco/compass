import { NextRequest, NextResponse } from "next/server";
import { withErrors } from "@/lib/api-utils";
import { callGate } from "@/lib/llm";
import {
  bugGenerateSchema,
  bugGenerateSystem,
  bugGenerateUser,
  bugCheckSchema,
  bugCheckSystem,
  bugCheckUser,
  type BugGenerateResult,
  type BugCheckResult,
  type SeededBug,
} from "@/lib/prompts/seeded-bug";
import { getExercise } from "@/lib/curriculum";
import { recordSubmission } from "@/lib/progress";
import { getDb } from "@/lib/db";

interface BugInstanceRow {
  id: number;
  buggy_code: string;
  solution_code: string;
  bugs_json: string;
  expected_behavior: string;
  status: string;
}

function activeInstance(moduleId: string, exerciseId: string): BugInstanceRow | undefined {
  return getDb()
    .prepare(
      `SELECT * FROM bug_instances WHERE module_id = ? AND exercise_id = ? AND status = 'active'
       ORDER BY created_at DESC LIMIT 1`
    )
    .get(moduleId, exerciseId) as BugInstanceRow | undefined;
}

// POST {moduleId, exerciseId, action: "generate"}      → buggy code + expected behavior (solution stays server-side)
// POST {moduleId, exerciseId, action: "check", code}   → grade the fix
export const POST = withErrors(async (req: NextRequest) => {
  const { moduleId, exerciseId, action, code } = await req.json();
  const found = getExercise(moduleId, exerciseId);
  if (!found) {
    return NextResponse.json({ error: "Unknown exercise" }, { status: 404 });
  }
  const db = getDb();

  if (action === "generate") {
    // Reuse an unsolved active instance so refreshing the page doesn't burn tokens.
    const existing = activeInstance(moduleId, exerciseId);
    if (existing) {
      return NextResponse.json({
        buggyCode: existing.buggy_code,
        expectedBehavior: existing.expected_behavior,
        bugCount: (JSON.parse(existing.bugs_json) as SeededBug[]).length,
      });
    }

    if (!found.exercise.bugContext) {
      return NextResponse.json({ error: "Exercise has no bugContext defined" }, { status: 400 });
    }

    // Vary categories: avoid what the last few instances for this exercise used.
    const recent = db
      .prepare(
        `SELECT bugs_json FROM bug_instances WHERE module_id = ? AND exercise_id = ?
         ORDER BY created_at DESC LIMIT 3`
      )
      .all(moduleId, exerciseId) as { bugs_json: string }[];
    const avoidCategories = [
      ...new Set(
        recent.flatMap((r) => (JSON.parse(r.bugs_json) as SeededBug[]).map((b) => b.category))
      ),
    ];

    const generated = await callGate<BugGenerateResult>({
      system: bugGenerateSystem(),
      userMessage: bugGenerateUser({
        exerciseTitle: found.exercise.title,
        bugContext: found.exercise.bugContext,
        avoidCategories,
      }),
      schema: bugGenerateSchema as unknown as Record<string, unknown>,
      maxTokens: 8192,
    });

    db.prepare(
      `INSERT INTO bug_instances (module_id, exercise_id, buggy_code, solution_code, bugs_json, expected_behavior)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      moduleId,
      exerciseId,
      generated.buggyCode,
      generated.solutionCode,
      JSON.stringify(generated.bugs),
      generated.expectedBehavior
    );

    // Only ship what the learner is allowed to see.
    return NextResponse.json({
      buggyCode: generated.buggyCode,
      expectedBehavior: generated.expectedBehavior,
      bugCount: generated.bugs.length,
    });
  }

  if (action === "check") {
    if (!code?.trim()) {
      return NextResponse.json({ error: "code is required for check" }, { status: 400 });
    }
    const instance = activeInstance(moduleId, exerciseId);
    if (!instance) {
      return NextResponse.json({ error: "No active bug instance — generate first" }, { status: 400 });
    }

    const bugs = JSON.parse(instance.bugs_json) as SeededBug[];
    const result = await callGate<BugCheckResult>({
      system: bugCheckSystem(),
      userMessage: bugCheckUser({
        solutionCode: instance.solution_code,
        buggyCode: instance.buggy_code,
        bugs,
        expectedBehavior: instance.expected_behavior,
        submittedCode: code,
      }),
      schema: bugCheckSchema as unknown as Record<string, unknown>,
    });

    if (result.verdict === "fixed") {
      db.prepare(`UPDATE bug_instances SET status = 'solved' WHERE id = ?`).run(instance.id);
    }

    recordSubmission({
      moduleId,
      exerciseId,
      gateType: "seeded-bug",
      userInput: code,
      llmResponse: result,
      verdict: result.verdict,
    });

    // Reveal the bug list only once solved.
    return NextResponse.json(
      result.verdict === "fixed" ? { ...result, bugs } : result
    );
  }

  return NextResponse.json({ error: "action must be 'generate' or 'check'" }, { status: 400 });
});
