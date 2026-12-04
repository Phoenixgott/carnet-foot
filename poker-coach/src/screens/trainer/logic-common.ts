/**
 * Entraîneurs — outils PURS partagés (aucun accès au DOM ni au stockage : testables avec node --test).
 * Propriétaire : agent H.
 */
import { type Card, type Combo, cardLabel } from "../../core/cards";

export type Rng = () => number;

/** Nombre de questions d'une série. */
export const SERIES_LENGTH = 10;

/** Un choix de réponse (bouton). */
export interface Choice {
  id: string;
  label: string;
}

/** Ce que toute question d'entraînement fournit à l'interface. */
export interface BaseQuestion {
  choices: Choice[];
  /** Identifiants des réponses acceptées (au moins un). */
  accepted: string[];
  /** Explication : une ligne par paragraphe, **gras** autorisé. */
  explain: string[];
}

export function isCorrect(q: BaseQuestion, choiceId: string): boolean {
  return q.accepted.includes(choiceId);
}

/* ------------------------------------------------------------------ */
/* Hasard                                                              */
/* ------------------------------------------------------------------ */

export function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick<T>(arr: readonly T[], rng: Rng): T {
  if (arr.length === 0) throw new Error("Liste vide.");
  return arr[Math.floor(rng() * arr.length)]!;
}

/** Tirage pondéré (poids ≤ 0 ignorés). */
export function weightedPick<T>(items: readonly T[], weight: (t: T) => number, rng: Rng): T {
  let total = 0;
  for (const it of items) total += Math.max(0, weight(it));
  if (total <= 0) return pick(items, rng);
  let r = rng() * total;
  for (const it of items) {
    r -= Math.max(0, weight(it));
    if (r < 0) return it;
  }
  return items[items.length - 1]!;
}

/** Tire `n` cartes distinctes hors des cartes mortes. */
export function drawCards(rng: Rng, n: number, dead: Iterable<Card> = []): Card[] {
  const used = new Set<Card>(dead);
  const out: Card[] = [];
  while (out.length < n) {
    const c = Math.floor(rng() * 52);
    if (used.has(c)) continue;
    used.add(c);
    out.push(c);
  }
  return out;
}

export function drawCombo(rng: Rng, dead: Iterable<Card> = []): Combo {
  const [a, b] = drawCards(rng, 2, dead);
  return sortCombo([a!, b!]);
}

/** Carte la plus haute en premier (affichage). */
export function sortCombo(c: readonly [Card, Card] | readonly Card[]): Combo {
  const a = c[0]!;
  const b = c[1]!;
  return a >= b ? [a, b] : [b, a];
}

/** Mélange une copie (Fisher-Yates). */
export function shuffled<T>(arr: readonly T[], rng: Rng): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Formats français (sans DOM)                                         */
/* ------------------------------------------------------------------ */

/** 0.256 → "25,6 %" ; digits = 0 → "26 %". */
export function frPct(x: number, digits = 1): string {
  const f = 10 ** digits;
  const v = Math.round(x * 100 * f) / f;
  return `${v.toFixed(digits).replace(".", ",")} %`;
}

/** 2.5 → "2,5" ; 3 → "3". */
export function frNum(x: number, digits = 1): string {
  const f = 10 ** digits;
  return String(Math.round(x * f) / f).replace(".", ",");
}

export function cardsLabel(cards: readonly Card[]): string {
  return cards.map(cardLabel).join(" ");
}

/* ------------------------------------------------------------------ */
/* Statistiques (stockées dans "trainer.stats")                        */
/* ------------------------------------------------------------------ */

export interface ExerciseStats {
  answered: number;
  correct: number;
  /** Séries terminées. */
  series: number;
  /** Meilleur score d'une série (sur SERIES_LENGTH). */
  best: number;
  /** Plus longue suite de bonnes réponses. */
  bestStreak: number;
}

export type TrainerStats = Record<string, ExerciseStats>;

export function emptyStats(): ExerciseStats {
  return { answered: 0, correct: 0, series: 0, best: 0, bestStreak: 0 };
}

function statsOf(all: TrainerStats, id: string): ExerciseStats {
  return { ...emptyStats(), ...(all[id] ?? {}) };
}

/** Enregistre une réponse (copie, l'entrée n'est pas modifiée). */
export function recordAnswer(all: TrainerStats, id: string, ok: boolean, streak: number): TrainerStats {
  const s = statsOf(all, id);
  s.answered += 1;
  if (ok) s.correct += 1;
  s.bestStreak = Math.max(s.bestStreak, streak);
  return { ...all, [id]: s };
}

/** Enregistre la fin d'une série. */
export function recordSeries(all: TrainerStats, id: string, score: number): TrainerStats {
  const s = statsOf(all, id);
  s.series += 1;
  s.best = Math.max(s.best, score);
  return { ...all, [id]: s };
}

/** Taux de réussite 0..1, ou null si aucune réponse. */
export function successRate(s: ExerciseStats | undefined): number | null {
  if (!s || s.answered === 0) return null;
  return s.correct / s.answered;
}

/* ------------------------------------------------------------------ */
/* Répétition des erreurs (stockée dans "trainer.mistakes")            */
/* ------------------------------------------------------------------ */

export type Mistakes = Record<string, number>;
export const MISTAKE_MAX = 4;

/** Une erreur augmente le poids de la question (max 4), une bonne réponse le diminue (0 = oubliée). */
export function updateMistakes(m: Mistakes, key: string, ok: boolean): Mistakes {
  const out: Mistakes = { ...m };
  const cur = out[key] ?? 0;
  if (ok) {
    if (cur <= 1) delete out[key];
    else out[key] = cur - 1;
  } else {
    out[key] = Math.min(MISTAKE_MAX, cur + 2);
  }
  return out;
}
