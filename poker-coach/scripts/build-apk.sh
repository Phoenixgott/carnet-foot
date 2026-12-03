#!/usr/bin/env bash
# Construit l'APK Android de Poker Coach (installation manuelle sur un téléphone).
#
#   bash scripts/build-apk.sh        (ou : npm run apk)
#
# Étapes : npm run build → copie de dist/ dans les assets Android → build Gradle (release)
#          → apk-out/PokerCoach-<version>.apk
#
# Variables d'environnement facultatives (détails dans docs/APK.md) :
#   ANDROID_HOME                  SDK Android (défaut : /root/android-sdk, ~/Android/Sdk…)
#   GRADLE                        commande Gradle à utiliser (défaut : /opt/gradle/bin/gradle, sinon android/gradlew)
#   POKERCOACH_KEYSTORE           magasin de clés de signature à utiliser (.jks / .p12)
#   POKERCOACH_KEYSTORE_PASSWORD  son mot de passe
#   POKERCOACH_KEY_ALIAS          alias de la clé (défaut : pokercoach)
#   POKERCOACH_KEY_PASSWORD       mot de passe de la clé (défaut : celui du magasin)
#   POKERCOACH_SIGNING=debug      forcer la signature avec la clé debug
set -euo pipefail

RACINE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOSSIER_ANDROID="$RACINE/android"
ASSETS_WWW="$DOSSIER_ANDROID/app/src/main/assets/www"
SORTIE="$RACINE/apk-out"
CLE_LOCALE="$HOME/.android/pokercoach-release.jks"
INFOS_CLE_LOCALE="$HOME/.android/pokercoach-release.properties"

etape() { printf '\n==> %s\n' "$*"; }
note() { printf '    %s\n' "$*"; }
attention() { printf 'ATTENTION : %s\n' "$*" >&2; }
erreur() { printf 'ERREUR : %s\n' "$*" >&2; exit 1; }

# --------------------------------------------------------------------------- prérequis
command -v node >/dev/null 2>&1 || erreur "node est introuvable (Node.js 20+ requis)."
command -v npm >/dev/null 2>&1 || erreur "npm est introuvable."
command -v java >/dev/null 2>&1 || erreur "java est introuvable (JDK 17 ou plus requis)."

VERSION="$(node -e 'process.stdout.write(String(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).version || ""))' "$RACINE/package.json")"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+ ]] || erreur "version invalide dans package.json : « $VERSION »."

if [[ -z "${ANDROID_HOME:-}" ]]; then
  for candidat in "${ANDROID_SDK_ROOT:-}" /root/android-sdk "$HOME/Android/Sdk" "$HOME/Library/Android/sdk"; do
    if [[ -n "$candidat" && -d "$candidat" ]]; then
      ANDROID_HOME="$candidat"
      break
    fi
  done
fi
[[ -n "${ANDROID_HOME:-}" && -d "$ANDROID_HOME" ]] \
  || erreur "SDK Android introuvable : définis ANDROID_HOME (voir docs/APK.md, « Préparer la machine »)."
export ANDROID_HOME

if [[ -n "${GRADLE:-}" ]]; then
  GRADLE_CMD="$GRADLE"
elif [[ -x /opt/gradle/bin/gradle ]]; then
  GRADLE_CMD=/opt/gradle/bin/gradle
elif [[ -x "$DOSSIER_ANDROID/gradlew" ]]; then
  GRADLE_CMD="$DOSSIER_ANDROID/gradlew"
else
  erreur "Gradle introuvable (ni \$GRADLE, ni /opt/gradle/bin/gradle, ni android/gradlew)."
fi

echo "Poker Coach $VERSION — construction de l'APK"
note "SDK Android : $ANDROID_HOME"
note "Gradle      : $GRADLE_CMD"

# --------------------------------------------------------------------------- 1. web app
etape "1/4 Construction de la web app (npm run build)"
cd "$RACINE"
if [[ ! -d node_modules ]]; then
  note "Dépendances absentes : npm ci"
  npm ci
fi
npm run build
for fichier in index.html app.js app.css; do
  [[ -s "dist/$fichier" ]] || erreur "dist/$fichier manquant ou vide après npm run build."
done

# --------------------------------------------------------------------------- 2. assets
etape "2/4 Copie de dist/ dans les assets Android"
rm -rf "$ASSETS_WWW"
mkdir -p "$ASSETS_WWW"
cp -R "$RACINE/dist/." "$ASSETS_WWW/"
note "$(find "$ASSETS_WWW" -type f | wc -l | tr -d ' ') fichier(s) copié(s) dans android/app/src/main/assets/www"

# --------------------------------------------------------------------------- 3. signature
etape "3/4 Signature"
lire_propriete() { # lire_propriete <fichier> <clé>
  local ligne
  ligne="$(grep -E "^$2=" "$1" | head -n 1 || true)"
  printf '%s' "${ligne#*=}"
}

MODE_SIGNATURE=""
if [[ "${POKERCOACH_SIGNING:-}" == "debug" ]]; then
  unset POKERCOACH_KEYSTORE POKERCOACH_KEYSTORE_PASSWORD POKERCOACH_KEY_ALIAS POKERCOACH_KEY_PASSWORD
  MODE_SIGNATURE="clé debug (POKERCOACH_SIGNING=debug)"
elif [[ -n "${POKERCOACH_KEYSTORE:-}" ]]; then
  [[ -f "$POKERCOACH_KEYSTORE" ]] || erreur "POKERCOACH_KEYSTORE pointe vers un fichier absent : $POKERCOACH_KEYSTORE"
  [[ -n "${POKERCOACH_KEYSTORE_PASSWORD:-}" ]] || erreur "POKERCOACH_KEYSTORE est défini mais POKERCOACH_KEYSTORE_PASSWORD est vide."
  MODE_SIGNATURE="clé fournie ($POKERCOACH_KEYSTORE)"
