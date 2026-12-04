/**
 * Exercice « Mains de départ » — logique PURE : tirage d'une main dans un tableau préflop et notation.
 */
import type { Combo } from "../../core/cards";
import { ALL_CLASSES, classCombos, gridLabel, gridPosition } from "../../core/ranges";
import type { ChartCell, PreflopChart } from "../../core/types";
import { CHART_GROUPS } from "../../data/charts";
import { type BaseQuestion, type Choice, type Mistakes, type Rng, frPct, pick, weightedPick } from "./logic-common";

export const FOLD = "fold";
/** Une action d'un mélange est acceptée si le tableau la joue au moins 25 % du temps. */
export const MIX_THRESHOLD = 0.25;

/** Libellés courts des groupes de tableaux (boutons de choix). */
const SHORT_GROUP: Record<string, string> = {
  [CHART_GROUPS.beginner]: "Plan simple",
  [CHART_GROUPS.cashOpen]: "Ouvrir (cash)",
  [CHART_GROUPS.cashBB]: "Grosse blinde",
  [CHART_GROUPS.cashVsRaise]: "Face à une relance",
  [CHART_GROUPS.cashVs3bet]: "Face à un 3-bet",
  [CHART_GROUPS.mttOpen]: "Tournoi",
};

export interface PreflopGroup {
  /** Nom complet du groupe (champ `group` des tableaux). */
  group: string;
  short: string;
  charts: PreflopChart[];
}

/** Groupes de tableaux, dans l'ordre d'apparition. */
export function preflopGroups(charts: readonly PreflopChart[]): PreflopGroup[] {
  const out: PreflopGroup[] = [];
  for (const c of charts) {
    let g = out.find((x) => x.group === c.group);
    if (!g) {
      g = { group: c.group, short: SHORT_GROUP[c.group] ?? c.group, charts: [] };
      out.push(g);
    }
    g.charts.push(c);
  }
  return out;
}

/** Fréquences d'une case, « passer » compris (somme = 1), dans l'ordre de la légende puis « passer ». */
export function cellFreqs(chart: PreflopChart, cell: ChartCell | undefined): [string, number][] {
  const raw: Record<string, number> = {};
  if (typeof cell === "string") {
    if (cell !== FOLD) raw[cell] = 1;
  } else if (cell) {
    for (const [k, v] of Object.entries(cell)) if (k !== FOLD && typeof v === "number" && v > 0) raw[k] = v;
  }
  const out: [string, number][] = [];
  let total = 0;
  const keys = [...chart.actions.map((a) => a.key).filter((k) => k !== FOLD), ...Object.keys(raw)];
  for (const k of keys) {
    if (!(k in raw) || out.some(([x]) => x === k)) continue;
    const f = Math.min(raw[k]!, 1 - total);
    if (f <= 0) continue;
    out.push([k, f]);
    total += f;
  }
  if (total < 1 - 1e-9) out.push([FOLD, 1 - total]);
  return out;
}

export function isPlayed(chart: PreflopChart, label: string): boolean {
  return cellFreqs(chart, chart.hands[label]).some(([k]) => k !== FOLD);
}

/** Mains « passer » voisines (dans la grille) d'une main jouée : la frontière du tableau. */
export function borderFolds(chart: PreflopChart): string[] {
  const out: string[] = [];
  for (const label of ALL_CLASSES) {
    if (isPlayed(chart, label)) continue;
    const { row, col } = gridPosition(label);
    const near = [
      [row - 1, col],
      [row + 1, col],
      [row, col - 1],
      [row, col + 1],
    ].filter(([r, c]) => r! >= 0 && r! < 13 && c! >= 0 && c! < 13);
    if (near.some(([r, c]) => isPlayed(chart, gridLabel(r!, c!)))) out.push(label);
  }
  return out;
}

export interface PreflopQuestion extends BaseQuestion {
  chart: PreflopChart;
  hand: string;
  cards: Combo;
  freqs: [string, number][];
}

