/**
 * Classes de mains (169) et ranges — propriétaire : agent B (ranges).
 * Les fonctions marquées CONTRAT existent déjà et doivent garder leur signature.
 *
 * Grille 13×13 : lignes et colonnes dans l'ordre GRID_RANKS (A en haut à gauche).
 *   ligne < colonne → assortie ("AKs", au-dessus de la diagonale)
 *   ligne > colonne → dépareillée ("AKo", en dessous)
 *   ligne = colonne → paire ("AA")
 */
import { type Card, type Combo, RANKS, rankOf, suitOf } from "./cards";

/** CONTRAT */
export const GRID_RANKS = "AKQJT98765432";

/** CONTRAT — libellé de la case (ligne, colonne), 0..12. */
export function gridLabel(row: number, col: number): string {
  const a = GRID_RANKS[row]!;
  const b = GRID_RANKS[col]!;
  if (row === col) return a + b;
  return row < col ? a + b + "s" : b + a + "o";
}

/** CONTRAT — les 169 classes dans l'ordre de la grille (ligne par ligne). */
export const ALL_CLASSES: readonly string[] = Array.from({ length: 169 }, (_, i) => gridLabel(Math.floor(i / 13), i % 13));

/** CONTRAT — classe d'une main de deux cartes : [As, Kd] → "AKo", [7h, 7c] → "77". */
export function handClass(combo: Combo | readonly Card[]): string {
  const [c1, c2] = combo as [Card, Card];
  const r1 = rankOf(c1);
  const r2 = rankOf(c2);
  const hi = Math.max(r1, r2);
  const lo = Math.min(r1, r2);
  if (hi === lo) return RANKS[hi]! + RANKS[lo]!;
  return RANKS[hi]! + RANKS[lo]! + (suitOf(c1) === suitOf(c2) ? "s" : "o");
}

/** CONTRAT — position (ligne, colonne) d'une classe dans la grille. */
export function gridPosition(label: string): { row: number; col: number } {
  const i = ALL_CLASSES.indexOf(label);
  if (i < 0) throw new Error(`Classe de main inconnue : « ${label} »`);
  return { row: Math.floor(i / 13), col: i % 13 };
}
