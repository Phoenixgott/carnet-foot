/**
 * Classes de mains (169) et ranges — propriétaire : agent B (ranges).
 * Les fonctions marquées CONTRAT existent déjà et doivent garder leur signature.
 *
 * Grille 13×13 : lignes et colonnes dans l'ordre GRID_RANKS (A en haut à gauche).
 *   ligne < colonne → assortie ("AKs", au-dessus de la diagonale)
 *   ligne > colonne → dépareillée ("AKo", en dessous)
 *   ligne = colonne → paire ("AA")
 *
 * Une « range » (éventail de mains) est une Map classe → poids (0..1).
 * Le poids est la fréquence : 1 = on joue toujours la main, 0,5 = une fois sur deux.
 */
import { type Card, type Combo, RANKS, makeCard, rankOf, suitOf } from "./cards";
import type { ChartCell } from "./types";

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

/* ------------------------------------------------------------------ */
/* Combinaisons d'une classe                                           */
/* ------------------------------------------------------------------ */

/** Nombre total de mains de départ différentes (52 × 51 / 2). */
export const TOTAL_COMBOS = 1326;

const CLASS_SET: ReadonlySet<string> = new Set(ALL_CLASSES);

/** Vrai si le texte est exactement une des 169 classes ("AA", "AKs", "AKo"). */
export function isHandClass(label: string): boolean {
  return CLASS_SET.has(label);
}

function checkClass(label: string): void {
  if (!CLASS_SET.has(label)) {
    throw new Error(`Classe de main inconnue : « ${label} ». Exemples valides : AA, AKs, AKo.`);
  }
}

/** Nombre de combinaisons d'une classe : 6 pour une paire, 4 assortie, 12 dépareillée. */
export function comboCount(label: string): number {
  checkClass(label);
  if (label.length === 2) return 6;
  return label[2] === "s" ? 4 : 12;
}

/**
 * Toutes les combinaisons (cartes précises) d'une classe, carte la plus haute en premier.
 * Les combinaisons qui utilisent une carte morte (déjà vue) sont retirées.
 */
