import { NextRequest, NextResponse } from "next/server";
import { withErrors } from "@/lib/api-utils";
import { callClarify } from "@/lib/llm";
import { clarifySystem } from "@/lib/prompts/clarify";
import { getExercise } from "@/lib/curriculum";

export const POST = withErrors(async (req: NextRequest) => {
  const { moduleId, exerciseId, question, activeGate } = await req.json();
  if (!question?.trim()) {
    return NextResponse.json({ error: "question is required" }, { status: 400 });
  }
  const found = getExercise(moduleId, exerciseId);
  if (!found) {
    return NextResponse.json({ error: "Unknown exercise" }, { status: 404 });
  }

  const answer = await callClarify({
    system: clarifySystem({
      exerciseTitle: found.exercise.title,
      exercisePrompt: found.exercise.prompt,
      activeGate: activeGate ?? found.exercise.gates[0],
    }),
    userMessage: question,
  });

  return NextResponse.json({ answer });
});
