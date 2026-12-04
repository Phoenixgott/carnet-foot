/** Outil « Outs » de l'écran Calculs (propriétaire : agent G). */
import { type Card } from "../core/cards";
import { HAND_CATEGORY } from "../core/evaluator";
import { type OutsResult, findOuts, hitProbability, ruleOf2And4 } from "../core/odds";
import { load, save } from "../data/storage";
import { h, mount } from "../ui/dom";
import { pct } from "../ui/components";
import { cardRow } from "../ui/card-view";
import { type CalcTool, cardsField, explain, randomCards } from "./calc-common";

interface OutsState {
  hand: Card[];
  board: Card[];
  withPair: boolean;
}
const STORE_KEY = "calc.outs";

/** Une phrase par catégorie d'amélioration. */
const GROUP_TEXT: Record<number, string> = {
  1: "te donnent une paire avec une de tes cartes. Attention : une simple paire ne suffit souvent pas pour gagner.",
  2: "te donnent une double paire.",
  3: "te donnent un brelan.",
  4: "complètent ta quinte (5 cartes qui se suivent).",
  5: "complètent ta couleur (5 cartes de la même couleur).",
  6: "te donnent un full.",
  7: "te donnent un carré.",
  8: "te donnent une quinte flush.",
};

export function outsTool(): CalcTool {
  const raw = load<Partial<OutsState>>(STORE_KEY, {});
  const st: OutsState = {
    hand: Array.isArray(raw.hand) ? raw.hand.slice(0, 2) : [],
    board: Array.isArray(raw.board) && (raw.board.length === 3 || raw.board.length === 4) ? raw.board : [],
    withPair: raw.withPair ?? true,
  };
  const root = h("div", { class: "calc-tool calc-outs" });
  const out = h("div", { "aria-live": "polite" });

  const handField = cardsField({ title: "Ta main", slots: 2, size: "lg", get: () => st.hand, set: (c) => { st.hand = c; update(); }, used: () => st.board });
  const boardField = cardsField({
    title: "Tableau : flop ou turn",
    slots: 4,
    counts: [3, 4],
    get: () => st.board,
    set: (c) => { st.board = c; update(); },
    used: () => st.hand,
    hint: "3 cartes (flop) ou 4 cartes (turn). Les cartes grisées sont déjà utilisées.",
  });
  const randomBtn = h(
    "button",
    {
      type: "button",
      class: "calc-chip",
      onclick: () => {
        const cards = randomCards(5 + (Math.random() < 0.3 ? 1 : 0), []);
        st.hand = cards.slice(0, 2);
        st.board = cards.slice(2);
        handField.refresh();
        boardField.refresh();
        update();
      },
    },
    "Tirer une situation au hasard",
  );

  function probRow(label: string, outs: number, unseen: number, toCome: 1 | 2): HTMLElement {
    const exact = hitProbability(outs, unseen, toCome);
    const rule = ruleOf2And4(outs, toCome);
    return h(
      "tr",
      null,
      h("th", { scope: "row" }, label),
      h("td", null, h("strong", null, pct(exact))),
      h("td", null, `${outs} × ${toCome === 1 ? 2 : 4} = ${pct(rule, 0)}`),
    );
  }

  function draw(r: OutsResult): void {
    const pairGroup = r.groups.find((g) => g.category === HAND_CATEGORY.PAIR);
    const groups = st.withPair ? r.groups : r.groups.filter((g) => g.category !== HAND_CATEGORY.PAIR);
    const n = groups.reduce((s, g) => s + g.cards.length, 0);
    const unseen = 52 - 2 - st.board.length;
    const onFlop = st.board.length === 3;
    const pairToggle = pairGroup
      ? h(
          "label",
          { class: "calc-check" },
          h("input", { type: "checkbox", checked: st.withPair, onchange: (e: Event) => { st.withPair = (e.target as HTMLInputElement).checked; update(); } }),
          `Compter les ${pairGroup.cards.length} cartes qui ne donnent qu'une paire`,
        )
      : null;

    mount(
      out,
      h(
        "section",
        { class: "panel" },
        h("h2", { class: "panel-title" }, "Ta main actuelle"),
        h("div", { class: "calc-current" }, r.currentLabel),
        explain(onFlop ? "Au flop : 47 cartes inconnues, il reste la turn et la river à venir." : "À la turn : 46 cartes inconnues, il reste la river à venir."),
      ),
      h(
        "section",
        { class: "panel" },
        h("h2", { class: "panel-title" }, `${n} out${n > 1 ? "s" : ""}`),
        explain("Un out est une carte encore dans le paquet qui améliore ta main d'une catégorie (par exemple d'une paire à un brelan) grâce à tes cartes."),
        groups.length === 0
          ? h("div", { class: "callout callout-info" }, "Aucune carte n'améliore la catégorie de ta main. Si tu mènes déjà, tant mieux ; sinon, il faudra souvent laisser tomber.")
          : groups.map((g) =>
              h(
                "div",
                { class: "calc-group" },
                h("div", { class: "calc-group-head" }, h("strong", null, g.label), h("span", { class: "badge" }, `${g.cards.length} carte${g.cards.length > 1 ? "s" : ""}`)),
                cardRow(g.cards, "sm"),
                h("p", { class: "muted small" }, `Ces cartes ${GROUP_TEXT[g.category] ?? "améliorent ta main."}`),
              ),
            ),
        pairToggle,
      ),
      n > 0
        ? h(
            "section",
            { class: "panel" },
            h("h2", { class: "panel-title" }, "Chances de toucher"),
            h(
              "table",
              { class: "calc-table" },
              h("thead", null, h("tr", null, h("th", null, ""), h("th", null, "Exact"), h("th", null, `Règle des ${onFlop ? "2 et 4" : "2"}`))),
              h(
                "tbody",
                null,
                onFlop ? probRow("D'ici la turn", n, unseen, 1) : probRow("À la river", n, unseen, 1),
                onFlop ? probRow("D'ici la river", n, unseen, 2) : null,
              ),
            ),
            explain(
              onFlop
                ? `Avec ${n} outs, tu touches ${pct(hitProbability(n, unseen, 2))} du temps si tu vois la turn ET la river (par exemple à tapis), mais seulement ${pct(hitProbability(n, unseen, 1))} pour la turn seule.`
                : `Avec ${n} outs, tu touches ${pct(hitProbability(n, unseen, 1))} du temps à la river.`,
            ),
            h(
              "p",
              { class: "muted small" },
              "La règle des 2 et 4 est un calcul de tête : outs × 2 % pour une carte à venir, outs × 4 % pour deux. Elle surestime un peu au-delà de 8 outs. ",
              "Ce calcul ne connaît pas la main adverse : certains outs peuvent aussi l'aider (couleur ou quinte plus forte).",
            ),
          )
        : null,
    );
  }

  function update(): void {
    save(STORE_KEY, st);
    if (st.hand.length !== 2 || (st.board.length !== 3 && st.board.length !== 4)) {
      mount(out, h("p", { class: "muted small center" }, "Choisis tes 2 cartes et un flop (3 cartes) ou une turn (4 cartes)."));
      return;
    }
    try {
      draw(findOuts([st.hand[0]!, st.hand[1]!], st.board));
    } catch (e) {
      mount(out, h("div", { class: "callout callout-danger" }, e instanceof Error ? e.message : String(e)));
    }
  }

  mount(
    root,
    h(
      "section",
      { class: "panel" },
      h("h2", { class: "panel-title" }, "Ta main et le tableau"),
      h("div", { class: "calc-labeled" }, h("div", { class: "calc-label" }, "Ta main"), handField.el),
      h("div", { class: "calc-labeled" }, h("div", { class: "calc-label" }, "Flop (+ turn)"), boardField.el),
      randomBtn,
    ),
    out,
  );
  update();
  return { el: root };
}
