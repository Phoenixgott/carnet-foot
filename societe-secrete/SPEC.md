# SOCIÉTÉ SECRÈTE — Spécification

Statut : **v0.1, proposée**. Chaque agent lit uniquement sa section (voir `agents/<nom>.md`).
Les chiffres de §5 sont des propositions du designer gestion, pré-simulées (voir LOG), à
confirmer par le simulateur C# en M5. Toute valeur citée ici vit dans `/data/*.json`, jamais
dans le code.

| § | Section | Propriétaire |
|---|---|---|
| 1 | Vision et piliers | Orchestrateur |
| 2 | Boucles de jeu | Designer gestion |
| 3 | Temps et horloge | Designer gestion |
| 4 | Gestion (cœur) | Designer gestion |
| 5 | Feuille d'économie | Designer gestion |
| 6 | Clicker, Ascension, héritages | Designer gestion |
| 7 | Vie du personnage, succession | Designer gestion + Auteur |
| 8 | Moteur d'événements | Architecte données |
| 9 | Arbre des complots | Designer gestion + Auteur |
| 10 | Saisons | Auteur |
| 11 | Succès | Auteur |
| 12 | Mini-jeux | Designer UI + Dev gameplay |
| 13 | Éditeur, partage, sécurité | Dev éditeur + QA |
| 14 | Sauvegarde, hors ligne, déterminisme | Architecte données |
| 15 | UI, design tokens, emblèmes, accessibilité | Designer UI |
| 16 | Bible d'humour et contenus interdits | Auteur + QA |
| 17 | Technique et budgets | Orchestrateur + QA |
| 18 | Glossaire | — |

---

## 1. Vision et piliers

Le joueur dirige une société secrète **fictive et absurde** : façades commerciales, membres,
départements, opérations, complots ridicules (« imposer la chaussette dépareillée »). Il vit
aussi la vie de son dirigeant, de 25 ans jusqu'à sa mort, puis celle de ses héritiers.

Piliers, dans l'ordre de priorité :
1. **Gestion d'abord.** Chaque décision de gestion a un effet chiffré visible dans la journée.
2. **Une journée = une petite histoire** de moins de 2 minutes.
3. **Long terme profond** : Ascensions, héritages, lignée, plus de 150 heures de contenu.
4. **Le joueur est auteur** : il crée ses sociétés, membres, événements et complots sans code.
5. **Humour bureaucratique**, jamais de vraie personne ni de vraie théorie du complot.

Hors périmètre : multijoueur en ligne, serveur, classement, achats intégrés.

## 2. Boucles de jeu

| Échelle | Durée réelle | Contenu |
|---|---|---|
| Seconde | continue | Façades produisent des écus ; toucher le sceau produit un bonus (clicker). |
| Journée | 60–120 s | Briefing (événement), 3 points d'action, résolution, rapport, sauvegarde. |
| Saison | 7 journées | Modificateurs saisonniers, objectif de saison, événement de saison. |
| Année | 28 journées | Le dirigeant vieillit d'un an, bilan annuel, anniversaire. |
| Vie | ~55 ans de jeu ≈ 1 540 journées ≈ 35–45 h | Mort, succession, lignée. |
| Ascension | 10–15 h (la 1re) | Dissolution de la société, gain de Sceaux, héritages. |

## 3. Temps et horloge

- **Temps réel** : seule la production des façades et le clicker en dépendent (écus/s).
- **Temps de jeu** : la journée avance quand le joueur touche « Clore la journée ». Durée
  minimale d'une journée : `economie.journee.dureeMinSec` = 20 s (anti-enchaînement).
- Hors ligne : seule la production des façades tourne (voir §14). Les journées n'avancent
  jamais hors ligne (le dirigeant ne vieillit pas pendant que le joueur dort).

### Déroulé d'une journée (M1)
1. **Matin** : 1 événement tiré (§8), choix du joueur.
2. **Bureau** : 3 points d'action (PA) : assigner un membre, lancer/accélérer un projet,
   améliorer un département, recruter, action de vie. Clicker libre, sans limite.
