/**
 * Adversaires ordinateur de la table d'entraînement — propriétaire : agent L.
 *
 * Les bots NE TRICHENT PAS : `decideBot` construit d'abord une vue publique (`botView`) qui ne contient
 * que les cartes du bot, le tableau, les mises et l'historique public. La décision n'utilise que cette vue.
 *
 * Préflop : tableaux PREFLOP_CHARTS (style « Requin ») ou seuils de force de main selon le style.
 * Après le flop : équité estimée par Monte-Carlo rapide contre les adversaires restants (mains au hasard),
 * corrigée quand on fait face à une mise, tirages (findOuts), cotes du pot, position et style.
 * Une décision prend moins d'une milliseconde en général (≈ 250 tirages).
 */
import { type Card, type Combo } from "./cards";
import { CARD_HI, CARD_LO, evaluatePacked } from "./evaluator";
import { findOuts } from "./odds";
import { HAND_RANKING, comboCount, handClass } from "./ranges";
import type { ChartCell, Position, PreflopChart } from "./types";
import { PREFLOP_CHARTS } from "../data/charts";
import {
  type Action,
  type ActionRecord,
  type BotStyle,
  type GameState,
  type LegalActions,
  type PlayerSetup,
  type Street,
  legalActions,
  positionOf,
  potTotal,
} from "./game";

export type { BotStyle } from "./game";

/* ------------------------------------------------------------------ */
/* Profils                                                             */
/* ------------------------------------------------------------------ */

export interface BotProfile {
  id: BotStyle;
  nom: string;
  avatar: string;
  /** Une phrase pour le joueur. */
  description: string;
  /** Conseil pour jouer contre ce style. */
  conseil: string;
}

export const BOT_PROFILES: Record<BotStyle, BotProfile> = {
  prudent: {
    id: "prudent",
    nom: "Prudent",
    avatar: "🐢",
    description: "Serré-passif : il joue peu de mains et mise rarement sans une grosse main.",
    conseil: "Vole-lui les blindes souvent. Quand il relance ou mise fort, crois-le et couche tes mains moyennes.",
  },
  requin: {
    id: "requin",
    nom: "Requin",
    avatar: "🦈",
    description: "Serré-agressif : il suit les tableaux préflop et mise fort quand il a la main.",
    conseil: "Le joueur le plus solide de la table : évite les gros pots contre lui sans une bonne main.",
  },
  fou: {
    id: "fou",
    nom: "Fou furieux",
    avatar: "🤪",
    description: "Large-agressif : il relance très souvent et bluffe beaucoup.",
    conseil: "Laisse-le bluffer : suis plus souvent avec tes mains correctes et relance tes très bonnes mains.",
  },
  station: {
    id: "station",
    nom: "Station",
    avatar: "📞",
    description: "Il suit presque tout et relance rarement : un joueur récréatif typique.",
    conseil: "Ne bluffe pas : mise pour la valeur avec tes bonnes mains, il paiera.",
  },
  debutant: {
    id: "debutant",
    nom: "Débutant",
    avatar: "🐣",
    description: "Il joue trop de mains et fait des mises bizarres.",
    conseil: "Joue des mains solides et mise pour la valeur : ses mises étranges ne veulent pas dire grand-chose.",
  },
};

export const BOT_STYLES: readonly BotStyle[] = ["prudent", "requin", "fou", "station", "debutant"];

/**
 * Joueurs prêts pour createTable : le héros au siège 0 puis un bot par style donné.
 * Ex. tableWithBots("Toi", ["requin", "station", "fou"]).
 */
export function tableWithBots(heroName: string, styles: readonly BotStyle[], stack?: number): PlayerSetup[] {
  const used = new Map<BotStyle, number>();
  const players: PlayerSetup[] = [{ name: heroName, isHero: true, avatar: "🙂", stack }];
  for (const st of styles) {
    const k = (used.get(st) ?? 0) + 1;
    used.set(st, k);
    const prof = BOT_PROFILES[st];
    players.push({ name: k > 1 ? `${prof.nom} ${k}` : prof.nom, style: st, avatar: prof.avatar, stack });
  }
  return players;
}

/* ------------------------------------------------------------------ */
/* Situation préflop (partagée avec le coach)                          */
/* ------------------------------------------------------------------ */

