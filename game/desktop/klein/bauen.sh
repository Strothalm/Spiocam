#!/bin/bash
# Baut die kleine EXE (rund 7 MB, nutzt das WebView2 von Windows). Aufruf: bash game/desktop/klein/bauen.sh ZIELORDNER [normal|entwickler]
# Braucht Go und zip. Ergebnis: ZIELORDNER/Demiurge.exe und ZIELORDNER/Demiurge-Entwickler.exe
set -e
D="$(cd "$(dirname "$0")" && pwd)"; G="$D/../.."; Z="$(mkdir -p "$1" && cd "$1" && pwd)"; V="${DEMIURGE_VERSION:-3.6.4}"
export GOOS= GOARCH=; go build -C "$D" -o "$Z/.winres.exe" github.com/tc-hib/go-winres
go mod download -C "$D" 2>/dev/null || (cd "$D" && go mod download)
cp -f "$(go list -C "$D" -m -f '{{.Dir}}' github.com/jchv/go-webview2)/webviewloader/sdk/x64/WebView2Loader.dll" "$D/"; chmod 644 "$D/WebView2Loader.dll"
for A in ${2:-normal entwickler}; do
  N=Demiurge; X=; T=Demiurge; [ "$A" = entwickler ] && N=Demiurge-Entwickler && X=1 && T="Demiurge Entwickler"
  rm -f "$D/spiel.zip"; (cd "$G" && zip -qr9 "$D/spiel.zip" index.html dev.html style.css js fonts addons stimmen)
  (cd "$D" && "$Z/.winres.exe" simply --arch amd64 --icon ../icon.png --manifest gui --product-name "$T" --file-description "$T" --original-filename "$N.exe" --product-version "$V" --file-version "$V.0" --copyright "$T")
  (cd "$D" && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w -X main.entwickler=$X -X main.vermittlung=${DEMIURGE_VERMITTLUNG:-}" -o "$Z/$N.exe" .)
  rm -f "$Z/$N.zip"; (cd "$Z" && zip -q9 "$N.zip" "$N.exe"); rm -f "$D/spiel.zip" "$D"/*.syso; ls -la "$Z/$N".*
done
rm -f "$D/WebView2Loader.dll" "$Z/.winres.exe"
