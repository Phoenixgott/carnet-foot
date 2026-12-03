/**
 * Calcul d'équité (part du pot gagnée en moyenne) — propriétaire : agent A (moteur).
 *
 * - Énumération exacte de tous les cas quand ils sont peu nombreux (ex. main contre main au flop :
 *   990 tableaux ; au turn : 44) ; sinon Monte-Carlo (20 000 tirages par défaut).
 * - Chaque joueur a une liste de combos : une main précise ([[c1, c2]]) ou une range (plusieurs combos).
 *   Les combos incompatibles avec le tableau et les cartes mortes sont écartés. À chaque tirage,
 *   la distribution des mains est uniforme parmi toutes les attributions sans carte en double
 *   (comme les calculateurs classiques). Une range sans aucun combo possible → erreur claire.
 * - Une range qui contient toutes les mains possibles est traitée comme une main aléatoire
 *   (distribuée depuis le paquet : plus rapide, même résultat).
 * - `equity[i]` = (victoires + parts de partage) / tirages ; `win[i]` = victoires seules / tirages ;
 *   `tie[i]` = tirages où le joueur partage le pot / tirages. Toutes les valeurs sont entre 0 et 1.
 */
import { type Card, type Combo, cardLabel } from "./cards";
import { CARD_HI, CARD_LO, evaluatePacked } from "./evaluator";

export interface EquityResult {
  equity: number[];
  win: number[];
  tie: number[];
  samples: number;
  exact: boolean;
}

export interface EquityOptions {
  players: Combo[][]; // un tableau de combos par joueur (main précise = [[c1, c2]], range = plusieurs combos)
  board?: Card[]; // 0, 3, 4 ou 5 cartes (1 ou 2 cartes sont aussi acceptées)
  dead?: Card[];
  iterations?: number; // Monte-Carlo (défaut 20 000) ; énumération exacte si peu de cas
  rng?: () => number;
}

/** Nombre de tirages Monte-Carlo par défaut. */
export const DEFAULT_ITERATIONS = 20_000;
/**
 * Au-delà de ce nombre de cas (attributions de mains × tableaux possibles), on passe en Monte-Carlo,
 * sauf si le nombre de tirages demandé est encore plus grand (l'exact ne coûte alors pas plus cher).
 */
export const EXACT_MAX_CASES = 300_000;
/** Nombre maximal d'attributions de mains gardées en mémoire pour l'énumération exacte. */
const EXACT_MAX_TUPLES = 1_000_000;
/** En Monte-Carlo, liste explicite des attributions compatibles si leur nombre reste raisonnable. */
const TUPLE_LIST_LIMIT = 100_000;
/** Garde-fou du tirage par rejet : au-delà, on considère les ranges incompatibles. */
const MAX_REJECTIONS = 100_000;

const INCOMPATIBLE_RANGES =
  "Les ranges des joueurs sont incompatibles : impossible de donner une main à chacun sans carte en double.";

/* ------------------------------------------------------------------ */
/* Préparation et validation                                           */
/* ------------------------------------------------------------------ */

/** Combos d'un joueur, à plat : [a0, b0, a1, b1, …] ; null = main aléatoire. */
type PlayerList = number[] | null;

interface Prepared {
  n: number;
  boardLo: number;
  boardHi: number;
  /** Cartes de tableau restant à tirer. */
  k: number;
  /** Cartes du tableau ou mortes. */
  taken: Uint8Array;
  /** Listes de combos (déjà filtrées) ; null = main aléatoire. */
  lists: PlayerList[];
  fixed: boolean[];
  /** Cartes ni prises ni tenues par un joueur à main fixe. */
  freeCards: number[];
}

function checkCard(c: unknown, where: string): number {
  if (typeof c !== "number" || !Number.isInteger(c) || c < 0 || c > 51) {
    throw new Error(`${where} : carte invalide (${String(c)}).`);
  }
  return c;
}

function noComboError(player: number): Error {
  return new Error(
    `Joueur ${player + 1} : aucune main de sa range n'est possible avec les cartes déjà prises ` +
      `(tableau, cartes mortes ou mains des autres joueurs).`,
  );
}

