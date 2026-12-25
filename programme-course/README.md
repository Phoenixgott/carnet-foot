# Plan Course 2027

Application Android d'entraînement : marathon de Rome le 14/03/2027 en 4h15, puis finir le triathlon L du lac du Der le 19/06/2027 (1 900 m, 90 km, 21,1 km). Hors ligne, sans compte ; les données restent sur le téléphone.

Elle est faite pour quelqu'un qui n'a pas l'habitude des téléphones : gros texte, gros boutons, une question par écran, pas de jargon.

- Installer sur un Samsung : [INSTALLATION.md](INSTALLATION.md)
- Versions : [CHANGELOG.md](CHANGELOG.md)

> L'application ne remplace pas un avis médical. Consulte un médecin avant de reprendre ou d'augmenter l'entraînement.

## Modifier les dates et les objectifs

Le temps voulu à Rome se change dans l'app : **Menu**, **Mon but et mon profil**. Le reste est dans `src/config.ts` : date de début (un lundi), dates et distances des courses, volume de départ et maximal, séances par semaine, règles de charge. Les semaines, les phases et l'affûtage sont déduits de ces dates.

- Prévois 8 à 16 semaines avant le marathon et 12 à 16 semaines entre la récupération et le half. Hors de ces bornes, le plan se calcule mais n'a pas été vérifié.
- Après un changement, lance `npm test`. Les tests qui citent les dates actuelles seront à mettre à jour.
- Quelques textes citent les courses en toutes lettres (« Rome », « lac du Der ») dans `src/ui` et `src/moteur`.

**Nom de l'application** : `appName` dans `capacitor.config.json`. Ne change pas `appId` : Android y verrait une autre application, sans les données.

**Version** : `version` dans `package.json`. Il faut l'augmenter pour chaque mise à jour.

## Compiler

Node 22, Java 21 et le SDK Android 36 (`ANDROID_HOME` défini).

```bash
npm ci
npm test                       # moteur et décisions
npm run dev                    # dans le navigateur
npm run apk                    # livraison/plan-course-2027-vX.Y.Z.apk
npm run build && node scripts/parcours.mjs captures   # parcours complet au navigateur (demande Playwright)
```

Sans ordinateur, `.github/workflows/apk.yml` compile l'APK sur GitHub quand ce dossier est la racine d'un dépôt. L'APK se télécharge alors dans l'onglet Actions.

**Signature.** Une mise à jour doit porter la même signature que la version installée. La clé (`plan-course.jks` et `cle.properties`) est exclue de Git : garde-la en lieu sûr. Sur GitHub, elle passe par les secrets `CLE_JKS_BASE64` et `CLE_PROPERTIES`. Sans clé, l'APK est signé avec une clé de test.

## Organisation

| Dossier | Rôle |
|---|---|
| `src/config.ts` | Dates, but, volumes, règles de charge |
| `src/moteur/` | Moteur du plan : fonctions pures, sans interface ni stockage |
| `src/etat.ts` | Valider, refuser, modifier, noter (fonctions pures) |
| `src/stockage.ts` | Lecture et écriture sur le téléphone |
| `src/moteur/marathon.ts` | La recette du marathon, semaine par semaine, comptée à rebours depuis Rome |
| `src/moteur/pourquoi.ts` | Les explications : but de chaque semaine, raison de chaque séance |
| `src/moteur/relief.ts` | Le relief dessiné sur la fiche de séance |
| `src/moteur/clair.ts` | Traduit les séances en phrases simples |
| `src/ui/` | Écrans React ; `dessins.tsx` contient tous les dessins |
| `android/` | Projet Android (Capacitor) |

## Fonctionnement du moteur

**Le plan part du but, pas des performances.** Aucun temps de course ni volume actuel n'est demandé. 4h15 à Rome fixe toutes les vitesses à pied (formule de Riegel) : marathon 6:03/km, tranquille 6:45, doucement 7:15, bon rythme 5:50 (semi), vite 5:20 (5 km). Pour le triathlon, le but est de finir : 2:50 aux 100 m et 25 km/h, modifiables, soit 7h12 environ pour une limite de 8h00. L'app ne vérifie pas si le but est réaliste pour le coureur.

`genererPlan(contexte)` recalcule les 23 semaines à chaque changement. Une semaine validée est reprise telle quelle. Toutes les autres partent de la charge réellement faite, donc un refus se répercute sur la suite sans jamais déplacer les courses.

**La recette du marathon.** Avant Rome, `marathon.ts` donne pour chaque semaine la durée des trois courses, leurs morceaux plus rapides et la séance de vélo ou de piscine. Elle est comptée à rebours depuis la course : changer la date décale tout. Le moteur applique ensuite les règles de sécurité ci-dessous, qui peuvent raccourcir une séance, jamais l'allonger.

