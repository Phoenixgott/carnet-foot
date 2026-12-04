/** Exercice « Qui gagne ? » (interface). */
import type { Card } from "../../core/cards";
import { cardEl, cardRow } from "../../ui/card-view";
import { h } from "../../ui/dom";
import { runSeries } from "./runner";
import { type ShowdownQuestion, makeShowdownQuestion, playerName } from "./showdown-logic";

function fiveRow(cards: readonly Card[], used: readonly Card[]): HTMLElement {
  return h("span", { class: "pcard-row" }, cards.map((c) => h("span", { class: ["tr-c", used.includes(c) ? "tr-c-used" : "tr-c-off"] }, cardEl(c, "sm"))));
}

export function renderShowdown(root: HTMLElement): void {
  runSeries<ShowdownQuestion>(root, {
    id: "showdown",
    next: (rng) => makeShowdownQuestion(rng),
    scene: (q) =>
      h(
        "div",
        { class: "tr-scene" },
        h("div", { class: "tr-label" }, "Le tableau (5 cartes)"),
        h("div", { class: "tr-cards" }, cardRow(q.board, "md")),
        h(
          "div",
          { class: "tr-players" },
          q.hands.map((hand, i) => h("div", { class: "tr-player" }, h("div", { class: "tr-label" }, playerName(i)), cardRow(hand, "md"))),
        ),
      ),
    prompt: () => "Qui gagne le pot ?",
    layout: () => "grid",
    after: (q) =>
      h(
        "section",
        { class: "panel" },
        h("div", { class: "panel-title" }, "Les 5 meilleures cartes de chacun"),
        q.hands.map((hand, i) =>
          h(
            "div",
            { class: ["tr-sd-row", q.winners.includes(i) && "tr-sd-win"] },
            h("div", { class: "tr-sd-name" }, `${playerName(i)}${q.winners.includes(i) ? (q.winners.length > 1 ? " · partage" : " · gagne") : ""}`),
            h("div", { class: "small" }, q.names[i]),
            h("div", { class: "tr-sd-cards" }, fiveRow([...hand, ...q.board], q.best[i]!)),
          ),
        ),
        h("p", { class: "muted small" }, "Les cartes pâles ne comptent pas : seule la meilleure combinaison de 5 cartes compte."),
      ),
  });
}
