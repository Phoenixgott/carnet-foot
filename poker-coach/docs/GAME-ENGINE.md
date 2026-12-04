# Moteur de partie, bots et coach — « Table d'entraînement »

Logique pure (sans DOM) pour jouer au Texas Hold'em No Limit contre l'ordinateur, avec des **jetons
fictifs** (aucun argent). Propriétaire : agent L1. Fichiers :

| Fichier | Rôle |
|---|---|
| `src/core/game.ts` | Moteur : table, mains, enchères, pots, abattage, historique, sauvegarde |
| `src/core/bots.ts` | Adversaires ordinateur (5 styles), situation préflop, équité rapide |
| `src/core/coach.ts` | Retour pédagogique sur les décisions du héros et récapitulatif de main |
| `tests/{game,bots,coach}.test.ts` | 34 tests (dont 10 000 mains simulées entre bots) |

Rappel produit : la table d'entraînement sert à s'exercer **hors des vraies parties**. Le coach
analyse des décisions prises contre l'ordinateur ; il ne doit jamais être présenté comme une aide
pendant une partie en ligne.

---

## 1. Principes

- **État immuable et sérialisable** : `GameState` est un objet JSON simple. Chaque fonction
  (`startHand`, `applyAction`, `rebuy`…) renvoie un **nouvel** état sans modifier l'ancien.
  On peut donc garder l'état « avant » pour le coach, annuler, ou sauvegarder à tout moment.
