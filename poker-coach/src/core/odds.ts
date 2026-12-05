/**
 * Cotes, probabilités et outs — propriétaire : agent A (moteur).
 *
 * Conventions :
 *   - `pot` = taille du pot AVANT notre décision, mise adverse comprise ;
 *   - `toCall` = montant que l'on doit payer pour suivre ; `bet` = taille de la mise (la nôtre ou l'adverse) ;
 *   - équités et probabilités entre 0 et 1.
 * Les montants négatifs ou non numériques lèvent une erreur en français.
 */
import { type Card, type Combo, cardLabel } from "./cards";
import { HAND_CATEGORY_NAMES_FR, categoryOf, describeScore, evaluate, evaluatePartial } from "./evaluator";

function checkAmount(v: number, name: string): void {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
    throw new Error(`${name} doit être un nombre positif ou nul (reçu ${String(v)}).`);
  }
}

function checkEquity(e: number): void {
  if (typeof e !== "number" || !Number.isFinite(e) || e < 0 || e > 1) {
    throw new Error(`L'équité doit être comprise entre 0 et 1 (reçu ${String(e)}).`);
  }
}

/** Nombre au format français : 2.5 → « 2,5 », 3 → « 3 ». */
function frNumber(v: number, decimals = 1): string {
  const f = 10 ** decimals;
  const r = Math.round(v * f) / f;
  return String(r).replace(".", ",");
}

/**
 * Équité minimale pour suivre sans perdre d'argent à long terme = toCall / (pot + toCall).
 * Ex. pot de 100 (mise adverse comprise), 50 à payer → 50 / 150 = 33 %.
 */
export function potOddsEquity(pot: number, toCall: number): number {
  checkAmount(pot, "Le pot");
  checkAmount(toCall, "Le montant à payer");
  if (toCall === 0) return 0;
  return toCall / (pot + toCall);
}

/** Cote du pot en texte : pot 150, 50 à payer → « 3 contre 1 » ; 100 pour 40 → « 2,5 contre 1 ». */
export function potOddsRatio(pot: number, toCall: number): string {
  checkAmount(pot, "Le pot");
  checkAmount(toCall, "Le montant à payer");
  if (toCall === 0) return "rien à payer";
  return `${frNumber(pot / toCall)} contre 1`;
}

/**
 * Bluff : part de couchers nécessaire pour qu'un bluff soit rentable = bet / (pot + bet).
 * Ex. miser 50 dans 100 → l'adversaire doit se coucher plus de 33 % du temps.
 */
export function bluffBreakEven(pot: number, bet: number): number {
  checkAmount(pot, "Le pot");
  checkAmount(bet, "La mise");
  if (bet === 0) return 0;
  return bet / (pot + bet);
}

/**
 * Fréquence minimale de défense (MDF) face à une mise = pot / (pot + bet).
 * Ex. mise de 50 dans 100 → il faut continuer (suivre ou relancer) avec au moins 67 % de sa range.
 */
export function mdf(pot: number, bet: number): number {
  checkAmount(pot, "Le pot");
  checkAmount(bet, "La mise");
  if (bet === 0) return 1;
  return pot / (pot + bet);
}

/**
 * Espérance (EV) de suivre, par rapport à se coucher, sans compter les mises futures ni la commission :
 * EV = équité × (pot + toCall) − toCall. Ex. pot 100, 50 à payer, 40 % d'équité → +10.
 */
export function callEV(pot: number, toCall: number, equity: number): number {
  checkAmount(pot, "Le pot");
  checkAmount(toCall, "Le montant à payer");
  checkEquity(equity);
  return equity * (pot + toCall) - toCall;
}

/**
 * Cotes implicites : montant supplémentaire qu'il faut gagner plus tard (quand on touche) pour que
 * suivre soit rentable = toCall / équité − toCall − pot ; 0 si suivre est déjà rentable,
 * Infinity si l'équité est nulle.
 */
export function impliedOddsNeeded(pot: number, toCall: number, equity: number): number {
  checkAmount(pot, "Le pot");
  checkAmount(toCall, "Le montant à payer");
  checkEquity(equity);
  if (toCall === 0) return 0;
  if (equity === 0) return Infinity;
  return Math.max(0, toCall / equity - toCall - pot);
}

/**
 * Règle des 2 et 4 (approximation de tête) : outs × 2 % avec une carte à venir,
 * outs × 4 % avec deux cartes à venir (du flop à la river). Plafonné à 100 %.
 */
export function ruleOf2And4(outs: number, cardsToCome: 1 | 2): number {
  checkAmount(outs, "Le nombre d'outs");
  if (cardsToCome !== 1 && cardsToCome !== 2) throw new Error("Il reste 1 ou 2 cartes à venir.");
  return Math.min(1, outs * (cardsToCome === 1 ? 0.02 : 0.04));
}

/**
 * Probabilité exacte de toucher au moins un out.
 * Une carte : outs / unseen. Deux cartes : 1 − (non-outs / unseen) × ((non-outs − 1) / (unseen − 1)).
 * Ex. tirage couleur au flop : 9 outs, 47 cartes inconnues, 2 cartes → 35,0 %.
 */