export function actionLabel(chart: PreflopChart, key: string): string {
  if (key === FOLD) return "Passer";
  return chart.actions.find((a) => a.key === key)?.label ?? key;
}

export function mistakeKey(chartId: string, hand: string): string {
  return `${chartId}|${hand}`;
}

/** Question pour une main précise d'un tableau (utile aussi pour les tests). */
export function preflopQuestionFor(chart: PreflopChart, hand: string, cards: Combo): PreflopQuestion {
  const freqs = cellFreqs(chart, chart.hands[hand]);
  const choices: Choice[] = chart.actions.filter((a) => a.key !== FOLD).map((a) => ({ id: a.key, label: a.label }));
  choices.push({ id: FOLD, label: "Passer (se coucher)" });
  const accepted = freqs.filter(([, f]) => f >= MIX_THRESHOLD - 1e-9).map(([k]) => k);
  if (accepted.length === 0) accepted.push(freqs.reduce((a, b) => (b[1] > a[1] ? b : a))[0]);
  // Une main « premium » se relance aussi quand personne n'a relancé : « Relancer » est accepté.
  const premiumNote = accepted.includes("premium") && choices.some((c) => c.id === "raise");
  if (premiumNote && !accepted.includes("raise")) accepted.push("raise");

  const parts = freqs.map(([k, f]) => `${actionLabel(chart, k)} ${frPct(f, 0)}`).join(", ");
  const explain: string[] = [`Tableau « ${chart.title} » : **${hand}** → **${parts}**.`];
  if (freqs.length > 1) {
    explain.push(`C'est une main mixte : toute action jouée au moins ${frPct(MIX_THRESHOLD, 0)} du temps est acceptée.`);
  }
  if (premiumNote) {
    explain.push("Main premium (violet) : tu relances si personne n'a relancé, et tu sur-relances si quelqu'un l'a fait. « Relancer » est donc juste aussi.");
  }
  if (!freqs.some(([k]) => k !== FOLD)) {
    explain.push("Cette main n'est pas dans le tableau : on passe. Jouer moins de mains, mais de meilleures, c'est la base.");
  }
  if (chart.sizing && accepted.some((k) => k !== FOLD && k !== "call" && k !== "limp")) {
    explain.push(`Taille conseillée : ${chart.sizing}.`);
  }
  return { chart, hand, cards, freqs, choices, accepted, explain };
}

/**
 * Tire une question dans les tableaux donnés.
 * Les mains ratées (mistakes, clé « tableau|main ») reviennent plus souvent ; sinon on privilégie
 * les mains jouées et la frontière du tableau (les mains toujours couchées sont peu instructives).
 */
export function makePreflopQuestion(charts: readonly PreflopChart[], rng: Rng, mistakes: Mistakes = {}): PreflopQuestion {
  if (charts.length === 0) throw new Error("Aucun tableau disponible.");
  const ids = new Set(charts.map((c) => c.id));
  const pending = Object.entries(mistakes).filter(([k, w]) => w > 0 && ids.has(k.split("|")[0]!) && ALL_CLASSES.includes(k.split("|")[1]!));
  let chart: PreflopChart;
  let hand: string;
  const r = rng();
  if (pending.length > 0 && r < Math.min(0.45, 0.15 + 0.05 * pending.length)) {
    const [key] = weightedPick(pending, ([, w]) => w, rng);
    const [cid, h] = key.split("|") as [string, string];
    chart = charts.find((c) => c.id === cid)!;
    hand = h;
  } else {
    chart = pick(charts, rng);
    const played = ALL_CLASSES.filter((l) => isPlayed(chart, l));
    const border = borderFolds(chart);
    const r2 = rng();
    if (r2 < 0.5 && played.length > 0) hand = pick(played, rng);
    else if (r2 < 0.88 && border.length > 0) hand = pick(border, rng);
    else hand = pick(ALL_CLASSES, rng);
  }
  const combos = classCombos(hand);
  const cards = pick(combos, rng);
  return preflopQuestionFor(chart, hand, cards);
}
