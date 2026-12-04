/**
 * Tapis ou passe — propriétaire : agent I.
 * Matrice d'équité (src/data/pushfold-data.ts), solveur (src/core/pushfold-nash.ts) et tableaux (src/data/pushfold.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_CLASSES, comboCount } from "../src/core/ranges";
import {
  NUM_CLASSES,
  comboPairCounts,
  decodeEquity,
  encodeEquity,
  solveHeadsUp,
  strategyPercent,
} from "../src/core/pushfold-nash";
import { PF_EQUITY } from "../src/data/pushfold-data";
import {
  PUSHFOLD_CHARTS,
  PUSHFOLD_POSITIONS,
  type PushFoldPos,
  findPushFoldChart,
  isPlayedAt,
  playedShare,
} from "../src/data/pushfold";

const N = NUM_CLASSES;
const idx = (label: string): number => {
  const i = ALL_CLASSES.indexOf(label);
  assert.ok(i >= 0, `classe inconnue ${label}`);
  return i;
};
const eq = decodeEquity(PF_EQUITY);
const E = (a: string, b: string): number => eq[idx(a) * N + idx(b)]!;
const STACKS = Array.from({ length: 39 }, (_, i) => 1 + i * 0.5); // 1 à 20 BB par pas de 0,5
const POS_ORDER: PushFoldPos[] = ["utg", "mp", "co", "btn", "sb"];

function chart(role: "push" | "call", pos: PushFoldPos, ante: boolean) {
  const c = findPushFoldChart(role, pos, ante);
  assert.ok(c, `tableau manquant : ${role} ${pos} ${ante ? "ante" : "sans ante"}`);
  return c;
}

/* ------------------------------------------------------------------ */
/* Matrice d'équité                                                    */
/* ------------------------------------------------------------------ */

test("équité : symétrie e[a][b] + e[b][a] = 1, diagonale à 50 %", () => {
  let worst = 0;
  for (let a = 0; a < N; a++) {
    for (let b = 0; b < N; b++) worst = Math.max(worst, Math.abs(eq[a * N + b]! + eq[b * N + a]! - 1));
    assert.equal(eq[a * N + a], 0.5, `${ALL_CLASSES[a]} contre elle-même`);
  }
  assert.ok(worst < 1e-9, `écart de symétrie ${worst}`);
});

test("équité : valeurs de référence connues (± 1,2 point)", () => {
  const refs: [string, string, number][] = [
    ["AA", "KK", 0.8195],
    ["AA", "72o", 0.8825],
    ["KK", "AKs", 0.6597],
    ["QQ", "AKo", 0.5696],
    ["AKs", "QQ", 0.4613],
    ["22", "AKo", 0.5265],
    ["AKo", "KQo", 0.748],
    ["JTs", "22", 0.538],
    ["AA", "AKo", 0.932],
  ];
  for (const [a, b, v] of refs) {
    const got = E(a, b);
    assert.ok(Math.abs(got - v) < 0.012, `${a} contre ${b} : attendu ≈ ${v}, obtenu ${got.toFixed(4)}`);
  }
});

test("équité : encodage compact réversible", () => {
  const again = decodeEquity(encodeEquity(eq));
  for (let i = 0; i < N * N; i++) assert.ok(Math.abs(again[i]! - eq[i]!) < 1e-9);
  assert.ok(PF_EQUITY.length < 60_000);
});

test("paires de combos compatibles (blocage des cartes)", () => {
  const counts = comboPairCounts();
  assert.equal(counts[idx("AA") * N + idx("AA")], 6); // les deux as restants : 1 combo par combo d'AA
  assert.equal(counts[idx("AA") * N + idx("KK")], 36);
  assert.equal(counts[idx("AA") * N + idx("AKs")], 12); // 6 combos × 2 couleurs d'as restantes
  for (let a = 0; a < N; a++) {
    let row = 0;
    for (let b = 0; b < N; b++) row += counts[a * N + b]!;
    assert.equal(row, comboCount(ALL_CLASSES[a]!) * 1225, ALL_CLASSES[a]);
  }
});

/* ------------------------------------------------------------------ */
/* Tableaux                                                            */
/* ------------------------------------------------------------------ */

test("tableaux : 20 tableaux complets, ids uniques, seuils entre 0 et 20", () => {
  assert.equal(PUSHFOLD_CHARTS.length, 20);
  assert.equal(new Set(PUSHFOLD_CHARTS.map((c) => c.id)).size, 20);
  for (const c of PUSHFOLD_CHARTS) {
    assert.equal(c.maxStack, 20);
    assert.ok(c.title.length > 5 && c.description.length > 40, c.id);
    for (const label of ALL_CLASSES) {
      const t = c.threshold[label];
      assert.ok(typeof t === "number" && t >= 0 && t <= 20, `${c.id} ${label} = ${t}`);
    }
    const sb = c.id.includes("-sb");
    assert.equal(c.approximate, !sb, `${c.id} : seul le tête-à-tête est exact`);
    if (c.approximate) assert.match(c.description, /approch/i);
  }
});

test("AA toujours joué jusqu'à 20 BB ; 72o jamais payé à 20 BB", () => {
  for (const c of PUSHFOLD_CHARTS) {
    assert.ok(isPlayedAt(c, "AA", 20), `${c.id} : AA`);
    assert.ok(isPlayedAt(c, "KK", 20), `${c.id} : KK`);
    if (c.role === "call") assert.ok(!isPlayedAt(c, "72o", 20), `${c.id} : 72o payé à 20 BB`);
  }
});

