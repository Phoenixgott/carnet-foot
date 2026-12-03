import { test } from "node:test";
import assert from "node:assert/strict";
import { cardsToString, makeRng, parseCards } from "../src/core/cards";
import {
  CARD_HI,
  CARD_LO,
  HAND_CATEGORY,
  HAND_CATEGORY_NAMES_FR,
  bestFive,
  categoryOf,
  compareHands,
  describeHand,
  describeScore,
  evaluate,
  evaluatePacked,
} from "../src/core/evaluator";

const ev = (s: string) => evaluate(parseCards(s));
const cat = (s: string) => categoryOf(ev(s));
const desc = (s: string) => describeHand(parseCards(s));
const cmp = (a: string, b: string) => compareHands(parseCards(a), parseCards(b));

test("noms des catégories", () => {
  assert.deepEqual(HAND_CATEGORY_NAMES_FR, [
    "Hauteur", "Paire", "Double paire", "Brelan", "Quinte", "Couleur", "Full", "Carré", "Quinte flush",
  ]);
  assert.equal(HAND_CATEGORY.STRAIGHT_FLUSH, 8);
});

test("classement de toutes les catégories (5 cartes)", () => {
  const hands = [
    "As Kd 9c 7h 3s", // hauteur
    "2s 2d 5c 7h 9s", // paire
    "3s 3d 2c 2h 4s", // double paire
    "4s 4d 4c 2h 3s", // brelan
    "As 2d 3c 4h 5s", // quinte (roue)
    "2h 4h 6h 8h Th", // couleur
    "2s 2d 2c 3h 3s", // full
    "2s 2d 2c 2h 3s", // carré
    "As 2s 3s 4s 5s", // quinte flush (roue)
  ];
  hands.forEach((h, i) => assert.equal(cat(h), i, h));
  for (let i = 1; i < hands.length; i++) {
    assert.ok(ev(hands[i]!) > ev(hands[i - 1]!), `${hands[i]} doit battre ${hands[i - 1]}`);
  }
  // La pire main d'une catégorie bat la meilleure de la catégorie inférieure.
  assert.ok(ev("2s 2d 3c 4h 5d") > ev("As Kd Qc Jh 9s")); // paire de deux > hauteur as
  assert.ok(ev("2s 2d 3c 3h 4d") > ev("As Ad Kc Qh Js")); // double paire > paire d'as
  assert.ok(ev("2s 2d 2c 3h 4d") > ev("As Ad Kc Kh Qs")); // brelan > double paire
  assert.ok(ev("As 2d 3c 4h 5s") > ev("As Ad Ac Kh Qs")); // roue > brelan d'as
  assert.ok(ev("2h 3h 4h 5h 7h") > ev("Ts Jd Qc Kh As")); // couleur > quinte max
  assert.ok(ev("2s 2d 2c 3h 3s") > ev("Ah Kh Qh Jh 9h")); // full > couleur max
  assert.ok(ev("2s 2d 2c 2h 3s") > ev("As Ad Ac Kh Ks")); // carré > full max
  assert.ok(ev("As 2s 3s 4s 5s") > ev("As Ad Ac Ah Ks")); // quinte flush roue > carré d'as
});

test("la roue A-2-3-4-5 est la plus petite quinte", () => {
  assert.equal(cat("As 2d 3c 4h 5s"), HAND_CATEGORY.STRAIGHT);
  assert.ok(cmp("2d 3c 4h 5s 6s", "As 2d 3c 4h 5s") > 0);
  assert.ok(cmp("Ts Jd Qc Kh As", "9s Td Jc Qh Ks") > 0);
  assert.equal(desc("As 2d 3c 4h 5s"), "Quinte hauteur cinq");
  assert.equal(desc("Ts Jd Qc Kh As"), "Quinte hauteur as");
  // A-K-Q-J + 2 n'est pas une quinte (pas de tour du coin).
  assert.equal(cat("Qs Kd Ac 2h 3s"), HAND_CATEGORY.HIGH_CARD);
  // Quinte flush roue < quinte flush hauteur six.
  assert.ok(cmp("2h 3h 4h 5h 6h", "Ah 2h 3h 4h 5h") > 0);
  assert.equal(desc("Ah 2h 3h 4h 5h"), "Quinte flush hauteur cinq");
});