export type PreflopSituationType =
  | "ouverture" // personne n'est entré dans le coup avant toi
  | "limpers" // un ou plusieurs joueurs ont seulement suivi la grosse blinde
  | "relance" // une relance devant toi
  | "3bet" // tu as relancé et quelqu'un a sur-relancé
  | "3betFroid" // relance + sur-relance devant toi, sans que tu aies relancé
  | "4bet"; // trois relances ou plus

export interface PreflopSituation {
  type: PreflopSituationType;
  heroPos: Position | null;
  /** Dernier relanceur (-1 si aucun). */
  raiserSeat: number;
  raiserPos: Position | null;
  /** Nombre de relances avant la décision. */
  raises: number;
  /** Joueurs ayant suivi la grosse blinde avant toute relance. */
  limpers: number;
  /** Joueurs ayant suivi la dernière relance. */
  callers: number;
  /** Le joueur a lui-même suivi la grosse blinde (limp) avant la relance. */
  heroLimped: boolean;
  /** Mise à suivre en grosses blindes. */
  raiseBB: number;
  /** Tableau correspondant dans PREFLOP_CHARTS, null s'il n'y en a pas. */
  chartId: string | null;
  /** Description française : « Relance de CO devant toi ». */
  label: string;
}

const CHARTS_BY_ID = new Map<string, PreflopChart>(PREFLOP_CHARTS.map((c) => [c.id, c]));

export function chartById(id: string | null): PreflopChart | null {
  return id ? (CHARTS_BY_ID.get(id) ?? null) : null;
}

const OPEN_POSITIONS: readonly Position[] = ["UTG", "HJ", "CO", "BTN", "SB"];

/** Analyse la situation préflop du siège `seat` d'après l'historique public (à appeler avant sa décision). */
export function preflopSituation(s: GameState, seat: number): PreflopSituation {
  const heroPos = positionOf(s, seat);
  let raises = 0;
  let raiserSeat = -1;
  let firstRaiser = -1;
  let limpers = 0;
  let callers = 0;
  let heroLimped = false;
  for (const r of s.history) {
    if (r.street !== "preflop" || !r.action) continue;
    if (r.kind === "raise" || r.kind === "bet") {
      raises++;
      raiserSeat = r.seat;
      if (firstRaiser < 0) firstRaiser = r.seat;
      callers = 0;
    } else if (r.kind === "call") {
      if (raises === 0) {
        limpers++;
        if (r.seat === seat) heroLimped = true;
      } else callers++;
    }
  }
  let type: PreflopSituationType;
  if (raises === 0) type = limpers === 0 ? "ouverture" : "limpers";
  else if (raises === 1) type = "relance";
  else if (raises === 2) type = firstRaiser === seat ? "3bet" : "3betFroid";
  else type = "4bet";
  const raiserPos = raiserSeat >= 0 ? positionOf(s, raiserSeat) : null;
  const raiseBB = s.betToMatch / s.config.bigBlind;

  let chartId: string | null = null;
  const hp = heroPos?.toLowerCase();
  if (heroPos && type === "ouverture" && OPEN_POSITIONS.includes(heroPos)) chartId = `cash6-rfi-${hp}`;
  else if (heroPos && type === "relance" && !heroLimped && raiserPos) {
    const rp = raiserPos.toLowerCase();
    chartId = heroPos === "BB" ? `cash6-bb-vs-${rp}` : `cash6-${hp}-vs-${rp}`;
  } else if (heroPos && type === "3bet") chartId = `cash6-${hp}-vs-3bet`;
  if (chartId && !CHARTS_BY_ID.has(chartId)) chartId = null;

  const who = raiserPos ?? (raiserSeat >= 0 ? s.seats[raiserSeat]!.name : "");
  const labels: Record<PreflopSituationType, string> = {
    ouverture: "Personne n'est entré dans le coup avant toi",
    limpers: `${limpers} joueur${limpers > 1 ? "s ont" : " a"} seulement suivi la grosse blinde`,
    relance: `Relance de ${who} devant toi`,
    "3bet": `Tu as relancé et ${who} sur-relance (3-bet)`,
    "3betFroid": `Relance puis sur-relance (3-bet) de ${who} devant toi`,
    "4bet": `Re-relance (4-bet ou plus) de ${who}`,
  };
  return { type, heroPos, raiserSeat, raiserPos, raises, limpers, callers, heroLimped, raiseBB, chartId, label: labels[type] };
}

