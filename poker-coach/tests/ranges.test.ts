/**
 * Tests des classes de mains et des ranges — propriétaire : agent B.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCards, cardToString } from "../src/core/cards";
import {
  ALL_CLASSES,
  HAND_RANKING,
  TOTAL_COMBOS,
  chartHands,
  classCombos,
  comboCount,
  gridLabel,
  gridPosition,
  handClass,
  isHandClass,
  parseRange,
  rangeCombos,
  rangePercent,
  rangeToString,
  topRange,
} from "../src/core/ranges";

/** Liste triée des classes d'une range (pour comparer facilement). */
function keys(range: Map<string, number>): string[] {
  return [...range.keys()].sort();
}

function sorted(list: string[]): string[] {
  return [...list].sort();
}

/* ------------------------------------------------------------------ */
/* Fonctions CONTRAT                                                   */
/* ------------------------------------------------------------------ */

test("grille : 169 classes uniques, coins et diagonale", () => {
  assert.equal(ALL_CLASSES.length, 169);
  assert.equal(new Set(ALL_CLASSES).size, 169);
  assert.equal(gridLabel(0, 0), "AA");
  assert.equal(gridLabel(0, 1), "AKs");
  assert.equal(gridLabel(1, 0), "AKo");
  assert.equal(gridLabel(12, 12), "22");
  assert.deepEqual(gridPosition("AKs"), { row: 0, col: 1 });
  assert.deepEqual(gridPosition("32o"), { row: 12, col: 11 });
  assert.throws(() => gridPosition("KAs"), /inconnue/);
});

test("handClass : paire, assortie, dépareillée (ordre des cartes indifférent)", () => {
  assert.equal(handClass(parseCards("As Kd")), "AKo");
  assert.equal(handClass(parseCards("Kd As")), "AKo");
  assert.equal(handClass(parseCards("7h 7c")), "77");
  assert.equal(handClass(parseCards("5s 6s")), "65s");
  assert.equal(handClass(parseCards("Th 2h")), "T2s");
});

/* ------------------------------------------------------------------ */
/* Combinaisons                                                        */
/* ------------------------------------------------------------------ */

test("comboCount : 6 pour une paire, 4 assortie, 12 dépareillée", () => {
  assert.equal(comboCount("AA"), 6);
  assert.equal(comboCount("22"), 6);
  assert.equal(comboCount("AKs"), 4);
  assert.equal(comboCount("72o"), 12);
  assert.throws(() => comboCount("AKx"), /inconnue/);
  assert.throws(() => comboCount("KAs"), /inconnue/);
});

test("les 169 classes font 1326 combinaisons, toutes différentes", () => {
  let total = 0;
  const seen = new Set<string>();
  for (const label of ALL_CLASSES) {
    const combos = classCombos(label);
    assert.equal(combos.length, comboCount(label), label);
    total += combos.length;
    for (const combo of combos) {
      assert.notEqual(combo[0], combo[1]);
      assert.equal(handClass(combo), label, `${cardToString(combo[0])}${cardToString(combo[1])}`);
      const key = [combo[0], combo[1]].sort((a, b) => a - b).join("-");
      assert.ok(!seen.has(key), `combinaison en double : ${key}`);
      seen.add(key);
    }
  }
  assert.equal(total, 1326);
  assert.equal(TOTAL_COMBOS, 1326);
  assert.equal(seen.size, 1326);
});

test("classCombos retire les cartes mortes", () => {
  assert.equal(classCombos("AA", parseCards("As")).length, 3);
  assert.equal(classCombos("AA", parseCards("As Ah")).length, 1);
  assert.equal(classCombos("AKs", parseCards("As")).length, 3);
  assert.equal(classCombos("AKo", parseCards("As")).length, 9);
  assert.equal(classCombos("AKo", parseCards("As Kh")).length, 7);
  assert.equal(classCombos("QQ", parseCards("As Kh")).length, 6);
});

/* ------------------------------------------------------------------ */
/* parseRange                                                          */
/* ------------------------------------------------------------------ */

