# L'Œil de Bastille

Jeu d'enquête narratif pour Android (APK), en français.
Paris, 1974. Victor Bastille, détective privé fauché, enquête de jour comme de nuit.
Polar noir… mais sympa, et souvent drôle. Tu fais les choix, tu fouilles, tu crochètes,
tu files des suspects la nuit et tu résous des énigmes.

## Chapitres (une version par chapitre)

| Version | Chapitre | État |
|---------|----------|------|
| 1.0.0 | 1 — La tétine perdue | disponible |
| 1.1.0 | 2 — (à venir) | — |

## Contenu du chapitre 1

- Menu principal : continuer, nouvelle partie, chapitres, carnet d'enquête, options, crédits.
- Histoire à embranchements, conditions (indices, objets, argent, réputation), plusieurs fins.
- Mini-jeux : fouille, crochetage, filature, faux billets (différences), coffre-fort, énigme,
  message codé, interrogatoire.
- Ambiance jour / nuit (couleurs, illustrations, musique jazz synthétisée).
- Sauvegarde automatique et points de sauvegarde, tout reste sur le téléphone.

## Installer l'APK

Récupère `oeil-de-bastille-v1.0.0.apk` (dossier `dist/` après le build, ou l'artefact de
l'action GitHub « jeu-detective-apk »), copie-le sur le téléphone, ouvre-le et autorise
l'installation depuis cette source.

## Construire

```bash
bash jeu-detective/scripts/build-apk.sh      # installe le SDK si besoin, construit l'APK
```

Jouer dans un navigateur (développement) : ouvrir `jeu-detective/www/index.html`,
ou `python3 -m http.server -d jeu-detective/www 8080`.

## Organisation (équipe d'agents)

Voir `docs/ARCHITECTURE.md` (contrat technique) et `docs/BIBLE.md` (univers et scénario).

| Rôle | Dossier |
|------|---------|
| Scénario | `www/js/chapitres/` |
| Moteur et interface | `www/index.html`, `www/js/moteur/`, `www/css/base.css` |
| Mini-jeux et énigmes | `www/js/minijeux/`, `www/css/minijeux.css` |
| Direction artistique et son | `www/css/theme.css`, `www/js/art/`, `www/js/audio/`, `www/img/` |
| Android et build | `android/`, `scripts/` |
| Tests (QA) | `tests/` |

## Ajouter un chapitre

1. Créer `www/js/chapitres/chapitre2.js` (même format que le chapitre 1) et l'ajouter dans
   `index.html`.
2. Passer la version dans `android/version.properties` (ex. 1.1.0 / code 2) et `NOIR.version`.
3. Lancer les tests puis le build.