function normalizeRange(p: readonly Combo[] | null, player: number, taken: Uint8Array): PlayerList {
  if (p === null) return null;
  if (!Array.isArray(p) || p.length === 0) {
    throw new Error(`Joueur ${player + 1} : aucune main indiquée (range vide).`);
  }
  const seen = new Uint8Array(52 * 52);
  const out: number[] = [];
  for (const combo of p) {
    if (!combo || combo.length !== 2) throw new Error(`Joueur ${player + 1} : une main doit avoir exactement deux cartes.`);
    const a = checkCard(combo[0], `Joueur ${player + 1}`);
    const b = checkCard(combo[1], `Joueur ${player + 1}`);
    if (a === b) throw new Error(`Joueur ${player + 1} : la main ${cardLabel(a)} ${cardLabel(b)} contient deux fois la même carte.`);
    if (taken[a] || taken[b]) continue;
    const lo = a < b ? a : b;
    const hi = a < b ? b : a;
    if (seen[lo * 52 + hi]) continue;
    seen[lo * 52 + hi] = 1;
    out.push(lo, hi);
  }
  if (out.length === 0) throw noComboError(player);
  return out;
}

function prepare(
  players: readonly (readonly Combo[] | null)[],
  board: readonly Card[] = [],
  dead: readonly Card[] = [],
): Prepared {
  if (!Array.isArray(players) || players.length < 2) {
    throw new Error("Il faut au moins deux joueurs pour calculer une équité.");
  }
  if (board.length > 5) throw new Error(`Le tableau a au plus 5 cartes (reçu ${board.length}).`);
  const n = players.length;
  const taken = new Uint8Array(52);
  let boardLo = 0;
  let boardHi = 0;
  for (const c of board) {
    checkCard(c, "Tableau");
    if (taken[c]) throw new Error(`La carte ${cardLabel(c)} apparaît deux fois sur le tableau.`);
    taken[c] = 1;
    boardLo |= CARD_LO[c]!;
    boardHi |= CARD_HI[c]!;
  }
  for (const c of dead) {
    checkCard(c, "Cartes mortes");
    if (taken[c]) throw new Error(`La carte ${cardLabel(c)} est en double (tableau ou cartes mortes).`);
    taken[c] = 1;
  }

  const lists = players.map((p, i) => normalizeRange(p, i, taken));

  // Mains fixes (un seul combo possible) : on retire leurs cartes des autres ranges, jusqu'à stabilité.
  const owner = new Int8Array(52); // numéro du joueur (1..n) qui tient la carte, 0 sinon
  const fixed = new Array<boolean>(n).fill(false);
  for (let changed = true; changed; ) {
    changed = false;
    for (let i = 0; i < n; i++) {
      const l = lists[i]!;
      if (l === null || fixed[i] || l.length !== 2) continue;
      fixed[i] = true;
      changed = true;
      for (const c of l) {
        if (owner[c]) {
          throw new Error(`Les joueurs ${owner[c]} et ${i + 1} ont la même carte (${cardLabel(c)}).`);
        }
        owner[c] = i + 1;
      }
    }
    if (!changed) break;
    for (let i = 0; i < n; i++) {
      const l = lists[i]!;
      if (l === null || fixed[i]) continue;
      const kept: number[] = [];
      for (let j = 0; j < l.length; j += 2) {
        if (!owner[l[j]!] && !owner[l[j + 1]!]) kept.push(l[j]!, l[j + 1]!);
      }
      if (kept.length === 0) throw noComboError(i);
      lists[i] = kept;
    }
  }

  const freeCards: number[] = [];
  for (let c = 0; c < 52; c++) if (!taken[c] && !owner[c]) freeCards.push(c);
  const free = freeCards.length;

  // Une range qui contient toutes les mains possibles = main aléatoire.
  const allPairs = (free * (free - 1)) / 2;
  let nonFixed = 0;
  for (let i = 0; i < n; i++) {
    if (fixed[i]) continue;
    nonFixed++;
    if (lists[i] !== null && lists[i]!.length / 2 === allPairs) lists[i] = null;
  }

  const k = 5 - board.length;
  if (2 * nonFixed + k > free) {
    throw new Error("Pas assez de cartes dans le paquet pour distribuer toutes les mains et le tableau.");
  }
  return { n, boardLo, boardHi, k, taken, lists, fixed, freeCards };
}