3. **Soir** : résolution des projets, salaires, variation du Soupçon et de la Loyauté,
   0 ou 1 événement du soir (probabilité `evenements.probaSoir` = 35 %).
4. **Nuit** : rapport (4 lignes max, chiffres en vert/rouge + icône), sauvegarde.

## 4. Gestion (cœur du jeu)

### 4.1 Ressources
Règle M4 : chaque ressource a **une source, un puits et une conséquence visibles**.

| Ressource | Sources | Puits | Conséquence |
|---|---|---|---|
| Écus (trésorerie) | Façades, sceau tapé, projets | Façades, salaires, départements, projets | Salaires impayés : Loyauté −10/jour |
| Influence | Communication, projets, complots | Recrutement d'élite, complots, étouffer une affaire | Débloque les paliers de complots |
| Savoir | Recherche (compétence des membres) | Arbre technologique | Débloque améliorations et façades |
| Soupçon (0–100) | Opérations, projets risqués, membres bavards | Communication, couvertures, événements | Paliers 25/50/75/100 (§4.5) |
| Loyauté (moyenne des membres) | Salaires payés, succès, fêtes | Échecs, ambition, Soupçon élevé | < 30 : trahisons possibles |
| Bas de laine (fortune perso) | Traitement de dirigeant (% trésorerie/jour) | Vie privée, héritage | Transmis à l'héritier (§7) |
| Sceaux | Ascension | Héritages | Bonus permanents (§6) |

### 4.2 Membres
Attributs : nom généré, âge, rang, 1–2 traits, Compétence, Loyauté, Discrétion, Ambition
(0–100), salaire/journée, département, statut (actif, en mission, blessé, traître, parti).
- Capacité de départ : 3 membres (M1). Augmente avec l'amélioration « Siège » jusqu'à 40.
- Traits (exemples) : Bavard (Discrétion −20), Ponctuel, Paranoïaque, Joueur de belote,
  Ancien notaire (+15 Compétence en Trésorerie). Liste dans `data/traits.json`.
- Un membre dont Ambition > Loyauté + 40 peut tenter un putsch (événement en chaîne).

### 4.3 Départements
Six départements, niveau 1–10, chef = un membre (sa Compétence pondère l'effet).
M1 n'ouvre que Trésorerie et Communication.

| Département | Effet par niveau (× Compétence du chef / 100) |
|---|---|
| Trésorerie | +8 % production des façades |
| Communication | −0,6 Soupçon/journée, +2 Influence/journée |
| Recrutement | +1 candidat proposé (max 5), +3 qualité moyenne |
| Renseignement | Révèle la probabilité des choix risqués dès niv. 1 ; −3 % d'échec |
| Recherche | +4 Savoir/journée |
| Opérations | +1 emplacement de projet tous les 2 niveaux |

Coût d'amélioration : `coutBase × 2,2^(niveau−1)` (coutBase par département dans
`data/departements.json`).

### 4.4 Projets
Durée 1–10 journées, coût en écus et parfois Influence, 1–3 membres assignés.
`chance = clamp(base + Σ(compétence pertinente − 50)/4 + bonus Renseignement, 5 %, 95 %)`.
Succès : récompense ; échec : moitié du coût perdue, Soupçon +`risque`. Le joueur voit la
chance avant de lancer (pas de calcul caché).

### 4.5 Risques
| Soupçon | Effet |
|---|---|
| 0–24 | Rien |
| 25–49 | Événements « Voisin curieux » débloqués |
| 50–74 | Production −10 %, enquêteur fictif récurrent |
| 75–99 | Projets risqués interdits, chaîne « Perquisition » possible |
| 100 | **Grande Fuite** : −40 % trésorerie, 1 membre part, Soupçon ramené à 60. Jamais de fin de partie. |

