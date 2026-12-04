# Poker Coach — APK Android

L'APK est une coque Android minimale (une activité Java + une WebView) qui affiche la web app
construite dans `dist/`. Les fichiers sont copiés dans l'APK (`assets/www/`) et servis localement
par `WebViewAssetLoader` à l'adresse `https://appassets.androidplatform.net/assets/www/index.html`
(domaine réservé : aucune connexion réseau, c'est l'app qui répond).

| Élément | Valeur |
|---|---|
| Nom affiché | Poker Coach |
| applicationId | `fr.pokercoach.app` |
| minSdk / targetSdk / compileSdk | 26 (Android 8.0) / 36 / 36 |
| Android Gradle Plugin | 8.13.2 (Gradle 8.14.3, wrapper fourni dans `android/`) |
| Build-tools | 35.0.0 |
| Dépendance | `androidx.webkit:webkit` (aucune autre bibliothèque à l'exécution) |
| Version | `versionName` = `version` de `package.json` ; `versionCode` = majeur×10000 + mineur×100 + correctif (1.2.3 → 10203) |

## Construire

```bash
npm run apk          # ou : bash scripts/build-apk.sh
```

Le script (relançable autant de fois que voulu) :

1. lance `npm run build` (et `npm ci` si `node_modules/` manque) ;
2. recopie `dist/` dans `android/app/src/main/assets/www/` (dossier ignoré par Git) ;
3. prépare la signature (voir plus bas) ;
4. lance Gradle `assembleRelease` (code Java réduit par R8) ;
5. copie le résultat dans `apk-out/PokerCoach-<version>.apk` et affiche son chemin et sa taille ;
6. vérifie avec les outils du SDK que l'APK n'a **pas** la permission INTERNET (sinon : échec) et
   que sa signature est valide.

### Préparer la machine (une seule fois)

- Node.js 20+ et npm, un JDK 17 ou plus (`java -version`).
- Le SDK Android (pas besoin d'Android Studio) :

```bash
mkdir -p ~/android-sdk/cmdline-tools && cd ~/android-sdk/cmdline-tools
# télécharger « Command line tools only » (Linux) sur https://developer.android.com/studio, puis :
unzip commandlinetools-linux-*_latest.zip && mv cmdline-tools latest
export ANDROID_HOME=~/android-sdk
yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses
$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-36" "build-tools;35.0.0"
```

Le script cherche le SDK dans `$ANDROID_HOME`, `$ANDROID_SDK_ROOT`, `/root/android-sdk`,
`~/Android/Sdk` puis `~/Library/Android/sdk`. Gradle : `$GRADLE` si défini, sinon
`/opt/gradle/bin/gradle`, sinon le wrapper `android/gradlew` (qui télécharge Gradle 8.14.3).

## Signature

Android refuse d'installer un APK non signé, et **une mise à jour doit être signée avec la même
clé que la version déjà installée**.

Par défaut, le script utilise une clé locale **hors du dépôt** :

- `~/.android/pokercoach-release.jks` (créée automatiquement par `keytool` à la première
  construction, RSA 4096, valable ~27 ans) ;
- `~/.android/pokercoach-release.properties` (mot de passe aléatoire, fichier lisible par toi seul).

**Sauvegarde ces deux fichiers** (gestionnaire de mots de passe, clé USB…), jamais dans Git
(`*.jks`, `*.keystore`, `*.p12` sont ignorés). Si tu les perds, ou si tu construis sur une autre
machine sans eux, l'APK sera signé par une autre clé.

**Conséquence d'un changement de clé** : le téléphone refuse la mise à jour (« Application non
installée » / « conflit avec un package existant »). Il faut alors **désinstaller l'ancienne
version, ce qui efface toutes ses données** (progression, bankroll, réglages). Avant de
désinstaller, fais une sauvegarde depuis l'app (Bankroll → Sauvegarder mes données), puis
restaure-la après la réinstallation.

### Utiliser ta propre clé

```bash
export POKERCOACH_KEYSTORE=/chemin/vers/ma-cle.jks
export POKERCOACH_KEYSTORE_PASSWORD='…'
export POKERCOACH_KEY_ALIAS=monalias          # défaut : pokercoach
export POKERCOACH_KEY_PASSWORD='…'            # défaut : celui du magasin
npm run apk
```

Pour forcer la clé debug d'Android (`~/.android/debug.keystore`, propre à chaque machine) :
`POKERCOACH_SIGNING=debug npm run apk`. Si `keytool` est absent, le script utilise aussi la clé debug.

Empreinte du certificat d'un APK : `apksigner verify --print-certs apk-out/PokerCoach-<version>.apk`
(dans `$ANDROID_HOME/build-tools/35.0.0/`).

## Installer sur un téléphone Android

1. Copie `apk-out/PokerCoach-<version>.apk` sur le téléphone (câble USB, e-mail à toi-même,
   Drive, Bluetooth…), ou avec un câble et le débogage USB activé :
   `adb install -r apk-out/PokerCoach-<version>.apk`.
2. Ouvre le fichier depuis l'app **Fichiers** (ou la notification de téléchargement).
3. Android demande d'**autoriser l'installation depuis cette source** : appuie sur *Paramètres*,
   active *Autoriser depuis cette source* pour l'app utilisée (Fichiers, Chrome, Gmail…), puis
   reviens et appuie sur *Installer*. Tu peux désactiver cette autorisation ensuite.
4. Google Play Protect peut afficher « Application non vérifiée / développeur inconnu » : c'est
   normal pour une app installée hors du Play Store ; choisis *Installer quand même* (ou
   *Plus de détails → Installer quand même*).
5. Mise à jour : installe simplement le nouvel APK par-dessus (même clé, `versionCode` plus grand).
   Si l'installation échoue avec un conflit de signature, voir « Conséquence d'un changement de
   clé » ci-dessus (sauvegarde → désinstallation → installation → restauration).

## Comportement de l'app Android

- Plein écran en portrait, couleur de thème vert foncé `#0d3b2a` ; l'app se place sous les barres
  système et ajoute des marges égales aux barres, à l'encoche et au clavier (la web app n'a donc
  pas à gérer `env(safe-area-inset-*)` dans l'APK : ces valeurs y valent 0).
- Bouton/geste **retour** : page précédente de l'app ; à l'accueil (plus d'historique), il quitte
  l'app. Compatible « retour prédictif » d'Android 13+.
- JavaScript et `localStorage` activés. Les données restent liées à l'origine
  `https://appassets.androidplatform.net` : **ne pas changer cette adresse** dans une future
  version, sinon les données existantes ne seraient plus retrouvées.
- Les liens externes (http/https vers un autre site, `tel:`, `mailto:`…) **n'ouvrent rien**, et
  toute ressource hors des fichiers de l'app reçoit une réponse vide.
- Sauvegardes : `<input type="file">` ouvre le sélecteur de fichiers du système (import) ; un lien
  `<a download href="blob:…">` (bouton « Télécharger un fichier ») ouvre la fenêtre système
  « Enregistrer sous » (fichiers texte uniquement, ex. JSON). Un petit script injecté par l'app
  transmet le contenu via l'objet `PokerCoachAndroid`, disponible seulement pour l'origine locale.
  La copie de texte dans le presse-papiers fonctionne aussi.
- Débogage : dans un APK *debug* (`gradle assembleDebug`), la WebView est inspectable depuis
  `chrome://inspect` sur l'ordinateur. Pas dans l'APK release.

## Confidentialité

- **Aucune permission** : l'APK ne demande même pas INTERNET (le manifeste retire activement
  cette permission et le script de build échoue si elle réapparaît). L'app ne peut donc rien
  envoyer ni recevoir par le réseau ; elle fonctionne en mode avion.
- Pas de publicité, pas de statistiques, pas de compte. Les statistiques d'usage de la WebView
  (`MetricsOptOut`) et la Navigation sécurisée de Google sont désactivées.
- Pas d'accès aux fichiers du téléphone : seul un fichier choisi par l'utilisateur dans le
  sélecteur système est lu, et un fichier n'est écrit qu'à l'endroit qu'il choisit.
- Données (progression, bankroll, réglages) : uniquement dans le stockage privé de l'app sur le
  téléphone. Pas de sauvegarde automatique dans le cloud (`allowBackup="false"`) ; le transfert
  local vers un nouveau téléphone (Android 12+) reste possible. Désinstaller l'app efface ces
  données : pense à la sauvegarde manuelle.
- Rappel : Poker Coach est un outil d'étude **hors des tables** ; il ne se connecte à aucune salle
  de poker et ne doit pas être utilisé pendant une partie en cours.
