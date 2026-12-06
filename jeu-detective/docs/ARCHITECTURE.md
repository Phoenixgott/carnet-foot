# L'Œil de Bastille — Architecture et contrat entre agents

Jeu narratif (texte + choix + mini-jeux + énigmes), Paris 1974, polar noir mais sympa,
à la limite du drôle. Le détective privé **Victor Bastille** enquête de **jour** et de **nuit**.
Le jeu sort **chapitre par chapitre** : version 1.0 = chapitre 1 « La tétine perdue ».

Technique : une application web hors ligne (HTML/CSS/JS **sans module ES, sans dépendance,
sans réseau**) dans `jeu-detective/www/`, embarquée dans une application Android (WebView)
dans `jeu-detective/android/`, compilée en APK.

## 1. Règles communes (tous les agents)

- Scripts **classiques** (pas de `import`/`export`, pas de `type="module"`) : tout passe par
  l'objet global `window.NOIR` défini dans `www/js/noir.js` (déjà écrit, ne pas le modifier).
- Aucun accès réseau, aucune police ou image externe, aucun CDN. Tout est local.
- Les illustrations sont en **SVG inline** généré par JS ; les sons sont **synthétisés en
  WebAudio** (aucun fichier audio).
- Tout le texte visible est en **français**.
- Mobile d'abord : écran portrait 360×640 minimum, cibles tactiles ≥ 44 px, pas de survol
  obligatoire. Doit aussi marcher à la souris dans un navigateur de bureau.
- Chaque agent ne touche **que ses fichiers** (voir §7). Pas de commit git : le chef intègre.

## 2. Ordre de chargement (index.html)

```
css/theme.css  css/base.css  css/minijeux.css
js/noir.js
js/audio/audio.js
js/art/illustrations.js
js/minijeux/*.js           (un fichier par mini-jeu)
js/chapitres/chapitre1.js
js/moteur/etat.js  js/moteur/sauvegarde.js  js/moteur/rendu.js  js/moteur/menu.js  js/moteur/jeu.js
```
`js/moteur/jeu.js` démarre le jeu sur `DOMContentLoaded`. Le moteur peut découper ses fichiers
autrement s'il le documente, mais garde `noir.js` en premier et les chapitres avant le moteur.

## 3. Format d'un chapitre (`NOIR.chapitres.enregistrer`)

```js
NOIR.chapitres.enregistrer({
  id: 'ch1', numero: 1, version: '1.0.0',
  titre: 'La tétine perdue',
  sousTitre: 'Où un bébé pleure et où l’argent sent l’encre fraîche',
  debut: 'ch1_bureau_matin',
  personnages: {               // qui parle (bulles de dialogue)
    victor:  { nom: 'Victor Bastille', couleur: '#e8c27a' },
    ginette: { nom: 'Ginette', couleur: '#e58fa8' }
  },
  indices: {                   // entrées possibles du carnet d'enquête
    tetine_canard: { titre: 'Une tétine au canard', texte: '...' }
  },
  scenes: {
    ch1_bureau_matin: {
      lieu: 'Bureau de Victor, rue des Martyrs',
      moment: 'jour',          // 'jour' | 'nuit'  (change l'ambiance visuelle et la musique)
      illustration: 'bureau',  // id de §5 (facultatif)
      musique: 'jour',         // id de §6 (facultatif ; par défaut selon le moment)
      son: 'telephone',        // effet joué à l'arrivée (facultatif)
      texte: [
        'Paragraphe de narration (Victor raconte à la 1re personne).',
        { perso: 'ginette', dit: 'Patron, y a une dame qui pleure dans l’entrée.' },
        { si: { indices: ['tetine_canard'] }, texte: 'Paragraphe affiché seulement si…' }
      ],
      effets: { ... },         // appliqués à l'arrivée dans la scène (facultatif)

      // ---- puis UNE seule sortie parmi : ----
      choix: [
        { texte: 'Décrocher', vers: 'ch1_xxx', effets: { ... }, si: { ... } },
        { texte: 'Laisser sonner', vers: 'ch1_yyy', cacherSiImpossible: false }
      ],
      // ou
      minijeu: { id: 'crochetage', params: { ... }, reussite: 'ch1_a', echec: 'ch1_b' },
      // ou
      suite: 'ch1_zzz',        // simple bouton « Continuer »
      // ou
      fin: { type: 'chapitre', titre: 'Fin du chapitre 1', texte: '...', chapitreSuivant: 'ch2' }
      // fin.type : 'chapitre' (réussite) | 'mauvaise' (game over drôle → proposer de recharger
      //             le dernier point de sauvegarde / recommencer la scène clé)
    }
  }
});
```

