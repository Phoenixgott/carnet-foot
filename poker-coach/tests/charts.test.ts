/**
 * Contrôle des tableaux préflop (src/data/charts.ts) — propriétaire : agent B.
 * Chaque test rassemble toutes les erreurs avant d'échouer, pour tout voir d'un coup.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { type ChartCell, type Position, type PreflopChart, POSITIONS_6MAX, POSITIONS_9MAX } from "../src/core/types";
import { ALL_CLASSES, comboCount, isHandClass } from "../src/core/ranges";
import { CHART_GROUPS, PREFLOP_CHARTS } from "../src/data/charts";

const ALL_POSITIONS = new Set<string>(POSITIONS_9MAX);

/** Case → fréquences par action ({} si la main est passée). */
function freqs(cell: ChartCell | undefined): Record<string, number> {
  if (cell === undefined) return {};
  return typeof cell === "string" ? { [cell]: 1 } : cell;
}

/** Fréquence totale à laquelle la main est jouée (toutes actions confondues). */
function playedFreq(chart: PreflopChart, label: string): number {
  return Object.values(freqs(chart.hands[label])).reduce((a, b) => a + b, 0);
}

/** Part des 1326 combinaisons jouées par le tableau. */
function playedPercent(chart: PreflopChart): number {
  let total = 0;
  for (const label of ALL_CLASSES) total += comboCount(label) * playedFreq(chart, label);
  return total / 1326;
}

function failIfAny(errors: string[]): void {
  assert.deepEqual(errors, [], `\n${errors.join("\n")}`);
}

function inGroup(group: string): PreflopChart[] {
  return PREFLOP_CHARTS.filter((c) => c.group === group);
}

/** Les tableaux d'ouverture d'un groupe, dans l'ordre de parole. */
function openingsInOrder(group: string, order: readonly Position[]): PreflopChart[] {
  return inGroup(group).sort((a, b) => order.indexOf(a.hero) - order.indexOf(b.hero));
}

test("ids uniques et stables (minuscules, chiffres, tirets)", () => {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const chart of PREFLOP_CHARTS) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(chart.id)) errors.push(`id mal formé : ${chart.id}`);
    if (seen.has(chart.id)) errors.push(`id en double : ${chart.id}`);
    seen.add(chart.id);
  }
  failIfAny(errors);
  assert.ok(PREFLOP_CHARTS.length >= 25);
});

test("toutes les clés de mains sont des classes valides", () => {
  const errors: string[] = [];
  for (const chart of PREFLOP_CHARTS) {
    for (const label of Object.keys(chart.hands)) {
      if (!isHandClass(label)) errors.push(`${chart.id} : main inconnue « ${label} »`);
    }
  }
  failIfAny(errors);
});

