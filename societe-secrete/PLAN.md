# Plan des paliers
Ordre de chaque palier : Designer (chiffres) → Architecte (schémas) → Contenu ∥ Code → QA → Orchestrateur.
Aucun palier ne commence avant validation du précédent par l'orchestrateur (LOG.md).

| Palier | Agents actifs | Livrables | Critère d'acceptation (QA) |
|---|---|---|---|
| M0 Fondations | Archi, UI, Gameplay (squelette), QA | Projet Godot exporté en APK Android, version figée, chargeur + validateurs GDScript, tokens → Theme, CI GitHub Actions (tests GUT + export) | Un fichier invalide est refusé avec un message clair (fichier, champ, raison) |
| M1 Gestion minimale | Designer, Archi, Gameplay, UI, Auteur | 1 société, 3 membres, Finances + Sécurité, boucle journée | Journée complète < 2 min, sans bug |
| M2 Sauvegarde | Archi, Gameplay, QA | Sauvegarde atomique, .bak, migrations, hors ligne 48 h | 0 perte après fermetures forcées répétées |
| M3 Événements | Archi, Gameplay, Auteur, QA | DSL conditions/effets, choix, chaînes, cooldowns, PCG32 | Même graine = même journée |
| M4 Gestion complète | Designer, Gameplay, UI, Auteur | Recrutement, projets, risques, tableau de bord, arbre tech, 7 départements | Chaque ressource a source et conséquence visibles |
| M5 Clicker + Ascension | Designer, Gameplay, UI, QA | 8 cellules, rangs, Sceaux, héritages, simulateur headless | 1re Ascension en 10–15 h sur simulateur |
| M6 Vie + succession | Designer, Gameplay, Auteur, UI | Stats, actions, relations, mort, héritier, lignée | Une succession complète sans perte d'état |
| M7 Éditeur + partage | Dev Éditeur, Archi, UI, QA | Éditeur, export/import .sosec, signalement local | Un .sosec modifié à la main et invalide est refusé |
| M8 Contenu | Auteur, Designer, Gameplay, UI | 30 événements, 50 succès, saisons en jeu + fêtes réelles, missions et cosmétiques, 4 mini-jeux, cinématique d'entrée | Filtre §12.3 passé, couverture des tags |
| M9 Finition | UI, Gameplay, QA | Sons, animations, accessibilité, optimisation, APK signé en Release GitHub | APK < 100 Mo, 60 i/s, 0 crash sur 3 téléphones |
| M10 Test à deux | Tous, QA pilote | Parties parallèles, équilibrage, corrections | Rapport d'équilibrage + 0 bloquant ouvert |