/** Fréquences d'une case de tableau ramenées à { agressif, passif } (le reste = passer). */
export function chartFrequencies(cell: ChartCell | undefined): { aggressive: number; passive: number } {
  if (!cell) return { aggressive: 0, passive: 0 };
  const freqs: Record<string, number> = typeof cell === "string" ? { [cell]: 1 } : cell;
  let aggressive = 0;
  let passive = 0;
  for (const [k, f] of Object.entries(freqs)) {
    if (k === "call" || k === "limp") passive += f;
    else aggressive += f;
  }
  return { aggressive, passive };
}

/* ------------------------------------------------------------------ */
/* Force préflop : percentile de la main                                */
/* ------------------------------------------------------------------ */

/** Classe → part des combos au moins aussi forts (AA ≈ 0,005 ; 72o ≈ 1). Basé sur HAND_RANKING. */
export const HAND_PERCENTILE: ReadonlyMap<string, number> = (() => {
  const m = new Map<string, number>();
  let cum = 0;
  for (const label of HAND_RANKING) {
    cum += comboCount(label);
    m.set(label, cum / 1326);
  }
  return m;
})();

/* ------------------------------------------------------------------ */
/* Équité rapide (Monte-Carlo maison, sans allocation dans la boucle)  */
/* ------------------------------------------------------------------ */

/**
 * Équité de `hole` contre `opponents` mains au hasard (0..1). Monte-Carlo de `iterations` tirages.
 * Plus rapide et plus prévisible en temps que equityVsRandom (jamais d'énumération exacte).
 */
export function estimateEquity(hole: Combo, board: readonly Card[], opponents: number, iterations = 250, rng: () => number = Math.random): number {
  const used = new Uint8Array(52);
  used[hole[0]] = 1;
  used[hole[1]] = 1;
  let bLo = 0;
  let bHi = 0;
  for (const c of board) {
    used[c] = 1;
    bLo |= CARD_LO[c]!;
    bHi |= CARD_HI[c]!;
  }
  const deck: number[] = [];
  for (let c = 0; c < 52; c++) if (!used[c]) deck.push(c);
  const opp = Math.max(1, Math.min(opponents, 8));
  const need = 5 - board.length;
  const draw = need + 2 * opp;
  const hLo = CARD_LO[hole[0]]! | CARD_LO[hole[1]]!;
  const hHi = CARD_HI[hole[0]]! | CARD_HI[hole[1]]!;
  const len = deck.length;
  let total = 0;
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < draw; i++) {
      const j = i + Math.floor(rng() * (len - i));
      const t = deck[i]!;
      deck[i] = deck[j]!;
      deck[j] = t;
    }
    let lo = bLo;
    let hi = bHi;
    for (let i = 0; i < need; i++) {
      lo |= CARD_LO[deck[i]!]!;
      hi |= CARD_HI[deck[i]!]!;
    }
    const mine = evaluatePacked(lo | hLo, hi | hHi);
    let best = 0;
    let ties = 0;
    for (let o = 0; o < opp; o++) {
      const a = deck[need + 2 * o]!;
      const b = deck[need + 2 * o + 1]!;
      const sc = evaluatePacked(lo | CARD_LO[a]! | CARD_LO[b]!, hi | CARD_HI[a]! | CARD_HI[b]!);
      if (sc > best) {
        best = sc;
        ties = 0;
      }
      if (sc === best) ties++;
    }
    if (mine > best) total += 1;
    else if (mine === best) total += 1 / (ties + 1);
  }
  return total / iterations;
}

/* ------------------------------------------------------------------ */
/* Vue publique du bot                                                  */
/* ------------------------------------------------------------------ */

export interface BotView {
  seat: number;
  hole: Combo;
  board: Card[];
  street: Street;
  pot: number;
  legal: LegalActions;
  bigBlind: number;
  smallBlind: number;
  position: Position | null;
  /** Le bot parlera en dernier après le flop parmi les joueurs restants. */
  inPosition: boolean;
  /** Adversaires encore dans le coup. */
  opponents: number;
  /** Tapis effectif (mises de la rue comprises) contre le plus gros tapis adverse encore en jeu. */
  effectiveStack: number;
  preflop: PreflopSituation;
  /** Le bot a fait la dernière relance préflop. */
  preflopAggressor: boolean;
  /** Historique public de la main. */
  history: readonly ActionRecord[];
}

