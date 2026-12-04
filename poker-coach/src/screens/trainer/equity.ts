/** Exercice « Estimer l'équité » (interface). */
import { cardRow } from "../../ui/card-view";
import { pct, progressBar } from "../../ui/components";
import { h } from "../../ui/dom";
import { type EquityQuestion, makeEquityQuestion } from "./equity-logic";
import { runSeries } from "./runner";

export function renderEquity(root: HTMLElement): void {
  runSeries<EquityQuestion>(root, {
    id: "equity",
    next: (rng) => makeEquityQuestion(rng),
    scene: (q) =>
      h(
        "div",
        { class: "tr-scene" },
        h("div", { class: "tr-label" }, q.street === "preflop" ? "Avant le flop, les deux joueurs sont à tapis" : "Au flop, les deux joueurs sont à tapis"),
        h(
          "div",
          { class: "tr-duel" },
          h("div", { class: "tr-duel-side" }, h("div", { class: "tr-label" }, "Toi"), cardRow(q.hero, "lg")),
          h("div", { class: "tr-vs" }, "contre"),
          h("div", { class: "tr-duel-side" }, h("div", { class: "tr-label" }, "Adversaire"), cardRow(q.villain, "lg")),
        ),
        q.board.length > 0 ? h("div", { class: "tr-board" }, h("div", { class: "tr-label" }, "Flop"), cardRow(q.board, "md")) : null,
      ),
    prompt: () => "Quelle est ton équité (ta part du pot en moyenne) ?",
    after: (q) =>
      h(
        "section",
        { class: "panel" },
        h("div", { class: "tr-eq-row" }, h("span", null, "Toi"), h("strong", null, pct(q.heroEquity))),
        progressBar(q.heroEquity, "good"),
        h("div", { class: "tr-eq-row" }, h("span", null, "Adversaire"), h("strong", null, pct(1 - q.heroEquity))),
        progressBar(1 - q.heroEquity, "bad"),
      ),
  });
}
