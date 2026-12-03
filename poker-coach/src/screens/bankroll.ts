/** Écran « Bankroll » — propriétaire : agent E (bankroll et jeu responsable). (Version provisoire, à remplacer.) */
import { h } from "../ui/dom";
import type { Screen } from "../ui/screen";

export const screen: Screen = {
  id: "bankroll",
  title: "Bankroll",
  tab: true,
  render(root) {
    root.appendChild(h("div", { class: "panel" }, "Écran en construction."));
  },
};
