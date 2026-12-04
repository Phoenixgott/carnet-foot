import { test } from "node:test";
import assert from "node:assert/strict";
import { type Card, type Combo, deckWithout, makeRng, parseCards } from "../src/core/cards";
import { compareHands } from "../src/core/evaluator";
import {
  DEFAULT_ITERATIONS,
  calcEquity,
  calcEquityAsync,
  equityVsRandom,
  isCancelledError,
  type EquityResult,
} from "../src/core/equity";

const combo = (s: string): Combo => {
  const c = parseCards(s);
  return [c[0]!, c[1]!];
};
const cards = (s: string): Card[] => parseCards(s);

/** Tous les combos d'une paire (6) ou d'une main assortie (4) à partir des rangs. */
function pairCombos(rank: string): Combo[] {
  const suits = "shdc";
  const out: Combo[] = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) out.push(combo(rank + suits[i] + rank + suits[j]));
  return out;
}

/** Équité exacte de référence, par force brute naïve (compareHands), joueurs à main fixe. */
function bruteForce(hands: Combo[], board: Card[]): number[] {
  const deck = deckWithout([...hands.flat(), ...board]);
  const need = 5 - board.length;
  const eq = new Array<number>(hands.length).fill(0);
  let total = 0;
  const pick: Card[] = [];
  const rec = (start: number): void => {
    if (pick.length === need) {
      const full = [...board, ...pick];
      let winners: number[] = [0];
      for (let i = 1; i < hands.length; i++) {
        const c = compareHands([...hands[i]!, ...full], [...hands[winners[0]!]!, ...full]);
        if (c > 0) winners = [i];
        else if (c === 0) winners.push(i);
      }
      for (const w of winners) eq[w]! += 1 / winners.length;
      total++;
      return;
    }
    for (let i = start; i < deck.length; i++) {
      pick.push(deck[i]!);
      rec(i + 1);
      pick.pop();
    }
  };
  rec(0);
  return eq.map((v) => v / total);
}

function assertClose(actual: number, expected: number, tol: number, msg = ""): void {
  assert.ok(Math.abs(actual - expected) <= tol, `${msg} attendu ${expected} ± ${tol}, obtenu ${actual}`);
}

function assertSumsToOne(r: EquityResult): void {
  assertClose(r.equity.reduce((a, b) => a + b, 0), 1, 1e-9, "somme des équités");
}

test("AA contre KK préflop ≈ 81-82 % (Monte-Carlo)", () => {
  const r = calcEquity({ players: [[combo("AsAh")], [combo("KdKc")]], rng: makeRng(1) });
  assert.equal(r.exact, false);
  assert.equal(r.samples, DEFAULT_ITERATIONS);
  // Valeur exacte (énumération des 1 712 304 tableaux) : 81,26 %.
  assertClose(r.equity[0]!, 0.8126, 0.012, "AA");
  assertSumsToOne(r);
  assert.ok(r.tie[0]! > 0 && r.tie[0]! < 0.02);
  assertClose(r.win[0]! + r.tie[0]! / 2, r.equity[0]!, 1e-9);
});

test("préflop exact si on demande assez de tirages (AA contre KK, AKs contre QQ)", () => {
  const aa = calcEquity({ players: [[combo("AsAh")], [combo("KdKc")]], iterations: 2_000_000 });
  assert.equal(aa.exact, true);
  assert.equal(aa.samples, 1_712_304);
  assertClose(aa.equity[0]!, 0.81255, 0.0001);
  assertClose(aa.win[0]!, 0.81065, 0.0001);
});

test("AKs contre QQ ≈ 46 %", () => {
  const r = calcEquity({ players: [[combo("AhKh")], [combo("QsQd")]], rng: makeRng(2) });
  // Valeur exacte : 46,21 %.
  assertClose(r.equity[0]!, 0.4621, 0.012, "AKs");
  assertSumsToOne(r);
});

test("AA contre une main aléatoire ≈ 85 %", () => {
  const r = equityVsRandom(combo("AsAh"), [], 1, 20_000, makeRng(3));
  assert.equal(r.equity.length, 2);
  assertClose(r.equity[0]!, 0.852, 0.012, "AA vs aléatoire");
  // Même chose avec une range « toutes les mains » passée à calcEquity.
  const all: Combo[] = [];
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) all.push([a, b]);
  const r2 = calcEquity({ players: [[combo("AsAh")], all], rng: makeRng(4) });
  assertClose(r2.equity[0]!, 0.852, 0.012, "AA vs toutes les mains");
});

