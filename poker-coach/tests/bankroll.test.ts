import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  adviseAll,
  adviseFormat,
  bankrollNeeded,
  bestSession,
  byFormat,
  byMonth,
  computeStats,
  cumulativeCurve,
  currentStreak,
  DEFAULT_RULES,
  draftToSession,
  formatDateFR,
  formatMinutes,
  formatRemaining,
  hourlyRate,
  isISODate,
  isPaused,
  limitStatus,
  longestStreaks,
  makeBackup,
  maxDrawdown,
  monthLabel,
  moveDownAlerts,
  NO_LIMITS,
  parseBackup,
  parseStake,
  pauseRemaining,
  roi,
  round2,
  sanitizeLimits,
  sanitizeSessions,
  selfTestResult,
  SELF_TEST_QUESTIONS,
  sessionNet,
  sortByDate,
  stakeOfSession,
  startPause,
  summarize,
  tiltSummary,
  todayISO,
  totalNet,
  validateSession,
  weekStart,
  winShare,
  worstSession,
  type GameFormat,
  type Session,
  type SessionDraft,
} from "../src/core/bankroll";

let n = 0;
function s(date: string, buyIn: number, cashOut: number, extra: Partial<Session> = {}): Session {
  return { id: `t${++n}`, date, format: "cash", limite: "NL5", buyIn, cashOut, durationMin: 60, ...extra };
}

/* ---------- Sessions vides ---------- */

test("aucune session : statistiques neutres, sans division par zéro", () => {
  const st = computeStats([]);
  assert.equal(st.count, 0);
  assert.equal(st.net, 0);
  assert.equal(st.hourly, null);
  assert.equal(st.roi, null);
  assert.equal(st.winShare, null);
  assert.equal(st.best, null);
  assert.equal(st.worst, null);
  assert.equal(st.average, null);
  assert.equal(st.tournamentRoi, null);
  assert.deepEqual(st.streak, { kind: "aucune", length: 0 });
  assert.deepEqual(st.longest, { gain: 0, perte: 0 });
  assert.equal(st.drawdown.amount, 0);
  assert.equal(st.drawdown.current, 0);
  assert.deepEqual(cumulativeCurve([], 50), [{ index: 0, date: "", value: 50, net: 0, sessionId: null }]);
  assert.deepEqual(byMonth([]), []);
  assert.equal(byFormat([]).cash.count, 0);
  assert.deepEqual(moveDownAlerts(100, [], "2026-12-03"), []);
  assert.deepEqual(limitStatus([], { lossPerDay: 10, lossPerMonth: null, sessionMinutes: null, sessionsPerWeek: null }, "2026-12-03")[0]!.level, "ok");
});

/* ---------- Résultats de base ---------- */

test("résultat net arrondi au centime", () => {
  assert.equal(sessionNet({ buyIn: 0.1, cashOut: 0.3 }), 0.2);
  assert.equal(totalNet([s("2026-01-01", 0.1, 0.2), s("2026-01-02", 0.2, 0.4)]), 0.3);
  assert.equal(round2(1.005), 1.01);
});

test("tri chronologique stable", () => {
  const a = s("2026-02-01", 5, 0), b = s("2026-01-01", 5, 0), c = s("2026-02-01", 5, 10);
  assert.deepEqual(sortByDate([a, b, c]).map((x) => x.id), [b.id, a.id, c.id]);
});

test("gain horaire : résultat / heures, null si aucune durée", () => {
  const list = [s("2026-01-01", 10, 25, { durationMin: 90 }), s("2026-01-02", 10, 5, { durationMin: 30 })];
  assert.equal(hourlyRate(list), 5); // +10 € en 2 h
  assert.equal(hourlyRate([s("2026-01-01", 10, 20, { durationMin: 0 })]), null);
  assert.equal(hourlyRate([]), null);
});