/** Construit la vue publique d'un siège (aucune carte adverse). */
export function botView(s: GameState, seat: number): BotView {
  const la = legalActions(s);
  if (!la || la.seat !== seat) throw new Error("Ce n'est pas au tour de ce joueur.");
  const me = s.seats[seat]!;
  const liveSeats = s.seats.filter((p) => p.inHand && !p.folded);
  let lastLive = -1;
  for (let i = 1; i <= s.seats.length; i++) {
    const k = (s.button + i) % s.seats.length;
    if (s.seats[k]!.inHand && !s.seats[k]!.folded) lastLive = k;
  }
  let maxOpp = 0;
  for (const p of liveSeats) if (p.seat !== seat) maxOpp = Math.max(maxOpp, p.stack + p.streetBet);
  let lastRaiser = -1;
  for (const r of s.history) if (r.street === "preflop" && (r.kind === "raise" || r.kind === "bet")) lastRaiser = r.seat;
  return {
    seat,
    hole: [me.hole[0]!, me.hole[1]!],
    board: s.board.slice(),
    street: s.street,
    pot: potTotal(s),
    legal: la,
    bigBlind: s.config.bigBlind,
    smallBlind: s.config.smallBlind,
    position: positionOf(s, seat),
    inPosition: lastLive === seat,
    opponents: liveSeats.length - 1,
    effectiveStack: Math.min(me.stack + me.streetBet, maxOpp),
    preflop: preflopSituation(s, seat),
    preflopAggressor: lastRaiser === seat,
    history: s.history,
  };
}

/* ------------------------------------------------------------------ */
/* Paramètres des styles                                               */
/* ------------------------------------------------------------------ */

interface PreflopParams {
  open: number; // relance d'ouverture (part des mains, position CO)
  limp: number; // en plus : suivre la grosse blinde
  iso: number; // relance après des limpers
  overlimp: number; // suivre derrière des limpers
  threebet: number;
  callRaise: number; // seuil cumulé (sur-relance comprise)
  fourbet: number;
  call3bet: number;
  fivebet: number;
  call4bet: number;
  callShove: number; // payer un gros tapis
}

interface PostflopParams {
  valueS: number; // force relative minimale pour miser pour la valeur
  valueFreq: number;
  semiBluff: number;
  cbet: number;
  bluff: number;
  respect: number; // à quel point une mise adverse fait baisser l'équité estimée
  raiseEq: number; // équité corrigée pour relancer pour la valeur
  raiseFreq: number;
  semiBluffRaise: number;
  callSlack: number; // tolérance sur les cotes du pot (positif = suit trop)
  bluffRaise: number;
  sizes: number[]; // tailles de mise (fraction du pot)
}

const PRE: Record<BotStyle, PreflopParams> = {
  prudent: { open: 0.1, limp: 0.03, iso: 0.05, overlimp: 0.08, threebet: 0.015, callRaise: 0.07, fourbet: 0.01, call3bet: 0.03, fivebet: 0.008, call4bet: 0.01, callShove: 0.03 },
  requin: { open: 0.22, limp: 0, iso: 0.13, overlimp: 0.04, threebet: 0.05, callRaise: 0.12, fourbet: 0.025, call3bet: 0.07, fivebet: 0.02, call4bet: 0.025, callShove: 0.07 },
  fou: { open: 0.45, limp: 0, iso: 0.35, overlimp: 0.1, threebet: 0.14, callRaise: 0.24, fourbet: 0.09, call3bet: 0.16, fivebet: 0.06, call4bet: 0.08, callShove: 0.16 },
  station: { open: 0.035, limp: 0.45, iso: 0.025, overlimp: 0.5, threebet: 0.015, callRaise: 0.4, fourbet: 0.01, call3bet: 0.25, fivebet: 0.01, call4bet: 0.12, callShove: 0.2 },
  debutant: { open: 0.1, limp: 0.55, iso: 0.06, overlimp: 0.6, threebet: 0.03, callRaise: 0.45, fourbet: 0.02, call3bet: 0.3, fivebet: 0.02, call4bet: 0.15, callShove: 0.25 },
};

