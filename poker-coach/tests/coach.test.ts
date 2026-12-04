import { test } from "node:test";
import assert from "node:assert/strict";
import { makeRng, parseCards } from "../src/core/cards";
import { type BotStyle, type GameState, applyAction, createTable, currentPlayer, isHandOver, startHand } from "../src/core/game";
import { decideBot, tableWithBots } from "../src/core/bots";
import { atStreet, reviewHand, reviewHeroAction } from "../src/core/coach";

const holesOf = (spec: Record<number, string>) => Object.fromEntries(Object.entries(spec).map(([k, v]) => [Number(k), parseCards(v)]));

/** 6 joueurs, bouton 0 : SB 1, BB 2, UTG 3 (le héros est au siège 3). */
function sixMax(spec: Record<number, string>): GameState {
  const players = ["A", "B", "C", "Toi", "E", "F"].map((name, i) => ({ name, isHero: i === 3, style: "requin" as BotStyle }));
  const s = createTable({ players, smallBlind: 5, bigBlind: 10, startingStack: 1000, firstButton: 0, seed: 1 });
  return startHand(s, makeRng(1), { holes: holesOf(spec) });
}

/** Tête-à-tête : bot au bouton (siège 0), héros en grosse blinde (siège 1). */
function headsUp(hero: string, villain: string, board: string): GameState {
  const s = createTable({
    players: [{ name: "Bot", style: "requin" }, { name: "Toi", isHero: true }],
    smallBlind: 5,
    bigBlind: 10,
    startingStack: 1000,
    firstButton: 0,
    seed: 2,
  });
  return startHand(s, makeRng(2), { holes: holesOf({ 0: villain, 1: hero }), board: parseCards(board) });
}

const act = (s: GameState, ...types: string[]) => types.reduce((st, t) => applyAction(st, { type: t as never }), s);

test("préflop, ouverture UTG : comparaison avec le tableau", () => {
  const aa = sixMax({ 3: "AsAh" });
  let r = reviewHeroAction(aa, { type: "raise", amount: 25 });
  assert.equal(r.verdict, "bien");
  assert.equal(r.chartId, "cash6-rfi-utg");
  assert.match(r.message, /relancer/);
  assert.match(r.detail, /UTG — premier à parler/);
  r = reviewHeroAction(aa, { type: "fold" });
  assert.equal(r.verdict, "erreur");
  assert.match(r.message, /trop forte/);

  const trash = sixMax({ 3: "7c2d" });
  assert.equal(reviewHeroAction(trash, { type: "fold" }).verdict, "bien");
  r = reviewHeroAction(trash, { type: "call" });
  assert.equal(r.verdict, "erreur");
  assert.match(r.detail, /Pas de limp/);
  assert.equal(reviewHeroAction(trash, { type: "raise", amount: 25 }).verdict, "erreur");
  // Relance trop grosse : signalée dans le détail.
  assert.match(reviewHeroAction(aa, { type: "raise", amount: 80 }).detail, /grosse/);
});

test("préflop : face à un 3-bet et défense de la grosse blinde", () => {
  let s = sixMax({ 3: "AsAh" });
  s = applyAction(s, { type: "raise", amount: 25 });
  s = applyAction(s, { type: "raise", amount: 75 });
  s = act(s, "fold", "fold", "fold", "fold");
  assert.equal(currentPlayer(s), 3);
  const r = reviewHeroAction(s, { type: "raise", amount: 180 });
  assert.equal(r.chartId, "cash6-utg-vs-3bet");
  assert.equal(r.verdict, "bien");

  // Héros en BB (siège 2) face au bouton.
  const players = ["A", "B", "Toi", "D", "E", "F"].map((name, i) => ({ name, isHero: i === 2 }));
  let b = startHand(createTable({ players, smallBlind: 5, bigBlind: 10, startingStack: 1000, firstButton: 0 }), makeRng(3), { holes: holesOf({ 2: "Ts9c" }) });
  b = act(b, "fold", "fold", "fold");
  b = applyAction(b, { type: "raise", amount: 25 });
  b = act(b, "fold");
  const call = reviewHeroAction(b, { type: "call" });
  assert.equal(call.chartId, "cash6-bb-vs-btn");
  assert.equal(call.verdict, "bien");
  const raise = reviewHeroAction(b, { type: "raise", amount: 110 });
  assert.equal(raise.verdict, "discutable");
  assert.match(raise.message, /suivre/);
});

