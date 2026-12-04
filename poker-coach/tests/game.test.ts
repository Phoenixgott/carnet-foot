import { test } from "node:test";
import assert from "node:assert/strict";
import { makeRng, parseCards } from "../src/core/cards";
import {
  type GameState,
  type PlayerSetup,
  type TableConfig,
  applyAction,
  createTable,
  currentPlayer,
  deserializeGame,
  historyByStreet,
  isGameOver,
  isHandOver,
  legalActions,
  positionOf,
  potTotal,
  rebuy,
  replayHand,
  serializeGame,
  startHand,
  totalChips,
  validateAction,
  visibleCards,
} from "../src/core/game";
import { decideBot } from "../src/core/bots";

const NAMES = ["Alice", "Bob", "Carla", "David", "Emma", "Farid"];

function table(stacks: number[], extra: Partial<TableConfig> = {}): GameState {
  const players: PlayerSetup[] = stacks.map((stack, i) => ({ name: NAMES[i]!, stack }));
  return createTable({ players, smallBlind: 5, bigBlind: 10, startingStack: 1000, firstButton: 0, seed: 1, ...extra });
}

const holes = (spec: Record<number, string>) => Object.fromEntries(Object.entries(spec).map(([k, v]) => [Number(k), parseCards(v)]));

/** Joue une suite d'actions en vérifiant à chaque fois le siège qui parle. */
function play(s: GameState, steps: [number, string, number?][]): GameState {
  for (const [seat, type, amount] of steps) {
    assert.equal(currentPlayer(s), seat, `siège attendu ${seat}, obtenu ${currentPlayer(s)}`);
    s = applyAction(s, amount === undefined ? { type: type as never } : { type: type as never, amount });
  }
  return s;
}

test("6 joueurs : bouton, blindes et premier à parler", () => {
  const s = startHand(table([1000, 1000, 1000, 1000, 1000, 1000]));
  assert.equal(s.button, 0);
  assert.equal(s.sbSeat, 1);
  assert.equal(s.bbSeat, 2);
  assert.equal(currentPlayer(s), 3);
  assert.equal(potTotal(s), 15);
  const la = legalActions(s)!;
  assert.equal(la.peutChecker, false);
  assert.equal(la.montantPourSuivre, 10);
  assert.equal(la.relanceMin, 20);
  assert.equal(la.relanceMax, 1000);
  assert.equal(la.typeRelance, "raise");
  assert.deepEqual(la.actions, ["fold", "call", "raise", "allin"]);
  assert.equal(positionOf(s, 3), "UTG");
  assert.equal(positionOf(s, 4), "HJ");
  assert.equal(positionOf(s, 5), "CO");
  assert.equal(positionOf(s, 0), "BTN");
  assert.equal(positionOf(s, 1), "SB");
  assert.equal(positionOf(s, 2), "BB");
  for (const p of s.seats) assert.equal(p.hole.length, 2);
  assert.equal(new Set(s.seats.flatMap((p) => p.hole)).size, 12);
});

test("relance minimale = dernière relance", () => {
  let s = startHand(table([1000, 1000, 1000, 1000, 1000, 1000]));
  s = play(s, [[3, "raise", 30]]); // relance de 20
  assert.equal(legalActions(s)!.relanceMin, 50);
  assert.throws(() => applyAction(s, { type: "raise", amount: 45 }), /Relance minimale : à 50/);
  assert.throws(() => applyAction(s, { type: "check" }), /Tu ne peux pas checker/);
  assert.throws(() => applyAction(s, { type: "bet", amount: 100 }), /relancer/);
  assert.throws(() => applyAction(s, { type: "raise", amount: 2000 }), /maximale/);
  assert.throws(() => applyAction(s, { type: "raise", amount: 60.5 }), /nombre entier/);
  s = play(s, [[4, "raise", 50]]); // relance de 20
  assert.equal(legalActions(s)!.relanceMin, 70);
  s = play(s, [[5, "raise", 200]]); // relance de 150
  assert.equal(legalActions(s)!.relanceMin, 350);
  assert.equal(s.history.at(-1)!.text, "Farid relance à 200");
});

