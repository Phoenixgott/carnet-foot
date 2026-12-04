/**
 * Table d'entraînement — statistiques de séance (stockage "table.stats") et réglages ("table.settings").
 */
import type { BotStyle, GameState } from "../../core/game";
import type { HandReview } from "../../core/coach";
import { load, save } from "../../data/storage";

/* ---------------- Réglages ---------------- */

export const BLIND_LEVELS: readonly { sb: number; bb: number }[] = [
  { sb: 1, bb: 2 },
  { sb: 5, bb: 10 },
  { sb: 25, bb: 50 },
  { sb: 50, bb: 100 },
];

export const STACK_CHOICES: readonly number[] = [50, 100, 200];

export interface TableSettings {
  /** Nombre d'adversaires (1 à 5). */
  opponents: number;
  /** Styles tirés au hasard à chaque nouvelle partie. */
  mix: boolean;
  /** Styles choisis (un par adversaire, utilisé si !mix). */
  styles: BotStyle[];
  /** Tapis de départ en grosses blindes. */
  stackBB: number;
  /** Index dans BLIND_LEVELS. */
  blinds: number;
  /** Coach activé. */
  coach: boolean;
  /** Identifiant de la partie en cours (pour ne compter chaque main qu'une fois). */
  gameId: string | null;
}

const DEFAULT_SETTINGS: TableSettings = {
  opponents: 3,
  mix: true,
  styles: ["requin", "station", "fou", "prudent", "debutant"],
  stackBB: 100,
  blinds: 0,
  coach: true,
  gameId: null,
};

export function loadSettings(): TableSettings {
  const s = load<Partial<TableSettings>>("table.settings", {});
  const out: TableSettings = { ...DEFAULT_SETTINGS, ...s };
  out.opponents = Math.min(5, Math.max(1, Math.round(Number(out.opponents) || 3)));
  if (!Array.isArray(out.styles) || out.styles.length < 5) out.styles = DEFAULT_SETTINGS.styles.slice();
  if (!STACK_CHOICES.includes(out.stackBB)) out.stackBB = 100;
  if (!BLIND_LEVELS[out.blinds]) out.blinds = 0;
  return out;
}

export function saveSettings(s: TableSettings): void {
  save("table.settings", s);
}

/* ---------------- Statistiques ---------------- */

export interface TableStats {
  /** Mains jouées (où le héros a reçu des cartes). */
  hands: number;
  /** Gains / pertes cumulés, en grosses blindes. */
  netBB: number;
  /** Mains où le héros a mis des jetons volontairement avant le flop (VPIP). */
  vpip: number;
  /** Mains où le héros a relancé avant le flop (PFR). */
  pfr: number;
  /** Décisions analysées par le coach. */
  bien: number;
  discutable: number;
  erreur: number;
  /** Date de début (ISO). */
  since: string;
  /** Dernière main comptée (« gameId:numéro »), pour ne pas compter deux fois. */
  lastKey: string | null;
}

function emptyStats(): TableStats {
  return { hands: 0, netBB: 0, vpip: 0, pfr: 0, bien: 0, discutable: 0, erreur: 0, since: new Date().toISOString(), lastKey: null };
}

export function loadStats(): TableStats {
  const s = load<Partial<TableStats> | null>("table.stats", null);
  return s ? { ...emptyStats(), ...s } : emptyStats();
}

export function resetStats(): void {
  save("table.stats", emptyStats());
}

/** Compte une main terminée (une seule fois par clé). */
export function recordHand(final: GameState, review: HandReview | null, key: string): void {
  const st = loadStats();
  if (st.lastKey === key) return;
  const hero = final.seats.findIndex((p) => p.isHero);
  const p = final.seats[hero];
  if (!p || !p.inHand || !final.result) return;
  const mine = final.history.filter((r) => r.seat === hero && r.street === "preflop");
  st.hands++;
  st.netBB += (final.result.net[hero] ?? 0) / final.config.bigBlind;
  if (mine.some((r) => r.kind === "call" || r.kind === "bet" || r.kind === "raise")) st.vpip++;
  if (mine.some((r) => r.kind === "bet" || r.kind === "raise")) st.pfr++;
  if (review) {
    st.bien += review.bilan.bien;
    st.discutable += review.bilan.discutable;
    st.erreur += review.bilan.erreur;
  }
  st.lastKey = key;
  save("table.stats", st);
}
