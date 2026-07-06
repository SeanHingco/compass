import seed from "./seed.json";
import type { Curriculum, Module, Exercise, Concept } from "./types";

// JSON imports widen literal unions to string, so cast through unknown.
const curriculum = seed as unknown as Curriculum;

export function getCurriculum(): Curriculum {
  return curriculum;
}

export function getModule(moduleId: string): Module | undefined {
  return curriculum.modules.find((m) => m.id === moduleId);
}

export function getExercise(
  moduleId: string,
  exerciseId: string
): { module: Module; exercise: Exercise } | undefined {
  const module = getModule(moduleId);
  const exercise = module?.exercises.find((e) => e.id === exerciseId);
  return module && exercise ? { module, exercise } : undefined;
}

export function getConcept(tag: string): Concept | undefined {
  return curriculum.concepts.find((c) => c.tag === tag);
}

export type { Curriculum, Module, Exercise, Concept };
export type { GateType, AccountTier } from "./types";
