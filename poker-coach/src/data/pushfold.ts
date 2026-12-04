/**
 * Tableaux « tapis ou passe » (push/fold) — propriétaire : agent I.
 *
 * Les seuils viennent de src/data/pushfold-data.ts, généré par scripts/compute-pushfold.ts
 * (matrice d'équité préflop calculée, puis équilibres de Nash en EV de jetons). Voir ce script.
 *
 * Ids stables : "push-<pos>" / "push-<pos>-ante" (je fais tapis depuis <pos>)
 *               "call-vs-<pos>" / "call-vs-<pos>-ante" (je suis grosse blinde, <pos> a fait tapis).
 * <pos> : utg, mp, co, btn, sb.
 */
import { ALL_CLASSES } from "../core/ranges";
import type { PushFoldChart } from "../core/types";
import { PF_THRESHOLDS } from "./pushfold-data";

export type PushFoldRole = PushFoldChart["role"];
export type PushFoldPos = "utg" | "mp" | "co" | "btn" | "sb";

export interface PushFoldPosInfo {
  key: PushFoldPos;
  /** Libellé court (bouton). */
  short: string;
  /** Nom complet. */
  name: string;
  /** Joueurs encore à parler derrière celui qui fait tapis. */
  behind: number;
  /** Explication de la place. */
  where: string;
}

export const PUSHFOLD_POSITIONS: readonly PushFoldPosInfo[] = [
  { key: "utg", short: "UTG", name: "UTG (premier de parole)", behind: 8, where: "premier à parler à une table de 9 : 8 joueurs parlent après toi" },
  { key: "mp", short: "MP", name: "MP (milieu de parole)", behind: 5, where: "5 joueurs parlent après toi : milieu de table à 9 joueurs, ou premier de parole (UTG) à 6 joueurs" },
  { key: "co", short: "CO", name: "CO (cutoff)", behind: 3, where: "juste avant le bouton : il reste le bouton et les deux blindes" },
  { key: "btn", short: "BTN", name: "BTN (bouton)", behind: 2, where: "au bouton : il ne reste que la petite et la grosse blinde" },
  { key: "sb", short: "SB", name: "SB (petite blinde)", behind: 1, where: "en petite blinde : il ne reste que la grosse blinde, c'est un tête-à-tête" },
];

/** Tapis effectif maximal couvert par les tableaux (en BB). */
export const PUSHFOLD_MAX_STACK = 20;

export function pushFoldChartId(role: PushFoldRole, pos: PushFoldPos, ante: boolean): string {
  return `${role === "push" ? "push-" : "call-vs-"}${pos}${ante ? "-ante" : ""}`;
}

const ANTE_TEXT = {
  noante: "Sans ante : il n'y a que les blindes au milieu (1,5 BB).",
  ante: "Avec ante de grosse blinde (la grosse blinde paie aussi 1 BB d'ante pour toute la table) : il y a 2,5 BB au milieu avant de jouer, donc on joue plus large.",
};

const ICM_NOTE =
  "Calcul en jetons, sans ICM : près de la bulle ou en table finale, sois plus prudent pour payer un tapis.";

function describe(role: PushFoldRole, pos: PushFoldPosInfo, ante: boolean): string {
  const anteText = ante ? ANTE_TEXT.ante : ANTE_TEXT.noante;
  const approx =
    "Valeurs approchées : le calcul suppose que le premier joueur qui paie est le seul à jouer le coup (pas de pot à trois) et que chacun paie comme en tête-à-tête. C'est un bon repère, pas une vérité au jeton près.";
  if (role === "push") {
    if (pos.key === "sb") {
      return `Tout le monde s'est couché, tu es petite blinde : c'est un tête-à-tête contre la grosse blinde. Fais tapis avec les mains colorées, passe les autres. Calcul exact de l'équilibre (Nash) en tête-à-tête. ${anteText} ${ICM_NOTE}`;
    }
    return `Tout le monde s'est couché jusqu'à toi, tu es ${pos.where}. Fais tapis avec les mains colorées, passe les autres. ${anteText} ${approx} Sous 5 BB, plusieurs joueurs paient souvent ensemble : le calcul y est beaucoup moins fiable. ${ICM_NOTE}`;
  }
  if (pos.key === "sb") {
    return `Tu es grosse blinde, tout le monde s'est couché et la petite blinde fait tapis. Paie avec les mains colorées, passe les autres. Calcul exact de l'équilibre (Nash) en tête-à-tête. ${anteText} ${ICM_NOTE}`;
  }
  return `Tu es grosse blinde et un joueur fait tapis depuis ${pos.short} (${pos.where.replace(/ : .*$/, "")}), les autres se sont couchés. Paie avec les mains colorées. Le tapis d'un joueur placé tôt est plus fort : paie plus serré. ${anteText} ${approx} ${ICM_NOTE}`;
}

function title(role: PushFoldRole, pos: PushFoldPosInfo, ante: boolean): string {
  const a = ante ? " · avec ante" : " · sans ante";
  if (role === "push") return pos.key === "sb" ? `SB : tapis contre la grosse blinde${a}` : `${pos.short} : tapis quand tout le monde s'est couché${a}`;
  return pos.key === "sb" ? `BB : payer le tapis de la petite blinde${a}` : `BB : payer un tapis venu de ${pos.short}${a}`;
}

function buildCharts(): PushFoldChart[] {
  const out: PushFoldChart[] = [];
  for (const ante of [false, true]) {
    for (const role of ["push", "call"] as const) {
      for (const pos of PUSHFOLD_POSITIONS) {
        const raw = PF_THRESHOLDS[`${role}-${pos.key}-${ante ? "ante" : "noante"}`];
        if (!raw) continue;
        const threshold: Record<string, number> = {};
        ALL_CLASSES.forEach((label, i) => {
          threshold[label] = (raw[i] ?? 0) / 10;
        });
        out.push({
          id: pushFoldChartId(role, pos.key, ante),
          title: title(role, pos, ante),
          description: describe(role, pos, ante),
          role,
          threshold,
          maxStack: PUSHFOLD_MAX_STACK,
          approximate: pos.key !== "sb",
        });
      }
    }
  }
  return out;
}

export const PUSHFOLD_CHARTS: PushFoldChart[] = buildCharts();

export function findPushFoldChart(role: PushFoldRole, pos: PushFoldPos, ante: boolean): PushFoldChart | undefined {
  const id = pushFoldChartId(role, pos, ante);
  return PUSHFOLD_CHARTS.find((c) => c.id === id);
}

/** Vrai si la main se joue (tapis ou appel) avec ce tapis effectif. */
export function isPlayedAt(chart: PushFoldChart, label: string, stack: number): boolean {
  const t = chart.threshold[label] ?? 0;
  return t > 0 && (t >= stack - 1e-9 || t >= chart.maxStack);
}

/** Part des 1 326 combinaisons jouées à ce tapis (0..1). */
export function playedShare(chart: PushFoldChart, stack: number): number {
  let n = 0;
  for (const label of ALL_CLASSES) {
    if (isPlayedAt(chart, label, stack)) n += label.length === 2 ? 6 : label.endsWith("s") ? 4 : 12;
  }
  return n / 1326;
}
