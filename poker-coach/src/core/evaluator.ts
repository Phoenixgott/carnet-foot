/**
 * Évaluateur de mains de poker (5 à 7 cartes) — propriétaire : agent A (moteur).
 *
 * Principe (rapide, sans allocation) :
 *   - la main est représentée par 4 masques de 13 bits, un par couleur (bit r = rang r présent) ;
 *   - des tables précalculées au chargement (8192 entrées chacune) donnent pour un masque de rangs :
 *     le nombre de bits, le rang le plus haut, la meilleure quinte, les 5 rangs les plus hauts ;
 *   - paires, brelans et carrés se déduisent par des opérations de bits entre les 4 couleurs.
 *
 * Score renvoyé : entier positif, plus grand = meilleure main, égalité = partage du pot.
 *   bits 20..23 : catégorie (0 = hauteur … 8 = quinte flush)
 *   bits 0..19  : 5 rangs de départage (4 bits chacun, le plus important en premier).
 *
 * Mesure (Node 22) : environ 9 millions d'évaluations de 7 cartes par seconde avec `evaluate(tableau)`,
 * environ 19 millions avec `evaluatePacked` (voir le test « vitesse » dans tests/evaluator.test.ts).
 */
import { type Card, RANK_NAMES_FR, cardLabel } from "./cards";

/** Noms des catégories, index = catégorie (0..8). */
export const HAND_CATEGORY_NAMES_FR: readonly string[] = Object.freeze([
  "Hauteur",
  "Paire",
  "Double paire",
  "Brelan",
  "Quinte",
  "Couleur",
  "Full",
  "Carré",
  "Quinte flush",
]);

/** Numéros des catégories, pour un code lisible : `categoryOf(s) === HAND_CATEGORY.FLUSH`. */
export const HAND_CATEGORY = Object.freeze({
  HIGH_CARD: 0,
  PAIR: 1,
  TWO_PAIR: 2,
  TRIPS: 3,
  STRAIGHT: 4,
  FLUSH: 5,
  FULL_HOUSE: 6,
  QUADS: 7,
  STRAIGHT_FLUSH: 8,
} as const);

/** Pluriel français de chaque rang (« paire de rois », « full aux dix par les six »). */
export const RANK_PLURALS_FR: readonly string[] = Object.freeze([
  "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
  "valets", "dames", "rois", "as",
]);

/* ------------------------------------------------------------------ */
/* Tables précalculées                                                 */
/* ------------------------------------------------------------------ */

const MASKS = 1 << 13;
/** Nombre de rangs présents dans le masque. */
const POPCOUNT = new Uint8Array(MASKS);
/** Rang le plus haut du masque (0 si masque vide). */
const HIGH_RANK = new Uint8Array(MASKS);
/** Rang haut de la meilleure quinte + 1 (0 = pas de quinte). La roue A-2-3-4-5 vaut « cinq ». */
const STRAIGHT_HIGH = new Uint8Array(MASKS);
/** Les 5 rangs les plus hauts, 4 bits chacun (le plus haut dans les bits 16..19), complétés par des 0. */
const TOP5 = new Int32Array(MASKS);

(function buildTables(): void {
  for (let m = 1; m < MASKS; m++) {
    POPCOUNT[m] = POPCOUNT[m >> 1]! + (m & 1);
    HIGH_RANK[m] = 31 - Math.clz32(m);
    let v = 0;
    let x = m;
    for (let k = 0; k < 5; k++) {
      if (x !== 0) {
        const h = 31 - Math.clz32(x);
        v = (v << 4) | h;
        x &= ~(1 << h);
      } else {
        v <<= 4;
      }
    }
    TOP5[m] = v;
    for (let h = 12; h >= 4; h--) {
      const run = 0x1f << (h - 4);
      if ((m & run) === run) {
        STRAIGHT_HIGH[m] = h + 1;
        break;
      }
    }
    // Roue : as, deux, trois, quatre, cinq (bits 12, 0, 1, 2, 3) → quinte hauteur cinq (rang 3).
    if (STRAIGHT_HIGH[m] === 0 && (m & 0x100f) === 0x100f) STRAIGHT_HIGH[m] = 4;
  }
})();

/**
 * Représentation « compacte » d'une carte en deux entiers 32 bits :
 *   lo = masque pique (bits 0..12) | masque cœur << 16
 *   hi = masque carreau (bits 0..12) | masque trèfle << 16
 * Une main = OU binaire des cartes. Utilisé par le calcul d'équité (aucune allocation).
 */
export const CARD_LO: Int32Array = new Int32Array(52);
export const CARD_HI: Int32Array = new Int32Array(52);
for (let c = 0; c < 52; c++) {
  const bit = 1 << (c >> 2);
  const s = c & 3;
  if (s === 0) CARD_LO[c] = bit;
  else if (s === 1) CARD_LO[c] = bit << 16;
  else if (s === 2) CARD_HI[c] = bit;
  else CARD_HI[c] = bit << 16;
}

/* ------------------------------------------------------------------ */
/* Cœur de l'évaluation                                                */
/* ------------------------------------------------------------------ */

