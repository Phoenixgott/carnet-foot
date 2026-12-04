import { test } from "node:test";
import assert from "node:assert/strict";
import { type Card, type Combo, areDistinct, makeRng, parseCards } from "../src/core/cards";
import { calcEquity } from "../src/core/equity";
import { compareHands } from "../src/core/evaluator";
import { potOddsEquity } from "../src/core/odds";
import { ALL_CLASSES, handClass } from "../src/core/ranges";
import type { PreflopChart, PushFoldChart } from "../src/core/types";
import { PREFLOP_CHARTS } from "../src/data/charts";
import {
  type BaseQuestion,
  SERIES_LENGTH,
  emptyStats,
  isCorrect,
  recordAnswer,
  recordSeries,
  successRate,
  updateMistakes,
} from "../src/screens/trainer/logic-common";
import { FOLD, MIX_THRESHOLD, cellFreqs, makePreflopQuestion, preflopGroups, preflopQuestionFor } from "../src/screens/trainer/preflop-logic";
import { makeCallQuestion, makeNeedQuestion, makePotOddsQuestion } from "../src/screens/trainer/potodds-logic";
import { countOuts, makeOutsQuestion, outsQuestionFor } from "../src/screens/trainer/outs-logic";
import { EQUITY_BANDS, bandsFor, duelKind, equityQuestionFor, makeEquityQuestion } from "../src/screens/trainer/equity-logic";
import { SPLIT, makeShowdownQuestion, showdownQuestionFor } from "../src/screens/trainer/showdown-logic";
import { makePushFoldQuestion, pushFoldQuestionFor, usablePushFoldCharts } from "../src/screens/trainer/pushfold-logic";

const combo = (s: string): Combo => {
  const c = parseCards(s);
  return [c[0]!, c[1]!];
};

/** Invariants communs à toutes les questions. */
function checkBase(q: BaseQuestion): void {
  assert.ok(q.choices.length >= 2, "au moins deux choix");
  const ids = q.choices.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, "identifiants de choix uniques");
  assert.equal(new Set(q.choices.map((c) => c.label)).size, ids.length, "libellés de choix uniques");
  assert.ok(q.accepted.length >= 1, "au moins une bonne réponse");
  for (const a of q.accepted) assert.ok(ids.includes(a), `réponse acceptée « ${a} » parmi les choix`);
  assert.ok(q.explain.length >= 1 && q.explain.every((l) => l.trim().length > 0), "explication présente");
  assert.ok(isCorrect(q, q.accepted[0]!));
}

/* ------------------------------------------------------------------ */
/* Outils communs                                                      */
/* ------------------------------------------------------------------ */

test("statistiques : réponses, séries, taux de réussite (sans modifier l'entrée)", () => {
  const empty = {};
  let s = recordAnswer(empty, "outs", true, 1);
  s = recordAnswer(s, "outs", false, 0);
  s = recordAnswer(s, "outs", true, 1);
  s = recordSeries(s, "outs", 7);
  s = recordSeries(s, "outs", 5);
  assert.deepEqual(empty, {});
  assert.deepEqual(s.outs, { answered: 3, correct: 2, series: 2, best: 7, bestStreak: 1 });
  assert.equal(successRate(s.outs), 2 / 3);
  assert.equal(successRate(undefined), null);
  assert.equal(successRate(emptyStats()), null);
  assert.equal(SERIES_LENGTH, 10);
});

test("répétition des erreurs : une erreur augmente le poids, les bonnes réponses le font disparaître", () => {
  let m = updateMistakes({}, "a|AKo", false);
  assert.equal(m["a|AKo"], 2);
  m = updateMistakes(m, "a|AKo", false);
  m = updateMistakes(m, "a|AKo", false);
  assert.equal(m["a|AKo"], 4, "plafonné");
  m = updateMistakes(m, "a|AKo", true);
  assert.equal(m["a|AKo"], 3);
  m = updateMistakes(updateMistakes(updateMistakes(m, "a|AKo", true), "a|AKo", true), "a|AKo", true);
  assert.equal("a|AKo" in m, false);
});

/* ------------------------------------------------------------------ */
/* Préflop                                                             */
/* ------------------------------------------------------------------ */

const TEST_CHART: PreflopChart = {
  id: "t",
  group: "Test",
  title: "Test",
  hero: "BTN",
  description: "",
  actions: [
    { key: "raise", label: "Relancer", color: "#f00" },
    { key: "premium", label: "Premium", color: "#90f" },
    { key: "call", label: "Suivre", color: "#0f0" },
  ],
  hands: { AA: "premium", KK: "raise", QQ: { raise: 0.5, call: 0.5 }, JJ: { raise: 0.2 }, TT: { call: 0.8 } },
};

