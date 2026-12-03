/**
 * Écran « Tableaux préflop » — propriétaire : agent F (écrans d'apprentissage).
 *   #/charts        → liste des tableaux, groupés par `group`, avec le % de mains jouées
 *   #/charts/<id>   → grille 13×13 colorée, légende, détail d'une case, recherche d'une main
 */
import { h, mount, richText } from "../ui/dom";
import type { Screen } from "../ui/screen";
import { pct } from "../ui/components";
import { cardEl } from "../ui/card-view";
import { handGrid } from "../ui/hand-grid";
import { PREFLOP_CHARTS } from "../data/charts";
import { frenchSpacing } from "./lessons";
import { type ChartAction, type ChartCell, type PreflopChart, POSITION_NAMES_FR } from "../core/types";
import { ALL_CLASSES, GRID_RANKS, handClass } from "../core/ranges";
import { RANKS, RANK_NAMES_FR, makeCard, parseCards } from "../core/cards";
import "./learn-screens.css";

const TOTAL_COMBOS = 1326;
const FOLD_COLOR = "#2b3832";
const FOLD_KEY = "fold";

/* ------------------------------------------------------------------ */
/* Calculs                                                             */
/* ------------------------------------------------------------------ */

/** Nombre de combinaisons d'une classe : paire 6, assortie 4, dépareillée 12. */
function combosOf(label: string): number {
  return label.length === 2 ? 6 : label.endsWith("s") ? 4 : 12;
}

/** Case → fréquences par action (hors « passer »), bornées à 0..1 au total. */
function freqsOf(cell: ChartCell | undefined): [string, number][] {
  if (cell === undefined || cell === null) return [];
  if (typeof cell === "string") return cell === FOLD_KEY ? [] : [[cell, 1]];
  const out: [string, number][] = [];
  let total = 0;
  for (const [k, v] of Object.entries(cell)) {
    if (k === FOLD_KEY || typeof v !== "number" || !(v > 0)) continue;
    const f = Math.min(v, 1 - total);
    if (f <= 0) break;
    out.push([k, f]);
    total += f;
  }
  return out;
}

interface ActionInfo {
  key: string;
  label: string;
  color: string;
}

interface ChartModel {
  chart: PreflopChart;
  actions: ActionInfo[]; // actions jouées, dans l'ordre de la légende
  foldColor: string;
  /** classe → fréquences triées dans l'ordre des actions */
  cells: Map<string, [string, number][]>;
  combosByAction: Map<string, number>;
  played: number; // combos jouées (pondérées)
}

function buildModel(chart: PreflopChart): ChartModel {
  const actions: ActionInfo[] = [];
  let foldColor = FOLD_COLOR;
  for (const a of chart.actions as ChartAction[]) {
    if (a.key === FOLD_KEY) {
      foldColor = a.color || FOLD_COLOR;
      continue;
    }
    actions.push({ key: a.key, label: a.label, color: a.color });
  }
  const order = (k: string) => {
    const i = actions.findIndex((a) => a.key === k);
    return i < 0 ? 999 : i;
  };
  const cells = new Map<string, [string, number][]>();
  const combosByAction = new Map<string, number>(actions.map((a) => [a.key, 0]));
  let played = 0;
  for (const label of ALL_CLASSES) {
    const f = freqsOf(chart.hands[label]).sort((a, b) => order(a[0]) - order(b[0]));
    cells.set(label, f);
    for (const [k, v] of f) {
      if (!actions.some((a) => a.key === k)) actions.push({ key: k, label: k, color: "#8a8f99" }); // action non décrite
      const c = combosOf(label) * v;
      combosByAction.set(k, (combosByAction.get(k) ?? 0) + c);
      played += c;
    }
  }
  return { chart, actions, foldColor, cells, combosByAction, played };
}

const models = new Map<string, ChartModel>();
function modelOf(chart: PreflopChart): ChartModel {
  let m = models.get(chart.id);
  if (!m) {
    m = buildModel(chart);
    models.set(chart.id, m);
  }
  return m;
}

function colorOf(m: ChartModel, key: string): string {
  return m.actions.find((a) => a.key === key)?.color ?? "#8a8f99";
}
function labelOfAction(m: ChartModel, key: string): string {
  return m.actions.find((a) => a.key === key)?.label ?? key;
}