export function classCombos(label: string, dead?: Iterable<Card>): Combo[] {
  checkClass(label);
  const hi = RANKS.indexOf(label[0]!);
  const lo = RANKS.indexOf(label[1]!);
  const deadSet = new Set(dead ?? []);
  const out: Combo[] = [];
  const push = (a: Card, b: Card): void => {
    if (!deadSet.has(a) && !deadSet.has(b)) out.push([a, b]);
  };
  for (let s1 = 0; s1 < 4; s1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      if (label.length === 2) {
        if (s1 < s2) push(makeCard(hi, s1), makeCard(lo, s2));
      } else if (label[2] === "s") {
        if (s1 === s2) push(makeCard(hi, s1), makeCard(lo, s2));
      } else if (s1 !== s2) {
        push(makeCard(hi, s1), makeCard(lo, s2));
      }
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Lecture d'une range écrite en texte                                 */
/* ------------------------------------------------------------------ */

/** Une main lue dans le texte : rang haut, rang bas (0 = deux … 12 = as) et type. */
interface HandToken {
  hi: number;
  lo: number;
  /** "p" = paire, "s" = assortie, "o" = dépareillée, "" = les deux (ex. "AK"). */
  kind: "p" | "s" | "o" | "";
}

const EXAMPLES = "Exemples valides : AKs, QQ+, 22-55, A5s-A2s, K9o+, 76s:0.5.";

function rangeError(token: string, why: string): Error {
  return new Error(`Range invalide : « ${token} » — ${why} ${EXAMPLES}`);
}

function classOf(hi: number, lo: number, suffix: "s" | "o" | ""): string {
  return RANKS[hi]! + RANKS[lo]! + suffix;
}

/** "AKs" → { hi: 12, lo: 11, kind: "s" } ; accepte "aks", "KAs", "A10s". */
function readHand(text: string, token: string): HandToken {
  const m = /^([2-9TJQKA])([2-9TJQKA])([SO])?$/.exec(text.toUpperCase().replace(/10/g, "T"));
  if (!m) throw rangeError(token, "main non reconnue.");
  const r1 = RANKS.indexOf(m[1]!);
  const r2 = RANKS.indexOf(m[2]!);
  const suffix = (m[3] ?? "").toLowerCase() as "s" | "o" | "";
  if (r1 === r2) {
    if (suffix !== "") throw rangeError(token, "une paire ne peut pas être assortie ou dépareillée (écris « 77 »).");
    return { hi: r1, lo: r1, kind: "p" };
  }
  return { hi: Math.max(r1, r2), lo: Math.min(r1, r2), kind: suffix };
}

/** Classes d'une main sans « + » ni « - » (deux classes pour "AK"). */
function expandOne(h: HandToken): string[] {
  if (h.kind === "p") return [classOf(h.hi, h.hi, "")];
  if (h.kind === "") return [classOf(h.hi, h.lo, "s"), classOf(h.hi, h.lo, "o")];
  return [classOf(h.hi, h.lo, h.kind)];
}

/** Lit la partie « main » d'un élément (sans le poids) et renvoie ses classes. */
function expandHandPart(part: string, token: string): string[] {
  // « QQ+ », « ATs+ » : on monte jusqu'à AA (paires) ou jusqu'à la carte juste sous la plus haute.
  if (part.endsWith("+")) {
    const h = readHand(part.slice(0, -1), token);
    const out: string[] = [];
    if (h.kind === "p") {
      for (let r = h.hi; r <= 12; r++) out.push(...expandOne({ hi: r, lo: r, kind: "p" }));
    } else {
      for (let k = h.lo; k < h.hi; k++) out.push(...expandOne({ hi: h.hi, lo: k, kind: h.kind }));
    }
    return out;
  }
  // « 22-55 », « A5s-A2s », « T9s-54s » : de l'une à l'autre.
  const dash = part.split("-");
  if (dash.length === 2) {
    const a = readHand(dash[0]!, token);
    const b = readHand(dash[1]!, token);
    if (a.kind !== b.kind) throw rangeError(token, "les deux bouts doivent être du même type (deux paires, ou deux mains assorties…).");
    const out: string[] = [];
    if (a.kind === "p") {
      for (let r = Math.min(a.hi, b.hi); r <= Math.max(a.hi, b.hi); r++) out.push(...expandOne({ hi: r, lo: r, kind: "p" }));
    } else if (a.hi === b.hi) {
      for (let k = Math.min(a.lo, b.lo); k <= Math.max(a.lo, b.lo); k++) out.push(...expandOne({ hi: a.hi, lo: k, kind: a.kind }));
    } else if (a.hi - a.lo === b.hi - b.lo) {
      const gap = a.hi - a.lo;
      for (let r = Math.min(a.hi, b.hi); r <= Math.max(a.hi, b.hi); r++) out.push(...expandOne({ hi: r, lo: r - gap, kind: a.kind }));
    } else {
      throw rangeError(token, "les deux bouts doivent avoir la même carte haute (A5s-A2s) ou le même écart (T9s-54s).");
    }
    return out;
  }
  if (dash.length > 2) throw rangeError(token, "un seul tiret par élément.");
  return expandOne(readHand(part, token));
}

/** Lit un poids : "0.5", "0,5" ou "50%". */
function readWeight(text: string, token: string): number {
  const t = text.trim().replace(",", ".");
  const isPercent = t.endsWith("%");
  const n = Number(isPercent ? t.slice(0, -1) : t);
  const w = isPercent ? n / 100 : n;
  if (t === "" || t === "%" || !Number.isFinite(w) || w < 0 || w > 1) {
    throw rangeError(token, "le poids doit être un nombre entre 0 et 1 (ou un pourcentage, ex. 50%).");
  }
  return w;
}

/**
 * Lit une range écrite en notation standard et renvoie classe → poids (0..1).
 *
 * Formats acceptés (séparés par des virgules ou des espaces) :
 *   "AA", "AKs", "AKo", "AK" (assortie + dépareillée)
 *   "QQ+" (QQ, KK, AA), "ATs+" (ATs, AJs, AQs, AKs), "K9o+"
 *   "22-55", "A5s-A2s", "T9s-54s" (connecteurs de même écart)
 *   "76s:0.5" ou "76s:50%" → poids (fréquence) ; s'applique aussi à "QQ+:0.5".
 * Si une main apparaît deux fois, la dernière écriture gagne. Poids 0 = main retirée.
 * Lève une erreur en français si le texte est invalide.
 */
export function parseRange(text: string): Map<string, number> {
  const range = new Map<string, number>();
  const cleaned = text
    .replace(/\s*:\s*/g, ":")
    .replace(/\s*-\s*/g, "-")
    .replace(/\s*\+/g, "+")
    .replace(/:0,(\d)/g, ":0.$1"); // virgule décimale française : « 76s:0,5 »
  for (const token of cleaned.split(/[\s,;]+/)) {
    if (token === "") continue;
    const parts = token.split(":");
    if (parts.length > 2) throw rangeError(token, "un seul « : » par élément.");
    const weight = parts.length === 2 ? readWeight(parts[1]!, token) : 1;
    for (const label of expandHandPart(parts[0]!, token)) {
      range.delete(label); // la dernière écriture passe en fin de liste
      if (weight > 0) range.set(label, weight);
    }
  }
  return range;
}

/* ------------------------------------------------------------------ */
/* Écriture compacte d'une range                                       */
/* ------------------------------------------------------------------ */

function formatWeight(w: number): string {
  return String(Math.round(w * 1000) / 1000);
}

/** Regroupe des valeurs entières triées en suites consécutives (ordre décroissant). */
function runsDesc(values: number[]): number[][] {
  const sorted = [...values].sort((a, b) => b - a);
  const runs: number[][] = [];
  for (const v of sorted) {
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1]! - 1 === v) last.push(v);
    else runs.push([v]);
  }
  return runs;
}

