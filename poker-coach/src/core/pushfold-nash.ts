/**
 * Tapis ou passe (push/fold) : équilibres de Nash en EV de jetons — propriétaire : agent I.
 *
 * Fonctions pures, sans DOM, utilisées par scripts/compute-pushfold.ts (calcul hors ligne des tableaux)
 * et par les tests. L'application n'exécute pas le calcul : elle lit les seuils déjà calculés.
 *
 * Modèle (tout est compté en grosses blindes, BB) :
 *   - « tapis effectif » S = jetons que chaque joueur peut miser dans le coup, blinde comprise,
 *     une fois l'ante payée (l'ante de grosse blinde est de l'argent mort : elle va au gagnant) ;
 *   - petite blinde 0,5 ; grosse blinde 1 ; ante A (0 sans ante, 1 avec l'ante de grosse blinde) ;
 *   - le joueur qui ouvre ne peut que faire tapis ou passer ; les autres ne peuvent que suivre ou passer ;
 *   - pas de rake, pas d'ICM : on maximise l'espérance en jetons (« chip EV »).
 *
 * Classes de mains : index 0..168 dans l'ordre ALL_CLASSES (grille 13×13).
 * Matrice d'équité : eq[a*169+b] = part du pot gagnée par la classe a contre la classe b,
 * moyenne sur toutes les paires de combos compatibles (sans carte commune) et tous les tableaux.
 */
import { ALL_CLASSES, classCombos } from "./ranges";

export const NUM_CLASSES = 169;
const N = NUM_CLASSES;

/* ------------------------------------------------------------------ */
/* Poids des paires de combos (effet de blocage des cartes)            */
/* ------------------------------------------------------------------ */

let countsCache: Float64Array | null = null;

/**
 * counts[a*169+b] = nombre de paires (combo de a, combo de b) sans carte commune.
 * Ex. AA contre AKs : 6 × 4 = 24 paires possibles, mais seulement 6 sans as en double… → 6.
 * La somme d'une ligne vaut toujours 1 225 × nombre de combos de a (C(50,2) mains adverses par combo).
 */
export function comboPairCounts(): Float64Array {
  if (countsCache) return countsCache;
  const combos = ALL_CLASSES.map((label) => classCombos(label).map(([x, y]) => [x, y] as const));
  const out = new Float64Array(N * N);
  for (let a = 0; a < N; a++) {
    for (let b = a; b < N; b++) {
      let n = 0;
      for (const [a1, a2] of combos[a]!) {
        for (const [b1, b2] of combos[b]!) {
          if (a1 !== b1 && a1 !== b2 && a2 !== b1 && a2 !== b2) n++;
        }
      }
      out[a * N + b] = n;
      out[b * N + a] = n;
    }
  }
  countsCache = out;
  return out;
}

/* ------------------------------------------------------------------ */
/* Encodage compact de la matrice d'équité                             */
/* ------------------------------------------------------------------ */

/** Alphabet de 64 symboles sûrs dans une chaîne JS (pas de guillemet ni d'antislash). */
const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
/** Précision stockée : 1/10 000 (0,01 point d'équité). */
export const EQUITY_SCALE = 10_000;

/**
 * Triangle supérieur (diagonale comprise) en 3 symboles par valeur : 14 365 valeurs → 43 Ko.
 * La moitié basse se déduit : eq[b][a] = 1 − eq[a][b] (les partages comptent pour moitié chacun).
 */
export function encodeEquity(eq: Float64Array): string {
  let s = "";
  for (let a = 0; a < N; a++) {
    for (let b = a; b < N; b++) {
      const v = Math.max(0, Math.min(EQUITY_SCALE, Math.round(eq[a * N + b]! * EQUITY_SCALE)));
      s += ALPHABET[v >> 12]! + ALPHABET[(v >> 6) & 63]! + ALPHABET[v & 63]!;
    }
  }
  return s;
}

export function decodeEquity(text: string): Float64Array {
  const expected = (N * (N + 1)) / 2;
  if (text.length !== expected * 3) throw new Error(`Matrice d'équité invalide (${text.length} symboles au lieu de ${expected * 3}).`);
  const val = (ch: string): number => {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) throw new Error(`Matrice d'équité invalide (symbole « ${ch} »).`);
    return v;
  };
  const eq = new Float64Array(N * N);
  let i = 0;
  for (let a = 0; a < N; a++) {
    for (let b = a; b < N; b++) {
      const v = (val(text[i]!) << 12) | (val(text[i + 1]!) << 6) | val(text[i + 2]!);
      i += 3;
      const e = v / EQUITY_SCALE;
      eq[a * N + b] = e;
      eq[b * N + a] = a === b ? e : 1 - e;
    }
  }
  return eq;
}