/** Fond d'une case : couleur pleine, ou bandes proportionnelles aux fréquences (reste = passer). */
function cellBackground(m: ChartModel, freqs: [string, number][]): string | undefined {
  if (freqs.length === 0) return undefined;
  const total = freqs.reduce((s, [, v]) => s + v, 0);
  if (freqs.length === 1 && total >= 0.999) return colorOf(m, freqs[0]![0]);
  const stops: string[] = [];
  let at = 0;
  for (const [k, v] of freqs) {
    const end = at + v * 100;
    stops.push(`${colorOf(m, k)} ${at.toFixed(1)}% ${end.toFixed(1)}%`);
    at = end;
  }
  if (at < 99.9) stops.push(`${m.foldColor} ${at.toFixed(1)}% 100%`);
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

/** Vrai si la couleur (#rgb ou #rrggbb) est claire : on écrit alors en foncé dessus. */
function isLight(color: string): boolean {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return false;
  let hex = m[1]!;
  if (hex.length === 3) hex = hex.replace(/./g, (c) => c + c);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.62;
}

/** « 50 % », « 33 % », « 12,5 % » : pas de décimale inutile. */
function pctShort(x: number): string {
  const v = Math.round(x * 1000) / 10;
  return pct(x, Number.isInteger(v) ? 0 : 1);
}

/* ------------------------------------------------------------------ */
/* Mains : noms français, exemples, recherche                          */
/* ------------------------------------------------------------------ */

function rankIndex(ch: string): number {
  return RANKS.indexOf(ch);
}

function plural(rank: number): string {
  const n = RANK_NAMES_FR[rank]!;
  // Les chiffres restent invariables (« paire de sept »), les figures prennent un s.
  return ["valet", "dame", "roi"].includes(n) ? n + "s" : n;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "AJo" → « As-Valet dépareillés », "QQ" → « Paire de dames ». */
function handNameFr(label: string): string {
  const a = rankIndex(label[0]!);
  const b = rankIndex(label[1]!);
  if (label.length === 2) {
    const p = plural(a);
    return /^[aeiouh]/.test(p) && p !== "huit" ? `Paire d'${p}` : `Paire de ${p}`;
  }
  return `${cap(RANK_NAMES_FR[a]!)}-${cap(RANK_NAMES_FR[b]!)} ${label.endsWith("s") ? "assortis" : "dépareillés"}`;
}

/** Deux cartes d'exemple pour une classe. */
function exampleCards(label: string): [number, number] {
  const a = rankIndex(label[0]!);
  const b = rankIndex(label[1]!);
  if (label.length === 2) return [makeCard(a, 0), makeCard(a, 1)];
  if (label.endsWith("s")) return [makeCard(a, 1), makeCard(b, 1)];
  return [makeCard(a, 0), makeCard(b, 1)];
}

function notationNote(label: string): string {
  if (label.length === 2) return "Une paire, ce sont deux cartes de même hauteur, de deux couleurs différentes.";
  if (label.endsWith("s")) return "« s » = suited (assortie) : tes deux cartes sont de la même couleur (une version par couleur).";
  return "« o » = offsuit (dépareillée) : tes deux cartes sont de couleurs différentes.";
}

/**
 * Texte tapé → classes de mains. Accepte « AJo », « ajs », « 77 », « T9s », « 109s »,
 * les lettres françaises (R = roi, D = dame, V = valet) et deux cartes précises (« AsJd »).
 * Sans « s » ni « o » (« AK »), renvoie les deux versions.
 */
export function parseHandQuery(query: string): string[] {
  const raw = query.trim();
  if (!raw) return [];
  try {
    const cards = parseCards(raw);
    if (cards.length === 2 && cards[0] !== cards[1]) return [handClass(cards)];
  } catch {
    /* pas deux cartes précises : on continue */
  }
  let t = raw.replace(/[\s\-+,.]/g, "").replace(/10/g, "T");
  const suffix = /[so]$/i.test(t) && t.length === 3 ? t.slice(-1).toLowerCase() : "";
  if (suffix) t = t.slice(0, -1);
  t = t.toUpperCase().replace(/R/g, "K").replace(/D/g, "Q").replace(/V/g, "J");
  if (!/^[AKQJT2-9]{2}$/.test(t)) return [];
  let [x, y] = [t[0]!, t[1]!];
  if (GRID_RANKS.indexOf(x) > GRID_RANKS.indexOf(y)) [x, y] = [y, x];
  if (x === y) return [x + y];
  if (suffix) return [x + y + suffix];
  return [x + y + "s", x + y + "o"];
}

/* ------------------------------------------------------------------ */
/* Liste des tableaux                                                  */
/* ------------------------------------------------------------------ */

/** Miniature 13×13 dessinée sur un canvas (léger, même avec beaucoup de tableaux). */
function thumbnail(m: ChartModel, size = 58): HTMLCanvasElement {
  const ratio = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const canvas = h("canvas", { class: "chart-thumb", width: Math.round(size * ratio), height: Math.round(size * ratio), "aria-hidden": "true" });
  canvas.style.width = canvas.style.height = `${size}px`;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  g.scale(ratio, ratio);
  const cell = size / 13;
  g.fillStyle = "#101b16";
  g.fillRect(0, 0, size, size);
  ALL_CLASSES.forEach((label, i) => {
    const x = (i % 13) * cell;
    const y = Math.floor(i / 13) * cell;
    const w = cell - 0.6;
    const freqs = m.cells.get(label) ?? [];
    g.fillStyle = m.foldColor;
    g.fillRect(x, y, w, w);
    let at = 0;
    for (const [k, v] of freqs) {
      g.fillStyle = colorOf(m, k);
      g.fillRect(x + at * w, y, v * w, w);
      at += v;
    }
  });
  return canvas;
}

function renderList(root: HTMLElement): void {
  const groups = new Map<string, PreflopChart[]>();
  for (const c of PREFLOP_CHARTS) {
    const list = groups.get(c.group) ?? [];
    list.push(c);
    groups.set(c.group, list);
  }
  root.append(
    h("div", { class: "callout callout-info" },
      "Un tableau te dit ", h("strong", null, "quelles mains jouer selon ta place"), " à la table. ",
      "Le pourcentage indique la part des mains que tu joues : plus tu parles tard, plus il monte. ",
      "Ce sont des repères solides pour débuter, pas des règles absolues."),
  );
  if (PREFLOP_CHARTS.length === 0) {
    root.append(h("div", { class: "panel muted" }, "Aucun tableau pour l'instant."));
    return;
  }
  for (const [group, charts] of groups) {
    root.append(
      h("h2", { class: "chart-group-title" }, group),
      h("div", { class: "list chart-list" },
        charts.map((c) => {
          const m = modelOf(c);
          const share = m.played / TOTAL_COMBOS;
          return h("a", { class: "list-item chart-item", href: `#/charts/${encodeURIComponent(c.id)}` },
            thumbnail(m),
            h("span", { class: "chart-item-body" },
              h("span", { class: "chart-item-title" }, c.title),
              h("span", { class: "chart-item-sub small muted" },
                c.villain ? `${c.hero} face à ${c.villain}` : POSITION_NAMES_FR[c.hero] ?? c.hero),
              h("span", { class: "chart-item-share" },
                h("span", { class: "chart-share-bar" }, h("span", { style: { width: `${Math.min(100, share * 100)}%` } })),
                h("span", { class: "small" }, h("strong", null, pctShort(share)), " des mains"))),
            h("span", { class: "chev" }, "›"));
        })),
    );
  }
  root.append(
    h("div", { class: "row chart-list-foot" },
      h("a", { class: "btn btn-primary btn-block", href: "#/train/preflop" }, "🎯 Teste-toi sur les mains de départ"),
      h("a", { class: "btn btn-secondary btn-block", href: "#/pushfold" }, "⚡ Tournois avec peu de jetons : tapis ou passe")),
  );
}

/* ------------------------------------------------------------------ */
/* Page d'un tableau                                                   */
/* ------------------------------------------------------------------ */

function renderChart(root: HTMLElement, chart: PreflopChart, setTitle: (t: string) => void): void {
  setTitle(chart.title);
  const m = modelOf(chart);
  const share = m.played / TOTAL_COMBOS;

  /* --- En-tête --- */
  root.append(
    h("section", { class: "panel chart-head" },
      h("div", { class: "small muted" }, chart.group),
      h("h2", { class: "chart-title" }, chart.title),
      h("div", { class: "chart-tags" },
        h("span", { class: "badge badge-info" }, `Ta place : ${chart.hero}`),
        chart.villain ? h("span", { class: "badge" }, `Face à : ${chart.villain}`) : null,
        h("span", { class: "badge badge-good" }, `${pctShort(share)} des mains`)),
      chart.sizing ? h("div", { class: "chart-sizing" }, h("span", { "aria-hidden": "true" }, "📏 "), h("strong", null, "Mise : "), chart.sizing) : null,
      chart.description ? h("p", { class: "chart-desc" }, richText(chart.description)) : null),
  );

  /* --- Détail d'une case --- */
  const detail = h("div", { class: "chart-detail", "aria-live": "polite" });
  const showDetail = (labels: string[]) => {
    if (labels.length === 0) {
      mount(detail, h("p", { class: "muted chart-detail-empty" }, "👆 Touche une case de la grille pour voir ce qu'il faut faire avec cette main."));
      return;
    }
    mount(detail, labels.map((label) => {
      const freqs = m.cells.get(label) ?? [];
      const playedF = freqs.reduce((s, [, v]) => s + v, 0);
      const parts = freqs.map(([k, v]) => ({ label: labelOfAction(m, k), color: colorOf(m, k), f: v }));
      if (playedF < 0.999) parts.push({ label: "Passer", color: m.foldColor, f: 1 - playedF });
      const [c1, c2] = exampleCards(label);
      const n = combosOf(label);
      return h("div", { class: "chart-detail-item" },
        h("div", { class: "chart-detail-top" },
          h("span", { class: "pcard-row" }, cardEl(c1, "md"), cardEl(c2, "md")),
          h("div", { class: "chart-detail-name" },
            h("div", { class: "chart-detail-label" }, `${label} : `, parts.map((p, i) => [i > 0 ? " · " : "", `${p.label} ${pctShort(p.f)}`])),
            h("div", { class: "small muted" }, handNameFr(label)))),
        h("div", { class: "chart-freqbar", "aria-hidden": "true" },
          parts.map((p) => h("span", { style: { width: `${p.f * 100}%`, background: p.color } }))),
        h("p", { class: "small chart-detail-note" },
          h("strong", null, `${n} combinaisons. `), notationNote(label)),
        playedF > 0 && playedF < 0.999
          ? h("p", { class: "small muted chart-detail-note" }, "Case mixte : tu alternes. Par exemple, joue-la environ ", pctShort(playedF), " du temps et passe le reste.")
          : null,
      );
    }));
  };

  /* --- Grille --- */
  const grid = handGrid({
    ariaLabel: `Tableau ${chart.title}`,
    cell: (label) => {
      const freqs = m.cells.get(label) ?? [];
      const bg = cellBackground(m, freqs);
      const parts = freqs.map(([k, v]) => `${labelOfAction(m, k)} ${pctShort(v)}`);
      const single = freqs.length === 1 && freqs[0]![1] >= 0.999 ? colorOf(m, freqs[0]![0]) : null;
      return {
        background: bg,
        title: `${label} : ${parts.length ? parts.join(", ") : "Passer"}`,
        className: !bg ? "hg-dim" : single && isLight(single) ? "hg-ink-dark" : undefined,
      };
    },
    onTap: (label) => {
      search.value = "";
      searchMsg.textContent = "";
      showDetail([label]);
    },
  });

  /* --- Recherche rapide --- */
  const searchMsg = h("div", { class: "small chart-search-msg", "aria-live": "polite" });
  const search = h("input", {
    type: "text",
    class: "chart-search-input",
    placeholder: "Cherche une main (ex. AJo)",
    autocomplete: "off",
    autocapitalize: "characters",
    spellcheck: false,
    enterkeyhint: "search",
    "aria-label": "Chercher une main",
    oninput: () => {
      const labels = parseHandQuery(search.value);
      if (!search.value.trim()) {
        searchMsg.textContent = "";
        return;
      }
      if (labels.length === 0) {
        searchMsg.textContent = "Tape deux hauteurs (A, K, Q, J, T, 9…2), puis « s » (même couleur) ou « o » (couleurs différentes). Ex. : AJo.";
        return;
      }
      searchMsg.textContent = "";
      grid.select(labels[0]!);
      showDetail(labels);
    },
    onkeydown: (e: KeyboardEvent) => {
      if (e.key === "Enter") (e.target as HTMLInputElement).blur();
    },
  }) as HTMLInputElement;

  /* --- Légende --- */
  const legendRow = (color: string, label: string, combos: number, dim = false) =>
    h("div", { class: ["chart-legend-row", dim && "is-fold"] },
      h("span", { class: "chart-swatch", style: { background: color } }),
      h("span", { class: "chart-legend-label" }, label),
      h("span", { class: "chart-legend-val" }, h("strong", null, pctShort(combos / TOTAL_COMBOS)),
        h("span", { class: "small muted" }, ` · ${combos.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} combos`)));
  const legend = h("div", { class: "chart-legend" },
    m.actions.map((a) => legendRow(a.color, a.label, m.combosByAction.get(a.key) ?? 0)),
    legendRow(m.foldColor, "Passer (fold)", TOTAL_COMBOS - m.played, true),
    h("p", { class: "small muted chart-legend-note" },
      "Le pourcentage compte les combinaisons : sur 1 326 mains possibles, combien tu en joues. ",
      "Une case à plusieurs couleurs est mixte : elle compte au prorata."),
  );

  root.append(
    h("section", { class: "panel chart-grid-panel" },
      h("label", { class: "chart-search" }, h("span", { class: "chart-search-icon", "aria-hidden": "true" }, "🔍"), search),
      searchMsg,
      grid.el,
      h("div", { class: "chart-axis small muted" },
        h("span", null, "↗ assorties (s)"), h("span", null, "↘ paires"), h("span", null, "↙ dépareillées (o)")),
      detail),
    h("section", { class: "panel" }, h("h2", { class: "panel-title" }, "Légende"), legend),
    h("details", { class: "panel chart-howto" },
      h("summary", { class: "panel-title" }, "Comment lire la grille ?"),
      h("ul", { class: "chart-howto-list" },
        h("li", null, "Chaque case est une main de départ. L'", h("strong", null, "as"), " est en haut à gauche, le ", h("strong", null, "deux"), " en bas à droite."),
        h("li", null, h("strong", null, "Sur la diagonale"), " : les paires (AA, KK… 22)."),
        h("li", null, h("strong", null, "Au-dessus"), " : les mains assorties, notées « s » (AKs = as et roi de la même couleur)."),
        h("li", null, h("strong", null, "En dessous"), " : les mains dépareillées, notées « o » (AKo = couleurs différentes)."),
        h("li", null, "La couleur dit quoi faire. Une case grise : tu passes (tu jettes ta main). Une case à bandes : tu mélanges plusieurs actions, chaque bande est proportionnelle à sa fréquence."),
        h("li", null, "Une assortie existe en 4 versions, une paire en 6, une dépareillée en 12 : c'est pour ça que les dépareillées pèsent plus lourd dans le pourcentage."))),
  );

  /* --- Autres tableaux du même groupe --- */
  const siblings = PREFLOP_CHARTS.filter((c) => c.group === chart.group);
  if (siblings.length > 1) {
    root.append(
      h("section", { class: "panel" },
        h("h2", { class: "panel-title" }, "Même situation, autre place"),
        h("div", { class: "chart-siblings" },
          siblings.map((c) =>
            h("a", {
              class: ["chart-chip", c.id === chart.id && "active"],
              href: `#/charts/${encodeURIComponent(c.id)}`,
              "aria-current": c.id === chart.id ? "page" : undefined,
            }, c.villain ? `${c.hero} vs ${c.villain}` : c.hero)))),
    );
  }

  root.append(
    h("div", { class: "stack" },
      h("a", { class: "btn btn-primary btn-block", href: "#/train/preflop" }, "🎯 Teste-toi : quelle main jouer ?"),
      h("a", { class: "btn btn-ghost btn-block", href: "#/charts" }, "‹ Tous les tableaux")),
  );

  showDetail([]);
}

function renderNotFound(root: HTMLElement, id: string): void {
  root.append(
    h("div", { class: "panel" },
      h("h2", { class: "panel-title" }, "Tableau introuvable"),
      h("p", null, `Le tableau « ${id} » n'existe pas (ou plus).`),
      h("a", { class: "btn btn-primary btn-block lrn-abtn", href: "#/charts" }, "Voir tous les tableaux")),
  );
}

export const screen: Screen = {
  id: "charts",
  title: "Tableaux préflop",
  render(root, ctx) {
    const stopSpacing = frenchSpacing(root);
    const id = ctx.params[0];
    if (!id) {
      renderList(root);
      return stopSpacing;
    }
    const chart = PREFLOP_CHARTS.find((c) => c.id === id);
    if (!chart) {
      ctx.setTitle("Tableau introuvable");
      renderNotFound(root, id);
      return stopSpacing;
    }
    renderChart(root, chart, ctx.setTitle);
    return stopSpacing;
  },
};
