/**
 * Exercice « Cote du pot » — logique PURE.
 * Deux types de questions :
 *   - "need" : quelle équité faut-il pour suivre ? (QCM de pourcentages)
 *   - "call" : avec cette équité (ou ces outs), suivre ou se coucher ?
 */
import { hitProbability, potOddsEquity, potOddsRatio, ruleOf2And4 } from "../../core/odds";
import { type BaseQuestion, type Rng, frPct, pick, randInt, shuffled } from "./logic-common";

const POTS = [4, 6, 8, 10, 12, 15, 20, 24, 30, 40, 50, 60, 80, 100, 120, 150, 200];
const BET_FRACTIONS: { f: number; name: string }[] = [
  { f: 0.25, name: "un quart du pot" },
  { f: 1 / 3, name: "un tiers du pot" },
  { f: 0.5, name: "la moitié du pot" },
  { f: 2 / 3, name: "deux tiers du pot" },
  { f: 0.75, name: "trois quarts du pot" },
  { f: 1, name: "la taille du pot" },
  { f: 1.5, name: "une fois et demie le pot" },
  { f: 2, name: "deux fois le pot" },
];

export interface Draw {
  outs: number;
  name: string;
}
export const DRAWS: readonly Draw[] = [
  { outs: 4, name: "tirage quinte ventrale (par le ventre)" },
  { outs: 8, name: "tirage quinte par les deux bouts" },
  { outs: 9, name: "tirage couleur" },
  { outs: 12, name: "tirage couleur + quinte ventrale" },
  { outs: 15, name: "tirage couleur + quinte par les deux bouts" },
];

export type PotOddsInfo =
  | { type: "equity"; equity: number }
  | { type: "outs"; draw: Draw; street: "turn" | "flop-allin"; have: number; approx: number };

export interface PotOddsQuestion extends BaseQuestion {
  kind: "need" | "call";
  /** Pot AVANT la mise adverse. */
  pot: number;
  bet: number;
  /** Équité minimale pour suivre = bet / (pot + 2 × bet). */
  need: number;
  info?: PotOddsInfo;
}

const euro = (x: number) => `${x} €`;

/** Calcul détaillé de l'équité nécessaire (commun aux deux types). */
function needLines(pot: number, bet: number, need: number): string {
  const total = pot + bet;
  return (
    `Tu dois payer **${euro(bet)}** pour gagner un pot de **${euro(total)}** (${euro(pot)} + la mise de ${euro(bet)}). ` +
    `Le pot final ferait ${euro(total + bet)} : il te faut **${euro(bet)} ÷ ${euro(total + bet)} = ${frPct(need)}** d'équité ` +
    `(cote ${potOddsRatio(total, bet)}).`
  );
}

function pickBet(rng: Rng): { pot: number; bet: number; name: string } {
  for (;;) {
    const pot = pick(POTS, rng);
    const bf = pick(BET_FRACTIONS, rng);
    const bet = Math.round(pot * bf.f);
    if (bet >= 1 && Math.abs(bet - pot * bf.f) < 0.01) return { pot, bet, name: bf.name };
  }
}

export function makeNeedQuestion(rng: Rng): PotOddsQuestion {
  const { pot, bet, name } = pickBet(rng);
  const need = potOddsEquity(pot + bet, bet);
  const right = Math.round(need * 100);
  // Erreurs classiques : oublier sa propre mise (bet / (pot + bet)) ou comparer à l'ancien pot (bet / pot).
  const candidates = [Math.round((bet / (pot + bet)) * 100), Math.round((bet / pot) * 100), right + 8, right - 8, right + 15, right - 13, 50];
  const values: number[] = [right];
  for (const v of candidates) {
    if (values.length >= 4) break;
    if (v > 0 && v < 100 && values.every((x) => Math.abs(x - v) >= 4)) values.push(v);
  }
  const choices = shuffled(values, rng).map((v) => ({ id: `p${v}`, label: `${v} %` }));
  const explain = [
    needLines(pot, bet, need),
    `La mise vaut ${name}. Repère : mise de la moitié du pot → 25 % ; deux tiers → 28,6 % ; taille du pot → 33,3 %.`,
    "Piège fréquent : oublier d'ajouter ta propre mise au pot final.",
  ];
  return { kind: "need", pot, bet, need, choices, accepted: [`p${right}`], explain };
}

export function makeCallQuestion(rng: Rng): PotOddsQuestion {
  for (;;) {
    const { pot, bet } = pickBet(rng);
    const need = potOddsEquity(pot + bet, bet);
    let info: PotOddsInfo;
    let have: number;
    let approx: number;
    if (rng() < 0.4) {
      const equity = randInt(rng, 3, 13) * 0.05; // 15 % à 65 %
      info = { type: "equity", equity };
      have = equity;
      approx = equity;
    } else {
      const draw = pick(DRAWS, rng);
      const street = rng() < 0.6 ? "turn" : "flop-allin";
      const cards = street === "turn" ? 1 : 2;
      have = hitProbability(draw.outs, street === "turn" ? 46 : 47, cards);
      approx = ruleOf2And4(draw.outs, cards);
      info = { type: "outs", draw, street, have, approx };
    }
    // Pas de situation ambiguë : écart d'au moins 3 points, et la règle des 2 et 4 donne la même réponse.
    if (Math.abs(have - need) < 0.03 || have >= need !== approx >= need) continue;
    const call = have >= need;
    const explain = [needLines(pot, bet, need)];
    if (info.type === "equity") {
      explain.push(`Ton équité est de **${frPct(have, 0)}** : ${call ? "c'est plus" : "c'est moins"} que ${frPct(need)}.`);
    } else {
      const mult = info.street === "turn" ? 2 : 4;
      explain.push(
        `${cap(info.draw.name)} = **${info.draw.outs} outs**. ${info.street === "turn" ? "Une carte à venir" : "Deux cartes à venir (tapis au flop)"} : ` +
          `${info.draw.outs} × ${mult} ≈ **${frPct(approx, 0)}** (exact : ${frPct(have)}). ` +
          `${call ? "C'est plus" : "C'est moins"} que ${frPct(need)}.`,
      );
    }
    explain.push(
      call
        ? "Donc **tu suis** : à long terme, ce call rapporte de l'argent."
        : "Donc **tu te couches** : suivre perdrait de l'argent à long terme (sauf si tu es sûr de gagner beaucoup plus aux tours suivants : les « cotes implicites »).",
    );
    return {
      kind: "call",
      pot,
      bet,
      need,
      info,
      choices: [
        { id: "call", label: "Suivre" },
        { id: "fold", label: "Se coucher" },
      ],
      accepted: [call ? "call" : "fold"],
      explain,
    };
  }
}

export function makePotOddsQuestion(rng: Rng): PotOddsQuestion {
  return rng() < 0.5 ? makeNeedQuestion(rng) : makeCallQuestion(rng);
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
