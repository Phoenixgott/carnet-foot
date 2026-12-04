/**
 * Écran « Bankroll » (#/bankroll) — propriétaire : agent E (bankroll et jeu responsable).
 * Bankroll de départ, sessions notées, statistiques, courbe, limite conseillée, alertes, sauvegarde.
 */
import "./bankroll.css";
import { h, mount, richText, type Child } from "../ui/dom";
import { button, badge, euros, numberField, panel, pct, segmented, toast } from "../ui/components";
import type { Screen, ScreenContext } from "../ui/screen";
import {
  FORMATS,
  FORMAT_LABELS,
  DEFAULT_RULES,
  CASH_LEVELS,
  adviseAll,
  byFormat,
  byMonth,
  computeStats,
  cumulativeCurve,
  draftToSession,
  formatDateFR,
  formatMinutes,
  isPaused,
  limitStatus,
  moveDownAlerts,
  sessionNet,
  sortByDate,
  tiltSummary,
  todayISO,
  validateSession,
  type GameFormat,
  type LimitAdvice,
  type LimitCheck,
  type Session,
  type SessionDraft,
} from "../core/bankroll";
import {
  closeDialogs,
  confirmDialog,
  explain,
  formatDateTime,
  loadLimits,
  loadPause,
  loadSessions,
  loadStart,
  pauseBanner,
  saveSessions,
  saveStart,
  signedEuros,
  toneOf,
} from "./bankroll-store";
import { monthBars, resultsCurve } from "./bankroll-chart";
import { backupPanel } from "./bankroll-backup";

/** Nombre de sessions affichées avant « Voir les autres ». */
const SHOWN = 5;

const MOODS: { value: number; icon: string; label: string }[] = [
  { value: 1, icon: "😣", label: "Très mal" },
  { value: 2, icon: "🙁", label: "Pas top" },
  { value: 3, icon: "😐", label: "Neutre" },
  { value: 4, icon: "🙂", label: "Bien" },
  { value: 5, icon: "😄", label: "Très bien" },
];

const LIMIT_CHIPS: Record<GameFormat, string[]> = {
  cash: ["NL2", "NL5", "NL10", "NL25"],
  tournoi: ["Tournoi 1 €", "Tournoi 2 €", "Tournoi 5 €", "Tournoi 10 €"],
  sitgo: ["Sit & go 1 €", "Sit & go 2 €", "Sit & go 5 €", "Sit & go 10 €"],
};

const LIMIT_PLACEHOLDER: Record<GameFormat, string> = { cash: "ex. NL5", tournoi: "ex. Tournoi 5 €", sitgo: "ex. Sit & go 2 €" };

const MONEY_HELP: Record<GameFormat, { buyIn: string; cashOut: string }> = {
  cash: { buyIn: "Toutes tes caves, recaves comprises.", cashOut: "Ce que tu avais en quittant la table." },
  tournoi: { buyIn: "Inscription, re-entrées comprises.", cashOut: "Tes gains (0 si tu n'as rien gagné)." },
  sitgo: { buyIn: "Inscription(s) du sit & go.", cashOut: "Tes gains (0 si tu n'as rien gagné)." },
};

/** +15 % / −7 % (vrai signe moins). */
function signedPct(x: number): string {
  const p = pct(Math.abs(x), 0);
  return Math.round(x * 100) === 0 ? p : `${x > 0 ? "+" : "−"}${p}`;
}