test("ROI : (récupéré − investi) / investi", () => {
  const t = (buyIn: number, cashOut: number) => s("2026-01-01", buyIn, cashOut, { format: "tournoi", limite: "Tournoi 5 €" });
  assert.equal(roi([t(5, 0), t(5, 0), t(5, 0), t(5, 26)]), 0.3); // 20 € investis, 26 récupérés
  assert.equal(roi([t(10, 0)]), -1);
  assert.equal(roi([t(0, 0)]), null);
  assert.equal(roi([]), null);
  const st = computeStats([t(5, 0), t(5, 15), s("2026-01-02", 100, 50)]);
  assert.equal(st.tournamentRoi, 0.5); // le cash n'entre pas dans le ROI tournois
});

test("part de sessions gagnantes : une session à 0 n'est pas gagnante", () => {
  assert.equal(winShare([s("2026-01-01", 5, 10), s("2026-01-02", 5, 5), s("2026-01-03", 5, 0), s("2026-01-04", 5, 6)]), 0.5);
  assert.equal(winShare([]), null);
});

test("meilleure et pire session", () => {
  const a = s("2026-01-01", 5, 20), b = s("2026-01-02", 5, 0), c = s("2026-01-03", 10, 12);
  assert.equal(bestSession([a, b, c])!.id, a.id);
  assert.equal(worstSession([a, b, c])!.id, b.id);
  // égalité : la plus récente
  const d = s("2026-01-04", 5, 20);
  assert.equal(bestSession([a, d])!.id, d.id);
});

/* ---------- Séries ---------- */

test("série en cours : gagnante, perdante, coupée par une session à 0", () => {
  assert.deepEqual(currentStreak([s("2026-01-01", 5, 0), s("2026-01-02", 5, 8), s("2026-01-03", 5, 9)]), { kind: "gain", length: 2 });
  assert.deepEqual(currentStreak([s("2026-01-01", 5, 8), s("2026-01-02", 5, 1), s("2026-01-03", 5, 0), s("2026-01-04", 5, 2)]), { kind: "perte", length: 3 });
  assert.deepEqual(currentStreak([s("2026-01-01", 5, 8), s("2026-01-02", 5, 5)]), { kind: "aucune", length: 0 });
  assert.deepEqual(currentStreak([s("2026-01-02", 5, 0), s("2026-01-01", 5, 8), s("2026-01-03", 5, 0)]), { kind: "perte", length: 2 }); // ordre par date
});

test("plus longues séries", () => {
  const list = [
    s("2026-01-01", 5, 9), s("2026-01-02", 5, 9), s("2026-01-03", 5, 9), // 3 gagnées
    s("2026-01-04", 5, 5), // égalité : coupe
    s("2026-01-05", 5, 9),
    s("2026-01-06", 5, 0), s("2026-01-07", 5, 0), // 2 perdues
    s("2026-01-08", 5, 9),
  ];
  assert.deepEqual(longestStreaks(list), { gain: 3, perte: 2 });
});

/* ---------- Courbe et drawdown ---------- */

test("courbe cumulée avec bankroll de départ", () => {
  const list = [s("2026-01-02", 10, 0), s("2026-01-01", 10, 30)];
  const c = cumulativeCurve(list, 100);
  assert.deepEqual(c.map((p) => p.value), [100, 120, 110]);
  assert.deepEqual(c.map((p) => p.net), [0, 20, -10]);
  assert.equal(c[1]!.date, "2026-01-01");
  assert.equal(c[2]!.sessionId, list[0]!.id);
});

test("plus gros recul (drawdown) : du sommet au creux suivant", () => {
  // cumul : +20, +50, +10, +30, −5, +40
  const list = [
    s("2026-01-01", 0, 20), s("2026-01-02", 0, 30), s("2026-01-03", 40, 0),
    s("2026-01-04", 0, 20), s("2026-01-05", 35, 0), s("2026-01-06", 0, 45),
  ];
  const dd = maxDrawdown(list);
  assert.equal(dd.amount, 55); // de +50 à −5
  assert.equal(dd.peakIndex, 2);
  assert.equal(dd.troughIndex, 5);
  assert.equal(dd.fromDate, "2026-01-02");
  assert.equal(dd.toDate, "2026-01-05");
  assert.equal(dd.current, 10); // 50 − 40
});

