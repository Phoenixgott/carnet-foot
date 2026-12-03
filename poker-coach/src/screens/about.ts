/** « À propos et règles » — propriétaire : le chef. */
import { h } from "../ui/dom";
import type { Screen } from "../ui/screen";
import { button } from "../ui/components";
import { remove } from "../data/storage";

export const screen: Screen = {
  id: "about",
  title: "À propos et règles",
  render(root) {
    root.append(
      h("section", { class: "panel" },
        h("h2", { class: "panel-title" }, "Pourquoi l'app ne joue pas à ta place"),
        h("p", null, "Les conditions des salles de poker en ligne, dont Unibet, interdisent les robots (bots) et les logiciels d'aide en temps réel (qui conseillent une action pendant un coup). Les salles les détectent : le compte est fermé et les gains peuvent être saisis. C'est aussi tricher contre les autres joueurs."),
        h("p", null, "Poker Coach est donc un outil d'", h("strong", null, "entraînement hors des tables"), " : tu apprends, tu t'exerces, tu analyses tes sessions après coup. C'est comme ça que les bons joueurs progressent vraiment."),
      ),
      h("section", { class: "panel" },
        h("h2", { class: "panel-title" }, "Ce qui est permis"),
        h("ul", null,
          h("li", null, "Étudier des tableaux de mains, des leçons, des calculs… avant ou après ta session."),
          h("li", null, "Revoir tes mains après la partie et noter tes résultats."),
          h("li", null, "Utiliser les outils fournis par la salle elle-même.")),
        h("p", { class: "small muted" }, "En cas de doute, lis les conditions générales de la salle ou demande à son service client."),
      ),
      h("section", { class: "panel" },
        h("h2", { class: "panel-title" }, "Vie privée"),
        h("p", null, "Aucune connexion internet, aucun compte, aucune publicité. Tes données (sessions, scores) restent sur ton téléphone."),
        h("p", { class: "small muted" }, `Version ${__APP_VERSION__}`),
        button("Revoir l'écran d'accueil du premier lancement", () => { remove("gate.accepted"); location.hash = "#/home"; location.reload(); }, "ghost"),
      ),
    );
  },
};