function newId(): string {
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Tuile de statistique avec une phrase d'explication. */
function statTile(label: string, value: string, help: Child, tone: "good" | "bad" | "neutral" = "neutral", wide = false): HTMLElement {
  return h(
    "div",
    { class: ["br-tile", `br-tile-${tone}`, wide && "br-tile-wide"] },
    h("div", { class: "br-tile-label" }, label),
    h("div", { class: "br-tile-value" }, value),
    h("div", { class: "br-tile-help" }, help),
  );
}

/* ------------------------------------------------------------------ */
/* Formulaire « Noter une session »                                    */
/* ------------------------------------------------------------------ */

function sessionForm(existing: Session | null, sessions: Session[], onSave: (s: Session) => void, onCancel: () => void): HTMLElement {
  const lastSession = sortByDate(sessions).pop();
  const startFormat: GameFormat = existing?.format ?? lastSession?.format ?? "cash";
  const lastLimitFor = (f: GameFormat) => [...sortByDate(sessions)].reverse().find((s) => s.format === f)?.limite ?? "";
  const draft: SessionDraft = existing
    ? { ...existing, tables: existing.tables ?? null, humeur: existing.humeur ?? null, notes: existing.notes ?? "", tilt: !!existing.tilt }
    : { date: todayISO(), format: startFormat, limite: lastLimitFor(startFormat), buyIn: null, cashOut: null, durationMin: null, tables: null, humeur: null, notes: "", tilt: false };

  /* Date */
  const dateInput = h("input", { type: "date", value: draft.date, max: todayISO(), oninput: () => { draft.date = dateInput.value; } }) as HTMLInputElement;

  /* Limite */
  const limitInput = h("input", { type: "text", value: draft.limite, placeholder: LIMIT_PLACEHOLDER[draft.format], maxlength: 40, autocomplete: "off", oninput: () => { draft.limite = limitInput.value; } }) as HTMLInputElement;
  const chips = h("div", { class: "br-chips" });
  const drawChips = () => {
    chips.replaceChildren(...LIMIT_CHIPS[draft.format].map((c) => h("button", { type: "button", class: ["br-chip", draft.limite === c && "active"], onclick: () => { draft.limite = c; limitInput.value = c; drawChips(); } }, c)));
  };

  /* Montants */
  const resultLine = h("div", { class: "br-form-result" });
  const drawResult = () => {
    if (draft.buyIn === null || draft.cashOut === null) {
      resultLine.replaceChildren(h("span", { class: "muted" }, "Résultat de la session : remplis « mis » et « récupéré »."));
      return;
    }
    const net = sessionNet({ buyIn: draft.buyIn, cashOut: draft.cashOut });
    resultLine.replaceChildren("Résultat de la session : ", h("strong", { class: `br-${toneOf(net)}` }, signedEuros(net)));
  };
  const buyInHelp = h("div", { class: "br-help" });
  const cashOutHelp = h("div", { class: "br-help" });
  const moneyBox = h("div", { class: "grid-2" },
    h("div", null, numberField("J'ai mis", draft.buyIn, (v) => { draft.buyIn = v; drawResult(); }, { min: 0, step: 0.01, suffix: "€", placeholder: "0" }), buyInHelp),
    h("div", null, numberField("J'ai récupéré", draft.cashOut, (v) => { draft.cashOut = v; drawResult(); }, { min: 0, step: 0.01, suffix: "€", placeholder: "0" }), cashOutHelp));
  const drawMoneyHelp = () => {
    buyInHelp.textContent = MONEY_HELP[draft.format].buyIn;
    cashOutHelp.textContent = MONEY_HELP[draft.format].cashOut;
  };

  /* Durée */
  const initH = draft.durationMin ? Math.floor(draft.durationMin / 60) : null;
  const initM = draft.durationMin ? draft.durationMin % 60 : null;
  const hoursInput = h("input", { type: "number", inputmode: "numeric", min: 0, max: 24, step: 1, placeholder: "0", value: initH === null ? "" : String(initH), "aria-label": "Heures" }) as HTMLInputElement;
  const minInput = h("input", { type: "number", inputmode: "numeric", min: 0, max: 59, step: 5, placeholder: "0", value: initM === null ? "" : String(initM), "aria-label": "Minutes" }) as HTMLInputElement;
  const readDuration = () => {
    const hh = hoursInput.value.trim() === "" ? 0 : Number(hoursInput.value);
    const mm = minInput.value.trim() === "" ? 0 : Number(minInput.value);
    const total = (Number.isFinite(hh) ? hh : 0) * 60 + (Number.isFinite(mm) ? mm : 0);
    draft.durationMin = total > 0 ? total : null;
  };
  hoursInput.addEventListener("input", readDuration);
  minInput.addEventListener("input", readDuration);
  const durationChips = h("div", { class: "br-chips" },
    [30, 60, 90, 120, 180].map((m) => h("button", { type: "button", class: "br-chip", onclick: () => {
      hoursInput.value = String(Math.floor(m / 60));
      minInput.value = String(m % 60);
      readDuration();
    } }, formatMinutes(m))));

  /* Tables */
  const tablesInput = h("input", { type: "number", inputmode: "numeric", min: 1, max: 24, step: 1, placeholder: "1", value: draft.tables ? String(draft.tables) : "", oninput: () => {
    const v = tablesInput.value.trim();
    draft.tables = v === "" ? null : Number(v);
  } }) as HTMLInputElement;

  /* Humeur */
  const moods = h("div", { class: "br-moods", role: "radiogroup", "aria-label": "Mon humeur pendant la session" });
  const drawMoods = () => {
    moods.replaceChildren(...MOODS.map((m) => h("button", {
      type: "button",
      role: "radio",
      "aria-checked": String(draft.humeur === m.value),
      "aria-label": m.label,
      title: m.label,
      class: ["br-mood", draft.humeur === m.value && "active"],
      onclick: () => { draft.humeur = draft.humeur === m.value ? null : m.value; drawMoods(); },
    }, h("span", { class: "br-mood-icon" }, m.icon), h("span", { class: "br-mood-label" }, m.label))));
  };

  /* Notes */
  const notes = h("textarea", { rows: 3, maxlength: 1000, placeholder: "Ce qui s'est bien passé, une main à revoir, une erreur à ne plus faire…", oninput: () => { draft.notes = notes.value; } }) as HTMLTextAreaElement;
  notes.value = draft.notes ?? "";

  const errors = h("div", { role: "alert" });

  const submit = () => {
    draft.date = dateInput.value;
    draft.limite = limitInput.value;
    readDuration();
    const errs = validateSession(draft);
    if (errs.length) {
      mount(errors, h("div", { class: "callout callout-danger" }, h("ul", { class: "br-errors" }, errs.map((e) => h("li", null, e)))));
      errors.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    onSave(draftToSession(draft, existing?.id ?? newId()));
  };

  drawChips();
  drawResult();
  drawMoneyHelp();
  drawMoods();

  const field = (label: string, ...children: Child[]) => h("div", { class: "field" }, h("span", { class: "field-label" }, label), ...children);

  return h(
    "section",
    { class: "panel br-form", id: "br-form" },
    h("h2", { class: "panel-title" }, existing ? "✏️ Modifier la session" : "📝 Noter une session"),
    h("div", { class: "stack" },
      h("label", { class: "field" }, h("span", { class: "field-label" }, "Date"), dateInput),
      field("Format",
        segmented(FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] })), draft.format, (f) => {
          draft.format = f;
          limitInput.placeholder = LIMIT_PLACEHOLDER[f];
          if (!existing && (draft.limite === "" || Object.values(LIMIT_CHIPS).flat().includes(draft.limite))) {
            draft.limite = lastLimitFor(f);
            limitInput.value = draft.limite;
          }
          drawChips();
          drawMoneyHelp();
        })),
      h("label", { class: "field" }, h("span", { class: "field-label" }, "Limite ou nom de la partie"), limitInput),
      chips,
      moneyBox,
      resultLine,
      field("Durée de la session",
        h("div", { class: "br-duration" },
          h("label", { class: "field-input" }, hoursInput, h("span", { class: "field-suffix" }, "h")),
          h("label", { class: "field-input" }, minInput, h("span", { class: "field-suffix" }, "min"))),
        durationChips),
      h("label", { class: "field" }, h("span", { class: "field-label" }, "Nombre de tables en même temps (facultatif)"), tablesInput),
      field("Mon humeur pendant la session (facultatif)", moods),
      field("As-tu été en tilt ?",
        segmented<"non" | "oui">([{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], draft.tilt ? "oui" : "non", (v) => { draft.tilt = v === "oui"; }),
        h("div", { class: "br-help" }, "Le tilt, c'est jouer énervé ou frustré (après un bad beat par exemple) et prendre de mauvaises décisions. Le noter t'aide à le repérer.")),
      h("label", { class: "field" }, h("span", { class: "field-label" }, "Notes (facultatif)"), notes),
      errors,
      button(existing ? "Enregistrer les changements" : "Enregistrer la session", submit, "primary", { class: "btn btn-primary btn-block br-big" }),
      button("Annuler", onCancel, "ghost", { class: "btn btn-ghost btn-block" })),
  );
}