test("préflop : fréquences d'une case, mélange accepté à partir de 25 %", () => {
  assert.deepEqual(cellFreqs(TEST_CHART, "raise"), [["raise", 1]]);
  assert.deepEqual(cellFreqs(TEST_CHART, undefined), [[FOLD, 1]]);
  const jj = preflopQuestionFor(TEST_CHART, "JJ", combo("JsJh"));
  assert.deepEqual(jj.accepted, [FOLD], "raise 20 % < 25 % : seul « passer » est accepté");
  const qq = preflopQuestionFor(TEST_CHART, "QQ", combo("QsQh"));
  assert.deepEqual(qq.accepted.sort(), ["call", "raise"]);
  const tt = preflopQuestionFor(TEST_CHART, "TT", combo("TsTh"));
  assert.deepEqual(tt.accepted, ["call"], "passer 20 % < 25 %");
  const aa = preflopQuestionFor(TEST_CHART, "AA", combo("AsAh"));
  assert.ok(aa.accepted.includes("premium") && aa.accepted.includes("raise"), "premium : relancer accepté aussi");
  const kk = preflopQuestionFor(TEST_CHART, "KK", combo("KsKh"));
  assert.deepEqual(kk.accepted, ["raise"], "une main « raise » n'est pas premium");
  const x = preflopQuestionFor(TEST_CHART, "72o", combo("7s2h"));
  assert.deepEqual(x.accepted, [FOLD]);
  for (const q of [jj, qq, tt, aa, kk, x]) checkBase(q);
  assert.ok(MIX_THRESHOLD === 0.25);
});

test("préflop : questions valides dans tous les groupes de tableaux, reproductibles", () => {
  const groups = preflopGroups(PREFLOP_CHARTS);
  assert.ok(groups.length >= 6, "six groupes de tableaux");
  for (const g of groups) {
    const rng = makeRng(42);
    for (let i = 0; i < 60; i++) {
      const q = makePreflopQuestion(g.charts, rng);
      checkBase(q);
      assert.ok(g.charts.includes(q.chart));
      assert.ok(ALL_CLASSES.includes(q.hand));
      assert.equal(handClass(q.cards), q.hand, "les cartes correspondent à la classe");
      assert.ok(areDistinct(q.cards));
      // La bonne réponse correspond bien au tableau.
      const freqs = cellFreqs(q.chart, q.chart.hands[q.hand]);
      for (const a of q.accepted) {
        const f = freqs.find(([k]) => k === a)?.[1] ?? 0;
        const premium = a === "raise" && (freqs.find(([k]) => k === "premium")?.[1] ?? 0) >= 0.25;
        assert.ok(f >= 0.25 || premium, `${q.chart.id} ${q.hand} : ${a} accepté à tort`);
      }
    }
  }
  const a = makePreflopQuestion(PREFLOP_CHARTS, makeRng(7));
  const b = makePreflopQuestion(PREFLOP_CHARTS, makeRng(7));
  assert.equal(a.chart.id, b.chart.id);
  assert.deepEqual(a.cards, b.cards);
});

test("préflop : les mains ratées reviennent plus souvent", () => {
  const chart = PREFLOP_CHARTS[0]!;
  const rng = makeRng(3);
  let hits = 0;
  for (let i = 0; i < 400; i++) {
    const q = makePreflopQuestion(PREFLOP_CHARTS, rng, { [`${chart.id}|72o`]: 4 });
    if (q.chart.id === chart.id && q.hand === "72o") hits++;
  }
  assert.ok(hits > 30, `main ratée revue ${hits} fois sur 400`);
});

/* ------------------------------------------------------------------ */
/* Cote du pot                                                         */
/* ------------------------------------------------------------------ */

test("cote du pot : « quelle équité faut-il » a la bonne réponse et des choix distincts", () => {
  const rng = makeRng(11);
  for (let i = 0; i < 300; i++) {
    const q = makeNeedQuestion(rng);
    checkBase(q);
    assert.equal(q.choices.length, 4);
    const expected = Math.round((q.bet / (q.pot + 2 * q.bet)) * 100);
    assert.deepEqual(q.accepted, [`p${expected}`]);
    assert.ok(Math.abs(q.need - potOddsEquity(q.pot + q.bet, q.bet)) < 1e-12);
  }
});