test("drawdown : pertes dès le départ, et que des gains", () => {
  const lose = maxDrawdown([s("2026-01-01", 10, 0), s("2026-01-02", 10, 0)]);
  assert.equal(lose.amount, 20);
  assert.equal(lose.peakIndex, 0);
  assert.equal(lose.fromDate, null);
  assert.equal(lose.current, 20);
  const win = maxDrawdown([s("2026-01-01", 0, 10), s("2026-01-02", 0, 10)]);
  assert.equal(win.amount, 0);
  assert.equal(win.peakIndex, -1);
  assert.equal(win.current, 0);
});

/* ---------- Regroupements ---------- */

test("résultats par format", () => {
  const list = [
    s("2026-01-01", 5, 10, { durationMin: 60 }),
    s("2026-01-02", 5, 0, { format: "tournoi", limite: "Tournoi 5 €", durationMin: 120 }),
    s("2026-01-03", 2, 6, { format: "sitgo", limite: "Sit & go 2 €", durationMin: 30 }),
    s("2026-01-04", 2, 0, { format: "sitgo", limite: "Sit & go 2 €", durationMin: 30 }),
  ];
  const f = byFormat(list);
  assert.equal(f.cash.count, 1);
  assert.equal(f.cash.hourly, 5);
  assert.equal(f.tournoi.net, -5);
  assert.equal(f.tournoi.roi, -1);
  assert.equal(f.sitgo.count, 2);
  assert.equal(f.sitgo.roi, 0.5);
  assert.equal(f.sitgo.minutes, 60);
  assert.equal(f.sitgo.winShare, 0.5);
});

test("résultats par mois, dans l'ordre chronologique", () => {
  const list = [s("2026-12-01", 5, 0), s("2026-11-15", 5, 12), s("2026-12-20", 5, 7), s("2026-11-02", 5, 5)];
  const m = byMonth(list);
  assert.deepEqual(m.map((x) => x.month), ["2026-11", "2026-12"]);
  assert.deepEqual(m.map((x) => x.net), [7, -3]);
  assert.deepEqual(m.map((x) => x.count), [2, 2]);
  assert.equal(m[0]!.label, "novembre 2026");
});

test("avec / sans tilt", () => {
  const t = tiltSummary([s("2026-01-01", 10, 0, { tilt: true }), s("2026-01-02", 10, 15), s("2026-01-03", 10, 4, { tilt: true })]);
  assert.equal(t.tilt.count, 2);
  assert.equal(t.tilt.net, -16);
  assert.equal(t.calm.net, 5);
  assert.equal(summarize([]).hourly, null);
});

/* ---------- Conseils de limite ---------- */

test("repères par défaut : 40 caves, 100 et 60 inscriptions", () => {
  assert.deepEqual({ ...DEFAULT_RULES }, { cashBuyIns: 40, tournamentBuyIns: 100, sitgoBuyIns: 60 });
  assert.equal(bankrollNeeded("cash", 5), 200);
  assert.equal(bankrollNeeded("tournoi", 5), 500);
  assert.equal(bankrollNeeded("sitgo", 2), 120);
});

test("limite cash conseillée selon la bankroll", () => {
  const a = adviseFormat(300, "cash");
  assert.equal(a.recommended?.label, "NL5");
  assert.equal(a.next?.label, "NL10");
  assert.equal(a.next?.needed, 400);
  assert.equal(a.next?.missing, 100);
  assert.equal(a.maxBuyIn, 7.5);
  assert.equal(adviseFormat(400, "cash").recommended?.label, "NL10"); // pile au seuil : OK
  const poor = adviseFormat(50, "cash");
  assert.equal(poor.recommended, null);
  assert.equal(poor.next?.label, "NL2");
  assert.equal(poor.next?.needed, 80);
  const neg = adviseFormat(-20, "cash");
  assert.equal(neg.maxBuyIn, 0);
  assert.equal(neg.recommended, null);
  const top = adviseFormat(1_000_000, "cash");
  assert.equal(top.recommended?.label, "NL200");
  assert.equal(top.next, null);
});

