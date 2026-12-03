/** Écran « Lexique » — propriétaire : agent F (écrans d'apprentissage). (Version provisoire, à remplacer.) */
import { h } from "../ui/dom";
import type { Screen } from "../ui/screen";

export const screen: Screen = {
  id: "glossary",
  title: "Lexique",
  render(root) {
    root.appendChild(h("div", { class: "panel" }, "Écran en construction."));
  },
};