test("après le flop : mise minimale = 1 BB, puis relance minimale", () => {
  let s = startHand(table([1000, 1000]));
  s = play(s, [
    [0, "call"],
    [1, "check"],
  ]);
  assert.equal(s.street, "flop");
  assert.equal(s.board.length, 3);
  const la = legalActions(s)!;
  assert.equal(la.typeRelance, "bet");
  assert.equal(la.relanceMin, 10);
  assert.equal(la.peutChecker, true);
  assert.throws(() => applyAction(s, { type: "bet", amount: 5 }), /Mise minimale : 10/);
  assert.throws(() => applyAction(s, { type: "raise", amount: 50 }), /miser/);
  assert.throws(() => applyAction(s, { type: "call" }), /rien à suivre/);
  s = play(s, [[1, "bet", 25]]);
  assert.equal(legalActions(s)!.relanceMin, 50);
  assert.throws(() => applyAction(s, { type: "bet", amount: 60 }), /relancer/);
});

test("tête-à-tête : le bouton paie la petite blinde, parle en premier avant le flop et en dernier après", () => {
  let s = startHand(table([1000, 1000]));
  assert.equal(s.button, 0);
  assert.equal(s.sbSeat, 0);
  assert.equal(s.bbSeat, 1);
  assert.equal(currentPlayer(s), 0);
  assert.equal(positionOf(s, 0), "BTN");
  assert.equal(positionOf(s, 1), "BB");
  s = play(s, [[0, "call"]]);
  // La grosse blinde garde la parole (option).
  assert.equal(currentPlayer(s), 1);
  assert.equal(legalActions(s)!.peutChecker, true);
  s = play(s, [[1, "check"]]);
  assert.equal(s.street, "flop");
  assert.equal(currentPlayer(s), 1);
  s = play(s, [
    [1, "check"],
    [0, "check"],
  ]);
  assert.equal(s.street, "turn");
  assert.equal(currentPlayer(s), 1);
  s = play(s, [
    [1, "bet", 40],
    [0, "fold"],
  ]);
  assert.ok(isHandOver(s));
  assert.deepEqual(s.result!.winners, [1]);
  assert.equal(s.result!.net[1], 10);
  // Main suivante : le bouton passe à l'autre joueur.
  s = startHand(s);
  assert.equal(s.button, 1);
  assert.equal(s.sbSeat, 1);
  assert.equal(currentPlayer(s), 1);
});

test("tapis incomplet : ne rouvre pas les enchères", () => {
  let s = startHand(table([1000, 1000, 130]));
  // 3 joueurs : bouton 0 (parle en premier), SB 1, BB 2.
  s = play(s, [
    [0, "raise", 100], // relance de 90
    [1, "call"],
    [2, "allin"], // 130 : relance de 30 seulement
  ]);
  const rec = s.history.at(-1)!;
  assert.equal(rec.kind, "raise");
  assert.equal(rec.incomplete, true);
  assert.equal(rec.allIn, true);
  let la = legalActions(s)!;
  assert.equal(la.seat, 0);
  assert.equal(la.peutRelancer, false);
  assert.equal(la.montantPourSuivre, 30);
  assert.deepEqual(la.actions, ["fold", "call"]);
  assert.throws(() => applyAction(s, { type: "raise", amount: 400 }), /pas rouvertes/);
  assert.throws(() => applyAction(s, { type: "allin" }), /pas rouvertes/);
  s = play(s, [[0, "call"]]);
  la = legalActions(s)!;
  assert.equal(la.seat, 1);
  assert.equal(la.peutRelancer, false);
  s = play(s, [[1, "call"]]);
  assert.equal(s.street, "flop");
  assert.equal(currentPlayer(s), 1); // premier après le bouton encore capable de miser
  assert.equal(potTotal(s), 390);
});

test("plusieurs tapis incomplets qui totalisent une relance complète rouvrent les enchères", () => {
  // Bouton 0 (150), SB 1 (200), BB 2 (1000), UTG 3 (1000).
  let s = startHand(table([150, 200, 1000, 1000]));
  s = play(s, [
    [3, "raise", 100], // relance de 90
    [0, "allin"], // 150 : +50
    [1, "allin"], // 200 : +50 (cumul +100 depuis UTG)
    [2, "call"],
  ]);
  const la = legalActions(s)!;
  assert.equal(la.seat, 3);
  assert.equal(la.peutRelancer, true);
  assert.equal(la.relanceMin, 290);

  // Variante : un seul tapis incomplet (+50) → UTG ne peut que suivre.
  let t = startHand(table([150, 200, 1000, 1000]));
  t = play(t, [
    [3, "raise", 100],
    [0, "allin"],
    [1, "fold"],
  ]);
  assert.equal(legalActions(t)!.peutRelancer, true); // la BB n'a pas encore parlé
  t = play(t, [[2, "call"]]);
  assert.equal(legalActions(t)!.peutRelancer, false);
});