/* ------------------------------------------------------------------ */
/* Blocs de l'écran                                                    */
/* ------------------------------------------------------------------ */

function bankrollPanel(start: number | null, net: number, onChange: () => void): HTMLElement {
  let editing = start === null;
  const box = h("section", { class: "panel br-hero" });
  const draw = () => {
    if (editing) {
      let value: number | null = start;
      const err = h("div", { class: "small", role: "alert" });
      const validate = () => {
        if (value === null || !Number.isFinite(value) || value < 0) {
          err.className = "small callout callout-danger";
          err.textContent = "Indique un montant (0 ou plus).";
          return;
        }
        saveStart(Math.round(value * 100) / 100);
        toast("Bankroll de départ enregistrée.");
        onChange();
      };
      mount(
        box,
        h("h2", { class: "panel-title" }, start === null ? "💰 Ma bankroll de départ" : "💰 Changer ma bankroll de départ"),
        h("p", null, "Ta ", h("strong", null, "bankroll"), ", c'est l'argent que tu réserves au poker : une somme que tu peux perdre sans que ça change ta vie. Jamais l'argent du loyer, des courses ou des factures."),
        numberField("Montant de départ", start, (v) => { value = v; }, { min: 0, step: 1, suffix: "€", placeholder: "ex. 100" }),
        err,
        h("div", { class: "stack", style: "margin-top:10px" },
          button("Valider", validate, "primary", { class: "btn btn-primary btn-block" }),
          start !== null ? button("Annuler", () => { editing = false; draw(); }, "ghost", { class: "btn btn-ghost btn-block" }) : null),
      );
      return;
    }
    const current = (start ?? 0) + net;
    mount(
      box,
      h("div", { class: "br-hero-label" }, "Ma bankroll actuelle"),
      h("div", { class: ["br-hero-value", current <= 0 && "br-bad"] }, euros(current)),
      h("div", { class: "br-hero-sub" },
        h("span", null, `Départ : ${euros(start ?? 0)}`),
        h("span", null, "Résultats : ", h("strong", { class: `br-${toneOf(net)}` }, signedEuros(net)))),
      explain("C'est ton argent de départ plus tous les résultats de tes sessions notées."),
      button("Modifier le départ", () => { editing = true; draw(); }, "ghost", { class: "btn btn-ghost br-small-btn" }),
    );
  };
  draw();
  return box;
}