test("contre plusieurs adversaires aléatoires", () => {
  const r = equityVsRandom(combo("AsAh"), [], 4, 20_000, makeRng(5));
  assert.equal(r.equity.length, 5);
  assertSumsToOne(r);
  // AA contre 4 mains aléatoires : environ 56 %.
  assertClose(r.equity[0]!, 0.56, 0.03);
  // Les adversaires sont symétriques.
  for (let i = 1; i < 5; i++) assertClose(r.equity[i]!, (1 - r.equity[0]!) / 4, 0.02);
});

test("flop : énumération exacte vérifiée par force brute", () => {
  const hands = [combo("AsAd"), combo("9h8h")];
  const board = cards("Kh 5h 2c");
  const r = calcEquity({ players: hands.map((h) => [h]), board });
  assert.equal(r.exact, true);
  assert.equal(r.samples, 990); // C(45, 2)
  const ref = bruteForce(hands, board);
  assertClose(r.equity[0]!, ref[0]!, 1e-12);
  assertClose(r.equity[1]!, ref[1]!, 1e-12);
});

test("flop à trois joueurs : exact et vérifié", () => {
  const hands = [combo("AhKd"), combo("QsQc"), combo("Js Ts")];
  const board = cards("Qh 9s 2s");
  const r = calcEquity({ players: hands.map((h) => [h]), board });
  assert.equal(r.exact, true);
  assert.equal(r.samples, 903); // C(43, 2)
  const ref = bruteForce(hands, board);
  for (let i = 0; i < 3; i++) assertClose(r.equity[i]!, ref[i]!, 1e-12);
  assertSumsToOne(r);
});

test("turn : 9 outs de couleur sur 44 cartes", () => {
  // AA contre tirage couleur au turn : seul un cœur fait gagner 9h8h (aucune quinte possible).
  const r = calcEquity({ players: [[combo("AsAd")], [combo("9h8h")]], board: cards("Kh 5h 2c Jd") });
  assert.equal(r.exact, true);
  assert.equal(r.samples, 44);
  assertClose(r.equity[1]!, 9 / 44, 1e-12);
  assertClose(r.equity[0]!, 35 / 44, 1e-12);
});

test("river : résultat certain et partage", () => {
  const board = cards("Ts Js Qd Kc Ah"); // quinte au tableau
  const r = calcEquity({ players: [[combo("2c3d")], [combo("4c5d")]], board });
  assert.equal(r.exact, true);
  assert.deepEqual(r.equity, [0.5, 0.5]);
  assert.deepEqual(r.tie, [1, 1]);
  assert.deepEqual(r.win, [0, 0]);
  const r2 = calcEquity({ players: [[combo("AsAd")], [combo("2c3d")]], board: cards("Ac 7h 8d Kc 4s") });
  assert.deepEqual(r2.equity, [1, 0]);
});

test("cartes mortes prises en compte", () => {
  // Au turn, si 4 cœurs sont morts, il ne reste que 5 outs sur 40 cartes.
  const r = calcEquity({
    players: [[combo("AsAd")], [combo("9h8h")]],
    board: cards("Kh 5h 2c Jd"),
    dead: cards("2h 3h 4h 6h"),
  });
  assert.equal(r.samples, 40);
  assertClose(r.equity[1]!, 5 / 40, 1e-12);
});

test("range contre main : exact, égal à la moyenne des combos", () => {
  const board = cards("Kh 5h 2c");
  const range = [...pairCombos("Q"), ...pairCombos("J")];
  const r = calcEquity({ players: [[combo("AsKd")], range], board });
  assert.equal(r.exact, true);
  let sum = 0;
  for (const c of range) sum += bruteForce([combo("AsKd"), c], board)[0]!;
  assertClose(r.equity[0]!, sum / range.length, 1e-12);
});

test("range contre range (Monte-Carlo) : AA contre KK ≈ 82 %", () => {
  const r = calcEquity({ players: [pairCombos("A"), pairCombos("K")], rng: makeRng(6) });
  assert.equal(r.exact, false);
  // Moyenne sur tous les combos : 82,0 % environ (selon les couleurs partagées).
  assertClose(r.equity[0]!, 0.82, 0.015);
});

test("ranges qui se chevauchent : jamais de carte en double", () => {
  // Les deux joueurs ont AA : seules les attributions sans as commun sont possibles → partage.
  const r = calcEquity({ players: [pairCombos("A"), pairCombos("A")], rng: makeRng(8), iterations: 5000 });
  assertClose(r.equity[0]!, 0.5, 0.03);
  assert.ok(r.tie[0]! > 0.9);
});

