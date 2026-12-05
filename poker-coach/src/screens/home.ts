/** Accueil — propriétaire : le chef. Astuce du jour + accès rapides. */
import { h, mount, richText } from "../ui/dom";
import type { Screen } from "../ui/screen";
import { TIPS } from "../data/tips";
import { LESSON_CATEGORIES } from "../data/lessons";

function tile(href: string, icon: string, title: string, sub: string, n?: number): HTMLElement {
  return h("a", { class: "tile", href }, h("span", { class: "tile-icon" }, icon), h("span", { class: "tile-title" }, n ? `${n}. ${title}` : title), h("span", { class: "tile-sub" }, sub));
}

/** Astuce du jour : change chaque jour, même ordre pour tout le monde. */
function tipOfDay(offset = 0) {
  const day = Math.floor(Date.now() / 86_400_000);
  return TIPS.length ? TIPS[(((day + offset) % TIPS.length) + TIPS.length) % TIPS.length]! : null;
}

export const screen: Screen = {
  id: "home",
  title: "Poker Coach",
  tab: true,
  render(root) {
    let offset = 0;
    const tipBox = h("div");
    const drawTip = () => {
      const tip = tipOfDay(offset);
      const cat = tip && LESSON_CATEGORIES.find((c) => c.id === tip.category);
      mount(
        tipBox,
        tip ? h("p", { style: "font-size:1.1rem;margin:0" }, richText(tip.text)) : h("p", { class: "muted" }, "Pas encore d'astuce."),
        cat ? h("div", { class: "small muted", style: "margin-top:6px" }, `${cat.icon} ${cat.label}`) : null,
      );
    };
    drawTip();
    root.append(
      h("section", { class: "panel" },
        h("h2", { class: "panel-title" }, "💡 Astuce du jour"),
        tipBox,
        h("div", { class: "row", style: "margin-top:10px" },
          h("button", { class: "btn btn-ghost", type: "button", onclick: () => { offset++; drawTip(); } }, "Une autre astuce ›"))),
      h("a", { class: "tile hand-home-tile", href: "#/main" }, h("span", { class: "tile-icon" }, "🂡"), h("span", { class: "tile-title" }, "Main par main"), h("span", { class: "tile-sub" }, "Tes 2 cartes, puis flop, turn, river : tes chances en % et l'avis à chaque étape")),
      h("div", { style: "height:14px" }),
      h("h2", null, "Par où commencer ?"),
      h("div", { class: "tiles" },
        tile("#/lessons", "📖", "Apprendre", "Leçons courtes, des bases aux tournois", 1),
        tile("#/charts", "🟥", "Mains de départ", "Quelles mains jouer selon ta place", 2),
        tile("#/train", "🎯", "S'entraîner", "Quiz et exercices pour progresser", 3),
        tile("#/calc", "🧮", "Calculs", "Équité, cotes du pot, outs", 4),
        tile("#/table", "🃏", "Table d'entraînement", "Joue contre l'ordinateur, sans argent"),
        tile("#/pushfold", "⚡", "Tapis ou passe", "Tournois : jouer avec peu de jetons"),
        tile("#/bankroll", "💰", "Ma bankroll", "Sessions, résultats, limites"),
      ),
      h("div", { style: "height:14px" }),
      h("div", { class: "callout callout-warning small" },
        h("strong", null, "Hors des tables uniquement. "),
        "Utiliser un outil d'aide pendant une partie en cours est interdit sur Unibet comme sur les autres salles (fermeture du compte, gains saisis). Prépare-toi ici, puis joue avec ta tête. ",
        h("a", { href: "#/about" }, "Pourquoi ?")),
      h("div", { class: "callout callout-info small" },
        "Aucune méthode ne garantit de gagner au poker. 18+. Besoin d'aide : Joueurs Info Service, 09 74 75 13 13. ",
        h("a", { href: "#/responsible" }, "Jeu responsable")),
    );
  },
};
