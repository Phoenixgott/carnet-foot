/**
 * Moteur de partie de Texas Hold'em No Limit (2 à 6 joueurs) — propriétaire : agent L.
 *
 * Logique pure, sans DOM. Documentation complète : docs/GAME-ENGINE.md.
 *
 * Principes :
 *   - L'état (`GameState`) est un objet simple, sérialisable en JSON (sauvegarde d'une partie).
 *   - Les fonctions ne modifient jamais l'état reçu : elles renvoient un nouvel état.
 *   - Le hasard n'intervient qu'au mélange du paquet (`startHand`) : rng injectable (makeRng),
 *     sinon générateur interne dont l'état est stocké dans `GameState.rngState` (reproductible).
 *   - Jetons entiers uniquement. La somme des tapis + jetons engagés dans la main est constante
 *     (hors recharges : voir `totalChips` et `SeatState.rebuys`).
 *
 * Règles appliquées :
 *   - Bouton qui tourne d'un joueur actif à l'autre ; tête-à-tête : le bouton paie la petite blinde,
 *     parle en premier avant le flop et en dernier après.
 *   - Relance minimale = montant de la dernière relance complète (au moins une grosse blinde).
 *   - Tapis incomplet (relance inférieure au minimum) : ne rouvre pas les enchères pour les joueurs
 *     qui ont déjà parlé (ils peuvent seulement suivre ou se coucher), sauf si plusieurs tapis
 *     incomplets cumulés atteignent une relance complète.
 *   - Mise non suivie rendue à son auteur ; pots secondaires ; partage avec jeton impair donné
 *     au premier gagnant après le bouton (sens des aiguilles d'une montre).
 *   - Quand plus personne ne peut miser (tous à tapis sauf un au plus), le tableau est complété
 *     automatiquement jusqu'à l'abattage (`GameState.runout = true`).
 *   - Si la grosse blinde est à tapis pour moins d'une BB, le montant à suivre est la plus grosse
 *     mise réellement posée (la relance minimale reste « mise actuelle + 1 BB »).
 */
import { type Card, areDistinct, cardLabel, fullDeck, shuffle } from "./cards";
import { bestFive, describeScore, evaluate } from "./evaluator";
import type { Position } from "./types";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Street = "preflop" | "flop" | "turn" | "river";
export const STREETS: readonly Street[] = ["preflop", "flop", "turn", "river"];
export const STREET_NAMES_FR: Record<Street, string> = {
  preflop: "Préflop",
  flop: "Flop",
  turn: "Turn",
  river: "River",
};

/** Types d'action qu'un joueur peut envoyer. */
export type ActionType = "fold" | "check" | "call" | "bet" | "raise" | "allin";

/**
 * Action d'un joueur. Pour `bet` et `raise`, `amount` = mise TOTALE du joueur sur la rue après l'action
 * (« relancer à 600 »), pas le supplément. `allin` n'a pas de montant (tout le tapis).
 */
export interface Action {
  type: ActionType;
  amount?: number;
}

/** Styles des adversaires ordinateur (voir src/core/bots.ts). */
export type BotStyle = "prudent" | "requin" | "fou" | "station" | "debutant";

export interface PlayerSetup {
  name: string;
  /** Tapis de départ (défaut : `startingStack`). */
  stack?: number;
  isHero?: boolean;
  /** Style si c'est un bot (ignoré pour le héros). */
  style?: BotStyle;
  /** Emoji affiché à côté du nom. */
  avatar?: string;
}

export interface TableConfig {
  /** 2 à 6 joueurs, dans l'ordre des sièges (sens des aiguilles d'une montre). */
  players: PlayerSetup[];
  smallBlind: number;
  bigBlind: number;
  /** Ante payée par chaque joueur (défaut 0). */
  ante?: number;
  startingStack: number;
  /** Recharge automatique du héros à `startingStack` au début d'une main s'il n'a plus de jetons. */
  rechargeHero?: boolean;
  /** Idem pour les bots (la table ne se vide jamais). */
  rechargeBots?: boolean;
  /** Siège du bouton à la première main (défaut 0). */
  firstButton?: number;
  /** Graine du générateur interne (défaut : aléatoire). */
  seed?: number;
}

export interface SeatState {
  seat: number;
  name: string;
  avatar: string;
  isHero: boolean;
  style: BotStyle | null;
  /** Jetons devant le joueur (hors jetons engagés dans la main en cours). */
  stack: number;
  /** Tapis au début de la main (après une éventuelle recharge, avant blindes et ante). */
  startStack: number;
  /** Cartes privatives (vide si le joueur ne joue pas cette main). VISIBLES SEULEMENT POUR SON PROPRIÉTAIRE. */
  hole: Card[];
  /** Le joueur a reçu des cartes à cette main. */
  inHand: boolean;
  folded: boolean;
  allIn: boolean;
  /** Mise du joueur sur la rue en cours. */
  streetBet: number;
  /** Total engagé dans la main (antes + blindes + mises de toutes les rues). */
  committed: number;
  /** A déjà parlé volontairement sur cette rue. */
  acted: boolean;
  /** Mise à suivre au moment de sa dernière action (pour la règle du tapis incomplet). */
  actedAtBet: number;
  /** Plus de jetons et pas de recharge : ne reçoit plus de cartes. */
  eliminated: boolean;
  /** Nombre de recharges reçues. */
  rebuys: number;
  /** Total des jetons ajoutés par les recharges. */
  rebuyChips: number;
}