/** Coefficient binomial C(n, k) (flottant exact pour les petites valeurs). */
function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
}

/** Toutes les paires de cartes d'une liste (range « aléatoire » développée). */
function allPairsOf(cards: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) out.push(cards[i]!, cards[j]!);
  return out;
}

/** Énumère toutes les attributions de combos sans carte en double. Résultat à plat (2 cartes par liste). */
function enumerateTuples(lists: readonly number[][]): { data: Uint8Array; count: number } {
  const m = lists.length;
  const out: number[] = [];
  const cur = new Array<number>(2 * m).fill(0);
  const used = new Uint8Array(52);
  const rec = (i: number): void => {
    if (i === m) {
      for (let j = 0; j < 2 * m; j++) out.push(cur[j]!);
      return;
    }
    const l = lists[i]!;
    for (let j = 0; j < l.length; j += 2) {
      const a = l[j]!;
      const b = l[j + 1]!;
      if (used[a] || used[b]) continue;
      used[a] = 1;
      used[b] = 1;
      cur[2 * i] = a;
      cur[2 * i + 1] = b;
      rec(i + 1);
      used[a] = 0;
      used[b] = 0;
    }
  };
  rec(0);
  return { data: Uint8Array.from(out), count: m === 0 ? 1 : out.length / (2 * m) };
}

/* ------------------------------------------------------------------ */
/* Comptage des résultats                                              */
/* ------------------------------------------------------------------ */

class Tally {
  readonly win: Float64Array;
  readonly tie: Float64Array;
  readonly share: Float64Array;
  readonly scores: Int32Array;
  samples = 0;

  constructor(readonly n: number) {
    this.win = new Float64Array(n);
    this.tie = new Float64Array(n);
    this.share = new Float64Array(n);
    this.scores = new Int32Array(n);
  }

  /** Abattage : tableau (format compact) + mains des joueurs. */
  showdown(blo: number, bhi: number, plo: Int32Array, phi: Int32Array): void {
    const n = this.n;
    const scores = this.scores;
    let best = -1;
    let nb = 0;
    for (let i = 0; i < n; i++) {
      const s = evaluatePacked(blo | plo[i]!, bhi | phi[i]!);
      scores[i] = s;
      if (s > best) {
        best = s;
        nb = 1;
      } else if (s === best) {
        nb++;
      }
    }
    this.samples++;
    if (nb === 1) {
      for (let i = 0; i < n; i++) {
        if (scores[i] === best) {
          this.win[i]!++;
          this.share[i]!++;
          break;
        }
      }
    } else {
      const part = 1 / nb;
      for (let i = 0; i < n; i++) {
        if (scores[i] === best) {
          this.tie[i]!++;
          this.share[i]! += part;
        }
      }
    }
  }

  result(exact: boolean): EquityResult {
    const s = this.samples;
    const f = (a: Float64Array) => Array.from(a, (v) => (s > 0 ? v / s : 0));
    return { equity: f(this.share), win: f(this.win), tie: f(this.tie), samples: s, exact };
  }
}

/* ------------------------------------------------------------------ */
/* Travaux (exact ou Monte-Carlo), exécutables par morceaux            */
/* ------------------------------------------------------------------ */

interface Job {
  readonly exact: boolean;
  /** Nombre total d'unités de travail (cas ou tirages). */
  readonly total: number;
  done: number;
  /** Traite au plus `units` unités. */
  run(units: number): void;
  result(): EquityResult;
}

/** Énumération exacte : pour chaque attribution de mains, tous les tableaux possibles. */
class ExactJob implements Job {
  readonly exact = true;
  readonly total: number;
  done = 0;
  private readonly tally: Tally;
  private readonly plo: Int32Array;
  private readonly phi: Int32Array;
  private readonly deck: Int32Array;
  private readonly idx: Int32Array;
  private readonly inHand = new Uint8Array(52);
  private readonly D: number;
  private t = 0;
  private ready = false;