const POST: Record<BotStyle, PostflopParams> = {
  prudent: { valueS: 0.6, valueFreq: 0.5, semiBluff: 0.08, cbet: 0.3, bluff: 0.02, respect: 1.0, raiseEq: 0.82, raiseFreq: 0.4, semiBluffRaise: 0, callSlack: -0.03, bluffRaise: 0, sizes: [0.5] },
  requin: { valueS: 0.45, valueFreq: 0.85, semiBluff: 0.55, cbet: 0.65, bluff: 0.1, respect: 0.6, raiseEq: 0.72, raiseFreq: 0.7, semiBluffRaise: 0.25, callSlack: 0, bluffRaise: 0.04, sizes: [0.33, 0.5, 0.66] },
  fou: { valueS: 0.3, valueFreq: 0.92, semiBluff: 0.8, cbet: 0.85, bluff: 0.35, respect: 0.3, raiseEq: 0.58, raiseFreq: 0.8, semiBluffRaise: 0.5, callSlack: 0.04, bluffRaise: 0.15, sizes: [0.66, 1, 1.5] },
  station: { valueS: 0.55, valueFreq: 0.35, semiBluff: 0.05, cbet: 0.2, bluff: 0.02, respect: 0.15, raiseEq: 0.88, raiseFreq: 0.3, semiBluffRaise: 0, callSlack: 0.15, bluffRaise: 0, sizes: [0.33, 0.5] },
  debutant: { valueS: 0.45, valueFreq: 0.6, semiBluff: 0.3, cbet: 0.4, bluff: 0.12, respect: 0.3, raiseEq: 0.72, raiseFreq: 0.5, semiBluffRaise: 0.1, callSlack: 0.1, bluffRaise: 0.03, sizes: [0.2, 0.5, 1.3] },
};

const OPEN_POS_FACTOR: Partial<Record<Position, number>> = { UTG: 0.62, HJ: 0.78, CO: 1, BTN: 1.5, SB: 1.15, BB: 1 };

/* ------------------------------------------------------------------ */
/* Décision                                                            */
/* ------------------------------------------------------------------ */

type Desire = { kind: "fold" } | { kind: "passive" } | { kind: "raise"; to: number } | { kind: "allin" };

const FOLD: Desire = { kind: "fold" };
const PASSIVE: Desire = { kind: "passive" };

/**
 * Décision d'un bot pour le siège `seat` (qui doit être le joueur qui parle). Renvoie toujours une action légale.
 * `style` : par défaut celui du siège (ou « requin »). `rng` : ex. makeRng(1) pour des tests reproductibles.
 */
export function decideBot(s: GameState, seat: number, style?: BotStyle, rng: () => number = Math.random): Action {
  const st = style ?? s.seats[seat]?.style ?? "requin";
  return decideFromView(botView(s, seat), st, rng);
}

/** Décision à partir de la vue publique seulement. */
export function decideFromView(v: BotView, style: BotStyle, rng: () => number = Math.random): Action {
  let d = v.street === "preflop" ? preflopDesire(v, style, rng) : postflopDesire(v, style, rng);
  if (style === "debutant" && rng() < 0.08) d = weirdDesire(v, rng);
  return toAction(v, d);
}

function roundChips(x: number, unit: number): number {
  return Math.max(unit, Math.round(x / unit) * unit);
}

function toAction(v: BotView, d: Desire): Action {
  const la = v.legal;
  const passive: Action = la.peutChecker ? { type: "check" } : { type: "call" };
  switch (d.kind) {
    case "fold":
      return la.peutChecker ? { type: "check" } : { type: "fold" };
    case "passive":
      return passive;
    case "allin":
      return la.actions.includes("allin") ? { type: "allin" } : passive;
    case "raise": {
      if (!la.peutRelancer) return passive;
      let to = roundChips(d.to, v.smallBlind);
      if (to >= la.relanceMax * 0.8) return { type: "allin" };
      if (to < la.relanceMin) to = la.relanceMin;
      if (to > la.relanceMax) to = la.relanceMax;
      return { type: la.typeRelance, amount: to };
    }
  }
}

/* ---------------- Préflop ---------------- */

