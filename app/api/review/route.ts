import { NextRequest, NextResponse } from "next/server";
import { withErrors } from "@/lib/api-utils";
import { getDueCards, recordReview, type ReviewGrade } from "@/lib/srs";
import { callGate } from "@/lib/llm";
import {
  explainGradeSchema,
  explainGradeSystem,
  explainGradeUser,
  type ExplainGradeResult,
} from "@/lib/prompts/explain-grade";
import { getConcept } from "@/lib/curriculum";

// GET → cards due for review
export async function GET() {
  return NextResponse.json({ due: getDueCards() });
}

// POST {conceptTag, question, answer} → LLM-graded review + SM-2 update
export const POST = withErrors(async (req: NextRequest) => {
  const { conceptTag, question, answer } = await req.json();
  if (!conceptTag || !question || !answer?.trim()) {
    return NextResponse.json({ error: "conceptTag, question and a non-empty answer are required" }, { status: 400 });
  }

  const concept = getConcept(conceptTag);
  const result = await callGate<ExplainGradeResult>({
    system: explainGradeSystem(),
    userMessage: explainGradeUser({
      topic: question,
      context: concept ? `Concept under review: ${concept.label}` : undefined,
      explanation: answer,
    }),
    schema: explainGradeSchema as unknown as Record<string, unknown>,
  });

  const card = recordReview(conceptTag, question, answer, result.grade as ReviewGrade);

  return NextResponse.json({ ...result, nextDue: card.due_date });
});