### Conditions `si` (toutes doivent être vraies)
```js
{ drapeaux: ['a'], sansDrapeaux: ['b'], indices: ['x'], objets: ['y'], sansObjets: ['z'],
  min: { argent: 50, reputation: 2 }, max: { fatigue: 3 } }
```
Un choix dont la condition est fausse est affiché **grisé** (avec un cadenas), sauf si
`cacherSiImpossible: true` → caché.

### Effets `effets`
```js
{ drapeaux: ['a'], retirerDrapeaux: ['b'], indices: ['x'], objets: ['y'], retirerObjets: ['z'],
  ajouter: { argent: -20, reputation: 1, fatigue: 1 }, sauvegarde: true }
```
`sauvegarde: true` crée un **point de sauvegarde** (en plus de la sauvegarde automatique à
chaque scène).

### Variables de jeu (état)
`argent` (francs, départ 120), `reputation` (départ 0), `fatigue` (départ 0) ; `drapeaux`,
`indices`, `objets` (tableaux d'id). Objets connus : définis dans `objets: { id: { nom, texte } }`
au niveau du chapitre (même forme que `indices`).

Texte : on peut écrire `{argent}` dans un texte, remplacé par la valeur.

## 4. Contrat des mini-jeux (`NOIR.minijeux.enregistrer`)

```js
NOIR.minijeux.enregistrer('crochetage', {
  titre: 'Crochetage',
  consigne: 'Arrête le crochet dans la zone dorée pour soulever chaque goupille.',
  demarrer(conteneur, params, api) {
    // construit son interface dans `conteneur` (div vide, fourni par le moteur)
    // api.terminer({ reussite: true|false, score?: number })   → à appeler UNE fois
    // api.son('succes')   api.vibrer(30)   api.moment  ('jour'|'nuit')   api.difficulte (1..3)
    return function nettoyer() { /* retirer timers, écouteurs */ };
  }
});
```
Le moteur affiche titre + consigne, un bouton « Aide / indice » si `params.indices` existe,
et après **2 échecs** propose « Passer » (= continue comme une réussite mais `reputation -1`).
L'option « Difficulté » (1 facile, 2 normal, 3 dur) est passée dans `api.difficulte`.

### Mini-jeux prévus pour le chapitre 1 (id et params)

| id | Principe | params |
|----|----------|--------|
| `fouille` | Fouiller un lieu : toucher des zones d'une illustration SVG pour trouver N objets cachés avec un nombre de coups limité | `{ decor: 'parc'|'imprimerie'|..., objets: [{id, nom, x, y, r}], aTrouver: 3, coups: 8 }` (x,y,r en % de la zone) |
| `crochetage` | Barre qui va et vient, arrêter dans la zone pour chaque goupille | `{ goupilles: 3, vitesse: 1 }` |
| `filature` | Suivre un suspect la nuit : avancer quand il marche, se figer (bouton relâché) quand il se retourne, garder la distance | `{ duree: 25, suspect: 'Raymond' }` |
| `billets` | Jeu des différences entre un vrai billet de 100 F et un faux (SVG) | `{ differences: 5, temps: 60 }` |
| `coffre` | Code à 4 chiffres façon Mastermind (molette du coffre), essais limités | `{ code: '1974', essais: 8 }` |
| `enigme` | Énigme texte : question, champ réponse, réponses acceptées (normalisées : minuscules, sans accents, sans espaces superflus), indices progressifs | `{ question: '...', reponses: ['...'], indices: ['...','...'] }` |
| `dechiffrage` | Message codé (chiffre de César / code de typographe) : faire tourner une roue de décalage puis taper le mot | `{ message: 'texte en clair', decalage: 3, reponse: '...' }` |
| `interrogatoire` | Jauge de pression : choisir à chaque tour une approche (gentil, menaçant, bluff, preuve) ; le suspect a un point faible ; il faut le faire craquer avant que sa patience tombe à 0 | `{ suspect: 'nom', faible: 'preuve', tours: 5, repliques: { gentil: '...', menacant: '...', bluff: '...', preuve: '...' } }` |

## 5. Illustrations (`NOIR.art`)

```js
NOIR.art.scene(id, moment)  // → chaîne SVG (viewBox 0 0 400 220, s'adapte en largeur)
NOIR.art.portrait(persoId)  // → chaîne SVG carrée (viewBox 0 0 100 100) ou '' si inconnu
NOIR.art.icone()            // → SVG de l'icône du jeu
NOIR.art.decor(id)          // → SVG plus grand pour le mini-jeu `fouille` (viewBox 0 0 400 300)
```
Ids de scène disponibles (le scénariste n'utilise **que** ceux-ci) :
`bureau`, `rue_martyrs`, `parc`, `appartement_duroc`, `bar_jazz`, `commissariat`,
`quai_seine`, `imprimerie`, `cave_imprimerie`, `toits`, `voiture`, `cabine_telephone`.
Chaque scène existe en version `jour` et `nuit` (au minimum : couleurs et éclairage différents).
Ids de décor pour `fouille` : `parc`, `appartement_duroc`, `imprimerie`, `cave_imprimerie`.
Portraits : `victor`, `ginette`, `duroc` (Mme Duroc), `firmin` (le bébé), `raymond`,
`lulu` (nounou), `commissaire`, `mimi` (chanteuse du bar), `le_baron` (le faussaire), `pigeon`.

## 6. Audio (`NOIR.audio`)

```js
NOIR.audio.musique(id)   // 'jour' | 'nuit' | 'tension' | 'victoire' | 'menu' | null (stop)
NOIR.audio.son(id)       // 'clic' | 'page' | 'machine' | 'telephone' | 'porte' | 'pas' |
                         // 'succes' | 'echec' | 'indice' | 'bebe' | 'presse' | 'sirene'
NOIR.audio.volumes({ musique: 0..1, sons: 0..1 })
NOIR.audio.debloquer()   // à appeler au premier geste utilisateur (politique autoplay)
```
Ids inconnus = ignorés sans erreur. Musique synthétisée façon jazz feutré / polar 70s.

## 7. Qui possède quoi

| Agent | Fichiers |
|-------|----------|
| Chef (intégration) | `docs/ARCHITECTURE.md`, `www/js/noir.js`, `README.md`, commits |
| Scénariste | `www/js/chapitres/chapitre1.js`, `docs/BIBLE.md` |
| Moteur & interface | `www/index.html`, `www/js/moteur/*.js`, `www/css/base.css` |
| Mini-jeux & énigmes | `www/js/minijeux/*.js`, `www/css/minijeux.css` |
| Direction artistique & son | `www/css/theme.css`, `www/js/art/*.js`, `www/js/audio/*.js`, `www/img/*` |
| Android & build | `android/**`, `scripts/*`, `.github/workflows/jeu-detective-apk.yml` |
| QA | `tests/**` |

## 8. Thème visuel (variables CSS fournies par `theme.css`)

`--fond`, `--fond-2`, `--texte`, `--texte-doux`, `--accent` (or ambré), `--accent-2` (rouge néon),
`--danger`, `--succes`, `--police-titre`, `--police-texte`, `--police-machine` (machine à écrire),
`--ombre`, `--rayon`. Le `<body>` reçoit la classe `moment-jour` ou `moment-nuit` : `theme.css`
redéfinit les variables pour chacune. `base.css` et `minijeux.css` n'utilisent que ces variables.

## 9. Ajouts au contrat (après intégration)

- Mini-jeu : `indicesInternes: true` dans la définition → le moteur n'affiche pas son propre
  bouton « Indice » (utilisé par `enigme` et `coffre`). `api.terminer` est appelé ~1,7 s après
  le tampon de fin ; `nettoyer` avant ce délai annule l'appel.
- Choix : `raison: '...'` remplace l'explication automatique d'un choix verrouillé.
- Personnage : `description` affichée dans l'onglet Personnages du carnet.
- `NOIR.art.decor(id, moment)` accepte le moment ; `NOIR.audio.musiqueCourante()`.
- `NOIR.retour()` → `true` si consommé, `false` sur l'écran titre (l'Android quitte alors).
- `NOIR.sauvegarder()` appelé par Android dans `onPause` ; événements `noir-pause` / `noir-reprise`.
- Tests : `body[data-ecran]`, `body[data-pret="oui"]`, attributs `data-test` partout ;
  `NOIR.moteur.jeu` expose `etat()`, `allerA(id)`, `terminerMinijeu(bool)`, `lancerChapitre(id)`…
- localStorage : `oeil-bastille-v1`, `oeil-bastille-v1-options`, `oeil-bastille-v1-progression`.
