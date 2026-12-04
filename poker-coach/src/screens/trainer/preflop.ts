/** Exercice « Mains de départ » (interface). */
import { POSITION_NAMES_FR, type PreflopChart } from "../../core/types";
import { PREFLOP_CHARTS } from "../../data/charts";
import { load, save } from "../../data/storage";
import { cardRow } from "../../ui/card-view";
import { segmented } from "../../ui/components";
import { h } from "../../ui/dom";
import { handGrid } from "../../ui/hand-grid";
import { type Mistakes, updateMistakes } from "./logic-common";
import { FOLD, type PreflopQuestion, cellFreqs, makePreflopQuestion, mistakeKey, preflopGroups } from "./preflop-logic";
import { MISTAKES_KEY, runSeries } from "./runner";

const GROUP_KEY = "trainer.preflop.group";
const FOLD_COLOR = "#2b3832";

function colorOf(chart: PreflopChart, key: string): string {
  if (key === FOLD) return FOLD_COLOR;
  return chart.actions.find((a) => a.key === key)?.color ?? "#777";
}

function background(chart: PreflopChart, label: string): string | undefined {
  const freqs = cellFreqs(chart, chart.hands[label]);
  if (freqs.length === 1) return freqs[0]![0] === FOLD ? undefined : colorOf(chart, freqs[0]![0]);
  let acc = 0;
  const stops = freqs.map(([k, f]) => {
    const from = acc * 100;
    acc += f;
    return `${colorOf(chart, k)} ${from}% ${acc * 100}%`;
  });
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

export function renderPreflop(root: HTMLElement): void {
  const groups = preflopGroups(PREFLOP_CHARTS);
  if (groups.length === 0) {
    root.append(h("section", { class: "panel" }, "Les tableaux préflop ne sont pas encore disponibles."));
    return;
  }
  let groupName = load<string>(GROUP_KEY, groups[0]!.group);
  if (!groups.some((g) => g.group === groupName)) groupName = groups[0]!.group;
  const current = () => groups.find((g) => g.group === groupName)!;

  const series = runSeries<PreflopQuestion>(root, {
    id: "preflop",
    settings: () =>
      h(
        "details",
        { class: "tr-settings" },
        h("summary", null, `Tableaux : ${current().short}`),
        h("p", { class: "muted small" }, "Choisis les situations sur lesquelles tu veux t'entraîner :"),
        segmented(
          groups.map((g) => ({ value: g.group, label: g.short })),
          groupName,
          (v) => {
            groupName = v;
            save(GROUP_KEY, v);
            series.restart();
          },
        ),
      ),
    next: (rng) => makePreflopQuestion(current().charts, rng, load<Mistakes>(MISTAKES_KEY, {})),
    scene: (q) =>
      h(
        "div",
        { class: "tr-scene" },
        h("div", { class: "muted small" }, q.chart.group),
        h("div", { class: "tr-situation" }, q.chart.title),
        h(
          "div",
          { class: "small" },
          "Ta position : ",
          h("strong", null, POSITION_NAMES_FR[q.chart.hero]),
          q.chart.villain ? [" · relance de ", h("strong", null, POSITION_NAMES_FR[q.chart.villain])] : null,
        ),
        h("div", { class: "tr-cards" }, cardRow(q.cards, "lg")),
        h("div", { class: "tr-hand-class" }, `Ta main : ${q.hand}`),
      ),
    prompt: () => "Que fais-tu ?",
    layout: () => "stack",
    onAnswer: (q, ok) => {
      const key = mistakeKey(q.chart.id, q.hand);
      save(MISTAKES_KEY, updateMistakes(load<Mistakes>(MISTAKES_KEY, {}), key, ok));
    },
    after: (q) => {
      const grid = handGrid({
        cell: (label) => ({ background: background(q.chart, label), className: label === q.hand ? "tr-hg-target" : undefined }),
        selected: q.hand,
        mini: false,
        ariaLabel: `Tableau ${q.chart.title}`,
      });
      return h(
        "section",
        { class: "panel" },
        h("div", { class: "panel-title" }, "La case dans le tableau"),
        h(
          "div",
          { class: "tr-legend" },
          q.chart.actions.map((a) => h("span", { class: "tr-legend-item" }, h("span", { class: "tr-swatch", style: { background: a.color } }), a.label)),
          h("span", { class: "tr-legend-item" }, h("span", { class: "tr-swatch", style: { background: FOLD_COLOR } }), "Passer"),
        ),
        grid.el,
        h("a", { class: "btn btn-ghost btn-block tr-link-btn", href: `#/charts/${encodeURIComponent(q.chart.id)}` }, "Voir le tableau complet ›"),
      );
    },
  });
}