### 4.6 Tableau de bord
Écran d'accueil : trésorerie et écus/s, 4 jauges (Influence, Savoir, Soupçon, Loyauté) avec
flèche de tendance sur 7 journées, projets en cours (barre + jours restants), alertes
(3 max, triées par gravité), bouton « Clore la journée ». Graphique 28 journées au toucher.

### 4.7 Arbre technologique
~60 nœuds en 4 branches (Finance, Discrétion, Personnel, Occulte-administratif), payés en
Savoir. Coût du nœud n de profondeur d : `40 × 1,9^d`. Données : `data/tech.json`.

### 4.8 Recrutement
Action « Recruter » (1 PA) : propose `2 + niv. Recrutement` candidats générés (graine du jour).
Embaucher : prime = 5 × salaire. Candidats d'élite (Compétence > 80) coûtent de l'Influence.

## 5. Feuille d'économie (proposée)

Monnaie : **écus** (fictifs). Nombres stockés en `double` (cf. D005), affichés en notation
française courte : 1,2 k ; 3,4 M ; 5,6 Md ; 7,8 Bn ; au-delà, notation scientifique.

### 5.1 Façades (générateurs)
Coût de la n-ième unité : `cout × 1,17^n`. Production en écus/s.

| # | Façade | Coût de base | Production/s | Débloquée |
|---|---|---|---|---|
| 1 | Kiosque à journaux | 15 | 0,1 | départ |
| 2 | Laverie automatique | 110 | 1 | départ |
| 3 | Boulangerie de quartier | 1 200 | 8 | 500 écus cumulés |
| 4 | Cabinet de conseil vague | 13 000 | 45 | 5 k |
| 5 | Agence de voyages sans destination | 140 000 | 250 | 50 k |
| 6 | Club de golf miniature | 1,5 M | 1 400 | 500 k |
| 7 | Fondation culturelle | 22 M | 7 500 | 5 M |
| 8 | Banque très privée | 350 M | 40 000 | 50 M |
| 9 | Observatoire des nuages | 5 Md | 220 000 | 500 M |
Façades 10–14 débloquées par les Cercles d'Ascension (§6).

### 5.2 Améliorations de façades
À chaque décade d'écus cumulés (1 k, 10 k, 100 k…), une amélioration ×1,6 sur toute la
production devient achetable pour 3 × le seuil. Améliorations spécifiques par façade
(×2 à 10, 25, 50, 100 unités) dans `data/facades.json`.

