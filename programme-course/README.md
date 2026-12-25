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
| `src/moteur/clair.ts` | Traduit les séances en phrases simples |
| `src/ui/` | Écrans React ; `dessins.tsx` contient tous les dessins |
| `android/` | Projet Android (Capacitor) |

## Fonctionnement du moteur

**Le plan part du but, pas des performances.** Aucun temps de course ni volume actuel n'est demandé. 4h15 à Rome fixe toutes les vitesses à pied (formule de Riegel) : marathon 6:03/km, tranquille 6:45, doucement 7:15, bon rythme 5:50 (semi), vite 5:20 (5 km). Pour le triathlon, le but est de finir : 2:50 aux 100 m et 25 km/h, modifiables, soit 7h12 environ pour une limite de 8h00. L'app ne vérifie pas si le but est réaliste pour le coureur.

`genererPlan(contexte)` recalcule les 23 semaines à chaque changement. Une semaine validée est reprise telle quelle. Toutes les autres partent de la charge réellement faite, donc un refus se répercute sur la suite sans jamais déplacer les courses.

**Volume.** De 32 à 45 km de course par semaine avant Rome, sortie longue de 15 à 23 km. Ensuite, il se compte en minutes, tous sports confondus.

**Hausse limitée.** 10 % par semaine avant Rome, 15 % en phase half tous sports confondus (la hausse vient surtout du vélo et de la natation). Elle se mesure par rapport à la plus grosse des trois semaines précédentes. Comparer à la seule semaine d'avant interdirait de remonter après une semaine allégée.

**Semaines.** Trois de charge, une allégée (-27,5 %). L'avant-dernière semaine d'une phase est à 50 % de volume, la dernière contient la course.

**Charge réelle.**
- Séance faite : ce que tu as noté, sans dépasser le prévu.
- Séance laissée tomber : zéro.
- Séance d'une semaine validée mais non notée : comptée comme faite.
- Semaine commencée sans réponse : la proposition du premier jour est gardée d'office dès le lendemain. Elle reste modifiable (« Changer cette semaine »).
- Semaine finie avec des séances non notées : l'accueil demande « J'ai tout fait », « Je n'ai rien fait » ou une partie, pendant quatre semaines. Les semaines suivantes gardées d'office sont refaites d'après la réponse ; celles que tu as validées toi-même ne bougent pas.
- Semaine d'avant l'installation : comptée comme une semaine habituelle du programme.
- Après une coupure, le plan repart au moins à 70 % du volume de départ.
- Ressenti moyen de 8 ou plus, fatigue ou douleur signalée : pas de hausse la semaine suivante.

**Placement.** Le moteur essaie tous les jours libres et garde la répartition qui espace le mieux les efforts. Rien la veille d'une course, rien d'intense ni de long dans les deux jours avant.

**Sortie longue.** 10 % de plus, au maximum, que la plus longue des 30 derniers jours, et 2h45 au plus. Pour le half, la règle s'applique à partir de la 4e semaine : avant, la base du marathon suffit.

**Quatrième séance avant Rome.** Vélo tranquille les semaines impaires, piscine les semaines paires. Sans vélo ou sans piscine, le programme garde ce qui est possible. Aucun renforcement musculaire.

**Petit volume avant le half.** Quand la semaine ne peut pas tout contenir, la course longue garde 22 % du temps, puis vient la grande sortie à vélo ; les petites séances se réduisent.

**Rappels.** `src/moteur/rappels.ts` calcule la liste (testée), `src/rappels.ts` la transmet à Android. Tout est reprogrammé à chaque changement du plan, six semaines à l'avance.

## Le programme

