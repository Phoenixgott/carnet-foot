/**
 * Tableaux préflop — propriétaire : agent B (ranges).
 *
 * Ranges inspirées des solveurs (cash 6 joueurs 100 BB avec commission, tournoi 9 joueurs avec antes),
 * simplifiées pour être mémorisées : des blocs réguliers (« A2s+ », « K9s+ »), peu de fréquences mixtes.
 * Chaque range est écrite en notation standard puis convertie par chartHands() (src/core/ranges.ts).
 * Toute main absente d'un tableau = passer (se coucher).
 *
 * Couleurs communes à tous les tableaux :
 *   rouge  = relancer / sur-relancer (3-bet)
 *   vert   = suivre (payer)
 *   violet = re-relancer (4-bet) ou main premium
 *   jaune  = compléter la petite blinde (limp)
 */
import type { ChartAction, PreflopChart } from "../core/types";
import { chartHands } from "../core/ranges";

/* ------------------------------------------------------------------ */
/* Légendes partagées                                                  */
/* ------------------------------------------------------------------ */

export const CHART_COLORS = {
  red: "#d64545",
  green: "#3fa66b",
  purple: "#8e5bd6",
  yellow: "#e0b23a",
} as const;

const RAISE: ChartAction = { key: "raise", label: "Relancer", color: CHART_COLORS.red };
const PREMIUM: ChartAction = { key: "premium", label: "Relancer, même après une relance (premium)", color: CHART_COLORS.purple };
const LIMP: ChartAction = { key: "limp", label: "Compléter (limp)", color: CHART_COLORS.yellow };
const CALL: ChartAction = { key: "call", label: "Suivre", color: CHART_COLORS.green };
const THREE_BET: ChartAction = { key: "3bet", label: "Sur-relancer (3-bet)", color: CHART_COLORS.red };
const FOUR_BET: ChartAction = { key: "4bet", label: "Re-relancer (4-bet)", color: CHART_COLORS.purple };

/* ------------------------------------------------------------------ */
/* Groupes                                                             */
/* ------------------------------------------------------------------ */

export const CHART_GROUPS = {
  beginner: "Pour débuter · Plan simple",
  cashOpen: "Cash 6 joueurs · 100 BB · Ouvrir",
  cashBB: "Cash 6 joueurs · 100 BB · Grosse blinde",
  cashVsRaise: "Cash 6 joueurs · 100 BB · Face à une relance",
  cashVs3bet: "Cash 6 joueurs · 100 BB · Face à un 3-bet",
  mttOpen: "Tournoi · 9 joueurs · 25-40 BB · Ouvrir",
} as const;

/** Les mains premium du plan simple : AA, KK, QQ, AK. */
const BEGINNER_PREMIUM = "QQ+, AKs, AKo";

/* ------------------------------------------------------------------ */
/* Tableaux                                                            */
/* ------------------------------------------------------------------ */