function preflopDesire(v: BotView, style: BotStyle, rng: () => number): Desire {
  const P = PRE[style];
  const sit = v.preflop;
  const la = v.legal;
  const bb = v.bigBlind;
  const pct = HAND_PERCENTILE.get(handClass(v.hole)) ?? 1;
  const myTotal = la.tapis + la.miseActuelle;
  const effBB = v.effectiveStack / bb;
  const pos = v.position ?? "CO";
  const posF = OPEN_POS_FACTOR[pos] ?? 1;

  const raiseTo = (to: number): Desire => {
    if (effBB <= 15 || to >= 0.4 * myTotal) return { kind: "allin" };
    return { kind: "raise", to };
  };

  // Face à un gros tapis (ou une relance qui engage une grosse part du tapis).
  const toCall = la.montantPourSuivre;
  if (toCall > 0 && (toCall >= 0.4 * myTotal || !la.peutRelancer) && sit.type !== "limpers" && toCall > bb) {
    const needed = toCall / (v.pot + toCall);
    const factor = 1 + Math.max(0, 0.4 - needed) * 3;
    if (pct <= P.fivebet && la.peutRelancer) return { kind: "allin" };
    return pct <= P.callShove * factor ? PASSIVE : FOLD;
  }

  // Requin : tableaux préflop quand ils existent.
  if (style === "requin" && sit.chartId) {
    const chart = CHARTS_BY_ID.get(sit.chartId)!;
    const { aggressive, passive } = chartFrequencies(chart.hands[handClass(v.hole)]);
    const r = rng();
    if (r < aggressive) return raiseTo(sizeFor(v, style, sit.type, rng));
    if (r < aggressive + passive) return PASSIVE;
    return FOLD;
  }

  switch (sit.type) {
    case "ouverture":
      if (pct <= P.open * posF) return raiseTo(sizeFor(v, style, "ouverture", rng));
      if (pct <= (P.open + P.limp) * posF) return PASSIVE;
      return FOLD;
    case "limpers":
      if (pct <= P.iso * posF) return raiseTo(sizeFor(v, style, "limpers", rng));
      if (la.peutChecker || pct <= P.overlimp * posF) return PASSIVE;
      return FOLD;
    case "relance": {
      const sizeF = sit.raiseBB <= 3 ? 1 : sit.raiseBB <= 5 ? 0.75 : sit.raiseBB <= 10 ? 0.5 : 0.35;
      const posMult = pos === "BB" ? 1.6 : pos === "SB" ? 0.8 : pos === "BTN" || pos === "CO" ? 1.1 : 1;
      if (pct <= P.threebet) return raiseTo(sizeFor(v, style, "relance", rng));
      if (style === "fou" && pct <= 0.6 && rng() < 0.1) return raiseTo(sizeFor(v, style, "relance", rng)); // bluff
      if (pct <= P.callRaise * sizeF * posMult) return PASSIVE;
      return FOLD;
    }
    case "3bet":
    case "3betFroid":
      if (pct <= P.fourbet) return raiseTo(sizeFor(v, style, "3bet", rng));
      if (pct <= P.call3bet * (sit.type === "3betFroid" ? 0.6 : 1)) return PASSIVE;
      return FOLD;
    case "4bet":
      if (pct <= P.fivebet) return { kind: "allin" };
      if (pct <= P.call4bet) return PASSIVE;
      return FOLD;
  }
}

/** Montant total visé pour une relance préflop. */
function sizeFor(v: BotView, style: BotStyle, type: PreflopSituationType, rng: () => number): number {
  const bb = v.bigBlind;
  const sit = v.preflop;
  const cur = v.legal.miseAPayer;
  const oop = v.position === "SB" || v.position === "BB";
  if (type === "ouverture" || type === "limpers") {
    let base: number;
    if (style === "requin") base = v.position === "SB" ? 3 : 2.5;
    else if (style === "fou") base = 2.5 + rng();
    else if (style === "debutant") base = [2, 3, 4, 5][Math.floor(rng() * 4)]!;
    else base = 3;
    if (type === "limpers") base += style === "fou" ? 1.5 : 0.5;
    return (base + sit.limpers) * bb;
  }
  if (type === "relance") {
    let mult = oop ? 4.2 : 3;
    if (style === "fou") mult += 0.5;
    if (style === "debutant") mult = 2 + rng() * 3;
    return cur * mult + sit.callers * cur;
  }
  // 3-bet / 4-bet
  return cur * (style === "debutant" ? 2 + rng() * 2 : 2.3);
}

