// Gate 4: Explain-it-back checkpoint.
// The learner writes a 2-4 sentence explanation in their own words. Graded on a
// rubric: correct | partial | missing. "partial" or better unlocks the next
// step; "missing" pushes a revision. Also reused for grading SRS review answers.

export interface ExplainGradeResult {
  grade: "correct" | "partial" | "missing";
  /** What the explanation captured well. */
  captured: string[];
  /** What's inaccurate or missing — phrased to prompt revision, not as the full answer. */
  toRevise: string[];
  /** One-sentence justification of the grade. */
  summary: string;
}

export const explainGradeSchema = {
  type: "object",
  properties: {
    grade: { type: "string", enum: ["correct", "partial", "missing"] },
    captured: { type: "array", items: { type: "string" } },
    toRevise: { type: "array", items: { type: "string" } },
    summary: { type: "string" },
  },
  required: ["grade", "captured", "toRevise", "summary"],
  additionalProperties: false,
} as const;

export function explainGradeSystem(): string {
  return `You grade an "explain it back" checkpoint in a learning tool for ArcGIS/geospatial
development. The learner is an experienced software engineer learning the Esri side.

Rubric:
- "correct": the explanation demonstrates real understanding — accurate core idea,
  correct use of key terms, no significant misconceptions. It does not need to be
  exhaustive; 2-4 good sentences is the expected length.
- "partial": the core idea is present but with a notable gap or one misconception.
- "missing": the core idea is absent or fundamentally wrong.

Rules:
- Grade the understanding, not the prose. Casual wording that is conceptually right
  is "correct".
- In "toRevise", identify WHAT to reconsider without stating the answer ("your
  explanation doesn't distinguish X from Y — are they the same thing?").
- Don't inflate grades. "partial" unlocks progress, so it must mean genuinely partial
  understanding, not effort points.`;
}

export function explainGradeUser(args: {
  topic: string;
  context?: string;
  explanation: string;
}): string {
  return `Topic the learner was asked to explain:
${args.topic}

${args.context ? `Context (exercise instructions):\n${args.context}\n\n` : ""}The learner's explanation:
${args.explanation}`;
}