export function hitProbability(outs: number, unseen: number, cardsToCome: 1 | 2): number {
  if (!Number.isInteger(outs) || !Number.isInteger(unseen) || outs < 0 || unseen < 1 || outs > unseen) {
    throw new Error("Nombre d'outs ou de cartes inconnues invalide (entiers, outs ≤ cartes inconnues).");
  }
  if (cardsToCome !== 1 && cardsToCome !== 2) throw new Error("Il reste 1 ou 2 cartes à venir.");
  if (cardsToCome === 1) return outs / unseen;
  if (unseen < 2) throw new Error("Il faut au moins 2 cartes inconnues pour 2 cartes à venir.");
  const miss = unseen - outs;
  return 1 - (miss * (miss - 1)) / (unseen * (unseen - 1));
}

export interface OutsGroup {
  category: number;
  label: string;
  cards: Card[];
}

export interface OutsResult {
  currentCategory: number;
  currentLabel: string;
  outs: Card[];
  groups: OutsGroup[];
}

/** Rangs décroissants puis couleurs (pique, cœur, carreau, trèfle). */
const byRankDesc = (a: Card, b: Card) => (b >> 2) - (a >> 2) || (a & 3) - (b & 3);

/**
 * Outs du héros avec un tableau de 3 cartes (flop) ou 4 cartes (turn).
 *
 * Un out est une carte non vue qui fait passer la main du héros dans une CATÉGORIE supérieure,
 * à condition que l'amélioration vienne d'au moins une de ses cartes privatives :
 *   - l'écart de catégorie entre la main du héros et le tableau seul doit augmenter
 *     (une carte qui forme une paire sur le tableau ne compte pas pour une « double paire » :
 *     tout le monde en profite) ;
 *   - si le tableau seul atteint la même quinte, couleur ou quinte flush, la carte ne compte
 *     que si la main du héros est meilleure grâce à ses cartes privatives.
 * Exemples : tirage couleur = 9 outs « Couleur », tirage quinte par les deux bouts = 8 outs « Quinte »,
 * les deux à la fois = 15 outs de quinte ou mieux. Les cartes qui font une paire avec une carte
 * privative (overcards) apparaissent dans le groupe « Paire ».
 *
 * `currentLabel` décrit la main actuelle (« Paire de dames »). Les groupes sont triés de la meilleure
 * catégorie à la moins bonne ; `outs` contient toutes les cartes, rangs décroissants.
 */
export function findOuts(hole: Combo, board: Card[]): OutsResult {
  if (!hole || hole.length !== 2) throw new Error("La main du héros doit avoir exactement deux cartes.");
  if (!board || (board.length !== 3 && board.length !== 4)) {
    throw new Error(`Le tableau doit avoir 3 cartes (flop) ou 4 cartes (turn) pour compter les outs (reçu ${board?.length ?? 0}).`);
  }
  const known = [hole[0], hole[1], ...board];
  const current = evaluate(known); // vérifie aussi les cartes (valides, sans doublon)
  const currentCategory = categoryOf(current);
  const boardCategory = categoryOf(evaluatePartial(board));
  const currentGap = currentCategory - boardCategory;

  const seen = new Set<number>(known);
  const byCategory = new Map<number, Card[]>();
  const outs: Card[] = [];
  const withCard = [...known, 0];
  const boardWithCard = [...board, 0];
  for (let c = 0; c < 52; c++) {
    if (seen.has(c)) continue;
    withCard[withCard.length - 1] = c;
    const score = evaluate(withCard);
    const cat = categoryOf(score);
    if (cat <= currentCategory) continue;
    boardWithCard[boardWithCard.length - 1] = c;
    const boardScore = evaluatePartial(boardWithCard);
    const boardCat = categoryOf(boardScore);
    let isOut = cat - boardCat > currentGap;
    if (!isOut && cat === boardCat && (cat === 4 || cat === 5 || cat === 8) && boardWithCard.length === 5) {
      // Même quinte / couleur que le tableau : compte seulement si nos cartes la rendent meilleure.
      isOut = score > boardScore;
    }
    if (!isOut) continue;
    outs.push(c);
    const list = byCategory.get(cat);
    if (list) list.push(c);
    else byCategory.set(cat, [c]);
  }

  outs.sort(byRankDesc);
  const groups: OutsGroup[] = [...byCategory.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([category, cards]) => ({ category, label: HAND_CATEGORY_NAMES_FR[category]!, cards: cards.sort(byRankDesc) }));
  return { currentCategory, currentLabel: describeScore(current), outs, groups };
}

/** Texte court pour l'affichage : « 9 outs (Couleur : 9) ». Pratique pour les écrans d'entraînement. */
export function outsSummary(r: OutsResult): string {
  const n = r.outs.length;
  if (n === 0) return "Aucun out : aucune carte n'améliore la catégorie de ta main.";
  const parts = r.groups.map((g) => `${g.label} : ${g.cards.length}`).join(", ");
  return `${n} out${n > 1 ? "s" : ""} (${parts})`;
}

/** Liste lisible des cartes d'un groupe d'outs : « A♥ K♥ 7♥ ». */
export function outsCardsLabel(cards: readonly Card[]): string {
  return cards.map(cardLabel).join(" ");
}
