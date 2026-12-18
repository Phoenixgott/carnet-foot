# Plan des paliers

Ordre type : DESIGNER → ARCHITECTE → (AUTEUR ‖ DEV GAMEPLAY ‖ DEV ÉDITEUR ‖ DESIGNER UI) → QA → ORCHESTRATEUR.
Un palier n'est clos que si QA écrit « ACCEPTÉ » dans `handoff/qa.md` et l'orchestrateur ajoute la ligne de LOG.

| Palier | Agents (ordre) | Livrables | Critère d'acceptation (test QA) |
|---|---|---|---|
| M0 Fondations | Architecte → Dev gameplay ‖ Designer UI → QA | Projet Unity, ProjectVersion figée, assemblies (§17), schémas JSON, validateur, `tokens.json` + générateur USS, CI de build Android | Build APK/AAB en CI ; `tests/m0_validation` : 20 fichiers invalides refusés, chacun avec message FR clair (fichier, chemin JSON, raison) |
| M1 Gestion minimale | Designer → Architecte → Auteur ‖ Dev gameplay ‖ UI → QA | 1 société, 3 membres, Trésorerie + Communication, 2 façades, journée complète, écran Bureau | Journée jouée en < 2 min par script et à la main ; 0 exception sur 100 journées simulées |
| M2 Sauvegarde | Architecte → Dev gameplay → QA | Sauvegarde atomique, .bak, migrations, hors ligne 48 h | 500 fermetures forcées (kill pendant écriture simulé) : 0 perte, 0 corruption ; hors ligne plafonné |
| M3 Événements | Designer → Architecte → Auteur ‖ Dev gameplay → QA | Moteur conditions/choix/effets/chaînes/cooldowns, PRNG, 10 événements | Même graine + mêmes entrées ⇒ même hash sur 1 000 journées, éditeur et appareil IL2CPP |
| M4 Gestion complète | Designer → Architecte → Auteur ‖ Dev ‖ UI → QA | Recrutement, projets, risques, tableau de bord, arbre tech, 6 départements | Checklist §4.1 : chaque ressource montre source, puits, conséquence à l'écran |
| M5 Clicker et Ascension | Designer → Dev gameplay → QA | Façades 1–9, améliorations, tap, Ascension, héritages, simulateur headless | Simulateur (joueur type §5.4) : 1re Ascension entre 10 et 15 h sur 20 graines |
| M6 Vie et succession | Designer → Auteur ‖ Dev ‖ UI → QA | Stats, actions de vie, mort, succession, régence, lignée | Simulation 50 vies : 0 blocage, espérance 75–85 ans, succession toujours possible |
| M7 Éditeur et partage | Architecte → Dev éditeur ‖ UI → QA | Éditeur, export/import .sosec, quarantaine, signalement | Corpus de 30 .sosec malveillants (zip bomb, `..`, hash faux, champ inconnu, profondeur) : 100 % refusés avec raison |
| M8 Contenu | Auteur ‖ Dev ‖ UI → QA | 30 événements, 50 succès, saisons, mini-jeux 1/2/4 | Validation données 100 % ; contrôle contenus réels interdits signé par QA |
| M9 Finition | UI ‖ Dev → QA | Sons, animations, accessibilité, optimisation | APK < 100 Mo, 60 i/s, 0 crash sur parcours testés, 3 téléphones |
| M10 Test à deux | QA → Designer → Dev | Parties parallèles, équilibrage, corrections | Voir Q05 |

Hors palier en cours = refusé (orchestrateur).