  constructor(
    private readonly p: Prepared,
    private readonly tuples: Uint8Array,
    private readonly count: number,
  ) {
    let available = 0;
    for (let c = 0; c < 52; c++) if (!p.taken[c]) available++;
    this.D = available - 2 * p.n;
    this.total = count * choose(this.D, p.k);
    this.tally = new Tally(p.n);
    this.plo = new Int32Array(p.n);
    this.phi = new Int32Array(p.n);
    this.deck = new Int32Array(this.D);
    this.idx = new Int32Array(p.k);
  }

  private setupTuple(): void {
    const { n, taken, k } = this.p;
    const base = this.t * 2 * n;
    const inHand = this.inHand;
    inHand.fill(0);
    for (let i = 0; i < n; i++) {
      const a = this.tuples[base + 2 * i]!;
      const b = this.tuples[base + 2 * i + 1]!;
      inHand[a] = 1;
      inHand[b] = 1;
      this.plo[i] = CARD_LO[a]! | CARD_LO[b]!;
      this.phi[i] = CARD_HI[a]! | CARD_HI[b]!;
    }
    let d = 0;
    for (let c = 0; c < 52; c++) if (!taken[c] && !inHand[c]) this.deck[d++] = c;
    for (let j = 0; j < k; j++) this.idx[j] = j;
    this.ready = true;
  }

  run(units: number): void {
    const { k, boardLo, boardHi } = this.p;
    const { deck, idx, D, plo, phi, tally } = this;
    let left = units;
    while (left > 0 && this.t < this.count) {
      if (!this.ready) this.setupTuple();
      while (left > 0) {
        let blo = boardLo;
        let bhi = boardHi;
        for (let j = 0; j < k; j++) {
          const c = deck[idx[j]!]!;
          blo |= CARD_LO[c]!;
          bhi |= CARD_HI[c]!;
        }
        tally.showdown(blo, bhi, plo, phi);
        left--;
        this.done++;
        // Combinaison suivante de k cartes parmi D.
        let i = k - 1;
        while (i >= 0 && idx[i] === D - k + i) i--;
        if (i < 0) {
          this.t++;
          this.ready = false;
          break;
        }
        idx[i]!++;
        for (let j = i + 1; j < k; j++) idx[j] = idx[j - 1]! + 1;
      }
    }
  }

  result(): EquityResult {
    return this.tally.result(true);
  }
}

/** Monte-Carlo : tirages aléatoires des ranges, des mains aléatoires et du reste du tableau. */
class MonteCarloJob implements Job {
  readonly exact = false;
  done = 0;
  private readonly tally: Tally;
  private readonly plo: Int32Array;
  private readonly phi: Int32Array;
  /** Joueurs à range (ni fixes ni aléatoires) et leurs listes. */
  private readonly rangePlayers: number[] = [];
  private readonly rangeLists: number[][] = [];
  /** Attributions compatibles des joueurs à range (si leur nombre est raisonnable), sinon rejet. */
  private readonly tupleList: Uint8Array | null = null;
  private readonly tupleCount: number = 0;
  private readonly randomPlayers: number[] = [];
  private readonly deck: Int32Array;
  private readonly stamp = new Int32Array(52);
  private mark = 0;

