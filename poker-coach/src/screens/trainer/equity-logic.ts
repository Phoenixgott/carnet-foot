/**
 * Exercice « Estimer l'équité » — logique PURE : duel main contre main, préflop ou au flop.
 */
import { type Card, type Combo, rankOf, suitOf } from "../../core/cards";
import { type EquityResult, calcEquity } from "../../core/equity";
import { describeHand } from "../../core/evaluator";
import { type BaseQuestion, type Choice, type Rng, drawCards, frPct, pick, sortCombo } from "./logic-common";

export interface EquityBand {
  id: string;
  min: number;
  max: number;
  label: string;
}

export const EQUITY_BANDS: readonly EquityBand[] = [
  { id: "b0", min: 0, max: 0.35, label: "Moins de 35 %" },
  { id: "b1", min: 0.35, max: 0.5, label: "35 à 50 %" },
  { id: "b2", min: 0.5, max: 0.65, label: "50 à 65 %" },
  { id: "b3", min: 0.65, max: 1, label: "Plus de 65 %" },
];
/** Tolérance près d'une limite (le Monte-Carlo n'est pas exact, et 49,8 % ≈ 50 %). */
export const BAND_TOLERANCE = 0.015;

/** Tranches acceptées pour une équité (deux tranches si on est tout près d'une limite). */
export function bandsFor(equity: number, tol = BAND_TOLERANCE): string[] {
  return EQUITY_BANDS.filter((b) => equity >= b.min - tol && equity <= b.max + tol).map((b) => b.id);
}

export type DuelKind =
  | "pair-vs-pair"
  | "pair-vs-overs"
  | "pair-vs-one-over"
  | "pair-vs-unders"
  | "domination"
  | "overs-vs-unders"
  | "interleaved"
  | "same";

/** Repère pour chaque type de duel préflop, du point de vue de la main « favorite ». */
export const DUEL_HINTS: Record<DuelKind, string> = {
  "pair-vs-pair": "Paire contre paire plus petite : environ **80/20** pour la plus grosse paire.",
  "pair-vs-overs": "Paire contre deux cartes plus hautes : environ **55/45** pour la paire (le fameux « coin flip »).",
  "pair-vs-one-over": "Paire contre une carte plus haute et une plus basse : environ **70/30** pour la paire.",
  "pair-vs-unders": "Paire contre deux cartes plus basses : environ **85/15** pour la paire.",
  domination: "Domination (une carte en commun, l'autre plus haute) : environ **70/30**, voire 75/25.",
  "overs-vs-unders": "Deux cartes plus hautes contre deux plus basses : environ **60/40 à 65/35**.",
  interleaved: "Cartes intercalées : la main qui a la plus haute carte gagne environ **55 à 60 %** du temps.",
  same: "Mêmes rangs : c'est presque toujours un partage, environ **50/50**.",
};

/** Type de duel préflop et index (0 ou 1) de la main favorite selon le repère. */
export function duelKind(a: Combo, b: Combo): { kind: DuelKind; favorite: 0 | 1 } {
  const ra = [rankOf(a[0]), rankOf(a[1])].sort((x, y) => y - x) as [number, number];
  const rb = [rankOf(b[0]), rankOf(b[1])].sort((x, y) => y - x) as [number, number];
  const pa = ra[0] === ra[1];
  const pb = rb[0] === rb[1];
  if (pa && pb) return { kind: ra[0] === rb[0] ? "same" : "pair-vs-pair", favorite: ra[0] >= rb[0] ? 0 : 1 };
  if (pa || pb) {
    const pair = pa ? ra[0] : rb[0];
    const other = pa ? rb : ra;
    const fav: 0 | 1 = pa ? 0 : 1;
    const overs = other.filter((r) => r > pair).length;
    return { kind: overs === 2 ? "pair-vs-overs" : overs === 1 ? "pair-vs-one-over" : "pair-vs-unders", favorite: fav };
  }
  if (ra[0] === rb[0] && ra[1] === rb[1]) return { kind: "same", favorite: 0 };
  const shared = ra.find((r) => rb.includes(r));
  if (shared !== undefined) {
    const ka = ra[0] === shared ? ra[1] : ra[0];
    const kb = rb[0] === shared ? rb[1] : rb[0];
    return { kind: "domination", favorite: ka > kb ? 0 : 1 };
  }
  if (ra[1] > rb[0]) return { kind: "overs-vs-unders", favorite: 0 };
  if (rb[1] > ra[0]) return { kind: "overs-vs-unders", favorite: 1 };
  return { kind: "interleaved", favorite: ra[0] > rb[0] ? 0 : 1 };
}