/** Écrit un ensemble de classes (même poids) en notation compacte. */
function compactClasses(labels: Iterable<string>): string[] {
  const pairs: number[] = [];
  const kickers = new Map<string, number[]>(); // "12s" → rangs bas
  for (const label of labels) {
    const hi = RANKS.indexOf(label[0]!);
    const lo = RANKS.indexOf(label[1]!);
    if (label.length === 2) pairs.push(hi);
    else {
      const key = hi + label[2]!;
      const list = kickers.get(key) ?? [];
      list.push(lo);
      kickers.set(key, list);
    }
  }
  const out: string[] = [];
  for (const run of runsDesc(pairs)) {
    const top = classOf(run[0]!, run[0]!, "");
    const bottom = classOf(run[run.length - 1]!, run[run.length - 1]!, "");
    if (run.length === 1) out.push(top);
    else if (run[0] === 12) out.push(bottom + "+");
    else out.push(`${top}-${bottom}`);
  }
  for (const suffix of ["s", "o"] as const) {
    for (let hi = 12; hi >= 1; hi--) {
      const list = kickers.get(hi + suffix);
      if (!list) continue;
      for (const run of runsDesc(list)) {
        const top = classOf(hi, run[0]!, suffix);
        const bottom = classOf(hi, run[run.length - 1]!, suffix);
        if (run.length === 1) out.push(top);
        else if (run[0] === hi - 1) out.push(bottom + "+");
        else out.push(`${top}-${bottom}`);
      }
    }
  }
  return out;
}

/**
 * Écrit une range en notation compacte : "QQ+, 99-66, ATs+, A5s-A2s, KQo, 76s:0.5".
 * Ordre : mains toujours jouées d'abord (paires, assorties, dépareillées), puis les autres poids.
 * Les poids <= 0 sont ignorés, les poids > 1 comptent pour 1.
 */
export function rangeToString(range: Map<string, number>): string {
  const byWeight = new Map<number, string[]>();
  for (const [label, w] of range) {
    checkClass(label);
    if (!(w > 0)) continue;
    const key = Math.round(Math.min(w, 1) * 1000) / 1000;
    const list = byWeight.get(key) ?? [];
    list.push(label);
    byWeight.set(key, list);
  }
  const parts: string[] = [];
  for (const w of [...byWeight.keys()].sort((a, b) => b - a)) {
    const suffix = w === 1 ? "" : ":" + formatWeight(w);
    for (const item of compactClasses(byWeight.get(w)!)) parts.push(item + suffix);
  }
  return parts.join(", ");
}

/* ------------------------------------------------------------------ */
/* Combinaisons et pourcentage d'une range                             */
/* ------------------------------------------------------------------ */

/** Paires (classe, poids) d'une range, sans doublon ; poids ramenés à 0..1. */
function weightedClasses(range: Map<string, number> | Iterable<string>): [string, number][] {
  const out = new Map<string, number>();
  if (range instanceof Map) {
    for (const [label, w] of range) {
      checkClass(label);
      if (w > 0) out.set(label, Math.min(w, 1));
    }
  } else {
    for (const label of range) {
      checkClass(label);
      out.set(label, 1);
    }
  }
  return [...out];
}

/**
 * Toutes les combinaisons d'une range (sans les cartes mortes).
 * Une classe de poids > 0 donne toutes ses combinaisons (le poids est ignoré ici).
 */
export function rangeCombos(range: Map<string, number> | Iterable<string>, dead?: Iterable<Card>): Combo[] {
  const deadList = [...(dead ?? [])];
  const out: Combo[] = [];
  for (const [label] of weightedClasses(range)) out.push(...classCombos(label, deadList));
  return out;
}

/** Part des 1326 combinaisons couverte par la range (0..1), en tenant compte des poids. */
export function rangePercent(range: Map<string, number> | Iterable<string>): number {
  let total = 0;
  for (const [label, w] of weightedClasses(range)) total += comboCount(label) * w;
  return total / TOTAL_COMBOS;
}

/* ------------------------------------------------------------------ */
/* Classement des 169 mains                                            */
/* ------------------------------------------------------------------ */