/* ------------------------------------------------------------------ */
/* Outils : range contre range                                         */
/* ------------------------------------------------------------------ */

/** Une stratégie = fréquence (0..1) de l'action « active » (tapis ou suivre) pour chaque classe. */
export type Strategy = Float64Array;

/**
 * Pour la main h et une range adverse r : probabilité que l'adversaire ait une main de r
 * (blocage des cartes compris) et équité moyenne de h contre ces mains.
 */
export function vsRange(eq: Float64Array, counts: Float64Array, h: number, range: Strategy): { prob: number; equity: number } {
  let tot = 0;
  let w = 0;
  let we = 0;
  const row = h * N;
  for (let c = 0; c < N; c++) {
    const n = counts[row + c]!;
    tot += n;
    const f = range[c]!;
    if (f > 0) {
      w += n * f;
      we += n * f * eq[row + c]!;
    }
  }
  return { prob: tot > 0 ? w / tot : 0, equity: w > 0 ? we / w : 0.5 };
}

/** Part des 1 326 combos couverte par une stratégie. */
export function strategyPercent(s: Strategy): number {
  let t = 0;
  for (let a = 0; a < N; a++) t += comboSize(a) * s[a]!;
  return t / 1326;
}

function comboSize(a: number): number {
  const label = ALL_CLASSES[a]!;
  return label.length === 2 ? 6 : label.endsWith("s") ? 4 : 12;
}

/* ------------------------------------------------------------------ */
/* Tête-à-tête : petite blinde (tapis ou passe) contre grosse blinde   */
/* ------------------------------------------------------------------ */

export interface SolveOptions {
  /** Nombre maximal d'itérations du jeu fictif. */
  maxIterations?: number;
  /** Arrêt quand l'exploitabilité (gain max d'un écart unilatéral, en BB) passe sous ce seuil. */
  tolerance?: number;
  /** Stratégies de départ (accélère le calcul d'une suite de tapis proches). */
  warmStart?: { push: Strategy; calls: Strategy[] };
}

export interface HeadsUpSolution {
  stack: number;
  ante: number;
  push: Strategy;
  call: Strategy;
  /** EV (en BB, par rapport au tapis avant les blindes) de chaque main de la SB si elle fait tapis. */
  pushEV: Float64Array;
  /** EV de chaque main de la BB si elle suit (la passe vaut −1). */
  callEV: Float64Array;
  iterations: number;
  /** Gain maximal (BB par main, moyenné sur les mains reçues) qu'un joueur obtiendrait en dévient seul. */
  exploitability: number;
}

/**
 * Équilibre de Nash « SB : tapis ou passe / BB : suivre ou passer » par jeu fictif
 * (chaque joueur répond au mieux à la stratégie moyenne de l'autre, les moyennes convergent vers Nash).
 */
export function solveHeadsUp(eq: Float64Array, stack: number, ante: number, opts: SolveOptions = {}): HeadsUpSolution {
  const sol = solvePushVsCallers(eq, stack, ante, [{ blind: 1 }], 0.5, opts);
  return {
    stack,
    ante,
    push: sol.push,
    call: sol.calls[0]!,
    pushEV: sol.pushEV,
    callEV: sol.callEVs[0]!,
    iterations: sol.iterations,
    exploitability: sol.exploitability,
  };
}

/* ------------------------------------------------------------------ */
/* Modèle général : un joueur fait tapis, les suivants suivent ou passent */
/* ------------------------------------------------------------------ */

export interface CallerSpec {
  /** Blinde déjà posée par ce joueur (0, 0,5 ou 1) : il la perd s'il passe. */
  blind: number;
}

export interface MultiSolution {
  stack: number;
  ante: number;
  push: Strategy;
  /** Range d'appel de chaque joueur restant, dans l'ordre de parole. */
  calls: Strategy[];
  pushEV: Float64Array;
  callEVs: Float64Array[];
  iterations: number;
  exploitability: number;
}