test("pots secondaires à 3 joueurs", () => {
  const board = parseCards("2c 7d 9h 3s 4c");
  let s = startHand(table([100, 300, 500]), makeRng(1), { holes: holes({ 0: "AsAh", 1: "KsKh", 2: "QsQh" }), board });
  const before = totalChips(s);
  s = play(s, [
    [0, "allin"],
    [1, "allin"],
  ]);
  // Tous les adversaires sont à tapis : relancer n'a plus de sens.
  assert.deepEqual(legalActions(s)!.actions, ["fold", "call"]);
  assert.throws(() => applyAction(s, { type: "allin" }), /Tous tes adversaires sont à tapis/);
  s = play(s, [[2, "call"]]);
  assert.ok(isHandOver(s));
  assert.equal(s.runout, true);
  assert.deepEqual(s.board, board);
  const r = s.result!;
  assert.equal(r.showdown, true);
  assert.equal(r.pots.length, 2);
  assert.deepEqual(
    r.pots.map((p) => [p.label, p.amount, p.eligible, p.winners]),
    [
      ["Pot principal", 300, [0, 1, 2], [0]],
      ["Pot secondaire", 400, [1, 2], [1]],
    ],
  );
  assert.equal(r.pots[0]!.handLabel, "Paire d'as");
  assert.deepEqual(
    s.seats.map((p) => p.stack),
    [300, 400, 200],
  );
  assert.equal(totalChips(s), before);
  assert.deepEqual(r.net, [200, 100, -300]);
  assert.equal(r.shown.length, 3);
  assert.deepEqual(visibleCards(s, 1, 0), parseCards("KsKh"));
  assert.ok(isGameOver(s) === false);

  // Le plus gros tapis a la meilleure main : il ramasse tout.
  let t = startHand(table([100, 300, 500]), makeRng(1), { holes: holes({ 2: "AsAh", 1: "KsKh", 0: "QsQh" }), board });
  t = play(t, [
    [0, "allin"],
    [1, "allin"],
    [2, "call"],
  ]);
  assert.deepEqual(
    t.seats.map((p) => p.stack),
    [0, 0, 900],
  );
  assert.ok(t.seats[0]!.eliminated && t.seats[1]!.eliminated);
  assert.ok(isGameOver(t));
  assert.throws(() => startHand(t), /Partie terminée/);
});

test("partage du pot : jeton impair au premier joueur après le bouton", () => {
  const board = parseCards("2c 3d 4h 5s 6c");
  let s = startHand(table([1000, 1000, 1000]), makeRng(2), { holes: holes({ 0: "AdKd", 2: "QcJh" }), board });
  s = play(s, [
    [0, "call"],
    [1, "fold"],
    [2, "check"],
    [2, "check"],
    [0, "check"],
    [2, "check"],
    [0, "check"],
    [2, "check"],
    [0, "check"],
  ]);
  const r = s.result!;
  assert.equal(r.pots.length, 1);
  assert.equal(r.pots[0]!.amount, 25);
  assert.deepEqual(r.pots[0]!.winners, [2, 0]);
  assert.deepEqual(r.pots[0]!.shares, [13, 12]);
  assert.equal(r.pots[0]!.handLabel, "Quinte hauteur six");
  assert.deepEqual(r.net, [2, -5, 3]);
  assert.match(r.summary[0]!, /Partage entre Carla et Alice/);
});

test("mise non suivie rendue, gain des blindes", () => {
  let s = startHand(table([1000, 1000, 1000, 1000, 1000, 1000]));
  s = play(s, [
    [3, "raise", 30],
    [4, "fold"],
    [5, "fold"],
    [0, "fold"],
    [1, "fold"],
    [2, "fold"],
  ]);
  assert.ok(isHandOver(s));
  const r = s.result!;
  assert.equal(r.showdown, false);
  assert.deepEqual(r.winners, [3]);
  assert.equal(r.net[3], 15);
  assert.equal(r.shown.length, 0);
  assert.equal(visibleCards(s, 3, 0), null); // gagné sans abattage : cartes cachées
  assert.deepEqual(visibleCards(s, 3, 3), s.seats[3]!.hole);
  const back = s.history.find((h) => h.kind === "uncalled")!;
  assert.equal(back.amount, 20);
  assert.equal(r.summary[0], "David gagne 25.");
  assert.equal(back.text, "David récupère 20 (mise non suivie)");
});