const LIMIT_TEXT: Record<LimitCheck["key"], (c: LimitCheck) => { danger: string; near: string }> = {
  lossPerDay: (c) => ({
    danger: `Tu as perdu ${euros(c.current)} aujourd'hui, ta limite est de ${euros(c.max)}. Le plus sage : t'arrêter pour aujourd'hui. Demain est un autre jour.`,
    near: `Tu approches de ta perte max du jour : ${euros(c.current)} sur ${euros(c.max)}.`,
  }),
  lossPerMonth: (c) => ({
    danger: `Tu as perdu ${euros(c.current)} ce mois-ci, ta limite est de ${euros(c.max)}. Fais une pause jusqu'au mois prochain : ta limite est là pour te protéger.`,
    near: `Tu approches de ta perte max du mois : ${euros(c.current)} sur ${euros(c.max)}.`,
  }),
  sessionMinutes: (c) => ({
    danger: `${c.overCount && c.overCount > 1 ? `${c.overCount} sessions ont dépassé` : "Une session a dépassé"} ta durée max (${formatMinutes(c.max)}) ces 7 derniers jours. Avec la fatigue, on joue moins bien : mets une alarme avant de commencer.`,
    near: "",
  }),
  sessionsPerWeek: (c) => ({
    danger: c.level === "depassee"
      ? `${c.current} sessions cette semaine, ta limite est de ${c.max}. Garde les prochains jours pour autre chose.`
      : `Tu as joué tes ${c.max} sessions de la semaine. La prochaine, ce sera lundi !`,
    near: `${c.current} sessions cette semaine sur ${c.max} prévues.`,
  }),
};

const LIMIT_TITLE: Record<LimitCheck["key"], string> = {
  lossPerDay: "Perte max du jour",
  lossPerMonth: "Perte max du mois",
  sessionMinutes: "Durée max de session",
  sessionsPerWeek: "Sessions par semaine",
};

function alertsBlock(sessions: Session[], start: number | null, bankroll: number, today: string): HTMLElement | null {
  const items: HTMLElement[] = [];
  if (start !== null && sessions.length > 0 && bankroll <= 0) {
    items.push(h("div", { class: "callout callout-danger" },
      h("strong", null, "Ta bankroll est vide. "),
      "Ne remets pas d'argent pour essayer de te refaire : c'est le piège le plus courant. Prends le temps de souffler et de t'entraîner ici. ",
      h("a", { href: "#/responsible" }, "Faire une pause")));
  }
  for (const c of limitStatus(sessions, loadLimits(), today)) {
    const txt = LIMIT_TEXT[c.key](c);
    if (c.level === "atteinte" || c.level === "depassee") {
      items.push(h("div", { class: "callout callout-danger" }, h("strong", null, `${LIMIT_TITLE[c.key]} ${c.level === "depassee" ? "dépassée" : "atteinte"}. `), txt.danger));
    } else if (c.level === "proche" && txt.near) {
      items.push(h("div", { class: "callout callout-warning" }, h("strong", null, `${LIMIT_TITLE[c.key]} : attention. `), txt.near));
    }
  }
  if (start !== null && bankroll > 0) {
    for (const a of moveDownAlerts(bankroll, sessions, today, DEFAULT_RULES)) {
      const rec = a.advice.recommended;
      const where = !rec ? null : a.format === "cash" ? `Passe en ${rec.label}` : `Joue des ${a.format === "tournoi" ? "tournois" : "sit & go"} à ${rec.label} maximum`;
      items.push(h("div", { class: "callout callout-warning" },
        h("strong", null, `Descends de limite (${FORMAT_LABELS[a.format].toLowerCase()}). `),
        `Pour « ${a.limite} », il faut ${euros(a.needed)} de bankroll ; tu as ${euros(a.bankroll)}. `,
        where ? `${where} le temps de refaire ta marge : c'est ce que font les joueurs qui durent.` : "Même la plus petite limite est trop chère pour l'instant : entraîne-toi ici en attendant."));
    }
  }
  const last3 = sortByDate(sessions).slice(-3);
  if (last3.length === 3 && last3.filter((s) => s.tilt).length >= 2) {
    items.push(h("div", { class: "callout callout-info" },
      h("strong", null, "Le tilt revient souvent. "),
      "Tu l'as noté sur au moins 2 de tes 3 dernières sessions. Une petite pause pour repartir la tête froide ? ",
      h("a", { href: "#/responsible" }, "Voir les outils")));
  }
  return items.length ? h("div", { class: "br-alerts" }, items) : null;
}

