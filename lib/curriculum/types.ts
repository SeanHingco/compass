// Curriculum data model. The seed JSON (seed.json) conforms to these types.
// Edit seed.json to change content — no code changes needed.

export type GateType =
  | "spec-before-code"
  | "predict-then-reveal"
  | "seeded-bug"
  | "explain-it-back";

// What the exercise needs from ArcGIS:
//   "none"                   — no ArcGIS account needed (concept-only)
//   "public-free"            — free public ArcGIS Online account is enough
//   "location-platform-free" — free ArcGIS Location Platform (developer) account
//   "org-account"            — needs an org account (21-day trial / Personal Use / paid)
export type AccountTier =
  | "none"
  | "public-free"
  | "location-platform-free"
  | "org-account";

export interface Resource {
  label: string;
  url: string;
}

export interface Exercise {
  id: string;
  title: string;
  /** Markdown. Shown at the top of the exercise screen. */
  prompt: string;
  /** Gates the learner must pass, in order. Most exercises have one. */
  gates: GateType[];
  /** Concept tags introduced/reinforced here. Completing the exercise enqueues matching SRS cards. */
  conceptTags: string[];
  estimatedMinutes: number;
  accountTier: AccountTier;
  /** Optional note shown when the exercise needs an account tier the learner may not have. */
  accountNote?: string;
  /** For seeded-bug gates: context given to the LLM so it generates a relevant solution to bug. */
  bugContext?: string;
  /** Hand-curated official docs/tutorials for this exercise. */
  resources?: Resource[];
}

export interface Module {
  id: string;
  title: string;
  description: string;
  exercises: Exercise[];
}

export interface Concept {
  /** Matches Exercise.conceptTags entries. */
  tag: string;
  label: string;
  /** Spaced-repetition questions for this concept. */
  reviewQuestions: string[];
}

export interface Curriculum {
  modules: Module[];
  concepts: Concept[];
}