const PREFLOP_KINDS: DuelKind[] = ["pair-vs-pair", "pair-vs-overs", "pair-vs-one-over", "pair-vs-unders", "domination", "overs-vs-unders", "interleaved"];

export interface EquityQuestion extends BaseQuestion {
  street: "preflop" | "flop";
  hero: Combo;
  villain: Combo;
  board: Card[];
  result: EquityResult;
  heroEquity: number;
  kind?: DuelKind;
}

const suited = (c: Combo) => suitOf(c[0]) === suitOf(c[1]);

/** Question pour un duel précis (calcul exact au flop, Monte-Carlo reproductible préflop). */
export function equityQuestionFor(hero: Combo, villain: Combo, board: Card[], rng: Rng, iterations = 20_000): EquityQuestion {
  const result = calcEquity({ players: [[hero], [villain]], board, iterations, rng });
  const heroEquity = result.equity[0]!;
  const choices: Choice[] = EQUITY_BANDS.map((b) => ({ id: b.id, label: b.label }));
  const accepted = bandsFor(heroEquity);
  const street = board.length === 0 ? "preflop" : "flop";
  const explain: string[] = [
    `Ton équité : **${frPct(heroEquity)}** (gagne ${frPct(result.win[0]!)}, partage ${frPct(result.tie[0]!)}), ` +
      `${result.exact ? "calcul exact" : `calcul sur ${result.samples.toLocaleString("fr-FR")} tirages`}.`,
  ];
  let kind: DuelKind | undefined;
  if (street === "preflop") {
    const d = duelKind(hero, villain);
    kind = d.kind;
    const hint = DUEL_HINTS[d.kind];
    explain.push(`Repère : ${hint.charAt(0).toLowerCase()}${hint.slice(1)}`);
    if (d.kind !== "same") explain.push(d.favorite === 0 ? "Ici, c'est toi la main favorite." : "Ici, c'est l'adversaire la main favorite.");
    if (suited(hero) !== suited(villain)) {
      explain.push(`Une main assortie (deux cartes de même couleur) gagne environ 2 à 4 points de plus : ${suited(hero) ? "c'est ton cas" : "c'est le cas de l'adversaire"}.`);
    }
  } else {
    explain.push(`Au flop, tu as **${describeHand([...hero, ...board]).toLowerCase()}**, l'adversaire a **${describeHand([...villain, ...board]).toLowerCase()}**.`);
    explain.push(
      "Repères au flop : celui qui est derrière gagne environ outs × 4 % (tirage couleur ≈ 35 %, quinte par les deux bouts ≈ 32 %, " +
        "deux cartes plus hautes ≈ 24 %, couleur + quinte ≈ 50 % ou plus).",
    );
  }
  return { street, hero, villain, board, result, heroEquity, kind, choices, accepted, explain };
}

/** Duel aléatoire : préflop (un type de duel instructif tiré au sort) ou au flop. */
export function makeEquityQuestion(rng: Rng, street: "preflop" | "flop" | "mix" = "mix"): EquityQuestion {
  const s = street === "mix" ? (rng() < 0.6 ? "preflop" : "flop") : street;
  if (s === "preflop") {
    const target = pick(PREFLOP_KINDS, rng);
    for (let tries = 0; ; tries++) {
      const cards = drawCards(rng, 4);
      const a = sortCombo([cards[0]!, cards[1]!]);
      const b = sortCombo([cards[2]!, cards[3]!]);
      const d = duelKind(a, b);
      if (d.kind !== target && tries < 5000) continue;
      if (d.kind === "same") continue;
      // Domination avec deux petites cartes d'accompagnement (K3 contre K2) : surtout des partages, peu instructif.
      if (d.kind === "domination" && tries < 5000 && Math.max(...[...a, ...b].map(rankOf).filter((r, _, all) => all.filter((x) => x === r).length === 1)) < 7) continue;
      return equityQuestionFor(a, b, [], rng);
    }
  }
  for (;;) {
    const cards = drawCards(rng, 7);
    const a = sortCombo([cards[0]!, cards[1]!]);
    const b = sortCombo([cards[2]!, cards[3]!]);
    const board = cards.slice(4);
    const q = equityQuestionFor(a, b, board, rng);
    if (q.heroEquity > 0.06 && q.heroEquity < 0.94) return q;
  }
}