function statsPanel(sessions: Session[]): HTMLElement {
  const st = computeStats(sessions);
  const tiles: HTMLElement[] = [];
  tiles.push(statTile("Sessions", String(st.count), `Sessions notées, pour ${formatMinutes(st.minutes)} de jeu au total.`));
  tiles.push(statTile("Gain horaire", st.hourly === null ? "—" : `${signedEuros(st.hourly)}/h`, "Ce que tu gagnes ou perds en moyenne par heure de jeu.", st.hourly === null ? "neutral" : toneOf(st.hourly)));
  tiles.push(statTile("Sessions gagnantes", st.winShare === null ? "—" : pct(st.winShare, 0), "La part de tes sessions finies en positif. En tournoi, perdre souvent est normal."));
  tiles.push(statTile("Moyenne par session", st.average === null ? "—" : signedEuros(st.average), "Ton résultat moyen à chaque session.", st.average === null ? "neutral" : toneOf(st.average)));
  if (st.tournamentRoi !== null) {
    const back = 100 * (1 + st.tournamentRoi);
    tiles.push(statTile("ROI tournois et sit & go", signedPct(st.tournamentRoi),
      `Pour 100 € d'inscriptions, tu as récupéré ${Math.round(back)}\u00a0€.`, toneOf(st.tournamentRoi)));
  }
  if (st.best) tiles.push(statTile("Meilleure session", signedEuros(sessionNet(st.best)), `Ta meilleure session, le ${formatDateFR(st.best.date)}.`, toneOf(sessionNet(st.best))));
  if (st.worst) tiles.push(statTile("Pire session", signedEuros(sessionNet(st.worst)), `Ta moins bonne session, le ${formatDateFR(st.worst.date)}.`, toneOf(sessionNet(st.worst))));
  const streakText = st.streak.kind === "aucune" ? "—" : `${st.streak.length} ${st.streak.kind === "gain" ? "gagnée" : "perdue"}${st.streak.length > 1 ? "s" : ""}`;
  tiles.push(statTile("Série en cours", streakText, "Tes dernières sessions d'affilée dans le même sens. Une série ne dit rien sur la suivante.", st.streak.kind === "gain" ? "good" : st.streak.kind === "perte" ? "bad" : "neutral"));
  tiles.push(statTile("Plus gros recul", st.drawdown.amount > 0 ? `−${euros(st.drawdown.amount)}` : euros(0),
    [
      "La plus forte baisse depuis un sommet de ta courbe. Ta bankroll doit pouvoir encaisser ce genre de passe.",
      st.drawdown.current > 0 ? ` En ce moment, tu es ${euros(st.drawdown.current)} sous ton plus haut.` : "",
    ].join(""),
    st.drawdown.amount > 0 ? "bad" : "neutral"));
  if (tiles.length % 2 === 1) tiles[tiles.length - 1]!.classList.add("br-tile-wide");

  return panel(
    "📊 Mes résultats",
    h("div", { class: "br-tiles" },
      statTile("Résultat net", signedEuros(st.net), "Tout ce que tu as récupéré moins tout ce que tu as mis, toutes sessions confondues.", toneOf(st.net), true),
      tiles),
    st.count < 30
      ? h("div", { class: "callout callout-info small" },
          `Avec ${st.count} session${st.count > 1 ? "s" : ""}, ces chiffres dépendent surtout de la chance (la « variance »). Ils deviennent parlants après des centaines d'heures de jeu : ne t'emballe pas, ne te décourage pas.`)
      : null,
  );
}

function curvePanel(sessions: Session[]): HTMLElement {
  return panel(
    "📈 Ma courbe",
    explain("Chaque point : ton total cumulé après une session. Touche le graphique pour voir le détail. Les hauts et les bas sont normaux au poker."),
    resultsCurve(cumulativeCurve(sessions, 0)),
  );
}

