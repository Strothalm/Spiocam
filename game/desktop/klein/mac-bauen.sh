#!/bin/bash
# Baut Demiurge.app fuer alle Macs ab macOS 12 (Apple-Chip und Intel in einem). Aufruf: bash game/desktop/klein/mac-bauen.sh ZIELORDNER [normal|entwickler]
# Geht auf Linux und auf dem Mac. Braucht Go, zip, python3 und rcodesign (Pfad in RCODESIGN) oder auf dem Mac codesign.
set -e
export GOTOOLCHAIN=go1.26.9 # die letzte Reihe von Go, deren Programme noch auf macOS 12 laufen
D="$(cd "$(dirname "$0")" && pwd)"; G="$D/../.."; Z="$(mkdir -p "$1" && cd "$1" && pwd)"; V="${DEMIURGE_VERSION:-$(sed -n 's/.*DEMIURGE_VERSION:-\([0-9.]*\)}.*/\1/p' "$D/bauen.sh")}"
for A in ${2:-normal entwickler}; do
  N=Demiurge; X=; K=spiel.demiurge.app; [ "$A" = entwickler ] && N="Demiurge Entwickler" && X=1 && K=spiel.demiurge.entwickler
  P="$Z/$N.app"; rm -rf "$P"; mkdir -p "$P/Contents/MacOS" "$P/Contents/Resources"
  (cd "$G" && zip -qr9 "$P/Contents/Resources/spiel.zip" index.html dev.html style.css js fonts addons stimmen); cp "$D/../icon.icns" "$P/Contents/Resources/icon.icns"
  for B in arm64 amd64; do (cd "$D" && GOOS=darwin GOARCH=$B CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -X main.entwickler=$X -X main.vermittlung=${DEMIURGE_VERMITTLUNG:-}" -o "$Z/.$B" .) & done; wait
  # Beide Programme in eine Datei legen, wie es Apples lipo tut
  python3 - "$P/Contents/MacOS/Demiurge" "$Z/.amd64" "$Z/.arm64" <<'P'
import struct, sys
ziel, *quellen = sys.argv[1:]; teile = [(c, s, a, open(q, 'rb').read()) for q, (c, s, a) in zip(quellen, [(0x01000007, 3, 12), (0x0100000c, 0, 14)])]
kopf = struct.pack('>II', 0xcafebabe, len(teile)); ort = 4096; inhalt = b''
for c, s, a, d in teile:
    ort = (ort + (1 << a) - 1) >> a << a; kopf += struct.pack('>IIIII', c, s, ort, len(d), a); inhalt = inhalt.ljust(ort, b'\0') + d; ort += len(d)
open(ziel, 'wb').write(kopf + inhalt[len(kopf):])
P
  chmod 755 "$P/Contents/MacOS/Demiurge"; rm -f "$Z/.arm64" "$Z/.amd64"
  cat > "$P/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>$N</string><key>CFBundleDisplayName</key><string>$N</string><key>CFBundleIdentifier</key><string>$K</string>
<key>CFBundleExecutable</key><string>Demiurge</string><key>CFBundleIconFile</key><string>icon</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
<key>CFBundleShortVersionString</key><string>$V</string><key>CFBundleVersion</key><string>$V</string><key>LSMinimumSystemVersion</key><string>12.0</string>
<key>CFBundleDevelopmentRegion</key><string>de</string><key>CFBundleLocalizations</key><array><string>de</string><string>en</string></array>
<key>LSApplicationCategoryType</key><string>public.app-category.simulation-games</string><key>NSHighResolutionCapable</key><true/><key>NSPrincipalClass</key><string>NSApplication</string>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsArbitraryLoads</key><true/></dict>
<key>NSLocalNetworkUsageDescription</key><string>Damit du mit Freunden im selben WLAN spielen kannst.</string>
</dict></plist>
P
  # Ohne Entwicklerkonto bei Apple gibt es nur eine einfache Signatur. Ohne sie haelt macOS die App fuer beschaedigt.
  if [ -n "$RCODESIGN" ]; then "$RCODESIGN" sign "$P" >/dev/null 2>&1; else codesign --force --sign - "$P"; fi
  F="$Z/$(echo "$N" | tr ' ' -)-Mac.zip"; rm -f "$F"; (cd "$Z" && zip -qry9 "$F" "$N.app"); ls -la "$F"
done
