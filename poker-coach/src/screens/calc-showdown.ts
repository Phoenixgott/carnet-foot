/** Outil « Qui gagne ? » de l'écran Calculs (propriétaire : agent G). */
import { type Card } from "../core/cards";
import { bestFive, describeScore, evaluate } from "../core/evaluator";
import { load, save } from "../data/storage";
import { h, mount } from "../ui/dom";
import { cardEl } from "../ui/card-view";
import { type CalcTool, cardsField, explain, randomCards } from "./calc-common";

interface ShowState {
  board: Card[];
  hands: Card[][];
}
const STORE_KEY = "calc.showdown";
const MIN_HANDS = 2;
const MAX_HANDS = 6;

export function showdownTool(): CalcTool {
  const raw = load<Partial<ShowState>>(STORE_KEY, {});
  const st: ShowState = {
    board: Array.isArray(raw.board) ? raw.board.slice(0, 5) : [],
    hands: Array.isArray(raw.hands) && raw.hands.length >= MIN_HANDS ? raw.hands.slice(0, MAX_HANDS).map((x) => (Array.isArray(x) ? x.slice(0, 2) : [])) : [[], []],
  };
  const root = h("div", { class: "calc-tool calc-show" });
  const handsHost = h("div", { class: "calc-show-hands" });
  const out = h("div", { "aria-live": "polite" });

  const used = (exclude: Card[]): Card[] => [...st.board, ...st.hands.flat()].filter((c) => !exclude.includes(c));

  const boardField = cardsField({
    title: "Tableau (5 cartes)",
    slots: 5,
    get: () => st.board,
    set: (c) => { st.board = c; update(); },
    used: () => used(st.board),
  });

  const addBtn = h("button", { type: "button", class: "btn btn-secondary btn-block", onclick: () => { if (st.hands.length < MAX_HANDS) { st.hands.push([]); drawHands(); update(); } } }, "+ Ajouter une main");

  function drawHands(): void {
    handsHost.replaceChildren(
      ...st.hands.map((hand, i) => {
        const f = cardsField({
          title: `Main du joueur ${i + 1}`,
          slots: 2,
          get: () => st.hands[i]!,
          set: (c) => { st.hands[i] = c; update(); },
          used: () => used(hand),
        });
        return h(
          "div",
          { class: "calc-show-hand" },
          h("span", { class: "calc-show-name" }, `Joueur ${i + 1}`),
          f.el,
          st.hands.length > MIN_HANDS
            ? h("button", { type: "button", class: "calc-chip calc-chip-danger", "aria-label": `Retirer le joueur ${i + 1}`, onclick: () => { st.hands.splice(i, 1); drawHands(); update(); } }, "Retirer")
            : null,
        );
      }),
    );
    addBtn.disabled = st.hands.length >= MAX_HANDS;
    addBtn.textContent = st.hands.length >= MAX_HANDS ? "6 mains au maximum" : "+ Ajouter une main";
  }

  const randomBtn = h(
    "button",
    {
      type: "button",
      class: "calc-chip",
      onclick: () => {
        const cards = randomCards(5 + 2 * st.hands.length, []);
        st.board = cards.slice(0, 5);
        st.hands = st.hands.map((_, i) => cards.slice(5 + 2 * i, 7 + 2 * i));
        boardField.refresh();
        drawHands();
        update();
      },
    },
    "Distribuer au hasard",
  );

  const unusedOf = (p: { hand: Card[]; best: Card[] }): Card[] => p.hand.filter((c) => !p.best.includes(c));

  function update(): void {
    save(STORE_KEY, st);
    if (st.board.length !== 5) {
      mount(out, h("p", { class: "muted small center" }, "Choisis les 5 cartes du tableau, puis les mains des joueurs."));
      return;
    }
    const players = st.hands.map((hand, i) => ({ i, hand })).filter((p) => p.hand.length === 2);
    if (players.length < 2) {
      mount(out, h("p", { class: "muted small center" }, "Choisis au moins deux mains complètes."));
      return;
    }
    const scored = players.map((p) => {
      const all = [...p.hand, ...st.board];
      const score = evaluate(all);
      return { ...p, score, best: bestFive(all), name: describeScore(score) };
    });
    const top = Math.max(...scored.map((p) => p.score));
    const winners = scored.filter((p) => p.score === top);
    // Même nom de main mais scores différents : on précise la carte de départage (kicker).
    const base = scored.map((p) => p.name);
    scored.forEach((p, i) => {
      if (!scored.some((q, j) => j !== i && base[j] === base[i] && q.score !== p.score)) return;
      p.name = describeScore(p.score, true);
      const same = scored.some((q, j) => j !== i && q.score !== p.score && describeScore(q.score, true) === p.name);
      if (same) p.name += " (départage aux cartes suivantes)";
    });
    const boardPlays = winners.length > 1 && winners.every((w) => w.best.every((c) => st.board.includes(c)));
    const skipped = st.hands.length - players.length;

    let headline: string;
    if (winners.length === 1) headline = `Le joueur ${winners[0]!.i + 1} gagne avec : ${winners[0]!.name.toLowerCase()}.`;
    else headline = `Partage entre les joueurs ${winners.map((w) => w.i + 1).join(", ").replace(/, (\d+)$/, " et $1")} : même main (${winners[0]!.name.toLowerCase()}).`;

    mount(
      out,
      h(
        "section",
        { class: "panel" },
        h("h2", { class: "panel-title" }, "Résultat"),
        h("div", { class: ["callout", winners.length === 1 ? "callout-tip" : "callout-info", "calc-sentence"] }, h("strong", null, headline)),
        boardPlays ? explain("Le tableau joue : les 5 cartes communes forment la meilleure main, les cartes privatives ne servent à rien. Le pot est partagé.") : null,
        scored.map((p) => {
          const win = p.score === top;
          return h(
            "div",
            { class: ["calc-show-res", win && "calc-show-win"] },
            h(
              "div",
              { class: "calc-show-res-head" },
              h("strong", null, `Joueur ${p.i + 1}`),
              win ? h("span", { class: "badge badge-good" }, winners.length > 1 ? "Partage" : "Gagnant") : h("span", { class: "badge" }, "Perd"),
            ),
            h("div", { class: "calc-show-desc" }, p.name),
            h(
              "div",
              { class: "calc-show-best", "aria-label": "Meilleure combinaison de 5 cartes" },
              p.best.map((c) => {
                const el = cardEl(c, "sm");
                if (p.hand.includes(c)) el.classList.add("calc-from-hand");
                return el;
              }),
              unusedOf(p).length
                ? h("span", { class: "calc-show-unused" }, h("span", { class: "muted small" }, unusedOf(p).length > 1 ? "non utilisées :" : "non utilisée :"), unusedOf(p).map((c) => {
                    const el = cardEl(c, "sm");
                    el.classList.add("calc-unused");
                    return el;
                  }))
                : null,
            ),
          );
        }),
        explain("On garde les 5 meilleures cartes parmi les 7 (2 en main + 5 sur le tableau). Les cartes entourées d'or viennent de la main du joueur."),
        skipped > 0 ? h("p", { class: "muted small" }, `${skipped} main${skipped > 1 ? "s" : ""} incomplète${skipped > 1 ? "s" : ""} ignorée${skipped > 1 ? "s" : ""}.`) : null,
      ),
    );
  }

  mount(
    root,
    h(
      "section",
      { class: "panel" },
      h("h2", { class: "panel-title" }, "Tableau"),
      boardField.el,
      randomBtn,
    ),
    h("section", { class: "panel" }, h("h2", { class: "panel-title" }, "Mains des joueurs"), handsHost, addBtn),
    out,
  );
  drawHands();
  update();
  return { el: root };
}