export type RecordKind = "ante" | "sb" | "bb" | "fold" | "check" | "call" | "bet" | "raise" | "uncalled" | "deal";

/** Une ligne d'historique de la main. */
export interface ActionRecord {
  /** Numéro d'ordre dans la main (0, 1, 2…). */
  seq: number;
  street: Street;
  /** Siège du joueur ; -1 pour `deal` (cartes du tableau). */
  seat: number;
  kind: RecordKind;
  /** Action envoyée par le joueur (absente pour les blindes, antes, remboursements et donnes). */
  action?: Action;
  /** Jetons ajoutés par cette action (ou rendus pour `uncalled`). */
  amount: number;
  /** Mise totale du joueur sur la rue après l'action. */
  toAmount: number;
  allIn: boolean;
  /** Mise ou relance à tapis inférieure au minimum (ne rouvre pas les enchères). */
  incomplete: boolean;
  /** Pot total (tous les jetons engagés) après l'action. */
  potAfter: number;
  /** Cartes ajoutées au tableau (pour `deal`). */
  cards?: Card[];
  /** Texte français prêt à afficher : « Bob relance à 600 », « Tu suis 200 ». */
  text: string;
}

export interface LegalActions {
  seat: number;
  peutChecker: boolean;
  peutSuivre: boolean;
  /** Jetons à ajouter pour suivre (limité au tapis : suivre peut être un tapis). */
  montantPourSuivre: number;
  /** Miser / relancer est permis (enchères ouvertes et jetons au-delà du montant à suivre). */
  peutRelancer: boolean;
  /** "bet" si personne n'a misé sur la rue, sinon "raise". */
  typeRelance: "bet" | "raise";
  /** Mise totale minimale sur la rue pour `bet`/`raise` (= relanceMax si le tapis ne suffit pas). */
  relanceMin: number;
  /** Mise totale maximale sur la rue (= tapis). */
  relanceMax: number;
  peutSeCoucher: boolean;
  /** Types d'action valides maintenant. */
  actions: ActionType[];
  /** Mise actuelle du joueur sur la rue. */
  miseActuelle: number;
  /** Mise la plus haute sur la rue. */
  miseAPayer: number;
  /** Pot total actuel (tous les jetons engagés). */
  pot: number;
  tapis: number;
}

export interface PotResult {
  /** « Pot principal », « Pot secondaire 1 »… */
  label: string;
  amount: number;
  /** Sièges pouvant gagner ce pot. */
  eligible: number[];
  winners: number[];
  /** Montant reçu par chaque gagnant (même ordre que `winners`). */
  shares: number[];
  /** Main gagnante (« Paire d'as ») ; vide si gagné sans abattage. */
  handLabel: string;
}

export interface ShownHand {
  seat: number;
  cards: Card[];
  score: number;
  /** « Couleur hauteur roi » */
  label: string;
  /** Les 5 cartes de la meilleure main (pour les mettre en valeur). */
  best5: Card[];
}

export interface HandResult {
  handNumber: number;
  /** Vrai s'il y a eu abattage (au moins deux joueurs jusqu'au bout). */
  showdown: boolean;
  board: Card[];
  pots: PotResult[];
  /** Jetons reçus par siège (index = siège). */
  won: number[];
  /** Gain net de la main par siège (tapis final − tapis de départ). */
  net: number[];
  /** Sièges ayant gagné au moins un pot. */
  winners: number[];
  /** Mains montrées à l'abattage (tous les joueurs encore en jeu). */
  shown: ShownHand[];
  /** Phrases de résumé : « Alice gagne 1 200 avec Paire d'as. » */
  summary: string[];
}

export type Phase = "attente" | "enCours" | "finie";

export interface GameConfig {
  smallBlind: number;
  bigBlind: number;
  ante: number;
  startingStack: number;
  rechargeHero: boolean;
  rechargeBots: boolean;
  firstButton: number;
}

export interface GameState {
  version: 1;
  config: GameConfig;
  seats: SeatState[];
  /** 0 avant la première main. */
  handNumber: number;
  /** « attente » : aucune main jouée ; « enCours » ; « finie » : résultat disponible. */
  phase: Phase;
  button: number;
  sbSeat: number;
  bbSeat: number;
  street: Street;
  board: Card[];
  /** Cartes restantes du paquet (ne jamais afficher). */
  deck: Card[];
  /** État du générateur interne (mulberry32). */
  rngState: number;
  /** Siège qui doit parler ; -1 si personne. */
  toAct: number;
  /** Mise la plus haute sur la rue. */
  betToMatch: number;
  /** Taille de la dernière relance complète (relance minimale). */
  lastRaiseSize: number;
  history: ActionRecord[];
  result: HandResult | null;
  /** Le tableau a été complété automatiquement (joueurs à tapis). */
  runout: boolean;
  /** Copie de l'état juste après les blindes (pour rejouer la main, voir `replayHand`). */
  handStart: GameState | null;
}

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

const MAX_PLAYERS = 6;

/** 12345 → « 12 345 » (espace fine insécable, comme en français). */
export function formatChips(n: number): string {
  const neg = n < 0;
  const s = String(Math.abs(Math.round(n)));
  const out = s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return neg ? `−${out}` : out;
}

function cardsText(cards: readonly Card[]): string {
  return cards.map(cardLabel).join(" ");
}

function isPosInt(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n > 0;
}

function isNonNegInt(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 0;
}