function adviceRow(a: LimitAdvice): HTMLElement {
  const title = FORMAT_LABELS[a.format];
  let main: Child;
  let sub: string;
  if (a.format === "cash") {
    main = a.recommended
      ? h("span", null, "Jusqu'à ", h("strong", null, a.recommended.label), h("span", { class: "muted" }, ` (blindes ${a.recommended.blinds})`))
      : h("span", null, "Pas encore assez pour le cash game");
    sub = a.recommended
      ? a.next ? `Pour monter en ${a.next.label}, il te faut ${euros(a.next.needed)} (encore ${euros(a.next.missing)}).` : "Tu es en haut de l'échelle de l'app."
      : `Il faut ${euros(a.next?.needed ?? 0)} pour la plus petite table (${a.next?.label}). En attendant : freerolls (tournois gratuits) et entraînement dans l'app.`;
  } else {
    const what = a.format === "tournoi" ? "tournois" : "sit & go";
    main = a.recommended
      ? h("span", null, "Inscriptions jusqu'à ", h("strong", null, a.recommended.label))
      : h("span", null, `Pas encore assez pour les ${what} payants`);
    sub = a.recommended
      ? `Ta bankroll ÷ ${a.buyInsRequired} = ${euros(a.maxBuyIn)} par inscription au maximum.${a.next ? ` Pour des ${what} à ${a.next.label}, il te faut ${euros(a.next.needed)}.` : ""}`
      : `Il faut ${euros(a.next?.needed ?? 0)} pour des ${what} à ${a.next?.label}. En attendant : freerolls (gratuits) et entraînement dans l'app.`;
  }
  return h("li", { class: "br-advice" },
    h("div", { class: "br-advice-head" }, h("span", { class: "br-advice-format" }, title), a.recommended ? badge("OK", "good") : badge("Trop juste", "bad")),
    h("div", { class: "br-advice-main" }, main),
    h("div", { class: "br-help" }, sub));
}

function advicePanel(start: number | null, bankroll: number): HTMLElement {
  const ex5 = CASH_LEVELS.find((l) => l.label === "NL5")!;
  return panel(
    "🎚️ Quelle limite pour moi ?",
    h("p", { class: "small" }, "Même les meilleurs joueurs traversent de longues mauvaises séries. Pour les encaisser sans tout perdre, on ne joue à chaque fois qu'une petite part de sa bankroll. La règle prudente de l'app :"),
    h("ul", { class: "br-rules small" },
      h("li", null, richText(`**Cash game : ${DEFAULT_RULES.cashBuyIns} caves.** Une cave = 100 grosses blindes (en NL5, 100 × 0,05 € = 5 €). Il faut donc ${euros(ex5.buyIn * DEFAULT_RULES.cashBuyIns)} pour jouer en NL5.`)),
      h("li", null, richText(`**Tournois : ${DEFAULT_RULES.tournamentBuyIns} inscriptions.** Pour des tournois à 5 €, il faut ${euros(5 * DEFAULT_RULES.tournamentBuyIns)}.`)),
      h("li", null, richText(`**Sit & go : ${DEFAULT_RULES.sitgoBuyIns} inscriptions.** Pour des sit & go à 2 €, il faut ${euros(2 * DEFAULT_RULES.sitgoBuyIns)}.`))),
    start === null
      ? h("div", { class: "callout callout-info small" }, "Indique ta bankroll de départ en haut de l'écran pour voir la limite faite pour toi.")
      : h("div", null,
          h("p", { class: "small" }, "Avec ", h("strong", null, euros(bankroll)), " de bankroll, tu peux jouer :"),
          h("ul", { class: "br-advice-list" }, FORMATS.map((f) => adviceRow(adviseAll(bankroll)[f])))),
    explain("Monte de limite quand ta bankroll le permet, redescends dès qu'elle passe sous le seuil. Ces repères sont prudents exprès."),
  );
}

function sessionItem(s: Session, onEdit: () => void, onDelete: () => void): HTMLElement {
  const net = sessionNet(s);
  const mood = MOODS.find((m) => m.value === s.humeur);
  const meta = [formatDateFR(s.date), formatMinutes(s.durationMin), s.tables && s.tables > 1 ? `${s.tables} tables` : null].filter(Boolean).join(" · ");
  return h(
    "li",
    { class: "br-session" },
    h("div", { class: "br-session-top" },
      h("div", { class: "br-session-main" },
        h("div", { class: "br-session-title" }, s.limite || FORMAT_LABELS[s.format]),
        h("div", { class: "br-session-meta" },
          badge(FORMAT_LABELS[s.format], "info"),
          mood ? h("span", { title: `Humeur : ${mood.label}`, "aria-label": `Humeur : ${mood.label}` }, mood.icon) : null,
          s.tilt ? badge("tilt", "bad") : null),
        h("div", { class: "small muted" }, meta)),
      h("div", { class: ["br-session-net", `br-${toneOf(net)}`] }, signedEuros(net))),
    h("div", { class: "small muted" }, `Mis ${euros(s.buyIn)} · récupéré ${euros(s.cashOut)}`),
    s.notes ? h("div", { class: "br-session-notes small" }, s.notes) : null,
    h("div", { class: "br-session-actions" },
      button("✏️ Modifier", onEdit, "ghost"),
      button("🗑️ Supprimer", onDelete, "ghost", { class: "btn btn-ghost br-danger-text" })),
  );
}

