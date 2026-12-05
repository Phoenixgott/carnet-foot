# Poker Coach

Application Android **hors ligne** d'entraînement au poker Texas Hold'em No Limit, en français.
Aucune permission (pas même internet), aucune donnée envoyée. 18+.

> Outil d'étude **hors des tables** : ne l'utilise jamais pendant une partie en cours. Les salles en
> ligne (Unibet comprise) interdisent les aides en temps réel (fermeture du compte, gains saisis).
> Aucune méthode ne garantit de gagner. Aide : Joueurs Info Service, 09 74 75 13 13.

## Installer
Télécharge `release/PokerCoach-1.1.0.apk` sur ton téléphone Android, ouvre-le et autorise
l'installation depuis cette source. Détails : `docs/APK.md`.

## Contenu
- **Main par main** (accueil) : 3 ou 2 joueurs, tes 2 cartes puis flop, turn, river : tes chances en % et l'avis à chaque étape, plus le calcul « payer ou pas » ; grande grille pour tablette, paysage ou portrait
- **Calculs** : équité (mains, ranges, top X %), cotes du pot, outs, « qui gagne ? »
- **Entraîner** : 6 exercices (préflop, cotes, outs, équité, abattage, tapis ou passe) + table contre 5 styles d'ordinateur avec coach
- **Apprendre** : 44 leçons avec quiz, 32 tableaux préflop, tapis ou passe calculé (Nash), lexique de 156 termes, 107 astuces
- **Bankroll** : sessions, statistiques, limite adaptée, sauvegarde, jeu responsable (limites, pause, auto-test)

## Développer
`npm install`, puis `npm test` (183 tests), `npm run typecheck`, `npm run serve`, `npm run apk`.
Architecture et répartition du travail : `docs/ARCHITECTURE.md`.
