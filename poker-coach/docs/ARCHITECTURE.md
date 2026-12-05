# Poker Coach — architecture et répartition entre agents

Application Android (APK) **hors ligne** d'entraînement au poker Texas Hold'em No Limit, en français.
Web app TypeScript sans framework (bundle esbuild) affichée dans une WebView Android.

## Règle non négociable

L'app est un outil d'**étude hors des tables**. Elle ne se connecte à aucune salle (ni Unibet ni autre),
ne lit pas l'écran, ne joue pas à la place de l'utilisateur et ne donne pas de conseil « en direct »
pendant une partie réelle : c'est interdit par les conditions d'Unibet (comme de toutes les salles)
et c'est de la triche envers les autres joueurs. Aucun texte de l'app ne doit promettre de gains :
le poker comporte du hasard et la commission (rake) ; on améliore ses décisions, rien de plus.
Mentions jeu responsable : 18+, Joueurs Info Service 09 74 75 13 13 (France).

## Commandes

```
npm run build       # dist/ (index.html, app.js, app.css)
npm run typecheck   # tsc
npm test            # node --test sur tests/**/*.test.ts (via tsx)
npm run serve       # build + http://localhost:4180
npm run apk         # build + APK Android (scripts/build-apk.sh)
```

## Arborescence et propriétaires

