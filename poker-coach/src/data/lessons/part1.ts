/** Leçons partie 1 (bases, preflop, postflop, maths) — propriétaire : agent C1. */
import type { Lesson } from "../../core/types";
import { LESSONS_P1_BASES } from "./p1-bases";
import { LESSONS_P1_PREFLOP } from "./p1-preflop";
import { LESSONS_P1_POSTFLOP } from "./p1-postflop";
import { LESSONS_P1_MATHS } from "./p1-maths";

export const LESSONS_PART1: Lesson[] = [
  ...LESSONS_P1_BASES,
  ...LESSONS_P1_PREFLOP,
  ...LESSONS_P1_POSTFLOP,
  ...LESSONS_P1_MATHS,
];
