/**
 * Représentation des cartes — CONTRAT PARTAGÉ (ne pas modifier sans prévenir le chef).
 *
 * Une carte est un entier 0..51 :
 *   rang    = Math.floor(carte / 4)  → 0 = deux, 1 = trois, …, 8 = dix (T), 9 = valet (J),
 *                                       10 = dame (Q), 11 = roi (K), 12 = as (A)
 *   couleur = carte % 4              → 0 = pique (s), 1 = cœur (h), 2 = carreau (d), 3 = trèfle (c)
 *
 * Notation texte (anglaise, standard du poker) : "As", "Td", "7c", "2h".
 */

export type Card = number;
/** Deux cartes privatives (main de départ), toujours deux cartes différentes. */
export type Combo = readonly [Card, Card];

export const RANKS = "23456789TJQKA";
export const SUITS = "shdc";
export const SUIT_SYMBOLS = ["♠", "♥", "♦", "♣"] as const;
export const SUIT_NAMES_FR = ["pique", "cœur", "carreau", "trèfle"] as const;
/** Nom français de chaque rang (singulier), index = rang. */
export const RANK_NAMES_FR = [
  "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
  "valet", "dame", "roi", "as",
] as const;
/**
 * Lettre affichée sur les cartes : système anglais, comme sur les salles en ligne
 * (J = valet, Q = dame, K = roi, A = as) ; le 10 s'affiche "10".
 * (Le nom historique « _FR » est gardé pour ne pas casser les imports.)
 */
export const RANK_LABELS_FR = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;

export const NB_CARDS = 52;

export function rankOf(c: Card): number {
  return c >> 2;
}

export function suitOf(c: Card): number {
  return c & 3;
}

export function makeCard(rank: number, suit: number): Card {
  return rank * 4 + suit;
}

/** "As" → 51. Accepte aussi "10s" pour le dix, majuscules/minuscules indifférentes. Lève une erreur si invalide. */
export function parseCard(text: string): Card {
  const t = text.trim();
  const m = /^(10|[2-9TJQKA])([shdc])$/i.exec(t);
  if (!m) throw new Error(`Carte invalide : « ${text} »`);
  const r = m[1] === "10" ? 8 : RANKS.indexOf(m[1]!.toUpperCase());
  const s = SUITS.indexOf(m[2]!.toLowerCase());
  return makeCard(r, s);
}

/** "AsKd" ou "As Kd" ou "As,Kd" → [51, 46]. */
export function parseCards(text: string): Card[] {
  const compact = text.replace(/[\s,;]+/g, "");
  const out: Card[] = [];
  const re = /(10|[2-9TJQKA])([shdc])/gi;
  let m: RegExpExecArray | null;
  let consumed = 0;
  while ((m = re.exec(compact)) !== null) {
    if (m.index !== consumed) throw new Error(`Cartes invalides : « ${text} »`);
    out.push(parseCard(m[0]));
    consumed = m.index + m[0].length;
  }
  if (consumed !== compact.length) throw new Error(`Cartes invalides : « ${text} »`);
  return out;
}

/** 51 → "As" */
export function cardToString(c: Card): string {
  return RANKS[rankOf(c)]! + SUITS[suitOf(c)]!;
}

export function cardsToString(cards: readonly Card[]): string {
  return cards.map(cardToString).join(" ");
}

/** 51 → "A♠" (affichage : 10, J, Q, K, A). */
export function cardLabel(c: Card): string {
  return RANK_LABELS_FR[rankOf(c)]! + SUIT_SYMBOLS[suitOf(c)]!;
}

export function isRed(c: Card): boolean {
  const s = suitOf(c);
  return s === 1 || s === 2;
}

/** Paquet complet 0..51. */
export function fullDeck(): Card[] {
  return Array.from({ length: NB_CARDS }, (_, i) => i);
}

/** Paquet sans les cartes mortes (déjà distribuées / connues). */
export function deckWithout(dead: Iterable<Card>): Card[] {
  const used = new Set(dead);
  return fullDeck().filter((c) => !used.has(c));
}

/** Générateur pseudo-aléatoire rapide et reproductible (mulberry32). Renvoie un flottant dans [0, 1). */
export function makeRng(seed: number = (Math.random() * 2 ** 32) >>> 0): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mélange de Fisher-Yates en place. */
export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

/** Vrai si toutes les cartes sont distinctes et valides. */
export function areDistinct(cards: readonly Card[]): boolean {
  const s = new Set<number>();
  for (const c of cards) {
    if (!Number.isInteger(c) || c < 0 || c >= NB_CARDS || s.has(c)) return false;
    s.add(c);
  }
  return true;
}