/**
 * Joueur qui ouvre (blinde `heroBlind` déjà posée, 0 hors des blindes) face à `callers`, dans l'ordre de parole.
 *
 * Modèle approché pour plus de deux joueurs (exact en tête-à-tête) : le premier joueur qui suit
 * ferme l'action — les autres passent. On ignore donc les pots à trois joueurs ou plus (rares avec
 * des ranges d'appel serrées) et l'effet de blocage des cartes des joueurs qui ont passé.
 * Chaque suiveur décide en tête-à-tête contre la range de tapis, avec l'argent mort du pot.
 */
export function solvePushVsCallers(
  eq: Float64Array,
  stack: number,
  ante: number,
  callers: CallerSpec[],
  heroBlind = 0,
  opts: SolveOptions = {},
): MultiSolution {
  const counts = comboPairCounts();
  const S = stack;
  const k = callers.length;
  const blindsTotal = 1.5;
  /** Argent mort quand le suiveur j paie : blindes des autres + ante. */
  const deadIfCall = callers.map((c) => blindsTotal - heroBlind - c.blind + ante);
  const potIfCall = deadIfCall.map((d) => 2 * S + d);
  const stealGain = blindsTotal - heroBlind + ante; // gain si tout le monde passe
  const foldEV = -heroBlind;

  const maxIt = opts.maxIterations ?? 4000;
  const tol = opts.tolerance ?? 1e-5;

  // Les suiveurs qui ont posé la même blinde (0 hors des blindes) jouent exactement le même jeu :
  // ils partagent la même stratégie (même tableau en mémoire), calculée une seule fois.
  const groupOf = callers.map((c) => callers.findIndex((d) => d.blind === c.blind));
  const avgPush = new Float64Array(N);
  const avgCalls: Strategy[] = [];
  for (let j = 0; j < k; j++) {
    avgCalls.push(groupOf[j] === j ? new Float64Array(N) : avgCalls[groupOf[j]!]!);
  }
  const leaders = groupOf.filter((g, j) => g === j);
  if (opts.warmStart) {
    avgPush.set(opts.warmStart.push);
    for (const j of leaders) avgCalls[j]!.set(opts.warmStart.calls[j]!);
  } else {
    avgPush.fill(1);
    for (const j of leaders) avgCalls[j]!.fill(0.5);
  }

  const pushEV = new Float64Array(N);
  const callEVs: Float64Array[] = [];
  const brCalls: Strategy[] = [];
  for (let j = 0; j < k; j++) {
    callEVs.push(groupOf[j] === j ? new Float64Array(N) : callEVs[groupOf[j]!]!);
    brCalls.push(groupOf[j] === j ? new Float64Array(N) : brCalls[groupOf[j]!]!);
  }
  const brPush = new Float64Array(N);
  const probG = new Float64Array(k);
  const eqG = new Float64Array(k);

  /** EV du tapis pour chaque main, contre les ranges d'appel données. */
  const computePushEV = (calls: Strategy[], out: Float64Array): void => {
    for (let h = 0; h < N; h++) {
      for (const j of leaders) {
        const r = vsRange(eq, counts, h, calls[j]!);
        probG[j] = r.prob;
        eqG[j] = r.equity;
      }
      let pAllFold = 1;
      let ev = 0;
      for (let j = 0; j < k; j++) {
        const g = groupOf[j]!;
        const p = probG[g]!;
        if (p > 0) ev += pAllFold * p * (eqG[g]! * potIfCall[j]! - S);
        pAllFold *= 1 - p;
      }
      out[h] = ev + pAllFold * stealGain;
    }
  };
  /** EV de « suivre » pour chaque suiveur, contre la range de tapis. */
  const computeCallEVs = (push: Strategy): void => {
    for (let h = 0; h < N; h++) {
      const r = vsRange(eq, counts, h, push);
      for (const j of leaders) callEVs[j]![h] = r.prob > 0 ? r.equity * potIfCall[j]! - S : -callers[j]!.blind;
    }
  };
  /** Moyenne (pondérée par les combos) d'une EV sous une stratégie. */
  const value = (s: Strategy, evAct: Float64Array, evFold: number): number => {
    let t = 0;
    for (let h = 0; h < N; h++) t += comboSize(h) * (s[h]! * evAct[h]! + (1 - s[h]!) * evFold);
    return t / 1326;
  };

  // Départ à chaud : la stratégie initiale compte comme plusieurs itérations déjà faites.
  const offset = opts.warmStart ? 10 : 1;
  let it = 0;
  let exploit = Infinity;
  for (it = 1; it <= maxIt; it++) {
    // Meilleures réponses à la stratégie moyenne de l'autre camp.
    computePushEV(avgCalls, pushEV);
    for (let h = 0; h < N; h++) brPush[h] = pushEV[h]! > foldEV ? 1 : 0;
    computeCallEVs(avgPush);
    for (const j of leaders) {
      const b = -callers[j]!.blind;
      for (let h = 0; h < N; h++) brCalls[j]![h] = callEVs[j]![h]! > b ? 1 : 0;
    }
    // Exploitabilité : gain d'un écart unilatéral vers la meilleure réponse.
    let gain = value(brPush, pushEV, foldEV) - value(avgPush, pushEV, foldEV);
    for (const j of leaders) {
      const b = -callers[j]!.blind;
      gain = Math.max(gain, value(brCalls[j]!, callEVs[j]!, b) - value(avgCalls[j]!, callEVs[j]!, b));
    }
    exploit = gain;
    if (gain < tol) break;
    // Mise à jour des moyennes (jeu fictif : moyenne de toutes les meilleures réponses).
    const step = 1 / (it + offset);
    for (let h = 0; h < N; h++) avgPush[h]! += step * (brPush[h]! - avgPush[h]!);
    for (const j of leaders) {
      const a = avgCalls[j]!;
      const br = brCalls[j]!;
      for (let h = 0; h < N; h++) a[h]! += step * (br[h]! - a[h]!);
    }
  }
  // EV finales contre les stratégies moyennes.
  computePushEV(avgCalls, pushEV);
  computeCallEVs(avgPush);
  return {
    stack,
    ante,
    push: avgPush,
    calls: avgCalls,
    pushEV,
    callEVs,
    iterations: Math.min(it, maxIt),
    exploitability: exploit,
  };
}

