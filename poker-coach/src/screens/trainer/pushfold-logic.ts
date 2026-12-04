/**
 * Exercice « Tapis ou passe » — logique PURE, d'après les tableaux PUSHFOLD_CHARTS.
 */
import type { Combo } from "../../core/cards";
import { ALL_CLASSES, classCombos } from "../../core/ranges";
import type { PushFoldChart } from "../../core/types";
import { type BaseQuestion, type Rng, frNum, pick, randInt } from "./logic-common";

/** Un tableau est utilisable s'il contient assez de mains (sinon : provisoire / « bientôt disponible »). */
export const MIN_PLAYED_CLASSES = 10;

export function usablePushFoldCharts(charts: readonly PushFoldChart[]): PushFoldChart[] {
  return charts.filter(
    (c) =>
      c.maxStack > 0 &&
      c.threshold &&
      Object.entries(c.threshold).filter(([k, v]) => ALL_CLASSES.includes(k) && typeof v === "number" && v > 0).length >= MIN_PLAYED_CLASSES,
  );
}

export function thresholdOf(chart: PushFoldChart, hand: string): number {
  const v = chart.threshold[hand];
  return typeof v === "number" && v > 0 ? v : 0;
}

export interface PushFoldQuestion extends BaseQuestion {
  chart: PushFoldChart;
  hand: string;
  cards: Combo;
  stack: number;
  threshold: number;
}

export function pushFoldQuestionFor(chart: PushFoldChart, hand: string, cards: Combo, stack: number): PushFoldQuestion {
  const t = thresholdOf(chart, hand);
  const go = t >= stack;
  const goLabel = chart.role === "push" ? "Tapis" : "Payer le tapis";
  const goId = chart.role === "push" ? "push" : "call";
  const explain: string[] = [];
  const max = chart.maxStack;
  if (t <= 0) explain.push(`Le tableau ne joue **jamais** ${hand} (${chart.role === "push" ? "tapis" : "payer"}) : on passe.`);
  else if (t >= max) explain.push(`Le tableau joue **toujours** ${hand}, sur tout le tableau (jusqu'à ${frNum(max)} BB).`);
  else explain.push(`Le tableau joue ${hand} jusqu'à **${frNum(t)} BB** de tapis effectif.`);
  explain.push(`Tu as **${frNum(stack)} BB** : ${go ? `**${goLabel.toLowerCase()}**` : "**passe**"}.`);
  explain.push(
    go && chart.role === "push"
      ? "Avec un petit tapis, faire tapis met la pression : l'adversaire doit avoir une vraie main pour payer, et tu gagnes souvent les blindes sans voir de flop."
      : go
        ? "Face à un tapis, tu as besoin d'une main un peu meilleure que celle qui fait tapis : celle-ci suffit."
        : t <= 0
          ? "Cette main est trop faible pour ce tableau, quel que soit ton tapis."
          : `Plus le tapis est gros, plus il faut une main forte : celle-ci ne suffit que jusqu'à ${frNum(t)} BB.`,
  );
  if (chart.approximate) explain.push("Tableau approché : les mains tout près de la limite sont presque équivalentes.");
  return {
    chart,
    hand,
    cards,
    stack,
    threshold: t,
    choices: [
      { id: goId, label: goLabel },
      { id: "fold", label: "Passer" },
    ],
    accepted: [go ? goId : "fold"],
    explain,
  };
}

/** Question aléatoire ; la moitié du temps, un tapis proche de la limite de la main (les cas utiles). */
export function makePushFoldQuestion(charts: readonly PushFoldChart[], rng: Rng): PushFoldQuestion {
  const usable = usablePushFoldCharts(charts);
  if (usable.length === 0) throw new Error("Tableaux tapis ou passe bientôt disponibles.");
  const chart = pick(usable, rng);
  const hand = pick(ALL_CLASSES, rng);
  const t = thresholdOf(chart, hand);
  const max = Math.max(2, Math.floor(chart.maxStack));
  let stack: number;
  if (rng() < 0.5 && t >= 1 && t < max) stack = Math.min(max, Math.max(1, Math.round(t) + randInt(rng, -3, 3)));
  else stack = randInt(rng, 1, max);
  return pushFoldQuestionFor(chart, hand, pick(classCombos(hand), rng), stack);
}
