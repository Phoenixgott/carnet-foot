/** Écran « Calculs » — propriétaire : agent G (écran calculateur). (Version provisoire, à remplacer.) */
import { h } from "../ui/dom";
import type { Screen } from "../ui/screen";

export const screen: Screen = {
  id: "calc",
  title: "Calculs",
  tab: true,
  render(root) {
    root.appendChild(h("div", { class: "panel" }, "Écran en construction."));
  },
};
