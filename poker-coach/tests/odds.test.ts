import { test } from "node:test";
import assert from "node:assert/strict";
import { type Card, type Combo, cardsToString, parseCards } from "../src/core/cards";
import { HAND_CATEGORY } from "../src/core/evaluator";
import {
  bluffBreakEven,
  callEV,
  findOuts,
  hitProbability,
  impliedOddsNeeded,
  mdf,
  outsSummary,
  potOddsEquity,
  potOddsRatio,
  ruleOf2And4,
  type OutsResult,
} from "../src/core/odds";

const combo = (s: string): Combo => {
  const c = parseCards(s);
  return [c[0]!, c[1]!];
};
const cards = (s: string): Card[] => parseCards(s);
const close = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `attendu ${b}, obtenu ${a}`);

/** Nombre d'outs dans un groupe donné (0 si absent). */
const groupSize = (r: OutsResult, category: number) => r.groups.find((g) => g.category === category)?.cards.length ?? 0;
/** Outs qui donnent une quinte ou mieux (les « vrais » tirages). */
const drawOuts = (r: OutsResult) =>
  r.groups.filter((g) => g.category >= HAND_CATEGORY.STRAIGHT).reduce((n, g) => n + g.cards.length, 0);

test("cotes du pot", () => {
  close(potOddsEquity(100, 50), 1 / 3); // 50 / 150
  close(potOddsEquity(150, 50), 0.25);
  assert.equal(potOddsEquity(100, 0), 0);
  assert.equal(potOddsRatio(150, 50), "3 contre 1");
  assert.equal(potOddsRatio(100, 40), "2,5 contre 1");
  assert.equal(potOddsRatio(100, 30), "3,3 contre 1");
  assert.equal(potOddsRatio(100, 0), "rien à payer");
});

test("bluff, MDF", () => {
  close(bluffBreakEven(100, 50), 1 / 3);
  close(bluffBreakEven(100, 100), 0.5);
  close(mdf(100, 50), 2 / 3);
  close(mdf(100, 100), 0.5);
  close(mdf(100, 50) + bluffBreakEven(100, 50), 1);
  assert.equal(mdf(100, 0), 1);
});

test("EV de suivre et cotes implicites", () => {
  close(callEV(100, 50, 0.4), 10); // 0,4 × 150 − 50
  close(callEV(100, 50, 1 / 3), 0); // pile au seuil des cotes du pot
  close(callEV(100, 50, 0.2), -20);
  close(impliedOddsNeeded(100, 50, 0.2), 100); // 50 / 0,2 − 50 − 100
  assert.equal(impliedOddsNeeded(100, 50, 0.5), 0); // déjà rentable
  assert.equal(impliedOddsNeeded(100, 50, 0), Infinity);
  // Avec le montant implicite, l'EV devient nulle.
  const x = impliedOddsNeeded(60, 40, 0.19);
  close(0.19 * (60 + x) - 0.81 * 40, 0);
});

test("règle des 2 et 4", () => {
  close(ruleOf2And4(9, 2), 0.36);
  close(ruleOf2And4(9, 1), 0.18);
  close(ruleOf2And4(8, 2), 0.32);
  assert.equal(ruleOf2And4(30, 2), 1);
});

test("probabilité exacte de toucher", () => {
  close(hitProbability(9, 47, 2), 1 - (38 * 37) / (47 * 46)); // 34,97 %
  close(hitProbability(9, 47, 2), 0.3497, 1e-4);
  close(hitProbability(8, 47, 2), 0.3145, 1e-4);
  close(hitProbability(15, 47, 2), 0.5412, 1e-4);
  close(hitProbability(9, 46, 1), 9 / 46);
  assert.equal(hitProbability(0, 46, 1), 0);
  assert.throws(() => hitProbability(50, 47, 1), /invalide/);
});

test("entrées invalides", () => {
  assert.throws(() => potOddsEquity(-1, 10), /positif/);
  assert.throws(() => callEV(100, 10, 1.5), /entre 0 et 1/);
  assert.throws(() => mdf(Number.NaN, 10), /positif/);
});

test("outs : tirage couleur = 9", () => {
  const r = findOuts(combo("Ah 2h"), cards("Kh 9h 4c"));
  assert.equal(r.currentCategory, HAND_CATEGORY.HIGH_CARD);
  assert.equal(r.currentLabel, "Hauteur as");
  assert.equal(groupSize(r, HAND_CATEGORY.FLUSH), 9);
  assert.equal(drawOuts(r), 9);
  assert.equal(r.groups.find((g) => g.category === HAND_CATEGORY.FLUSH)!.label, "Couleur");
  // Les autres outs : un as ou un deux font une paire avec une carte privative.
  assert.equal(groupSize(r, HAND_CATEGORY.PAIR), 6);
  assert.equal(r.outs.length, 15);
  // Les groupes sont triés de la meilleure catégorie à la moins bonne.
  assert.deepEqual(r.groups.map((g) => g.label), ["Couleur", "Paire"]);
});

