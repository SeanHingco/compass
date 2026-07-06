import { NextRequest, NextResponse } from "next/server";
import { withErrors } from "@/lib/api-utils";
import { callText } from "@/lib/llm";
import {
  briefingSystem,
  briefingUser,
  walkthroughSystem,
  walkthroughUser,
} from "@/lib/prompts/lesson";
import { getExercise } from "@/lib/curriculum";
import { gatePassed } from "@/lib/progress";
import { getDb } from "@/lib/db";

interface LessonRow {
  content: string;
  created_at: string;
}

// POST {moduleId, exerciseId, kind: "briefing" | "walkthrough"}
// Generates (or returns cached) teaching content.
export const POST = withErrors(async (req: NextRequest) => {
  const { moduleId, exerciseId, kind } = await req.json();
  const found = getExercise(moduleId, exerciseId);
  if (!found) {
    return NextResponse.json({ error: "Unknown exercise" }, { status: 404 });
  }
  const { module, exercise } = found;
  const db = getDb();

  if (kind === "briefing") {
    // A briefing before a predict-then-reveal gate would spoil the prediction.
    // Enforced here, not just in the UI.
    if (
      exercise.gates.includes("predict-then-reveal") &&
      !gatePassed(moduleId, exerciseId, "predict-then-reveal")
    ) {
      return NextResponse.json(
        { error: "Briefing unlocks after you commit your prediction." },
        { status: 403 }
      );
    }

    const cached = db
      .prepare(
        `SELECT content, created_at FROM lessons WHERE module_id = ? AND exercise_id = ? AND kind = 'briefing'`
      )
      .get(moduleId, exerciseId) as LessonRow | undefined;
    if (cached) return NextResponse.json({ content: cached.content, cached: true });

    const content = await callText({
      system: briefingSystem({
        gates: exercise.gates,
        resources: exercise.resources ?? [],
      }),
      userMessage: briefingUser({
        exerciseTitle: exercise.title,
        exercisePrompt: exercise.prompt,
        moduleTitle: module.title,
      }),
      maxTokens: 4096,
      effort: "medium",
    });

    db.prepare(
      `INSERT OR REPLACE INTO lessons (module_id, exercise_id, kind, content) VALUES (?, ?, 'briefing', ?)`
    ).run(moduleId, exerciseId, content);

    return NextResponse.json({ content, cached: false });
  }

  if (kind === "walkthrough") {
    if (!exercise.gates.includes("spec-before-code")) {
      return NextResponse.json(
        { error: "This exercise has no spec gate" },
        { status: 400 }
      );
    }
    // The walkthrough is the payoff for a cleared plan — no plan, no recipe.
    const plan = db
      .prepare(
        `SELECT user_input, created_at FROM submissions
         WHERE module_id = ? AND exercise_id = ? AND gate_type = 'spec-before-code' AND verdict = 'ready'
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(moduleId, exerciseId) as
      | { user_input: string; created_at: string }
      | undefined;
    if (!plan) {
      return NextResponse.json(
        { error: "Walkthrough unlocks after your plan passes spec review." },
        { status: 403 }
      );
    }

    // Reuse the cached walkthrough unless a newer plan has passed since.
    const cached = db
      .prepare(
        `SELECT content, created_at FROM lessons WHERE module_id = ? AND exercise_id = ? AND kind = 'walkthrough'`
      )
      .get(moduleId, exerciseId) as LessonRow | undefined;
    if (cached && cached.created_at >= plan.created_at) {
      return NextResponse.json({ content: cached.content, cached: true });
    }

    const content = await callText({
      system: walkthroughSystem(),
      userMessage: walkthroughUser({
        exerciseTitle: exercise.title,
        exercisePrompt: exercise.prompt,
        plan: plan.user_input,
      }),
      maxTokens: 8192,
      effort: "medium",
    });

    db.prepare(
      `INSERT OR REPLACE INTO lessons (module_id, exercise_id, kind, content) VALUES (?, ?, 'walkthrough', ?)`
    ).run(moduleId, exerciseId, content);

    return NextResponse.json({ content, cached: false });
  }

  return NextResponse.json(
    { error: "kind must be 'briefing' or 'walkthrough'" },
    { status: 400 }
  );
});