test("inscription max en tournoi et sit & go", () => {
  const all = adviseAll(320);
  assert.equal(all.tournoi.maxBuyIn, 3.2);
  assert.equal(all.tournoi.recommended?.buyIn, 2);
  assert.equal(all.tournoi.next?.buyIn, 5);
  assert.equal(all.tournoi.next?.needed, 500);
  assert.equal(all.sitgo.recommended?.buyIn, 5); // 5 × 60 = 300 ≤ 320
  assert.equal(all.sitgo.next?.needed, 600);
  assert.equal(adviseFormat(40, "tournoi").recommended, null); // 0,50 € × 100 = 50 €
});

test("repères réglables", () => {
  const rules = { cashBuyIns: 20, tournamentBuyIns: 50, sitgoBuyIns: 30 };
  assert.equal(adviseFormat(200, "cash", rules).recommended?.label, "NL10");
  assert.equal(bankrollNeeded("tournoi", 10, rules), 500);
});

test("lecture de la limite saisie", () => {
  assert.equal(parseStake("cash", "NL5"), 5);
  assert.equal(parseStake("cash", "nl 10 zoom"), 10);
  assert.equal(parseStake("cash", "0,02/0,05"), 5);
  assert.equal(parseStake("cash", "0.05 € / 0.10 €"), 10);
  assert.equal(parseStake("cash", "table rapide"), null);
  assert.equal(parseStake("tournoi", "Tournoi 5 €"), 5);
  assert.equal(parseStake("tournoi", "MTT du dimanche 2,50€"), 2.5);
  assert.equal(parseStake("sitgo", "€ 10"), 10);
  assert.equal(parseStake("sitgo", "3"), 3);
  assert.equal(parseStake("sitgo", "Sit & go 3 joueurs"), null);
  assert.equal(parseStake("sitgo", "Sit & go 3 joueurs 2 €"), 2);
  assert.equal(stakeOfSession(s("2026-01-01", 15, 0, { format: "tournoi", limite: "Grand tournoi" })), 15);
  assert.equal(stakeOfSession(s("2026-01-01", 15, 0, { format: "cash", limite: "rapide" })), null);
});

test("alerte « descends de limite »", () => {
  const today = "2026-12-03";
  const list = [s("2026-11-20", 10, 0, { limite: "NL10" }), s("2026-12-01", 5, 0, { format: "tournoi", limite: "Tournoi 5 €" })];
  const alerts = moveDownAlerts(350, list, today);
  assert.deepEqual(alerts.map((a) => a.format), ["cash", "tournoi"]);
  assert.equal(alerts[0]!.needed, 400);
  assert.equal(alerts[0]!.advice.recommended?.label, "NL5");
  assert.equal(alerts[1]!.needed, 500);
  assert.equal(alerts[1]!.advice.recommended?.buyIn, 2);
  assert.deepEqual(moveDownAlerts(500, list, today), []); // pile au seuil : pas d'alerte
  // limite jouée il y a plus de 30 jours : ignorée
  assert.deepEqual(moveDownAlerts(100, [s("2026-10-01", 10, 0, { limite: "NL10" })], today), []);
  // seule la DERNIÈRE limite jouée compte
  assert.deepEqual(moveDownAlerts(250, [s("2026-11-25", 10, 0, { limite: "NL10" }), s("2026-11-30", 5, 5, { limite: "NL5" })], today), []);
});

/* ---------- Limites personnelles ---------- */

test("statut des limites : perte du jour et du mois", () => {
  const today = "2026-12-03";
  const list = [
    s("2026-12-03", 20, 4), // −16 aujourd'hui
    s("2026-12-03", 5, 3), // −2
    s("2026-12-01", 30, 0), // −30 ce mois-ci
    s("2026-11-30", 50, 0), // autre mois
  ];
  const st = limitStatus(list, { lossPerDay: 20, lossPerMonth: 40, sessionMinutes: null, sessionsPerWeek: null }, today);
  assert.equal(st.length, 2);
  assert.equal(st[0]!.key, "lossPerDay");
  assert.equal(st[0]!.current, 18);
  assert.equal(st[0]!.level, "proche");
  assert.equal(st[1]!.current, 48);
  assert.equal(st[1]!.level, "depassee");
  const exact = limitStatus(list, { ...NO_LIMITS, lossPerDay: 18 }, today);
  assert.equal(exact[0]!.level, "atteinte");
  const winDay = limitStatus([s(today, 5, 50)], { ...NO_LIMITS, lossPerDay: 10 }, today);
  assert.equal(winDay[0]!.current, 0);
  assert.equal(winDay[0]!.level, "ok");
});