test("actions : légende sans doublon, toute action utilisée est dans la légende, et inversement", () => {
  const errors: string[] = [];
  for (const chart of PREFLOP_CHARTS) {
    const legend = chart.actions.map((a) => a.key);
    if (new Set(legend).size !== legend.length) errors.push(`${chart.id} : action en double dans la légende`);
    if (legend.includes("fold")) errors.push(`${chart.id} : « fold » ne doit pas être dans la légende (main absente = passer)`);
    const used = new Set<string>();
    for (const [label, cell] of Object.entries(chart.hands)) {
      for (const key of Object.keys(freqs(cell))) {
        used.add(key);
        if (!legend.includes(key)) errors.push(`${chart.id} : ${label} utilise « ${key} », absente de la légende`);
      }
    }
    for (const key of legend) if (!used.has(key)) errors.push(`${chart.id} : action « ${key} » jamais utilisée`);
    for (const action of chart.actions) {
      if (!action.label.trim()) errors.push(`${chart.id} : action « ${action.key} » sans libellé`);
      if (!/^#[0-9a-f]{6}$/i.test(action.color)) errors.push(`${chart.id} : couleur invalide ${action.color}`);
    }
  }
  failIfAny(errors);
});

test("fréquences entre 0 et 1, somme <= 1 par main", () => {
  const errors: string[] = [];
  for (const chart of PREFLOP_CHARTS) {
    for (const [label, cell] of Object.entries(chart.hands)) {
      const f = freqs(cell);
      let total = 0;
      for (const [key, w] of Object.entries(f)) {
        if (typeof w !== "number" || !(w > 0) || w > 1) errors.push(`${chart.id} : ${label} ${key} = ${w}`);
        total += w;
      }
      if (total > 1 + 1e-9) errors.push(`${chart.id} : ${label} totalise ${total}`);
    }
  }
  failIfAny(errors);
});

test("couleurs cohérentes : une même action a la même couleur partout", () => {
  const errors: string[] = [];
  const colorOf = new Map<string, string>();
  for (const chart of PREFLOP_CHARTS) {
    for (const action of chart.actions) {
      const known = colorOf.get(action.key);
      if (known && known !== action.color) errors.push(`${chart.id} : « ${action.key} » en ${action.color} au lieu de ${known}`);
      colorOf.set(action.key, action.color);
    }
  }
  failIfAny(errors);
  // Relancer et 3-bet en rouge, suivre en vert.
  assert.equal(colorOf.get("raise"), colorOf.get("3bet"));
  assert.notEqual(colorOf.get("raise"), colorOf.get("call"));
  assert.notEqual(colorOf.get("4bet"), colorOf.get("raise"));
});

test("AA est toujours joué (à 100 %)", () => {
  const errors: string[] = [];
  for (const chart of PREFLOP_CHARTS) {
    if (Math.abs(playedFreq(chart, "AA") - 1) > 1e-9) errors.push(`${chart.id} : AA joué à ${playedFreq(chart, "AA")}`);
  }
  failIfAny(errors);
});

test("textes : titre, conseils (1 à 3 phrases), taille de relance, positions valides", () => {
  const errors: string[] = [];
  for (const chart of PREFLOP_CHARTS) {
    if (!chart.title.trim()) errors.push(`${chart.id} : titre vide`);
    if (!chart.group.trim()) errors.push(`${chart.id} : groupe vide`);
    if (!chart.sizing?.trim()) errors.push(`${chart.id} : taille de relance manquante`);
    const sentences = chart.description.split(/[.!?](?:\s|$)/).filter((s) => s.trim().length > 0);
    if (sentences.length < 1 || sentences.length > 3) errors.push(`${chart.id} : ${sentences.length} phrases`);
    if (!ALL_POSITIONS.has(chart.hero)) errors.push(`${chart.id} : position inconnue ${chart.hero}`);
    if (chart.villain !== undefined && !ALL_POSITIONS.has(chart.villain)) errors.push(`${chart.id} : adversaire inconnu ${chart.villain}`);
    if (Object.keys(chart.hands).length === 0) errors.push(`${chart.id} : aucune main`);
  }
  failIfAny(errors);
});

test("groupes attendus et positions couvertes", () => {
  const heroes = (group: string): string[] => inGroup(group).map((c) => c.hero);
  assert.equal(inGroup(CHART_GROUPS.beginner).length, 3);
  assert.deepEqual(heroes(CHART_GROUPS.cashOpen).sort(), ["BTN", "CO", "HJ", "SB", "UTG"]);
  assert.deepEqual(heroes(CHART_GROUPS.mttOpen).sort(), ["BTN", "CO", "HJ", "LJ", "SB", "UTG", "UTG1", "UTG2"]);
  const bb = inGroup(CHART_GROUPS.cashBB);
  assert.ok(bb.every((c) => c.hero === "BB"));
  assert.deepEqual(bb.map((c) => c.villain).sort(), ["BTN", "CO", "HJ", "SB", "UTG"]);
  assert.ok(inGroup(CHART_GROUPS.cashVsRaise).length >= 4);
  assert.deepEqual(heroes(CHART_GROUPS.cashVs3bet).sort(), ["BTN", "CO", "UTG"]);
  // Aucun tableau hors des groupes connus.
  const known = new Set<string>(Object.values(CHART_GROUPS));
  failIfAny(PREFLOP_CHARTS.filter((c) => !known.has(c.group)).map((c) => `${c.id} : groupe inconnu « ${c.group} »`));
});

test("cohérence : chaque range d'ouverture est plus large que celle de la position précédente", () => {
  const errors: string[] = [];
  const sequences: PreflopChart[][] = [
    openingsInOrder(CHART_GROUPS.cashOpen, POSITIONS_6MAX),
    openingsInOrder(CHART_GROUPS.mttOpen, POSITIONS_9MAX),
    // Plan simple : début, milieu, fin de parole.
    ["debut-tot", "debut-milieu", "debut-tard"].map((id) => PREFLOP_CHARTS.find((c) => c.id === id)!),
  ];
  for (const seq of sequences) {
    for (let i = 1; i < seq.length; i++) {
      const before = seq[i - 1]!;
      const after = seq[i]!;
      if (!(playedPercent(after) > playedPercent(before))) {
        errors.push(`${after.id} (${(playedPercent(after) * 100).toFixed(1)} %) pas plus large que ${before.id} (${(playedPercent(before) * 100).toFixed(1)} %)`);
      }
      // Toute main ouverte avant doit aussi être ouverte plus tard (au moins aussi souvent).
      for (const label of ALL_CLASSES) {
        if (playedFreq(after, label) + 1e-9 < playedFreq(before, label)) {
          errors.push(`${label} ouvert en ${before.hero} mais moins souvent en ${after.hero} (${after.id})`);
        }
      }
    }
  }
  failIfAny(errors);
});

test("défense de la grosse blinde : plus large face aux positions tardives", () => {
  const bb = openingsInOrder(CHART_GROUPS.cashBB, POSITIONS_6MAX).sort(
    (a, b) => POSITIONS_6MAX.indexOf(a.villain!) - POSITIONS_6MAX.indexOf(b.villain!),
  );
  for (let i = 1; i < bb.length; i++) {
    assert.ok(playedPercent(bb[i]!) > playedPercent(bb[i - 1]!), `${bb[i]!.id} plus large que ${bb[i - 1]!.id}`);
  }
});

test("ordres de grandeur réalistes (% de mains jouées)", () => {
  const expected: Record<string, [number, number]> = {
    "cash6-rfi-utg": [0.14, 0.2],
    "cash6-rfi-hj": [0.17, 0.24],
    "cash6-rfi-co": [0.24, 0.32],
    "cash6-rfi-btn": [0.38, 0.5],
    "mtt9-rfi-utg": [0.1, 0.16],
    "mtt9-rfi-btn": [0.4, 0.55],
    "debut-tot": [0.05, 0.1],
  };
  const errors: string[] = [];
  for (const [id, [min, max]] of Object.entries(expected)) {
    const chart = PREFLOP_CHARTS.find((c) => c.id === id);
    if (!chart) {
      errors.push(`${id} introuvable`);
      continue;
    }
    const p = playedPercent(chart);
    if (p < min || p > max) errors.push(`${id} : ${(p * 100).toFixed(1)} % hors de [${min * 100} ; ${max * 100}]`);
  }
  failIfAny(errors);
});