  constructor(
    private readonly p: Prepared,
    readonly total: number,
    private readonly rng: () => number,
  ) {
    const n = p.n;
    this.tally = new Tally(n);
    this.plo = new Int32Array(n);
    this.phi = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const l = p.lists[i]!;
      if (p.fixed[i]) {
        this.plo[i] = CARD_LO[l![0]!]! | CARD_LO[l![1]!]!;
        this.phi[i] = CARD_HI[l![0]!]! | CARD_HI[l![1]!]!;
      } else if (l === null) {
        this.randomPlayers.push(i);
      } else {
        this.rangePlayers.push(i);
        this.rangeLists.push(l);
      }
    }
    this.deck = Int32Array.from(p.freeCards);
    let product = 1;
    for (const l of this.rangeLists) product *= l.length / 2;
    if (this.rangeLists.length > 0 && product <= TUPLE_LIST_LIMIT) {
      const { data, count } = enumerateTuples(this.rangeLists);
      if (count === 0) throw new Error(INCOMPATIBLE_RANGES);
      this.tupleList = data;
      this.tupleCount = count;
    }
  }

  run(units: number): void {
    const { rng, stamp, deck, plo, phi, tally, rangePlayers, rangeLists, randomPlayers } = this;
    const { k, boardLo, boardHi } = this.p;
    const m = rangePlayers.length;
    const nr = randomPlayers.length;
    const need = 2 * nr + k;
    const D = deck.length;
    for (let u = 0; u < units && this.done < this.total; u++) {
      let mark = ++this.mark;

      // 1. Mains des joueurs à range.
      if (this.tupleList !== null) {
        const list = this.tupleList;
        const base = Math.floor(rng() * this.tupleCount) * 2 * m;
        for (let r = 0; r < m; r++) {
          const a = list[base + 2 * r]!;
          const b = list[base + 2 * r + 1]!;
          stamp[a] = mark;
          stamp[b] = mark;
          const i = rangePlayers[r]!;
          plo[i] = CARD_LO[a]! | CARD_LO[b]!;
          phi[i] = CARD_HI[a]! | CARD_HI[b]!;
        }
      } else if (m > 0) {
        // Tirage par rejet : uniforme parmi les attributions sans carte en double.
        let rejections = 0;
        for (let r = 0; r < m; ) {
          const l = rangeLists[r]!;
          const j = Math.floor(rng() * (l.length >> 1)) << 1;
          const a = l[j]!;
          const b = l[j + 1]!;
          if (stamp[a] === mark || stamp[b] === mark) {
            if (++rejections > MAX_REJECTIONS) throw new Error(INCOMPATIBLE_RANGES);
            mark = ++this.mark;
            r = 0;
            continue;
          }
          stamp[a] = mark;
          stamp[b] = mark;
          const i = rangePlayers[r]!;
          plo[i] = CARD_LO[a]! | CARD_LO[b]!;
          phi[i] = CARD_HI[a]! | CARD_HI[b]!;
          r++;
        }
      }

      // 2. Mains aléatoires puis reste du tableau : Fisher-Yates partiel en sautant les cartes prises.
      for (let j = 0; j < need; ) {
        const r = j + Math.floor(rng() * (D - j));
        const c = deck[r]!;
        if (stamp[c] === mark) continue;
        deck[r] = deck[j]!;
        deck[j] = c;
        stamp[c] = mark;
        j++;
      }
      for (let q = 0; q < nr; q++) {
        const a = deck[2 * q]!;
        const b = deck[2 * q + 1]!;
        const i = randomPlayers[q]!;
        plo[i] = CARD_LO[a]! | CARD_LO[b]!;
        phi[i] = CARD_HI[a]! | CARD_HI[b]!;
      }
      let blo = boardLo;
      let bhi = boardHi;
      for (let j = 2 * nr; j < need; j++) {
        const c = deck[j]!;
        blo |= CARD_LO[c]!;
        bhi |= CARD_HI[c]!;
      }

      tally.showdown(blo, bhi, plo, phi);
      this.done++;
    }
  }

  result(): EquityResult {
    return this.tally.result(false);
  }
}

function checkIterations(iterations: number | undefined): number {
  if (iterations === undefined) return DEFAULT_ITERATIONS;
  if (typeof iterations !== "number" || !Number.isFinite(iterations) || iterations < 1) {
    throw new Error("Le nombre de tirages doit être un entier positif.");
  }
  return Math.floor(iterations);
}

function createJob(
  players: readonly (readonly Combo[] | null)[],
  board: readonly Card[] | undefined,
  dead: readonly Card[] | undefined,
  iterationsOpt: number | undefined,
  rng: (() => number) | undefined,
): Job {
  const iterations = checkIterations(iterationsOpt);
  const p = prepare(players, board ?? [], dead ?? []);

  // Nombre de cas pour l'énumération exacte.
  const free = p.freeCards.length;
  let nonFixed = 0;
  let product = 1;
  for (let i = 0; i < p.n; i++) {
    if (p.fixed[i]) continue;
    nonFixed++;
    const l = p.lists[i];
    product *= l === null ? (free * (free - 1)) / 2 : l.length / 2;
  }
  const boards = choose(free - 2 * nonFixed, p.k);
  const cases = product * boards;
  if (cases <= Math.max(EXACT_MAX_CASES, iterations) && product <= EXACT_MAX_TUPLES) {
    const lists = p.lists.map((l) => (l === null ? allPairsOf(p.freeCards) : l));
    const { data, count } = enumerateTuples(lists);
    if (count === 0) throw new Error(INCOMPATIBLE_RANGES);
    return new ExactJob(p, data, count);
  }
  return new MonteCarloJob(p, iterations, rng ?? Math.random);
}