**Volume.** De 29 à 39,5 km de course par semaine avant Rome (4 h à 5 h 05 avec le vélo ou la piscine), longue course de 1 h 40 à 2 h 25. Ensuite, il se compte en minutes, tous sports confondus.

**Hausse limitée.** 10 % par semaine avant Rome, 15 % en phase half tous sports confondus (la hausse vient surtout du vélo et de la natation). Elle se mesure par rapport à la plus grosse des trois semaines précédentes. Comparer à la seule semaine d'avant interdirait de remonter après une semaine allégée.

**Semaines.** Trois de charge, une allégée (-27,5 % environ). Avant Rome : plus longue course trois semaines avant, puis -20 %, puis moitié moins, puis la course. Avant le triathlon, l'avant-dernière semaine est à 50 %.

**Charge réelle.**
- Séance faite : ce que tu as noté, sans dépasser le prévu.
- Séance laissée tomber : zéro.
- Séance d'une semaine validée mais non notée : comptée comme faite.
- Semaine commencée sans réponse : la proposition du premier jour est gardée d'office dès le lendemain. Elle reste modifiable (« Changer cette semaine »).
- Semaine finie avec des séances non notées : l'accueil demande « J'ai tout fait », « Je n'ai rien fait » ou une partie, pendant quatre semaines. Les semaines suivantes gardées d'office sont refaites d'après la réponse ; celles que tu as validées toi-même ne bougent pas.
- Semaine d'avant l'installation : comptée comme une semaine habituelle du programme.
- Après une coupure, le plan repart au moins à 70 % du volume de départ.
- Ressenti moyen de 8 ou plus, fatigue ou douleur signalée : pas de hausse la semaine suivante.

**Placement.** Le moteur essaie tous les jours libres et garde la répartition qui espace le mieux les efforts. Rien la veille d'une course, rien d'intense ni de long dans les deux jours avant. Avant Rome, la piscine vise le lundi (lendemain de la longue course) et le vélo le mercredi, jamais la veille d'une séance exigeante.

**Sortie longue.** 10 % de plus, au maximum, que la plus longue des 30 derniers jours, et 2h30 au plus. Quand une semaine est trop chargée, les autres courses raccourcissent d'abord, d'un quart au plus. Pour le half, la règle s'applique à partir de la 4e semaine : avant, la base du marathon suffit.

**Quatrième séance avant Rome.** Elle prend la place du quatrième footing des programmes à quatre séances. Vélo les semaines 1, 3, 5 et 6, piscine les semaines 2, 4 et 7, rien les semaines 8 et 9. Sans piscine, le vélo prend sa place, et inversement. Aucun renforcement musculaire.

**Petit volume avant le half.** Quand la semaine ne peut pas tout contenir, la course longue garde 22 % du temps, puis vient la grande sortie à vélo ; les petites séances se réduisent.

**Rappels.** `src/moteur/rappels.ts` calcule la liste (testée), `src/rappels.ts` la transmet à Android. Tout est reprogrammé à chaque changement du plan, six semaines à l'avance.

## Le programme

| Période | Contenu |
|---|---|
| 11/01 au 21/02 | Semaines 1 à 6 : une longue course, une course plus rapide, un footing, un vélo ou une piscine. Allure marathon dans la longue course dès la 2e semaine. Semaine 4 plus légère. La plus longue course (2 h 25) le 21/02. |
| 22/02 au 14/03 | Semaines 7 à 9 : -20 % avec une répétition générale le 28/02, puis moitié moins, puis Rome. |
| 15/03 au 21/03 | Aucune course à pied. Une natation et un vélo très doux, facultatifs. |
| 22/03 au 28/03 | Deux footings de 25 à 30 min très lents, une natation, un vélo facile. |
| 29/03 au 25/04 | Openlakes, semaines 1 à 4 : on reconstruit, 2 natations et 2 vélos. Enchaînement dès la 3e semaine. |
| 26/04 au 23/05 | Semaines 5 à 8 : blocs soutenus à vélo, 1 900 m d'une traite mi-mai, puis eau libre. |
| 24/05 au 06/06 | Semaines 9 et 10 : sortie de 90 km suivie de 30 min de course, puis répétition générale à l'allure du half. |
| 07/06 au 19/06 | Affûtage, puis Openlakes Champagne. |

## Sources

Consultées en décembre 2026. Les plans du commerce ne sont pas recopiés : l'application en reprend les principes communs et les adapte au but.

