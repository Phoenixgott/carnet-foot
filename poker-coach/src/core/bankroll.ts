/**
 * Bankroll et jeu responsable — calculs PURS (sans DOM, sans stockage). Propriétaire : agent E.
 *
 * Tous les montants sont en euros. Une session = une partie notée par l'utilisateur
 * (cash game, tournoi ou sit & go) : ce qu'il a mis (recaves comprises) et ce qu'il a récupéré.
 * Les fonctions qui dépendent de la date reçoivent « aujourd'hui » en paramètre (AAAA-MM-JJ)
 * pour rester testables.
 */

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type GameFormat = "cash" | "tournoi" | "sitgo";
export const FORMATS: readonly GameFormat[] = ["cash", "tournoi", "sitgo"];
export const FORMAT_LABELS: Record<GameFormat, string> = { cash: "Cash game", tournoi: "Tournoi", sitgo: "Sit & go" };

export interface Session {
  id: string;
  /** AAAA-MM-JJ */
  date: string;
  format: GameFormat;
  /** Limite ou description : « NL5 », « Tournoi 5 € », « Sit & go 2 € »… */
  limite: string;
  /** Total investi, recaves et re-entrées comprises (€). */
  buyIn: number;
  /** Ce qui a été récupéré en fin de session (€). 0 si tout perdu. */
  cashOut: number;
  durationMin: number;
  tables?: number;
  notes?: string;
  /** 1 (très mal) à 5 (très bien). */
  humeur?: number;
  /** A joué énervé / frustré. */
  tilt?: boolean;
}

/* ------------------------------------------------------------------ */
/* Petits outils                                                       */
/* ------------------------------------------------------------------ */