test("rotation du bouton (en sautant les joueurs éliminés)", () => {
  let s = table([1000, 1000, 1000, 1000]);
  const buttons: number[] = [];
  const foldAround = (st: GameState) => {
    while (!isHandOver(st)) st = applyAction(st, { type: "fold" });
    return st;
  };
  for (let i = 0; i < 5; i++) {
    s = foldAround(startHand(s));
    buttons.push(s.button);
  }
  assert.deepEqual(buttons, [0, 1, 2, 3, 0]);

  let t = table([1000, 1000, 0, 1000]);
  const b2: number[] = [];
  for (let i = 0; i < 4; i++) {
    t = startHand(t);
    assert.equal(t.seats[2]!.inHand, false);
    assert.equal(t.seats[2]!.hole.length, 0);
    b2.push(t.button);
    t = foldAround(t);
  }
  assert.deepEqual(b2, [0, 1, 3, 0]);
  t = startHand(t);
  // 3 joueurs : bouton 1, SB 3, BB 0.
  assert.equal(t.button, 1);
  assert.equal(t.sbSeat, 3);
  assert.equal(t.bbSeat, 0);
  assert.equal(positionOf(t, 1), "BTN");
  assert.equal(positionOf(t, 2), null);
});

test("tous à tapis : le tableau se complète tout seul", () => {
  let s = startHand(table([500, 800]));
  s = play(s, [
    [0, "allin"],
    [1, "call"],
  ]);
  assert.ok(isHandOver(s));
  assert.equal(s.runout, true);
  assert.equal(s.board.length, 5);
  assert.equal(s.result!.showdown, true);
  assert.equal(totalChips(s), 1300);
  const byStreet = historyByStreet(s);
  assert.equal(byStreet.flop[0]!.kind, "deal");
  assert.equal(byStreet.river.length, 1);
});

test("grosse blinde à tapis pour moins d'une BB, antes", () => {
  let s = startHand(table([1000, 1000, 6]));
  assert.equal(s.seats[2]!.allIn, true);
  assert.equal(s.betToMatch, 6);
  const la = legalActions(s)!;
  assert.equal(la.montantPourSuivre, 6);
  assert.equal(la.relanceMin, 16);
  s = play(s, [
    [0, "call"],
    [1, "call"],
  ]);
  assert.equal(s.street, "flop");
  assert.equal(potTotal(s), 18);

  const a = startHand(table([1000, 1000, 1000], { ante: 2 }));
  assert.equal(potTotal(a), 21);
  assert.equal(a.history.filter((h) => h.kind === "ante").length, 3);
  assert.equal(a.history[0]!.text, "Alice paie l'ante (2)");
});

test("se coucher alors qu'on peut checker reste permis ; erreurs en français", () => {
  let s = startHand(table([1000, 1000]));
  s = play(s, [
    [0, "call"],
    [1, "fold"],
  ]);
  assert.ok(isHandOver(s));
  assert.equal(validateAction(s, { type: "check" }), "La main est terminée : personne ne doit parler.");
  assert.throws(() => applyAction(s, { type: "check" }), /terminée/);
  assert.throws(() => applyAction(startHand(s), { type: "jouer" as never }), /inconnu/);
  assert.throws(() => createTable({ players: [{ name: "Seul" }], smallBlind: 1, bigBlind: 2, startingStack: 100 }), /entre 2 et 6/);
  assert.throws(() => startHand(startHand(s)), /déjà en cours/);
});

test("recharge du héros et recharge manuelle", () => {
  const cfg: TableConfig = {
    players: [{ name: "Toi", isHero: true, stack: 100 }, { name: "Bot", style: "requin", stack: 1000 }],
    smallBlind: 5,
    bigBlind: 10,
    startingStack: 500,
    rechargeHero: true,
    firstButton: 0,
  };
  let s = startHand(createTable(cfg), makeRng(3), { holes: holes({ 0: "7c2d", 1: "AsAh" }), board: parseCards("Ac Kd 9h 4s 3c") });
  s = play(s, [
    [0, "allin"],
    [1, "call"],
  ]);
  assert.equal(s.seats[0]!.stack, 0);
  assert.equal(s.seats[0]!.eliminated, false);
  assert.equal(isGameOver(s), false);
  assert.match(s.result!.summary.join(" "), /ton tapis sera rechargé/);
  assert.match(s.history.find((h) => h.seat === 0 && h.kind === "raise")!.text, /^Tu fais tapis/);
  s = startHand(s);
  assert.equal(s.seats[0]!.stack + s.seats[0]!.committed, 500);
  assert.equal(s.seats[0]!.rebuys, 1);
  assert.equal(totalChips(s), 1100 + 500);

  const t = rebuy(table([200, 1000]), 0);
  assert.equal(t.seats[0]!.stack, 1000);
  assert.equal(t.seats[0]!.rebuyChips, 800);
});