test("cote du pot : « suivre ou se coucher » est juste et jamais ambigu", () => {
  const rng = makeRng(12);
  for (let i = 0; i < 300; i++) {
    const q = makeCallQuestion(rng);
    checkBase(q);
    const have = q.info!.type === "equity" ? q.info!.equity : q.info!.have;
    assert.ok(Math.abs(have - q.need) >= 0.03);
    assert.deepEqual(q.accepted, [have >= q.need ? "call" : "fold"]);
  }
  // Exemple : pot 100, mise 50, tirage couleur au turn (9/46 ≈ 19,6 %) < 25 % → se coucher.
  const a = makePotOddsQuestion(makeRng(5));
  const b = makePotOddsQuestion(makeRng(5));
  assert.deepEqual(a, b, "reproductible");
});

/* ------------------------------------------------------------------ */
/* Outs                                                                */
/* ------------------------------------------------------------------ */

test("outs : tirage couleur + quinte = 15 outs, les cartes « paire » ne comptent pas", () => {
  const hole = combo("Jh Th");
  const board = parseCards("9h 8h 2c");
  const c = countOuts(hole, board);
  assert.equal(c.cards.length, 15);
  assert.ok(c.all > 15, "findOuts compte aussi les paires");
  const q = outsQuestionFor(hole, board, makeRng(1));
  checkBase(q);
  assert.deepEqual(q.accepted, ["o15"]);
  assert.ok(q.choices.some((ch) => ch.id === `o${c.all}`), "l'erreur classique fait partie des choix");
  // Paire servie : 2 outs pour le brelan.
  assert.equal(countOuts(combo("7s 7d"), parseCards("Kc 9h 2s")).cards.length, 2);
});

test("outs : questions valides, sans carte en double, reproductibles", () => {
  const rng = makeRng(21);
  for (let i = 0; i < 80; i++) {
    const q = makeOutsQuestion(rng);
    checkBase(q);
    const all: Card[] = [...q.hole, ...q.board];
    assert.ok(areDistinct(all));
    assert.ok(q.board.length === 3 || q.board.length === 4);
    assert.ok(q.answer >= 4);
    assert.equal(q.choices.length, 4);
    for (const c of q.counted.cards) assert.ok(!all.includes(c), "un out n'est pas une carte visible");
    assert.equal(q.counted.cards.length, q.answer);
  }
  const a = makeOutsQuestion(makeRng(9));
  const b = makeOutsQuestion(makeRng(9));
  assert.deepEqual([a.hole, a.board, a.choices], [b.hole, b.board, b.choices]);
});

/* ------------------------------------------------------------------ */
/* Équité                                                              */
/* ------------------------------------------------------------------ */

test("équité : tranches et types de duels", () => {
  assert.deepEqual(bandsFor(0.2), ["b0"]);
  assert.deepEqual(bandsFor(0.56), ["b2"]);
  assert.deepEqual(bandsFor(0.5), ["b1", "b2"], "tout près d'une limite : les deux tranches");
  assert.deepEqual(bandsFor(0.9), ["b3"]);
  assert.equal(EQUITY_BANDS.length, 4);
  assert.deepEqual(duelKind(combo("Qh Qd"), combo("As Ks")), { kind: "pair-vs-overs", favorite: 0 });
  assert.deepEqual(duelKind(combo("As Ks"), combo("Qh Qd")), { kind: "pair-vs-overs", favorite: 1 });
  assert.equal(duelKind(combo("As Kd"), combo("Ac Qs")).kind, "domination");
  assert.equal(duelKind(combo("As Kd"), combo("Ac Qs")).favorite, 0);
  assert.equal(duelKind(combo("9s 9h"), combo("6c 6d")).kind, "pair-vs-pair");
  assert.equal(duelKind(combo("As Kd"), combo("8c 7s")).kind, "overs-vs-unders");
  assert.equal(duelKind(combo("Ad 2c"), combo("Ks Qh")).kind, "interleaved");
  assert.equal(duelKind(combo("8h 8d"), combo("Ac 7s")).kind, "pair-vs-one-over");
});

test("équité : la bonne tranche correspond au calcul exact au flop", () => {
  const q = equityQuestionFor(combo("Ah Kh"), combo("Qs Qd"), parseCards("7h 2h 9c"), makeRng(1));
  checkBase(q);
  assert.ok(q.result.exact);
  const exact = calcEquity({ players: [[combo("Ah Kh")], [combo("Qs Qd")]], board: parseCards("7h 2h 9c") }).equity[0]!;
  assert.ok(Math.abs(q.heroEquity - exact) < 1e-12);
  assert.deepEqual(q.accepted, bandsFor(exact));
});