Chaque agent ne modifie **que ses fichiers**. Fichiers « CONTRAT » : signature figée, ne pas casser.
Besoin d'un changement dans un fichier d'un autre ? Le signaler dans le rapport final, ne pas le faire.
Ne jamais faire de `git commit` / `git push` (le chef s'en charge). Ne pas ajouter de dépendance npm
sans le signaler.

| Fichier(s) | Propriétaire |
|---|---|
| `src/main.ts`, `src/ui/*`, `src/styles/base.css`, `src/core/cards.ts`, `src/core/types.ts`, `src/data/storage.ts`, `src/data/lessons.ts`, `src/screens/{home,learn,about}.ts`, `scripts/build.mjs`, `scripts/serve.mjs`, `public/` | chef |
| `src/core/evaluator.ts`, `src/core/equity.ts`, `src/core/odds.ts`, `tests/{evaluator,equity,odds}.test.ts` | agent A — moteur |
| `src/core/ranges.ts` (garder les fonctions CONTRAT), `src/data/charts.ts`, `tests/ranges.test.ts`, `tests/charts.test.ts` | agent B — ranges et tableaux |
| `src/data/lessons/part1.ts` | agent C1 — leçons bases/préflop/postflop/maths |
| `src/data/lessons/part2.ts` | agent C2 — leçons tournois/lecture/mental/bankroll/Unibet |
| `src/data/tips.ts`, `src/data/glossary.ts`, `tests/content.test.ts` | agent C3 — astuces et lexique |
| `android/`, `scripts/build-apk.sh`, `docs/APK.md` | agent D — Android |
| `src/core/bankroll.ts`, `src/screens/bankroll.ts`, `src/screens/responsible.ts`, `src/screens/bankroll*.css`, `tests/bankroll.test.ts` | agent E — bankroll et jeu responsable |
| `src/screens/{lessons,charts,glossary}.ts`, `src/screens/learn-screens.css`, `src/ui/hand-grid.ts` | agent F — écrans d'apprentissage |
| `src/screens/calculator.ts`, `src/screens/calculator.css`, `src/ui/card-picker.ts` | agent G — calculateur (vague 2) |
| `src/screens/trainer.ts`, `src/screens/trainer/*`, `src/screens/trainer.css` | agent H — entraîneurs (vague 2) |
| `src/core/pushfold-nash.ts`, `scripts/compute-pushfold.ts`, `src/data/pushfold.ts`, `src/screens/pushfold.ts`, `src/screens/pushfold.css` | agent I — tapis ou passe (vague 2) |
| `src/screens/table.ts`, `src/screens/table/*`, `src/core/bots.ts`, `src/screens/table.css` | agent L — table d'entraînement contre l'ordinateur (vague 2) |

## Contrats partagés (déjà écrits)

- `src/core/cards.ts` — carte = entier 0..51, `rang = c >> 2` (0 = deux … 12 = as), `couleur = c & 3`
  (0 pique, 1 cœur, 2 carreau, 3 trèfle). `Combo = readonly [Card, Card]`. `parseCard("As")`,
  `parseCards("AsKd 7h")`, `cardToString`, `cardLabel` (affichage anglais « A♠ », « 10♥ », « J♦ », « Q♣ », « K♠ »),
  `deckWithout(dead)`, `makeRng(seed)`, `shuffle`.
- `src/core/types.ts` — `PreflopChart`, `PushFoldChart`, `Lesson`, `LessonBlock`, `QuizQuestion`,
  `Tip`, `GlossaryEntry`, `Position`, `POSITIONS_6MAX`.
- `src/core/ranges.ts` — `GRID_RANKS`, `gridLabel(row, col)`, `ALL_CLASSES` (169, ordre grille),
  `handClass(combo)`, `gridPosition(label)`.
- `src/ui/dom.ts` — `h(tag, props, ...enfants)`, `mount(parent, ...enfants)`, `richText("texte **gras**")`.
- `src/ui/components.ts` — `panel`, `button`, `segmented`, `numberField`, `stat`, `badge`, `toast`,
  `progressBar`, `pct(0.45) → "45,0 %"`, `num`, `euros`.
- `src/ui/card-view.ts` — `cardEl(c, "sm"|"md"|"lg")`, `cardBack`, `cardSlot`, `cardRow`.
- `src/ui/screen.ts` — chaque écran exporte `screen: Screen` = `{ id, title, tab?, render(root, ctx) }`.
  `ctx.params` (segments après l'id dans `#/id/a/b`), `ctx.navigate("lessons/position")`,
  `ctx.setTitle("…")`. `render` peut renvoyer une fonction de nettoyage.
- `src/data/storage.ts` — `load(key, défaut)`, `save(key, valeur)`, `remove`, `exportAll`, `importAll`
  (localStorage, préfixe `pc.`). Préfixer ses clés par le nom de son module : `bankroll.sessions`,
  `trainer.stats`, `lessons.read`, `table.stats`…
- `src/styles/base.css` — classes : `.panel`, `.panel-title`, `.btn .btn-primary|secondary|ghost|danger`,
  `.btn-block`, `.tiles/.tile`, `.list/.list-item`, `.field`, `.segmented/.seg`, `.stat`, `.badge`,
  `.callout .callout-tip|warning|danger|info`, `.row`, `.stack`, `.grid-2`, `.grid-3`, `.muted`,
  `.small`, `.center`, `.hand-grid/.hg-cell`, `.pcard`. Couleurs : `var(--gold)`, `--good`, `--bad`,
  `--info`, `--warn`, `--panel`, `--panel-2`, `--line`, `--muted`, `--felt`, `--felt-2`.
  Styles propres à un écran : un fichier `.css` importé par le module (`import "./calculator.css";`),
  classes préfixées par l'écran (`.calc-…`). esbuild les regroupe dans `dist/app.css`.

## Contrats à produire (vague 1)

### Agent A — `src/core/evaluator.ts`
```ts
export const HAND_CATEGORY_NAMES_FR: readonly string[]; // ["Hauteur", "Paire", "Double paire", "Brelan", "Quinte", "Couleur", "Full", "Carré", "Quinte flush"]
export function evaluate(cards: readonly Card[]): number;       // 5 à 7 cartes ; plus grand = meilleur ; égalité = partage
export function categoryOf(score: number): number;               // 0..8 (index dans HAND_CATEGORY_NAMES_FR)
export function bestFive(cards: readonly Card[]): Card[];        // les 5 cartes de la meilleure main
export function describeHand(cards: readonly Card[]): string;    // « Paire de dames », « Couleur hauteur as », « Full aux valets par les trois »
export function compareHands(a: readonly Card[], b: readonly Card[]): number; // > 0 si a gagne, 0 si égalité
```
### Agent A — `src/core/equity.ts`
```ts
export interface EquityResult { equity: number[]; win: number[]; tie: number[]; samples: number; exact: boolean }
export interface EquityOptions {
  players: Combo[][];   // un tableau de combos par joueur (main précise = [[c1, c2]], range = plusieurs combos)
  board?: Card[];       // 0, 3, 4 ou 5 cartes
  dead?: Card[];
  iterations?: number;  // Monte-Carlo (défaut 20 000) ; énumération exacte si peu de cas
  rng?: () => number;
}
export function calcEquity(opts: EquityOptions): EquityResult;
export function calcEquityAsync(opts: EquityOptions, onProgress?: (r: EquityResult, done: number) => void): { promise: Promise<EquityResult>; cancel(): void };
export function equityVsRandom(hero: Combo, board: Card[], opponents: number, iterations?: number, rng?: () => number): EquityResult; // index 0 = héros
```
### Agent A — `src/core/odds.ts`
```ts
export function potOddsEquity(pot: number, toCall: number): number;   // équité minimale pour suivre = toCall / (pot + toCall) ; pot inclut la mise adverse
export function potOddsRatio(pot: number, toCall: number): string;    // « 3 contre 1 »
export function bluffBreakEven(pot: number, bet: number): number;     // % de couchés nécessaire = bet / (pot + bet)
export function mdf(pot: number, bet: number): number;                // fréquence minimale de défense = pot / (pot + bet)
export function callEV(pot: number, toCall: number, equity: number): number;
export function impliedOddsNeeded(pot: number, toCall: number, equity: number): number; // montant à gagner plus tard pour être rentable (0 si déjà rentable)
export function ruleOf2And4(outs: number, cardsToCome: 1 | 2): number; // approximation (0..1)
export function hitProbability(outs: number, unseen: number, cardsToCome: 1 | 2): number; // exact
export interface OutsGroup { category: number; label: string; cards: Card[] }
export interface OutsResult { currentCategory: number; currentLabel: string; outs: Card[]; groups: OutsGroup[] }
export function findOuts(hole: Combo, board: Card[]): OutsResult;      // board de 3 ou 4 cartes
```
### Agent B — `src/core/ranges.ts` (en plus des fonctions CONTRAT)
```ts
export function comboCount(label: string): number;                        // 6 paire, 4 assortie, 12 dépareillée
export function classCombos(label: string, dead?: Iterable<Card>): Combo[];
export function parseRange(text: string): Map<string, number>;           // "QQ+, AKs, A5s-A2s, KQo, 76s:0.5, 22-55" → classe → poids 0..1 ; erreur en français si invalide
export function rangeToString(range: Map<string, number>): string;
export function rangeCombos(range: Map<string, number> | Iterable<string>, dead?: Iterable<Card>): Combo[];
export function rangePercent(range: Map<string, number> | Iterable<string>): number; // part des 1326 combos (0..1)
export const HAND_RANKING: readonly string[];                             // 169 classes, de la plus forte à la plus faible
export function topRange(fraction: number): Map<string, number>;         // meilleures mains couvrant ~fraction des combos
export function chartHands(spec: Record<string, string>): Record<string, ChartCell>; // { raise: "22+, A2s+", call: "…" } → hands
```
`src/data/charts.ts` exporte `PREFLOP_CHARTS: PreflopChart[]`.

### Agents C — contenus
`LESSONS_PART1` / `LESSONS_PART2: Lesson[]`, `TIPS: Tip[]`, `GLOSSARY: GlossaryEntry[]`.
Catégories (`LessonCategory`) : bases, preflop, postflop, maths, tournois, lecture, mental, bankroll, unibet.

### Agent E — `src/core/bankroll.ts` (fonctions pures, testées) + écrans `bankroll`, `responsible`.

### Agent F — `src/ui/hand-grid.ts` (composant grille 13×13 réutilisable par G, H, I)
```ts
export interface HandGridOptions {
  cell: (label: string) => { background?: string; text?: string; title?: string; className?: string };
  onTap?: (label: string) => void;
}
export function handGrid(opts: HandGridOptions): { el: HTMLElement; refresh(): void };
```

## Routes (déjà branchées dans `src/main.ts`)
`#/home`, `#/calc`, `#/train`, `#/learn`, `#/bankroll` (onglets) ; `#/lessons`, `#/lessons/<id>`,
`#/charts`, `#/charts/<id>`, `#/glossary`, `#/pushfold`, `#/responsible`, `#/about`.
Vague 2 : `#/table` (table d'entraînement), sous-routes libres pour `#/train/<exercice>`.

## Style d'interface
Français simple, tutoiement, phrases courtes. Gros boutons (≥ 52 px). Pensé pour un débutant :
toujours expliquer en une phrase ce que montre un chiffre. Écran de téléphone (360–430 px de large).
