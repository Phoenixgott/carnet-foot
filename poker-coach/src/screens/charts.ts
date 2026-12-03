/** Écran « Tableaux préflop » — propriétaire : agent F (écrans d'apprentissage). (Version provisoire, à remplacer.) */
import { h } from "../ui/dom";
import type { Screen } from "../ui/screen";

export const screen: Screen = {
  id: "charts",
  title: "Tableaux préflop",
  render(root) {
    root.appendChild(h("div", { class: "panel" }, "Écran en construction."));
  },
};
