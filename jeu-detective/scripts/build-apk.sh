#!/usr/bin/env bash
# =============================================================================
# L'Œil de Bastille — construction des APK Android
# =============================================================================
#
#   bash jeu-detective/scripts/build-apk.sh
#
# Étapes :
#   1. (re)génère les icônes depuis www/img/*.svg (Node + Playwright ; ignoré s'ils manquent :
#      les PNG déjà présents dans android/app/src/main/res/ sont alors utilisés) ;
#   2. ./gradlew assembleDebug assembleRelease (www/ est copié dans les assets au build) ;
#   3. signe la release avec une clé de TEST locale (créée si absente, HORS dépôt) ;
#   4. copie les APK dans jeu-detective/dist/ :
#        oeil-de-bastille-v<version>.apk         release signée  (fr.oeildebastille.jeu)
#        oeil-de-bastille-v<version>-debug.apk   debug           (fr.oeildebastille.jeu.debug,
#                                                 s'installe à côté de la release, inspectable
#                                                 via chrome://inspect)
#   5. vérifie l'APK (package, versions, aucune permission INTERNET, assets/www/index.html, signature)
#      puis charge le jeu extrait de l'APK dans Chromium à la même adresse que le WebView
#      (scripts/verifier-apk.mjs, capture dans dist/apercu-webview.png).
#
# La version vient de android/version.properties (versionName / versionCode).
#
# Variables d'environnement (toutes facultatives) :
#   ANDROID_HOME            SDK Android (défaut : ~/android-sdk ; installé par installer-sdk-android.sh si absent)
#   OEIL_KEYSTORE           keystore de signature (défaut : ~/.android/oeil-bastille-release.jks)
#   OEIL_KEYSTORE_PASSWORD  mot de passe (défaut pour usage LOCAL uniquement : oeil-bastille-local)
#   OEIL_KEY_ALIAS          alias de la clé (défaut : oeil-bastille)
#   OEIL_KEY_PASSWORD       mot de passe de la clé (défaut : celui du keystore)
#   SAUTER_ICONES=1         ne pas régénérer les icônes
#   VERIFIER_STRICT=1       échouer si le test de fumée (scripts/verifier-apk.mjs) trouve un problème
#
# ⚠ Gardez le keystore : une mise à jour de l'application doit être signée avec la MÊME clé,
#   sinon Android refuse de l'installer par-dessus (il faut désinstaller = perte des sauvegardes).
#   Pour une vraie publication (Play Store…), créez une vraie clé avec un vrai mot de passe.
#
# -----------------------------------------------------------------------------
# INSTALLER L'APK SUR UN TÉLÉPHONE ANDROID (7.0 ou plus récent)
# -----------------------------------------------------------------------------
#  A) Sans ordinateur relié :
#     1. copier dist/oeil-de-bastille-v1.0.0.apk sur le téléphone (câble USB, mail à soi-même,
#        Google Drive, Bluetooth…) ;
#     2. sur le téléphone, ouvrir le fichier depuis l'application « Fichiers » ;
#     3. Android demande d'autoriser l'installation d'applications inconnues pour cette
#        application (Paramètres > Applications > accès spécial > Installer des applis
#        inconnues) : autoriser, puis « Installer » ;
#     4. Play Protect peut avertir (application non publiée) : « Installer quand même ».
#  B) Avec adb (Options pour les développeurs > Débogage USB activé, téléphone branché) :
#        adb install -r jeu-detective/dist/oeil-de-bastille-v1.0.0.apk
#     (-r = mise à jour en gardant les sauvegardes). Journaux : adb logcat -s OeilDeBastille
# =============================================================================
set -euo pipefail

ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RACINE="$(cd "$ICI/.." && pwd)"          # jeu-detective/
ANDROID_DIR="$RACINE/android"
DIST="$RACINE/dist"

export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/android-sdk}}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
if [ ! -d "$ANDROID_HOME/platforms/android-35" ] || [ ! -d "$ANDROID_HOME/build-tools/35.0.0" ]; then
  echo "==> SDK Android incomplet dans $ANDROID_HOME : installation"
  bash "$ICI/installer-sdk-android.sh"
fi
BUILD_TOOLS="$ANDROID_HOME/build-tools/35.0.0"

# ---------------------------------------------------------------- version
lire_prop() { grep -E "^$1=" "$ANDROID_DIR/version.properties" | head -1 | cut -d= -f2- | tr -d '[:space:]'; }
VERSION_NAME="$(lire_prop versionName)"
VERSION_CODE="$(lire_prop versionCode)"
echo "==> L'Œil de Bastille v$VERSION_NAME (versionCode $VERSION_CODE)"

# ---------------------------------------------------------------- 1. icônes
if [ "${SAUTER_ICONES:-0}" != "1" ]; then
  if command -v node > /dev/null && node -e "require('playwright')" > /dev/null 2>&1; then
    echo "==> Génération des icônes"
    node "$ICI/generer-icones.mjs"
  else
    echo "==> Node/Playwright indisponible : icônes déjà présentes conservées"
  fi