test("parseRange : mains simples (paire, assortie, dépareillée, les deux)", () => {
  assert.deepEqual(keys(parseRange("AA")), ["AA"]);
  assert.deepEqual(keys(parseRange("AKs")), ["AKs"]);
  assert.deepEqual(keys(parseRange("KQo")), ["KQo"]);
  assert.deepEqual(keys(parseRange("AK")), ["AKo", "AKs"]);
  assert.equal(parseRange("AKs").get("AKs"), 1);
});

test("parseRange : minuscules, ordre inversé et « 10 » acceptés", () => {
  assert.deepEqual(keys(parseRange("aks")), ["AKs"]);
  assert.deepEqual(keys(parseRange("KAs")), ["AKs"]);
  assert.deepEqual(keys(parseRange("A10s")), ["ATs"]);
  assert.deepEqual(keys(parseRange("1010")), ["TT"]);
});

test("parseRange : « + » pour les paires et les mains non appariées", () => {
  assert.deepEqual(keys(parseRange("QQ+")), sorted(["QQ", "KK", "AA"]));
  assert.equal(parseRange("22+").size, 13);
  assert.deepEqual(keys(parseRange("AA+")), ["AA"]);
  assert.deepEqual(keys(parseRange("ATs+")), sorted(["ATs", "AJs", "AQs", "AKs"]));
  assert.deepEqual(keys(parseRange("K9o+")), sorted(["K9o", "KTo", "KJo", "KQo"]));
  assert.deepEqual(keys(parseRange("A2s+")), sorted(["A2s", "A3s", "A4s", "A5s", "A6s", "A7s", "A8s", "A9s", "ATs", "AJs", "AQs", "AKs"]));
  assert.deepEqual(keys(parseRange("KQs+")), ["KQs"]);
  assert.deepEqual(keys(parseRange("QT+")), sorted(["QTs", "QJs", "QTo", "QJo"]));
});

test("parseRange : tirets (paires, même carte haute, connecteurs)", () => {
  assert.deepEqual(keys(parseRange("22-55")), sorted(["22", "33", "44", "55"]));
  assert.deepEqual(keys(parseRange("55-22")), sorted(["22", "33", "44", "55"]));
  assert.deepEqual(keys(parseRange("A5s-A2s")), sorted(["A5s", "A4s", "A3s", "A2s"]));
  assert.deepEqual(keys(parseRange("A2s-A5s")), sorted(["A5s", "A4s", "A3s", "A2s"]));
  assert.deepEqual(keys(parseRange("KJo-K9o")), sorted(["KJo", "KTo", "K9o"]));
  assert.deepEqual(keys(parseRange("T9s-54s")), sorted(["T9s", "98s", "87s", "76s", "65s", "54s"]));
  assert.deepEqual(keys(parseRange("A5s - A2s")), sorted(["A5s", "A4s", "A3s", "A2s"]));
});

test("parseRange : poids (fréquence)", () => {
  assert.equal(parseRange("76s:0.5").get("76s"), 0.5);
  assert.equal(parseRange("76s: 0.25").get("76s"), 0.25);
  assert.equal(parseRange("76s:50%").get("76s"), 0.5);
  assert.equal(parseRange("76s:0,5").get("76s"), 0.5);
  const r = parseRange("QQ+:0.5, AKs");
  assert.equal(r.get("QQ"), 0.5);
  assert.equal(r.get("AA"), 0.5);
  assert.equal(r.get("AKs"), 1);
  assert.equal(parseRange("AA:0").size, 0);
});

test("parseRange : séparateurs (virgules, espaces, points-virgules) et texte vide", () => {
  const a = parseRange("QQ+, AKs, A5s-A2s, KQo, 76s:0.5, 22-55");
  const b = parseRange("QQ+ AKs  A5s-A2s;KQo,76s:0.5\n22-55");
  assert.deepEqual([...a].sort(), [...b].sort());
  assert.equal(a.size, 3 + 1 + 4 + 1 + 1 + 4);
  assert.equal(parseRange("").size, 0);
  assert.equal(parseRange("  , ").size, 0);
});