- **Jetons entiers** partout. `totalChips(s)` (tapis + jetons engagés) est constant pendant une main.
- **Hasard** : seulement au mélange du paquet dans `startHand`. Passer `makeRng(graine)` pour un
  résultat reproductible ; sans rng, un générateur interne dont l'état est dans `s.rngState`
  (donc une partie sauvegardée puis rechargée continue à l'identique).
- **Montants « à »** : pour `bet` et `raise`, `amount` = mise **totale** du joueur sur la rue après
  l'action (« relancer à 600 »), pas le supplément.
- **Les bots ne trichent pas** : ils décident à partir d'une vue publique (leurs cartes, le tableau,
  les mises, l'historique). Test à l'appui : changer les cartes adverses ne change pas leur décision.
- **Cartes cachées** : `s.seats[i].hole` contient les cartes de TOUS les joueurs. L'écran doit
  utiliser `visibleCards(s, seat)` pour n'afficher que celles du héros et celles montrées à l'abattage.

---

## 2. Types principaux (`game.ts`)

```ts
type Street = "preflop" | "flop" | "turn" | "river";
type ActionType = "fold" | "check" | "call" | "bet" | "raise" | "allin";
interface Action { type: ActionType; amount?: number }   // amount : bet/raise seulement (montant total « à »)
type BotStyle = "prudent" | "requin" | "fou" | "station" | "debutant";

interface PlayerSetup { name: string; stack?: number; isHero?: boolean; style?: BotStyle; avatar?: string }

interface TableConfig {
  players: PlayerSetup[];      // 2 à 6, dans l'ordre des sièges (sens des aiguilles d'une montre)
  smallBlind: number; bigBlind: number;
  ante?: number;               // défaut 0
  startingStack: number;       // tapis par défaut et montant des recharges
  rechargeHero?: boolean;      // héros rechargé automatiquement s'il n'a plus de jetons au début d'une main
  rechargeBots?: boolean;      // idem pour les bots (la table ne se vide jamais)
  firstButton?: number;        // siège du bouton à la 1re main (défaut 0)
  seed?: number;               // graine du générateur interne
}
```

### `GameState` (lecture seule pour l'écran)

| Champ | Sens |
|---|---|
| `phase` | `"attente"` (aucune main jouée), `"enCours"`, `"finie"` (résultat dans `result`) |
| `handNumber` | numéro de la main (0 avant la première) |
| `seats: SeatState[]` | un par siège (voir ci-dessous) |
| `button`, `sbSeat`, `bbSeat` | sièges du bouton et des blindes |
| `street`, `board` | rue en cours et cartes du tableau (0, 3, 4 ou 5) |
| `toAct` | siège qui doit parler (-1 si personne) — préférer `currentPlayer(s)` |
| `betToMatch`, `lastRaiseSize` | mise la plus haute de la rue, taille de la dernière relance complète |
| `history: ActionRecord[]` | historique de la main (voir §5) |
| `result: HandResult \| null` | résultat quand `phase === "finie"` |
| `runout` | vrai si le tableau a été complété automatiquement (joueurs à tapis) : l'écran peut révéler flop/turn/river l'un après l'autre |
| `deck`, `rngState`, `handStart` | interne (paquet restant, générateur, copie pour rejouer la main) — ne pas afficher |

`SeatState` : `seat`, `name`, `avatar`, `isHero`, `style`, `stack` (jetons devant le joueur),
`startStack` (tapis en début de main), `hole` (**ne pas afficher directement**), `inHand` (a reçu des
cartes), `folded`, `allIn`, `streetBet` (mise sur la rue, à afficher devant le joueur), `committed`
(total engagé dans la main), `eliminated`, `rebuys`, `rebuyChips`.

---

## 3. Fonctions (`game.ts`)

| Fonction | Rôle |
|---|---|
| `createTable(config): GameState` | crée la table (phase « attente »). Erreur en français si config invalide |
| `startHand(s, rng?, opts?): GameState` | nouvelle main : recharges, bouton suivant, antes, blindes, distribution. `opts.holes` / `opts.board` imposent des cartes (exercices, tests) |
| `currentPlayer(s): number` | siège qui doit parler, -1 si aucun |
| `legalActions(s): LegalActions \| null` | ce que le joueur qui parle peut faire |
| `validateAction(s, action): string \| null` | message d'erreur en français, ou null si valide |
| `applyAction(s, action): GameState` | applique l'action (lève l'erreur de `validateAction` si invalide) |
| `isHandOver(s)` | vrai si la main est finie (ou pas commencée) |
| `isGameOver(s)` | vrai si on ne peut plus jouer de main (moins de 2 joueurs avec des jetons, recharges comprises) |
| `potTotal(s)` | tous les jetons engagés dans la main (pot + mises de la rue) |
| `amountToCall(s, seat)` | jetons que `seat` doit ajouter pour suivre |
| `positionOf(s, seat): Position \| null` | « UTG », « HJ », « CO », « BTN », « SB », « BB » (tête-à-tête : BTN et BB) |
| `visibleCards(s, seat, viewer = héros): Card[] \| null` | cartes affichables ; null = dos de cartes (si `inHand && !folded`) |
| `historyByStreet(s)` | `{ preflop, flop, turn, river }` → lignes d'historique |
| `replayHand(s)` | pour chaque action volontaire : `{ before: état juste avant, record }` |
| `heroSeat(s)` | siège du héros (-1 si aucun) |
| `rebuy(s, seat, amount?)` | recharge manuelle entre deux mains (défaut : jusqu'à `startingStack`) |
| `totalChips(s)` | tapis + engagés (contrôle) |
| `serializeGame(s): string` / `deserializeGame(texte): GameState` | sauvegarde / reprise (erreur en français si texte invalide) |
| `formatChips(n)` | « 12 345 » (espace fine insécable), « −120 » |
| `STREET_NAMES_FR` | `{ preflop: "Préflop", flop: "Flop", turn: "Turn", river: "River" }` |

### `LegalActions`

```ts
interface LegalActions {
  seat: number;
  peutChecker: boolean;
  peutSuivre: boolean;
  montantPourSuivre: number;   // jetons à ajouter (limité au tapis : suivre peut être un tapis)
  peutRelancer: boolean;       // false si enchères non rouvertes (tapis incomplet), adversaires tous à tapis, ou pas assez de jetons
  typeRelance: "bet" | "raise";// libellé du bouton : « Miser » ou « Relancer »
  relanceMin: number;          // montant total minimal (0 si !peutRelancer) ; = relanceMax si le tapis ne suffit pas
  relanceMax: number;          // montant total maximal = tapis (0 si !peutRelancer)
  peutSeCoucher: boolean;      // toujours vrai (se coucher quand on peut checker est permis… mais le coach le signale)
  actions: ActionType[];       // ex. ["fold", "call", "raise", "allin"] ou ["fold", "check", "bet", "allin"]
  miseActuelle: number;        // mise du joueur sur la rue
  miseAPayer: number;          // mise la plus haute sur la rue
  pot: number;                 // pot total actuel
  tapis: number;
}
```

Pour un curseur de mise : bornes `relanceMin`…`relanceMax`, raccourcis 1/3, 1/2, 2/3, pot :
`miseAPayer + fraction × (pot + montantPourSuivre)` arrondi puis borné. Si le montant choisi vaut
`relanceMax`, envoyer `{ type: "allin" }` (ou `{ type: typeRelance, amount: relanceMax }`, équivalent).

### Règles appliquées (résumé)

- Bouton qui avance d'un joueur actif à chaque main (les éliminés sont sautés).
- Tête-à-tête : le bouton paie la petite blinde, parle en premier avant le flop, en dernier après.
- Relance minimale = taille de la dernière relance complète (au moins 1 BB). Mise minimale après le flop = 1 BB.
- Tapis incomplet : ne rouvre pas les enchères pour qui a déjà parlé (suivre ou se coucher seulement),
  sauf si plusieurs tapis incomplets cumulés valent une relance complète.
- Mise non suivie rendue (ligne `uncalled` dans l'historique), pots secondaires, partage avec jeton
  impair au premier gagnant après le bouton.
- Tous à tapis : flop, turn et river distribués automatiquement, `runout = true`.
- Grosse blinde à tapis pour moins d'une BB : à suivre = plus grosse mise réellement posée.
- À l'abattage, tous les joueurs encore en jeu montrent leurs cartes (pas de « muck »).

---

## 4. Résultat d'une main (`s.result`)

```ts
interface HandResult {
  handNumber: number;
  showdown: boolean;          // false = tout le monde s'est couché
  board: Card[];
  pots: PotResult[];          // [{ label: "Pot principal" | "Pot secondaire" | "Pot", amount, eligible, winners, shares, handLabel }]
  won: number[];              // jetons reçus par siège
  net: number[];              // gain net de la main par siège (tapis final − tapis de départ)
  winners: number[];
  shown: ShownHand[];         // [{ seat, cards, score, label: "Couleur hauteur roi", best5 }]
  summary: string[];          // ["Tu gagnes 1 200 avec paire d'as.", "Bob n'a plus de jetons."]
}
```

`best5` permet de surligner les 5 cartes gagnantes. `summary` est prêt à afficher.

---

## 5. Historique (`s.history`)

```ts
interface ActionRecord {
  seq: number; street: Street;
  seat: number;               // -1 pour une donne (kind "deal")
  kind: "ante" | "sb" | "bb" | "fold" | "check" | "call" | "bet" | "raise" | "uncalled" | "deal";
  action?: Action;            // action envoyée (absente pour blindes, antes, remboursements, donnes)
  amount: number;             // jetons ajoutés (ou rendus pour "uncalled")
  toAmount: number;           // mise totale du joueur sur la rue après l'action
  allIn: boolean; incomplete: boolean;
  potAfter: number;
  cards?: Card[];             // pour "deal"
  text: string;               // « Bob relance à 600 », « Tu suis 200 », « Flop : A♠ 7♦ 2♣ »
}
```

Les textes utilisent le **tutoiement pour le héros** (« Tu relances à 60 ») et le nom pour les bots.
Un `allin` est enregistré comme `call`, `bet` ou `raise` avec `allIn: true` (« Bob fait tapis (relance à 800) »).
Pour afficher la dernière action de chaque joueur (bulle au-dessus du siège) : dernière ligne de
`history` avec ce `seat` sur la rue en cours.

---

## 6. Bots (`bots.ts`)

```ts
BOT_PROFILES: Record<BotStyle, { id, nom, avatar, description, conseil }>
BOT_STYLES = ["prudent", "requin", "fou", "station", "debutant"]
tableWithBots(heroName, styles, stack?): PlayerSetup[]    // héros au siège 0 + un bot par style
decideBot(s, seat, style?, rng?): Action                  // toujours une action légale (style par défaut : celui du siège)
botView(s, seat): BotView                                 // vue publique utilisée par la décision
preflopSituation(s, seat): PreflopSituation               // { type, heroPos, raiserPos, chartId, label, … }
estimateEquity(hole, board, opponents, iterations?, rng?) // Monte-Carlo rapide (0..1)
HAND_PERCENTILE, chartById(id), chartFrequencies(cell)
```

| Style | Nom / avatar | Jeu | Mesures (5 000 mains à 6) |
|---|---|---|---|
| `prudent` | Prudent 🐢 | serré-passif | joue ~9 % des mains, relance ~5 %, agressivité 1,3 |
| `requin` | Requin 🦈 | serré-agressif, suit PREFLOP_CHARTS (cash 6-max) | ~20 % / ~16 %, agressivité 3 |
| `fou` | Fou furieux 🤪 | large-agressif, bluffe souvent | ~44 % / ~39 %, agressivité 5 |
| `station` | Station 📞 | suit beaucoup, ne relance presque jamais | ~42 % / ~2 %, agressivité 0,2 |
| `debutant` | Débutant 🐣 | trop de mains, mises bizarres (min-relances, sur-mises, tapis) | ~56 % / ~10 %, agressivité 1,1 |

(« agressivité » = (mises + relances) / suivis après le flop.)
`BOT_PROFILES[style].conseil` donne une phrase pour jouer contre ce style (écran de présentation des adversaires).
Une décision prend ~0,03 ms en moyenne (< 10 ms au pire) : l'écran doit ajouter un **délai
artificiel** (600 à 1 200 ms) pour qu'on voie les bots « réfléchir ».

---

## 7. Coach (`coach.ts`)

```ts
type Verdict = "bien" | "discutable" | "erreur";
interface CoachReview {
  verdict: Verdict;
  message: string;     // court : « Bon couché : tu n'avais pas les cotes. »
  detail: string;      // 1 à 3 phrases (tableau utilisé, équité estimée, cotes du pot…)
  street: Street; action: Action;
  chartId: string | null;   // tableau préflop utilisé (lien possible vers #/charts/<id>)
  equity?: number; needed?: number;   // après le flop : équité estimée, équité nécessaire pour suivre
}
reviewHeroAction(stateAvant, action, opts?): CoachReview   // à appeler AVANT applyAction ; lève l'erreur si action illégale
reviewHand(etatFinal, seat = héros): HandReview
interface HandReview {
  titre: string;        // « Main gagnée : +340 » / « Main perdue : −120 » / « Main à zéro »
  resume: string;       // « Tu avais A♠ R♦ en BTN. À l'abattage, tu montres paire d'as. Tu remportes 340 jetons. »
  conseils: string[];   // 1 à 3, erreurs d'abord : « Flop : Tu suis sans les cotes. »
  net: number;
  decisions: { record: ActionRecord; review: CoachReview }[];
  bilan: { bien: number; discutable: number; erreur: number };
}
atStreet(street)       // « au flop », « au turn », « à la river »
```

- Préflop : tableau selon la situation (ouverture `cash6-rfi-*`, défense de BB `cash6-bb-vs-*`,
  face à une relance `cash6-hj-vs-utg`…, face à un 3-bet `cash6-*-vs-3bet`). Sans tableau :
  message « Pas de tableau pour cette situation… » + repère simple. Taille de relance commentée.
- Après le flop : équité estimée (contre des mains au hasard, corrigée face à une mise) vs cotes du pot.
  Alerte si on jette une main très forte, si on suit sans les cotes, si on checke une main forte.
- `reviewHand` rejoue la main (`replayHand`) : pas besoin de stocker les revues pendant la partie.
- Couleurs conseillées : bien = `var(--good)`, discutable = `var(--warn)`, erreur = `var(--bad)`.
- Coût : ~1 ms par décision analysée (3 000 tirages).

---

## 8. Boucle de jeu (héros + bots)

```ts
import { makeRng } from "../core/cards";
import { type Action, type GameState, applyAction, createTable, currentPlayer, heroSeat, isGameOver,
         isHandOver, legalActions, serializeGame, startHand } from "../core/game";
import { decideBot, tableWithBots } from "../core/bots";
import { reviewHand, reviewHeroAction } from "../core/coach";
import { save } from "../data/storage";

let s: GameState = createTable({
  players: tableWithBots("Toi", ["requin", "station", "fou", "prudent", "debutant"]),
  smallBlind: 1, bigBlind: 2, startingStack: 200, rechargeHero: true, rechargeBots: true,
});
const botRng = makeRng(Date.now() >>> 0);

function nouvelleMain() {
  if (isGameOver(s)) return afficherFinDePartie();
  s = startHand(s);
  avancer();
}

/** Fait jouer les bots (avec un délai) jusqu'au tour du héros ou la fin de la main. */
function avancer() {
  render(s);
  save("table.partie", serializeGame(s));
  if (isHandOver(s)) {
    afficherResultat(s.result!, reviewHand(s));   // bouton « Main suivante » → nouvelleMain()
    return;
  }
  const seat = currentPlayer(s);
  if (seat === heroSeat(s)) {
    afficherBoutons(legalActions(s)!);            // Se coucher / Checker|Suivre X / Miser|Relancer (curseur) / Tapis
    return;
  }
  setTimeout(() => {
    s = applyAction(s, decideBot(s, seat, undefined, botRng));
    avancer();
  }, 800);
}

/** Appelé par les boutons du héros. */
function jouerHeros(action: Action) {
  try {
    const avis = reviewHeroAction(s, action);   // optionnel : mode « coach en direct » de la table d'entraînement
    s = applyAction(s, action);
    afficherAvis(avis);
  } catch (e) {
    toast((e as Error).message);                // message d'erreur déjà en français
    return;
  }
  avancer();
}
```

Remarques pour l'écran :
- Le `setTimeout` doit être annulé dans la fonction de nettoyage de `render` (changement d'écran).
- Si `s.runout` est vrai à la fin, révéler le tableau carte par carte (lignes `deal` de l'historique).
- Afficher pour chaque siège : avatar, nom, `stack`, `streetBet` (jetons devant lui), badge de position
  (`positionOf`), bouton « D » sur `s.button`, cartes via `visibleCards` (dos si `inHand && !folded`).
- Pot affiché : `potTotal(s)` (ou `potTotal(s) − somme des streetBet` pour le pot « au centre »).

---

## 9. Sauvegarde

```ts
save("table.partie", serializeGame(s));                // à chaque action
const texte = load<string | null>("table.partie", null);
if (texte) { try { s = deserializeGame(texte); avancer(); } catch { /* sauvegarde corrompue : nouvelle partie */ } }
```

Taille typique : 5 à 15 Ko (la copie `handStart` sert à `replayHand` / `reviewHand`).
Une main interrompue reprend exactement où elle en était (même paquet, même générateur).

---

## 10. Exercices à cartes imposées

```ts
const s0 = startHand(table, undefined, {
  holes: { 0: parseCards("AsKs") },            // cartes du héros (siège 0)
  board: parseCards("Qs 7s 2d 9c 3h"),         // flop, turn, river dans cet ordre
});
```

Les autres cartes sont mélangées normalement. Pratique pour des situations d'entraînement scénarisées.
