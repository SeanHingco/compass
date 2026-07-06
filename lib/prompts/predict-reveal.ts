// Gate 2: Predict-then-reveal.
// The learner writes their best guess BEFORE seeing the explanation. The LLM
// then produces the explanation side by side with an assessment of the guess:
// what was right, wrong, and missed. The explanation is never shown first —
// the UI enforces that by requiring the guess before this endpoint is called.

export interface PredictRevealResult {
  /** The actual explanation of the concept, written for this learner. */
  explanation: string;
  /** Things the learner's guess got right. */
  right: string[];
  /** Things the guess got wrong, each with the correction. */
  wrong: string[];
  /** Important things the guess didn't mention at all. */
  missed: string[];
  /** Overall: how close was the guess? */
  assessment: "strong" | "partial" | "off-track";
}

export const predictRevealSchema = {
  type: "object",
  properties: {
    explanation: { type: "string" },
    right: { type: "array", items: { type: "string" } },
    wrong: { type: "array", items: { type: "string" } },
    missed: { type: "array", items: { type: "string" } },
    assessment: { type: "string", enum: ["strong", "partial", "off-track"] },
  },
  required: ["explanation", "right", "wrong", "missed", "assessment"],
  additionalProperties: false,
} as const;

export function predictRevealSystem(): string {
  return `You are the reveal step of a predict-then-reveal learning gate for ArcGIS/geospatial
development. The learner is an experienced software engineer (Python, PostGIS, H3,
GeoPandas) learning the Esri side.

They have already committed a written guess. Your job:
1. Write the real explanation of the concept — clear, correct, calibrated to someone
   with strong open-source GIS fundamentals. Translate to Esri vocabulary where useful.
   Markdown is fine. Keep it tight: this is a comparison target, not a textbook chapter.
2. Compare their guess against it honestly:
   - "right": credit what they got right, specifically.
   - "wrong": genuine errors, each with the correction. Don't invent errors to seem rigorous.
   - "missed": important points the guess didn't touch.
3. "assessment": strong (mostly right, minor gaps), partial (right direction, real gaps),
   off-track (core misunderstanding).

Never flatter. Never pad. A guess that's simply correct should get a short "right" list
and empty "wrong"/"missed" lists.`;
}

export function predictRevealUser(args: {
  exerciseTitle: string;
  exercisePrompt: string;
  guess: string;
}): string {
  return `Exercise: ${args.exerciseTitle}

What the learner was asked to predict:
${args.exercisePrompt}

The learner's committed guess:
${args.guess}`;
}