| Période | Contenu |
|---|---|
| 11/01 au 28/02 | 3 courses par semaine : une facile, une rapide (fractionné ou allure semi), une longue. Plus une séance qui alterne : vélo tranquille les semaines impaires, piscine les semaines paires. Allure marathon en fin de sortie longue dès la 4e semaine. |
| 01/03 au 14/03 | Affûtage : volume divisé par deux, allure de course gardée en petite quantité. Marathon de Rome. |
| 15/03 au 21/03 | Aucune course à pied. Une natation et un vélo très doux, facultatifs. |
| 22/03 au 28/03 | Deux footings de 25 à 30 min très lents, une natation, un vélo facile. |
| 29/03 au 25/04 | Openlakes, semaines 1 à 4 : on reconstruit, 2 natations et 2 vélos. Enchaînement dès la 3e semaine. |
| 26/04 au 23/05 | Semaines 5 à 8 : blocs soutenus à vélo, 1 900 m d'une traite mi-mai, puis eau libre. |
| 24/05 au 06/06 | Semaines 9 et 10 : sortie de 90 km suivie de 30 min de course, puis répétition générale à l'allure du half. |
| 07/06 au 19/06 | Affûtage, puis Openlakes Champagne. |

## Sources

Consultées le 25/12/2026. Les plans du commerce ne sont pas recopiés : l'application en reprend les principes communs et les adapte au but.