### 5.3 Clicker
Toucher le sceau : `1 + 1 % de la production/s` (améliorable à 5 % par l'arbre tech).
Plafond de comptage : 12 touchers/s (anti-autoclicker, ignore le surplus).

### 5.4 Cibles de temps (critères des paliers)

| Mesure | Cible | Vérifiée en |
|---|---|---|
| Une journée complète | 60–120 s, jamais > 2 min | M1 |
| Première façade 3 | 3–5 min | M5 |
| Premier projet réussi | journée 2–3 | M4 |
| Première Ascension | 10–15 h (joueur type simulé) | M5 |
| Ascensions suivantes | 6–10 h chacune | M5 |
| Vie complète d'un dirigeant | 35–45 h | M6 |
| Contenu total (10 Cercles) | > 150 h | M10 |
| Session type | 5–15 min | M10 |

Joueur type simulé : 2 touchers/s pendant 35 % du temps actif, achats au meilleur
rendement, 1 journée / 90 s, choix d'événements au hasard pondéré.
Pré-simulation (Python, hors projet) : seuil 1 000 Md atteint en 15,1 h sans gestion,
10,1 h avec multiplicateur de gestion ×1,5, 8,3 h avec gestion progressive ×1→×3. La
gestion doit apporter ×1,3 à ×1,6 en moyenne sur la 1re Ascension pour rester dans 10–15 h.

### 5.5 Coûts courants
- Salaire de base : 2 écus/journée × 1,9^(rang−1) × (1 + Compétence/100) ; indexé sur la
  production : `max(base, 0,5 % × production/s × 90)`.
- Traitement du dirigeant : 1 % de la trésorerie/journée versé au bas de laine
  (réglable 0–5 %, au-delà Loyauté −1/journée par point).

## 6. Clicker, Ascension et héritages

- **Condition** : écus cumulés pendant la société ≥ `1e12 × 8^(c−1)` (c = Cercle visé).
- **Gain** : `Sceaux = floor(√(écus cumulés / 1e10))` → 10 Sceaux au seuil du Cercle I.
- **Réinitialisé** : trésorerie, façades, améliorations, niveaux de départements, projets,
  Soupçon (→ 0), membres (sauf 1 « Gardien » si héritage acquis), arbre tech hors nœuds
  marqués « permanent ».
- **Conservé** : Sceaux, héritages, succès, dirigeant et sa vie, bas de laine, complots
  accomplis (trophées), sociétés créées dans l'éditeur.
- Chaque Sceau non dépensé : +2 % production. Les héritages (~40 nœuds, `data/heritages.json`)
  coûtent 1–50 Sceaux. Exemples : Carnet d'adresses (+1 candidat), Caisse noire
  (départ avec 10 k écus), Cave voûtée (hors ligne à 60 %), Gardien, Mémoire d'archiviste
  (garde 1 niveau de chaque département).
- **10 Cercles** (I à X) : chacun débloque 1 façade, 1 branche de complots, 1 mini-jeu ou
  un département renforcé.
- Après Ascension, le joueur refonde : nouveau nom, devise, emblème (éditeur, §13).

## 7. Vie du personnage et succession

- **Stats** (0–100) : Santé, Bonheur, Intelligence, Charisme, Discrétion. Âge de départ 25.
- 1 **action de vie** par journée (coûte 1 PA) : sport, lecture, sortie, médecin, vacances,
  rencontre, mariage, enfant, achat de biens fictifs, retraite anticipée.
- Les stats perso modulent la gestion : Charisme → Loyauté des membres, Intelligence →
  Savoir, Discrétion → Soupçon, Santé → PA (Santé < 30 : 2 PA).
- **Mort** : probabilité annuelle `0,0005 × e^(0,085 × (âge−25)) × (1 + (50−Santé)/100)`,
  tirée au bilan annuel. Espérance ≈ 80 ans.
- **Succession** : héritier ≥ 18 ans parmi enfants ou « dauphin » (membre adopté, Loyauté
  ≥ 80). Hérite du bas de laine × (1 − 30 % + 5 % par nœud « Fiducie »), stats = moyenne
  parent/hasard ±15. Loyauté des membres −15. Sans héritier : **Régence**, un membre prend
  la tête et devient le personnage joué. Jamais de fin de partie.
- Lignée : arbre généalogique consultable, épitaphe générée (Auteur).

## 8. Moteur d'événements

- Un événement = conditions, poids, cooldown, choix (2–4), issues pondérées, effets.
- **Conditions** : arbre `all`/`any`/`not` de comparaisons `{var, op, val}`. Pas de script,
  pas d'expression en texte. Variables autorisées : liste blanche (`res.*`, `perso.*`,
  `societe.*`, `saison`, `journee`, `cercle`, `flag.*`, `membre.count(...)`).
- **Effets** : liste blanche d'opérations (`add`, `mul`, `set`, `flag`, `chain`,
  `recruit`, `minigame`, `achievement`, `memberStat`) bornées par le validateur.
- **Tirage** : candidats = événements dont conditions vraies et cooldown écoulé ;
  tirage pondéré avec le flux PRNG `events` de la journée.
- **Chaînes** : un effet `chain {id, delai}` programme un événement à la journée J+délai ;
  il passe avant le tirage normal.
- **Cooldown** en journées ; `unique: true` = une fois par vie, `uniqueRun` = une fois par
  société.
- Critère M3 : même graine + mêmes choix ⇒ même état final (hash identique).

## 9. Arbre des complots

