/** Leçons — agrégateur (propriétaire : le chef). Le contenu est dans src/data/lessons/*.ts. */
import type { Lesson, LessonCategoryInfo } from "../core/types";
import { LESSONS_PART1 } from "./lessons/part1";
import { LESSONS_PART2 } from "./lessons/part2";

export const LESSON_CATEGORIES: LessonCategoryInfo[] = [
  { id: "bases", label: "Les bases", icon: "🃏", description: "Règles, valeur des mains, déroulement d'un coup, position." },
  { id: "preflop", label: "Avant le flop", icon: "🟥", description: "Quelles mains jouer, comment relancer, 3-bet." },
  { id: "postflop", label: "Après le flop", icon: "🎴", description: "C-bet, lecture du tableau, jouer ses tirages, la rivière." },
  { id: "maths", label: "Les maths utiles", icon: "🧮", description: "Outs, cotes du pot, équité, espérance de gain." },
  { id: "tournois", label: "Tournois", icon: "🏆", description: "Phases d'un tournoi, petit tapis, bulle, table finale." },
  { id: "lecture", label: "Lire ses adversaires", icon: "🕵️", description: "Types de joueurs, tailles de mise, exploiter les erreurs." },
  { id: "mental", label: "Le mental", icon: "🧠", description: "Tilt, variance, discipline, routine de session." },
  { id: "bankroll", label: "Gérer son argent", icon: "💰", description: "Bankroll, limites, quand monter ou descendre." },
  { id: "unibet", label: "Jouer sur Unibet", icon: "🟢", description: "Particularités de la salle, formats, règles à respecter." },
];

export const LESSONS: Lesson[] = [...LESSONS_PART1, ...LESSONS_PART2];
