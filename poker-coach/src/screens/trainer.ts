/** Écran « Entraîner » — propriétaire : agent H (entraîneurs). (Version provisoire, à remplacer.) */
import { h } from "../ui/dom";
import type { Screen } from "../ui/screen";

export const screen: Screen = {
  id: "train",
  title: "Entraîner",
  tab: true,
  render(root) {
    root.appendChild(h("div", { class: "panel" }, "Écran en construction."));
  },
};