test("kickers et départages", () => {
  // Même paire, kicker différent.
  assert.ok(cmp("As Ad Kc 7h 3s", "Ah Ac Qd 7s 3d") > 0);
  // Même paire, 3e kicker.
  assert.ok(cmp("As Ad Kc 7h 4s", "Ah Ac Kd 7s 3d") > 0);
  // Double paire : la paire haute d'abord, puis la seconde, puis le kicker.
  assert.ok(cmp("As Ad 2c 2h 3s", "Ks Kd Qc Qh Js") > 0);
  assert.ok(cmp("Ks Kd 9c 9h 3s", "Kh Kc 8d 8s As") > 0);
  assert.ok(cmp("Ks Kd 9c 9h 4s", "Kh Kc 9d 9s 3d") > 0);
  // Hauteur : départage jusqu'à la 5e carte.
  assert.ok(cmp("As Kd 9c 7h 3s", "Ah Kc 9d 7s 2d") > 0);
  // Couleur : départage carte par carte.
  assert.ok(cmp("Ah Kh 9h 7h 3h", "As Ks 9s 6s 5s") > 0);
  // Brelan : kicker.
  assert.ok(cmp("7s 7d 7c Ah 2s", "7h 7s 7d Kh Qs") > 0);
  // Égalités (couleurs différentes) = partage.
  assert.equal(cmp("As Kd 9c 7h 3s", "Ah Kc 9d 7s 3d"), 0);
  assert.equal(cmp("Ts Jd Qc Kh As", "Th Jc Qd Ks Ad"), 0);
});

test("le tableau joue : kicker identique avec 7 cartes", () => {
  const board = "As Ks Qd Jc 9h";
  // Les deux joueurs jouent le tableau (leurs cartes sont plus basses).
  assert.equal(cmp(`2c 3d ${board}`, `4c 5d ${board}`), 0);
  // Un 10 fait la quinte.
  assert.ok(cmp(`Tc 3d ${board}`, `4c 5d ${board}`) > 0);
  // Paire d'as : le kicker joue.
  assert.ok(cmp("Ah 9d Ac 8c 4d 3s 2h", "Ad 7d Ac 8c 4d 3s 2h") > 0);
});

test("deux fulls", () => {
  assert.ok(cmp("Ks Kd Kc 2h 2s", "Qs Qd Qc Ah As") > 0);
  assert.ok(cmp("Ks Kd Kc 3h 3s", "Kh Ks Kd 2h 2s") > 0);
  // Deux brelans dans 7 cartes : full avec le plus haut brelan, l'autre sert de paire.
  assert.equal(desc("8s 8d 8c 5h 5s 5d Ah"), "Full aux huit par les cinq");
  // Brelan + deux paires : la meilleure paire complète le full.
  assert.equal(desc("Js Jd Jc 3h 3s 9d 9h"), "Full aux valets par les neuf");
  assert.equal(desc("Js Jd Jc 3h 3s 2d 4h"), "Full aux valets par les trois");
});

test("couleur contre quinte, full contre couleur dans 7 cartes", () => {
  // Couleur et quinte disponibles : la couleur l'emporte.
  assert.equal(cat("5h 6h 7d 8h 9c 2h Kh"), HAND_CATEGORY.FLUSH);
  assert.equal(desc("5h 6h 7d 8h 9c 2h Kh"), "Couleur hauteur roi");
  // Full et couleur disponibles : le full l'emporte.
  assert.equal(cat("Ah As Ad Kh Ks Qh Jh"), HAND_CATEGORY.FULL_HOUSE);
  // Six cartes de la couleur : les 5 plus hautes comptent.
  assert.ok(cmp("Ah Kh 9h 7h 5h 3h 2c", "Ad Kd 9d 7d 4d 3d 2s") > 0);
  // Quinte flush cachée parmi une couleur.
  assert.equal(desc("9s Ts Js Qs Ks 2s 3d"), "Quinte flush hauteur roi");
});

test("meilleure main parmi 7 cartes", () => {
  const seven = parseCards("Ah Kd Qs Jc Th 2d 2s");
  assert.equal(describeHand(seven), "Quinte hauteur as");
  const five = bestFive(seven);
  assert.equal(five.length, 5);
  assert.equal(cardsToString(five), "Ah Kd Qs Jc Th");
  assert.equal(evaluate(five), evaluate(seven));

  // Trois paires : on garde les deux meilleures et le meilleur kicker (ici la 3e paire).
  const threePairs = parseCards("As Ad Ks Kd Qs Qd 2c");
  assert.equal(describeHand(threePairs), "Double paire, as et rois");
  assert.equal(cardsToString(bestFive(threePairs)), "As Ad Ks Kd Qs");

  // Full : le brelan d'abord puis la paire.
  assert.equal(cardsToString(bestFive(parseCards("3h 3s Jd Jc Js 9d 2h"))), "Js Jd Jc 3s 3h");
  // Roue : l'as en dernier.
  assert.equal(cardsToString(bestFive(parseCards("Ac 2d 3h 4s 5c Kd Kh"))), "5c 4s 3h 2d Ac");

  // Vérification aléatoire : bestFive a toujours le score de la main complète.
  const rng = makeRng(7);
  for (let t = 0; t < 300; t++) {
    const deck = Array.from({ length: 52 }, (_, i) => i);
    const n = 5 + (t % 3);
    for (let i = 0; i < n; i++) {
      const j = i + Math.floor(rng() * (52 - i));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    }
    const hand = deck.slice(0, n);
    const best = bestFive(hand);
    assert.equal(new Set(best).size, 5);
    assert.ok(best.every((c) => hand.includes(c)));
    assert.equal(evaluate(best), evaluate(hand));
  }
});

