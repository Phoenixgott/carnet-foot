/**
 * Écran « Leçons » — propriétaire : agent F (écrans d'apprentissage).
 *   #/lessons        → leçons groupées par catégorie, progression, niveau, durée, coche si lue
 *   #/lessons/<id>   → leçon complète, « À retenir », quiz, leçon précédente / suivante
 *
 * Stockage :
 *   "lessons.read" → string[]                                   (ids des leçons lues)
 *   "lessons.quiz" → Record<id, { best: number; total: number }> (meilleur score au quiz)
 */
import { h, mount, richText, type Child } from "../ui/dom";
import type { Screen } from "../ui/screen";
import { progressBar, toast } from "../ui/components";
import { cardEl } from "../ui/card-view";
import { load, save } from "../data/storage";
import { LESSONS, LESSON_CATEGORIES } from "../data/lessons";
import type { Lesson, LessonBlock, LessonCategoryInfo, QuizQuestion } from "../core/types";
import { parseCards } from "../core/cards";
import "./learn-screens.css";

const READ_KEY = "lessons.read";
const QUIZ_KEY = "lessons.quiz";
/** Temps minimum sur la page avant de compter la leçon comme lue en arrivant en bas. */
const MIN_READ_MS = 4000;

type QuizScores = Record<string, { best: number; total: number }>;

const LEVELS: Record<number, string> = { 1: "Débutant", 2: "Intermédiaire", 3: "Avancé" };

/* ------------------------------------------------------------------ */
/* Typographie française                                               */
/* ------------------------------------------------------------------ */

function fixSpacing(t: Text): void {
  const v = t.data;
  const n = v.replace(/ (?=[:;!?»%])/g, "\u00a0").replace(/« /g, "«\u00a0");
  if (n !== v) t.data = n;
}

function fixTree(node: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    fixSpacing(node as Text);
    return;
  }
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) fixSpacing(t as Text);
}

/**
 * Espaces insécables à la française (avant « : ; ! ? » % », après « « ») dans root,
 * y compris dans ce qui y sera ajouté ensuite : la ponctuation ne part jamais seule à la ligne.
 * Utilisé par les écrans leçons, tableaux et lexique. Renvoie la fonction d'arrêt.
 */
export function frenchSpacing(root: HTMLElement): () => void {
  fixTree(root);
  if (typeof MutationObserver !== "function") return () => {};
  const obs = new MutationObserver((muts) => {
    for (const m of muts) m.addedNodes.forEach(fixTree);
  });
  obs.observe(root, { childList: true, subtree: true });
  return () => obs.disconnect();
}

/* ------------------------------------------------------------------ */
/* Progression                                                         */
/* ------------------------------------------------------------------ */

function readSet(): Set<string> {
  const v = load<unknown>(READ_KEY, []);
  return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
}

function setRead(id: string, read: boolean): void {
  const s = readSet();
  if (read) s.add(id);
  else s.delete(id);
  save(READ_KEY, [...s]);
}

function quizScores(): QuizScores {
  const v = load<unknown>(QUIZ_KEY, {});
  return v && typeof v === "object" && !Array.isArray(v) ? (v as QuizScores) : {};
}

function saveQuizScore(id: string, score: number, total: number): boolean {
  const all = quizScores();
  const prev = all[id];
  const sameQuiz = !!prev && prev.total === total;
  if (!sameQuiz || score > prev.best) {
    all[id] = { best: score, total };
    save(QUIZ_KEY, all);
  }
  return sameQuiz && score > prev.best;
}

/** Leçons dans l'ordre des catégories, puis l'ordre des fichiers de contenu. */
function orderedLessons(): Lesson[] {
  const rank = new Map(LESSON_CATEGORIES.map((c, i) => [c.id, i]));
  return LESSONS.map((l, i) => ({ l, i }))
    .sort((a, b) => (rank.get(a.l.category) ?? 99) - (rank.get(b.l.category) ?? 99) || a.i - b.i)
    .map((x) => x.l);
}

