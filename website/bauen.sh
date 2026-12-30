#!/bin/bash
# Baut das Paket fuer den Server. Aufruf: DOMAIN=beispiel.de VERSION=3.6.7 LADEN=ordner-mit-den-spiel-zips bash bauen.sh ZIEL
# Im Ordner LADEN liegen Demiurge-Windows-VERSION.zip, Demiurge-Mac-VERSION.zip und Server-VERSION.zip.
set -e
cd "$(dirname "$0")"; ZIEL="${1:?Zielordner fehlt}"; : "${DOMAIN:?}" "${VERSION:?}" "${LADEN:?}"
B="$(mktemp -d)"; trap 'rm -rf -- "${B:?}"' EXIT; mkdir -p "$ZIEL" "$B/spiel/laden"
cp -r haupt spiel politik einrichten.sh "$B/"
for a in amd64 arm64; do (cd panel && CGO_ENABLED=0 GOOS=linux GOARCH=$a go build -trimpath -ldflags "-s -w" -o "$B/panel-$a" .) & done; wait
cp "$LADEN/Demiurge-Windows-$VERSION.zip" "$LADEN/Demiurge-Mac-$VERSION.zip" "$B/spiel/laden/"; cp "$LADEN/Server-$VERSION.zip" "$B/spiel/laden/Demiurge-Server.zip"
mb() { echo $(( ($(stat -c %s "$1") + 524288) / 1048576 )); }
L="$B/spiel/laden"; SUM="$(cd "$L" && sha256sum *.zip)"
SUM="$SUM" DOMAIN="$DOMAIN" VERSION="$VERSION" WIN="$(mb "$L/Demiurge-Windows-$VERSION.zip")" MAC="$(mb "$L/Demiurge-Mac-$VERSION.zip")" SRV="$(mb "$L/Demiurge-Server.zip")" python3 -I - "$B" <<'P'
import os,sys
e=os.environ; w={'__DOMAIN__':e['DOMAIN'],'__VERSION__':e['VERSION'],'__WIN_MB__':e['WIN'],'__MAC_MB__':e['MAC'],'__SRV_MB__':e['SRV'],'__SUMMEN__':e['SUM']}
for f in ('haupt/index.html','spiel/index.html','politik/index.html','einrichten.sh'):
    p=os.path.join(sys.argv[1],f); s=open(p,encoding='utf8').read()
    for k,v in w.items(): s=s.replace(k,v)
    assert '__' not in s.replace('__proto__',''),(f,'Platzhalter uebrig'); open(p,'w',encoding='utf8').write(s)
P
rm -f "$ZIEL/Website.zip"; (cd "$B" && zip -qr9 - .) > "$ZIEL/Website.zip"; ls -la "$ZIEL/Website.zip"
