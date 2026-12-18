# SPEC — « Société Secrète »
Version 0.2 (réponses Q001–Q009 intégrées ; brouillon à valider par l'orchestrateur). Source unique du périmètre.
Chaque agent lit **seulement** ses sections (voir /agents/<nom>.md). Les chiffres marqués ⚙ vivent
ensuite dans `/data/balance/*.json` ; le code ne les contient jamais.

---

## §0 Vision et piliers
Le joueur dirige une société secrète fictive et absurde, cachée derrière des sociétés-écrans
banales. Il gère (cœur), vit une vie de dirigeant (façon BitLife) et fait grossir son influence
(clicker), jusqu'à l'Ascension qui recommence plus fort.

Piliers, par ordre de priorité :
1. **Gestion lisible** : chaque nombre a une source et une conséquence visibles.
2. **Une journée = une décision qui compte**, jouable en 60 à 120 s.
3. **Long terme** : 1re Ascension en 10 à 15 h, plusieurs vies et plusieurs Ascensions ensuite.
4. **Créé par le joueur** : sociétés et complots modifiables dans le jeu, partageables.
5. **Humour** : satire du jargon d'entreprise et des sociétés secrètes de fiction (§12).

Public : 12 ans et plus (PEGI 12 visé). Français uniquement au lancement.
Distribution : APK Android installé à la main, hors Play Store. Aucun achat, aucune publicité :
tout cosmétique se gagne en jouant (§8).

## §1 Boucles de jeu
| Boucle | Durée réelle | Contenu |
|---|---|---|
| Geste | 1 s | Taper pour gagner de l'Influence (clicker). |
| Journée | 60–120 s ⚙ | Matin : affecter les membres. Jour : résolution + 0 à 2 événements. Soir : rapport. |
| Mois | 1 journée | 1 journée de jeu = 1 mois de la vie du personnage ⚙. |
| Saison | 3 journées | Printemps, été, automne, hiver : modificateurs et événements propres. |
| Année | 12 journées ≈ 18 min | Vieillissement, bilan annuel, salaires revus. |
| Vie | 25 → ~75 ans ≈ 15 h | Mort ou retraite → succession. |
| Ascension | 10–15 h (1re) | Dissolution volontaire de la société → Sceaux → héritages permanents. |

Le temps de jeu n'avance **que** quand le joueur termine une journée (bouton « Fin de journée »).
Hors ligne, seule la production passive s'accumule (§10.4) ; le personnage ne vieillit pas.

## §2 Gestion (priorité absolue)

### 2.1 Ressources
| Ressource | Type | Sources | Puits / usages | Conséquence visible |
|---|---|---|---|---|
| Fonds (€) | nombre ≥ −∞ | Dépt Finances, projets, sociétés-écrans | salaires, recrutement, projets, amélioration des départements | < 0 trois journées de suite → événement « Huissier » |
| Influence (✶) | nombre grand (double) | taps, cellules (clicker), Propagande | cellules, améliorations clicker, complots | jauge de rang, débloque l'Ascension |
| Exposition | 0–100 | projets risqués, événements, membres suspects | Dépt Sécurité, événements | seuils 50 / 75 / 100 (§2.6) |
| Réputation (façade) | 0–100 | Propagande, sociétés-écrans saines | scandales | multiplie le revenu des sociétés-écrans |
| Renseignement (🗝) | entier | Dépt Renseignement | révèle les traîtres, prévoit les événements | taux de trahison détectée |
| Savoir | entier | Dépt R&D | arbre tech | nœuds débloqués |
| Énergie du dirigeant | 0–100 | repos, vacances | actions personnelles | sous 20 : malus de santé |

Règle M4 : chaque ressource affiche dans son infobulle ses 3 principales sources et puits du jour.

### 2.2 Membres
Attributs : `discretion`, `persuasion`, `finance`, `technique` (0–100), `loyaute` (0–100),
`ambition` (0–100), `traits` (0–2, liste en données), `salaire` (€/journée), `etat`
(actif, épuisé, suspect, traître, arrêté, parti), `departement`, `anciennete`.
- Progression : +1 point dans la stat utilisée par jour d'affectation, rendement décroissant
  `gain = 1 × (1 − stat/120)` ⚙.
- Loyauté : +0,5/jour si salaire ≥ médiane, −1/jour sinon, ± événements ⚙.
- Trahison (chance par journée) : `max(0, (40 − loyaute)/800) × (1 + ambition/100)` ⚙.
  Un traître caché fait monter l'Exposition de +1/jour jusqu'à détection.

### 2.3 Départements
| Id | Nom | Stat clé | Produit (par membre affecté, par journée) |
|---|---|---|---|
| finances | Finances | finance | Fonds = 40 × (1 + stat/50) × niv ⚙ |
| propagande | Propagande | persuasion | Influence passive + Réputation |
| securite | Sécurité | discretion | −Exposition = 0,5 × (1 + stat/50) ⚙ |
| renseignement | Renseignement | discretion | Renseignement |
| rnd | R&D | technique | Savoir |
| recrutement | Recrutement | persuasion | qualité et nombre de candidats |
| operations | Opérations | variable | exécute projets et complots |
Niveau de département 1–20, coût `250 × 1,6^(niv−1)` € ⚙, capacité = 2 + niv/2 membres.
M1 utilise seulement **finances** et **securite**.

### 2.4 Recrutement
Chaque matin, 3 candidats (5 avec Recrutement niv ≥ 5). Générés par la graine du jour depuis
`data/base/noms.json` et `traits.json`. Coût d'embauche = 5 × salaire. Effectif max = 3 au départ,
+1 par rang de société.

### 2.5 Projets
Données : durée (journées), membres requis et stats, coût, chance de succès, gains, risque.
`chance = clamp(base + Σ(stat_pertinente − seuil)/200, 5 %, 95 %)` ⚙. Échec : effets d'échec +
Exposition. Tirage avec le RNG du jour (§6.4).

### 2.6 Risques
Exposition : 50 → enquête journalistique (chaîne d'événements) ; 75 → perquisition (perte de
Fonds ou d'un membre) ; 100 → scandale : la société-écran principale ferme, −50 % Influence non
dépensée, Exposition revient à 40. Jamais de fin de partie brutale.
Décroissance naturelle : −1/jour ⚙.

### 2.7 Tableau de bord
Écran d'accueil : 4 tuiles (Fonds, Influence/s, Exposition, Loyauté moyenne) avec tendance sur
7 journées, liste « à traiter » (max 3 alertes), prochain palier de rang.

### 2.8 Rang de société et arbre tech
Rang 1–10 selon Influence cumulée (seuils ⚙ §3). Chaque rang : +1 effectif, débloque contenu.
Arbre tech : 5 branches (Finance, Ombre, Voix, Savoir, Vie), ~40 nœuds, coût en Savoir
`10 × 1,45^profondeur` ⚙. Les nœuds sont des données (`technologie.schema.json`).

### 2.9 Sociétés-écrans
Une société secrète possède 1 à 5 sociétés-écrans (boulangerie industrielle, cabinet de
conseil en synergies…). Chacune : secteur, revenu de base, Réputation propre. Créables dans
l'éditeur (§9).

## §3 Feuille d'économie ⚙ (à valider avant tout code — Designer Gestion)
Valeurs initiales ; le simulateur headless (M5) les ajuste. Cible : courbes lisses, aucun mur.

### 3.1 Cibles de durée
| Repère | Cible |
|---|---|
| 1re journée terminée | < 2 min |
| Rang 2 | 20 min |
| Rang 5 | 3 h |
| 1re Ascension disponible (Rang 10) | 10–15 h de jeu actif (hors ligne non compté) |
| Session courte / moyenne | 3–5 min (2–3 journées) / 15 min |
| 2e Ascension | 60–70 % du temps de la 1re |

### 3.2 Clicker (8 cellules)
Coût de la n-ième unité : `C = c0 × 1,15^n`. Production : `p0` ✶/s par unité.
| # | Cellule | c0 (✶) | p0 (✶/s) |
|---|---|---|---|
| 1 | Rumeur de machine à café | 15 | 0,1 |
| 2 | Stagiaire bavard | 100 | 1 |
| 3 | Groupe de discussion | 1 100 | 8 |
| 4 | Influenceur discret | 12 000 | 47 |
| 5 | Think tank de façade | 130 000 | 260 |
| 6 | Chaîne d'info locale | 1,4 M | 1 400 |
| 7 | Fondation philanthropique | 20 M | 7 800 |
| 8 | Club très privé | 330 M | 44 000 |
Tap : 1 ✶ + 1 % de la production/s (après amélioration « Poignée de main ferme »). Taps comptés
au plus 12/s. Améliorations : ×2 par cellule aux paliers 10, 25, 50, 100 unités.

### 3.3 Rangs (Influence cumulée de l'Ascension en cours)
R1 0 · R2 5 k · R3 100 k · R4 2 M · R5 50 M · R6 1 Md · R7 20 Md · R8 200 Md · R9 600 Md · R10 1 000 Md.

### 3.4 Ascension
Disponible au Rang 10. `Sceaux gagnés = floor(10 × (IC / 1e12)^(1/3))` (IC = Influence cumulée
de toutes les Ascensions) moins Sceaux déjà gagnés. Chaque Sceau possédé : +2 % production ✶.
Les Sceaux se dépensent aussi en héritages (§4.3) ; un Sceau dépensé garde son bonus de +2 %.

### 3.5 Fonds
Revenus journée 1 ≈ 300 €, dépenses ≈ 220 € (3 membres à 60–90 €). Marge visée 20–35 % hors
projets. Inflation des salaires : +3 %/an ⚙.

### 3.6 Simulation obligatoire
Avant M5 : script headless (même code moteur, sans UI) qui joue une stratégie « gloutonne
raisonnable » 10 fois avec 10 graines ; rapport : temps par rang, médiane et écart. Échec si la
médiane de la 1re Ascension sort de [10 h ; 15 h].

## §4 Clicker et Ascension
### 4.1 Écran clicker
Emblème au centre (cible tactile ≥ 120 dp), compteur ✶, ✶/s, liste des cellules en bas.
Retour haptique léger (désactivable), particules légères (≤ 30 simultanées).
### 4.2 Ce que l'Ascension remet à zéro
Remis à zéro : Influence, cellules, rangs, Fonds, départements, membres (sauf 1 « Gardien »
choisi), projets, Exposition. Conservés : Sceaux, héritages, succès, personnage et sa famille,
contenu créé, statistiques à vie.
### 4.3 Héritages
~30 héritages en données, 3 niveaux chacun, coût en Sceaux `5 × 2^niveau` ⚙. Exemples :
« Carnet d'adresses » (départ avec 2 membres de plus), « Coffre suisse » (+500 € par journée),
« Doigts de fée » (tap ×3), « Mémoire des loges » (événements de chaîne déjà connus).

## §5 Vie du personnage et succession
Stats du dirigeant : `sante`, `bonheur`, `intelligence`, `charisme` (0–100), `age` (mois),
`energie`. Relations : parents, partenaire, enfants, amis, rivaux (score 0–100).
Actions personnelles (1 par journée, coûtent de l'Énergie) : sport, études, sortie, vacances,
médecin, famille, rencontre. Événements de vie via le même moteur (§6), tag `vie`.
Effets croisés : charisme → recrutement ; intelligence → Savoir ; bonheur bas → décisions
malheureuses (événements négatifs pondérés ×1,5).
Mort : chance annuelle `0,0005 × 1,09^(age_ans−25) × (1 + (50−sante)/50)` ⚙, retraite possible
à partir de 60 ans.
Succession : héritier = enfant majeur ou membre protégé. Hérite 60 % des Fonds ⚙, de la société,
d'1 trait du parent (50 %), stats de départ = moyenne(parent, aléatoire). Sans héritier : un
membre reprend, −30 loyauté générale. La lignée (arbre généalogique) est conservée et affichée.

## §6 Moteur d'événements
### 6.1 Format
Événement = données JSON (`evenement.schema.json`) : id, titre, texte, tags, poids, conditions,
choix (2–4), effets, chaîne, cooldown, unique, saison. Aucune expression textuelle exécutable :
conditions et effets sont des objets structurés, analysés contre une liste blanche.
### 6.2 Conditions (DSL structuré)
`{"all":[…]}`, `{"any":[…]}`, `{"not":{…}}`, feuille `{"var":"res.exposition","op":">=","val":50}`.
Variables autorisées : `res.<id>`, `perso.<stat>`, `dept.<id>.niveau`, `membres.nombre`,
`membres.<trait>.nombre`, `flag.<id>`, `tech.<id>`, `jour`, `saison`, `rang`, `ascensions`.
Opérateurs : `== != < <= > >= has`.
### 6.3 Effets
Types : `res` (add, mul, set), `perso`, `membre` (cible : aleatoire | choisi | id), `flag`,
`chaine` (événement + délai en journées), `debloque` (succès, tech, complot), `relation`.
Valeur : nombre, `{"rand":[min,max]}` ou `{"pct":"res.fonds","val":0.1}`.
### 6.4 Déterminisme
Une instance `RandomNumberGenerator` de Godot (PCG32) par sous-flux, initialisée par `seed` ;
jamais `randi()`/`randf()` globaux ni `randomize()`. Graine de journée =
`fnv1a64(graine_partie, numero_jour)` codé en GDScript (pas `String.hash()`, instable entre
versions). Sous-flux nommés (recrutement, événements, projets,
vie) dérivés de la graine du jour pour que l'ajout d'un tirage dans un système ne décale pas
les autres. Les taps ne consomment aucun tirage. Garantie : même sauvegarde + même graine + mêmes
choix = même journée, octet pour octet (test QA).
### 6.5 Sélection
Chaque journée : 0 à 2 événements. Candidats = conditions vraies, hors cooldown, non uniques déjà
vus ; tirage pondéré. Chaînes programmées prioritaires. Événements de seuil (Exposition 50/75/100)
forcés.

## §7 Arbre des complots
Un complot = graphe orienté acyclique d'étapes (`complot.schema.json`). Étape : prérequis,
coût (Fonds, ✶), durée, exigences (département, stat min), chance, risque d'Exposition, effets.
Dernière étape = « Grand Œuvre » (succès + Sceaux bonus ⚙). Exemples fictifs : « Remplacer tous
les stylos de la ville par des stylos qui n'écrivent qu'à moitié », « Rendre obligatoire la
réunion qui aurait pu être un mail ». Le joueur crée ses propres complots dans l'éditeur.

## §8 Saisons, missions, cosmétiques, succès, mini-jeux
- **Saisons en jeu** : cycle de 4 saisons (3 journées chacune) avec modificateurs (été :
  Exposition −20 %, hiver : salaires +10 %…) et événements tagués.
- **Fêtes du calendrier réel** : selon la date du téléphone, une période spéciale s'active
  (champ `periode` des événements et missions, format `MM-JJ`). Liste de base : Nouvel An
  (31/12–02/01), Poisson d'avril (01/04), Fête de la musique (21/06), Halloween (25/10–02/11),
  Noël (20/12–26/12). Événements, missions et cosmétiques propres à chaque fête ; ton festif,
  jamais religieux. Une mission de fête commencée reste finissable après la fête.
- **Missions** : objectifs à plusieurs étapes (`mission.schema.json`), seule source de
  cosmétiques. Paliers : découverte (≤ 30 min), confirmé (2–4 h), maître (8 h et plus,
  souvent sur plusieurs Ascensions). Une à trois missions actives à la fois. Premier cosmétique
  vers 1 h de jeu, puis environ un toutes les 2 à 3 h ⚙.
- **Cosmétiques** : formes, motifs et symboles d'emblème, palettes, thèmes d'interface,
  titres du dirigeant, cadres de portrait. Aucun effet sur le jeu. Jamais achetables.
- **Succès** : 50 au M8 (données), dont 10 cachés ; récompense : titre ou Sceau unique.
- **Mini-jeux** (20–45 s, optionnels, ne bloquent jamais) : Décrypter (code à 4 symboles),
  Filature (rythme), Réunion secrète (mémoire), Effacer les traces (glisser). Récompense
  plafonnée à 1 journée de production.

## §9 Éditeur et partage
### 9.1 Éditeur intégré
Formulaires (pas de texte libre structuré) pour : société, sociétés-écrans, emblème, membres de
départ, événements personnalisés, complots (vue graphe simple). Validation en direct, aperçu.
### 9.2 Format .sosec
Archive ZIP : `manifest.json` (`sosec-manifest.schema.json`), `contenu/*.json`, aucun autre type
de fichier. Empreinte SHA-256 de chaque fichier dans le manifeste (intégrité, pas sécurité).
Partage via la feuille de partage Android (fichier) ; import via le sélecteur de fichiers.
### 9.3 Validation à l'import (refus avec message clair, en français, indiquant fichier et champ)
Ordre : taille archive ≤ 2 Mo → décompressé ≤ 5 Mo, ≤ 64 fichiers, pas de chemin `..`/absolu,
pas de lien → manifeste valide, version supportée → empreintes → schémas → limites (texte ≤ 600
car., ≤ 300 événements, ≤ 30 étapes par complot, profondeur JSON ≤ 20, nombres finis et bornés)
→ références internes résolues → filtre de contenu (§12.3) → retrait des balises riches.
Les ids importés sont préfixés par l'espace du créateur pour éviter les collisions.
### 9.4 Signalement
Hors ligne : « Masquer et signaler » masque le contenu localement et enregistre un rapport
exportable (fichier texte partageable). Pas d'adresse de contact par défaut (Q004 ouverte).

## §10 Données et sauvegarde
### 10.1 Principes
Tout est JSON versionné (`"schemaVersion"`). Données de base dans `res://data/base`,
contenu joueur dans `user://contenu`, sauvegarde dans `user://`. Lecture par la classe `JSON`
de Godot ; jamais `str_to_var`/`bytes_to_var` avec objets sur des données externes.
### 10.2 Sauvegarde atomique
Écriture dans `save.tmp` → flush + fsync → copie de `save.json` vers `save.bak` → renommage
`save.tmp` → `save.json`. Enveloppe : `schemaVersion`, `horodatage`, `sha256` du contenu.
Au chargement : si `save.json` invalide → `save.bak` → sinon nouvelle partie + message.
Déclencheurs : fin de journée, `NOTIFICATION_APPLICATION_PAUSED`,
`NOTIFICATION_APPLICATION_FOCUS_OUT`, `NOTIFICATION_WM_CLOSE_REQUEST`, et toutes les 30 s s'il
y a eu un changement.
### 10.3 Migrations
Chaîne `Migrer_vN_vN1` pure (JSON → JSON), testée sur des fixtures de chaque version.
Jamais de migration destructive sans copie `save.vN.bak`.
### 10.4 Progression hors ligne
`gain = production_passive/s × min(Δt, 48 h) × 0,5` ⚙ (Fonds et ✶). Δt négatif (horloge
reculée) = 0. Écran « Pendant votre absence ». Pas de journée jouée, pas d'événement.

## §11 Interface
### 11.1 Design tokens (3 niveaux, dans `data/ui/tokens.json`)
- Primitifs : palettes (`encre-900…50`, `or-500`, `pourpre-600`, `vert-500`, `rouge-500`),
  espacements (grille 4 dp : 4, 8, 12, 16, 24, 32), rayons (4, 8, 16), tailles de texte
  (12, 14, 16, 20, 24, 32), durées (100, 200, 400 ms).
- Sémantiques : `fond`, `surface`, `texte`, `texte-discret`, `accent`, `danger`, `succes`,
  `secret`, `focus` — une valeur par mode clair et sombre.
- Composants : `bouton.primaire.fond`, `tuile.kpi.rayon`… ne référencent que des sémantiques.
Un script d'outillage génère `ui/theme_clair.tres` et `ui/theme_sombre.tres` (ressources
`Theme` de Godot) depuis `tokens.json` ; aucune scène ne surcharge une couleur ou une taille.
### 11.2 Écrans
Accueil (tableau de bord), Matin (affectations), Rapport du soir, Événement (carte plein écran),
Clicker, Membres, Départements, Projets, Complots, Vie, Lignée, Arbre tech, Ascension,
Éditeur, Succès, Réglages. Navigation : barre basse à 5 onglets (Accueil, Société, Influence,
Vie, Plus). Portrait, actions principales dans le tiers bas.
### 11.3 Emblèmes
Générés : forme (12), motif (10), symbole (40), 2 couleurs parmi une palette contrôlée,
contour. Stockés comme `{forme, motif, symbole, couleur1, couleur2}`. Aucune image importée.
### 11.4 Accessibilité
Cibles ≥ 48 dp, contraste AA (4,5:1), taille de texte réglable (100–150 %), aucune
information portée par la couleur seule, animations réduites, haptique coupable.
### 11.5 Direction artistique et cinématique d'entrée
Style sobre et vectoriel, chaleureux : formes simples, couleurs franches, petites animations
d'interface. Au premier lancement, cinématique d'entrée de 20 à 30 s (une réunion secrète
qui s'avère être un pot de départ), passable d'un tap, rejouable dans Réglages.
Réalisée dans le moteur (`AnimationPlayer` + formes vectorielles), pas en fichier vidéo :
pas de poids ajouté, nette sur tout écran, textes traduisibles. Si une vraie vidéo est fournie
plus tard : Ogg Theora, ≤ 8 Mo (seul format lu par Godot).

## §12 Bible d'humour et contenus interdits
### 12.1 Ton
Absurde bureaucratique, sérieux de façade, chute courte. Les sociétés secrètes sont
ridiculement banales (rituels = réunions, serments = clauses de confidentialité). Cibles de
la satire : le jargon, la réunionite, l'ego, les puissants fictifs. Jamais : un groupe réel,
une religion, une origine, un handicap, une orientation.
### 12.2 Règles d'écriture
Phrases ≤ 25 mots, texte d'événement ≤ 400 caractères, choix ≤ 60 caractères, tutoiement,
écriture claire. Chaque événement a au moins un choix drôle et un choix prudent.
### 12.3 Interdits (contrôlés par QA, filtre à l'import)
Aucune personne réelle (vivante ou morte), aucune organisation réelle, aucune vraie théorie
du complot ni ses mots-clés, aucune marque réelle. Tout est explicitement fictif ; écran de
démarrage : « Toute ressemblance… est un complot ». Liste de termes bloqués dans
`data/base/filtre.json` (maintenue par QA, non affichée).

## §13 Technique
Contraintes figées (remplacent la partie Unity du prompt, D011) :
- Godot 4.x, dernière version stable au début de M0, figée dans `.godot-version` et
  `project.godot` ; GDScript typé statiquement (avertissements de type traités en erreurs).
- Rendu « Mobile » (repli « Compatibility » si un téléphone de test l'exige).
- Android API 26+, ARM64 seulement, APK signé avec une clé de version (jamais dans le dépôt).
  Pas d'AAB. APK < 100 Mo, RAM < 400 Mo, 60 i/s, portrait, hors ligne complet.
- Textes : `TranslationServer` + fichiers `.po` ; aucun texte en dur dans scènes ou scripts.
- Compilation : Godot en ligne de commande (`--headless --export-release`), en CI GitHub
  Actions et dans la session cloud. APK publiés en Release du dépôt privé.
Arborescence : `core/` (logique pure, classes `RefCounted`, aucun `Node`, testable sans scène) /
`donnees/` (chargement, validation, migrations, sauvegarde) / `jeu/` (nœuds minces, autoloads) /
`ui/` / `editeur/` / `tests/` (GUT, lancé en `--headless`).
Validation à l'exécution : validateurs GDScript écrits à la main, alignés sur les schémas JSON
de `data/schemas` ; la CI vérifie que les deux acceptent et refusent les mêmes fixtures (D006).
Nombres grands : `float` (64 bits) + affichage français (1,2 k ; 3,4 M ; 5,6 Md ; puis « aa,
ab… »). Aucune allocation par image dans `_process` des écrans fréquents.

## §14 Tests et critères QA
- Données : chaque fixture `invalid/` refusée avec le message attendu (`*.expected.txt`).
- Déterminisme : 100 journées rejouées depuis la même sauvegarde → empreinte identique.
- Sauvegarde : 200 fermetures forcées simulées pendant l'écriture → 0 perte, 0 fichier corrompu
  chargé.
- .sosec : corpus malveillant (zip bomb, chemin `../`, JSON de 10 000 niveaux, NaN, texte de
  10 Mo, ids en collision, termes interdits) → tous refusés sans plantage.
- Performance : profileur Godot + moniteurs sur 3 téléphones (M9), 60 i/s, RAM < 400 Mo.
- Contenu : passage du filtre §12.3 sur tous les fichiers de `data/base`.