function levelBadge(level: number): HTMLElement {
  return h("span", { class: ["lsn-level", `lsn-level-${level}`] }, LEVELS[level] ?? "Niveau " + level);
}

/* ------------------------------------------------------------------ */
/* Liste                                                               */
/* ------------------------------------------------------------------ */

function renderList(root: HTMLElement): void {
  const lessons = orderedLessons();
  const read = readSet();
  const scores = quizScores();
  const doneCount = lessons.filter((l) => read.has(l.id)).length;
  const next = lessons.find((l) => !read.has(l.id));

  root.append(
    h("section", { class: "panel lsn-overview" },
      h("div", { class: "lsn-overview-top" },
        h("div", null,
          h("div", { class: "lsn-overview-count" }, h("strong", null, String(doneCount)), ` / ${lessons.length}`),
          h("div", { class: "small muted" }, "leçons lues")),
        next
          ? h("a", { class: "btn btn-primary lsn-continue", href: `#/lessons/${encodeURIComponent(next.id)}` },
              doneCount === 0 ? "Commencer ›" : "Continuer ›")
          : null),
      progressBar(lessons.length ? doneCount / lessons.length : 0, "good"),
      next
        ? h("p", { class: "small muted lsn-next" }, "Prochaine leçon : ", h("strong", null, next.title))
        : lessons.length
          ? h("p", { class: "small lsn-next" }, "🎉 Bravo, tu as tout lu ! Refais les quiz de temps en temps pour garder les bons réflexes.")
          : h("p", { class: "small muted lsn-next" }, "Les leçons arrivent bientôt.")),
  );

  const known = new Set(LESSON_CATEGORIES.map((c) => c.id));
  const cats: LessonCategoryInfo[] = [...LESSON_CATEGORIES];
  // Catégorie inconnue (contenu en avance sur la liste) : on l'affiche quand même, à la fin.
  for (const l of lessons) {
    if (!known.has(l.category)) {
      known.add(l.category);
      cats.push({ id: l.category, label: l.category, icon: "📘", description: "" });
    }
  }

  for (const cat of cats) {
    const list = lessons.filter((l) => l.category === cat.id);
    if (list.length === 0) continue;
    const done = list.filter((l) => read.has(l.id)).length;
    root.append(
      h("section", { class: "lsn-cat", id: `cat-${cat.id}` },
        h("div", { class: "lsn-cat-head" },
          h("span", { class: "lsn-cat-icon", "aria-hidden": "true" }, cat.icon),
          h("div", { class: "lsn-cat-text" },
            h("h2", { class: "lsn-cat-title" }, cat.label),
            cat.description ? h("div", { class: "small muted" }, cat.description) : null),
          h("span", { class: ["lsn-cat-count", done === list.length && "is-done"] }, `${done}/${list.length}`)),
        progressBar(done / list.length, "good"),
        h("div", { class: "list lsn-list" },
          list.map((l) => {
            const isRead = read.has(l.id);
            const sc = scores[l.id];
            return h("a", { class: ["list-item", "lsn-item", isRead && "is-read"], href: `#/lessons/${encodeURIComponent(l.id)}` },
              h("span", { class: ["lsn-check", isRead && "on"], "aria-label": isRead ? "Lue" : "Pas encore lue" }, isRead ? "✓" : ""),
              h("span", { class: "lsn-item-body" },
                h("span", { class: "lsn-item-title" }, l.title),
                l.summary ? h("span", { class: "lsn-item-sum small muted" }, l.summary) : null,
                h("span", { class: "lsn-meta" },
                  levelBadge(l.level),
                  h("span", { class: "small muted" }, `⏱ ${l.minutes} min`),
                  l.quiz?.length
                    ? h("span", { class: "small muted" }, sc ? `Quiz ${sc.best}/${sc.total}` : `Quiz · ${l.quiz.length} q.`)
                    : null)),
              h("span", { class: "chev" }, "›"));
          })),
      ),
    );
  }
}

/* ------------------------------------------------------------------ */
/* Blocs de contenu                                                    */
/* ------------------------------------------------------------------ */

