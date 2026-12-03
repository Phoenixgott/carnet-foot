/**
 * Écran « Jeu responsable » (#/responsible) — propriétaire : agent E (bankroll et jeu responsable).
 * Limites personnelles, pause volontaire, checklist avant de jouer, auto-test, outils de la salle, contacts.
 */
import "./bankroll.css";
import { h, mount, type Child } from "../ui/dom";
import { button, euros, numberField, panel, progressBar, toast } from "../ui/components";
import type { Screen } from "../ui/screen";
import { load, save } from "../data/storage";
import {
  PAUSE_OPTIONS,
  SELF_TEST_QUESTIONS,
  formatMinutes,
  formatRemaining,
  isPaused,
  limitStatus,
  pauseRemaining,
  selfTestResult,
  startPause,
  todayISO,
  type LimitCheck,
  type PersonalLimits,
} from "../core/bankroll";
import {
  KEYS,
  closeDialogs,
  confirmDialog,
  explain,
  formatDateTime,
  loadLimits,
  loadPause,
  loadSessions,
  pauseBanner,
  saveLimits,
  savePause,
} from "./bankroll-store";

/* ------------------------------------------------------------------ */
/* Pause                                                               */
/* ------------------------------------------------------------------ */

function pausePanel(redraw: () => void): HTMLElement {
  const now = Date.now();
  const pause = loadPause();
  if (isPaused(pause, now)) {
    return panel(
      "⏸️ Ma pause",
      h("p", null, "Ta pause se termine ", h("strong", null, formatDateTime(pause!.until)), ` (encore ${formatRemaining(pauseRemaining(pause, now))}).`),
      h("p", { class: "small" }, "Pendant ta pause, l'écran Bankroll te rappelle ta décision. Profites-en pour faire autre chose : sport, amis, une série… ou réviser une leçon."),
      h("div", { class: "callout callout-info small" },
        "Cette app ne peut pas bloquer la salle de poker. Pour une vraie coupure, active aussi l'auto-exclusion dans ton compte (voir « Les outils de ta salle » plus bas)."),
      button("Lever ma pause", async () => {
        const ok = await confirmDialog({
          title: "Lever ta pause ?",
          message: h("div", null,
            h("p", null, `Tu avais décidé, à tête reposée, de faire une pause jusqu'à ${formatDateTime(pause!.until)}.`),
            h("p", null, "Si l'envie de rejouer vient d'une perte à « récupérer », c'est justement le moment de tenir bon.")),
          ok: "Oui, lever la pause",
          cancel: "Non, je garde ma pause",
          tone: "danger",
          cancelTone: "primary",
        });
        if (!ok) return;
        savePause(null);
        toast("Pause levée. Prends soin de toi.");
        redraw();
      }, "ghost", { class: "btn btn-ghost btn-block br-danger-text" }),
    );
  }
  return panel(
    "⏸️ Faire une pause",
    h("p", { class: "small" }, "Après une grosse perte, quand tu sens que tu joues pour « te refaire », ou juste pour souffler : choisis une durée. L'app te le rappellera si tu veux noter une nouvelle session."),
    h("div", { class: "br-pause-grid" },
      PAUSE_OPTIONS.map((o) => button(o.label, () => {
        const p = startPause(o.hours, Date.now());
        savePause(p);
        toast(`Pause activée jusqu'à ${formatDateTime(p.until)}.`, 3500);
        redraw();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, "secondary", { class: "btn btn-secondary br-pause-btn" }))),
    explain("Pour bloquer vraiment ton compte de jeu, utilise aussi l'auto-exclusion de ta salle (plus bas)."),
  );
}

/* ------------------------------------------------------------------ */
/* Limites                                                             */
/* ------------------------------------------------------------------ */

const LIMIT_FIELDS: { key: keyof PersonalLimits; label: string; suffix: string; help: string; step: number }[] = [
  { key: "lossPerDay", label: "Perte max par jour", suffix: "€", help: "Quand tu as perdu ça dans la journée, tu arrêtes jusqu'au lendemain.", step: 1 },
  { key: "lossPerMonth", label: "Perte max par mois", suffix: "€", help: "Le budget « loisir poker » du mois, comme pour une sortie ou un abonnement.", step: 1 },
  { key: "sessionMinutes", label: "Durée max d'une session", suffix: "min", help: "Après 1 h 30 ou 2 h, la fatigue fait faire des erreurs. Mets une alarme.", step: 15 },
  { key: "sessionsPerWeek", label: "Sessions max par semaine", suffix: "sessions", help: "Compté du lundi au dimanche. Garde des soirées sans poker.", step: 1 },
];

function statusLine(c: LimitCheck): HTMLElement {
  let text: string;
  switch (c.key) {
    case "lossPerDay": text = `Aujourd'hui : ${euros(c.current)} perdus sur ${euros(c.max)} autorisés.`; break;
    case "lossPerMonth": text = `Ce mois-ci : ${euros(c.current)} perdus sur ${euros(c.max)} autorisés.`; break;
    case "sessionMinutes": text = c.current > 0 ? `Plus longue session ces 7 derniers jours : ${formatMinutes(c.current)} (max ${formatMinutes(c.max)}).` : "Aucune session ces 7 derniers jours."; break;
    case "sessionsPerWeek": text = `Cette semaine : ${c.current} session${c.current > 1 ? "s" : ""} sur ${c.max}.`; break;
  }
  const tone = c.level === "ok" ? "good" : c.level === "proche" ? "info" : "bad";
  const label = c.level === "ok" ? "OK" : c.level === "proche" ? "Attention" : c.level === "atteinte" ? "Atteinte" : "Dépassée";
  return h("li", { class: "rg-status" },
    h("div", { class: "rg-status-head" }, h("span", null, LIMIT_FIELDS.find((f) => f.key === c.key)!.label), h("span", { class: ["badge", `badge-${tone}`] }, label)),
    progressBar(Math.min(1, c.ratio), tone),
    h("div", { class: "small muted" }, text));
}

function limitsPanel(): HTMLElement {
  const limits: PersonalLimits = { ...loadLimits() };
  const status = h("div");
  const drawStatus = () => {
    const checks = limitStatus(loadSessions(), loadLimits(), todayISO());
    mount(status, checks.length
      ? h("div", null, h("h3", { class: "br-subtitle" }, "Où j'en suis"), h("ul", { class: "rg-status-list" }, checks.map(statusLine)),
          explain("Calculé à partir des sessions notées dans l'écran Bankroll."))
      : h("p", { class: "small muted" }, "Aucune limite fixée pour l'instant. Laisse vide ce que tu ne veux pas limiter."));
  };
  drawStatus();
  return panel(
    "🎯 Mes limites",
    h("p", { class: "small" }, "Fixe tes limites maintenant, à tête reposée : pendant une partie, on est mauvais juge. L'app te prévient quand tu t'en approches."),
    h("div", { class: "stack" },
      LIMIT_FIELDS.map((f) => h("div", null,
        numberField(f.label, limits[f.key], (v) => { limits[f.key] = v !== null && v > 0 ? v : null; }, { min: 0, step: f.step, suffix: f.suffix, placeholder: "pas de limite" }),
        h("div", { class: "br-help" }, f.help))),
      button("Enregistrer mes limites", () => {
        saveLimits(limits);
        toast("Limites enregistrées ✔");
        drawStatus();
      }, "primary", { class: "btn btn-primary btn-block" })),
    status,
  );
}

/* ------------------------------------------------------------------ */
/* Checklist « Avant de jouer »                                        */
/* ------------------------------------------------------------------ */

const CHECKLIST: { id: string; text: string }[] = [
  { id: "sommeil", text: "J'ai assez dormi et je ne suis pas fatigué." },
  { id: "alcool", text: "Je n'ai pas bu d'alcool (ni rien qui trouble le jugement)." },
  { id: "budget", text: "J'ai fixé mon budget pour cette session, et je m'y tiens." },
  { id: "duree", text: "J'ai fixé ma durée de jeu (alarme réglée)." },
  { id: "humeur", text: "Je suis de bonne humeur : ni énervé, ni triste, ni stressé." },
  { id: "refaire", text: "Je ne joue pas pour « me refaire » d'une perte." },
];

function checklistPanel(): HTMLElement {
  const today = todayISO();
  const stored = load<{ date?: string; checked?: unknown }>(KEYS.checklist, {});
  const checked = new Set<string>(stored.date === today && Array.isArray(stored.checked) ? stored.checked.filter((x): x is string => typeof x === "string") : []);
  const list = h("div", { class: "stack" });
  const verdict = h("div", { role: "status", class: "rg-verdict" });
  const persist = () => save(KEYS.checklist, { date: today, checked: [...checked] });
  const drawVerdict = () => {
    const missing = CHECKLIST.length - CHECKLIST.filter((c) => checked.has(c.id)).length;
    mount(verdict, missing === 0
      ? h("div", { class: "callout callout-tip" }, h("strong", null, "Feu vert ! "), "Bonne session. Garde ton budget et ton alarme en tête, et arrête-toi si le tilt arrive.")
      : checked.size === 0
        ? h("p", { class: "small muted" }, "Coche ce qui est vrai pour toi, maintenant.")
        : h("div", { class: "callout callout-warning" },
            h("strong", null, `Il manque ${missing} point${missing > 1 ? "s" : ""}. `),
            "Ce n'est peut-être pas le bon moment pour jouer. Pas de souci : reviens quand tout sera coché, ou révise une leçon à la place."));
  };
  const drawList = () => {
    mount(list, CHECKLIST.map((c) => {
      const box = h("input", { type: "checkbox", id: `rg-c-${c.id}`, checked: checked.has(c.id), onchange: () => {
        if (box.checked) checked.add(c.id);
        else checked.delete(c.id);
        persist();
        item.classList.toggle("rg-check-on", box.checked);
        drawVerdict();
      } }) as HTMLInputElement;
      const item = h("label", { class: ["list-item", "rg-check", checked.has(c.id) && "rg-check-on"], for: `rg-c-${c.id}` }, box, h("span", null, c.text));
      return item;
    }));
  };
  drawList();
  drawVerdict();
  return panel(
    "✅ Avant de jouer",
    h("p", { class: "small" }, "30 secondes pour vérifier que c'est le bon moment. Les cases se remettent à zéro chaque jour."),
    list,
    verdict,
    button("Tout décocher", () => { checked.clear(); persist(); drawList(); drawVerdict(); }, "ghost", { class: "btn btn-ghost btn-block" }),
  );
}

/* ------------------------------------------------------------------ */
/* Auto-test                                                           */
/* ------------------------------------------------------------------ */

function helpContacts(): HTMLElement {
  return h("div", { class: "rg-contact" },
    h("div", { class: "rg-contact-name" }, "Joueurs Info Service"),
    h("div", { class: "rg-phone" }, "09 74 75 13 13"),
    h("div", { class: "small" }, "Appel non surtaxé, 7 jours sur 7. Anonyme et confidentiel."),
    h("div", { class: "small" }, "Sur internet : ", h("strong", { class: "rg-select" }, "joueurs-info-service.fr"), " (chat, forum, infos)."));
}

function selfTestPanel(): HTMLElement {
  const box = h("section", { class: "panel" });
  let answers: boolean[] = [];
  const intro = () => {
    answers = [];
    mount(box,
      h("h2", { class: "panel-title" }, "🧭 Mon jeu est-il sous contrôle ?"),
      h("p", { class: "small" }, `${SELF_TEST_QUESTIONS.length} questions oui / non, inspirées de questionnaires reconnus (comme l'Indice canadien du jeu excessif). Pense aux 12 derniers mois et réponds pour toi seul.`),
      explain("Tes réponses ne sont pas enregistrées. Ce test n'est pas un diagnostic : c'est un repère."),
      button("Commencer le test", () => question(), "primary", { class: "btn btn-primary btn-block" }));
  };
  const question = () => {
    const i = answers.length;
    if (i >= SELF_TEST_QUESTIONS.length) return result();
    const answer = (v: boolean) => { answers.push(v); question(); };
    mount(box,
      h("h2", { class: "panel-title" }, "🧭 Mon jeu est-il sous contrôle ?"),
      h("div", { class: "small muted" }, `Question ${i + 1} sur ${SELF_TEST_QUESTIONS.length} · au cours des 12 derniers mois`),
      progressBar(i / SELF_TEST_QUESTIONS.length, "info"),
      h("p", { class: "rg-question" }, SELF_TEST_QUESTIONS[i]!),
      h("div", { class: "grid-2" },
        button("Oui", () => answer(true), "secondary", { class: "btn btn-secondary rg-answer" }),
        button("Non", () => answer(false), "secondary", { class: "btn btn-secondary rg-answer" })),
      i > 0 ? button("‹ Question précédente", () => { answers.pop(); question(); }, "ghost", { class: "btn btn-ghost btn-block" }) : null);
    box.scrollIntoView({ block: "nearest" });
  };
  const result = () => {
    const r = selfTestResult(answers);
    const body: Record<typeof r.level, Child> = {
      vert: h("div", { class: "callout callout-tip" },
        h("p", null, h("strong", null, "Rien d'inquiétant dans tes réponses. ")),
        h("p", { style: "margin:0" }, "Continue à jouer avec des limites et des pauses, et refais ce test de temps en temps : les choses peuvent changer.")),
      orange: h("div", { class: "callout callout-warning" },
        h("p", null, h("strong", null, `Tu as répondu « oui » à ${r.score} question${r.score > 1 ? "s" : ""}. `), "Ce n'est pas grave en soi, mais ce sont des signaux à surveiller."),
        h("p", { style: "margin:0" }, "Fixe des limites ci-dessus, fais des pauses, et n'hésite pas à en parler : Joueurs Info Service répond à toutes les questions, même « juste pour savoir ».")),
      rouge: h("div", { class: "callout callout-danger" },
        h("p", null, h("strong", null, `Tu as répondu « oui » à ${r.score} questions. `), "Ça vaut vraiment le coup d'en parler à quelqu'un."),
        h("p", null, "Ce n'est pas une faiblesse : beaucoup de joueurs passent par là, et de l'aide gratuite et confidentielle existe. Une pause (ci-dessus) et l'auto-exclusion de ta salle peuvent aussi t'aider tout de suite."),
        h("p", { style: "margin:0" }, "En cas de détresse ou d'idées noires : appelle le ", h("strong", null, "3114"), " (gratuit, jour et nuit).")),
    };
    mount(box,
      h("h2", { class: "panel-title" }, "🧭 Ton résultat"),
      body[r.level],
      r.level !== "vert" ? helpContacts() : null,
      explain("Ce test est un repère, pas un diagnostic. Tes réponses n'ont pas été enregistrées."),
      button("Refaire le test", () => intro(), "ghost", { class: "btn btn-ghost btn-block" }));
    box.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  intro();
  return box;
}

/* ------------------------------------------------------------------ */
/* Écran                                                               */
/* ------------------------------------------------------------------ */

function toolItem(icon: string, title: string, text: Child): HTMLElement {
  return h("li", { class: "rg-tool" }, h("span", { class: "rg-tool-icon", "aria-hidden": "true" }, icon), h("div", null, h("strong", null, title), h("div", { class: "small" }, text)));
}

export const screen: Screen = {
  id: "responsible",
  title: "Jeu responsable",
  render(root) {
    const draw = () => {
      mount(
        root,
        pauseBanner(Date.now(), false),
        h("div", { class: "callout callout-tip" },
          h("strong", null, "Le poker doit rester un loisir. "),
          "Ici, tu fixes tes règles à l'avance, quand tu as la tête froide. Rien n'est jugé, tout reste sur ton téléphone."),
        pausePanel(draw),
        limitsPanel(),
        checklistPanel(),
        selfTestPanel(),
        panel(
          "🛠️ Les outils de ta salle",
          h("p", { class: "small" }, "Unibet, comme tous les sites agréés en France, te propose des outils plus forts que cette app, car ils bloquent vraiment ton compte. Cherche la rubrique « Jeu responsable » de ton compte."),
          h("ul", { class: "rg-tools" },
            toolItem("💳", "Limites de dépôt", "Obligatoires en France : tu les choisis à l'ouverture du compte. Tu peux les baisser quand tu veux (effet immédiat) ; une hausse, elle, ne s'applique pas tout de suite."),
            toolItem("⏱️", "Limites de mise et de temps", "Selon les salles, tu peux aussi plafonner tes mises ou être prévenu après un certain temps de jeu."),
            toolItem("🚪", "Auto-exclusion", "Tu bloques ton compte pour la durée de ton choix. Pendant ce temps, impossible de jouer sur ce site."),
            toolItem("🏛️", "Interdiction volontaire de jeux", h("span", null, "Demande auprès de l'ANJ (Autorité nationale des jeux), sur ", h("strong", { class: "rg-select" }, "anj.fr"), ". Elle dure 3 ans et bloque tous les sites de jeux d'argent agréés en France, ainsi que les casinos.")))),
        panel(
          "📞 En parler",
          h("p", { class: "small" }, "Tu te poses des questions sur ton jeu, ou sur celui d'un proche ? Des personnes formées t'écoutent, sans te juger."),
          helpContacts(),
          h("ul", { class: "rg-tools" },
            toolItem("🩺", "Ton médecin ou un CSAPA", "Les CSAPA (centres d'addictologie) reçoivent aussi pour le jeu : gratuit et confidentiel."),
            toolItem("🆘", "En cas de détresse", h("span", null, "Idées noires, sentiment d'être dépassé : appelle le ", h("strong", null, "3114"), " (gratuit, jour et nuit)."))),
          explain("Ces numéros sont à composer depuis ton téléphone : l'app fonctionne sans internet."),
        ),
        h("a", { class: "list-item br-link", href: "#/bankroll" },
          h("span", { class: "br-link-icon", "aria-hidden": "true" }, "💰"),
          h("span", null, h("strong", null, "Ma bankroll"), h("span", { class: "small muted br-block" }, "Sessions, résultats, limite conseillée")),
          h("span", { class: "chev" }, "›")),
        h("p", { class: "small muted center br-footer" }, "Jeu interdit aux mineurs. Jouer comporte des risques : endettement, isolement, dépendance."),
      );
    };
    draw();
    return () => closeDialogs();
  },
};