/** Copie profonde (rapide) de l'état. `handStart` est partagé : il n'est jamais modifié. */
function cloneState(s: GameState): GameState {
  return {
    ...s,
    config: { ...s.config },
    seats: s.seats.map((p) => ({ ...p, hole: p.hole.slice() })),
    board: s.board.slice(),
    deck: s.deck.slice(),
    history: s.history.slice(),
    result: s.result,
  };
}

/** Générateur interne : même algorithme que makeRng (mulberry32), état stocké dans GameState. */
function internalRng(s: GameState): () => number {
  return () => {
    s.rngState = (s.rngState + 0x6d2b79f5) >>> 0;
    let t = s.rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Somme de tous les jetons engagés dans la main en cours. */
export function potTotal(s: GameState): number {
  let t = 0;
  for (const p of s.seats) t += p.committed;
  return t;
}

/** Tapis + jetons engagés de tous les joueurs (constant au cours d'une main ; + recharges entre les mains). */
export function totalChips(s: GameState): number {
  let t = 0;
  for (const p of s.seats) t += p.stack + p.committed;
  return t;
}

/** Siège du héros (-1 s'il n'y en a pas). */
export function heroSeat(s: GameState): number {
  return s.seats.findIndex((p) => p.isHero);
}

function nextSeat(s: GameState, from: number, pred: (p: SeatState) => boolean): number {
  const n = s.seats.length;
  for (let i = 1; i <= n; i++) {
    const seat = (from + i) % n;
    if (pred(s.seats[seat]!)) return seat;
  }
  return -1;
}

const live = (p: SeatState) => p.inHand && !p.folded;
const canAct = (p: SeatState) => p.inHand && !p.folded && !p.allIn;

function othersCanAct(s: GameState, seat: number): boolean {
  return s.seats.some((p) => p.seat !== seat && canAct(p));
}

function needsAction(s: GameState, p: SeatState): boolean {
  if (!canAct(p)) return false;
  if (p.streetBet < s.betToMatch) return true;
  return !p.acted && othersCanAct(s, p.seat);
}

function canRaise(s: GameState, p: SeatState): boolean {
  if (!canAct(p) || !othersCanAct(s, p.seat)) return false;
  if (p.stack <= s.betToMatch - p.streetBet) return false;
  return !p.acted || s.betToMatch - p.actedAtBet >= s.lastRaiseSize;
}

function you(p: SeatState, hero: string, other: string): string {
  return p.isHero ? hero : `${p.name} ${other}`;
}

function recordText(p: SeatState | null, r: Omit<ActionRecord, "text" | "seq" | "potAfter">): string {
  if (r.kind === "deal") return `${STREET_NAMES_FR[r.street]} : ${cardsText(r.cards ?? [])}`;
  if (!p) return "";
  const amt = formatChips(r.amount);
  const to = formatChips(r.toAmount);
  const tapis = r.allIn ? " (tapis)" : "";
  switch (r.kind) {
    case "ante":
      return you(p, `Tu paies l'ante (${amt})`, `paie l'ante (${amt})`) + tapis;
    case "sb":
      return you(p, `Tu paies la petite blinde (${amt})`, `paie la petite blinde (${amt})`) + tapis;
    case "bb":
      return you(p, `Tu paies la grosse blinde (${amt})`, `paie la grosse blinde (${amt})`) + tapis;
    case "fold":
      return you(p, "Tu te couches", "se couche");
    case "check":
      return you(p, "Tu checkes", "checke");
    case "call":
      return r.allIn ? you(p, `Tu suis à tapis (${amt})`, `suit à tapis (${amt})`) : you(p, `Tu suis ${amt}`, `suit ${amt}`);
    case "bet":
      return r.allIn ? you(p, `Tu fais tapis (${to})`, `fait tapis (${to})`) : you(p, `Tu mises ${to}`, `mise ${to}`);
    case "raise":
      return r.allIn ? you(p, `Tu fais tapis (relance à ${to})`, `fait tapis (relance à ${to})`) : you(p, `Tu relances à ${to}`, `relance à ${to}`);
    case "uncalled":
      return you(p, `Tu récupères ${amt} (mise non suivie)`, `récupère ${amt} (mise non suivie)`);
  }
}

function addRecord(s: GameState, r: Omit<ActionRecord, "text" | "seq" | "potAfter">): void {
  const p = r.seat >= 0 ? s.seats[r.seat]! : null;
  s.history.push({ ...r, seq: s.history.length, potAfter: potTotal(s), text: recordText(p, r) });
}

/** Met `amount` jetons du joueur dans le pot (mise de rue sauf pour l'ante). */
function putChips(p: SeatState, amount: number, intoStreet: boolean): void {
  p.stack -= amount;
  p.committed += amount;
  if (intoStreet) p.streetBet += amount;
  if (p.stack === 0) p.allIn = true;
}

/* ------------------------------------------------------------------ */
/* Création et début de main                                           */
/* ------------------------------------------------------------------ */

/** Crée une table (aucune main en cours : appeler `startHand`). Lève une erreur en français si la configuration est invalide. */
export function createTable(config: TableConfig): GameState {
  const err = checkConfig(config);
  if (err) throw new Error(err);
  const seed = config.seed ?? Math.floor(Math.random() * 2 ** 32);
  const seats: SeatState[] = config.players.map((pl, i) => {
    const stack = pl.stack ?? config.startingStack;
    return {
      seat: i,
      name: pl.name.trim(),
      avatar: pl.avatar ?? (pl.isHero ? "🙂" : "🤖"),
      isHero: !!pl.isHero,
      style: pl.isHero ? null : (pl.style ?? "requin"),
      stack,
      startStack: stack,
      hole: [],
      inHand: false,
      folded: false,
      allIn: false,
      streetBet: 0,
      committed: 0,
      acted: false,
      actedAtBet: 0,
      eliminated: stack <= 0,
      rebuys: 0,
      rebuyChips: 0,
    };
  });
  return {
    version: 1,
    config: {
      smallBlind: config.smallBlind,
      bigBlind: config.bigBlind,
      ante: config.ante ?? 0,
      startingStack: config.startingStack,
      rechargeHero: !!config.rechargeHero,
      rechargeBots: !!config.rechargeBots,
      firstButton: config.firstButton ?? 0,
    },
    seats,
    handNumber: 0,
    phase: "attente",
    button: -1,
    sbSeat: -1,
    bbSeat: -1,
    street: "preflop",
    board: [],
    deck: [],
    rngState: seed >>> 0,
    toAct: -1,
    betToMatch: 0,
    lastRaiseSize: config.bigBlind,
    history: [],
    result: null,
    runout: false,
    handStart: null,
  };
}

function checkConfig(c: TableConfig): string | null {
  if (!c || !Array.isArray(c.players)) return "Configuration de table invalide.";
  const n = c.players.length;
  if (n < 2 || n > MAX_PLAYERS) return `Il faut entre 2 et ${MAX_PLAYERS} joueurs (reçu ${n}).`;
  if (!isPosInt(c.smallBlind)) return "La petite blinde doit être un nombre entier positif.";
  if (!isPosInt(c.bigBlind)) return "La grosse blinde doit être un nombre entier positif.";
  if (c.bigBlind < c.smallBlind) return "La grosse blinde doit être au moins égale à la petite blinde.";
  if (c.ante !== undefined && !isNonNegInt(c.ante)) return "L'ante doit être un nombre entier positif ou nul.";
  if (!isPosInt(c.startingStack)) return "Le tapis de départ doit être un nombre entier positif.";
  if (c.firstButton !== undefined && (!Number.isInteger(c.firstButton) || c.firstButton < 0 || c.firstButton >= n)) {
    return "Le siège du premier bouton est invalide.";
  }
  let heroes = 0;
  const names = new Set<string>();
  for (const pl of c.players) {
    if (!pl || typeof pl.name !== "string" || pl.name.trim() === "") return "Chaque joueur doit avoir un nom.";
    if (names.has(pl.name.trim())) return `Deux joueurs portent le même nom : « ${pl.name.trim()} ».`;
    names.add(pl.name.trim());
    if (pl.stack !== undefined && !isNonNegInt(pl.stack)) return `Tapis invalide pour ${pl.name}.`;
    if (pl.isHero) heroes++;
  }
  if (heroes > 1) return "Il ne peut y avoir qu'un seul héros.";
  return null;
}

/** Sièges qui pourront recevoir des cartes à la prochaine main (en tenant compte des recharges). */
function playableSeats(s: GameState): number[] {
  return s.seats
    .filter((p) => p.stack > 0 || (p.isHero ? s.config.rechargeHero : s.config.rechargeBots))
    .map((p) => p.seat);
}

/** Vrai si une nouvelle main ne peut plus être jouée (moins de deux joueurs avec des jetons). */
export function isGameOver(s: GameState): boolean {
  if (s.phase === "enCours") return false;
  return playableSeats(s).length < 2;
}

/** Cartes imposées (tests, exercices, « rejouer une main »). Les autres cartes sont mélangées normalement. */
export interface StartOptions {
  /** Cartes privatives imposées par siège : { 0: parseCards("AsAh") }. */
  holes?: Record<number, Card[]>;
  /** Tableau imposé (3 à 5 cartes : flop, puis turn, puis river). */
  board?: Card[];
}

/**
 * Commence une nouvelle main : recharges éventuelles, bouton, antes, blindes, distribution.
 * `rng` (ex. makeRng(42)) sert au mélange ; sans rng, le générateur interne de l'état est utilisé.
 */
export function startHand(state: GameState, rng?: () => number, opts: StartOptions = {}): GameState {
  if (state.phase === "enCours") throw new Error("Une main est déjà en cours.");
  const s = cloneState(state);
  const cfg = s.config;
  for (const p of s.seats) {
    if (p.stack === 0 && (p.isHero ? cfg.rechargeHero : cfg.rechargeBots)) {
      p.stack = cfg.startingStack;
      p.rebuys++;
      p.rebuyChips += cfg.startingStack;
    }
    p.eliminated = p.stack <= 0;
    p.startStack = p.stack;
    p.hole = [];
    p.inHand = !p.eliminated;
    p.folded = false;
    p.allIn = false;
    p.streetBet = 0;
    p.committed = 0;
    p.acted = false;
    p.actedAtBet = 0;
  }
  const active = s.seats.filter((p) => p.inHand);
  if (active.length < 2) throw new Error("Partie terminée : il faut au moins deux joueurs avec des jetons.");

  s.handNumber++;
  if (s.handNumber === 1 || s.button < 0) {
    const b = cfg.firstButton;
    s.button = s.seats[b]!.inHand ? b : nextSeat(s, b, (p) => p.inHand);
  } else {
    s.button = nextSeat(s, s.button, (p) => p.inHand);
  }
  if (active.length === 2) {
    s.sbSeat = s.button;
    s.bbSeat = nextSeat(s, s.button, (p) => p.inHand);
  } else {
    s.sbSeat = nextSeat(s, s.button, (p) => p.inHand);
    s.bbSeat = nextSeat(s, s.sbSeat, (p) => p.inHand);
  }

  s.phase = "enCours";
  s.street = "preflop";
  s.board = [];
  s.history = [];
  s.result = null;
  s.runout = false;
  s.handStart = null;
  const presetHoles = opts.holes ?? {};
  const presetBoard = opts.board ?? [];
  const fixed: Card[] = [...presetBoard];
  for (const [k, cards] of Object.entries(presetHoles)) {
    if (!s.seats[Number(k)]?.inHand) throw new Error(`Cartes imposées pour un siège qui ne joue pas (${k}).`);
    if (!Array.isArray(cards) || cards.length !== 2) throw new Error("Il faut exactement deux cartes privatives par joueur.");
    fixed.push(...cards);
  }
  if (presetBoard.length > 5 || !areDistinct(fixed)) throw new Error("Cartes imposées invalides ou en double.");
  const fixedSet = new Set(fixed);
  s.deck = shuffle(
    fullDeck().filter((c) => !fixedSet.has(c)),
    rng ?? internalRng(s),
  );

  // Distribution : une carte à la fois en commençant par la petite blinde.
  for (let round = 0; round < 2; round++) {
    let seat = s.sbSeat;
    for (let k = 0; k < active.length; k++) {
      const preset = presetHoles[seat];
      s.seats[seat]!.hole.push(preset ? preset[round]! : s.deck.shift()!);
      seat = nextSeat(s, seat, (p) => p.inHand);
    }
  }
  s.deck = [...presetBoard, ...s.deck];

  if (cfg.ante > 0) {
    for (const p of active) {
      const a = Math.min(cfg.ante, p.stack);
      putChips(p, a, false);
      addRecord(s, { street: "preflop", seat: p.seat, kind: "ante", amount: a, toAmount: 0, allIn: p.allIn, incomplete: false });
    }
  }
  const post = (seat: number, kind: "sb" | "bb", blind: number) => {
    const p = s.seats[seat]!;
    const a = Math.min(blind, p.stack);
    putChips(p, a, true);
    addRecord(s, { street: "preflop", seat, kind, amount: a, toAmount: p.streetBet, allIn: p.allIn, incomplete: false });
  };
  post(s.sbSeat, "sb", cfg.smallBlind);
  post(s.bbSeat, "bb", cfg.bigBlind);
  s.betToMatch = Math.max(s.seats[s.sbSeat]!.streetBet, s.seats[s.bbSeat]!.streetBet);
  s.lastRaiseSize = cfg.bigBlind;

  s.toAct = nextSeat(s, s.bbSeat, (p) => needsAction(s, p));
  s.handStart = { ...cloneState(s), handStart: null };
  if (s.toAct === -1) endRound(s);
  return s;
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

/** Siège qui doit parler (-1 si personne : main finie ou pas commencée). */
export function currentPlayer(s: GameState): number {
  return s.phase === "enCours" ? s.toAct : -1;
}

/** Vrai si la main est terminée (ou pas encore commencée). */
export function isHandOver(s: GameState): boolean {
  return s.phase !== "enCours";
}

/** Montant à ajouter par `seat` pour suivre (limité à son tapis). */
export function amountToCall(s: GameState, seat: number): number {
  const p = s.seats[seat]!;
  return Math.max(0, Math.min(s.betToMatch - p.streetBet, p.stack));
}

/** Actions possibles du joueur qui doit parler ; null si personne ne doit parler. */
export function legalActions(s: GameState): LegalActions | null {
  if (s.phase !== "enCours" || s.toAct < 0) return null;
  const p = s.seats[s.toAct]!;
  const toCall = amountToCall(s, p.seat);
  const peutChecker = p.streetBet >= s.betToMatch;
  const peutRelancer = canRaise(s, p);
  const relanceMax = p.streetBet + p.stack;
  const relanceMin = Math.min(s.betToMatch + s.lastRaiseSize, relanceMax);
  const typeRelance = s.betToMatch === 0 ? "bet" : "raise";
  const actions: ActionType[] = ["fold"];
  if (peutChecker) actions.push("check");
  else actions.push("call");
  if (peutRelancer) actions.push(typeRelance);
  if (peutRelancer || (!peutChecker && p.stack <= s.betToMatch - p.streetBet)) actions.push("allin");
  return {
    seat: p.seat,
    peutChecker,
    peutSuivre: !peutChecker,
    montantPourSuivre: toCall,
    peutRelancer,
    typeRelance,
    relanceMin: peutRelancer ? relanceMin : 0,
    relanceMax: peutRelancer ? relanceMax : 0,
    peutSeCoucher: true,
    actions,
    miseActuelle: p.streetBet,
    miseAPayer: s.betToMatch,
    pot: potTotal(s),
    tapis: p.stack,
  };
}

/** Message d'erreur (français) si l'action est invalide pour le joueur qui doit parler ; null si elle est valide. */
export function validateAction(s: GameState, action: Action): string | null {
  if (s.phase !== "enCours" || s.toAct < 0) return "La main est terminée : personne ne doit parler.";
  if (!action || typeof action !== "object") return "Action invalide.";
  const la = legalActions(s)!;
  const p = s.seats[s.toAct]!;
  switch (action.type) {
    case "fold":
      return null;
    case "check":
      return la.peutChecker ? null : `Tu ne peux pas checker : il faut suivre ${formatChips(la.montantPourSuivre)} ou te coucher.`;
    case "call":
      return la.peutSuivre ? null : "Il n'y a rien à suivre : tu peux checker.";
    case "allin":
      if (p.stack <= 0) return "Tu n'as plus de jetons.";
      if (!la.actions.includes("allin")) {
        return othersCanAct(s, p.seat)
          ? "Les enchères ne sont pas rouvertes (tapis incomplet) : tu peux seulement suivre ou te coucher."
          : "Tous tes adversaires sont à tapis : tu peux seulement suivre ou te coucher.";
      }
      return null;
    case "bet":
    case "raise": {
      if (action.type === "bet" && s.betToMatch > 0) return "Il y a déjà une mise : utilise « relancer ».";
      if (action.type === "raise" && s.betToMatch === 0) return "Personne n'a misé : utilise « miser ».";
      if (!la.peutRelancer) {
        if (!othersCanAct(s, p.seat)) return "Tous tes adversaires sont à tapis : tu peux seulement suivre ou te coucher.";
        if (p.stack <= s.betToMatch - p.streetBet) return "Tu n'as pas assez de jetons pour relancer : tu peux suivre à tapis.";
        return "Les enchères ne sont pas rouvertes (tapis incomplet) : tu peux seulement suivre ou te coucher.";
      }
      const a = action.amount;
      if (typeof a !== "number" || !Number.isInteger(a) || a <= 0) return "Montant invalide : il faut un nombre entier de jetons.";
      if (a > la.relanceMax) return `Tu n'as que ${formatChips(p.stack)} jetons : mise totale maximale ${formatChips(la.relanceMax)}.`;
      if (a < la.relanceMin && a !== la.relanceMax) {
        return action.type === "bet"
          ? `Mise minimale : ${formatChips(la.relanceMin)}.`
          : `Relance minimale : à ${formatChips(la.relanceMin)} (la dernière relance était de ${formatChips(s.lastRaiseSize)}).`;
      }
      return null;
    }
    default:
      return `Type d'action inconnu : « ${String((action as Action).type)} ».`;
  }
}

/** Applique l'action du joueur qui doit parler. Lève une erreur (en français) si elle est invalide. Renvoie un nouvel état. */
export function applyAction(state: GameState, action: Action): GameState {
  const err = validateAction(state, action);
  if (err) throw new Error(err);
  const s = cloneState(state);
  const p = s.seats[s.toAct]!;
  const street = s.street;
  const saved: Action = action.amount === undefined ? { type: action.type } : { type: action.type, amount: action.amount };

  if (action.type === "fold") {
    p.folded = true;
    p.acted = true;
    addRecord(s, { street, seat: p.seat, kind: "fold", action: saved, amount: 0, toAmount: p.streetBet, allIn: false, incomplete: false });
  } else if (action.type === "check") {
    p.acted = true;
    p.actedAtBet = s.betToMatch;
    addRecord(s, { street, seat: p.seat, kind: "check", action: saved, amount: 0, toAmount: p.streetBet, allIn: false, incomplete: false });
  } else {
    let to: number;
    if (action.type === "call") to = p.streetBet + amountToCall(s, p.seat);
    else if (action.type === "allin") to = p.streetBet + p.stack;
    else to = action.amount!;
    const add = to - p.streetBet;
    let kind: RecordKind = "call";
    let incomplete = false;
    if (to > s.betToMatch) {
      kind = s.betToMatch === 0 ? "bet" : "raise";
      const size = to - s.betToMatch;
      if (size >= s.lastRaiseSize) s.lastRaiseSize = size;
      else incomplete = true;
      s.betToMatch = to;
    }
    putChips(p, add, true);
    p.acted = true;
    p.actedAtBet = s.betToMatch;
    addRecord(s, { street, seat: p.seat, kind, action: saved, amount: add, toAmount: p.streetBet, allIn: p.allIn, incomplete });
  }

  if (s.seats.filter(live).length === 1) {
    finishHand(s);
    return s;
  }
  s.toAct = nextSeat(s, p.seat, (q) => needsAction(s, q));
  if (s.toAct === -1) endRound(s);
  return s;
}

/* ------------------------------------------------------------------ */
/* Fin de rue, abattage                                                */
/* ------------------------------------------------------------------ */

/** Rend la part d'une mise que personne n'a pu suivre. */
function refundUncalled(s: GameState): void {
  let top = -1;
  let topBet = 0;
  let second = 0;
  for (const p of s.seats) {
    if (p.streetBet > topBet) {
      second = topBet;
      topBet = p.streetBet;
      top = p.seat;
    } else if (p.streetBet > second) {
      second = p.streetBet;
    }
  }
  if (top < 0 || topBet <= second) return;
  const p = s.seats[top]!;
  const back = topBet - second;
  p.streetBet -= back;
  p.committed -= back;
  p.stack += back;
  if (p.stack > 0) p.allIn = false;
  addRecord(s, { street: s.street, seat: p.seat, kind: "uncalled", amount: back, toAmount: p.streetBet, allIn: false, incomplete: false });
}

function dealStreet(s: GameState, street: Street): void {
  const n = street === "flop" ? 3 : 1;
  const cards = s.deck.splice(0, n);
  s.board.push(...cards);
  s.street = street;
  addRecord(s, { street, seat: -1, kind: "deal", amount: 0, toAmount: 0, allIn: false, incomplete: false, cards });
}

function endRound(s: GameState): void {
  refundUncalled(s);
  if (s.seats.filter(live).length <= 1) {
    finishHand(s);
    return;
  }
  const idx = STREETS.indexOf(s.street);
  if (idx === 3) {
    finishHand(s);
    return;
  }
  for (const p of s.seats) {
    p.streetBet = 0;
    p.acted = false;
    p.actedAtBet = 0;
  }
  s.betToMatch = 0;
  s.lastRaiseSize = s.config.bigBlind;
  if (s.seats.filter(canAct).length <= 1) {
    // Plus d'enchères possibles : on complète le tableau.
    s.runout = true;
    for (let i = idx + 1; i <= 3; i++) dealStreet(s, STREETS[i]!);
    finishHand(s);
    return;
  }
  dealStreet(s, STREETS[idx + 1]!);
  s.toAct = nextSeat(s, s.button, (p) => needsAction(s, p));
  if (s.toAct === -1) endRound(s);
}

/** Construit les pots (principal + secondaires) à partir des jetons engagés. */
function buildPots(s: GameState): { amount: number; eligible: number[] }[] {
  const contenders = s.seats.filter(live);
  const levels = [...new Set(contenders.map((p) => p.committed))].sort((a, b) => a - b);
  const pots: { amount: number; eligible: number[] }[] = [];
  let prev = 0;
  let distributed = 0;
  for (const level of levels) {
    let amount = 0;
    for (const p of s.seats) amount += Math.max(0, Math.min(p.committed, level) - prev);
    const eligible = contenders.filter((p) => p.committed >= level).map((p) => p.seat);
    if (amount > 0) pots.push({ amount, eligible });
    distributed += amount;
    prev = level;
  }
  const leftover = potTotal(s) - distributed;
  if (leftover > 0 && pots.length > 0) pots[pots.length - 1]!.amount += leftover;
  return pots;
}

/** Ordre de distribution des jetons impairs : à partir du premier siège après le bouton. */
function orderFromButton(s: GameState, seats: number[]): number[] {
  const n = s.seats.length;
  return seats.slice().sort((a, b) => ((a - s.button - 1 + n) % n) - ((b - s.button - 1 + n) % n));
}

function finishHand(s: GameState): void {
  refundUncalled(s);
  const n = s.seats.length;
  const contenders = s.seats.filter(live);
  const showdown = contenders.length >= 2;
  const won = new Array<number>(n).fill(0);
  const shown: ShownHand[] = [];
  const scores = new Map<number, number>();
  if (showdown) {
    for (const p of orderFromButton(s, contenders.map((c) => c.seat))) {
      const seat = s.seats[p]!;
      const all = [...seat.hole, ...s.board];
      const score = evaluate(all);
      scores.set(p, score);
      shown.push({ seat: p, cards: seat.hole.slice(), score, label: describeScore(score), best5: bestFive(all) });
    }
  }
  const raw = buildPots(s);
  const pots: PotResult[] = raw.map((pot, i) => {
    const label = raw.length === 1 ? "Pot" : i === 0 ? "Pot principal" : `Pot secondaire ${raw.length > 2 ? i : ""}`.trim();
    let winners: number[];
    let handLabel = "";
    if (!showdown || pot.eligible.length === 1) {
      winners = pot.eligible.slice();
      if (showdown) handLabel = describeScore(scores.get(winners[0]!)!);
    } else {
      let best = -1;
      for (const seat of pot.eligible) best = Math.max(best, scores.get(seat)!);
      winners = orderFromButton(s, pot.eligible.filter((seat) => scores.get(seat) === best));
      handLabel = describeScore(best);
    }
    const base = Math.floor(pot.amount / winners.length);
    let rest = pot.amount - base * winners.length;
    const shares = winners.map(() => {
      const extra = rest > 0 ? 1 : 0;
      rest -= extra;
      return base + extra;
    });
    winners.forEach((w, k) => (won[w]! += shares[k]!));
    return { label, amount: pot.amount, eligible: pot.eligible, winners, shares, handLabel };
  });

  for (const p of s.seats) {
    p.stack += won[p.seat]!;
    p.committed = 0;
    p.streetBet = 0;
  }
  const net = s.seats.map((p) => p.stack - p.startStack);
  const summary: string[] = [];
  for (const pot of pots) {
    const names = pot.winners.map((w) => (s.seats[w]!.isHero ? "toi" : s.seats[w]!.name));
    const avec = pot.handLabel ? ` avec ${lowerFirst(pot.handLabel)}` : "";
    const potName = pots.length > 1 ? `${pot.label} (${formatChips(pot.amount)}) : ` : "";
    if (pot.winners.length === 1) {
      const w = s.seats[pot.winners[0]!]!;
      const verb = w.isHero ? "Tu gagnes" : `${w.name} gagne`;
      summary.push(`${potName}${verb} ${formatChips(pot.shares[0]!)}${avec}.`);
    } else {
      summary.push(`${potName}Partage entre ${joinFr(names)} (${formatChips(pot.amount)})${avec}.`);
    }
  }
  for (const p of s.seats) {
    if (p.inHand && p.stack === 0) {
      const recharge = p.isHero ? s.config.rechargeHero : s.config.rechargeBots;
      if (!recharge) p.eliminated = true;
      summary.push(p.isHero ? (recharge ? "Tu n'as plus de jetons : ton tapis sera rechargé." : "Tu n'as plus de jetons.") : `${p.name} n'a plus de jetons.`);
    }
  }

  s.result = {
    handNumber: s.handNumber,
    showdown,
    board: s.board.slice(),
    pots,
    won,
    net,
    winners: [...new Set(pots.flatMap((p) => p.winners))],
    shown,
    summary,
  };
  s.phase = "finie";
  s.toAct = -1;
}

function lowerFirst(t: string): string {
  return t.charAt(0).toLowerCase() + t.slice(1);
}

function joinFr(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
}

/* ------------------------------------------------------------------ */
/* Positions, historique, recharge, sérialisation                      */
/* ------------------------------------------------------------------ */

/**
 * Position (nom 6-max) d'un siège pour la main en cours, d'après les joueurs servis :
 * 6 joueurs UTG, HJ, CO, BTN, SB, BB ; 5 : HJ, CO, BTN, SB, BB ; 4 : CO, BTN, SB, BB ; 3 : BTN, SB, BB ;
 * tête-à-tête : BTN (qui paie aussi la petite blinde) et BB. null si le joueur n'est pas servi.
 */
export function positionOf(s: GameState, seat: number): Position | null {
  const p = s.seats[seat];
  if (!p || !p.inHand || s.button < 0) return null;
  const order: number[] = [];
  let cur = s.button;
  do {
    if (s.seats[cur]!.inHand) order.push(cur);
    cur = (cur + 1) % s.seats.length;
  } while (cur !== s.button);
  const k = order.indexOf(seat);
  const n = order.length;
  if (n === 2) return k === 0 ? "BTN" : "BB";
  if (k === 0) return "BTN";
  if (k === 1) return "SB";
  if (k === 2) return "BB";
  const early: Position[] = ["UTG", "HJ", "CO"];
  return early[early.length - (n - 3) + (k - 3)] ?? null;
}

/**
 * Cartes de `seat` que l'écran peut montrer à `viewer` (défaut : le héros) :
 * ses propres cartes, ou celles montrées à l'abattage une fois la main finie. null = afficher des dos
 * (si le joueur est encore dans le coup) ou rien.
 */
export function visibleCards(s: GameState, seat: number, viewer: number = heroSeat(s)): Card[] | null {
  const p = s.seats[seat];
  if (!p || !p.inHand) return null;
  if (seat === viewer) return p.hole.slice();
  if (s.phase === "finie" && s.result?.shown.some((h) => h.seat === seat)) return p.hole.slice();
  return null;
}

/** Historique de la main rangé par rue. */
export function historyByStreet(s: GameState): Record<Street, ActionRecord[]> {
  const out: Record<Street, ActionRecord[]> = { preflop: [], flop: [], turn: [], river: [] };
  for (const r of s.history) out[r.street].push(r);
  return out;
}

/**
 * Rejoue la main depuis `handStart` : pour chaque action volontaire, l'état juste AVANT l'action
 * et la ligne d'historique correspondante (utile au coach et au récapitulatif).
 */
export function replayHand(s: GameState): { before: GameState; record: ActionRecord }[] {
  if (!s.handStart) return [];
  const out: { before: GameState; record: ActionRecord }[] = [];
  let cur = s.handStart;
  for (const r of s.history) {
    if (!r.action) continue;
    if (cur.toAct !== r.seat) break; // historique incohérent : on s'arrête
    out.push({ before: cur, record: r });
    cur = applyAction(cur, r.action);
  }
  return out;
}

/** Recharge un joueur entre deux mains (défaut : jusqu'au tapis de départ). */
export function rebuy(state: GameState, seat: number, amount?: number): GameState {
  if (state.phase === "enCours") throw new Error("Impossible de recharger pendant une main.");
  const p0 = state.seats[seat];
  if (!p0) throw new Error("Siège inconnu.");
  const target = amount ?? state.config.startingStack;
  if (!isPosInt(target)) throw new Error("Montant de recharge invalide.");
  if (p0.stack >= target) return state;
  const s = cloneState(state);
  const p = s.seats[seat]!;
  p.rebuyChips += target - p.stack;
  p.rebuys++;
  p.stack = target;
  p.eliminated = false;
  return s;
}

/** Sauvegarde : texte JSON. */
export function serializeGame(s: GameState): string {
  return JSON.stringify(s);
}

/** Restaure une partie sauvegardée. Lève une erreur en français si le texte est invalide. */
export function deserializeGame(text: string): GameState {
  let o: unknown;
  try {
    o = JSON.parse(text);
  } catch {
    throw new Error("Sauvegarde illisible (JSON invalide).");
  }
  const s = o as GameState;
  if (!s || typeof s !== "object" || s.version !== 1) throw new Error("Sauvegarde invalide ou d'une version inconnue.");
  if (!Array.isArray(s.seats) || s.seats.length < 2 || s.seats.length > MAX_PLAYERS) throw new Error("Sauvegarde invalide : joueurs manquants.");
  if (!s.config || !isPosInt(s.config.bigBlind)) throw new Error("Sauvegarde invalide : configuration manquante.");
  for (const p of s.seats) {
    if (!isNonNegInt(p.stack) || !isNonNegInt(p.committed) || !Array.isArray(p.hole)) throw new Error("Sauvegarde invalide : tapis incorrect.");
  }
  if (!["attente", "enCours", "finie"].includes(s.phase)) throw new Error("Sauvegarde invalide : état de la main inconnu.");
  return s;
}