/** "AsKd | Qh7c2d" → main + tableau (cartes affichées). Texte invalide → affiché tel quel. */
function exampleCards(spec: string): HTMLElement {
  const [handPart = "", boardPart = ""] = spec.split("|").map((s) => s.trim());
  try {
    const hand = handPart ? parseCards(handPart) : [];
    const board = boardPart ? parseCards(boardPart) : [];
    const group = (label: string, cards: number[]) =>
      h("div", { class: "lsn-ex-group" },
        h("div", { class: "lsn-ex-label" }, label),
        h("div", { class: "pcard-row" }, cards.map((c) => cardEl(c, "md"))));
    return h("div", { class: "lsn-ex-cards" },
      hand.length ? group("Ta main", hand) : null,
      board.length ? group(board.length === 3 ? "Flop" : board.length === 4 ? "Tournant" : board.length === 5 ? "Rivière" : "Tableau", board) : null);
  } catch {
    return h("div", { class: "lsn-ex-cards small muted" }, spec);
  }
}

function renderBlock(b: LessonBlock): Child {
  switch (b.type) {
    case "p":
      return h("p", null, richText(b.text));
    case "h":
      return h("h3", { class: "lsn-h" }, richText(b.text));
    case "list":
      return h("ul", { class: "lsn-ul" }, b.items.map((it) => h("li", null, richText(it))));
    case "steps":
      return h("ol", { class: "lsn-steps" }, b.items.map((it, i) =>
        h("li", null, h("span", { class: "lsn-step-n", "aria-hidden": "true" }, String(i + 1)), h("span", null, richText(it)))));
    case "tip":
      return h("div", { class: "callout callout-tip lsn-callout" },
        h("div", { class: "lsn-callout-title" }, "💡 Astuce"), h("div", null, richText(b.text)));
    case "warning":
      return h("div", { class: "callout callout-warning lsn-callout" },
        h("div", { class: "lsn-callout-title" }, "⚠️ Attention"), h("div", null, richText(b.text)));
    case "example":
      return h("div", { class: "lsn-example" },
        h("div", { class: "lsn-example-title" }, "🎬 ", richText(b.title || "Exemple")),
        b.cards ? exampleCards(b.cards) : null,
        h("p", { class: "lsn-example-text" }, richText(b.text)));
    case "table":
      return h("div", { class: "lsn-table-wrap", tabindex: "0", role: "region", "aria-label": "Tableau (fais défiler sur le côté si besoin)" },
        h("table", { class: "lsn-table" },
          b.head?.length ? h("thead", null, h("tr", null, b.head.map((c) => h("th", { scope: "col" }, richText(c))))) : null,
          h("tbody", null, b.rows.map((r) => h("tr", null, r.map((c, i) => i === 0 ? h("th", { scope: "row" }, richText(c)) : h("td", null, richText(c))))))));
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Quiz                                                                */
/* ------------------------------------------------------------------ */

function quizBlock(lesson: Lesson, questions: QuizQuestion[], onFinish: (score: number) => void): HTMLElement {
  const box = h("div", { class: "lsn-quiz-body" });
  let index = 0;
  let score = 0;

  const drawQuestion = () => {
    const q = questions[index]!;
    let answered = false;
    const explain = h("div", { class: "lsn-quiz-explain", "aria-live": "polite" });
    const nextBtn = h("button", {
      type: "button",
      class: "btn btn-primary btn-block hidden",
      onclick: () => {
        index++;
        if (index < questions.length) drawQuestion();
        else drawEnd();
        box.scrollIntoView({ block: "start", behavior: "smooth" });
      },
    }, index + 1 < questions.length ? "Question suivante ›" : "Voir mon score ›");
    const choiceBtns = q.choices.map((choice, i) =>
      h("button", {
        type: "button",
        class: "lsn-choice",
        onclick: () => {
          if (answered) return;
          answered = true;
          const ok = i === q.answer;
          if (ok) score++;
          choiceBtns.forEach((btn, j) => {
            btn.disabled = true;
            if (j === q.answer) btn.classList.add("is-right");
            else if (j === i) btn.classList.add("is-wrong");
            else btn.classList.add("is-off");
          });
          mount(explain,
            h("div", { class: ["callout", ok ? "callout-tip" : "callout-danger"] },
              h("div", { class: "lsn-callout-title" }, ok ? "✅ Bonne réponse !" : `❌ Raté. La bonne réponse : ${q.choices[q.answer] ?? ""}`),
              q.explanation ? h("div", null, richText(q.explanation)) : null));
          nextBtn.classList.remove("hidden");
        },
      },
      h("span", { class: "lsn-choice-letter", "aria-hidden": "true" }, String.fromCharCode(65 + i)),
      h("span", { class: "lsn-choice-text" }, richText(choice))),
    );
    mount(box,
      h("div", { class: "lsn-quiz-progress small muted" },
        h("span", null, `Question ${index + 1} sur ${questions.length}`),
        h("span", null, `Score : ${score}`)),
      h("div", { class: "lsn-quiz-dots", "aria-hidden": "true" },
        questions.map((_, i) => h("span", { class: ["lsn-dot", i < index && "done", i === index && "now"] }))),
      h("p", { class: "lsn-quiz-q" }, richText(q.question)),
      h("div", { class: "lsn-choices" }, choiceBtns),
      explain,
      nextBtn);
  };

  const drawEnd = () => {
    const total = questions.length;
    const ratio = total ? score / total : 0;
    const improved = saveQuizScore(lesson.id, score, total);
    onFinish(score);
    const best = quizScores()[lesson.id];
    const msg = ratio === 1
      ? "Parfait ! Tu as tout compris."
      : ratio >= 0.6
        ? "Bien joué ! Relis les points ratés pour les fixer."
        : "Pas grave : relis la leçon, puis retente le quiz.";
    mount(box,
      h("div", { class: "lsn-score" },
        h("div", { class: "lsn-score-big" }, `${score} / ${total}`),
        h("div", { class: "lsn-score-msg" }, ratio === 1 ? "🏆 " : ratio >= 0.6 ? "👍 " : "📖 ", msg),
        best ? h("div", { class: "small muted" }, improved ? "Nouveau record ! " : "", `Ton meilleur score : ${best.best} / ${best.total}`) : null),
      h("button", {
        type: "button",
        class: "btn btn-secondary btn-block",
        onclick: () => {
          index = 0;
          score = 0;
          drawQuestion();
        },
      }, "🔄 Recommencer le quiz"));
  };

  drawQuestion();
  return box;
}

/* ------------------------------------------------------------------ */
/* Page d'une leçon                                                    */
/* ------------------------------------------------------------------ */

function renderLesson(root: HTMLElement, lesson: Lesson, setTitle: (t: string) => void): () => void {
  setTitle(lesson.title);
  const all = orderedLessons();
  const idx = all.findIndex((l) => l.id === lesson.id);
  const prev = idx > 0 ? all[idx - 1] : undefined;
  const next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : undefined;
  const cat = LESSON_CATEGORIES.find((c) => c.id === lesson.category);
  const openedAt = Date.now();
  let isRead = readSet().has(lesson.id);

  const readBtn = h("button", { type: "button", class: "btn btn-ghost btn-block lsn-readbtn" });
  const readStatus = h("span", { class: "lsn-read-status" });
  const drawRead = () => {
    readStatus.replaceChildren(isRead ? h("span", { class: "lsn-read-yes" }, "✓ Lue") : "");
    readBtn.textContent = isRead ? "Marquer comme non lue" : "✓ Marquer comme lue";
  };
  const markRead = (value: boolean, quiet = false) => {
    if (isRead === value) return;
    isRead = value;
    setRead(lesson.id, value);
    drawRead();
    if (value && !quiet) toast("Leçon terminée ✓");
  };
  readBtn.addEventListener("click", () => markRead(!isRead, true));
  drawRead();

  root.append(
    h("header", { class: "lsn-head" },
      h("div", { class: "lsn-head-cat small" },
        cat ? h("a", { href: `#/lessons`, class: "lsn-head-catlink" }, `${cat.icon} ${cat.label}`) : null),
      h("h2", { class: "lsn-title" }, lesson.title),
      h("div", { class: "lsn-meta" },
        levelBadge(lesson.level),
        h("span", { class: "small muted" }, `⏱ ${lesson.minutes} min de lecture`),
        readStatus),
      lesson.summary ? h("p", { class: "lsn-summary" }, richText(lesson.summary)) : null),
    h("article", { class: "panel lsn-body" }, lesson.blocks.map(renderBlock)),
  );

  if (lesson.keyPoints?.length) {
    root.append(
      h("section", { class: "panel lsn-keys" },
        h("h2", { class: "panel-title" }, "📌 À retenir"),
        h("ul", { class: "lsn-keys-list" }, lesson.keyPoints.map((k) => h("li", null, richText(k))))),
    );
  }

  // Arrivé ici (fin de la lecture) : la leçon est lue.
  const sentinel = h("div", { class: "lsn-sentinel", "aria-hidden": "true" });
  root.append(sentinel);
  let timer: number | undefined;
  let observer: IntersectionObserver | undefined;
  if (typeof IntersectionObserver === "function") {
    let visible = false;
    observer = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (!visible || isRead) return;
      const wait = MIN_READ_MS - (Date.now() - openedAt);
      if (wait <= 0) markRead(true);
      else {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => { if (visible) markRead(true); }, wait);
      }
    });
    observer.observe(sentinel);
  }

  if (lesson.quiz?.length) {
    root.append(
      h("section", { class: "panel lsn-quiz" },
        h("h2", { class: "panel-title" }, "🧩 Quiz"),
        h("p", { class: "small muted" }, "Vérifie que tu as compris. Touche la réponse qui te semble juste."),
        quizBlock(lesson, lesson.quiz, () => markRead(true))),
    );
  }

  root.append(
    readBtn,
    h("nav", { class: ["lsn-nav", !prev && "lsn-nav-single"], "aria-label": "Leçons voisines" },
      prev
        ? h("a", { class: "btn btn-secondary lsn-nav-btn", href: `#/lessons/${encodeURIComponent(prev.id)}` },
            h("span", { class: "small muted" }, "‹ Précédente"), h("span", { class: "lsn-nav-title" }, prev.title))
        : null,
      next
        ? h("a", { class: "btn btn-primary lsn-nav-btn lsn-nav-next", href: `#/lessons/${encodeURIComponent(next.id)}` },
            h("span", { class: "small" }, "Suivante ›"), h("span", { class: "lsn-nav-title" }, next.title))
        : h("a", { class: "btn btn-secondary lsn-nav-btn lsn-nav-next", href: "#/lessons" },
            h("span", { class: "small muted" }, "Terminé"), h("span", { class: "lsn-nav-title" }, "Toutes les leçons"))),
  );

  return () => {
    observer?.disconnect();
    window.clearTimeout(timer);
  };
}

function renderNotFound(root: HTMLElement, id: string): void {
  root.append(
    h("div", { class: "panel" },
      h("h2", { class: "panel-title" }, "Leçon introuvable"),
      h("p", null, `La leçon « ${id} » n'existe pas (ou plus). Elle a peut-être changé de nom.`),
      h("a", { class: "btn btn-primary btn-block lrn-abtn", href: "#/lessons" }, "Voir toutes les leçons")),
  );
}

export const screen: Screen = {
  id: "lessons",
  title: "Leçons",
  render(root, ctx) {
    const stopSpacing = frenchSpacing(root);
    const id = ctx.params[0];
    if (!id) {
      renderList(root);
      return stopSpacing;
    }
    const lesson = LESSONS.find((l) => l.id === id);
    if (!lesson) {
      ctx.setTitle("Leçon introuvable");
      renderNotFound(root, id);
      return stopSpacing;
    }
    const stop = renderLesson(root, lesson, ctx.setTitle);
    return () => {
      stopSpacing();
      stop();
    };
  },
};
