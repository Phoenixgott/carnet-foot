#!/usr/bin/env bash
# =============================================================================
# L'Œil de Bastille — installation (idempotente) de l'Android SDK en ligne de commande
# =============================================================================
#
# Installe, HORS du dépôt :
#   - cmdline-tools (sdkmanager, avdmanager, apkanalyzer)
#   - platform-tools (adb)
#   - platforms;android-35
#   - build-tools;35.0.0 (aapt2, apksigner, zipalign)
# et accepte les licences.
#
# Prérequis : Java 17+ (Java 21 conseillé), curl, unzip.
#
# Utilisation :
#   bash jeu-detective/scripts/installer-sdk-android.sh
#   ANDROID_HOME=/opt/android-sdk bash jeu-detective/scripts/installer-sdk-android.sh
#
# Ensuite (dans votre shell ou ~/.bashrc) :
#   export ANDROID_HOME="$HOME/android-sdk"
#   export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
#
# Le script peut être relancé sans risque : il ne retélécharge que ce qui manque.
# Derrière un proxy HTTPS, sdkmanager utilise les propriétés Java (JAVA_TOOL_OPTIONS
# -Dhttps.proxyHost/-Dhttps.proxyPort), curl utilise HTTPS_PROXY.
# =============================================================================
set -euo pipefail

ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/android-sdk}}"
# Version des cmdline-tools (voir https://developer.android.com/studio#command-line-tools-only)
CMDLINE_TOOLS_BUILD="${CMDLINE_TOOLS_BUILD:-13114758}"
PAQUETS=(
  "platform-tools"
  "platforms;android-35"
  "build-tools;35.0.0"
)

echo "==> Android SDK : $ANDROID_HOME"
mkdir -p "$ANDROID_HOME"

SDKMANAGER="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
if [ ! -x "$SDKMANAGER" ]; then
  echo "==> Téléchargement des cmdline-tools ($CMDLINE_TOOLS_BUILD)"
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  curl -fsSL --retry 3 -o "$TMP/cmdline-tools.zip" \
    "https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS_BUILD}_latest.zip"
  unzip -q "$TMP/cmdline-tools.zip" -d "$TMP/extrait"
  mkdir -p "$ANDROID_HOME/cmdline-tools"
  rm -rf "$ANDROID_HOME/cmdline-tools/latest"
  mv "$TMP/extrait/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
else
  echo "==> cmdline-tools déjà présents"
fi

export ANDROID_HOME ANDROID_SDK_ROOT="$ANDROID_HOME"

echo "==> Acceptation des licences"
# (sous-shell sans pipefail : « yes » se termine par SIGPIPE, ce n'est pas une erreur)
( set +o pipefail; yes | "$SDKMANAGER" --sdk_root="$ANDROID_HOME" --licenses > /dev/null ) || true

MANQUANTS=()
for p in "${PAQUETS[@]}"; do
  dossier="$ANDROID_HOME/${p//;//}"
  if [ -d "$dossier" ]; then
    echo "==> déjà installé : $p"
  else
    MANQUANTS+=("$p")
  fi
done

if [ "${#MANQUANTS[@]}" -gt 0 ]; then
  echo "==> Installation : ${MANQUANTS[*]}"
  ( set +o pipefail; yes | "$SDKMANAGER" --sdk_root="$ANDROID_HOME" "${MANQUANTS[@]}" > /dev/null )
  for p in "${MANQUANTS[@]}"; do
    [ -d "$ANDROID_HOME/${p//;//}" ] || { echo "ERREUR : $p non installé"; exit 1; }
  done
fi

echo "==> Terminé. Paquets installés :"
"$SDKMANAGER" --sdk_root="$ANDROID_HOME" --list_installed 2>/dev/null | sed -n '1,20p' || true
echo
echo "Pensez à : export ANDROID_HOME=\"$ANDROID_HOME\""