test("équité : questions valides, sans carte en double, reproductibles", () => {
  const rng = makeRng(31);
  for (let i = 0; i < 20; i++) {
    const q = makeEquityQuestion(rng);
    checkBase(q);
    assert.ok(areDistinct([...q.hero, ...q.villain, ...q.board]));
    assert.ok(q.board.length === 0 || q.board.length === 3);
    const band = EQUITY_BANDS.find((b) => q.heroEquity >= b.min && q.heroEquity <= b.max)!;
    assert.ok(q.accepted.includes(band.id), "la tranche de l'équité calculée est acceptée");
  }
  const a = makeEquityQuestion(makeRng(4), "preflop");
  const b = makeEquityQuestion(makeRng(4), "preflop");
  assert.equal(a.heroEquity, b.heroEquity);
  assert.deepEqual([a.hero, a.villain], [b.hero, b.villain]);
});

/* ------------------------------------------------------------------ */
/* Qui gagne ?                                                         */
/* ------------------------------------------------------------------ */

test("qui gagne : gagnant, kicker et partage", () => {
  const board = parseCards("Ks 9d 5c 3h 2s");
  const q = showdownQuestionFor(board, [combo("Kh Qd"), combo("Kd Jc")]);
  checkBase(q);
  assert.deepEqual(q.accepted, ["p0"], "même paire, meilleur kicker");
  const split = showdownQuestionFor(parseCards("As Ks Qs Js Ts"), [combo("2h 3d"), combo("4c 5c")]);
  assert.deepEqual(split.accepted, [SPLIT], "le tableau joue");
  assert.equal(split.best[0]!.length, 5);
});

test("qui gagne : questions valides, sans carte en double, reproductibles", () => {
  const rng = makeRng(41);
  let splits = 0;
  for (let i = 0; i < 200; i++) {
    const q = makeShowdownQuestion(rng);
    checkBase(q);
    assert.ok(q.hands.length === 2 || q.hands.length === 3);
    assert.equal(q.board.length, 5);
    assert.ok(areDistinct([...q.board, ...q.hands.flat()]));
    if (q.accepted[0] === SPLIT) {
      splits++;
      assert.ok(q.winners.length >= 2);
    } else {
      const w = q.winners[0]!;
      for (let j = 0; j < q.hands.length; j++) {
        if (j !== w) assert.ok(compareHands([...q.hands[w]!, ...q.board], [...q.hands[j]!, ...q.board]) > 0);
      }
    }
  }
  assert.ok(splits > 5, `quelques partages (${splits})`);
  assert.deepEqual(makeShowdownQuestion(makeRng(8)).hands, makeShowdownQuestion(makeRng(8)).hands);
});

/* ------------------------------------------------------------------ */
/* Tapis ou passe                                                      */
/* ------------------------------------------------------------------ */

const PF: PushFoldChart = {
  id: "test-push",
  title: "Test",
  description: "",
  role: "push",
  maxStack: 20,
  approximate: true,
  threshold: Object.fromEntries(ALL_CLASSES.map((l, i) => [l, i % 3 === 0 ? 20 : i % 3 === 1 ? 8.5 : 0])),
};

test("tapis ou passe : tableau provisoire écarté, réponses justes", () => {
  const provisional: PushFoldChart = { ...PF, id: "x", threshold: { AA: 20, KK: 20 } };
  assert.equal(usablePushFoldCharts([provisional]).length, 0);
  assert.throws(() => makePushFoldQuestion([provisional], makeRng(1)));
  assert.equal(usablePushFoldCharts([PF]).length, 1);
  const label = ALL_CLASSES[1]!; // seuil 8,5 BB
  assert.deepEqual(pushFoldQuestionFor(PF, label, combo("Ks Kd"), 8).accepted, ["push"]);
  assert.deepEqual(pushFoldQuestionFor(PF, label, combo("Ks Kd"), 9).accepted, ["fold"]);
  const rng = makeRng(51);
  for (let i = 0; i < 200; i++) {
    const q = makePushFoldQuestion([PF], rng);
    checkBase(q);
    assert.equal(handClass(q.cards), q.hand);
    assert.ok(q.stack >= 1 && q.stack <= PF.maxStack);
    assert.deepEqual(q.accepted, [(PF.threshold[q.hand] ?? 0) >= q.stack ? "push" : "fold"]);
  }
  const call: PushFoldChart = { ...PF, role: "call" };
  assert.deepEqual(pushFoldQuestionFor(call, ALL_CLASSES[0]!, combo("As Ad"), 10).accepted, ["call"]);
});
