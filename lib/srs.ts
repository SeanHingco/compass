import { getDb } from "./db";
import { getConcept } from "./curriculum";

// SM-2 spaced repetition. Cards are (concept_tag, question) pairs seeded from
// the curriculum when an exercise introducing that concept is completed.
// Reviews are graded by the LLM (correct/partial/missing) and mapped to SM-2
// quality scores.

export interface SrsCard {
  concept_tag: string;
  question: string;
  ease: number;
  interval_days: number;
  reps: number;
  due_date: string;
  introduced_at: string;
}

export type ReviewGrade = "correct" | "partial" | "missing";

const GRADE_TO_QUALITY: Record<ReviewGrade, number> = {
  correct: 5,
  partial: 3,
  missing: 1,
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}

/** Enqueue SRS cards for the given concept tags (idempotent). First review is due tomorrow. */
export function enqueueConcepts(conceptTags: string[]) {
  const db = getDb();
  const insert = db.prepare(`
    INSERT OR IGNORE INTO srs_cards (concept_tag, question, due_date)
    VALUES (?, ?, ?)
  `);
  const firstDue = addDays(1);
  for (const tag of conceptTags) {
    const concept = getConcept(tag);
    if (!concept) continue;
    for (const q of concept.reviewQuestions) {
      insert.run(tag, q, firstDue);
    }
  }
}

/** Cards due today or earlier, oldest due first. */
export function getDueCards(): SrsCard[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM srs_cards WHERE due_date <= ? ORDER BY due_date ASC`
    )
    .all(todayISO()) as SrsCard[];
}

export function countDueCards(): number {
  const db = getDb();
  const row = db
    .prepare(`SELECT COUNT(*) AS n FROM srs_cards WHERE due_date <= ?`)
    .get(todayISO()) as { n: number };
  return row.n;
}

/** Apply an SM-2 update for a graded review and record it. Returns the updated card. */
export function recordReview(
  conceptTag: string,
  question: string,
  userAnswer: string,
  grade: ReviewGrade
): SrsCard {
  const db = getDb();
  const card = db
    .prepare(`SELECT * FROM srs_cards WHERE concept_tag = ? AND question = ?`)
    .get(conceptTag, question) as SrsCard | undefined;
  if (!card) throw new Error(`No SRS card for ${conceptTag}: ${question}`);

  const quality = GRADE_TO_QUALITY[grade];

  let { ease, interval_days, reps } = card;
  if (quality < 3) {
    // Failed recall: reset repetition count, resurface tomorrow.
    reps = 0;
    interval_days = 1;
  } else {
    reps += 1;
    if (reps === 1) interval_days = 1;
    else if (reps === 2) interval_days = 6;
    else interval_days = interval_days * ease;
  }
  ease = Math.max(
    1.3,
    ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  const due = addDays(interval_days);
  db.prepare(
    `UPDATE srs_cards SET ease = ?, interval_days = ?, reps = ?, due_date = ?
     WHERE concept_tag = ? AND question = ?`
  ).run(ease, interval_days, reps, due, conceptTag, question);

  db.prepare(
    `INSERT INTO srs_reviews (concept_tag, question, user_answer, grade, quality)
     VALUES (?, ?, ?, ?, ?)`
  ).run(conceptTag, question, userAnswer, grade, quality);

  return { ...card, ease, interval_days, reps, due_date: due };
}