export const PREFLOP_CHARTS: PreflopChart[] = [
  /* ---------------- Pour débuter · Plan simple ---------------- */
  {
    id: "debut-tot",
    group: CHART_GROUPS.beginner,
    title: "Début de parole (UTG, UTG+1, UTG+2)",
    hero: "UTG",
    description:
      "Beaucoup de joueurs parlent après toi : ne joue que des mains fortes, et relance toujours plutôt que de suivre. " +
      "En violet, les mains premium (AA, KK, QQ, AK) : si quelqu'un a déjà relancé, sur-relance avec elles et passe le reste. " +
      "Contre des joueurs qui paient tout, relance un peu plus gros et mise tes bonnes mains au flop.",
    sizing: "Relance à 3 BB (+1 BB par joueur qui a limpé)",
    actions: [RAISE, PREMIUM],
    hands: chartHands({
      premium: BEGINNER_PREMIUM,
      raise: "JJ-77, AQs-ATs, KQs-KJs, QJs, AQo",
    }),
  },
  {
    id: "debut-milieu",
    group: CHART_GROUPS.beginner,
    title: "Milieu de parole (LJ, HJ)",
    hero: "HJ",
    description:
      "Moins de joueurs derrière toi : tu peux ajouter les petites paires et plus de figures. " +
      "Si quelqu'un a déjà relancé, joue seulement le violet (sur-relance). " +
      "Les petites paires servent à toucher un brelan : si le flop ne t'aide pas, n'insiste pas.",
    sizing: "Relance à 3 BB (+1 BB par joueur qui a limpé)",
    actions: [RAISE, PREMIUM],
    hands: chartHands({
      premium: BEGINNER_PREMIUM,
      raise: "JJ-55, AQs-A9s, KQs-KTs, QJs-QTs, JTs, AQo-AJo, KQo",
    }),
  },
  {
    id: "debut-tard",
    group: CHART_GROUPS.beginner,
    title: "Fin de parole (CO, BTN) et blindes",
    hero: "BTN",
    description:
      "Tu parleras en dernier après le flop : c'est la meilleure place, ouvre environ une main sur cinq. " +
      "Des blindes, utilise ce tableau seulement si tout le monde a passé avant toi. " +
      "Si quelqu'un a déjà relancé, reviens au violet : sur-relance tes mains premium, passe le reste.",
    sizing: "Relance à 2,5 à 3 BB (+1 BB par joueur qui a limpé)",
    actions: [RAISE, PREMIUM],
    hands: chartHands({
      premium: BEGINNER_PREMIUM,
      raise: "JJ-22, AQs-A2s, KQs-K9s, QJs-Q9s, JTs-J9s, T9s, 98s, 87s, 76s, AQo-ATo, KQo-KJo, QJo",
    }),
  },

  /* ---------------- Cash 6 joueurs · 100 BB · Ouvrir ---------------- */
  {
    id: "cash6-rfi-utg",
    group: CHART_GROUPS.cashOpen,
    title: "UTG — premier à parler",
    hero: "UTG",
    description:
      "Cinq joueurs parlent après toi : ouvre environ 17 % des mains, surtout des paires, des As assortis et des grosses figures. " +
      "Pas de limp : relance ou passe. " +
      "Contre des joueurs récréatifs qui paient trop, tu peux passer A2s-A5s, T9s et 98s et relancer à 3 BB.",
    sizing: "Relance à 2,5 BB (+1 BB par joueur qui a limpé)",
    actions: [RAISE],
    hands: chartHands({
      raise: "22+, A2s+, K9s+, QTs+, JTs, T9s, 98s, ATo+, KQo",
    }),
  },
  {
    id: "cash6-rfi-hj",
    group: CHART_GROUPS.cashOpen,
    title: "HJ — hijack",
    hero: "HJ",
    description:
      "Quatre joueurs derrière toi : tu ajoutes quelques mains assorties (K8s, Q9s, J9s, 87s, 76s) et KJo, QJo. " +
      "Les connecteurs assortis gagnent de gros pots quand ils touchent une quinte ou une couleur. " +
      "Relance ou passe, jamais de limp.",
    sizing: "Relance à 2,5 BB (+1 BB par joueur qui a limpé)",
    actions: [RAISE],
    hands: chartHands({
      raise: "22+, A2s+, K8s+, Q9s+, J9s+, T9s, 98s, 87s, 76s, ATo+, KJo+, QJo",
    }),
  },
  {
    id: "cash6-rfi-co",
    group: CHART_GROUPS.cashOpen,
    title: "CO — cutoff",
    hero: "CO",
    description:
      "Il ne reste que le bouton et les blindes : ouvre un peu plus d'une main sur quatre. " +
      "Tu ajoutes les As dépareillés à partir de A8o, les figures dépareillées et beaucoup de mains assorties. " +
      "Si le bouton sur-relance souvent, garde les mains les plus faibles pour d'autres tables.",
    sizing: "Relance à 2,5 BB (+1 BB par joueur qui a limpé)",
    actions: [RAISE],
    hands: chartHands({
      raise: "22+, A2s+, K6s+, Q8s+, J8s+, T8s+, 97s+, 86s+, 75s+, 65s, 54s, A8o+, KTo+, QTo+, JTo",
    }),
  },
  {
    id: "cash6-rfi-btn",
    group: CHART_GROUPS.cashOpen,
    title: "BTN — bouton",
    hero: "BTN",
    description:
      "La meilleure place : tu parles en dernier à chaque tour après le flop. Ouvre environ 43 % des mains, dont tous les As et les rois assortis. " +
      "Contre des blindes qui passent trop souvent, relance encore plus large ; contre des blindes qui défendent tout, serre un peu.",
    sizing: "Relance à 2,5 BB (+1 BB par joueur qui a limpé)",
    actions: [RAISE],
    hands: chartHands({
      raise: "22+, A2s+, K2s+, Q4s+, J6s+, T6s+, 96s+, 85s+, 74s+, 64s+, 53s+, 43s, A2o+, K8o+, Q9o+, J9o+, T9o",
    }),
  },
  {
    id: "cash6-rfi-sb",
    group: CHART_GROUPS.cashOpen,
    title: "SB — petite blinde (tout le monde a passé)",
    hero: "SB",
    description:
      "Il ne reste que la grosse blinde, mais tu joueras hors de position. Relance (rouge) tes mains fortes, complète (jaune) les mains moyennes pour voir un flop pas cher, passe le reste. " +
      "Si la grosse blinde relance souvent après ton limp, joue plutôt relance ou passe : rouge, plus les paires et les mains assorties du jaune.",
    sizing: "Relance à 3 BB · limp = compléter à 1 BB",
    actions: [RAISE, LIMP],
    hands: chartHands({
      raise: "66+, A7s+, A5s-A4s, K9s+, QTs+, JTs, A9o+, KTo+, QJo",
      limp:
        "55-22, A6s, A3s-A2s, K8s-K2s, Q9s-Q4s, J9s-J6s, T9s-T6s, 96s+, 85s+, 74s+, 64s+, 53s+, 43s, " +
        "A8o-A2o, K9o-K7o, QTo-Q8o, JTo-J8o, T8o+, 98o, 87o",
    }),
  },

  /* ---------------- Cash 6 joueurs · 100 BB · Grosse blinde ---------------- */
  {
    id: "cash6-bb-vs-utg",
    group: CHART_GROUPS.cashBB,
    title: "BB face à une relance de UTG",
    hero: "BB",
    villain: "UTG",
    description:
      "UTG a une range forte : défends surtout avec des paires et des mains assorties, qui jouent bien même hors de position. " +
      "Sur-relance seulement QQ+, AK, AQs et A5s-A4s (bluff : l'As bloque ses meilleures mains). " +
      "Contre un joueur récréatif qui relance gros (4 BB ou plus), passe les mains dépareillées les plus faibles.",
    sizing: "3-bet à 11-12 BB (environ 4,5 fois la relance)",
    actions: [THREE_BET, CALL],
    hands: chartHands({
      "3bet": "QQ+, AQs+, AKo, A5s-A4s",
      call: "JJ-22, AJs-A6s, A3s-A2s, KQs-K6s, Q8s+, J8s+, T8s+, 97s+, 86s+, 75s+, 64s+, 54s, AQo-ATo, KQo-KTo, QJo, JTo",
    }),
  },
  {
    id: "cash6-bb-vs-hj",
    group: CHART_GROUPS.cashBB,
    title: "BB face à une relance de HJ",
    hero: "BB",
    villain: "HJ",
    description:
      "Tu as déjà payé 1 BB : il te faut peu d'équité pour suivre une relance à 2,5 BB. " +
      "Défends beaucoup de mains assorties et sur-relance un peu plus que contre UTG (AJs, KQs en plus). " +
      "Après le flop, joue simple : continue quand tu touches une paire correcte ou un bon tirage.",
    sizing: "3-bet à 11-12 BB (environ 4,5 fois la relance)",
    actions: [THREE_BET, CALL],
    hands: chartHands({
      "3bet": "QQ+, AJs+, KQs, AKo, A5s-A4s",
      call:
        "JJ-22, ATs-A6s, A3s-A2s, KJs-K5s, Q8s+, J8s+, T7s+, 97s+, 86s+, 75s+, 64s+, 53s+, " +
        "AQo-A9o, KQo-KTo, QTo+, JTo",
    }),
  },
  {
    id: "cash6-bb-vs-co",
    group: CHART_GROUPS.cashBB,
    title: "BB face à une relance de CO",
    hero: "BB",
    villain: "CO",
    description:
      "Le cutoff ouvre plus large : défends environ une main sur trois. " +
      "Sur-relance pour la valeur (TT+, AQ+, ATs+, KJs+) et avec les petits As assortis en bluff. " +
      "Contre un joueur qui ouvre trop et paie trop, sur-relance plus pour la valeur et bluffe moins.",
    sizing: "3-bet à 11-12 BB (environ 4,5 fois la relance)",
    actions: [THREE_BET, CALL],
    hands: chartHands({
      "3bet": "TT+, ATs+, KJs+, QJs, AQo+, A5s-A2s",
      call:
        "99-22, A9s-A6s, KTs-K2s, QTs-Q5s, J7s+, T7s+, 96s+, 85s+, 74s+, 63s+, 53s+, 43s, " +
        "AJo-A8o, KQo-KTo, QTo+, JTo, T9o",
    }),
  },
  {
    id: "cash6-bb-vs-btn",
    group: CHART_GROUPS.cashBB,
    title: "BB face à une relance du bouton",
    hero: "BB",
    villain: "BTN",
    description:
      "Le bouton relance très large pour voler les blindes : défends environ la moitié de tes mains. " +
      "Tu paies 1,5 BB pour un pot de 5,5 BB, donc même des mains moyennes ont assez d'équité. " +
      "Contre un bouton récréatif qui ouvre peu, défends moins large et sur-relance surtout tes mains fortes.",
    sizing: "3-bet à 11-12 BB (environ 4,5 fois la relance)",
    actions: [THREE_BET, CALL],
    hands: chartHands({
      "3bet": "TT+, ATs+, KTs+, QTs+, JTs, AJo+, KQo, A5s-A2s",
      call:
        "99-22, A9s-A6s, K9s-K2s, Q9s-Q2s, J9s-J4s, T9s-T6s, 95s+, 85s+, 74s+, 63s+, 52s+, 43s, " +
        "ATo-A2o, KJo-K5o, QJo-Q8o, JTo-J8o, T8o+, 97o+, 87o",
    }),
  },
  {
    id: "cash6-bb-vs-sb",
    group: CHART_GROUPS.cashBB,
    title: "BB face à une relance de la petite blinde",
    hero: "BB",
    villain: "SB",
    description:
      "Tu as la position sur la petite blinde pour tout le reste du coup : défends large et sur-relance souvent. " +
      "La plupart des joueurs relancent très large de la SB, alors tes mains moyennes sont souvent devant. " +
      "Si la SB ne relance qu'avec de grosses mains (joueur prudent), sur-relance seulement 99+, AQ+ et AJs+.",
    sizing: "3-bet à 9-10 BB (3 fois la relance : tu as la position)",
    actions: [THREE_BET, CALL],
    hands: chartHands({
      "3bet": "88+, A9s+, A5s-A4s, KTs+, QTs+, JTs, ATo+, KJo+",
      call:
        "77-22, A8s-A6s, A3s-A2s, K9s-K2s, Q9s-Q2s, J9s-J4s, T9s-T5s, 95s+, 84s+, 74s+, 63s+, 52s+, 42s+, " +
        "A9o-A2o, KTo-K4o, QJo-Q7o, JTo-J7o, T7o+, 97o+, 86o+, 76o",
    }),
  },

  /* ---------------- Cash 6 joueurs · 100 BB · Face à une relance ---------------- */
  {
    id: "cash6-hj-vs-utg",
    group: CHART_GROUPS.cashVsRaise,
    title: "HJ face à une relance de UTG",
    hero: "HJ",
    villain: "UTG",
    description:
      "UTG est fort et quatre joueurs parlent encore derrière toi : joue serré. " +
      "Sur-relance QQ+, AK, AQs (et A5s-A4s en bluff) ; suis avec les paires moyennes et les belles mains assorties. " +
      "Si un joueur derrière sur-relance après ton suivi, passe tout sauf tes très bonnes mains.",
    sizing: "3-bet à 7,5 BB (3 fois la relance)",
    actions: [THREE_BET, CALL],
    hands: chartHands({
      "3bet": "QQ+, AQs+, AKo, A5s-A4s",
      call: "JJ-77, AJs-ATs, KQs-KJs, QJs, JTs",
    }),
  },
  {
    id: "cash6-co-vs-hj",
    group: CHART_GROUPS.cashVsRaise,
    title: "CO face à une relance de HJ",
    hero: "CO",
    villain: "HJ",
    description:
      "Tu as la position sur le HJ, mais le bouton et les blindes peuvent encore jouer. " +
      "Préfère sur-relancer : tu gagnes souvent le pot tout de suite et tu évites d'être pris en sandwich. " +
      "Suis seulement avec les paires moyennes et les mains assorties qui jouent bien.",
    sizing: "3-bet à 7,5 BB (3 fois la relance)",
    actions: [THREE_BET, CALL],
    hands: chartHands({
      "3bet": "JJ+, AJs+, KQs, AQo+, A5s-A4s",
      call: "TT-66, ATs, KJs, QJs, JTs, T9s",
    }),
  },
  {
    id: "cash6-btn-vs-co",
    group: CHART_GROUPS.cashVsRaise,
    title: "BTN face à une relance de CO",
    hero: "BTN",
    villain: "CO",
    description:
      "Le cutoff ouvre large et tu auras la position : c'est le meilleur moment pour jouer. " +
      "Sur-relance TT+, AQ+, les As assortis forts et quelques bluffs (A5s-A4s) ; suis avec les paires et les mains assorties. " +
      "Contre un joueur récréatif qui paie trop les 3-bets, sur-relance plus pour la valeur (99, AJo, KQo) et ne bluffe pas.",
    sizing: "3-bet à 7,5 BB (3 fois la relance)",
    actions: [THREE_BET, CALL],
    hands: chartHands({
      "3bet": "TT+, ATs+, KJs+, QJs, AQo+, A5s-A4s",
      call: "99-22, A9s-A6s, KTs-K9s, QTs-Q9s, JTs-J9s, T9s, 98s, 87s, 76s, 65s, AJo, KQo",
    }),
  },
  {
    id: "cash6-btn-vs-utg",
    group: CHART_GROUPS.cashVsRaise,
    title: "BTN face à une relance de UTG",
    hero: "BTN",
    villain: "UTG",
    description:
      "UTG a une range forte : sur-relance seulement QQ+, AK, AQs et un petit bluff A5s-A4s. " +
      "Avec la position, tu peux suivre les petites paires pour toucher un brelan (une fois sur huit) et gagner un gros pot. " +
      "Les mains dépareillées comme AJo ou KQo sont souvent dominées : passe-les.",
    sizing: "3-bet à 7,5 BB (3 fois la relance)",
    actions: [THREE_BET, CALL],
    hands: chartHands({
      "3bet": "QQ+, AQs+, AKo, A5s-A4s",
      call: "JJ-22, AJs-ATs, KQs-KTs, QJs-QTs, JTs, T9s, 98s, 87s, AQo",
    }),
  },
  {
    id: "cash6-sb-vs-btn",
    group: CHART_GROUPS.cashVsRaise,
    title: "SB face à une relance du bouton",
    hero: "SB",
    villain: "BTN",
    description:
      "Hors de position et avec la grosse blinde derrière toi, suivre est rarement rentable : sur-relance ou passe. " +
      "Le bouton ouvre très large, donc des mains comme 77, A7s, KQo ou T9s sont assez bonnes pour sur-relancer. " +
      "Contre un bouton qui ouvre peu, garde seulement 99+, AJs+, AQo+ et KQs.",
    sizing: "3-bet à 11-12 BB (4 à 4,5 fois la relance)",
    actions: [THREE_BET],
    hands: chartHands({
      "3bet": "77+, A7s+, A5s-A3s, K9s+, QTs+, JTs, T9s, AJo+, KQo",
    }),
  },

  /* ---------------- Cash 6 joueurs · 100 BB · Face à un 3-bet ---------------- */
  {
    id: "cash6-utg-vs-3bet",
    group: CHART_GROUPS.cashVs3bet,
    title: "Tu as ouvert UTG et on te sur-relance",
    hero: "UTG",
    description:
      "Tu joueras souvent hors de position : continue avec environ 40 % de ta range d'ouverture. " +
      "Re-relance KK+, AKs, et A5s en bluff ; suis avec les paires et les belles mains assorties. " +
      "Contre un joueur prudent qui sur-relance rarement, ne bluffe pas avec A5s et passe aussi JTs et QJs.",
    sizing: "4-bet à environ 2,5 fois le 3-bet (22-25 BB)",
    actions: [FOUR_BET, CALL],
    hands: chartHands({
      "4bet": "KK+, AKs, A5s",
      call: "QQ-88, AKo, AQs-ATs, KQs-KJs, QJs, JTs",
    }),
  },
  {
    id: "cash6-co-vs-3bet",
    group: CHART_GROUPS.cashVs3bet,
    title: "Tu as ouvert CO et le bouton te sur-relance",
    hero: "CO",
    villain: "BTN",
    description:
      "Le bouton sur-relance plus large qu'UTG ou HJ, mais tu seras hors de position : continue environ une main sur trois. " +
      "Re-relance QQ+, AK et A5s-A4s ; suis avec les paires moyennes et les mains assorties fortes. " +
      "Passe les mains dépareillées faibles comme KJo ou ATo, même si elles semblent belles.",
    sizing: "4-bet à environ 2,5 fois le 3-bet (20-24 BB)",
    actions: [FOUR_BET, CALL],
    hands: chartHands({
      "4bet": "QQ+, AKs, AKo, A5s-A4s",
      call: "JJ-77, AQs-ATs, KQs-KTs, QJs-QTs, JTs, T9s, 98s, AQo",
    }),
  },
  {
    id: "cash6-btn-vs-3bet",
    group: CHART_GROUPS.cashVs3bet,
    title: "Tu as ouvert BTN et une blinde te sur-relance",
    hero: "BTN",
    villain: "BB",
    description:
      "Les blindes sur-relancent large contre le bouton et tu auras la position : défends plus qu'ailleurs. " +
      "Re-relance QQ+, AK et A5s-A4s ; suis avec les paires, les As assortis et les connecteurs assortis. " +
      "Contre un joueur récréatif qui ne sur-relance qu'avec des monstres, passe tout sauf QQ+, AK et les paires (pour le brelan).",
    sizing: "4-bet à environ 2,2 fois le 3-bet (24-26 BB)",
    actions: [FOUR_BET, CALL],
    hands: chartHands({
      "4bet": "QQ+, AKs, AKo, A5s-A4s",
      call: "JJ-55, AQs-A6s, KQs-K9s, QJs-Q9s, JTs-J9s, T9s, 98s, 87s, 76s, 65s, AQo-AJo, KQo",
    }),
  },

  /* ---------------- Tournoi · 9 joueurs · 25-40 BB · Ouvrir ---------------- */
  {
    id: "mtt9-rfi-utg",
    group: CHART_GROUPS.mttOpen,
    title: "UTG — premier à parler",
    hero: "UTG",
    description:
      "Huit joueurs derrière toi : ouvre environ 13 % des mains. " +
      "Avec 25 à 40 BB, les mains qui font des grosses paires (AJ, KQ, paires moyennes) valent plus que les petits connecteurs. " +
      "Près de la bulle (juste avant les places payées), serre-toi encore un peu.",
    sizing: "Relance à 2,2 BB (2 BB sous 30 BB de tapis)",
    actions: [RAISE],
    hands: chartHands({
      raise: "44+, A8s+, A5s-A4s, KTs+, QTs+, JTs, AJo+, KQo",
    }),
  },
  {
    id: "mtt9-rfi-utg1",
    group: CHART_GROUPS.mttOpen,
    title: "UTG+1 — deuxième à parler",
    hero: "UTG1",
    description:
      "Presque comme UTG : tu ajoutes 33, A3s, K9s et T9s. " +
      "Relance petit : les antes grossissent déjà le pot, inutile de risquer plus.",
    sizing: "Relance à 2,2 BB (2 BB sous 30 BB de tapis)",
    actions: [RAISE],
    hands: chartHands({
      raise: "33+, A8s+, A5s-A3s, K9s+, QTs+, JTs, T9s, AJo+, KQo",
    }),
  },
  {
    id: "mtt9-rfi-utg2",
    group: CHART_GROUPS.mttOpen,
    title: "UTG+2 — troisième à parler",
    hero: "UTG2",
    description:
      "Tu ajoutes 22 (donc toutes les paires), A7s, A2s, 98s et ATo. " +
      "À 8 joueurs, cette place n'existe pas : commence directement au tableau LJ après UTG+1.",
    sizing: "Relance à 2,2 BB (2 BB sous 30 BB de tapis)",
    actions: [RAISE],
    hands: chartHands({
      raise: "22+, A7s+, A5s-A2s, K9s+, QTs+, JTs, T9s, 98s, ATo+, KQo",
    }),
  },
  {
    id: "mtt9-rfi-lj",
    group: CHART_GROUPS.mttOpen,
    title: "LJ — lojack (milieu de parole)",
    hero: "LJ",
    description:
      "Milieu de parole : tous les As assortis, plus K8s, Q9s, J9s, 87s et KJo. " +
      "Contre des joueurs qui paient beaucoup, garde tes relances pour les mains qui font des paires fortes.",
    sizing: "Relance à 2,2 BB (2 BB sous 30 BB de tapis)",
    actions: [RAISE],
    hands: chartHands({
      raise: "22+, A2s+, K8s+, Q9s+, J9s+, T9s, 98s, 87s, ATo+, KJo+",
    }),
  },
  {
    id: "mtt9-rfi-hj",
    group: CHART_GROUPS.mttOpen,
    title: "HJ — hijack",
    hero: "HJ",
    description:
      "Plus que trois joueurs avant les blindes : ouvre environ 22 % des mains. " +
      "Tu ajoutes A9o, QJo, K7s, T8s et 76s.",
    sizing: "Relance à 2,2 BB (2 BB sous 30 BB de tapis)",
    actions: [RAISE],
    hands: chartHands({
      raise: "22+, A2s+, K7s+, Q9s+, J9s+, T8s+, 98s, 87s, 76s, A9o+, KJo+, QJo",
    }),
  },
  {
    id: "mtt9-rfi-co",
    group: CHART_GROUPS.mttOpen,
    title: "CO — cutoff",
    hero: "CO",
    description:
      "Avec les antes, voler les blindes rapporte gros : ouvre environ 29 % des mains. " +
      "Tu ajoutes les As dépareillés dès A7o, les figures dépareillées et beaucoup de mains assorties.",
    sizing: "Relance à 2,2 BB (2 BB sous 30 BB de tapis)",
    actions: [RAISE],
    hands: chartHands({
      raise: "22+, A2s+, K5s+, Q8s+, J8s+, T8s+, 97s+, 86s+, 75s+, 65s, 54s, A7o+, KTo+, QTo+, JTo",
    }),
  },
  {
    id: "mtt9-rfi-btn",
    group: CHART_GROUPS.mttOpen,
    title: "BTN — bouton",
    hero: "BTN",
    description:
      "La place idéale pour voler les blindes et les antes : ouvre près d'une main sur deux. " +
      "Si les blindes ont un petit tapis (moins de 15 BB), elles vont souvent faire tapis : ouvre un peu moins large.",
    sizing: "Relance à 2 BB",
    actions: [RAISE],
    hands: chartHands({
      raise: "22+, A2s+, K2s+, Q2s+, J5s+, T6s+, 96s+, 85s+, 74s+, 63s+, 53s+, 43s, A2o+, K7o+, Q9o+, J9o+, T8o+, 98o",
    }),
  },
  {
    id: "mtt9-rfi-sb",
    group: CHART_GROUPS.mttOpen,
    title: "SB — petite blinde (tout le monde a passé)",
    hero: "SB",
    description:
      "Avec les antes, le pot est déjà gros et compléter ne coûte que 0,5 BB : complète (jaune) beaucoup de mains moyennes, relance (rouge) les fortes. " +
      "Si la grosse blinde relance après ton limp, continue avec les paires, les As et les mains assorties ; passe le reste.",
    sizing: "Relance à 3 BB · limp = compléter à 1 BB",
    actions: [RAISE, LIMP],
    hands: chartHands({
      raise: "55+, A7s+, A5s-A4s, K9s+, QTs+, JTs, A9o+, KTo+, QJo",
      limp:
        "44-22, A6s, A3s-A2s, K8s-K2s, Q9s-Q2s, J9s-J4s, T9s-T5s, 95s+, 84s+, 74s+, 63s+, 52s+, 42s+, " +
        "A8o-A2o, K9o-K5o, QTo-Q7o, JTo-J7o, T7o+, 97o+, 86o+, 76o",
    }),
  },
];