function breakdownPanel(sessions: Session[]): HTMLElement {
  const fmt = byFormat(sessions);
  const months = byMonth(sessions).slice(-12);
  const tilt = tiltSummary(sessions);
  return panel(
    "🔍 Dans le détail",
    h("h3", { class: "br-subtitle" }, "Par format"),
    h("ul", { class: "br-format-list" },
      FORMATS.filter((f) => fmt[f].count > 0).map((f) => {
        const g = fmt[f];
        const extra = f === "cash"
          ? g.hourly === null ? "" : `${signedEuros(g.hourly)}/h`
          : g.roi === null ? "" : `ROI ${signedPct(g.roi)}`;
        return h("li", { class: "br-format-row" },
          h("div", null,
            h("div", { class: "br-format-name" }, FORMAT_LABELS[f]),
            h("div", { class: "small muted" }, `${g.count} session${g.count > 1 ? "s" : ""} · ${formatMinutes(g.minutes)}${extra ? ` · ${extra}` : ""}`)),
          h("div", { class: ["br-format-net", `br-${toneOf(g.net)}`] }, signedEuros(g.net)));
      })),
    explain("Le gain horaire compte surtout en cash game ; en tournoi et sit & go, on regarde le ROI (ce que rapportent tes inscriptions)."),
    h("h3", { class: "br-subtitle" }, "Par mois"),
    monthBars(months),
    explain(months.length >= 12 ? "Tes 12 derniers mois joués. Gains à droite, pertes à gauche." : "Gains à droite, pertes à gauche."),
    tilt.tilt.count > 0 && tilt.calm.count > 0
      ? h("div", null,
          h("h3", { class: "br-subtitle" }, "Avec ou sans tilt"),
          h("div", { class: "grid-2" },
            statTile("Avec tilt", signedEuros(tilt.tilt.net), `${tilt.tilt.count} session${tilt.tilt.count > 1 ? "s" : ""}`, toneOf(tilt.tilt.net)),
            statTile("Sans tilt", signedEuros(tilt.calm.net), `${tilt.calm.count} session${tilt.calm.count > 1 ? "s" : ""}`, toneOf(tilt.calm.net))),
          explain("Compare tes résultats quand tu joues énervé et quand tu es calme. Si le tilt te coûte cher, arrête la session dès que tu le sens monter."))
      : null,
  );
}

/* ------------------------------------------------------------------ */
/* Écran                                                               */
/* ------------------------------------------------------------------ */

