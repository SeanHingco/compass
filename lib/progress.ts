import { getDb } from "./db";
import { getExercise, getCurriculum } from "./curriculum";
import type { GateType } from "./curriculum";
import { enqueueConcepts } from "./srs";

// Gate-passing rules:
// - spec-before-code:    verdict "ready"
// - predict-then-reveal: passes on reveal (committing a guess IS the gate)
// - seeded-bug:          verdict "fixed"
// - explain-it-back:     grade "correct" or "partial"
const PASSING_VERDICTS: Record<GateType, string[]> = {
  "spec-before-code": ["ready"],
  "predict-then-reveal": ["strong", "partial", "off-track"],
  "seeded-bug": ["fixed"],
  "explain-it-back": ["correct", "partial"],
};

export function recordSubmission(args: {
  moduleId: string;
  exerciseId: string;
  gateType: GateType;
  userInput: string;
  llmResponse: unknown;
  verdict: string;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO submissions (module_id, exercise_id, gate_type, user_input, llm_response, verdict)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    args.moduleId,
    args.exerciseId,
    args.gateType,
    args.userInput,
    JSON.stringify(args.llmResponse),
    args.verdict
  );

  db.prepare(
    `INSERT INTO exercise_progress (module_id, exercise_id, status)
     VALUES (?, ?, 'in_progress')
     ON CONFLICT (module_id, exercise_id) DO NOTHING`
  ).run(args.moduleId, args.exerciseId);

  maybeCompleteExercise(args.moduleId, args.exerciseId);
}

export function gatePassed(
  moduleId: string,
  exerciseId: string,
  gateType: GateType
): boolean {
  const db = getDb();
  const passing = PASSING_VERDICTS[gateType];
  const row = db
    .prepare(
      `SELECT COUNT(*) AS n FROM submissions
       WHERE module_id = ? AND exercise_id = ? AND gate_type = ?
       AND verdict IN (${passing.map(() => "?").join(",")})`
    )
    .get(moduleId, exerciseId, gateType, ...passing) as { n: number };
  return row.n > 0;
}

/** If every gate of the exercise has a passing submission, mark it completed and enqueue SRS concepts. */
function maybeCompleteExercise(moduleId: string, exerciseId: string) {
  const found = getExercise(moduleId, exerciseId);
  if (!found) return;
  const allPassed = found.exercise.gates.every((g) =>
    gatePassed(moduleId, exerciseId, g)
  );
  if (!allPassed) return;

  const db = getDb();
  const existing = db
    .prepare(
      `SELECT status FROM exercise_progress WHERE module_id = ? AND exercise_id = ?`
    )
    .get(moduleId, exerciseId) as { status: string } | undefined;
  if (existing?.status === "completed") return;

  db.prepare(
    `INSERT INTO exercise_progress (module_id, exercise_id, status, completed_at)
     VALUES (?, ?, 'completed', datetime('now'))
     ON CONFLICT (module_id, exercise_id)
     DO UPDATE SET status = 'completed', completed_at = datetime('now')`
  ).run(moduleId, exerciseId);

  enqueueConcepts(found.exercise.conceptTags);
}

export interface ExerciseStatus {
  moduleId: string;
  exerciseId: string;
  status: "not_started" | "in_progress" | "completed";
  /** Locking: exercises within a module unlock sequentially; modules are always open. */
  unlocked: boolean;
}

/** Status for every exercise, with strict-within-module / free-across-modules locking applied. */
export function getAllStatuses(): ExerciseStatus[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT module_id, exercise_id, status FROM exercise_progress`)
    .all() as { module_id: string; exercise_id: string; status: string }[];
  const byKey = new Map(
    rows.map((r) => [`${r.module_id}/${r.exercise_id}`, r.status])
  );

  const result: ExerciseStatus[] = [];
  for (const mod of getCurriculum().modules) {
    let previousCompleted = true; // first exercise of every module is unlocked
    for (const ex of mod.exercises) {
      const status = (byKey.get(`${mod.id}/${ex.id}`) ??
        "not_started") as ExerciseStatus["status"];
      result.push({
        moduleId: mod.id,
        exerciseId: ex.id,
        status,
        unlocked: previousCompleted,
      });
      previousCompleted = status === "completed";
    }
  }
  return result;
}

export function getSubmissions(moduleId: string, exerciseId: string) {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM submissions WHERE module_id = ? AND exercise_id = ? ORDER BY created_at ASC`
    )
    .all(moduleId, exerciseId);
}