/* ------------------------------------------------------------------ */
/* API publique                                                        */
/* ------------------------------------------------------------------ */

/** Équité de chaque joueur (synchrone). Lève une erreur en français si les données sont incohérentes. */
export function calcEquity(opts: EquityOptions): EquityResult {
  const job = createJob(opts.players, opts.board, opts.dead, opts.iterations, opts.rng);
  job.run(job.total);
  return job.result();
}

/** Durée maximale d'un morceau de calcul avant de rendre la main à l'interface (ms). */
const SLICE_MS = 12;
const SLICE_UNITS = 1024;

/** Vrai si l'erreur vient d'un `cancel()` de calcEquityAsync. */
export function isCancelledError(e: unknown): boolean {
  return e instanceof Error && e.name === "AbortError";
}

/**
 * Version non bloquante : le calcul est découpé en morceaux (~12 ms, setTimeout 0) pour ne pas figer
 * l'interface. `onProgress(résultatPartiel, avancement)` est appelé après chaque morceau, avec
 * `avancement` entre 0 et 1 (1 = terminé, appel final compris).
 * `cancel()` arrête le calcul : la promesse est alors rejetée avec une erreur `name === "AbortError"`
 * (voir `isCancelledError`) et onProgress n'est plus appelé. Une donnée invalide rejette aussi la promesse.
 * Avec le même `rng`, le résultat final est identique à celui de `calcEquity`.
 */
export function calcEquityAsync(
  opts: EquityOptions,
  onProgress?: (r: EquityResult, done: number) => void,
): { promise: Promise<EquityResult>; cancel(): void } {
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let rejectPromise: (e: unknown) => void = () => {};

  const promise = new Promise<EquityResult>((resolve, reject) => {
    rejectPromise = reject;
    let job: Job;
    try {
      job = createJob(opts.players, opts.board, opts.dead, opts.iterations, opts.rng);
    } catch (e) {
      reject(e);
      return;
    }
    const tick = (): void => {
      timer = undefined;
      if (cancelled) return;
      try {
        const start = Date.now();
        do {
          job.run(SLICE_UNITS);
        } while (job.done < job.total && Date.now() - start < SLICE_MS);
        const finished = job.done >= job.total;
        const r = job.result();
        onProgress?.(r, finished ? 1 : job.done / job.total);
        if (cancelled) return;
        if (finished) resolve(r);
        else timer = setTimeout(tick, 0);
      } catch (e) {
        reject(e);
      }
    };
    timer = setTimeout(tick, 0);
  });

  return {
    promise,
    cancel(): void {
      if (cancelled) return;
      cancelled = true;
      if (timer !== undefined) clearTimeout(timer);
      const err = new Error("Calcul annulé.");
      err.name = "AbortError";
      rejectPromise(err);
    },
  };
}

/**
 * Équité du héros (index 0) contre `opponents` adversaires aux mains aléatoires.
 * Exact si peu de cas (ex. un adversaire au turn ou à la river), sinon Monte-Carlo.
 */
export function equityVsRandom(
  hero: Combo,
  board: Card[],
  opponents: number,
  iterations?: number,
  rng?: () => number,
): EquityResult {
  if (!Number.isInteger(opponents) || opponents < 1) {
    throw new Error("Il faut au moins un adversaire (nombre entier).");
  }
  const players: (readonly Combo[] | null)[] = [[hero]];
  for (let i = 0; i < opponents; i++) players.push(null);
  const job = createJob(players, board, [], iterations, rng);
  job.run(job.total);
  return job.result();
}