/** Arrondi au centime (évite 0,1 + 0,2 = 0,30000000000000004). */
export function round2(x: number): number {
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

export function sessionNet(s: Pick<Session, "buyIn" | "cashOut">): number {
  return round2(s.cashOut - s.buyIn);
}

/** Copie triée de la plus ancienne à la plus récente (tri stable : même date = ordre de saisie). */
export function sortByDate<T extends Pick<Session, "date">>(sessions: readonly T[]): T[] {
  return [...sessions].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export function isISODate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Date locale du téléphone au format AAAA-MM-JJ. */
export function todayISO(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** Lundi de la semaine qui contient cette date. */
export function weekStart(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = dimanche
  return addDays(iso, -((day + 6) % 7));
}

/** « 2026-12 » → « décembre 2026 » */
export function monthLabel(month: string, short = false): string {
  const [y, m] = month.split("-");
  const names = short ? MOIS_COURTS : MOIS;
  return `${names[Number(m) - 1] ?? "?"} ${y}`;
}

/** « 2026-12-03 » → « 3 déc. 2026 » */
export function formatDateFR(iso: string, withYear = true): string {
  if (!isISODate(iso)) return iso;
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return `${d} ${MOIS_COURTS[m - 1]}${withYear ? ` ${y}` : ""}`;
}

/** 95 → « 1 h 35 », 45 → « 45 min », 120 → « 2 h » */
export function formatMinutes(min: number): string {
  const m = Math.max(0, Math.round(min));
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  if (hh === 0) return `${mm} min`;
  return mm === 0 ? `${hh} h` : `${hh} h ${String(mm).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------ */
/* Statistiques                                                        */
/* ------------------------------------------------------------------ */

export function totalNet(sessions: readonly Session[]): number {
  return round2(sessions.reduce((acc, s) => acc + (s.cashOut - s.buyIn), 0));
}

/** Gain (ou perte) moyen par heure de jeu ; null si aucune durée. */
export function hourlyRate(sessions: readonly Session[]): number | null {
  const minutes = sessions.reduce((acc, s) => acc + Math.max(0, s.durationMin), 0);
  if (minutes <= 0) return null;
  return round2(totalNet(sessions) / (minutes / 60));
}

/** Retour sur investissement : (récupéré − investi) / investi ; null si rien investi. 0,15 = +15 %. */
export function roi(sessions: readonly Session[]): number | null {
  const invested = sessions.reduce((acc, s) => acc + s.buyIn, 0);
  if (invested <= 0) return null;
  const back = sessions.reduce((acc, s) => acc + s.cashOut, 0);
  return (back - invested) / invested;
}

/** Part des sessions gagnantes (résultat > 0) ; null si aucune session. */
export function winShare(sessions: readonly Session[]): number | null {
  if (sessions.length === 0) return null;
  return sessions.filter((s) => sessionNet(s) > 0).length / sessions.length;
}

/** Meilleure session (la plus récente en cas d'égalité). */
export function bestSession(sessions: readonly Session[]): Session | null {
  let best: Session | null = null;
  for (const s of sortByDate(sessions)) if (!best || sessionNet(s) >= sessionNet(best)) best = s;
  return best;
}

/** Pire session (la plus récente en cas d'égalité). */
export function worstSession(sessions: readonly Session[]): Session | null {
  let worst: Session | null = null;
  for (const s of sortByDate(sessions)) if (!worst || sessionNet(s) <= sessionNet(worst)) worst = s;
  return worst;
}

export interface Streak {
  /** « aucune » : pas de session, ou dernière session à l'équilibre (0 €). */
  kind: "gain" | "perte" | "aucune";
  length: number;
}

/** Série en cours : nombre de dernières sessions d'affilée gagnantes (ou perdantes). Une session à 0 € coupe la série. */
export function currentStreak(sessions: readonly Session[]): Streak {
  const sorted = sortByDate(sessions);
  const last = sorted[sorted.length - 1];
  if (!last || sessionNet(last) === 0) return { kind: "aucune", length: 0 };
  const sign = Math.sign(sessionNet(last));
  let length = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (Math.sign(sessionNet(sorted[i]!)) !== sign) break;
    length++;
  }
  return { kind: sign > 0 ? "gain" : "perte", length };
}

/** Plus longues séries gagnante et perdante de tout l'historique. */
export function longestStreaks(sessions: readonly Session[]): { gain: number; perte: number } {
  let gain = 0, perte = 0, run = 0, sign = 0;
  for (const s of sortByDate(sessions)) {
    const sg = Math.sign(sessionNet(s));
    run = sg !== 0 && sg === sign ? run + 1 : sg !== 0 ? 1 : 0;
    sign = sg;
    if (sg > 0) gain = Math.max(gain, run);
    if (sg < 0) perte = Math.max(perte, run);
  }
  return { gain, perte };
}

export interface CurvePoint {
  /** 0 = point de départ (avant toute session), puis 1, 2, 3… */
  index: number;
  /** Date de la session (date de la première session pour le point de départ ; "" si aucune). */
  date: string;
  /** Total cumulé après cette session (départ compris). */
  value: number;
  /** Résultat de la session (0 pour le point de départ). */
  net: number;
  sessionId: string | null;
}

/** Courbe cumulée : un point de départ puis un point par session, dans l'ordre chronologique. */
export function cumulativeCurve(sessions: readonly Session[], start = 0): CurvePoint[] {
  const sorted = sortByDate(sessions);
  const points: CurvePoint[] = [{ index: 0, date: sorted[0]?.date ?? "", value: round2(start), net: 0, sessionId: null }];
  let acc = start;
  sorted.forEach((s, i) => {
    const net = sessionNet(s);
    acc = round2(acc + net);
    points.push({ index: i + 1, date: s.date, value: acc, net, sessionId: s.id });
  });
  return points;
}

export interface Drawdown {
  /** Plus grosse baisse (≥ 0) entre un sommet de la courbe et le creux qui suit. */
  amount: number;
  /** Indices dans la courbe cumulée (0 = départ) du sommet et du creux ; -1 si aucune baisse. */
  peakIndex: number;
  troughIndex: number;
  fromDate: string | null;
  toDate: string | null;
  /** Baisse actuelle : distance entre le plus haut atteint et le niveau actuel (≥ 0). */
  current: number;
}

/** Plus gros recul (drawdown) de la courbe cumulée, en partant de 0. */
export function maxDrawdown(sessions: readonly Session[]): Drawdown {
  const curve = cumulativeCurve(sessions, 0);
  let peak = curve[0]!.value, peakIdx = 0;
  let best: Drawdown = { amount: 0, peakIndex: -1, troughIndex: -1, fromDate: null, toDate: null, current: 0 };
  for (const p of curve) {
    if (p.value > peak) {
      peak = p.value;
      peakIdx = p.index;
    }
    const dd = round2(peak - p.value);
    if (dd > best.amount) {
      best = {
        amount: dd,
        peakIndex: peakIdx,
        troughIndex: p.index,
        fromDate: peakIdx === 0 ? null : curve[peakIdx]!.date,
        toDate: p.date,
        current: 0,
      };
    }
  }
  best.current = round2(peak - curve[curve.length - 1]!.value);
  return best;
}

export interface GroupSummary {
  count: number;
  net: number;
  buyIn: number;
  cashOut: number;
  minutes: number;
  hourly: number | null;
  roi: number | null;
  winShare: number | null;
}

export function summarize(sessions: readonly Session[]): GroupSummary {
  return {
    count: sessions.length,
    net: totalNet(sessions),
    buyIn: round2(sessions.reduce((a, s) => a + s.buyIn, 0)),
    cashOut: round2(sessions.reduce((a, s) => a + s.cashOut, 0)),
    minutes: sessions.reduce((a, s) => a + Math.max(0, s.durationMin), 0),
    hourly: hourlyRate(sessions),
    roi: roi(sessions),
    winShare: winShare(sessions),
  };
}

export function byFormat(sessions: readonly Session[]): Record<GameFormat, GroupSummary> {
  return {
    cash: summarize(sessions.filter((s) => s.format === "cash")),
    tournoi: summarize(sessions.filter((s) => s.format === "tournoi")),
    sitgo: summarize(sessions.filter((s) => s.format === "sitgo")),
  };
}

export interface MonthSummary extends GroupSummary {
  /** AAAA-MM */
  month: string;
  label: string;
}

/** Résultats mois par mois, du plus ancien au plus récent (seuls les mois joués). */
export function byMonth(sessions: readonly Session[]): MonthSummary[] {
  const groups = new Map<string, Session[]>();
  for (const s of sortByDate(sessions)) {
    const k = s.date.slice(0, 7);
    const g = groups.get(k);
    if (g) g.push(s);
    else groups.set(k, [s]);
  }
  return [...groups.entries()].map(([month, list]) => ({ month, label: monthLabel(month), ...summarize(list) }));
}

/** Comparaison des sessions jouées avec / sans tilt. */
export function tiltSummary(sessions: readonly Session[]): { tilt: GroupSummary; calm: GroupSummary } {
  return { tilt: summarize(sessions.filter((s) => s.tilt)), calm: summarize(sessions.filter((s) => !s.tilt)) };
}

export interface BankrollStats extends GroupSummary {
  best: Session | null;
  worst: Session | null;
  streak: Streak;
  longest: { gain: number; perte: number };
  drawdown: Drawdown;
  /** ROI sur l'ensemble tournois + sit & go (null s'il n'y en a pas). */
  tournamentRoi: number | null;
  /** Résultat moyen par session (null si aucune). */
  average: number | null;
}

export function computeStats(sessions: readonly Session[]): BankrollStats {
  const base = summarize(sessions);
  return {
    ...base,
    best: bestSession(sessions),
    worst: worstSession(sessions),
    streak: currentStreak(sessions),
    longest: longestStreaks(sessions),
    drawdown: maxDrawdown(sessions),
    tournamentRoi: roi(sessions.filter((s) => s.format !== "cash")),
    average: sessions.length ? round2(base.net / sessions.length) : null,
  };
}

/* ------------------------------------------------------------------ */
/* Gestion de bankroll : quelle limite jouer ?                         */
/* ------------------------------------------------------------------ */

/** Repères prudents (réglables) : nombre de caves / d'inscriptions à avoir en bankroll. */
export interface BankrollRules {
  /** Cash game : caves de 100 grosses blindes. */
  cashBuyIns: number;
  /** Tournois (MTT) : inscriptions. */
  tournamentBuyIns: number;
  /** Sit & go : inscriptions. */
  sitgoBuyIns: number;
}
export const DEFAULT_RULES: Readonly<BankrollRules> = { cashBuyIns: 40, tournamentBuyIns: 100, sitgoBuyIns: 60 };
/** Une cave de cash game = 100 grosses blindes. */
export const BIG_BLINDS_PER_BUYIN = 100;

export interface StakeLevel {
  /** « NL5 », « 5 € » */
  label: string;
  /** Montant d'une cave (cash, 100 BB) ou d'une inscription (tournoi, sit & go), en €. */
  buyIn: number;
  /** Cash uniquement : « 0,02 € / 0,05 € » */
  blinds?: string;
}

export const CASH_LEVELS: readonly StakeLevel[] = [
  { label: "NL2", buyIn: 2, blinds: "0,01 € / 0,02 €" },
  { label: "NL5", buyIn: 5, blinds: "0,02 € / 0,05 €" },
  { label: "NL10", buyIn: 10, blinds: "0,05 € / 0,10 €" },
  { label: "NL25", buyIn: 25, blinds: "0,10 € / 0,25 €" },
  { label: "NL50", buyIn: 50, blinds: "0,25 € / 0,50 €" },
  { label: "NL100", buyIn: 100, blinds: "0,50 € / 1 €" },
  { label: "NL200", buyIn: 200, blinds: "1 € / 2 €" },
];

const TOURNAMENT_STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200];
const euroLabel = (x: number) => `${String(x).replace(".", ",")}${Number.isInteger(x) ? "" : "0"}\u00a0€`;
export const TOURNAMENT_LEVELS: readonly StakeLevel[] = TOURNAMENT_STEPS.map((b) => ({ label: euroLabel(b), buyIn: b }));

export function levelsFor(format: GameFormat): readonly StakeLevel[] {
  return format === "cash" ? CASH_LEVELS : TOURNAMENT_LEVELS;
}

export function buyInsRequired(format: GameFormat, rules: BankrollRules = DEFAULT_RULES): number {
  return format === "cash" ? rules.cashBuyIns : format === "tournoi" ? rules.tournamentBuyIns : rules.sitgoBuyIns;
}

/** Bankroll nécessaire pour jouer une cave / inscription de ce montant. */
export function bankrollNeeded(format: GameFormat, buyIn: number, rules: BankrollRules = DEFAULT_RULES): number {
  return round2(buyIn * buyInsRequired(format, rules));
}

export interface LimitAdvice {
  format: GameFormat;
  bankroll: number;
  buyInsRequired: number;
  /** Cave / inscription maximale conseillée = bankroll ÷ nombre requis (0 si bankroll ≤ 0). */
  maxBuyIn: number;
  /** Plus haute limite de l'échelle accessible (null si même la plus petite est trop chère). */
  recommended: StakeLevel | null;
  /** Limite suivante, avec la bankroll nécessaire et ce qui manque (null si déjà au sommet). */
  next: (StakeLevel & { needed: number; missing: number }) | null;
}

export function adviseFormat(bankroll: number, format: GameFormat, rules: BankrollRules = DEFAULT_RULES): LimitAdvice {
  const n = buyInsRequired(format, rules);
  const levels = levelsFor(format);
  const safe = Math.max(0, bankroll);
  let recommended: StakeLevel | null = null;
  let next: LimitAdvice["next"] = null;
  for (const lv of levels) {
    const needed = bankrollNeeded(format, lv.buyIn, rules);
    if (safe + 1e-9 >= needed) recommended = lv;
    else {
      next = { ...lv, needed, missing: round2(needed - safe) };
      break;
    }
  }
  return { format, bankroll: round2(bankroll), buyInsRequired: n, maxBuyIn: round2(safe / n), recommended, next };
}

export function adviseAll(bankroll: number, rules: BankrollRules = DEFAULT_RULES): Record<GameFormat, LimitAdvice> {
  return {
    cash: adviseFormat(bankroll, "cash", rules),
    tournoi: adviseFormat(bankroll, "tournoi", rules),
    sitgo: adviseFormat(bankroll, "sitgo", rules),
  };
}

const NUM = String.raw`(\d+(?:[.,]\d+)?)`;
const toNum = (s: string) => Number(s.replace(",", "."));

/**
 * Lit la mise d'une limite saisie à la main.
 * Cash : « NL5 », « nl 10 » → 5, 10 (cave de 100 BB en €) ; « 0,02/0,05 » → 5.
 * Tournoi / sit & go : « Tournoi 5 € », « 2,50€ », « € 10 », « 5 » → montant de l'inscription.
 * null si illisible.
 */
export function parseStake(format: GameFormat, limite: string): number | null {
  const t = limite.trim();
  if (format === "cash") {
    const nl = new RegExp(String.raw`n\s*l\s*` + NUM, "i").exec(t);
    if (nl) return toNum(nl[1]!);
    const blinds = new RegExp(NUM + String.raw`\s*€?\s*/\s*` + NUM).exec(t);
    if (blinds) return round2(toNum(blinds[2]!) * BIG_BLINDS_PER_BUYIN);
    return null;
  }
  const after = new RegExp(NUM + String.raw`\s*(?:€|eur)`, "i").exec(t);
  if (after) return toNum(after[1]!);
  const before = new RegExp(String.raw`€\s*` + NUM).exec(t);
  if (before) return toNum(before[1]!);
  const only = new RegExp(String.raw`^` + NUM + String.raw`$`).exec(t);
  if (only) return toNum(only[1]!);
  return null;
}

/** Mise d'une session : limite lue dans la description, sinon (tournoi / sit & go) le montant investi. */
export function stakeOfSession(s: Session): number | null {
  const parsed = parseStake(s.format, s.limite);
  if (parsed !== null && parsed > 0) return parsed;
  if (s.format !== "cash" && s.buyIn > 0) return s.buyIn;
  return null;
}

export interface LevelAlert {
  format: GameFormat;
  /** Limite jouée récemment (telle que saisie). */
  limite: string;
  stake: number;
  /** Bankroll conseillée pour cette limite. */
  needed: number;
  bankroll: number;
  /** Où redescendre (null : même la plus petite limite est trop chère). */
  advice: LimitAdvice;
}

/**
 * Alerte « descends de limite » : pour chaque format joué dans les 30 derniers jours,
 * si la bankroll actuelle est sous le seuil conseillé pour la dernière limite jouée.
 */
export function moveDownAlerts(
  bankroll: number,
  sessions: readonly Session[],
  today: string,
  rules: BankrollRules = DEFAULT_RULES,
): LevelAlert[] {
  const since = addDays(today, -30);
  const sorted = sortByDate(sessions);
  const alerts: LevelAlert[] = [];
  for (const format of FORMATS) {
    const last = [...sorted].reverse().find((s) => s.format === format && s.date >= since && s.date <= today);
    if (!last) continue;
    const stake = stakeOfSession(last);
    if (stake === null) continue;
    const needed = bankrollNeeded(format, stake, rules);
    if (bankroll + 1e-9 < needed) {
      alerts.push({ format, limite: last.limite, stake, needed, bankroll: round2(bankroll), advice: adviseFormat(bankroll, format, rules) });
    }
  }
  return alerts;
}

/* ------------------------------------------------------------------ */
/* Limites personnelles (jeu responsable)                              */
/* ------------------------------------------------------------------ */

export interface PersonalLimits {
  /** Perte maximale sur une journée (€). */
  lossPerDay: number | null;
  /** Perte maximale sur un mois calendaire (€). */
  lossPerMonth: number | null;
  /** Durée maximale d'une session (minutes). */
  sessionMinutes: number | null;
  /** Nombre maximal de sessions par semaine (du lundi au dimanche). */
  sessionsPerWeek: number | null;
}
export const NO_LIMITS: Readonly<PersonalLimits> = { lossPerDay: null, lossPerMonth: null, sessionMinutes: null, sessionsPerWeek: null };

export type LimitLevel = "ok" | "proche" | "atteinte" | "depassee";

export interface LimitCheck {
  key: keyof PersonalLimits;
  max: number;
  /** Perte du jour / du mois (≥ 0), plus longue session des 7 derniers jours, sessions de la semaine. */
  current: number;
  /** current / max */
  ratio: number;
  level: LimitLevel;
  /** Durée : nombre de sessions trop longues sur les 7 derniers jours. */
  overCount?: number;
}

function levelOf(current: number, max: number): LimitLevel {
  if (current > max + 1e-9) return "depassee";
  if (current >= max - 1e-9 && current > 0) return "atteinte";
  if (current >= 0.8 * max && current > 0) return "proche";
  return "ok";
}

/** État de chaque limite personnelle définie (les limites non définies ou ≤ 0 sont ignorées). */
export function limitStatus(sessions: readonly Session[], limits: PersonalLimits, today: string): LimitCheck[] {
  const out: LimitCheck[] = [];
  const valid = (x: number | null): x is number => typeof x === "number" && Number.isFinite(x) && x > 0;
  const lossOf = (list: readonly Session[]) => Math.max(0, -totalNet(list));

  if (valid(limits.lossPerDay)) {
    const current = lossOf(sessions.filter((s) => s.date === today));
    out.push({ key: "lossPerDay", max: limits.lossPerDay, current, ratio: current / limits.lossPerDay, level: levelOf(current, limits.lossPerDay) });
  }
  if (valid(limits.lossPerMonth)) {
    const month = today.slice(0, 7);
    const current = lossOf(sessions.filter((s) => s.date.slice(0, 7) === month && s.date <= today));
    out.push({ key: "lossPerMonth", max: limits.lossPerMonth, current, ratio: current / limits.lossPerMonth, level: levelOf(current, limits.lossPerMonth) });
  }
  if (valid(limits.sessionMinutes)) {
    const max = limits.sessionMinutes;
    const since = addDays(today, -6);
    const recent = sessions.filter((s) => s.date >= since && s.date <= today);
    const current = recent.reduce((m, s) => Math.max(m, s.durationMin), 0);
    const overCount = recent.filter((s) => s.durationMin > max).length;
    out.push({ key: "sessionMinutes", max, current, ratio: current / max, level: current > max ? "depassee" : "ok", overCount });
  }
  if (valid(limits.sessionsPerWeek)) {
    const max = limits.sessionsPerWeek;
    const start = weekStart(today);
    const current = sessions.filter((s) => s.date >= start && s.date <= today).length;
    out.push({ key: "sessionsPerWeek", max, current, ratio: current / max, level: levelOf(current, max) });
  }
  return out;
}

/** Nettoie des limites lues dans le stockage (valeurs absurdes → null). */
export function sanitizeLimits(raw: unknown): PersonalLimits {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const pos = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
  return { lossPerDay: pos(o.lossPerDay), lossPerMonth: pos(o.lossPerMonth), sessionMinutes: pos(o.sessionMinutes), sessionsPerWeek: pos(o.sessionsPerWeek) };
}

/* ------------------------------------------------------------------ */
/* Pause volontaire                                                    */
/* ------------------------------------------------------------------ */

export interface PauseState {
  /** Début et fin de la pause (millisecondes depuis 1970). */
  since: number;
  until: number;
}

export const PAUSE_OPTIONS: readonly { hours: number; label: string }[] = [
  { hours: 24, label: "24 heures" },
  { hours: 72, label: "72 heures" },
  { hours: 168, label: "7 jours" },
];

export function startPause(hours: number, now: number): PauseState {
  return { since: now, until: now + hours * 3_600_000 };
}

/** Temps restant (ms) ; 0 si pas de pause ou pause terminée. */
export function pauseRemaining(pause: PauseState | null | undefined, now: number): number {
  if (!pause || typeof pause.until !== "number") return 0;
  return Math.max(0, pause.until - now);
}

export function isPaused(pause: PauseState | null | undefined, now: number): boolean {
  return pauseRemaining(pause, now) > 0;
}

/** Durée lisible : « 2 j 5 h », « 5 h 12 min », « 12 min », « moins d'une minute ». */
export function formatRemaining(ms: number): string {
  if (ms < 60_000) return "moins d'une minute";
  const totalMin = Math.floor(ms / 60_000);
  const d = Math.floor(totalMin / 1440);
  const hh = Math.floor((totalMin % 1440) / 60);
  const mm = totalMin % 60;
  if (d > 0) return hh > 0 ? `${d} j ${hh} h` : `${d} j`;
  if (hh > 0) return mm > 0 ? `${hh} h ${mm} min` : `${hh} h`;
  return `${mm} min`;
}

/* ------------------------------------------------------------------ */
/* Auto-test « Mon jeu est-il sous contrôle ? »                        */
/* ------------------------------------------------------------------ */

/**
 * Questions oui/non inspirées de l'Indice canadien du jeu excessif (ICJE / PGSI)
 * et du test « Lie/Bet ». Période : les 12 derniers mois. Ce n'est pas un diagnostic.
 */
export const SELF_TEST_QUESTIONS: readonly string[] = [
  "As-tu déjà joué plus d'argent que ce que tu pouvais te permettre de perdre ?",
  "As-tu eu besoin de jouer des sommes de plus en plus grosses pour ressentir la même excitation ?",
  "Es-tu revenu jouer un autre jour pour essayer de « te refaire » (récupérer l'argent perdu) ?",
  "As-tu emprunté de l'argent ou vendu quelque chose pour pouvoir jouer ?",
  "As-tu déjà senti que tu avais peut-être un problème avec le jeu ?",
  "Le jeu t'a-t-il causé du stress, de l'anxiété ou des problèmes de sommeil ?",
  "Des proches t'ont-ils fait des remarques sur ta façon de jouer, même si tu n'étais pas d'accord ?",
  "Le jeu a-t-il causé des soucis d'argent à toi ou à ton foyer ?",
  "T'es-tu senti coupable de ta façon de jouer ou de ce qui se passe quand tu joues ?",
  "As-tu déjà caché ou minimisé à tes proches le temps ou l'argent passés à jouer ?",
];

export type SelfTestLevel = "vert" | "orange" | "rouge";
export interface SelfTestResult {
  score: number;
  total: number;
  level: SelfTestLevel;
}

/** 0 « oui » → vert ; 1 ou 2 → orange (signaux à surveiller) ; 3 ou plus → rouge (en parler, de l'aide existe). */
export function selfTestResult(answers: readonly boolean[]): SelfTestResult {
  const score = answers.filter(Boolean).length;
  return { score, total: answers.length, level: score === 0 ? "vert" : score <= 2 ? "orange" : "rouge" };
}

/* ------------------------------------------------------------------ */
/* Saisie, nettoyage et sauvegarde                                     */
/* ------------------------------------------------------------------ */

/** Champs d'un formulaire de session (valeurs encore à vérifier). */
export interface SessionDraft {
  date: string;
  format: GameFormat;
  limite: string;
  buyIn: number | null;
  cashOut: number | null;
  durationMin: number | null;
  tables?: number | null;
  notes?: string;
  humeur?: number | null;
  tilt?: boolean;
}

/** Erreurs de saisie en français (tableau vide = tout est bon). */
export function validateSession(d: SessionDraft): string[] {
  const errors: string[] = [];
  if (!isISODate(d.date)) errors.push("Choisis la date de la session.");
  if (!FORMATS.includes(d.format)) errors.push("Choisis le format : cash game, tournoi ou sit & go.");
  if (d.buyIn === null || !Number.isFinite(d.buyIn) || d.buyIn < 0) errors.push("Indique combien tu as mis (0 ou plus).");
  if (d.cashOut === null || !Number.isFinite(d.cashOut) || d.cashOut < 0) errors.push("Indique combien tu as récupéré (0 si tu as tout perdu).");
  if (d.durationMin === null || !Number.isFinite(d.durationMin) || d.durationMin <= 0) errors.push("Indique la durée de la session, même à peu près.");
  else if (d.durationMin > 24 * 60) errors.push("Une session ne peut pas durer plus de 24 heures.");
  if (d.tables !== undefined && d.tables !== null && (!Number.isInteger(d.tables) || d.tables < 1 || d.tables > 24)) errors.push("Le nombre de tables doit être entre 1 et 24.");
  return errors;
}

/** Transforme un brouillon valide en session. */
export function draftToSession(d: SessionDraft, id: string): Session {
  const s: Session = {
    id,
    date: d.date,
    format: d.format,
    limite: d.limite.trim() || FORMAT_LABELS[d.format],
    buyIn: round2(d.buyIn ?? 0),
    cashOut: round2(d.cashOut ?? 0),
    durationMin: Math.round(d.durationMin ?? 0),
  };
  if (d.tables) s.tables = d.tables;
  if (d.notes && d.notes.trim()) s.notes = d.notes.trim();
  if (d.humeur && d.humeur >= 1 && d.humeur <= 5) s.humeur = Math.round(d.humeur);
  if (d.tilt) s.tilt = true;
  return s;
}

/** Relit des sessions venues du stockage ou d'une sauvegarde : écarte les entrées abîmées. */
export function sanitizeSessions(raw: unknown): Session[] {
  if (!Array.isArray(raw)) return [];
  const out: Session[] = [];
  const seen = new Set<string>();
  raw.forEach((r, i) => {
    if (!r || typeof r !== "object") return;
    const o = r as Record<string, unknown>;
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v.replace(",", "."))) ? Number(v.replace(",", ".")) : null);
    const buyIn = num(o.buyIn), cashOut = num(o.cashOut), durationMin = num(o.durationMin);
    if (!isISODate(o.date) || !FORMATS.includes(o.format as GameFormat)) return;
    if (buyIn === null || cashOut === null || buyIn < 0 || cashOut < 0) return;
    let id = typeof o.id === "string" && o.id ? o.id : `s-import-${i}`;
    while (seen.has(id)) id += "b";
    seen.add(id);
    const s: Session = {
      id,
      date: o.date,
      format: o.format as GameFormat,
      limite: typeof o.limite === "string" ? o.limite : "",
      buyIn: round2(buyIn),
      cashOut: round2(cashOut),
      durationMin: durationMin !== null && durationMin > 0 ? Math.round(durationMin) : 0,
    };
    const tables = num(o.tables);
    if (tables !== null && tables >= 1) s.tables = Math.round(tables);
    if (typeof o.notes === "string" && o.notes) s.notes = o.notes;
    const humeur = num(o.humeur);
    if (humeur !== null && humeur >= 1 && humeur <= 5) s.humeur = Math.round(humeur);
    if (o.tilt === true) s.tilt = true;
    out.push(s);
  });
  return out;
}

export const BACKUP_APP = "poker-coach";

export interface Backup {
  app: typeof BACKUP_APP;
  version: 1;
  /** Date et heure de l'export (ISO). */
  exportedAt: string;
  data: Record<string, unknown>;
}

export function makeBackup(data: Record<string, unknown>, now: Date): Backup {
  return { app: BACKUP_APP, version: 1, exportedAt: now.toISOString(), data };
}

export type BackupParse = { ok: true; data: Record<string, unknown>; keys: number; exportedAt: string | null } | { ok: false; error: string };

const isPlainObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Lit le texte d'une sauvegarde (format Poker Coach ou objet clé → valeur brut). */
export function parseBackup(text: string): BackupParse {
  const t = text.trim().replace(/^﻿/, "");
  if (!t) return { ok: false, error: "Le texte est vide. Colle le contenu de ta sauvegarde." };
  let parsed: unknown;
  try {
    parsed = JSON.parse(t);
  } catch {
    return { ok: false, error: "Ce texte n'est pas une sauvegarde lisible. Vérifie que tu as tout copié, du premier « { » au dernier « } »." };
  }
  if (!isPlainObject(parsed)) return { ok: false, error: "Ce texte ne ressemble pas à une sauvegarde de Poker Coach." };
  let data: Record<string, unknown>;
  let exportedAt: string | null = null;
  if ("app" in parsed || "data" in parsed) {
    if (parsed.app !== BACKUP_APP || !isPlainObject(parsed.data)) return { ok: false, error: "Ce fichier ne vient pas de Poker Coach." };
    data = parsed.data;
    exportedAt = typeof parsed.exportedAt === "string" ? parsed.exportedAt : null;
  } else {
    data = parsed;
  }
  const keys = Object.keys(data).length;
  if (keys === 0) return { ok: false, error: "Cette sauvegarde ne contient aucune donnée." };
  if ("bankroll.sessions" in data && !Array.isArray(data["bankroll.sessions"])) {
    return { ok: false, error: "Les sessions de cette sauvegarde sont abîmées : import annulé." };
  }
  return { ok: true, data, keys, exportedAt };
}
