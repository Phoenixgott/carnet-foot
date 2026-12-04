/**
 * Exercice « Qui gagne ? » — logique PURE : tableau de 5 cartes + 2 ou 3 mains, trouver le gagnant.
 */
import type { Card, Combo } from "../../core/cards";
import { bestFive, categoryOf, describeHand, evaluate } from "../../core/evaluator";
import { type BaseQuestion, type Choice, type Rng, cardsLabel, drawCards, sortCombo } from "./logic-common";

export const SPLIT = "split";

export interface ShowdownQuestion extends BaseQuestion {
  board: Card[];
  hands: Combo[];
  scores: number[];
  /** Index des joueurs qui gagnent (plusieurs = partage). */
  winners: number[];
  best: Card[][];
  names: string[];
}

export function playerName(i: number): string {
  return `Joueur ${i + 1}`;
}

/** Question pour une situation précise. */
export function showdownQuestionFor(board: Card[], hands: Combo[]): ShowdownQuestion {
  const scores = hands.map((h) => evaluate([...h, ...board]));
  const top = Math.max(...scores);
  const winners = scores.flatMap((s, i) => (s === top ? [i] : []));
  const best = hands.map((h) => bestFive([...h, ...board]));
  const names = hands.map((h) => describeHand([...h, ...board]));
  const choices: Choice[] = hands.map((_, i) => ({ id: `p${i}`, label: playerName(i) }));
  choices.push({ id: SPLIT, label: "Partage" });
  const accepted = winners.length > 1 ? [SPLIT] : [`p${winners[0]}`];

  const explain: string[] = hands.map((_, i) => `${playerName(i)} : **${names[i]}** (${cardsLabel(best[i]!)}).`);
  if (winners.length > 1) {
    explain.push(`**Partage** entre ${winners.map(playerName).join(" et ")} : leurs 5 meilleures cartes ont exactement la même valeur.`);
    const boardPlays = winners.every((w) => best[w]!.every((c) => board.includes(c)));
    if (boardPlays) explain.push("Le tableau joue : la meilleure main, ce sont les 5 cartes du tableau, tes cartes ne servent à rien.");
  } else {
    explain.push(`**${playerName(winners[0]!)} gagne.**`);
  }
  const sameCat = scores.some((s, i) => !winners.includes(i) && categoryOf(s) === categoryOf(top));
  if (sameCat) {
    explain.push("Même catégorie de main : on compare les cartes une par une (la paire, puis les cartes d'accompagnement, le « kicker »). Seules les 5 meilleures cartes comptent.");
  } else {
    explain.push("Rappel de l'ordre : hauteur < paire < double paire < brelan < quinte < couleur < full < carré < quinte flush.");
  }
  return { board, hands, scores, winners, best, names, choices, accepted, explain };
}

/**
 * Situation aléatoire : 2 ou 3 joueurs. On favorise les cas instructifs :
 * partages (≈ 15 %) et duels serrés dans la même catégorie (≈ 45 %).
 */
export function makeShowdownQuestion(rng: Rng): ShowdownQuestion {
  const players = rng() < 0.65 ? 2 : 3;
  const r = rng();
  const want: "split" | "close" | "any" = r < 0.15 ? "split" : r < 0.6 ? "close" : "any";
  for (let tries = 0; ; tries++) {
    const cards = drawCards(rng, 5 + 2 * players);
    const board = cards.slice(0, 5);
    const hands: Combo[] = [];
    for (let i = 0; i < players; i++) hands.push(sortCombo([cards[5 + 2 * i]!, cards[6 + 2 * i]!]));
    const scores = hands.map((h) => evaluate([...h, ...board]));
    const sorted = [...scores].sort((a, b) => b - a);
    const ok =
      tries > 2000 ||
      want === "any" ||
      (want === "split" && sorted[0] === sorted[1]) ||
      (want === "close" && sorted[0] !== sorted[1] && categoryOf(sorted[0]!) === categoryOf(sorted[1]!) && categoryOf(sorted[0]!) >= 1);
    if (ok) return showdownQuestionFor(board, hands);
  }
}
