/** Écran « Jeu responsable » — propriétaire : agent E (bankroll et jeu responsable). (Version provisoire, à remplacer.) */
import { h } from "../ui/dom";
import type { Screen } from "../ui/screen";

export const screen: Screen = {
  id: "responsible",
  title: "Jeu responsable",
  render(root) {
    root.appendChild(h("div", { class: "panel" }, "Écran en construction."));
  },
};
