/**
 * Écran « Calculs » — propriétaire : agent G.
 * Quatre outils d'étude (choix mémorisé dans storage "calc.tool") :
 *   Équité (calc-equity.ts), Cotes du pot (calc-potodds.ts), Outs (calc-outs.ts), Qui gagne ? (calc-showdown.ts).
 * Sélecteur de cartes : src/ui/card-picker.ts ; éditeur de range : calc-range.ts.
 */
import { load, save } from "../data/storage";
import { h } from "../ui/dom";
import { segmented } from "../ui/components";
import type { Screen } from "../ui/screen";
import type { CalcTool } from "./calc-common";
import { equityTool } from "./calc-equity";
import { potOddsTool } from "./calc-potodds";
import { outsTool } from "./calc-outs";
import { showdownTool } from "./calc-showdown";
import "./calculator.css";

type ToolId = "equity" | "pot" | "outs" | "showdown";

const TOOLS: { value: ToolId; label: string; intro: string; make: () => CalcTool }[] = [
  { value: "equity", label: "Équité", intro: "Quelle part du pot ta main gagne-t-elle en moyenne contre une main, une range ou plusieurs adversaires ?", make: equityTool },
  { value: "pot", label: "Cotes", intro: "Faut-il suivre une mise ? Compare le prix à payer avec tes chances de gagner.", make: potOddsTool },
  { value: "outs", label: "Outs", intro: "Quelles cartes améliorent ta main, et quelles sont tes chances de les toucher ?", make: outsTool },
  { value: "showdown", label: "Qui gagne ?", intro: "À l'abattage : quelle main l'emporte, et avec quelles 5 cartes ?", make: showdownTool },
];

export const screen: Screen = {
  id: "calc",
  title: "Calculs",
  tab: true,
  render(root) {
    let toolId = load<ToolId>("calc.tool", "equity");
    if (!TOOLS.some((t) => t.value === toolId)) toolId = "equity";
    let current: CalcTool | null = null;
    const intro = h("p", { class: "muted small calc-intro" });
    const host = h("div", { class: "calc-host" });

    const show = (id: ToolId) => {
      current?.dispose?.();
      const def = TOOLS.find((t) => t.value === id) ?? TOOLS[0]!;
      toolId = def.value;
      save("calc.tool", toolId);
      intro.textContent = def.intro;
      current = def.make();
      host.replaceChildren(current.el);
    };

    root.append(
      h(
        "div",
        { class: "calc-screen" },
        h("div", { class: "calc-tabs" }, segmented<ToolId>(TOOLS.map(({ value, label }) => ({ value, label })), toolId, (v) => { show(v); window.scrollTo({ top: 0 }); })),
        intro,
        host,
        h(
          "aside",
          { class: "calc-notice small" },
          h("strong", null, "Outil d'étude. "),
          "À utiliser hors des parties en cours : s'en servir pendant une partie en ligne est interdit par les salles (Unibet comprise) et c'est de la triche.",
        ),
      ),
    );
    show(toolId);
    return () => current?.dispose?.();
  },
};