test("les ranges se resserrent quand le tapis grandit", () => {
  for (const c of PUSHFOLD_CHARTS) {
    let prev = 2;
    for (const s of STACKS) {
      const v = playedShare(c, s);
      assert.ok(v <= prev + 1e-12, `${c.id} : ${s} BB`);
      prev = v;
    }
    assert.ok(playedShare(c, 1) > playedShare(c, 20), c.id);
  }
});

test("payer demande une main plus forte que faire tapis (tête-à-tête dès 5-6 BB, ailleurs dès 10 BB)", () => {
  // À tout petit tapis, la grosse blinde a une telle cote qu'elle paie presque tout : c'est normal.
  for (const ante of [false, true]) {
    for (const pos of POS_ORDER) {
      const from = pos === "sb" ? (ante ? 6 : 5) : 10;
      for (const s of STACKS.filter((x) => x >= from)) {
        const p = playedShare(chart("push", pos, ante), s);
        const c = playedShare(chart("call", pos, ante), s);
        assert.ok(c < p, `${pos} ${ante ? "ante" : ""} ${s} BB : appel ${c.toFixed(3)} ≥ tapis ${p.toFixed(3)}`);
      }
    }
  }
});

test("plus tu es proche du bouton, plus tu fais tapis large ; l'ante élargit les ranges", () => {
  for (const s of STACKS.filter((x) => x >= 5)) {
    for (const ante of [false, true]) {
      for (let i = 1; i < POS_ORDER.length; i++) {
        const before = playedShare(chart("push", POS_ORDER[i - 1]!, ante), s);
        const after = playedShare(chart("push", POS_ORDER[i]!, ante), s);
        assert.ok(after > before, `${s} BB : ${POS_ORDER[i]} (${after.toFixed(3)}) devrait être plus large que ${POS_ORDER[i - 1]} (${before.toFixed(3)})`);
      }
    }
    for (const pos of POS_ORDER) {
      for (const role of ["push", "call"] as const) {
        const no = playedShare(chart(role, pos, false), s);
        const yes = playedShare(chart(role, pos, true), s);
        assert.ok(yes >= no, `${role} ${pos} ${s} BB : avec ante ${yes.toFixed(3)} < sans ante ${no.toFixed(3)}`);
      }
    }
  }
});

test("repères publics (tête-à-tête sans ante, Nash en jetons)", () => {
  const push = chart("push", "sb", false);
  const call = chart("call", "sb", false);
  // À 10 BB : la SB pousse ≈ 55-60 % des mains, la BB paie ≈ 35-40 %.
  const p10 = playedShare(push, 10);
  const c10 = playedShare(call, 10);
  assert.ok(p10 > 0.52 && p10 < 0.62, `SB 10 BB : ${p10}`);
  assert.ok(c10 > 0.33 && c10 < 0.42, `BB 10 BB : ${c10}`);
  // Mains connues du tableau de Nash tête-à-tête.
  for (const h of ["A2o", "K2s", "Q9o", "J7s", "T8o"]) assert.ok(isPlayedAt(push, h, 10), `SB 10 BB : ${h} est un tapis`);
  for (const h of ["72o", "82o", "32o"]) assert.ok(!isPlayedAt(push, h, 10), `SB 10 BB : ${h} est un passe`);
  assert.ok(isPlayedAt(call, "A2o", 10) && isPlayedAt(call, "K9o", 10) && !isPlayedAt(call, "T6o", 10));
  // 72o : seulement à très petit tapis.
  assert.ok(push.threshold["72o"]! < 3);
});

test("exemples de la leçon « Jouer à petit tapis »", () => {
  assert.ok(isPlayedAt(chart("push", "btn", false), "A7o", 10), "BTN 10 BB A7o : tapis");
  assert.ok(isPlayedAt(chart("push", "btn", true), "A4o", 9), "BTN 9 BB A4o : tapis");
  assert.ok(!isPlayedAt(chart("push", "utg", false), "J8o", 10), "UTG 10 BB J8o : passe");
  assert.ok(isPlayedAt(chart("push", "sb", false), "K5o", 8), "SB 8 BB K5o : tapis");
});

test("le solveur retrouve le tableau tête-à-tête à 10 BB", () => {
  const sol = solveHeadsUp(eq, 10, 0, { maxIterations: 3000, tolerance: 2e-5 });
  assert.ok(sol.exploitability < 1e-3, `exploitabilité ${sol.exploitability}`);
  const push = chart("push", "sb", false);
  const call = chart("call", "sb", false);
  let diff = 0;
  for (let h = 0; h < N; h++) {
    const label = ALL_CLASSES[h]!;
    if ((sol.push[h]! >= 0.5) !== isPlayedAt(push, label, 10)) diff++;
    if ((sol.call[h]! >= 0.5) !== isPlayedAt(call, label, 10)) diff++;
  }
  assert.ok(diff <= 3, `${diff} mains différentes`);
  assert.ok(Math.abs(strategyPercent(sol.push) - playedShare(push, 10)) < 0.02);
  // À l'équilibre, la BB est indifférente avec sa plus mauvaise main payée : EV d'appel ≈ −1 près du seuil.
  assert.ok(sol.callEV[idx("AA")]! > 0 && sol.pushEV[idx("AA")]! > 1);
});

test("positions décrites", () => {
  assert.deepEqual(PUSHFOLD_POSITIONS.map((p) => p.key), POS_ORDER);
});
