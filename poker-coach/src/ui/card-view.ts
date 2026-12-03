/** Affichage des cartes — CONTRAT PARTAGÉ. */
import { type Card, cardLabel, isRed, rankOf, suitOf, RANK_LABELS_FR, SUIT_SYMBOLS, SUIT_NAMES_FR, RANK_NAMES_FR } from "../core/cards";
import { h } from "./dom";

export type CardSize = "sm" | "md" | "lg";

/** Une carte face visible. */
export function cardEl(c: Card, size: CardSize = "md"): HTMLElement {
  return h(
    "span",
    {
      class: ["pcard", `pcard-${size}`, isRed(c) ? "red" : "black", `suit-${suitOf(c)}`],
      "aria-label": `${RANK_NAMES_FR[rankOf(c)]} de ${SUIT_NAMES_FR[suitOf(c)]}`,
      title: cardLabel(c),
    },
    h("span", { class: "pcard-rank" }, RANK_LABELS_FR[rankOf(c)]!),
    h("span", { class: "pcard-suit" }, SUIT_SYMBOLS[suitOf(c)]!),
  );
}

/** Dos de carte (carte cachée). */
export function cardBack(size: CardSize = "md"): HTMLElement {
  return h("span", { class: ["pcard", `pcard-${size}`, "back"], "aria-label": "carte cachée" });
}

/** Emplacement vide (carte à choisir). */
export function cardSlot(size: CardSize = "md", label = "?"): HTMLElement {
  return h("span", { class: ["pcard", `pcard-${size}`, "slot"] }, label);
}

/** Rangée de cartes. */
export function cardRow(cards: readonly Card[], size: CardSize = "md"): HTMLElement {
  return h("span", { class: "pcard-row" }, cards.map((c) => cardEl(c, size)));
}
