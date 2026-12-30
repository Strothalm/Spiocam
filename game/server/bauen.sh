#!/bin/bash
# Baut den Mehrspieler-Server fuer Windows und Linux. Aufruf: bash game/server/bauen.sh ZIELORDNER [hier]
# "hier" baut nur fuer diesen Rechner (zum Testen). Braucht Go und zip.
set -e
D="$(cd "$(dirname "$0")" && pwd)"; G="$D/.."; Z="$(mkdir -p "$1" && cd "$1" && pwd)"; P="$D/cmd/demiurge-server"
rm -f "$P/spiel.zip"; (cd "$G" && zip -qr9 "$P/spiel.zip" index.html style.css js fonts addons stimmen)
b() { (cd "$D" && GOOS=$1 GOARCH=$2 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o "$Z/$3" ./cmd/demiurge-server); }
if [ "$2" = hier ]; then b "$(go env GOOS)" "$(go env GOARCH)" demiurge-server
else b windows amd64 Demiurge-Server.exe; b linux amd64 demiurge-server-linux; b linux arm64 demiurge-server-linux-arm64; cp "$D/LIESMICH.txt" "$D/Dockerfile" "$D/demiurge.service" "$D/installieren.sh" "$D/seite.sh" "$Z/"; (cd "$Z" && rm -f Demiurge-Server.zip && zip -q9 Demiurge-Server.zip Demiurge-Server.exe demiurge-server-linux demiurge-server-linux-arm64 LIESMICH.txt Dockerfile demiurge.service installieren.sh seite.sh); fi
rm -f "$P/spiel.zip"; ls -la "$Z"