/* ------------------------------------------------------------------ */
/* Seuils : jusqu'à quel tapis une main est jouée                     */
/* ------------------------------------------------------------------ */

/**
 * À partir des stratégies calculées sur une suite croissante de tapis, seuil de chaque classe :
 * « joue la main à tous les tapis ≤ seuil, passe au-delà ».
 *
 * À l'équilibre, la plupart des mains suivent déjà cette règle. Quelques-unes ont des « trous »
 * (ex. 65s au bouton : tapis à 2 BB, passe de justesse vers 3-5 BB car les blindes paient presque tout,
 * puis de nouveau tapis jusqu'à 8 BB). Avec `margins`, on choisit pour chaque main le seuil qui perd
 * le moins d'EV au total par rapport à la stratégie exacte, sur tous les tapis calculés :
 *   perte(seuil) = Σ_{tapis ≤ seuil} max(0, −marge) + Σ_{tapis > seuil} max(0, marge).
 * Sans `margins`, seuil = dernier tapis d'une suite ininterrompue de tapis où la main est jouée.
 * 0 = jamais (même au plus petit tapis).
 *
 * margins[i][h] = EV(jouer) − EV(passer), en BB, au tapis stacks[i].
 */
export function thresholdsFrom(stacks: number[], strategies: Strategy[], margins?: Float64Array[]): Float64Array {
  const out = new Float64Array(N);
  const m = stacks.length;
  for (let h = 0; h < N; h++) {
    if (!margins) {
      let t = 0;
      for (let i = 0; i < m; i++) {
        if (strategies[i]![h]! >= 0.5) t = stacks[i]!;
        else break;
      }
      out[h] = t;
      continue;
    }
    // Seuil = 0 : on passe partout → perte = somme des marges positives.
    let loss = 0;
    for (let i = 0; i < m; i++) loss += Math.max(0, margins[i]![h]!);
    let best = loss;
    let bestT = 0;
    for (let i = 0; i < m; i++) {
      const g = margins[i]![h]!;
      loss += Math.max(0, -g) - Math.max(0, g); // le tapis i passe de « passer » à « jouer »
      if (loss < best - 1e-12) {
        best = loss;
        bestT = stacks[i]!;
      }
    }
    out[h] = bestT;
  }
  return out;
}

/** Part des combos jouée à un tapis donné d'après des seuils (seuil ≥ tapis). */
export function percentAtStack(threshold: ArrayLike<number>, stack: number): number {
  let t = 0;
  for (let h = 0; h < N; h++) if (threshold[h]! >= stack - 1e-9) t += comboSize(h);
  return t / 1326;
}