const CAT_SHIFT = 20;

/**
 * Évalue une main donnée par ses 4 masques de couleur (pique, cœur, carreau, trèfle).
 * Exact pour 5 à 7 cartes ; pour moins de 5 cartes la catégorie reste juste (usage interne).
 */
export function evaluateMasks(s0: number, s1: number, s2: number, s3: number): number {
  // Couleur : au plus une couleur peut avoir 5 cartes ou plus avec 7 cartes.
  let fs = 0;
  if (POPCOUNT[s0]! >= 5) fs = s0;
  else if (POPCOUNT[s1]! >= 5) fs = s1;
  else if (POPCOUNT[s2]! >= 5) fs = s2;
  else if (POPCOUNT[s3]! >= 5) fs = s3;
  if (fs !== 0) {
    const sf = STRAIGHT_HIGH[fs]!;
    if (sf !== 0) return (8 << CAT_SHIFT) | ((sf - 1) << 16);
  }

  const m1 = s0 | s1 | s2 | s3; // rangs présents au moins une fois
  const m4 = s0 & s1 & s2 & s3; // carrés
  if (m4 !== 0) {
    const q = HIGH_RANK[m4]!;
    return (7 << CAT_SHIFT) | (q << 16) | (HIGH_RANK[m1 & ~(1 << q)]! << 12);
  }

  const a = s0 & s1;
  const b = s2 & s3;
  const c = s0 | s1;
  const d = s2 | s3;
  const m3 = (a & d) | (b & c); // rangs présents au moins 3 fois
  const m2 = a | b | (c & d); // rangs présents au moins 2 fois

  if (m3 !== 0) {
    const t = HIGH_RANK[m3]!;
    const rest = m2 & ~(1 << t);
    if (rest !== 0) return (6 << CAT_SHIFT) | (t << 16) | (HIGH_RANK[rest]! << 12);
  }
  if (fs !== 0) return (5 << CAT_SHIFT) | TOP5[fs]!;

  const st = STRAIGHT_HIGH[m1]!;
  if (st !== 0) return (4 << CAT_SHIFT) | ((st - 1) << 16);

  if (m3 !== 0) {
    const t = HIGH_RANK[m3]!;
    return (3 << CAT_SHIFT) | (t << 16) | ((TOP5[m1 & ~(1 << t)]! >> 4) & 0xff00);
  }
  if (m2 !== 0) {
    const p1 = HIGH_RANK[m2]!;
    const rest2 = m2 & ~(1 << p1);
    if (rest2 !== 0) {
      const p2 = HIGH_RANK[rest2]!;
      const kick = HIGH_RANK[m1 & ~(1 << p1) & ~(1 << p2)]!;
      return (2 << CAT_SHIFT) | (p1 << 16) | (p2 << 12) | (kick << 8);
    }
    return (1 << CAT_SHIFT) | (p1 << 16) | ((TOP5[m1 & ~(1 << p1)]! >> 4) & 0xfff0);
  }
  return TOP5[m1]!;
}

/** Évalue une main au format compact (voir CARD_LO / CARD_HI). */
export function evaluatePacked(lo: number, hi: number): number {
  return evaluateMasks(lo & 0x1fff, lo >>> 16, hi & 0x1fff, hi >>> 16);
}

function invalidCard(c: unknown): never {
  throw new Error(`Carte invalide : ${String(c)} (attendu un entier de 0 à 51).`);
}

function duplicateCard(c: Card): never {
  throw new Error(`La carte ${cardLabel(c)} apparaît deux fois dans la main.`);
}

/** Évalue de 1 à 7 cartes sans vérifier le nombre (usage interne : la catégorie reste juste). */
function evalCards(cards: readonly Card[]): number {
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  let s3 = 0;
  const n = cards.length;
  for (let i = 0; i < n; i++) {
    const c = cards[i]!;
    if (!(c >= 0 && c < 52) || (c | 0) !== c) invalidCard(c);
    const bit = 1 << (c >> 2);
    switch (c & 3) {
      case 0:
        if ((s0 & bit) !== 0) duplicateCard(c);
        s0 |= bit;
        break;
      case 1:
        if ((s1 & bit) !== 0) duplicateCard(c);
        s1 |= bit;
        break;
      case 2:
        if ((s2 & bit) !== 0) duplicateCard(c);
        s2 |= bit;
        break;
      default:
        if ((s3 & bit) !== 0) duplicateCard(c);
        s3 |= bit;
    }
  }
  return evaluateMasks(s0, s1, s2, s3);
}

function checkCount(n: number): void {
  if (n < 5 || n > 7) throw new Error(`Il faut entre 5 et 7 cartes pour évaluer une main (reçu ${n}).`);
}

/* ------------------------------------------------------------------ */
/* API publique                                                        */
/* ------------------------------------------------------------------ */

/** Score de la meilleure main de 5 cartes parmi 5 à 7 cartes. Plus grand = meilleur ; égal = partage. */
export function evaluate(cards: readonly Card[]): number {
  checkCount(cards.length);
  return evalCards(cards);
}

