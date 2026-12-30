#!/bin/bash
# Baut die Windows-Programme. Aufruf: bash game/desktop/bauen.sh ZIELORDNER [normal|entwickler]
# Braucht Node und npm. Ergebnis: ZIELORDNER/Demiurge.exe und ZIELORDNER/Demiurge-Entwickler.exe
set -e
D="$(cd "$(dirname "$0")" && pwd)"; G="$D/.."; Z="$(mkdir -p "$1" && cd "$1" && pwd)"; V="${DEMIURGE_VERSION:-3.0.0}"
[ -d "$Z/werkzeug/node_modules/electron-builder" ] || { mkdir -p "$Z/werkzeug"; (cd "$Z/werkzeug" && npm init -y >/dev/null && npm i --no-audit --no-fund electron-builder@26 >/dev/null); }
for A in ${2:-normal entwickler}; do
  N=Demiurge; DEV=false; ID=spiel.demiurge; [ "$A" = entwickler ] && N="Demiurge-Entwickler" && DEV=true && ID=spiel.demiurge.entwickler
  B="$Z/bau-$A"; mkdir -p "$B/spiel"; cp "$D/main.js" "$D/preload.js" "$D/icon.png" "$B/"
  for F in index.html dev.html style.css; do cp "$G/$F" "$B/spiel/"; done; cp -r "$G/js" "$G/fonts" "$G/addons" "$B/spiel/"
  cat > "$B/package.json" <<J
{"name":"${N,,}","version":"$V","description":"Demiurge","author":"Demiurge","main":"main.js","entwickler":$DEV,"devDependencies":{"electron":"38.8.6"},
"build":{"appId":"$ID","productName":"$N","electronVersion":"38.8.6","files":["main.js","preload.js","icon.png","spiel/**"],"electronLanguages":["de","en-US"],"win":{"target":[{"target":"portable","arch":["x64"]}],"icon":"icon.png"},"portable":{"artifactName":"$N.exe"},"linux":{"target":["dir"],"icon":"icon.png"},"npmRebuild":false,"directories":{"output":"aus"}}}
J
  (cd "$B" && "$Z/werkzeug/node_modules/.bin/electron-builder" ${DEMIURGE_ZIEL:---win} --publish never) && { [ -f "$B/aus/$N.exe" ] && cp "$B/aus/$N.exe" "$Z/$N.exe"; ls -la "$Z"/*.exe 2>/dev/null || true; }
done
