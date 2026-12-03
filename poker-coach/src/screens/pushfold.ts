/** Écran « Tapis ou passe » — propriétaire : agent I (push/fold). (Version provisoire, à remplacer.) */
import { h } from "../ui/dom";
import type { Screen } from "../ui/screen";

export const screen: Screen = {
  id: "pushfold",
  title: "Tapis ou passe",
  render(root) {
    root.appendChild(h("div", { class: "panel" }, "Écran en construction."));
  },
};