test("outs : tirage quinte par les deux bouts = 8", () => {
  const r = findOuts(combo("9c 8d"), cards("7s 6h Kc"));
  assert.equal(groupSize(r, HAND_CATEGORY.STRAIGHT), 8);
  assert.equal(drawOuts(r), 8);
  assert.equal(r.groups[0]!.label, "Quinte");
  assert.equal(cardsToString(r.groups[0]!.cards), "Ts Th Td Tc 5s 5h 5d 5c");
  // Paires avec un 9 ou un 8 (3 + 3) ; un 7, un 6 ou un roi paire seulement le tableau → pas des outs.
  assert.equal(groupSize(r, HAND_CATEGORY.PAIR), 6);
  assert.equal(outsSummary(r), "14 outs (Quinte : 8, Paire : 6)");
});

test("outs : tirage couleur + quinte bilatéral = 15", () => {
  const r = findOuts(combo("Jh Th"), cards("9h 8h 2c"));
  assert.equal(drawOuts(r), 15);
  assert.equal(groupSize(r, HAND_CATEGORY.STRAIGHT_FLUSH), 2); // Qh, 7h
  assert.equal(groupSize(r, HAND_CATEGORY.FLUSH), 7);
  assert.equal(groupSize(r, HAND_CATEGORY.STRAIGHT), 6);
  assert.deepEqual(r.groups.map((g) => g.label), ["Quinte flush", "Couleur", "Quinte", "Paire"]);
});

test("outs : une carte qui paire le tableau ne compte pas pour une double paire", () => {
  // AK sur A-7-2 : un 7 ou un 2 paire le tableau (pas un out), un roi donne une vraie double paire.
  const r = findOuts(combo("Ah Kd"), cards("As 7c 2d"));
  assert.equal(r.currentLabel, "Paire d'as");
  const twoPair = r.groups.find((g) => g.category === HAND_CATEGORY.TWO_PAIR)!;
  assert.equal(cardsToString(twoPair.cards), "Ks Kh Kc");
  assert.equal(groupSize(r, HAND_CATEGORY.TRIPS), 2); // les deux as restants
  assert.equal(r.outs.length, 5);
});

test("outs : brelan → full ou carré = 7 outs au flop", () => {
  const r = findOuts(combo("7s 7d"), cards("7c Kh 2s"));
  assert.equal(r.currentLabel, "Brelan de sept");
  assert.equal(groupSize(r, HAND_CATEGORY.FULL_HOUSE), 6); // 3 rois + 3 deux
  assert.equal(groupSize(r, HAND_CATEGORY.QUADS), 1);
  assert.equal(r.outs.length, 7);
});

test("outs : double paire → full = 4 outs", () => {
  const r = findOuts(combo("Ah Kd"), cards("As Kc 2d"));
  assert.equal(r.currentLabel, "Double paire, as et rois");
  assert.equal(groupSize(r, HAND_CATEGORY.FULL_HOUSE), 4);
  assert.equal(r.outs.length, 4);
});

test("outs : paire servie → brelan = 2 outs (set mining)", () => {
  const r = findOuts(combo("5h 5d"), cards("Ks 9c 2d"));
  assert.equal(groupSize(r, HAND_CATEGORY.TRIPS), 2);
  // Un roi, un 9 ou un 2 paire le tableau : pas des outs.
  assert.equal(r.outs.length, 2);
});

test("outs au turn : couleur du tableau, quinte meilleure que celle du tableau", () => {
  // 4 cœurs au tableau, pas de cœur en main : le 5e cœur donne la couleur à tout le monde.
  const noHeart = findOuts(combo("Ac Ad"), cards("Kh 9h 4h 2h"));
  assert.equal(groupSize(noHeart, HAND_CATEGORY.FLUSH), 0);
  // Quinte au tableau 5-6-7-8-9 si un 9 tombe ; avec V-10 en main, on a une quinte plus haute.
  const higher = findOuts(combo("Jc Td"), cards("5s 6h 7d 8c"));
  const straight = higher.groups.find((g) => g.category === HAND_CATEGORY.STRAIGHT)!;
  assert.equal(cardsToString(straight.cards), "9s 9h 9d 9c");
  // Tirage couleur au turn : 9 outs sur 46 cartes.
  const fd = findOuts(combo("Ah 2h"), cards("Kh 9h 4c 7s"));
  assert.equal(groupSize(fd, HAND_CATEGORY.FLUSH), 9);
});

test("outs : erreurs", () => {
  assert.throws(() => findOuts(combo("Ah 2h"), cards("Kh 9h")), /3 cartes/);
  assert.throws(() => findOuts(combo("Ah 2h"), cards("Ah 9h 4c")), /deux fois/);
});