| Choix | Sources |
|---|---|
| Recette du marathon : volumes, longues courses, allure marathon dans la longue course, plus longue course trois semaines avant | Programmes 4h15 comparés : [Lepape-Info](https://www.lepape-info.com/entrainement/entrainement-running/plan-dentrainement-pour-un-marathon-en-4h15/), [running.life](https://running.life/entrainement/plan-marathon-4h15), [Chti Sportif](https://chti-sportif.fr/entrainement/preparation-marathon-4h15/), [PacePlotter](https://www.paceplotter.com/en/plan-marathon-4h15/), [Prépa-physique (PDF)](https://endurance.prepa-physique.net/wp-content/uploads/2022/09/PLAN-ENTRAINEMENT-MARATHON-EN-4h15.pdf), [Sprint Running](https://sprint-running.fr/plan-dentrainement-complet-pour-un-marathon-en-4h15/), [RunMotion](https://en.run-motion.com/marathon-training-plan-4h15/) (extraits), [RunDreamAchieve](https://rundreamachieve.com/running-training-plans/marathon/4-15/) |
| Vélo et piscine : quand, combien, et quand les enlever | [RunnersConnect](https://runnersconnect.net/incorporating-cycling-into-marathon-training/), [MarathonGuide](https://marathonguide.com/coach/cross-training-that-counts-bike-pool-and-elliptical-workouts-for-marathoners/), [méthode FIRST](https://www.marathon-training-program.com/three-day-program-finish/), [Hal Higdon](https://www.halhigdon.com/training-programs/marathon-training/intermediate-1-marathon/), [marathons.com](https://www.marathons.com/fr/conseils/comment-integrer-l-entrainement-croise-cross-training-dans-une-preparation-marathon_58m9), [U-Trail](https://www2.u-trail.com/plan-entrainement-marathon-noubliez-pas-lentrainement-croise) |
| 3 courses par semaine, semaine allégée toutes les 4 semaines | [Conseils course à pied, plan 12 semaines et 3 séances](https://www.conseils-courseapied.com/plan-entrainement/plan-entrainement-marathon/plan-marathon-4h00-4h15-4h30-3-seances-12-semaines.html), [Positive Nation](https://positive-nation.net/2026/06/01/preparer-marathon-4h/) |
| Sortie longue plafonnée : 2h00, 2h30 ou 2h45 selon la source | Les deux précédentes, [MyProCoach](https://support.myprocoach.net/hc/en-us/articles/360041025211-Can-I-Include-a-Marathon-into-Half-Distance-Triathlon-IRONMAN-70-3-Training) |
| Sortie longue : 10 % au-dessus de la plus longue des 30 derniers jours | [Étude du BJSM sur 5 205 coureurs, résumée par Pheidi](https://pheidi.training/articles/session-spike-injury-study/) (résumé de recherche, page non lue en entier) |
| Affûtage de deux semaines, volume réduit de 41 à 60 %, allures gardées | [Méta-analyse 2023](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10171681/) (résumé de recherche, page non lue en entier) |
| Une semaine sans courir, puis reprise sur quatre semaines | [Runsta](https://www.runsta.fr/blog/recuperation-apres-marathon.html), [Campus](https://www.campus.coach/blog/combien-de-temps-entre-deux-marathons), MyProCoach |
| 12 semaines de half, 3 semaines de charge et 1 allégée, enchaînement le samedi et course longue le dimanche | [Thomas Prommer](https://prommer.net/en/training/triathlon/ironman-70-3/training-plan-beginner/), [TriWorldHub](https://triworldhub.com/training-plans/70-3/12-week-plan/) |
| Parcours, temps limites, ravitaillements, combinaison | [Openlakes Champagne Half](https://www.openlakes.eu/openlakeschampagnehalf) et [questions fréquentes](https://www.openlakes.eu/openlakeschampagne) |

Ce sont surtout des sites d'entraîneurs, pas des études. Les études sur le vélo et la natation des coureurs n'ont été lues qu'à travers RunnersConnect : l'effet mesuré est petit, et plus faible pour la natation que pour le vélo. Aucune source ne donne de fréquence idéale pour la natation avant un marathon ; trois fois en neuf semaines traduit la demande « de temps en temps ».

## Choix et hypothèses

- Avant Rome, 4 séances par semaine : 3 courses, plus le vélo ou la piscine. À 3 séances, il ne reste que les courses.
- Les programmes comparés durent 10 à 16 semaines, le nôtre 9 : il commence donc au niveau de leur 3e ou 4e semaine, ce qui suppose l'entraînement déjà en place depuis décembre.
- Pas de semi-marathon de préparation, alors que plusieurs programmes en prévoient un : le coureur ne veut pas de plan fondé sur ses performances.
- Partir du but suppose une base au premier jour : savoir courir 1 h 40 tranquillement et environ 29 km par semaine, nager 100 m fin mars. L'accueil le dit. Ces valeurs sont dans `programme` (`src/config.ts`).
- Les séances manquées ou trop dures allègent toujours les semaines suivantes : c'est une protection contre les blessures, pas un changement de but.
- Le programme ne tient pas compte de l'âge.
- Le renforcement musculaire a été retiré à la demande du coureur.
- La demande initiale prévoyait une sortie longue de 28 à 30 km. À 6:45/km, cela ferait 3h09 à 3h22, au-delà de ce que conseillent les sources. Le plan s'arrête à 2h25, dans la fourchette de la plupart des programmes comparés (2h00 à 2h30). PacePlotter (30 km) et RunDreamAchieve (26 à 32 km) vont plus loin. Pour changer : `RECETTES` dans `src/moteur/marathon.ts` et `longueMaxMin` dans `src/config.ts`.
- La récupération dure deux semaines au lieu d'une : il reste alors exactement 12 semaines pour Openlakes.
- Phase half : 5 séances par défaut, 4 (une natation en moins) ou 6 (un footing en plus). Avec environ 9 h au plus fort, le plan reste au bas de la fourchette des plans débutants (8 à 14 h).
- « Volume divisé par deux » s'applique à la semaine du 01 au 07/03 par rapport au pic (semaine du 15 au 21/02). La semaine de Rome est encore plus légère.
- La progression de la natation (jusqu'à 1 900 m d'une traite) suit sa propre courbe. Elle part de 100 m d'une traite.
- Le site d'Openlakes donne deux seuils pour interdire la combinaison (23 et 24,5 °C) : à vérifier la semaine de la course.
- Triathlon « taille L » : 1 900 m, 90 km et 21,1 km, les distances de l'Openlakes Champagne Half.
- Le prénom et l'alias sont dans `PERSONNAGE` (`src/config.ts`).
- Couleurs : noir, orange et lignes blanches, comme une piste d'athlétisme. Les boutons orange portent un texte noir (contraste 5,9), plus lisible que du blanc. Une couleur par sport, choisie pour rester distincte en cas de daltonisme, et toujours accompagnée du nom.
- Polices Atkinson Hyperlegible (textes), dessinée pour les personnes malvoyantes, et Lexend (titres et chiffres), dessinée pour faciliter la lecture. Trois tailles de texte, demandées dès l'ouverture. Le réglage de taille d'Android est neutralisé dans l'app : il s'ajouterait au sien et couperait des mots.
- Une sauvegarde d'une version plus ancienne est convertie : les semaines sans séance notée sont recalculées. Depuis la 1.4.0, le but choisi est gardé.
- Rappels : la permission `USE_EXACT_ALARM` les fait arriver à l'heure sans écran de réglage. Le Play Store la réserve aux agendas et aux réveils : à revoir avant une éventuelle publication.
- Technique : React, TypeScript et Vite, Capacitor 8 (la version 9 demande Node 24). Sauvegarde Google désactivée, pour que les données restent sur le téléphone. La permission Internet est celle de Capacitor ; une règle de sécurité interdit toute connexion extérieure.

## Tests manuels

Sur le téléphone, avant de t'en servir :

- [ ] L'installation se termine et l'icône orange et noire avec le coureur apparaît.
- [ ] Le film du début dure environ 7 secondes ; « Passer » fonctionne ; il ne revient pas au lancement suivant.
- [ ] La taille du texte change dès qu'on la choisit. Avec la police Android au maximum, rien n'est coupé.
- [ ] Les quatre questions se remplissent sans clavier. Bloquer cinq jours affiche un message clair.
- [ ] « Oui, ça me va » enregistre la semaine 1.
- [ ] « Non, c'est trop pour moi », « Je suis fatigué » : la semaine proposée est plus légère.
- [ ] « Changer un détail » : déplacer une séance, passer à 5 séances, retirer un jour.
- [ ] Régler la date du téléphone au 12/01/2027 : la séance s'affiche. « C'est fait », un visage, « Terminer ». Remettre ensuite la date automatique.
- [ ] « Pas possible aujourd'hui » : la séance change de jour.
- [ ] Menu, « Mon programme expliqué » : les textes se lisent, les questions s'ouvrent.
- [ ] Menu : les vitesses et les temps de passage à Rome et au lac du Der sont justes.
- [ ] Fermer complètement l'app puis la rouvrir : tout est conservé.
- [ ] Bouton retour d'Android : il ferme la feuille, puis revient à l'accueil, puis quitte.
- [ ] Mode avion, puis mode sombre : tout fonctionne et se lit.
- [ ] Menu, Rappels, « Oui, préviens-moi » : Android demande l'autorisation. « Faire un essai », puis quitter l'app : le message arrive en 10 secondes environ.
- [ ] Régler l'heure du rappel un jour de séance : il arrive à l'heure, même écran éteint. Même essai après un redémarrage du téléphone.
- [ ] Copier la sauvegarde, tout effacer, la remettre : tout revient.
