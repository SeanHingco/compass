import { NextRequest, NextResponse } from "next/server";
import { withErrors } from "@/lib/api-utils";
import { callGate } from "@/lib/llm";
import {
  specReviewSchema,
  specReviewSystem,
  specReviewUser,
  type SpecReviewResult,
} from "@/lib/prompts/spec-review";
import { getExercise } from "@/lib/curriculum";
import { recordSubmission } from "@/lib/progress";

export const POST = withErrors(async (req: NextRequest) => {
  const { moduleId, exerciseId, plan, priorFeedback } = await req.json();
  if (!moduleId || !exerciseId || !plan?.trim()) {
    return NextResponse.json({ error: "moduleId, exerciseId and a non-empty plan are required" }, { status: 400 });
  }
  const found = getExercise(moduleId, exerciseId);
  if (!found) {
    return NextResponse.json({ error: "Unknown exercise" }, { status: 404 });
  }

  const result = await callGate<SpecReviewResult>({
    system: specReviewSystem(),
    userMessage: specReviewUser({
      exerciseTitle: found.exercise.title,
      exercisePrompt: found.exercise.prompt,
      plan,
      priorFeedback,
    }),
    schema: specReviewSchema as unknown as Record<string, unknown>,
  });

  recordSubmission({
    moduleId,
    exerciseId,
    gateType: "spec-before-code",
    userInput: plan,
    llmResponse: result,
    verdict: result.verdict,
  });

  return NextResponse.json(result);
});