fi

# ---------------------------------------------------------------- 2. clé de signature (test)
export OEIL_KEYSTORE="${OEIL_KEYSTORE:-$HOME/.android/oeil-bastille-release.jks}"
export OEIL_KEYSTORE_PASSWORD="${OEIL_KEYSTORE_PASSWORD:-oeil-bastille-local}"
export OEIL_KEY_ALIAS="${OEIL_KEY_ALIAS:-oeil-bastille}"
export OEIL_KEY_PASSWORD="${OEIL_KEY_PASSWORD:-$OEIL_KEYSTORE_PASSWORD}"
if [ ! -f "$OEIL_KEYSTORE" ]; then
  echo "==> Création d'une clé de signature de TEST : $OEIL_KEYSTORE"
  mkdir -p "$(dirname "$OEIL_KEYSTORE")"
  keytool -genkeypair -noprompt \
    -keystore "$OEIL_KEYSTORE" -storetype PKCS12 \
    -storepass "$OEIL_KEYSTORE_PASSWORD" -keypass "$OEIL_KEY_PASSWORD" \
    -alias "$OEIL_KEY_ALIAS" -keyalg RSA -keysize 4096 -validity 10000 \
    -dname "CN=L'Oeil de Bastille (cle de test), O=Oeil de Bastille, C=FR" 2>&1 | grep -v '^Picked up' || true
  [ -f "$OEIL_KEYSTORE" ] || { echo "ERREUR : keytool a échoué"; exit 1; }
  chmod 600 "$OEIL_KEYSTORE"
fi

# ---------------------------------------------------------------- 3. build
echo "==> Gradle : assembleDebug assembleRelease"
cd "$ANDROID_DIR"
./gradlew --console=plain assembleDebug assembleRelease 2>&1 | grep -v '^Picked up'

APK_DEBUG="$ANDROID_DIR/app/build/outputs/apk/debug/app-debug.apk"
APK_RELEASE="$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk"
[ -f "$APK_RELEASE" ] || { echo "ERREUR : $APK_RELEASE introuvable (release non signée ?)"; exit 1; }

mkdir -p "$DIST"
SORTIE="$DIST/oeil-de-bastille-v$VERSION_NAME.apk"
SORTIE_DEBUG="$DIST/oeil-de-bastille-v$VERSION_NAME-debug.apk"
cp "$APK_RELEASE" "$SORTIE"
cp "$APK_DEBUG" "$SORTIE_DEBUG"

# ---------------------------------------------------------------- 4. vérifications
echo "==> Vérification de $SORTIE"
BADGING="$("$BUILD_TOOLS/aapt2" dump badging "$SORTIE")"
echo "$BADGING" | grep -E "^(package|minSdkVersion|sdkVersion|targetSdkVersion|uses-permission|application-label|launchable-activity)" || true
ERREURS=0
grep -q "name='fr.oeildebastille.jeu' versionCode='$VERSION_CODE' versionName='$VERSION_NAME'" <<< "$BADGING" \
  || { echo "ERREUR : package/version inattendus"; ERREURS=1; }
if grep -q "android.permission.INTERNET" <<< "$BADGING"; then
  echo "ERREUR : la permission INTERNET est présente"; ERREURS=1
fi
CONTENU="$(unzip -l "$SORTIE")"   # (pas de « unzip | grep -q » : SIGPIPE + pipefail)
if grep -q " assets/www/index.html$" <<< "$CONTENU"; then
  echo "OK : assets/www/index.html présent ($(grep -c ' assets/www/' <<< "$CONTENU") fichiers du jeu)"
else
  echo "ERREUR : assets/www/index.html absent de l'APK (www/ incomplet ?)"; ERREURS=1
fi
"$BUILD_TOOLS/apksigner" verify --print-certs "$SORTIE" 2>&1 | grep -E "Signer #1 certificate (DN|SHA-256)" || { echo "ERREUR : signature"; ERREURS=1; }

# Test de fumée dans Chromium (même URL que le WebView, réseau coupé) : informatif ici,
# bloquant en CI (VERIFIER_STRICT=1).
if command -v node > /dev/null && node -e "require('playwright')" > /dev/null 2>&1; then
  echo "==> Test de fumée du jeu embarqué (scripts/verifier-apk.mjs)"
  if ! node "$ICI/verifier-apk.mjs" "$SORTIE"; then
    if [ "${VERIFIER_STRICT:-0}" = "1" ]; then ERREURS=1; else echo "(avertissement seulement)"; fi
  fi
fi

echo
ls -lh "$SORTIE" "$SORTIE_DEBUG"
[ "$ERREURS" -eq 0 ] || { echo "Construction terminée AVEC ERREURS."; exit 1; }
echo "Construction terminée. Installer : adb install -r \"$SORTIE\""