test("statut des limites : durée et sessions par semaine", () => {
  const today = "2026-12-03"; // jeudi ; semaine du lundi 30 novembre
  const list = [
    s("2026-11-29", 5, 5, { durationMin: 300 }), // dimanche précédent (hors semaine, dans les 7 jours)
    s("2026-11-30", 5, 5, { durationMin: 60 }),
    s("2026-12-02", 5, 5, { durationMin: 150 }),
    s("2026-12-03", 5, 5, { durationMin: 45 }),
    s("2026-11-20", 5, 5, { durationMin: 500 }), // trop ancien
  ];
  const st = limitStatus(list, { lossPerDay: null, lossPerMonth: null, sessionMinutes: 120, sessionsPerWeek: 3 }, today);
  const dur = st.find((c) => c.key === "sessionMinutes")!;
  assert.equal(dur.current, 300);
  assert.equal(dur.overCount, 2);
  assert.equal(dur.level, "depassee");
  const week = st.find((c) => c.key === "sessionsPerWeek")!;
  assert.equal(week.current, 3);
  assert.equal(week.level, "atteinte");
  const ok = limitStatus([s(today, 5, 5, { durationMin: 120 })], { ...NO_LIMITS, sessionMinutes: 120, sessionsPerWeek: 5 }, today);
  assert.equal(ok[0]!.level, "ok"); // pile la durée max : OK
  assert.equal(ok[1]!.level, "ok");
  assert.equal(limitStatus(list, NO_LIMITS, today).length, 0);
});

test("nettoyage des limites stockées", () => {
  assert.deepEqual(sanitizeLimits(null), NO_LIMITS);
  assert.deepEqual(sanitizeLimits({ lossPerDay: 20, lossPerMonth: -5, sessionMinutes: "90", sessionsPerWeek: 3 }), { lossPerDay: 20, lossPerMonth: null, sessionMinutes: null, sessionsPerWeek: 3 });
});

/* ---------- Dates ---------- */