export const screen: Screen = {
  id: "bankroll",
  title: "Bankroll",
  tab: true,
  render(root: HTMLElement, ctx: ScreenContext) {
    let form: { editing: Session | null } | null = null;
    let showAll = false;

    const openForm = async (editing: Session | null) => {
      const pause = loadPause();
      if (!editing && isPaused(pause, Date.now())) {
        const ok = await confirmDialog({
          title: "Tu es en pause",
          message: h("div", null,
            h("p", null, `Tu as décidé de faire une pause jusqu'à ${formatDateTime(pause!.until)}. C'était une bonne décision : tiens-la !`),
            h("p", null, "Tu peux quand même noter une session jouée avant ta pause.")),
          ok: "Noter une session d'avant ma pause",
          cancel: "Je reste en pause",
          tone: "secondary",
          cancelTone: "primary",
        });
        if (!ok) return;
      }
      form = { editing };
      draw();
      document.getElementById("br-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const afterSave = async (saved: Session, list: Session[]) => {
      const today = todayISO();
      const hit = limitStatus(list, loadLimits(), today).filter((c) =>
        (c.key === "lossPerDay" || c.key === "lossPerMonth") ? c.level === "atteinte" || c.level === "depassee" : c.key === "sessionsPerWeek" && c.level === "depassee");
      if (hit.length === 0 || saved.date !== today) return;
      const go = await confirmDialog({
        title: "Une de tes limites est atteinte",
        message: h("div", null,
          hit.map((c) => h("p", null, h("strong", null, `${LIMIT_TITLE[c.key]} : `), LIMIT_TEXT[c.key](c).danger)),
          h("p", { class: "muted" }, "Tu as fixé ces limites à tête reposée. Les respecter, c'est rester le patron.")),
        ok: "Faire une pause",
        cancel: "Fermer",
        tone: "primary",
      });
      if (go) ctx.navigate("responsible");
    };

    const draw = () => {
      const sessions = loadSessions();
      const start = loadStart();
      const today = todayISO();
      const net = sessions.reduce((a, s) => a + sessionNet(s), 0);
      const bankroll = Math.round(((start ?? 0) + net) * 100) / 100;
      const recent = sortByDate(sessions).reverse();
      const visible = showAll ? recent : recent.slice(0, SHOWN);
      const limitsSet = Object.values(loadLimits()).some((v) => v !== null);
      const paused = isPaused(loadPause(), Date.now());

      const formBlock = form
        ? sessionForm(form.editing, sessions, (s) => {
            const exists = sessions.some((x) => x.id === s.id);
            const list = exists ? sessions.map((x) => (x.id === s.id ? s : x)) : [...sessions, s];
            saveSessions(list);
            form = null;
            toast(exists ? "Session modifiée." : `Session enregistrée : ${signedEuros(sessionNet(s))}`);
            draw();
            window.scrollTo({ top: 0, behavior: "smooth" });
            void afterSave(s, list);
          }, () => { form = null; draw(); })
        : paused
          ? h("button", { type: "button", class: "btn btn-secondary btn-block br-note-btn br-note-paused", onclick: () => void openForm(null) },
              h("span", { class: "br-note-icon", "aria-hidden": "true" }, "⏸️"),
              h("span", null, "Noter une session", h("span", { class: "br-note-sub" }, "Tu es en pause : seulement une session d'avant")))
          : h("button", { type: "button", class: "btn btn-primary btn-block br-note-btn", onclick: () => void openForm(null) },
              h("span", { class: "br-note-icon", "aria-hidden": "true" }, "➕"), "Noter une session");

      mount(
        root,
        pauseBanner(Date.now(), true),
        bankrollPanel(start, net, draw),
        formBlock,
        alertsBlock(sessions, start, bankroll, today),
        sessions.length === 0 && !form
          ? h("div", { class: "callout callout-tip" },
              h("strong", null, "Comment ça marche ? "),
              "Après chaque partie sur Unibet, note ici ce que tu as mis et ce que tu as récupéré. L'app calcule tes résultats, ta courbe et la limite adaptée à ta bankroll. Tout reste sur ton téléphone.")
          : null,
        sessions.length ? statsPanel(sessions) : null,
        sessions.length ? curvePanel(sessions) : null,
        advicePanel(start, bankroll),
        sessions.length
          ? panel(
              "🗂️ Mes sessions",
              h("ul", { class: "br-session-list" },
                visible.map((s) => sessionItem(s, () => void openForm(s), async () => {
                  const ok = await confirmDialog({
                    title: "Supprimer cette session ?",
                    message: h("p", null, `${s.limite || FORMAT_LABELS[s.format]} du ${formatDateFR(s.date)} : ${signedEuros(sessionNet(s))}. La suppression est définitive.`),
                    ok: "Oui, supprimer",
                    cancel: "Non, garder",
                    tone: "danger",
                  });
                  if (!ok) return;
                  saveSessions(loadSessions().filter((x) => x.id !== s.id));
                  if (form?.editing?.id === s.id) form = null;
                  toast("Session supprimée.");
                  draw();
                }))),
              recent.length > SHOWN
                ? button(showAll ? `Voir seulement les ${SHOWN} dernières` : `Voir les ${recent.length - SHOWN} autres sessions`, () => { showAll = !showAll; draw(); }, "ghost", { class: "btn btn-ghost btn-block" })
                : null,
            )
          : null,
        sessions.length ? breakdownPanel(sessions) : null,
        h("a", { class: "list-item br-link", href: "#/responsible" },
          h("span", { class: "br-link-icon", "aria-hidden": "true" }, "🛟"),
          h("span", null,
            h("strong", null, "Jeu responsable"),
            h("span", { class: "small muted br-block" }, limitsSet ? "Mes limites, faire une pause, auto-test" : "Tu n'as pas encore fixé tes limites : fais-le maintenant")),
          h("span", { class: "chev" }, "›")),
        backupPanel(draw),
        h("p", { class: "small muted center br-footer" }, "Le poker comporte du hasard et la commission de la salle (rake) : aucune méthode ne garantit de gagner. 18+ · Joueurs Info Service : 09 74 75 13 13."),
      );
    };

    draw();
    return () => closeDialogs();
  },
};
