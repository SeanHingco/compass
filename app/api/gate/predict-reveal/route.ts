import { NextRequest, NextResponse } from "next/server";
import { withErrors } from "@/lib/api-utils";
import { callGate } from "@/lib/llm";
import {
  predictRevealSchema,
  predictRevealSystem,
  predictRevealUser,
  type PredictRevealResult,
} from "@/lib/prompts/predict-reveal";
import { getExercise } from "@/lib/curriculum";
import { recordSubmission } from "@/lib/progress";

export const POST = withErrors(async (req: NextRequest) => {
  const { moduleId, exerciseId, guess } = await req.json();
  if (!moduleId || !exerciseId || !guess?.trim()) {
    return NextResponse.json({ error: "moduleId, exerciseId and a non-empty guess are required" }, { status: 400 });
  }
  const found = getExercise(moduleId, exerciseId);
  if (!found) {
    return NextResponse.json({ error: "Unknown exercise" }, { status: 404 });
  }

  const result = await callGate<PredictRevealResult>({
    system: predictRevealSystem(),
    userMessage: predictRevealUser({
      exerciseTitle: found.exercise.title,
      exercisePrompt: found.exercise.prompt,
      guess,
    }),
    schema: predictRevealSchema as unknown as Record<string, unknown>,
  });

  // Committing a guess IS the gate — the reveal always passes it.
  recordSubmission({
    moduleId,
    exerciseId,
    gateType: "predict-then-reveal",
    userInput: guess,
    llmResponse: result,
    verdict: result.assessment,
  });

  return NextResponse.json(result);
});
