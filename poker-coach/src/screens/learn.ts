/** Hub « Apprendre » — propriétaire : le chef. */
import { h } from "../ui/dom";
import type { Screen } from "../ui/screen";

function item(href: string, icon: string, title: string, sub: string): HTMLElement {
  return h("a", { class: "list-item", href }, h("span", { style: "font-size:1.8rem" }, icon), h("span", null, h("strong", null, title), h("br"), h("span", { class: "small muted" }, sub)), h("span", { class: "chev" }, "›"));
}

export const screen: Screen = {
  id: "learn",
  title: "Apprendre",
  tab: true,
  render(root) {
    root.append(
      h("div", { class: "list" },
        item("#/lessons", "📖", "Leçons", "Des bases aux concepts avancés, avec quiz"),
        item("#/charts", "🟥", "Tableaux préflop", "Quelles mains jouer, de quelle place"),
        item("#/pushfold", "⚡", "Tapis ou passe", "Tournois : quand faire tapis avec peu de jetons"),
        item("#/glossary", "🔤", "Lexique", "Tous les mots du poker expliqués"),
        item("#/about", "ℹ️", "Règles du jeu en ligne", "Ce qui est permis ou interdit sur Unibet"),
      ),
    );
  },
};
