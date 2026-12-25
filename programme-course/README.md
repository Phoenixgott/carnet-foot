# Plan Course 2027

Application Android d'entraînement : marathon de Rome le 14/03/2027, puis half au lac du Der le 19/06/2027. Hors ligne, sans compte ; les données restent sur le téléphone.

- Installer sur un Samsung : [INSTALLATION.md](INSTALLATION.md)
- Versions : [CHANGELOG.md](CHANGELOG.md)

> L'application ne remplace pas un avis médical. Consulte un médecin avant de reprendre ou d'augmenter l'entraînement.

## Modifier les dates et les objectifs

Tout est dans `src/config.ts` : date de début (un lundi), dates et distances des courses, objectif (255 minutes = 4h15), objectifs de repli, séances par semaine, règles de charge. Les semaines, les phases et l'affûtage sont déduits de ces dates.

- Prévois 8 à 16 semaines avant le marathon et 10 à 16 semaines entre la récupération et le half. Hors de ces bornes, le plan se calcule mais n'a pas été vérifié.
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
| `src/config.ts` | Dates, objectifs, règles de charge |
| `src/moteur/` | Moteur du plan : fonctions pures, sans interface ni stockage |
| `src/etat.ts` | Valider, refuser, modifier, noter (fonctions pures) |
| `src/stockage.ts` | Lecture et écriture sur le téléphone |
| `src/ui/` | Écrans React |
| `android/` | Projet Android (Capacitor) |

## Fonctionnement du moteur

`genererPlan(contexte)` recalcule les 23 semaines à chaque changement. Une semaine validée est reprise telle quelle. Toutes les autres partent de la charge réellement faite, donc un refus se répercute sur la suite sans jamais déplacer les courses.

**Volume.** En phase marathon, il se compte en km de course ; ensuite, en minutes tous sports confondus.

**Hausse de 10 % maximum.** Elle se mesure par rapport à la plus grosse des trois semaines précédentes. Comparer à la seule semaine d'avant interdirait de remonter après une semaine allégée.

**Semaines.** Trois de charge, une allégée (-27,5 %). L'avant-dernière semaine d'une phase est à 50 % de volume, la dernière contient la course.

**Charge réelle.**
- Séance faite : ce que tu as noté, sans dépasser le prévu.
- Séance « pas cette fois » : zéro.
- Séance d'une semaine validée mais non notée : comptée comme faite.
- Semaine jamais validée ni notée : zéro. Après une coupure, le plan repart à 70 % de la base.
- Ressenti moyen de 8 ou plus, fatigue ou douleur signalée : pas de hausse la semaine suivante.

**Placement.** Le moteur essaie tous les jours libres et garde la répartition qui espace le mieux les efforts. Rien la veille d'une course, rien d'intense ni de long dans les deux jours avant.

**Faisabilité.** Formule de Riegel depuis le 10 km ou le semi, avec un exposant de 1,06 à 1,12 selon le volume atteignable, et une pénalité si la sortie longue reste sous 26 km. Sans temps connu, l'estimation part de l'allure habituelle, supposée à 82 % de la vitesse seuil. C'est un ordre de grandeur.

**Zones.** En pourcentage de la vitesse seuil (allure tenable une heure) : 78, 88, 95 et 102 %.

## Choix et hypothèses

- « Une natation et trois courses » = 4 séances par semaine, natation comprise. Passer à 5 répartit le même volume de course sur une sortie de plus.
- Phase half : 5 séances par défaut, 4 au choix à la validation (un vélo de moins).
- Récupération : deux séances en tout, une natation douce et un footing.
- Avec 3 séances avant Rome, la natation est retirée en premier. Sans piscine, elle devient du renforcement jusqu'au 21/03/2027.
- « Volume divisé par deux » s'applique à la semaine du 01 au 07/03 par rapport au pic. La semaine de Rome est encore plus légère.
- L'allure marathon revient chaque semaine de la 4e à la 8e, en séance ou en fin de sortie longue.
- La progression de la natation (jusqu'à 1 900 m d'une traite) suit sa propre courbe. Partir de 25 m reste un gros pari.
- Le vélo est compté à 25 km/h.
- Repli : 4h30 ou 4h45, ou « terminer » si l'estimation dépasse 4h45. L'objectif reste au choix.
- La base « 3 sorties depuis le 15/12/2026 » est préremplie et modifiable.
- Le volume hebdomadaire n'était pas dans la demande. Il est facultatif, mais il rend le plan bien plus juste.
- Technique : React, TypeScript et Vite, Capacitor 8 (la version 9 demande Node 24). Sauvegarde Google désactivée, pour que les données restent sur le téléphone. La permission Internet est celle de Capacitor ; une règle de sécurité interdit toute connexion extérieure.

## Tests manuels

Sur le téléphone, avant de t'en servir :

- [ ] L'installation se termine et l'icône rouge apparaît.
- [ ] L'intro dure environ 7 secondes ; « Passer » fonctionne ; elle ne revient pas au lancement suivant.
- [ ] Un champ vide ou faux affiche un message clair dans le profil.
- [ ] 10 km en 50:00 : 4h15 à portée. En 65:00 : repli proposé.
- [ ] Valider la semaine 1 : elle passe à « Validée » dans Semaines.
- [ ] Refuser la semaine 2 pour fatigue : volume plus bas, et trace dans Progrès.
- [ ] Modifier : déplacer une séance, passer à 5 séances, retirer un jour, changer un type.
- [ ] Fermer complètement l'app puis la rouvrir : tout est conservé.
- [ ] Bouton retour d'Android : il ferme la feuille, puis revient à l'accueil, puis quitte.
- [ ] Mode avion : tout fonctionne.
- [ ] Mode sombre, et grande taille de police du téléphone : rien n'est coupé.
- [ ] Régler la date du téléphone au 12/01/2027 : la séance s'affiche, « Fait » enregistre le ressenti. Remettre ensuite la date automatique.
- [ ] Copier la sauvegarde, tout effacer, restaurer : tout revient.
