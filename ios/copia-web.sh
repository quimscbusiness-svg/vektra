#!/bin/bash
# Mete la app web dentro de la de iPhone y deja a mano la versión de los textos legales.
set -euo pipefail
D="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/web"; R="$SRCROOT/.."
rm -rf "$D"; mkdir -p "$D"
cp -R "$R/index.html" "$R/legal.html" "$R/manifest.webmanifest" "$R/icon.svg" "$R/icon-180.png" "$R/icon-192.png" "$R/icon-512.png" "$R/favicon-32.png" "$R/css" "$R/js" "$R/fonts" "$D/"
