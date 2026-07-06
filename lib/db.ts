import Database from "better-sqlite3";
import path from "path";

// Single-file SQLite DB in the project root. Gitignored.
const DB_PATH = path.join(process.cwd(), "compass.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  migrate(db);
  return db;
}

function migrate(db: Database.Database) {
  db.exec(`
    -- Per-exercise progress. An exercise is 'completed' when all its gates pass.
    CREATE TABLE IF NOT EXISTS exercise_progress (
      module_id    TEXT NOT NULL,
      exercise_id  TEXT NOT NULL,
      status       TEXT NOT NULL DEFAULT 'not_started', -- not_started | in_progress | completed
      completed_at TEXT,
      PRIMARY KEY (module_id, exercise_id)
    );

    -- Every gate interaction: plans, guesses, explanations, bug-fix attempts,
    -- and the LLM's structured feedback. Append-only history.
    CREATE TABLE IF NOT EXISTS submissions (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id    TEXT NOT NULL,
      exercise_id  TEXT NOT NULL,
      gate_type    TEXT NOT NULL,  -- spec-before-code | predict-then-reveal | seeded-bug | explain-it-back
      user_input   TEXT NOT NULL,
      llm_response TEXT,           -- JSON, shape depends on gate_type
      verdict      TEXT,           -- gate-specific: ready|gaps, correct|partial|missing, fixed|not_fixed
      created_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Active seeded-bug instances (generated live per attempt).
    CREATE TABLE IF NOT EXISTS bug_instances (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id     TEXT NOT NULL,
      exercise_id   TEXT NOT NULL,
      buggy_code    TEXT NOT NULL,
      solution_code TEXT NOT NULL,
      bugs_json     TEXT NOT NULL,  -- [{category, description, line_hint}]
      expected_behavior TEXT NOT NULL,
      status        TEXT NOT NULL DEFAULT 'active', -- active | solved | abandoned
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Cached LLM-generated teaching content: per-exercise briefings and
    -- post-spec walkthroughs. Regenerated only when stale.
    CREATE TABLE IF NOT EXISTS lessons (
      module_id   TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      kind        TEXT NOT NULL,   -- briefing | walkthrough
      content     TEXT NOT NULL,   -- markdown
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (module_id, exercise_id, kind)
    );

    -- SM-2 spaced-repetition cards, one per (concept, question).
    CREATE TABLE IF NOT EXISTS srs_cards (
      concept_tag   TEXT NOT NULL,
      question      TEXT NOT NULL,
      ease          REAL NOT NULL DEFAULT 2.5,
      interval_days REAL NOT NULL DEFAULT 0,
      reps          INTEGER NOT NULL DEFAULT 0,
      due_date      TEXT NOT NULL,     -- ISO date; due when <= today
      introduced_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (concept_tag, question)
    );

    -- Review history for SRS cards.
    CREATE TABLE IF NOT EXISTS srs_reviews (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      concept_tag TEXT NOT NULL,
      question    TEXT NOT NULL,
      user_answer TEXT NOT NULL,
      grade       TEXT,               -- correct | partial | missing (LLM verdict)
      quality     INTEGER,            -- 0-5 SM-2 quality derived from grade
      reviewed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