/**
 * Les 169 classes, de la plus forte à la plus faible, selon leur équité préflop
 * contre UNE main au hasard (même principe que PokerStove / Equilab).
 * Calculé par simulation (6 millions de donnes par classe, précision ±0,04 %).
 * Attention : ce classement mesure la force brute à tapis. Pour ouvrir à 6 ou 9 joueurs,
 * les petites paires et les mains assorties connectées valent plus que leur rang ici.
 */
export const HAND_RANKING: readonly string[] = [
  "AA", "KK", "QQ", "JJ", "TT", "99", "88", "AKs", "77", "AQs", "AJs", "AKo", "ATs", "AQo", "AJo", "KQs",
  "66", "A9s", "ATo", "KJs", "A8s", "KTs", "KQo", "A7s", "A9o", "KJo", "55", "QJs", "K9s", "A5s", "A6s",
  "A8o", "KTo", "QTs", "A4s", "A7o", "K8s", "A3s", "QJo", "K9o", "A5o", "Q9s", "A6o", "K7s", "JTs", "A2s",
  "QTo", "44", "A4o", "K6s", "Q8s", "K8o", "A3o", "K5s", "J9s", "Q9o", "JTo", "K7o", "A2o", "K4s", "Q7s",
  "K6o", "K3s", "T9s", "J8s", "33", "Q6s", "Q8o", "K5o", "J9o", "K2s", "Q5s", "J7s", "T8s", "K4o", "Q4s",
  "Q7o", "J8o", "T9o", "K3o", "Q6o", "Q3s", "98s", "T7s", "J6s", "K2o", "22", "Q2s", "Q5o", "J5s", "T8o",
  "J7o", "97s", "Q4o", "J4s", "T6s", "Q3o", "J3s", "98o", "87s", "T7o", "J6o", "96s", "J2s", "Q2o", "T5s",
  "J5o", "T4s", "97o", "86s", "J4o", "T6o", "T3s", "95s", "76s", "J3o", "87o", "T2s", "85s", "96o", "J2o",
  "T5o", "94s", "75s", "T4o", "93s", "86o", "65s", "84s", "95o", "T3o", "92s", "76o", "74s", "T2o", "85o",
  "54s", "64s", "83s", "94o", "75o", "82s", "93o", "73s", "65o", "53s", "63s", "84o", "92o", "43s", "74o",
  "72s", "54o", "64o", "52s", "62s", "83o", "42s", "82o", "73o", "53o", "63o", "32s", "43o", "72o", "52o",
  "62o", "42o", "32o",
];

/**
 * Les meilleures mains (selon HAND_RANKING) couvrant environ `fraction` des 1326 combinaisons.
 * On s'arrête au total le plus proche de la cible. topRange(0.1) ≈ les 10 % meilleures mains.
 */
export function topRange(fraction: number): Map<string, number> {
  const target = Math.min(Math.max(fraction, 0), 1) * TOTAL_COMBOS;
  const out = new Map<string, number>();
  let total = 0;
  for (const label of HAND_RANKING) {
    const n = comboCount(label);
    // On ajoute la classe seulement si elle rapproche le total de la cible.
    if (total + n - target > target - total) break;
    out.set(label, 1);
    total += n;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Construction des tableaux préflop                                   */
/* ------------------------------------------------------------------ */

/**
 * Construit les cases d'un tableau à partir d'une range par action :
 *   chartHands({ raise: "22+, A2s+", call: "KQo:0.5" })
 * Une main dans une seule action à 100 % → "raise" ; sinon → { raise: 0.5, call: 0.5 }.
 * Lève une erreur si une main dépasse 100 % au total (oubli fréquent : la même main dans deux actions).
 */
export function chartHands(spec: Record<string, string>): Record<string, ChartCell> {
  const freqs = new Map<string, Record<string, number>>();
  for (const [action, text] of Object.entries(spec)) {
    for (const [label, w] of parseRange(text)) {
      const cell = freqs.get(label) ?? {};
      cell[action] = w;
      freqs.set(label, cell);
    }
  }
  const hands: Record<string, ChartCell> = {};
  for (const label of ALL_CLASSES) {
    const cell = freqs.get(label);
    if (!cell) continue;
    const entries = Object.entries(cell);
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    if (total > 1 + 1e-9) {
      const detail = entries.map(([k, w]) => `${k} ${formatWeight(w)}`).join(", ");
      throw new Error(`Tableau invalide : la main ${label} dépasse 100 % (${detail}).`);
    }
    const only = entries.length === 1 ? entries[0]! : undefined;
    hands[label] = only && only[1] === 1 ? only[0] : cell;
  }
  return hands;
}