Complots = objectifs longs (10–60 journées), en étapes. Chaque étape est un projet spécial
qui exige Influence et produit Soupçon. Accomplir un complot : bonus permanent pour la
société + trophée conservé à l'Ascension.
- 5 branches de départ : Absurde quotidien, Bureaucratie, Gastronomie, Météo de bureau,
  Mode. Exemples : « Monopole mondial du trombone », « Rendre la réunion de 8 h obligatoire
  le dimanche », « Faire adopter le pain au fromage par l'Académie fictive du goût ».
- Paliers d'accès par Influence : 50 / 250 / 1 000 / 5 000 / 25 000.
- Créables et modifiables dans l'éditeur (§13).

## 10. Saisons

Année = Printemps, Été, Automne, Hiver (7 journées chacune).
| Saison | Modificateur |
|---|---|
| Printemps | Recrutement +1 candidat |
| Été | Façades « loisirs » +15 %, Discrétion −5 |
| Automne | Projets −10 % de durée |
| Hiver | Recherche +20 %, Santé −2/journée sans action santé |
Chaque saison a 1 objectif optionnel (récompense Influence) et un pool d'événements propre.
Fêtes calendaires réelles : voir Q09.

## 11. Succès

50 en M8, 150 à terme. Catégories : Gestion, Vie, Complots, Clicker, Éditeur, Absurde.
Données : `data/succes.json` (id, conditions au format §8, icône par jeton, secret oui/non).
Les succès sont désactivés dans le mode Bac à sable (§13).

## 12. Mini-jeux

Durée ≤ 60 s, une main, déclenchés par un événement ou un projet ; résultat = multiplicateur
0,5 à 1,5 sur l'issue. Toujours un bouton « Passer » (issue ×1).
1. **Déchiffrage** : retrouver un mot codé par substitution.
2. **Filature** : toucher au bon rythme pour rester caché.
3. **Mot de passe** : mémoriser une suite de gestes de poignée de main.
4. **Tri de dossiers** : glisser à gauche/droite (« À brûler » / « À classer »).
5. **Négociation** : choisir une réplique en temps limité.
M8 livre 1, 2 et 4.

## 13. Éditeur, partage, sécurité

### 13.1 Éditeur intégré
Formulaires pour : société (nom, devise, emblème, noms des rangs, noms des départements),
membres, événements, complots, noms de façades. Aperçu en direct, validation en direct
(erreur sous le champ, en français clair).
- **Mode normal** : contenus bornés (effets ≤ bornes de `data/bornes.json`), succès actifs.
- **Mode Bac à sable** : bornes élargies, succès désactivés, badge visible.

### 13.2 Format .sosec
Archive ZIP : `manifest.json` + `contenu/*.json`.
Manifeste : `format`, `version`, `type`, `id`, `pseudo`, `cree`, `sha256` du contenu.

### 13.3 Validation à l'import (refus = message clair + raison exacte)
- Taille ≤ 1 Mo compressé, ≤ 4 Mo décompressé, ≤ 200 entrées, ratio ≤ 20.
- Chemins : `[a-z0-9_\-/]+\.json`, sans `..`, sans chemin absolu, sans lien.
- JSON : profondeur ≤ 20, chaînes ≤ 500 caractères, champs inconnus refusés, schéma §data.
- Hash SHA-256 conforme ; identifiants préfixés par l'id du paquet (aucune collision).
- Contenus : liste de termes interdits (`data/moderation/termes.json`), aucune URL.
- Import en quarantaine, aperçu, confirmation explicite.
- **Signalement** : masquer localement, bloquer un pseudo (voir Q08).

## 14. Sauvegarde, hors ligne, déterminisme

- **Atomique** : écrire `save.tmp` → flush → renommer en `save.json`; la précédente
  devient `save.bak`. Enveloppe : `{version, ecrit, sha256, donnees}`.
- Chargement : vérifier hash → sinon `save.bak` → sinon dernière sauvegarde de journée.
- **Moments** : fermeture/pause (`OnApplicationPause(true)`, perte de focus, quit),
  fin de journée, toutes les 30 s, après chaque achat important.
