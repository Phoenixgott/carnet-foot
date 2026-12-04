/** Exercice « Cote du pot » (interface). */
import { h } from "../../ui/dom";
import { frPct } from "./logic-common";
import { type PotOddsQuestion, makePotOddsQuestion } from "./potodds-logic";
import { runSeries } from "./runner";

function amount(label: string, value: string, tone = ""): HTMLElement {
  return h("div", { class: ["tr-amount", tone] }, h("div", { class: "tr-amount-value" }, value), h("div", { class: "tr-amount-label" }, label));
}

export function renderPotOdds(root: HTMLElement): void {
  runSeries<PotOddsQuestion>(root, {
    id: "potodds",
    next: (rng) => makePotOddsQuestion(rng),
    scene: (q) => {
      const info = q.info;
      return h(
        "div",
        { class: "tr-scene" },
        h("div", { class: "grid-2" }, amount("Pot avant la mise", `${q.pot} €`), amount("L'adversaire mise", `${q.bet} €`, "tr-amount-bet")),
        info?.type === "equity"
          ? h("p", { class: "tr-info" }, "Tu estimes ton équité (tes chances de gagner le pot) à ", h("strong", null, frPct(info.equity, 0)), ".")
          : info?.type === "outs"
            ? h(
                "p",
                { class: "tr-info" },
                info.street === "turn" ? "On est au turn (une carte à venir). " : "On est au flop et l'adversaire est à tapis (deux cartes à venir). ",
                "Tu as un ",
                h("strong", null, info.draw.name),
                ` : ${info.draw.outs} outs. Si tu touches, tu gagnes ; sinon tu perds.`,
              )
            : h("p", { class: "tr-info muted small" }, "Pour suivre, tu dois payer la mise de l'adversaire."),
      );
    },
    prompt: (q) => (q.kind === "need" ? "Quelle équité minimale te faut-il pour suivre ?" : "Suivre ou se coucher ?"),
    hint: (q) =>
      q.kind === "need"
        ? h("p", { class: "muted small center" }, "Équité nécessaire = ce que tu paies ÷ le pot final (ta mise comprise).")
        : null,
  });
}