test("préflop : pas de tableau pour cette situation", () => {
  let s = sixMax({ 4: "KdQd" });
  s = act(s, "call"); // UTG limpe
  const r = reviewHeroAction(s, { type: "raise", amount: 40 });
  assert.equal(r.chartId, null);
  assert.match(r.message, /Pas de tableau pour cette situation/);
  assert.ok(["bien", "discutable", "erreur"].includes(r.verdict));
});

test("se coucher alors qu'on peut checker : erreur", () => {
  let s = headsUp("7c2d", "AsKd", "Qs 7s 2s 9d 3c");
  s = act(s, "call"); // le bouton complète
  const r = reviewHeroAction(s, { type: "fold" });
  assert.equal(r.verdict, "erreur");
  assert.match(r.message, /checker/);
  s = act(s, "check"); // flop
  assert.equal(reviewHeroAction(s, { type: "fold" }).verdict, "erreur");
});

test("après le flop : main très forte, valeur, cotes du pot", () => {
  // Couleur max au flop.
  let s = headsUp("AsKs", "QdQc", "Qs 7s 2s 9d 3c");
  s = act(s, "call", "check"); // flop, le héros (BB) parle en premier
  const check = reviewHeroAction(s, { type: "check" });
  assert.equal(check.verdict, "discutable");
  assert.match(check.message, /valeur/);
  assert.equal(reviewHeroAction(s, { type: "bet", amount: 15 }).verdict, "bien");
  s = act(s, "check");
  s = applyAction(s, { type: "bet", amount: 20 });
  const fold = reviewHeroAction(s, { type: "fold" });
  assert.equal(fold.verdict, "erreur");
  assert.match(fold.message, /très forte/);
  assert.equal(reviewHeroAction(s, { type: "raise", amount: 70 }).verdict, "bien");
  assert.ok(fold.needed! > 0.3 && fold.needed! < 0.4);

  // Rien du tout à la river face à une mise de la taille du pot.
  let r = headsUp("7c2d", "AhKh", "As Kd Qh 9s 4c");
  r = act(r, "call", "check", "check", "check", "check", "check", "check");
  assert.equal(r.street, "river");
  r = applyAction(r, { type: "bet", amount: 20 });
  const badCall = reviewHeroAction(r, { type: "call" });
  assert.equal(badCall.verdict, "erreur");
  assert.match(badCall.message, /sans les cotes/);
  assert.match(badCall.detail, /Il te fallait 33 %/);
  assert.equal(reviewHeroAction(r, { type: "fold" }).verdict, "bien");
});

test("tirage : semi-bluff et cotes implicites", () => {
  let s = headsUp("8h9h", "AcAd", "Th Jh 2c 3d 4s");
  s = act(s, "call", "check");
  const r = reviewHeroAction(s, { type: "bet", amount: 15 });
  assert.equal(r.verdict, "bien");
  assert.match(r.detail, /tirage \(15 outs\)/);
});

test("récapitulatif d'une main avec 1 à 3 conseils", () => {
  const rng = makeRng(9);
  let s = createTable({ players: tableWithBots("Toi", ["requin", "fou", "station"]), smallBlind: 5, bigBlind: 10, startingStack: 1000, seed: 6, rechargeHero: true });
  let analysed = 0;
  for (let h = 0; h < 25; h++) {
    s = startHand(s);
    while (!isHandOver(s)) {
      const seat = currentPlayer(s);
      const style: BotStyle = s.seats[seat]!.isHero ? "debutant" : s.seats[seat]!.style!;
      s = applyAction(s, decideBot(s, seat, style, rng));
    }
    const rv = reviewHand(s);
    assert.ok(rv.conseils.length >= 1 && rv.conseils.length <= 3, rv.conseils.join(" | "));
    assert.match(rv.titre, /^Main (gagnée|perdue|à zéro)/);
    assert.match(rv.resume, /^Tu avais /);
    assert.equal(rv.decisions.length, s.history.filter((r) => r.seat === 0 && r.action).length);
    assert.equal(rv.bilan.bien + rv.bilan.discutable + rv.bilan.erreur, rv.decisions.length);
    assert.equal(rv.net, s.result!.net[0]);
    analysed += rv.decisions.length;
  }
  assert.ok(analysed > 25);
  assert.throws(() => reviewHand(startHand(s)), /pas terminée/);
});

test("action illégale refusée, prépositions des rues", () => {
  const s = sixMax({ 3: "AsAh" });
  assert.throws(() => reviewHeroAction(s, { type: "check" }), /Tu ne peux pas checker/);
  assert.equal(atStreet("river"), "à la river");
  assert.equal(atStreet("flop"), "au flop");
});