- **Migrations** : `vN → vN+1`, chaîne de fonctions pures testées sur des sauvegardes
  figées dans `/tests/fixtures/saves/`.
- **Hors ligne** : production des façades à 50 % (60 % avec héritage), plafonnée à 48 h,
  horloge recalée si l'heure système recule (pas de gain négatif ni de triche par avance :
  écart > 48 h = 48 h). Écran « Pendant votre absence ».
- **Déterminisme** : PRNG maison PCG32 ; graine de journée = SplitMix64(graine partie,
  n° journée, flux). Flux séparés : `events`, `recruit`, `projects`, `life`, `names`.
  Interdits dans la logique : `UnityEngine.Random`, `System.Random`, `DateTime.Now`,
  itération de `Dictionary` non triée, `float`.

## 15. UI, design tokens, emblèmes, accessibilité

- UI Toolkit (UXML/USS). Portrait, une main : actions principales dans le tiers bas.
- Navigation basse à 5 onglets : Bureau, Équipe, Opérations, Vie, Plus.
- **Jetons** dans `data/tokens.json`, 3 niveaux : primitifs (`couleur.encre.900`,
  `espace.4`), sémantiques (`surface.fond`, `texte.principal`, `etat.danger`),
  composants (`bouton.principal.fond`). Un générateur produit les USS. Modes clair/sombre =
  deux jeux de sémantiques sur les mêmes primitifs.
- Cibles tactiles ≥ 48 dp, contraste AA (4,5:1), taille de texte 100–200 %, réduction des
  animations, l'information n'est jamais portée par la couleur seule, vibrations
  désactivables.
- **Emblèmes** : jeton = forme (écu, cercle, losange, hexagone, bannière) × bordure ×
  symbole (clé, plume, chouette, sablier, ancre, champignon, trombone…) × 2 couleurs de la
  palette × motif. Dessinés en vectoriel (Painter2D), générables par graine. Interdit :
  symboles réels d'organisations existantes, œil dans un triangle.

## 16. Bible d'humour et contenus interdits

**Ton** : satire bureaucratique, absurde, bienveillante. Le comique vient des procédures
(formulaires en triple exemplaire, comptes rendus de réunion, poignées de main ratées), du
décalage entre le sérieux du secret et la banalité des objectifs.
- Phrases courtes. Une blague par texte, pas plus. Pas de clin d'œil au joueur sur le code.
- Noms : jeux de mots doux (Ordre du Trombone Éternel, Confrérie de la Pause Café).

**Interdits absolus** (rejet QA) :
- Toute personne réelle, vivante ou morte, nommée ou reconnaissable.
- Toute organisation réelle (secrète ou non), marque, parti, religion.
- Toute théorie du complot réelle, même parodiée ou retournée.
- Événements tragiques réels, violence graphique, contenu sexuel, drogues, haine,
  moquerie de groupes protégés, conseils médicaux ou financiers présentés comme réels.

## 17. Technique et budgets (figés)

- Unity 6 LTS (dernière disponible au démarrage de M0), C#, IL2CPP, ARM64, Android API 26+.
- Newtonsoft.Json (com.unity.nuget.newtonsoft-json), Unity Localization, UI Toolkit.
- Budgets : APK < 100 Mo (cible 60), mémoire < 400 Mo, 60 i/s, résolution d'une journée
  < 50 ms, sauvegarde < 30 ms sur le fil principal, 0 allocation GC par image en régime
  stable sur l'écran Bureau.
- Assemblies séparées : `Core` (logique pure, sans UnityEngine, testable en EditMode),
  `Data`, `Game`, `UI`, `Editor` (éditeur intégré), `Tests`.

## 18. Glossaire

PA : point d'action. Cercle : rang d'Ascension. Façade : générateur d'écus.
Bas de laine : fortune personnelle du dirigeant. Gardien : membre conservé à l'Ascension.
.sosec : paquet de contenu partageable.