test("parseRange : la dernière écriture d'une main gagne", () => {
  const r = parseRange("22+, KK:0.5");
  assert.equal(r.get("KK"), 0.5);
  assert.equal(r.get("AA"), 1);
});

test("parseRange : erreurs claires en français", () => {
  const invalid = ["AKx", "A", "AKss", "77s", "XX", "AKs-K9s", "22-AKs", "A5s-A2o", "76s:2", "76s:-1", "76s:abc", "AA:0.5:1", "22-33-44", "A1s"];
  for (const text of invalid) {
    assert.throws(() => parseRange(text), /Range invalide/, text);
  }
  assert.throws(() => parseRange("77s"), /paire/);
  assert.throws(() => parseRange("76s:2"), /entre 0 et 1/);
});

/* ------------------------------------------------------------------ */
/* rangeToString                                                       */
/* ------------------------------------------------------------------ */

test("rangeToString : notation compacte", () => {
  assert.equal(rangeToString(parseRange("AA, KK, QQ")), "QQ+");
  assert.equal(rangeToString(parseRange("99, 88, 77, 66")), "99-66");
  assert.equal(rangeToString(parseRange("AKs, AQs, AJs, ATs")), "ATs+");
  assert.equal(rangeToString(parseRange("A5s, A4s, A3s, A2s")), "A5s-A2s");
  assert.equal(rangeToString(parseRange("AKs")), "AKs");
  assert.equal(rangeToString(parseRange("AA")), "AA");
  assert.equal(rangeToString(parseRange("22+")), "22+");
  assert.equal(rangeToString(parseRange("76s:0.5")), "76s:0.5");
  assert.equal(
    rangeToString(parseRange("KQo, 22-55, 76s:0.5, A5s-A2s, AKs, QQ+")),
    "QQ+, 55-22, AKs, A5s-A2s, KQo, 76s:0.5",
  );
  assert.equal(rangeToString(new Map()), "");
});

test("rangeToString puis parseRange redonne la même range (aller-retour)", () => {
  const texts = [
    "QQ+, AKs, A5s-A2s, KQo, 76s:0.5, 22-55",
    "22+, A2s+, K9s+, QTs+, JTs, T9s, 98s, ATo+, KQo",
    "TT+:0.25, 88, 66-44:0.75, AQs+, A9s-A7s, KJo, K9o-K7o, 54s:0.5, 32o",
    "T9s-54s, AK, QJ:0.3",
  ];
  for (const text of texts) {
    const range = parseRange(text);
    const back = parseRange(rangeToString(range));
    assert.deepEqual([...back].sort(), [...range].sort(), text);
  }
  // Range complète et ranges du classement.
  const all = new Map(ALL_CLASSES.map((c) => [c, 1] as [string, number]));
  assert.deepEqual([...parseRange(rangeToString(all))].sort(), [...all].sort());
  for (const f of [0.05, 0.15, 0.3, 0.5, 0.8]) {
    const top = topRange(f);
    assert.deepEqual([...parseRange(rangeToString(top))].sort(), [...top].sort(), `top ${f}`);
  }
});

/* ------------------------------------------------------------------ */
/* rangeCombos, rangePercent                                           */
/* ------------------------------------------------------------------ */

test("rangeCombos et rangePercent", () => {
  assert.equal(rangeCombos(parseRange("AA, AKs, AKo")).length, 6 + 4 + 12);
  assert.equal(rangeCombos(["AA", "AA", "KK"]).length, 12);
  assert.equal(rangeCombos(parseRange("AA, AKs"), parseCards("As")).length, 3 + 3);
  assert.equal(rangeCombos(parseRange("AA:0.5")).length, 6);
  assert.equal(rangeCombos(ALL_CLASSES).length, 1326);

  assert.equal(rangePercent(ALL_CLASSES), 1);
  assert.equal(rangePercent([]), 0);
  assert.ok(Math.abs(rangePercent(parseRange("AA")) - 6 / 1326) < 1e-12);
  assert.ok(Math.abs(rangePercent(parseRange("AA:0.5, AKo")) - 15 / 1326) < 1e-12);
  assert.ok(Math.abs(rangePercent(["AA", "KK"]) - 12 / 1326) < 1e-12);
});