test("descriptions en français (élisions et pluriels)", () => {
  assert.equal(desc("Kd 9c 7h 3s 2d"), "Hauteur roi");
  assert.equal(desc("As Ad Kc 7h 3s"), "Paire d'as");
  assert.equal(desc("Ts Td Kc 7h 3s"), "Paire de dix");
  assert.equal(desc("Qs Qd Kc 7h 3s"), "Paire de dames");
  assert.equal(desc("6s 6d Kc 7h 3s"), "Paire de six");
  assert.equal(desc("Ks Kd 7c 7h 3s"), "Double paire, rois et sept");
  assert.equal(desc("8s 8d 8c 7h 3s"), "Brelan de huit");
  assert.equal(desc("As Ad Ac 7h 3s"), "Brelan d'as");
  assert.equal(desc("As 2d 3c 4h 5s"), "Quinte hauteur cinq");
  assert.equal(desc("Ah 9h 7h 4h 2h"), "Couleur hauteur as");
  assert.equal(desc("Js Jd Jc 3h 3s"), "Full aux valets par les trois");
  assert.equal(desc("As Ad Ac Kh Ks"), "Full aux as par les rois");
  assert.equal(desc("Qs Qd Qc Qh 3s"), "Carré de dames");
  assert.equal(desc("As Ad Ac Ah 3s"), "Carré d'as");
  assert.equal(desc("Ts Js Qs Ks As"), "Quinte flush royale");
  assert.equal(desc("5h 6h 7h 8h 9h"), "Quinte flush hauteur neuf");
  assert.equal(describeScore(ev("As Ad Kc 7h 3s"), true), "Paire d'as, kicker roi");
  assert.equal(describeScore(ev("Ks Kd 7c 7h 3s"), true), "Double paire, rois et sept, kicker trois");
});

test("toutes les mains de 5 cartes : effectifs connus et 7 462 classes", () => {
  const counts = new Array<number>(9).fill(0);
  const classes = new Set<number>();
  for (let a = 0; a < 52; a++)
    for (let b = a + 1; b < 52; b++)
      for (let c = b + 1; c < 52; c++)
        for (let d = c + 1; d < 52; d++) {
          const lo = CARD_LO[a]! | CARD_LO[b]! | CARD_LO[c]! | CARD_LO[d]!;
          const hi = CARD_HI[a]! | CARD_HI[b]! | CARD_HI[c]! | CARD_HI[d]!;
          for (let e = d + 1; e < 52; e++) {
            const s = evaluatePacked(lo | CARD_LO[e]!, hi | CARD_HI[e]!);
            counts[categoryOf(s)]!++;
            classes.add(s);
          }
        }
  assert.deepEqual(counts, [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 40]);
  assert.equal(classes.size, 7462);
});

test("erreurs claires", () => {
  assert.throws(() => evaluate(parseCards("As Kd 9c 7h")), /entre 5 et 7 cartes/);
  assert.throws(() => evaluate(parseCards("As Kd 9c 7h 3s 2d 4c 5h")), /entre 5 et 7 cartes/);
  assert.throws(() => evaluate([51, 51, 3, 4, 5]), /deux fois/);
  assert.throws(() => evaluate([52, 1, 2, 3, 4]), /Carte invalide/);
});

test("vitesse : au moins 2 millions d'évaluations de 7 cartes par seconde", (t) => {
  const rng = makeRng(123);
  const N = 100_000;
  const hands: number[][] = [];
  for (let h = 0; h < N; h++) {
    const deck = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 0; i < 7; i++) {
      const j = i + Math.floor(rng() * (52 - i));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    }
    hands.push(deck.slice(0, 7));
  }
  let acc = 0;
  for (const h of hands) acc ^= evaluate(h); // échauffement (JIT)
  let reps = 0;
  const start = performance.now();
  while (performance.now() - start < 500) {
    for (const h of hands) acc ^= evaluate(h);
    reps++;
  }
  const perSecond = (reps * N) / ((performance.now() - start) / 1000);
  t.diagnostic(`evaluate(7 cartes) : ${(perSecond / 1e6).toFixed(1)} millions par seconde`);
  assert.ok(acc >= 0);
  assert.ok(perSecond >= 2_000_000, `trop lent : ${Math.round(perSecond)} évaluations/s`);
});