/**
 * Comme `evaluate` mais accepte aussi 1 à 4 cartes (ex. un tableau au flop + une carte).
 * La catégorie est juste ; les départages ne sont comparables qu'à nombre de cartes égal.
 */
export function evaluatePartial(cards: readonly Card[]): number {
  if (cards.length < 1 || cards.length > 7) throw new Error(`Il faut entre 1 et 7 cartes (reçu ${cards.length}).`);
  return evalCards(cards);
}

/** Catégorie d'un score : 0..8, index dans HAND_CATEGORY_NAMES_FR. */
export function categoryOf(score: number): number {
  return score >>> CAT_SHIFT;
}

/** > 0 si la main a gagne, < 0 si b gagne, 0 en cas d'égalité (partage). Mains de 5 à 7 cartes. */
export function compareHands(a: readonly Card[], b: readonly Card[]): number {
  return Math.sign(evaluate(a) - evaluate(b));
}

/**
 * Les 5 cartes de la meilleure main, rangées pour l'affichage : groupes d'abord (le brelan d'un full,
 * puis la paire…), puis rangs décroissants ; pour la roue, l'as est placé en dernier (5-4-3-2-A).
 * En cas de choix équivalents, les cartes placées en premier dans l'entrée sont préférées
 * (passer [...main, ...tableau] pour favoriser les cartes privatives).
 */
export function bestFive(cards: readonly Card[]): Card[] {
  const n = cards.length;
  checkCount(n);
  const target = evalCards(cards);
  if (n === 5) return orderFive([...cards], target);
  const pick: Card[] = [0, 0, 0, 0, 0];
  for (let i = 0; i < n - 4; i++) {
    for (let j = i + 1; j < n - 3; j++) {
      for (let k = j + 1; k < n - 2; k++) {
        for (let l = k + 1; l < n - 1; l++) {
          for (let m = l + 1; m < n; m++) {
            pick[0] = cards[i]!;
            pick[1] = cards[j]!;
            pick[2] = cards[k]!;
            pick[3] = cards[l]!;
            pick[4] = cards[m]!;
            if (evalCards(pick) === target) return orderFive(pick.slice(), target);
          }
        }
      }
    }
  }
  // Impossible : une des combinaisons atteint toujours le score de la main complète.
  throw new Error("Erreur interne : meilleure main introuvable.");
}

function orderFive(five: Card[], score: number): Card[] {
  const count = new Array<number>(13).fill(0);
  for (const c of five) count[c >> 2]!++;
  five.sort((x, y) => count[y >> 2]! - count[x >> 2]! || (y >> 2) - (x >> 2) || (x & 3) - (y & 3));
  const cat = categoryOf(score);
  if ((cat === 4 || cat === 8) && ((score >> 16) & 15) === 3) {
    // Roue : l'as compte comme un 1.
    const ace = five.shift()!;
    five.push(ace);
  }
  return five;
}

/** « d'as », « de rois », « de dix »… */
function dePlural(rank: number): string {
  return rank === 12 ? "d'as" : `de ${RANK_PLURALS_FR[rank]}`;
}

/**
 * Description française d'un score (voir `describeHand`).
 * Avec `withKicker`, ajoute la carte de départage quand elle compte : « Paire d'as, kicker roi ».
 */
export function describeScore(score: number, withKicker = false): string {
  const cat = categoryOf(score);
  const r1 = (score >> 16) & 15;
  const r2 = (score >> 12) & 15;
  const r3 = (score >> 8) & 15;
  const name = (r: number) => RANK_NAMES_FR[r]!;
  const kicker = (r: number) => (withKicker ? `, kicker ${name(r)}` : "");
  switch (cat) {
    case 0:
      return `Hauteur ${name(r1)}${kicker(r2)}`;
    case 1:
      return `Paire ${dePlural(r1)}${kicker(r2)}`;
    case 2:
      return `Double paire, ${RANK_PLURALS_FR[r1]} et ${RANK_PLURALS_FR[r2]}${kicker(r3)}`;
    case 3:
      return `Brelan ${dePlural(r1)}${kicker(r2)}`;
    case 4:
      return `Quinte hauteur ${name(r1)}`;
    case 5:
      return `Couleur hauteur ${name(r1)}`;
    case 6:
      return `Full aux ${RANK_PLURALS_FR[r1]} par les ${RANK_PLURALS_FR[r2]}`;
    case 7:
      return `Carré ${dePlural(r1)}${kicker(r2)}`;
    case 8:
      return r1 === 12 ? "Quinte flush royale" : `Quinte flush hauteur ${name(r1)}`;
    default:
      throw new Error(`Score de main invalide : ${score}.`);
  }
}

/**
 * Description française de la meilleure main (5 à 7 cartes) :
 * « Hauteur roi », « Paire d'as », « Double paire, rois et sept », « Brelan de huit »,
 * « Quinte hauteur cinq », « Couleur hauteur as », « Full aux valets par les trois »,
 * « Carré de dames », « Quinte flush hauteur neuf », « Quinte flush royale ».
 */
export function describeHand(cards: readonly Card[]): string {
  return describeScore(evaluate(cards));
}