/* ------------------------------------------------------------------ */
/* HAND_RANKING, topRange                                              */
/* ------------------------------------------------------------------ */

test("HAND_RANKING contient les 169 classes une seule fois", () => {
  assert.equal(HAND_RANKING.length, 169);
  assert.equal(new Set(HAND_RANKING).size, 169);
  for (const label of HAND_RANKING) assert.ok(isHandClass(label), label);
});

test("HAND_RANKING : ordre cohérent avec l'équité contre une main au hasard", () => {
  const rank = (label: string): number => HAND_RANKING.indexOf(label);
  assert.deepEqual(HAND_RANKING.slice(0, 5), ["AA", "KK", "QQ", "JJ", "TT"]);
  assert.equal(HAND_RANKING[168], "32o");
  // Une main assortie vaut plus que la même dépareillée.
  for (const label of ALL_CLASSES) {
    if (label.endsWith("s")) assert.ok(rank(label) < rank(label.slice(0, 2) + "o"), label);
  }
  // Une paire plus haute vaut plus.
  const pairs = HAND_RANKING.filter((c) => c.length === 2);
  assert.deepEqual(pairs, ["AA", "KK", "QQ", "JJ", "TT", "99", "88", "77", "66", "55", "44", "33", "22"]);
  // Avec la même carte haute, un meilleur kicker vaut plus.
  assert.ok(rank("AKo") < rank("AQo") && rank("AQo") < rank("AJo"));
  assert.ok(rank("KQs") < rank("KJs") && rank("KJs") < rank("KTs"));
});

test("topRange : la fraction demandée, à une classe près", () => {
  const top10 = topRange(0.1);
  assert.ok(Math.abs(rangePercent(top10) - 0.1) < 0.006, `topRange(0.1) = ${rangePercent(top10)}`);
  assert.ok(top10.has("AA") && top10.has("AKo") && !top10.has("72o"));
  for (const f of [0.02, 0.05, 0.2, 0.33, 0.5, 0.75]) {
    assert.ok(Math.abs(rangePercent(topRange(f)) - f) < 0.006, `topRange(${f})`);
  }
  assert.equal(topRange(0).size, 0);
  assert.equal(topRange(1).size, 169);
  assert.equal(topRange(2).size, 169);
  // Les ranges sont emboîtées : plus large = contient la plus serrée.
  const small = topRange(0.15);
  const big = topRange(0.3);
  for (const label of small.keys()) assert.ok(big.has(label), label);
});

/* ------------------------------------------------------------------ */
/* chartHands                                                          */
/* ------------------------------------------------------------------ */

test("chartHands : une action pleine → clé, mélange → fréquences", () => {
  const hands = chartHands({ raise: "QQ+, AKs, 76s:0.5", call: "JJ, 76s:0.25, AQs:0.5" });
  assert.equal(hands["AA"], "raise");
  assert.equal(hands["AKs"], "raise");
  assert.equal(hands["JJ"], "call");
  assert.deepEqual(hands["76s"], { raise: 0.5, call: 0.25 });
  assert.deepEqual(hands["AQs"], { call: 0.5 });
  assert.equal(hands["72o"], undefined);
  assert.equal(Object.keys(hands).length, 3 + 1 + 1 + 1 + 1);
});

test("chartHands : erreur si une main dépasse 100 %", () => {
  assert.throws(() => chartHands({ raise: "22+", call: "AA" }), /AA/);
  assert.throws(() => chartHands({ raise: "AKs:0.6", call: "AKs:0.6" }), /dépasse 100 %/);
  assert.doesNotThrow(() => chartHands({ raise: "AKs:0.5", call: "AKs:0.5" }));
});
