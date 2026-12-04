/** Exercice « Tapis ou passe » (interface). */
import { PUSHFOLD_CHARTS } from "../../data/pushfold";
import { cardRow } from "../../ui/card-view";
import { h } from "../../ui/dom";
import { frNum } from "./logic-common";
import { type PushFoldQuestion, makePushFoldQuestion, usablePushFoldCharts } from "./pushfold-logic";
import { runSeries } from "./runner";

export function pushFoldAvailable(): boolean {
  return usablePushFoldCharts(PUSHFOLD_CHARTS).length > 0;
}

export function renderPushFold(root: HTMLElement): void {
  if (!pushFoldAvailable()) {
    root.append(
      h(
        "section",
        { class: "panel center" },
        h("div", { class: "tr-soon-icon" }, "⏳"),
        h("h2", { class: "panel-title" }, "Bientôt disponible"),
        h("p", null, "Les tableaux « tapis ou passe » sont en préparation. Reviens bientôt pour t'entraîner\u00a0!"),
        h("a", { class: "btn btn-secondary btn-block tr-link-btn", href: "#/train" }, "Autres exercices"),
      ),
    );
    return;
  }
  runSeries<PushFoldQuestion>(root, {
    id: "pushfold",
    next: (rng) => makePushFoldQuestion(PUSHFOLD_CHARTS, rng),
    scene: (q) =>
      h(
        "div",
        { class: "tr-scene" },
        h("div", { class: "tr-situation" }, q.chart.title),
        h("p", { class: "muted small" }, q.chart.description),
        h("div", { class: "tr-stack" }, "Tapis effectif : ", h("strong", null, `${frNum(q.stack)} BB`)),
        h("div", { class: "tr-cards" }, cardRow(q.cards, "lg")),
        h("div", { class: "tr-hand-class" }, `Ta main : ${q.hand}`),
      ),
    prompt: (q) => (q.chart.role === "push" ? "Tout le monde a passé jusqu'à toi. Tapis ou passe ?" : "On fait tapis devant toi. Tu paies ou tu passes ?"),
    after: () => h("a", { class: "btn btn-ghost btn-block tr-link-btn", href: "#/pushfold" }, "Voir les tableaux tapis ou passe ›"),
  });
}
