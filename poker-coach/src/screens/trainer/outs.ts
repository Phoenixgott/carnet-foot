/** Exercice « Compter les outs » (interface). */
import { cardEl, cardRow } from "../../ui/card-view";
import { h, richText } from "../../ui/dom";
import { OUTS_RULE, type OutsQuestion, makeOutsQuestion } from "./outs-logic";
import { runSeries } from "./runner";

export function renderOuts(root: HTMLElement): void {
  runSeries<OutsQuestion>(root, {
    id: "outs",
    next: (rng) => makeOutsQuestion(rng),
    scene: (q) =>
      h(
        "div",
        { class: "tr-scene" },
        h("div", { class: "tr-label" }, q.street === "flop" ? "Le flop" : "Le tableau (turn)"),
        h("div", { class: "tr-cards" }, cardRow(q.board, "md")),
        h("div", { class: "tr-label" }, "Ta main"),
        h("div", { class: "tr-cards" }, cardRow(q.hole, "lg")),
      ),
    prompt: () => "Combien as-tu d'outs ?",
    hint: () => h("p", { class: "callout callout-info small" }, richText(OUTS_RULE)),
    after: (q) =>
      q.counted.groups.length === 0
        ? null
        : h(
            "section",
            { class: "panel" },
            h("div", { class: "panel-title" }, "Tes outs"),
            q.counted.groups.map((g) =>
              h("div", { class: "tr-outs-group" }, h("div", { class: "small muted" }, `${g.label} (${g.cards.length})`), h("div", { class: "tr-outs-cards" }, g.cards.map((c) => cardEl(c, "sm")))),
            ),
          ),
  });
}
