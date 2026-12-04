import { test } from "node:test";
import assert from "node:assert/strict";
import { type Combo, makeRng, parseCards, shuffle } from "../src/core/cards";
import {
  type BotStyle,
  type GameState,
  applyAction,
  createTable,
  currentPlayer,
  isHandOver,
  startHand,
  validateAction,
} from "../src/core/game";
import { BOT_PROFILES, BOT_STYLES, botView, decideBot, estimateEquity, preflopSituation, tableWithBots } from "../src/core/bots";

const combo = (s: string): Combo => {
  const c = parseCards(s);
  return [c[0]!, c[1]!];
};

function sixMax(hole?: Record<number, string>, seed = 1): GameState {
  const s = createTable({
    players: ["A", "B", "C", "D", "E", "F"].map((name) => ({ name, style: "requin" as BotStyle })),
    smallBlind: 5,
    bigBlind: 10,
    startingStack: 1000,
    firstButton: 0,
    seed,
  });
  const holes = hole ? Object.fromEntries(Object.entries(hole).map(([k, v]) => [Number(k), parseCards(v)])) : undefined;
  return startHand(s, makeRng(seed), { holes });
}

test("profils : nom, avatar emoji et description pour chaque style", () => {
  assert.deepEqual([...BOT_STYLES], ["prudent", "requin", "fou", "station", "debutant"]);
  for (const st of BOT_STYLES) {
    const p = BOT_PROFILES[st];
    assert.ok(p.nom && p.avatar && p.description && p.conseil);
  }
  assert.equal(BOT_PROFILES.fou.nom, "Fou furieux");
  const players = tableWithBots("Toi", ["requin", "station", "requin"]);
  assert.deepEqual(
    players.map((p) => p.name),
    ["Toi", "Requin", "Station", "Requin 2"],
  );
  assert.equal(players[0]!.isHero, true);
});

test("situation préflop : ouverture, limp, relance, 3-bet", () => {
  let s = sixMax();
  let sit = preflopSituation(s, 3);
  assert.equal(sit.type, "ouverture");
  assert.equal(sit.heroPos, "UTG");
  assert.equal(sit.chartId, "cash6-rfi-utg");

  const limp = applyAction(s, { type: "call" });
  sit = preflopSituation(limp, 4);
  assert.equal(sit.type, "limpers");
  assert.equal(sit.limpers, 1);
  assert.equal(sit.chartId, null);

  s = applyAction(s, { type: "raise", amount: 25 });
  sit = preflopSituation(s, 4);
  assert.equal(sit.type, "relance");
  assert.equal(sit.raiserPos, "UTG");
  assert.equal(sit.chartId, "cash6-hj-vs-utg");
  assert.equal(sit.raiseBB, 2.5);

  s = applyAction(s, { type: "raise", amount: 75 }); // HJ sur-relance
  for (let i = 0; i < 4; i++) s = applyAction(s, { type: "fold" }); // CO, BTN, SB, BB
  assert.equal(currentPlayer(s), 3);
  sit = preflopSituation(s, 3);
  assert.equal(sit.type, "3bet");
  assert.equal(sit.chartId, "cash6-utg-vs-3bet");
});

test("le Requin suit les tableaux préflop", () => {
  const rng = makeRng(4);
  assert.deepEqual(decideBot(sixMax({ 3: "AsAh" }), 3, "requin", rng), { type: "raise", amount: 25 });
  assert.deepEqual(decideBot(sixMax({ 3: "7c2d" }), 3, "requin", rng), { type: "fold" });
  // BB face à une relance du bouton : AKo se sur-relance, T9o se défend, 72o se couche.
  const vsBtn = (hand: string) => {
    let s = sixMax({ 2: hand });
    s = applyAction(s, { type: "fold" }); // UTG
    s = applyAction(s, { type: "fold" }); // HJ
    s = applyAction(s, { type: "fold" }); // CO
    s = applyAction(s, { type: "raise", amount: 25 }); // BTN
    s = applyAction(s, { type: "fold" }); // SB
    assert.equal(preflopSituation(s, 2).chartId, "cash6-bb-vs-btn");
    return decideBot(s, 2, "requin", rng);
  };
  assert.equal(vsBtn("AsKd").type, "raise");
  assert.deepEqual(vsBtn("Ts9c"), { type: "call" });
  assert.deepEqual(vsBtn("7c2d"), { type: "fold" });
});

test("les bots ne trichent pas : la décision ne dépend pas des cartes adverses", () => {
  const rng = makeRng(10);
  let checked = 0;
  let s = createTable({ players: tableWithBots("Héros", ["fou", "station", "prudent", "debutant", "requin"]), smallBlind: 5, bigBlind: 10, startingStack: 1000, seed: 3, rechargeHero: true, rechargeBots: true });
  for (let h = 0; h < 150; h++) {
    s = startHand(s);
    while (!isHandOver(s)) {
      const seat = currentPlayer(s);
      const style = s.seats[seat]!.style ?? "requin";
      const seed = Math.floor(rng() * 1e9);
      const a = decideBot(s, seat, style, makeRng(seed));
      // Copie où les cartes des adversaires (et le paquet) sont remplacées.
      const other: GameState = JSON.parse(JSON.stringify(s));
      const known = new Set([...s.seats[seat]!.hole, ...s.board]);
      const pool = shuffle([...Array(52).keys()].filter((c) => !known.has(c)), rng);
      for (const p of other.seats) if (p.seat !== seat && p.hole.length) p.hole = [pool.pop()!, pool.pop()!];
      other.deck = pool;
      assert.deepEqual(decideBot(other, seat, style, makeRng(seed)), a);
      const view = botView(s, seat);
      assert.ok(!JSON.stringify(view).includes('"deck"'));
      checked++;
      s = applyAction(s, a);
    }
  }
  assert.ok(checked > 500);
});

