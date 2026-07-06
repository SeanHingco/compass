// Gate 3: Seeded-bug exercises. Two LLM calls:
//   1. generate — produce a working solution, then deliberately introduce 1-3
//      tagged bugs and return the buggy version + expected behavior.
//   2. check — evaluate the learner's fixed code against the seeded bugs.
// Bug categories are tagged so variety can be tracked across attempts.

export const BUG_CATEGORIES = [
  "wrong-projection",
  "wrong-parameter",
  "off-by-one",
  "wrong-join-type",
  "wrong-layer-index",
  "auth-misuse",
  "wrong-units",
  "wrong-method",
] as const;

export interface SeededBug {
  category: string;
  /** Private description of the bug — shown only after solving. */
  description: string;
}

export interface BugGenerateResult {
  /** The correct, working solution (kept server-side until solved). */
  solutionCode: string;
  /** The version with bugs introduced — what the learner sees. */
  buggyCode: string;
  /** Plain-language description of what the code SHOULD do when correct. */
  expectedBehavior: string;
  bugs: SeededBug[];
}

export const bugGenerateSchema = {
  type: "object",
  properties: {
    solutionCode: { type: "string" },
    buggyCode: { type: "string" },
    expectedBehavior: { type: "string" },
    bugs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: { type: "string" },
          description: { type: "string" },
        },
        required: ["category", "description"],
        additionalProperties: false,
      },
    },
  },
  required: ["solutionCode", "buggyCode", "expectedBehavior", "bugs"],
  additionalProperties: false,
} as const;

export function bugGenerateSystem(): string {
  return `You create seeded-bug debugging exercises for a learner who is an experienced
Python/GeoPandas/PostGIS engineer learning ArcGIS-specific tooling.

Process:
1. Write a short, correct, runnable Python script for the exercise context (30-60 lines,
   self-contained, minimal dependencies beyond the ones the context names).
2. Introduce 1-3 deliberate bugs into a copy. Each bug must:
   - be REAL: the script runs-but-is-wrong or fails in an instructive way;
   - be findable from the code + expected-behavior description alone;
   - teach something geospatial or ArcGIS-specific (not a typo hunt);
   - belong to one of these categories: ${BUG_CATEGORIES.join(", ")}.
3. Describe the expected behavior precisely enough that the learner can tell the buggy
   version deviates — but WITHOUT hinting where the bugs are.

Vary bug categories across the "avoid repeating" list if one is provided.
The buggy code must be identical to the solution except for the seeded bugs — no
cosmetic diffs that create false leads.`;
}

export function bugGenerateUser(args: {
  exerciseTitle: string;
  bugContext: string;
  avoidCategories?: string[];
}): string {
  return `Exercise: ${args.exerciseTitle}

Script context:
${args.bugContext}

${
  args.avoidCategories?.length
    ? `Bug categories already used recently — prefer different ones: ${args.avoidCategories.join(", ")}`
    : ""
}`;
}

// --- Check step ---

export interface BugCheckResult {
  verdict: "fixed" | "partial" | "not_fixed";
  /** Per-bug status. */
  bugResults: {
    category: string;
    found: boolean;
    /** Feedback: confirm the fix, or (if not found) a nudge — NOT the answer. */
    feedback: string;
  }[];
  /** Whether the learner introduced any new problems. */
  newIssues: string[];
  summary: string;
}

export const bugCheckSchema = {
  type: "object",
  properties: {
    verdict: { type: "string", enum: ["fixed", "partial", "not_fixed"] },
    bugResults: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: { type: "string" },
          found: { type: "boolean" },
          feedback: { type: "string" },
        },
        required: ["category", "found", "feedback"],
        additionalProperties: false,
      },
    },
    newIssues: { type: "array", items: { type: "string" } },
    summary: { type: "string" },
  },
  required: ["verdict", "bugResults", "newIssues", "summary"],
  additionalProperties: false,
} as const;

export function bugCheckSystem(): string {
  return `You grade a seeded-bug debugging attempt. You know the original solution, the
buggy version, and the list of seeded bugs. The learner submits their fixed code.

For each seeded bug, decide whether their submission actually fixes it (any correct
approach counts, not just the original solution's approach).

Rules:
- If a bug is NOT fixed, give a nudge that narrows attention (e.g. "look at how the
  buffer distance interacts with the layer's CRS") — never the fix itself.
- If they fixed it a different-but-valid way, that counts as found.
- Flag any new problems their edits introduced.
- verdict: "fixed" = all seeded bugs fixed and no serious new issues;
  "partial" = some fixed; "not_fixed" = none fixed.`;
}

export function bugCheckUser(args: {
  solutionCode: string;
  buggyCode: string;
  bugs: SeededBug[];
  expectedBehavior: string;
  submittedCode: string;
}): string {
  return `Original correct solution:
\`\`\`python
${args.solutionCode}
\`\`\`

Buggy version given to the learner:
\`\`\`python
${args.buggyCode}
\`\`\`

Seeded bugs:
${args.bugs.map((b, i) => `${i + 1}. [${b.category}] ${b.description}`).join("\n")}

Expected behavior: ${args.expectedBehavior}

The learner's submitted fix:
\`\`\`python
${args.submittedCode}
\`\`\``;
}