/* ---------------- Après le flop ---------------- */

function postflopDesire(v: BotView, style: BotStyle, rng: () => number): Desire {
  const P = POST[style];
  const la = v.legal;
  const opp = Math.min(v.opponents, 5);
  const eq = estimateEquity(v.hole, v.board, opp, opp > 2 ? 200 : 250, rng);
  const fair = 1 / (opp + 1);
  const strength = (eq - fair) / (1 - fair);
  let drawOuts = 0;
  if (v.street !== "river") {
    const outs = findOuts(v.hole, v.board);
    for (const g of outs.groups) if (g.category >= 4) drawOuts += g.cards.length;
  }
  const strongDraw = drawOuts >= 8;
  const pot = v.pot;
  const myTotal = la.tapis + la.miseActuelle;

  const betTo = (frac: number): Desire => {
    const to = la.miseAPayer + Math.max(v.bigBlind, frac * pot);
    // Petit tapis restant par rapport au pot : on s'engage.
    if (myTotal - to < 0.35 * (pot + 2 * (to - la.miseActuelle))) return { kind: "allin" };
    return { kind: "raise", to };
  };
  const pickSize = (value: boolean): number => {
    const sizes = P.sizes;
    if (style === "requin") return value ? (strength > 0.8 ? 0.66 : 0.5) : v.board.length === 3 ? 0.33 : 0.5;
    return sizes[Math.floor(rng() * sizes.length)]!;
  };

  if (la.peutChecker) {
    if (strength >= P.valueS && rng() < P.valueFreq) {
      if (style === "debutant" && rng() < 0.1) return { kind: "allin" };
      return betTo(pickSize(true));
    }
    if (strongDraw && rng() < P.semiBluff) return betTo(pickSize(false));
    const multiway = opp >= 2 ? 0.4 : 1;
    if (v.preflopAggressor && v.street === "flop" && rng() < P.cbet * multiway) return betTo(pickSize(false));
    if (rng() < (P.bluff * multiway * (v.inPosition ? 1.3 : 0.8))) return betTo(pickSize(false));
    return PASSIVE;
  }

  // Face à une mise.
  const toCall = la.montantPourSuivre;
  const potBefore = Math.max(v.bigBlind, pot - la.miseAPayer - la.miseActuelle);
  const betRatio = Math.min(2, (la.miseAPayer - la.miseActuelle) / potBefore);
  const eqAdj = Math.pow(eq, 1 + P.respect * betRatio * 3);
  const needed = toCall / (pot + toCall);

  if (la.peutRelancer && eqAdj >= P.raiseEq && rng() < P.raiseFreq) return raiseFacing(v, style, rng);
  if (la.peutRelancer && strongDraw && rng() < P.semiBluffRaise) return raiseFacing(v, style, rng);
  if (style === "debutant" && strength > 0.3 && betRatio < 0.5 && rng() < 0.05) return FOLD;
  // Les tirages ont un peu de cotes implicites avant la river.
  const implied = strongDraw && v.street !== "river" ? 0.05 : 0;
  if (eqAdj + P.callSlack + implied >= needed) return PASSIVE;
  if (la.peutRelancer && rng() < P.bluffRaise * (opp === 1 ? 1 : 0.3)) return raiseFacing(v, style, rng);
  return FOLD;
}

function raiseFacing(v: BotView, style: BotStyle, rng: () => number): Desire {
  const la = v.legal;
  let mult = style === "fou" ? 3.2 : 2.8;
  if (style === "debutant") mult = 2 + rng() * 3;
  const to = la.miseAPayer * mult;
  const myTotal = la.tapis + la.miseActuelle;
  if (to >= 0.45 * myTotal) return { kind: "allin" };
  return { kind: "raise", to };
}

/** Coups étranges du débutant : mise minimale, sur-mise, tapis ou suivi au hasard. */
function weirdDesire(v: BotView, rng: () => number): Desire {
  const la = v.legal;
  const r = rng();
  if (r < 0.45) return PASSIVE;
  if (!la.peutRelancer) return PASSIVE;
  if (r < 0.75) return { kind: "raise", to: la.relanceMin };
  if (r < 0.95) return { kind: "raise", to: la.miseAPayer + v.pot * (1.5 + rng()) };
  return { kind: "allin" };
}