test("outils de dates", () => {
  assert.equal(isISODate("2026-02-29"), false);
  assert.equal(isISODate("2028-02-29"), true);
  assert.equal(isISODate("03/12/2026"), false);
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(weekStart("2026-12-03"), "2026-11-30");
  assert.equal(weekStart("2026-12-06"), "2026-11-30"); // dimanche
  assert.equal(weekStart("2026-11-30"), "2026-11-30");
  assert.equal(todayISO(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.equal(monthLabel("2026-08"), "août 2026");
  assert.equal(monthLabel("2026-12", true), "déc. 2026");
  assert.equal(formatDateFR("2026-12-03"), "3 déc. 2026");
  assert.equal(formatDateFR("2026-07-14", false), "14 juil.");
  assert.equal(formatMinutes(95), "1 h 35");
  assert.equal(formatMinutes(120), "2 h");
  assert.equal(formatMinutes(45), "45 min");
});

/* ---------- Pause ---------- */

test("pause volontaire", () => {
  const now = 1_000_000_000_000;
  const p = startPause(72, now);
  assert.equal(p.until - p.since, 72 * 3_600_000);
  assert.equal(isPaused(p, now + 1000), true);
  assert.equal(isPaused(p, p.until), false);
  assert.equal(pauseRemaining(null, now), 0);
  assert.equal(pauseRemaining(p, now + 3_600_000), 71 * 3_600_000);
  assert.equal(formatRemaining(71 * 3_600_000), "2 j 23 h");
  assert.equal(formatRemaining(48 * 3_600_000), "2 j");
  assert.equal(formatRemaining(5 * 3_600_000 + 12 * 60_000), "5 h 12 min");
  assert.equal(formatRemaining(12 * 60_000 + 5000), "12 min");
  assert.equal(formatRemaining(30_000), "moins d'une minute");
});

/* ---------- Auto-test ---------- */

test("auto-test : 8 à 10 questions et niveaux", () => {
  assert.ok(SELF_TEST_QUESTIONS.length >= 8 && SELF_TEST_QUESTIONS.length <= 10);
  const no = SELF_TEST_QUESTIONS.map(() => false);
  assert.deepEqual(selfTestResult(no), { score: 0, total: SELF_TEST_QUESTIONS.length, level: "vert" });
  assert.equal(selfTestResult([true, false, true]).level, "orange");
  assert.equal(selfTestResult([true, true, true, false]).level, "rouge");
});

/* ---------- Saisie ---------- */

test("validation du formulaire de session", () => {
  const ok: SessionDraft = { date: "2026-12-03", format: "cash", limite: " NL5 ", buyIn: 5, cashOut: 7.456, durationMin: 90, tables: 2, notes: "  bien joué ", humeur: 4, tilt: false };
  assert.deepEqual(validateSession(ok), []);
  const sess = draftToSession(ok, "x1");
  assert.deepEqual(sess, { id: "x1", date: "2026-12-03", format: "cash", limite: "NL5", buyIn: 5, cashOut: 7.46, durationMin: 90, tables: 2, notes: "bien joué", humeur: 4 });
  assert.equal(draftToSession({ ...ok, limite: "", format: "sitgo" as GameFormat }, "x2").limite, "Sit & go");
  const bad = validateSession({ date: "", format: "cash", limite: "", buyIn: null, cashOut: -1, durationMin: 0, tables: 0 });
  assert.equal(bad.length, 5);
  assert.equal(validateSession({ ...ok, durationMin: 25 * 60 }).length, 1);
});

test("nettoyage des sessions stockées ou importées", () => {
  const raw = [
    { id: "a", date: "2026-12-01", format: "cash", limite: "NL5", buyIn: 5, cashOut: 8, durationMin: 60, humeur: 9, tilt: "oui" },
    { id: "a", date: "2026-12-02", format: "tournoi", limite: "T", buyIn: "5,5", cashOut: 0, durationMin: 30 },
    { id: "c", date: "pas une date", format: "cash", buyIn: 5, cashOut: 0, durationMin: 10 },
    { id: "d", date: "2026-12-02", format: "poker", buyIn: 5, cashOut: 0, durationMin: 10 },
    { id: "e", date: "2026-12-02", format: "cash", buyIn: -5, cashOut: 0, durationMin: 10 },
    null,
    "texte",
  ];
  const out = sanitizeSessions(raw);
  assert.equal(out.length, 2);
  assert.equal(out[0]!.humeur, undefined);
  assert.equal(out[0]!.tilt, undefined);
  assert.equal(out[1]!.buyIn, 5.5);
  assert.notEqual(out[1]!.id, "a"); // identifiant dupliqué corrigé
  assert.deepEqual(sanitizeSessions("n'importe quoi"), []);
});

/* ---------- Sauvegarde ---------- */

test("sauvegarde : aller-retour et erreurs lisibles", () => {
  const data = { "bankroll.sessions": [s("2026-12-01", 5, 8)], "bankroll.start": 100, "gate.accepted": true };
  const backup = makeBackup(data, new Date("2026-12-03T10:00:00Z"));
  const res = parseBackup(JSON.stringify(backup));
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.deepEqual(res.data, data);
    assert.equal(res.keys, 3);
    assert.equal(res.exportedAt, "2026-12-03T10:00:00.000Z");
  }
  const rawObj = parseBackup(JSON.stringify(data));
  assert.equal(rawObj.ok, true);
  for (const bad of ["", "   ", "{pas du json", "[1,2]", "42", "{}", JSON.stringify({ app: "autre", data: {} }), JSON.stringify({ "bankroll.sessions": "oups" })]) {
    const r = parseBackup(bad);
    assert.equal(r.ok, false, bad);
    if (!r.ok) assert.ok(r.error.length > 10);
  }
});