test("rng injectable et générateur interne reproductibles", () => {
  const a = startHand(table([1000, 1000, 1000]), makeRng(42));
  const b = startHand(table([1000, 1000, 1000]), makeRng(42));
  assert.deepEqual(
    a.seats.map((p) => p.hole),
    b.seats.map((p) => p.hole),
  );
  const c = startHand(table([1000, 1000, 1000], { seed: 9 }));
  const d = startHand(table([1000, 1000, 1000], { seed: 9 }));
  assert.deepEqual(c.deck, d.deck);
  assert.notEqual(c.rngState, table([1000, 1000, 1000], { seed: 9 }).rngState); // l'état du générateur avance
});

test("sérialisation : sauvegarder puis reprendre une main en cours", () => {
  let s = startHand(table([1000, 1000, 1000, 1000], { seed: 5 }));
  const r1 = makeRng(8);
  for (let i = 0; i < 3 && !isHandOver(s); i++) s = applyAction(s, decideBot(s, currentPlayer(s), "fou", r1));
  const saved = serializeGame(s);
  let copy = deserializeGame(saved);
  assert.deepEqual(copy, JSON.parse(saved));
  const ra = makeRng(77);
  const rb = makeRng(77);
  while (!isHandOver(s)) s = applyAction(s, decideBot(s, currentPlayer(s), "station", ra));
  while (!isHandOver(copy)) copy = applyAction(copy, decideBot(copy, currentPlayer(copy), "station", rb));
  assert.equal(serializeGame(copy), serializeGame(s));
  assert.throws(() => deserializeGame("pas du json"), /illisible/);
  assert.throws(() => deserializeGame('{"version":2}'), /version/);
});

test("rejouer la main : un état avant chaque action volontaire", () => {
  let s = startHand(table([1000, 1000, 1000]));
  s = play(s, [
    [0, "raise", 30],
    [1, "call"],
    [2, "fold"],
    [1, "check"],
    [0, "bet", 40],
    [1, "fold"],
  ]);
  const steps = replayHand(s);
  assert.equal(steps.length, 6);
  for (const st of steps) assert.equal(st.before.toAct, st.record.seat);
  assert.equal(steps[4]!.before.street, "flop");
  assert.equal(JSON.stringify(s).length < 30000, true);
});

test("10 000 mains entre bots : aucune action illégale, jetons conservés", () => {
  const styles = ["prudent", "requin", "fou", "station", "debutant", "requin"] as const;
  const rng = makeRng(2024);
  let s = createTable({
    players: styles.map((st, i) => ({ name: `Bot ${i}`, style: st, stack: 300 + i * 250 })),
    smallBlind: 5,
    bigBlind: 10,
    startingStack: 1000,
    rechargeBots: true,
    seed: 99,
  });
  let rebuys = 0;
  const initial = totalChips(s);
  let showdowns = 0;
  let sidePots = 0;
  let splits = 0;
  for (let h = 0; h < 10_000; h++) {
    // Une table qui se réduit parfois : on varie aussi le nombre de joueurs.
    s = startHand(s);
    const start = totalChips(s);
    let guard = 0;
    while (!isHandOver(s)) {
      const seat = currentPlayer(s);
      const a = decideBot(s, seat, undefined, rng);
      const err = validateAction(s, a);
      assert.equal(err, null, `main ${h} : ${JSON.stringify(a)} → ${err}`);
      s = applyAction(s, a);
      assert.equal(totalChips(s), start);
      assert.ok(++guard < 200, "main sans fin");
    }
    const r = s.result!;
    assert.equal(
      r.won.reduce((x, y) => x + y, 0),
      r.pots.reduce((x, p) => x + p.amount, 0),
    );
    assert.equal(
      r.net.reduce((x, y) => x + y, 0),
      0,
    );
    for (const p of s.seats) assert.ok(p.stack >= 0 && p.committed === 0);
    if (r.showdown) showdowns++;
    if (r.pots.length > 1) sidePots++;
    if (r.pots.some((p) => p.winners.length > 1)) splits++;
    rebuys = s.seats.reduce((x, p) => x + p.rebuyChips, 0);
  }
  assert.equal(totalChips(s), initial + rebuys);
  assert.ok(showdowns > 1000, `abattages : ${showdowns}`);
  assert.ok(sidePots > 50, `pots secondaires : ${sidePots}`);
  assert.ok(splits > 20, `partages : ${splits}`);
});