test("les combos incompatibles avec le tableau sont écartés", () => {
  // Le joueur 2 a « AA » mais As est au tableau : il ne reste que 3 combos (sans As).
  const board = cards("As 7d 2c");
  const r = calcEquity({ players: [[combo("KsKd")], pairCombos("A")], board });
  assert.equal(r.exact, true);
  assert.equal(r.samples, 3 * 990);
  assert.ok(r.equity[1]! > 0.9);
});

test("erreurs claires", () => {
  assert.throws(() => calcEquity({ players: [[combo("AsAh")]] }), /au moins deux joueurs/);
  assert.throws(() => calcEquity({ players: [[combo("AsAh")], []] }), /Joueur 2 : aucune main indiquée/);
  // Range sans combo compatible avec le tableau.
  assert.throws(
    () => calcEquity({ players: [[combo("KsKd")], [combo("AsAh")]], board: cards("As 7d 2c") }),
    /Joueur 2 : aucune main de sa range n'est possible/,
  );
  // Range sans combo compatible avec la main d'un autre joueur.
  assert.throws(
    () => calcEquity({ players: [[combo("AsAh")], [combo("AsKd"), combo("AhQd")]] }),
    /Joueur 2 : aucune main de sa range n'est possible/,
  );
  // Deux mains fixes avec la même carte.
  assert.throws(() => calcEquity({ players: [[combo("AsAh")], [combo("AsKd")]] }), /Les joueurs 1 et 2 ont la même carte/);
  // Ranges impossibles à distribuer ensemble.
  assert.throws(
    () => calcEquity({ players: [[combo("AsAh"), combo("AsAd")], [combo("AsKs"), combo("AhAd")]] }),
    /incompatibles/,
  );
  assert.throws(() => calcEquity({ players: [[combo("AsAh")], [combo("KsKd")]], board: cards("As 7d") .concat(cards("As")) }), /deux fois/);
  assert.throws(() => calcEquity({ players: [[combo("AsAh")], [[3, 3]]] }), /deux fois la même carte/);
  assert.throws(() => equityVsRandom(combo("AsAh"), [], 0), /au moins un adversaire/);
});

test("reproductible avec la même graine", () => {
  const opts = () => ({ players: [[combo("AsKs")], pairCombos("Q")], rng: makeRng(99), iterations: 3000 });
  assert.deepEqual(calcEquity(opts()), calcEquity(opts()));
});

test("calcEquityAsync : progression puis même résultat que la version synchrone", async () => {
  const opts = () => ({ players: [[combo("AsAh")], [combo("KdKc")]], rng: makeRng(11), iterations: 60_000 });
  const progress: number[] = [];
  const job = calcEquityAsync(opts(), (r, done) => {
    progress.push(done);
    assert.ok(r.samples > 0);
  });
  const r = await job.promise;
  assert.deepEqual(r, calcEquity(opts()));
  assert.ok(progress.length >= 1);
  assert.equal(progress[progress.length - 1], 1);
  for (let i = 1; i < progress.length; i++) assert.ok(progress[i]! >= progress[i - 1]!);
});

test("calcEquityAsync : exact au flop", async () => {
  const r = await calcEquityAsync({ players: [[combo("AsAd")], [combo("9h8h")]], board: cards("Kh 5h 2c") }).promise;
  assert.equal(r.exact, true);
  assertClose(r.equity[0]!, bruteForce([combo("AsAd"), combo("9h8h")], cards("Kh 5h 2c"))[0]!, 1e-12);
});

test("calcEquityAsync : cancel() arrête le calcul", async () => {
  let calls = 0;
  const job = calcEquityAsync(
    { players: [[combo("AsAh")], [combo("KdKc")]], iterations: 50_000_000, rng: makeRng(1) },
    () => {
      calls++;
    },
  );
  await new Promise((res) => setTimeout(res, 30));
  job.cancel();
  const callsAtCancel = calls;
  await assert.rejects(job.promise, (e: unknown) => isCancelledError(e));
  await new Promise((res) => setTimeout(res, 30));
  assert.equal(calls, callsAtCancel);
});

test("calcEquityAsync : une donnée invalide rejette la promesse", async () => {
  await assert.rejects(calcEquityAsync({ players: [[combo("AsAh")]] }).promise, /au moins deux joueurs/);
});
