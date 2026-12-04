/**
 * Exercice « Compter les outs » — logique PURE.
 *
 * Ce qu'on compte : les cartes qui donnent AU MOINS UN BRELAN (brelan, quinte, couleur, full,
 * carré, quinte flush) grâce à tes cartes. On ne compte pas les cartes qui donnent seulement une paire
 * ou une double paire : elles ne suffisent souvent pas pour gagner (findOuts les classe dans les groupes
 * « Paire » / « Double paire »).
 */
import type { Card, Combo } from "../../core/cards";
import { HAND_CATEGORY } from "../../core/evaluator";
import { type OutsGroup, findOuts, hitProbability, ruleOf2And4 } from "../../core/odds";
import { type BaseQuestion, type Rng, cardsLabel, drawCards, frPct, shuffled, sortCombo } from "./logic-common";

export const OUTS_MIN_CATEGORY = HAND_CATEGORY.TRIPS;
export const OUTS_RULE =
  "On compte les cartes qui te donnent **au moins un brelan** (brelan, quinte, couleur, full…). Les cartes qui font seulement une paire ou une double paire ne comptent pas.";

export interface CountedOuts {
  cards: Card[];
  groups: OutsGroup[];
  /** Outs de findOuts, groupes « Paire » et « Double paire » compris. */
  all: number;
  currentLabel: string;
  currentCategory: number;
}

export function countOuts(hole: Combo, board: Card[]): CountedOuts {
  const r = findOuts(hole, board);
  const groups = r.groups.filter((g) => g.category >= OUTS_MIN_CATEGORY);
  const set = new Set<Card>();
  for (const g of groups) for (const c of g.cards) set.add(c);
  const cards = r.outs.filter((c) => set.has(c));
  return { cards, groups, all: r.outs.length, currentLabel: r.currentLabel, currentCategory: r.currentCategory };
}

export interface OutsQuestion extends BaseQuestion {
  hole: Combo;
  board: Card[];
  street: "flop" | "turn";
  counted: CountedOuts;
  answer: number;
}

/** Question pour une situation précise. */
export function outsQuestionFor(hole: Combo, board: Card[], rng: Rng): OutsQuestion {
  const counted = countOuts(hole, board);
  const n = counted.cards.length;
  const street = board.length === 3 ? "flop" : "turn";
  // Distracteurs proches + l'erreur classique (compter aussi les cartes qui font une paire).
  const cand = [counted.all, n + 1, n - 1, n + 2, n - 2, n + 3, n - 3, n + 4, n * 2];
  const values = [n];
  for (const v of cand) {
    if (values.length >= 4) break;
    if (v >= 0 && v <= 25 && !values.includes(v)) values.push(v);
  }
  const choices = shuffled(values, rng).map((v) => ({ id: `o${v}`, label: `${v} out${v > 1 ? "s" : ""}` }));

  const unseen = street === "flop" ? 47 : 46;
  const explain: string[] = [`Ta main actuelle : **${counted.currentLabel}**.`];
  if (n === 0) explain.push("Aucune carte ne te donne un brelan ou mieux.");
  for (const g of counted.groups) {
    explain.push(`**${g.label}** : ${g.cards.length} carte${g.cards.length > 1 ? "s" : ""} (${cardsLabel(g.cards)}).`);
  }
  explain.push(`Total : **${n} outs**.`);
  if (counted.all > n) {
    explain.push(`Les ${counted.all - n} autres cartes qui t'améliorent ne font qu'une paire ou une double paire : on ne les compte pas ici.`);
  }
  if (n > 0) {
    if (street === "flop") {
      explain.push(
        `Au flop : ${n} × 4 ≈ ${frPct(ruleOf2And4(n, 2), 0)} de toucher d'ici la river (exact : ${frPct(hitProbability(n, unseen, 2))}), ` +
          `${n} × 2 ≈ ${frPct(ruleOf2And4(n, 1), 0)} pour la carte suivante (exact : ${frPct(hitProbability(n, unseen, 1))}).`,
      );
    } else {
      explain.push(`Au turn : ${n} × 2 ≈ ${frPct(ruleOf2And4(n, 1), 0)} de toucher à la river (exact : ${frPct(hitProbability(n, unseen, 1))}).`);
    }
  }
  return { hole, board, street, counted, answer: n, choices, accepted: [`o${n}`], explain };
}

/**
 * Situation aléatoire avec un vrai tirage (au moins 4 outs, main actuelle au plus une double paire).
 * On tire d'abord une taille de tirage (petit 4-7, moyen 8-10, gros 11+) pour ne pas avoir que des
 * tirages ventraux (les plus fréquents au hasard).
 */
export function makeOutsQuestion(rng: Rng): OutsQuestion {
  const r = rng();
  const [min, max] = r < 0.3 ? [4, 7] : r < 0.7 ? [8, 10] : [11, 21];
  for (let tries = 0; ; tries++) {
    const cards = drawCards(rng, rng() < 0.6 ? 5 : 6);
    const hole = sortCombo([cards[0]!, cards[1]!]);
    const board = cards.slice(2);
    const c = countOuts(hole, board);
    if (c.currentCategory > HAND_CATEGORY.TWO_PAIR) continue;
    const n = c.cards.length;
    if ((n >= min && n <= max) || (tries > 20000 && n >= 4)) return outsQuestionFor(hole, board, rng);
  }
}