else
  if [[ ! -f "$CLE_LOCALE" ]]; then
    if command -v keytool >/dev/null 2>&1; then
      note "Aucune clé de publication : création de $CLE_LOCALE"
      mkdir -p "$(dirname "$CLE_LOCALE")"
      MOT_DE_PASSE="$(od -An -tx1 -N24 /dev/urandom | tr -d ' \n')"
      (
        umask 077
        POKERCOACH_MDP_GEN="$MOT_DE_PASSE" keytool -genkeypair -noprompt \
          -keystore "$CLE_LOCALE" -storetype PKCS12 \
          -alias pokercoach -keyalg RSA -keysize 4096 -validity 10000 \
          -dname "CN=Poker Coach, O=Poker Coach, C=FR" \
          -storepass:env POKERCOACH_MDP_GEN -keypass:env POKERCOACH_MDP_GEN 2>&1 \
          | grep -v -E '^Picked up ' || true
        {
          echo "# Clé de signature locale de Poker Coach — NE PAS COMMITTER, à sauvegarder avec le .jks"
          echo "storeFile=$CLE_LOCALE"
          echo "storePassword=$MOT_DE_PASSE"
          echo "keyAlias=pokercoach"
          echo "keyPassword=$MOT_DE_PASSE"
        } > "$INFOS_CLE_LOCALE"
      )
      unset MOT_DE_PASSE
      [[ -f "$CLE_LOCALE" ]] || erreur "la création de la clé avec keytool a échoué."
      attention "nouvelle clé créée. Sauvegarde $CLE_LOCALE et $INFOS_CLE_LOCALE hors du dépôt :"
      attention "sans eux, les mises à jour futures obligeront à désinstaller l'app (et à perdre ses données)."
    else
      attention "keytool introuvable : signature avec la clé debug."
    fi
  fi
  if [[ -f "$CLE_LOCALE" ]]; then
    [[ -f "$INFOS_CLE_LOCALE" ]] || erreur "mot de passe de $CLE_LOCALE introuvable ($INFOS_CLE_LOCALE absent)."
    POKERCOACH_KEYSTORE="$CLE_LOCALE"
    POKERCOACH_KEYSTORE_PASSWORD="$(lire_propriete "$INFOS_CLE_LOCALE" storePassword)"
    POKERCOACH_KEY_ALIAS="$(lire_propriete "$INFOS_CLE_LOCALE" keyAlias)"
    POKERCOACH_KEY_PASSWORD="$(lire_propriete "$INFOS_CLE_LOCALE" keyPassword)"
    [[ -n "$POKERCOACH_KEYSTORE_PASSWORD" ]] || erreur "storePassword vide dans $INFOS_CLE_LOCALE."
    export POKERCOACH_KEYSTORE POKERCOACH_KEYSTORE_PASSWORD POKERCOACH_KEY_ALIAS POKERCOACH_KEY_PASSWORD
    MODE_SIGNATURE="clé de publication locale ($CLE_LOCALE)"
  else
    MODE_SIGNATURE="clé debug (~/.android/debug.keystore)"
  fi
fi
note "Signature : $MODE_SIGNATURE"

# --------------------------------------------------------------------------- 4. Gradle
etape "4/4 Build Android (Gradle assembleRelease)"
"$GRADLE_CMD" -p "$DOSSIER_ANDROID" --console=plain assembleRelease

APK_GRADLE="$DOSSIER_ANDROID/app/build/outputs/apk/release/app-release.apk"
[[ -f "$APK_GRADLE" ]] || erreur "APK introuvable après le build : $APK_GRADLE"

mkdir -p "$SORTIE"
APK_FINAL="$SORTIE/PokerCoach-$VERSION.apk"
cp -f "$APK_GRADLE" "$APK_FINAL"

# Contrôles avec les outils du SDK (si présents) : signature valide, aucune permission réseau.
OUTILS="$(ls -d "$ANDROID_HOME"/build-tools/*/ 2>/dev/null | sort -V | tail -n 1 || true)"
if [[ -n "$OUTILS" && -x "${OUTILS}aapt2" ]]; then
  PERMISSIONS="$("${OUTILS}aapt2" dump permissions "$APK_FINAL")" || erreur "aapt2 n'a pas pu lire l'APK."
  if grep -q 'android.permission.INTERNET' <<< "$PERMISSIONS"; then
    rm -f "$APK_FINAL"
    erreur "l'APK demande la permission INTERNET : interdit (l'app doit rester 100 % hors ligne)."
  fi
  note "Contrôle : aucune permission INTERNET."
fi
if [[ -n "$OUTILS" && -x "${OUTILS}apksigner" ]]; then
  if ! VERIF="$("${OUTILS}apksigner" verify "$APK_FINAL" 2>&1)"; then
    grep -v -E '^Picked up ' <<< "$VERIF" >&2 || true
    erreur "signature de l'APK invalide."
  fi
  note "Contrôle : signature valide."
fi

OCTETS="$(wc -c < "$APK_FINAL" | tr -d ' ')"
TAILLE="$(awk -v o="$OCTETS" 'BEGIN { printf "%.2f Mo", o / 1048576 }' | tr '.' ',')"
echo
echo "APK prêt : $APK_FINAL"
echo "Taille   : $TAILLE ($OCTETS octets)"
echo "Signature: $MODE_SIGNATURE"
echo "Installation sur le téléphone : voir docs/APK.md"
