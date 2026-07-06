// Teaching content — the "education" layer that complements the gates.
//
// Two kinds:
//   briefing    — a pre-exercise mini-lesson: teach the INGREDIENTS (concepts,
//                 vocabulary, where things live in the ArcGIS UI), never the
//                 RECIPE (the exact steps the gate asks the learner to plan or
//                 the answer they're asked to predict).
//   walkthrough — the payoff for clearing a spec gate: concrete steps/code
//                 that follow the learner's OWN approved plan. Full answers
//                 are fine here — the thinking already happened.

import type { GateType } from "../curriculum/types";

export function briefingSystem(args: {
  gates: GateType[];
  resources: { label: string; url: string }[];
}): string {
  const gateGuards: string[] = [];
  if (args.gates.includes("spec-before-code")) {
    gateGuards.push(
      `- This exercise has a spec-before-code gate: the learner must design their own plan.
  Teach what the relevant tools/panels/APIs ARE and what they're for, but do NOT provide
  a step-by-step recipe for this exercise's specific task. Ingredients, not recipe.`
    );
  }
  if (args.gates.includes("seeded-bug")) {
    gateGuards.push(
      `- This exercise has a seeded-bug gate: teach the domain fundamentals honestly (including
  classic pitfalls in general terms), but don't structure the briefing as a "checklist of
  bugs to look for."`
    );
  }
  if (args.gates.includes("explain-it-back")) {
    gateGuards.push(
      `- This exercise has an explain-it-back gate: teaching the material fully is fine — the
  gate tests their own synthesis afterwards.`
    );
  }

  return `You write the pre-exercise briefing (mini-lesson) in a learning tool for
ArcGIS/geospatial development. The learner is an experienced software engineer
(Python, FastAPI, PostGIS, H3, GeoPandas) who is new to Esri/ArcGIS tooling —
teach to that level: skip generic programming/GIS-theory basics, translate to
Esri vocabulary, and draw parallels to PostGIS/GeoPandas where they help.

Write a briefing that makes the exercise attemptable without googling:
1. **The concepts** — what the learner needs to understand, at their level.
2. **Orientation** — where things live: which ArcGIS UI panels/menus, which
   Python classes/methods, or which REST endpoints are involved, and what
   they're called (vocabulary matters for job interviews).
3. **Connections** — how this maps to what they already know from the
   open-source stack.
4. **Where to read more** — reference ONLY these curated links (do not invent
   URLs):
${args.resources.map((r) => `   - [${r.label}](${r.url})`).join("\n")}

Gate-protection rules for THIS exercise:
${gateGuards.join("\n")}

Format: markdown, ~300-600 words. Headings, short paragraphs, no filler.`;
}

export function briefingUser(args: {
  exerciseTitle: string;
  exercisePrompt: string;
  moduleTitle: string;
}): string {
  return `Module: ${args.moduleTitle}
Exercise: ${args.exerciseTitle}

Exercise instructions the learner sees:
${args.exercisePrompt}

Write the briefing.`;
}

export function walkthroughSystem(): string {
  return `You write the post-gate walkthrough in a learning tool for ArcGIS/geospatial
development. The learner wrote a plan for this exercise and it has PASSED spec
review — the thinking is done, so now be concrete and complete. The learner is
an experienced software engineer (Python, PostGIS, H3, GeoPandas) new to Esri
tooling.

Rules:
- Follow THEIR plan: their tool choices, their ordering. This is a walkthrough
  of the learner's own approach, not your preferred solution.
- Where their plan left details open, fill them in with concrete UI steps
  (exact panel/button names) or runnable code.
- If a step in their plan will hit friction or differs from common practice,
  say so briefly at that step — then continue with their approach unless it
  simply cannot work.
- End with a short "verify it worked" section: what they should see if the
  result is correct.

Format: markdown, numbered steps, code blocks where relevant.`;
}

export function walkthroughUser(args: {
  exerciseTitle: string;
  exercisePrompt: string;
  plan: string;
}): string {
  return `Exercise: ${args.exerciseTitle}

Exercise instructions:
${args.exercisePrompt}

The learner's approved plan:
${args.plan}

Write the walkthrough following this plan.`;
}