| Choix | Sources |
|---|---|
| 3 courses par semaine, allure marathon dans les sorties longues, semaine allégée toutes les 4 semaines | [Conseils course à pied, plan 12 semaines et 3 séances](https://www.conseils-courseapied.com/plan-entrainement/plan-entrainement-marathon/plan-marathon-4h00-4h15-4h30-3-seances-12-semaines.html), [Positive Nation](https://positive-nation.net/2026/06/01/preparer-marathon-4h/) |
| Sortie longue plafonnée : 2h00, 2h30 ou 2h45 selon la source | Les deux précédentes, [MyProCoach](https://support.myprocoach.net/hc/en-us/articles/360041025211-Can-I-Include-a-Marathon-into-Half-Distance-Triathlon-IRONMAN-70-3-Training) |
| Sortie longue : 10 % au-dessus de la plus longue des 30 derniers jours | [Étude du BJSM sur 5 205 coureurs, résumée par Pheidi](https://pheidi.training/articles/session-spike-injury-study/) (résumé de recherche, page non lue en entier) |
| Affûtage de deux semaines, volume réduit de 41 à 60 %, allures gardées | [Méta-analyse 2023](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10171681/) (résumé de recherche, page non lue en entier) |
| Une semaine sans courir, puis reprise sur quatre semaines | [Runsta](https://www.runsta.fr/blog/recuperation-apres-marathon.html), [Campus](https://www.campus.coach/blog/combien-de-temps-entre-deux-marathons), MyProCoach |
| 12 semaines de half, 3 semaines de charge et 1 allégée, enchaînement le samedi et course longue le dimanche | [Thomas Prommer](https://prommer.net/en/training/triathlon/ironman-70-3/training-plan-beginner/), [TriWorldHub](https://triworldhub.com/training-plans/70-3/12-week-plan/) |
| Parcours, temps limites, ravitaillements, combinaison | [Openlakes Champagne Half](https://www.openlakes.eu/openlakeschampagnehalf) et [questions fréquentes](https://www.openlakes.eu/openlakeschampagne) |

Aucune source ne donne de fréquence idéale pour la natation avant un marathon. Une semaine sur deux traduit la demande « de temps en temps ».

## Choix et hypothèses

- Avant Rome, 4 séances par semaine : 3 courses, plus le vélo ou la piscine en alternance. À 3 séances, il ne reste que les courses.
- Partir du but suppose une base au premier jour : savoir courir 15 km et environ 32 km par semaine, nager 100 m fin mars. L'accueil le dit. Ces valeurs sont dans `programme` (`src/config.ts`).
- Les séances manquées ou trop dures allègent toujours les semaines suivantes : c'est une protection contre les blessures, pas un changement de but.
- Le programme ne tient pas compte de l'âge.
- Le renforcement musculaire a été retiré à la demande du coureur.
- La demande initiale prévoyait une sortie longue de 28 à 30 km. À 6:45/km, cela ferait 3h09 à 3h22, au-delà de ce que conseillent les sources. Le plan s'arrête à 2h45. Pour revenir en arrière : `longueMaxMin` dans `src/config.ts`.
- La récupération dure deux semaines au lieu d'une : il reste alors exactement 12 semaines pour Openlakes.
- Phase half : 5 séances par défaut, 4 (une natation en moins) ou 6 (un footing en plus). Avec environ 9 h au plus fort, le plan reste au bas de la fourchette des plans débutants (8 à 14 h).
- « Volume divisé par deux » s'applique à la semaine du 01 au 07/03 par rapport au pic. La semaine de Rome est encore plus légère.
- La progression de la natation (jusqu'à 1 900 m d'une traite) suit sa propre courbe. Elle part de 100 m d'une traite.
- Le site d'Openlakes donne deux seuils pour interdire la combinaison (23 et 24,5 °C) : à vérifier la semaine de la course.
- Triathlon « taille L » : 1 900 m, 90 km et 21,1 km, les distances de l'Openlakes Champagne Half.
- Le prénom et l'alias sont dans `PERSONNAGE` (`src/config.ts`).
- Police Atkinson Hyperlegible, dessinée pour les personnes malvoyantes. Trois tailles de texte, demandées dès l'ouverture. Le réglage de taille d'Android est neutralisé dans l'app : il s'ajouterait au sien et couperait des mots.
- Une sauvegarde d'une version plus ancienne est convertie : le but revient à 4h15 et les semaines sans séance notée sont recalculées.
- Rappels : la permission `USE_EXACT_ALARM` les fait arriver à l'heure sans écran de réglage. Le Play Store la réserve aux agendas et aux réveils : à revoir avant une éventuelle publication.
- Technique : React, TypeScript et Vite, Capacitor 8 (la version 9 demande Node 24). Sauvegarde Google désactivée, pour que les données restent sur le téléphone. La permission Internet est celle de Capacitor ; une règle de sécurité interdit toute connexion extérieure.

## Tests manuels

Sur le téléphone, avant de t'en servir :

- [ ] L'installation se termine et l'icône jaune avec la tulipe rouge apparaît.
- [ ] Le film du début dure environ 7 secondes ; « Passer » fonctionne ; il ne revient pas au lancement suivant.
- [ ] La taille du texte change dès qu'on la choisit. Avec la police Android au maximum, rien n'est coupé.
- [ ] Les quatre questions se remplissent sans clavier. Bloquer cinq jours affiche un message clair.
- [ ] « Oui, ça me va » enregistre la semaine 1.
- [ ] « Non, c'est trop pour moi », « Je suis fatigué » : la semaine proposée est plus légère.
- [ ] « Changer un détail » : déplacer une séance, passer à 5 séances, retirer un jour.
- [ ] Régler la date du téléphone au 12/01/2027 : la séance s'affiche. « C'est fait », un visage, « Terminer ». Remettre ensuite la date automatique.
- [ ] « Pas possible aujourd'hui » : la séance change de jour.
- [ ] Menu : les vitesses et les temps de passage à Rome et au lac du Der sont justes.
- [ ] Fermer complètement l'app puis la rouvrir : tout est conservé.
- [ ] Bouton retour d'Android : il ferme la feuille, puis revient à l'accueil, puis quitte.
- [ ] Mode avion, puis mode sombre : tout fonctionne et se lit.
- [ ] Menu, Rappels, « Oui, préviens-moi » : Android demande l'autorisation. « Faire un essai », puis quitter l'app : le message arrive en 10 secondes environ.
- [ ] Régler l'heure du rappel un jour de séance : il arrive à l'heure, même écran éteint. Même essai après un redémarrage du téléphone.
- [ ] Copier la sauvegarde, tout effacer, la remettre : tout revient.
