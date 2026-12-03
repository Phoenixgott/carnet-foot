/** Leçons partie 1 (bases, preflop, postflop, maths) — propriétaire : agent C1. Version provisoire. */
import type { Lesson } from "../../core/types";

export const LESSONS_PART1: Lesson[] = [
  {
    id: "position",
    category: "bases",
    level: 1,
    title: "La position, ton premier avantage",
    summary: "Parler en dernier te donne de l'information gratuite.",
    minutes: 3,
    blocks: [
      { type: "p", text: "Le joueur au **bouton** parle en dernier après le flop : il voit ce que font les autres avant de décider." },
      { type: "example", title: "Exemple", text: "Avec As Kd au bouton, tu peux relancer plus souvent qu'en début de parole.", cards: "AsKd" },
    ],
    keyPoints: ["Joue plus de mains en position (CO, BTN), moins en début de parole (UTG)."],
    quiz: [{ question: "Quelle position parle en dernier après le flop ?", choices: ["UTG", "Le bouton", "La grosse blinde"], answer: 1, explanation: "Le bouton parle toujours en dernier après le flop." }],
  },
];
