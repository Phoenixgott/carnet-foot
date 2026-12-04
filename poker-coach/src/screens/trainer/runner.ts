/**
 * Déroulé commun d'une série de questions (interface) : en-tête score/série, boutons de réponse,
 * retour vert/rouge, explication, « Question suivante », bilan de fin de série.
 */
import { makeRng } from "../../core/cards";
import { load, save } from "../../data/storage";
import { button, progressBar } from "../../ui/components";
import { type Child, h, mount, richText } from "../../ui/dom";
import {
  type BaseQuestion,
  type Rng,
  SERIES_LENGTH,
  type TrainerStats,
  isCorrect,
  recordAnswer,
  recordSeries,
} from "./logic-common";

export const STATS_KEY = "trainer.stats";
export const MISTAKES_KEY = "trainer.mistakes";

export function loadStats(): TrainerStats {
  const s = load<TrainerStats>(STATS_KEY, {});
  return s && typeof s === "object" ? s : {};
}

export interface SeriesOptions<Q extends BaseQuestion> {
  /** Identifiant de l'exercice (clé des statistiques). */
  id: string;
  /** Réglages affichés au-dessus de la question (ex. choix du groupe de tableaux). */
  settings?: () => Child;
  /** Nouvelle question. */
  next: (rng: Rng) => Q;
  /** La situation (cartes, montants…). */
  scene: (q: Q) => Child;
  /** La question posée (« Que fais-tu ? »). */
  prompt: (q: Q) => string;
  /** Contenu en plus après la réponse (grille du tableau, cartes gagnantes…). */
  after?: (q: Q, ok: boolean, chosen: string) => Child;
  /** Appelé après chaque réponse (ex. mémoriser les erreurs). */
  onAnswer?: (q: Q, ok: boolean) => void;
  /** Disposition des boutons : "grid" (2 colonnes) ou "stack" (un par ligne). Défaut : auto. */
  layout?: (q: Q) => "grid" | "stack";
  /** Message d'aide (règle de l'exercice) affiché sous la question. */
  hint?: (q: Q) => Child;
}

export interface SeriesHandle {
  /** Recommence une série (ex. après un changement de réglage). */
  restart(): void;
}

export function runSeries<Q extends BaseQuestion>(root: HTMLElement, opts: SeriesOptions<Q>): SeriesHandle {
  let rng = makeRng();
  let index = 0;
  let score = 0;
  let streak = 0;
  let q: Q;

  const draw = (): void => {
    q = opts.next(rng);
    let answered = false;
    const feedback = h("div", { class: "tr-feedback", "aria-live": "polite" });
    const buttons = q.choices.map((c) =>
      h(
        "button",
        {
          type: "button",
          class: "btn tr-choice",
          dataset: { id: c.id },
          onclick: () => answer(c.id),
        },
        c.label,
      ),
    );
    const layout = opts.layout?.(q) ?? (q.choices.length <= 2 || (q.choices.length === 4 && q.choices.every((c) => c.label.length < 16)) ? "grid" : "stack");

    const answer = (id: string): void => {
      if (answered) return;
      answered = true;
      const ok = isCorrect(q, id);
      index += 1;
      if (ok) {
        score += 1;
        streak += 1;
      } else streak = 0;
      save(STATS_KEY, recordAnswer(loadStats(), opts.id, ok, streak));
      opts.onAnswer?.(q, ok);
      for (const b of buttons) {
        b.disabled = true;
        const bid = b.dataset.id!;
        if (q.accepted.includes(bid)) b.classList.add("tr-right");
        else if (bid === id) b.classList.add("tr-wrong");
        if (bid === id) b.classList.add("tr-chosen");
      }
      updateBar();
      const last = index >= SERIES_LENGTH;
      mount(
        feedback,
        h(
          "div",
          { class: ["tr-verdict", ok ? "tr-verdict-good" : "tr-verdict-bad"] },
          h("div", { class: "tr-verdict-title" }, ok ? "✅ Bien joué !" : "❌ Pas tout à fait"),
          q.explain.map((line) => h("p", null, richText(line))),
        ),
        opts.after?.(q, ok, id),
        button(last ? "Voir mon score" : "Question suivante ›", () => (last ? finish() : draw()), "primary", { class: "btn btn-primary btn-block tr-next" }),
      );
      requestAnimationFrame(() => feedback.scrollIntoView?.({ behavior: "smooth", block: "nearest" }));
    };

    const bar = h("div", { class: "tr-bar" });
    const updateBar = (): void => {
      mount(
        bar,
        h(
          "div",
          { class: "tr-bar-row" },
          h("span", null, `Question ${Math.min(index + (answered ? 0 : 1), SERIES_LENGTH)}/${SERIES_LENGTH}`),
          h("span", null, `Score ${score}`),
          h("span", { class: ["tr-streak", streak >= 3 && "hot"] }, streak > 0 ? `🔥 Série ${streak}` : "Série 0"),
        ),
        progressBar(index / SERIES_LENGTH, "good"),
      );
    };
    updateBar();

    mount(
      root,
      opts.settings?.(),
      bar,
      h("section", { class: "panel tr-question" }, opts.scene(q), h("p", { class: "tr-prompt" }, opts.prompt(q)), opts.hint?.(q)),
      h("div", { class: ["tr-choices", layout === "grid" ? "tr-choices-grid" : "tr-choices-stack"] }, buttons),
      feedback,
    );
  };

  const finish = (): void => {
    const stats = recordSeries(loadStats(), opts.id, score);
    save(STATS_KEY, stats);
    const s = stats[opts.id]!;
    const msg =
      score >= 9 ? "Excellent ! Tu maîtrises bien cet exercice." : score >= 7 ? "Très bien ! Encore un peu d'entraînement et ce sera parfait." : score >= 5 ? "Pas mal. Relis les explications et recommence : c'est en répétant qu'on progresse." : "C'est un début. Prends le temps de lire chaque explication, puis refais une série.";
    mount(
      root,
      h(
        "section",
        { class: "panel tr-end center" },
        h("div", { class: "tr-end-score" }, `${score}/${SERIES_LENGTH}`),
        h("p", null, msg),
        h("p", { class: "muted small" }, `Ton meilleur score : ${s.best}/${SERIES_LENGTH} · séries terminées : ${s.series} · meilleure série de bonnes réponses : ${s.bestStreak}`),
        h(
          "div",
          { class: "stack" },
          button("Rejouer une série", () => restart(), "primary", { class: "btn btn-primary btn-block" }),
          h("a", { class: "btn btn-secondary btn-block tr-link-btn", href: "#/train" }, "Autres exercices"),
        ),
      ),
    );
    window.scrollTo?.(0, 0);
  };

  const restart = (): void => {
    rng = makeRng();
    index = 0;
    score = 0;
    streak = 0;
    draw();
  };

  draw();
  return { restart };
}
