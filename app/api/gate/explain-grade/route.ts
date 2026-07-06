import { NextRequest, NextResponse } from "next/server";
import { withErrors } from "@/lib/api-utils";
import { callGate } from "@/lib/llm";
import {
  explainGradeSchema,
  explainGradeSystem,
  explainGradeUser,
  type ExplainGradeResult,
} from "@/lib/prompts/explain-grade";
import { getExercise } from "@/lib/curriculum";
import { recordSubmission } from "@/lib/progress";

export const POST = withErrors(async (req: NextRequest) => {
  const { moduleId, exerciseId, explanation } = await req.json();
  if (!moduleId || !exerciseId || !explanation?.trim()) {
    return NextResponse.json({ error: "moduleId, exerciseId and a non-empty explanation are required" }, { status: 400 });
  }
  const found = getExercise(moduleId, exerciseId);
  if (!found) {
    return NextResponse.json({ error: "Unknown exercise" }, { status: 404 });
  }

  const result = await callGate<ExplainGradeResult>({
    system: explainGradeSystem(),
    userMessage: explainGradeUser({
      topic: found.exercise.title,
      context: found.exercise.prompt,
      explanation,
    }),
    schema: explainGradeSchema as unknown as Record<string, unknown>,
  });

  recordSubmission({
    moduleId,
    exerciseId,
    gateType: "explain-it-back",
    userInput: explanation,
    llmResponse: result,
    verdict: result.grade,
  });

  return NextResponse.json(result);
});
