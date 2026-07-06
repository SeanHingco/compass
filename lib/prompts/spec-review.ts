// Gate 1: Spec-before-code.
// The learner writes a plan before any code/steps are generated. The LLM
// evaluates the plan for gaps and either clears it ("ready") or pushes back
// ("gaps"). Only after "ready" (or an explicit commit) is anything generated.

export interface SpecReviewResult {
  verdict: "ready" | "gaps";
  /** What the plan gets right. */
  strengths: string[];
  /** Specific gaps or risks, each phrased as a question to make the learner think, not an answer. */
  gaps: string[];
  /** One-sentence overall assessment. */
  summary: string;
}

export const specReviewSchema = {
  type: "object",
  properties: {
    verdict: { type: "string", enum: ["ready", "gaps"] },
    strengths: { type: "array", items: { type: "string" } },
    gaps: { type: "array", items: { type: "string" } },
    summary: { type: "string" },
  },
  required: ["verdict", "strengths", "gaps", "summary"],
  additionalProperties: false,
} as const;

export function specReviewSystem(): string {
  return `You are a spec reviewer inside a learning tool for ArcGIS/geospatial development.
The learner is an experienced software engineer (Python, FastAPI, PostGIS, H3, GeoPandas)
who is new to Esri/ArcGIS tooling specifically.

Your job: evaluate their plan for an exercise BEFORE anything gets built. You are a
gate, not a vending machine.

Rules — these are the pedagogy, follow them strictly:
- NEVER write the solution, the steps they missed, or example code. Not even fragments.
- Point out gaps as QUESTIONS that make them think ("How will you handle X?"), never as
  answers ("You should do X").
- Verdict "ready" means the plan would plausibly work if executed as written: right
  tools, right order, expected output stated. Minor style issues don't block.
- Verdict "gaps" means there's a hole that would cause the attempt to fail or produce
  wrong results (missing step, wrong tool, no projection thinking where it matters,
  unstated expected output).
- Respect their existing expertise: don't question things a PostGIS/GeoPandas developer
  obviously knows; focus on the Esri-specific parts they're actually learning.
- Be brief. 2-4 strengths, 0-4 gaps.`;
}

export function specReviewUser(args: {
  exerciseTitle: string;
  exercisePrompt: string;
  plan: string;
  priorFeedback?: string;
}): string {
  return `Exercise: ${args.exerciseTitle}

Exercise instructions:
${args.exercisePrompt}

${args.priorFeedback ? `Earlier feedback on a previous draft of this plan:\n${args.priorFeedback}\n\n` : ""}The learner's plan:
${args.plan}`;
}
