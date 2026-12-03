/**
 * Bankroll et jeu responsable — accès au stockage et petits composants partagés
 * par les écrans « Bankroll » et « Jeu responsable ». Propriétaire : agent E.
 */
import { h, type Child } from "../ui/dom";
import { euros } from "../ui/components";
import { load, save } from "../data/storage";
import {
  sanitizeLimits,
  sanitizeSessions,
  isPaused,
  pauseRemaining,
  formatRemaining,
  type PauseState,
  type PersonalLimits,
  type Session,
} from "../core/bankroll";

/* ---------- Clés de stockage ---------- */
export const KEYS = {
  sessions: "bankroll.sessions",
  start: "bankroll.start",
  lastBackup: "bankroll.lastBackup",
  limits: "responsible.limits",
  pause: "responsible.pause",
  checklist: "responsible.checklist",
} as const;

export function loadSessions(): Session[] {
  return sanitizeSessions(load<unknown>(KEYS.sessions, []));
}
export function saveSessions(list: Session[]): void {
  save(KEYS.sessions, list);
}

/** Bankroll de départ (null = pas encore indiquée). */
export function loadStart(): number | null {
  const v = load<unknown>(KEYS.start, null);
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
}
export function saveStart(v: number): void {
  save(KEYS.start, v);
}

export function loadLimits(): PersonalLimits {
  return sanitizeLimits(load<unknown>(KEYS.limits, null));
}
export function saveLimits(l: PersonalLimits): void {
  save(KEYS.limits, l);
}

export function loadPause(): PauseState | null {
  const v = load<unknown>(KEYS.pause, null) as Partial<PauseState> | null;
  return v && typeof v.until === "number" && typeof v.since === "number" ? { since: v.since, until: v.until } : null;
}
export function savePause(p: PauseState | null): void {
  save(KEYS.pause, p);
}

/* ---------- Formatage ---------- */

/** +12,50 € / −3,00 € (signe toujours affiché, vrai signe moins). */
export function signedEuros(x: number): string {
  if (Math.abs(x) < 0.005) return euros(0);
  return (x > 0 ? "+" : "−") + euros(Math.abs(x));
}

export function toneOf(x: number): "good" | "bad" | "neutral" {
  return x > 0.004 ? "good" : x < -0.004 ? "bad" : "neutral";
}

/** « mardi 8 décembre à 14 h 05 » */
export function formatDateTime(ms: number): string {
  const d = new Date(ms);
  const day = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return `${day} à ${d.getHours()} h ${String(d.getMinutes()).padStart(2, "0")}`;
}

/* ---------- Bandeau de pause ---------- */

/** Bandeau « tu es en pause » (null si pas de pause en cours). */
export function pauseBanner(now: number, withLink: boolean): HTMLElement | null {
  const pause = loadPause();
  if (!isPaused(pause, now)) return null;
  return h(
    "div",
    { class: "br-pause", role: "status" },
    h("div", { class: "br-pause-icon", "aria-hidden": "true" }, "⏸️"),
    h(
      "div",
      null,
      h("strong", null, "Tu es en pause"),
      h("div", null, `Jusqu'à ${formatDateTime(pause!.until)} (encore ${formatRemaining(pauseRemaining(pause, now))}).`),
      h("div", { class: "small" }, "Bravo de t'écouter : faire une pause, c'est garder le contrôle."),
      withLink ? h("a", { href: "#/responsible", class: "small" }, "Gérer ma pause ›") : null,
    ),
  );
}

/* ---------- Fenêtre de confirmation (pas de confirm() : peu fiable dans une WebView) ---------- */

export interface ConfirmOptions {
  title: string;
  message: Child;
  ok: string;
  cancel: string;
  /** Style du bouton « ok » : danger pour une suppression. */
  tone?: "primary" | "danger" | "secondary";
  /** Style du bouton « annuler » (primary quand c'est le choix qu'on veut encourager). */
  cancelTone?: "primary" | "secondary" | "ghost";
}

const openDialogs = new Set<(answer: boolean) => void>();

export function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const previous = document.activeElement as HTMLElement | null;
    const close = (answer: boolean) => {
      if (!openDialogs.delete(close)) return;
      overlay.remove();
      document.removeEventListener("keydown", onKey);
      if (previous && document.contains(previous)) previous.focus();
      resolve(answer);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false);
    };
    const okBtn = h("button", { type: "button", class: `btn btn-${opts.tone ?? "primary"} btn-block`, onclick: () => close(true) }, opts.ok);
    const cancelBtn = h("button", { type: "button", class: `btn btn-${opts.cancelTone ?? "secondary"} btn-block`, onclick: () => close(false) }, opts.cancel);
    const overlay = h(
      "div",
      { class: "br-modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "br-modal-title", onclick: (e: Event) => { if (e.target === overlay) close(false); } },
      h("div", { class: "br-modal-box" },
        h("h2", { class: "panel-title", id: "br-modal-title" }, opts.title),
        h("div", { class: "br-modal-msg" }, opts.message),
        h("div", { class: "stack" }, okBtn, cancelBtn)),
    );
    document.body.appendChild(overlay);
    document.addEventListener("keydown", onKey);
    openDialogs.add(close);
    cancelBtn.focus();
  });
}

/** À appeler au nettoyage d'un écran : ferme une fenêtre restée ouverte. */
export function closeDialogs(): void {
  [...openDialogs].forEach((close) => close(false));
}

/** Bloc « titre + explication » réutilisé dans les deux écrans. */
export function explain(text: Child): HTMLElement {
  return h("p", { class: "small muted br-explain" }, text);
}
