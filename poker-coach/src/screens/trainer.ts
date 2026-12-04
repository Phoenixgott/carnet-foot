/**
 * Écran « Entraîner » — propriétaire : agent H (entraîneurs).
 *   #/train            → choix de l'exercice (meilleur score et taux de réussite de chacun)
 *   #/train/<exercice> → série de 10 questions (preflop, potodds, outs, equity, showdown, pushfold)
 * La génération des questions et la notation sont dans src/screens/trainer/*-logic.ts (fonctions pures).
 */
import { save } from "../data/storage";
import { button, pct } from "../ui/components";
import { h, mount } from "../ui/dom";
import type { Screen } from "../ui/screen";
import { SERIES_LENGTH, successRate } from "./trainer/logic-common";
import { renderEquity } from "./trainer/equity";
import { renderOuts } from "./trainer/outs";
import { renderPotOdds } from "./trainer/potodds";
import { renderPreflop } from "./trainer/preflop";
import { pushFoldAvailable, renderPushFold } from "./trainer/pushfold";
import { STATS_KEY, loadStats } from "./trainer/runner";
import { renderShowdown } from "./trainer/showdown";
import "./trainer.css";

interface Exercise {
  id: string;
  icon: string;
  title: string;
  sub: string;
  render: (root: HTMLElement) => void;
}

const EXERCISES: Exercise[] = [
  { id: "preflop", icon: "🃏", title: "Mains de départ", sub: "Relancer, suivre ou passer ? D'après les tableaux.", render: renderPreflop },
  { id: "potodds", icon: "🧮", title: "Cote du pot", sub: "Suivre ou se coucher, et quelle équité il faut.", render: renderPotOdds },
  { id: "outs", icon: "🎯", title: "Compter les outs", sub: "Les cartes qui complètent ton tirage.", render: renderOuts },
  { id: "equity", icon: "⚖️", title: "Estimer l'équité", sub: "Main contre main : qui est devant ?", render: renderEquity },
  { id: "showdown", icon: "🏆", title: "Qui gagne ?", sub: "Lire le tableau et trouver la meilleure main.", render: renderShowdown },
  { id: "pushfold", icon: "💥", title: "Tapis ou passe", sub: "Tournoi, petit tapis : tapis ou passe ?", render: renderPushFold },
];

function renderHub(root: HTMLElement): void {
  const stats = loadStats();
  const tile = (ex: Exercise) => {
    const s = stats[ex.id];
    const rate = successRate(s);
    const soon = ex.id === "pushfold" && !pushFoldAvailable();
    return h(
      "a",
      { class: "tile tr-tile", href: `#/train/${ex.id}` },
      h("div", { class: "tile-icon" }, ex.icon),
      h("div", { class: "tile-title" }, ex.title),
      h("div", { class: "tile-sub" }, ex.sub),
      soon
        ? h("div", { class: "tr-tile-stats" }, h("span", { class: "badge badge-info" }, "Bientôt"))
        : h(
            "div",
            { class: "tr-tile-stats" },
            s && s.series > 0 ? h("span", { class: "badge badge-good" }, `Meilleur ${s.best}/${SERIES_LENGTH}`) : h("span", { class: "badge" }, "Pas encore joué"),
            rate !== null ? h("span", { class: "badge" }, `Réussite ${pct(rate, 0)}`) : null,
          ),
    );
  };
  const totalAnswered = Object.values(stats).reduce((n, s) => n + (s?.answered ?? 0), 0);
  mount(
    root,
    h("p", { class: "muted" }, "Séries de 10 questions, avec la correction expliquée à chaque fois. Entraîne-toi ici, en dehors des tables."),
    h("div", { class: "tiles tr-tiles" }, EXERCISES.map(tile)),
    h(
      "a",
      { class: "tile tr-table-tile", href: "#/table" },
      h("div", { class: "tile-icon" }, "🤖"),
      h("div", null, h("div", { class: "tile-title" }, "Table d'entraînement"), h("div", { class: "tile-sub" }, "Joue des mains complètes contre l'ordinateur, sans argent réel.")),
    ),
    totalAnswered > 0
      ? h(
          "div",
          { class: "center tr-reset" },
          button(
            "Remettre les statistiques à zéro",
            () => {
              if (confirm("Effacer les scores de tous les exercices ?")) {
                save(STATS_KEY, {});
                renderHub(root);
              }
            },
            "ghost",
            { class: "btn btn-ghost small" },
          ),
        )
      : null,
  );
}

export const screen: Screen = {
  id: "train",
  title: "Entraîner",
  tab: true,
  render(root, ctx) {
    const id = ctx.params[0];
    if (!id) {
      renderHub(root);
      return;
    }
    const ex = EXERCISES.find((e) => e.id === id);
    if (!ex) {
      mount(root, h("section", { class: "panel" }, "Exercice introuvable. ", h("a", { href: "#/train" }, "Voir les exercices")));
      return;
    }
    ctx.setTitle(ex.title);
    ex.render(root);
  },
};