test("actions toujours légales, de 2 à 6 joueurs et avec des petits tapis", () => {
  const rng = makeRng(77);
  for (let n = 2; n <= 6; n++) {
    let s = createTable({
      players: Array.from({ length: n }, (_, i) => ({ name: `J${i}`, style: BOT_STYLES[(i + n) % 5]!, stack: 50 + Math.floor(rng() * 3000) })),
      smallBlind: 5,
      bigBlind: 10,
      ante: n === 6 ? 1 : 0,
      startingStack: 400,
      rechargeBots: true,
      seed: n,
    });
    for (let h = 0; h < 400; h++) {
      s = startHand(s);
      while (!isHandOver(s)) {
        const a = decideBot(s, currentPlayer(s), undefined, rng);
        assert.equal(validateAction(s, a), null, JSON.stringify(a));
        s = applyAction(s, a);
      }
    }
  }
});

test("styles mesurablement différents (mains jouées, relances, agressivité)", () => {
  const styles: BotStyle[] = ["prudent", "requin", "fou", "station", "debutant", "requin"];
  const rng = makeRng(5);
  let s = createTable({ players: styles.map((st, i) => ({ name: `B${i}`, style: st })), smallBlind: 5, bigBlind: 10, startingStack: 1000, seed: 8, rechargeBots: true });
  const st = styles.map(() => ({ hands: 0, vpip: 0, pfr: 0, agg: 0, calls: 0 }));
  for (let h = 0; h < 3000; h++) {
    s = startHand(s);
    while (!isHandOver(s)) s = applyAction(s, decideBot(s, currentPlayer(s), undefined, rng));
    const vp = new Set<number>();
    const pf = new Set<number>();
    for (const r of s.history) {
      if (!r.action) continue;
      if (r.street === "preflop") {
        if (r.kind === "call" || r.kind === "raise") vp.add(r.seat);
        if (r.kind === "raise") pf.add(r.seat);
      } else if (r.kind === "bet" || r.kind === "raise") st[r.seat]!.agg++;
      else if (r.kind === "call") st[r.seat]!.calls++;
    }
    for (const p of s.seats) {
      st[p.seat]!.hands++;
      if (vp.has(p.seat)) st[p.seat]!.vpip++;
      if (pf.has(p.seat)) st[p.seat]!.pfr++;
    }
  }
  const vpip = (i: number) => st[i]!.vpip / st[i]!.hands;
  const pfr = (i: number) => st[i]!.pfr / st[i]!.hands;
  const af = (i: number) => st[i]!.agg / Math.max(1, st[i]!.calls);
  const [P, R, F, S, D] = [0, 1, 2, 3, 4];
  // % de mains jouées : Prudent < Requin < Fou ; Station et Débutant jouent beaucoup.
  assert.ok(vpip(P) < 0.13, `Prudent ${vpip(P)}`);
  assert.ok(vpip(R) > 0.15 && vpip(R) < 0.3, `Requin ${vpip(R)}`);
  assert.ok(vpip(F) > 0.35, `Fou ${vpip(F)}`);
  assert.ok(vpip(S) > 0.35, `Station ${vpip(S)}`);
  assert.ok(vpip(D) > vpip(S) && vpip(D) > 0.45, `Débutant ${vpip(D)}`);
  // Relances préflop : la Station ne relance presque jamais, le Fou relance le plus.
  assert.ok(pfr(S) < 0.04, `PFR Station ${pfr(S)}`);
  assert.ok(pfr(F) > pfr(R) && pfr(R) > pfr(P), "PFR Fou > Requin > Prudent");
  // Agressivité après le flop (mises + relances) / suivis.
  assert.ok(af(F) > af(R) && af(R) > af(P) && af(P) > af(S), `AF ${[P, R, F, S, D].map(af).join(" / ")}`);
  assert.ok(af(S) < 0.5);
});

test("décision rapide (< 30 ms)", () => {
  const rng = makeRng(12);
  let s = createTable({ players: tableWithBots("Héros", ["fou", "station", "prudent", "debutant", "requin"]), smallBlind: 5, bigBlind: 10, startingStack: 1000, seed: 4, rechargeHero: true, rechargeBots: true });
  let max = 0;
  let total = 0;
  let n = 0;
  for (let h = 0; h < 300; h++) {
    s = startHand(s);
    while (!isHandOver(s)) {
      const t = performance.now();
      const a = decideBot(s, currentPlayer(s), s.seats[currentPlayer(s)]!.style ?? "requin", rng);
      const dt = performance.now() - t;
      if (h > 20) {
        max = Math.max(max, dt);
        total += dt;
        n++;
      }
      s = applyAction(s, a);
    }
  }
  assert.ok(max < 30, `max ${max.toFixed(1)} ms`);
  assert.ok(total / n < 2, `moyenne ${(total / n).toFixed(2)} ms`);
});

test("équité rapide cohérente", () => {
  const rng = makeRng(1);
  const aa = estimateEquity(combo("AsAh"), [], 1, 4000, rng);
  assert.ok(Math.abs(aa - 0.852) < 0.03, `AA ${aa}`);
  const nuts = estimateEquity(combo("AsKs"), parseCards("Qs Js Ts 2d"), 3, 500, rng);
  assert.equal(nuts, 1);
  const weak = estimateEquity(combo("7c2d"), parseCards("As Kd Qh"), 2, 2000, rng);
  assert.ok(weak < 0.1, `72o ${weak}`);
});
