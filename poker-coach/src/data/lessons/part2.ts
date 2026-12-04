/** Leçons partie 2 (tournois, lecture, mental, bankroll, unibet) — propriétaire : agent C2. */
import type { Lesson } from "../../core/types";
import { LESSONS_TOURNOIS } from "./p2-tournois";
import { LESSONS_LECTURE } from "./p2-lecture";
import { LESSONS_MENTAL } from "./p2-mental";
import { LESSONS_BANKROLL } from "./p2-bankroll";
import { LESSONS_UNIBET } from "./p2-unibet";

export const LESSONS_PART2: Lesson[] = [
  ...LESSONS_TOURNOIS,
  ...LESSONS_LECTURE,
  ...LESSONS_MENTAL,
  ...LESSONS_BANKROLL,
  ...LESSONS_UNIBET,
];
