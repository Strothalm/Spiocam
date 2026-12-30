#!/bin/bash
# Startet die Mac-App zweimal auf einem echten Mac und schaut, ob das Spiel laeuft, speichert und sich sauber beendet. Aufruf: bash game/desktop/pruefen-mac.sh ORDNER_MIT_APP SERVERPROGRAMM
W="$(pwd)"; A="$1/Demiurge.app"; mkdir -p bilder; schlecht=0; nein() { echo "NICHT BESTANDEN: $*"; schlecht=1; }
bild() { screencapture -x "bilder/$1.png" && sips -Z 900 -s format jpeg -s formatOptions 60 "bilder/$1.png" --out "bilder/$1.jpg" >/dev/null && echo "BILD $1.jpg $(base64 < "bilder/$1.jpg" | tr -d '\n')"; }
sw_vers | tr '\n' ' '; uname -m; codesign --verify --deep --strict --verbose=2 "$A" || nein Signatur; codesign -dv "$A" 2>&1 | grep -i "signature\|format\|sealed"; lipo -info "$A/Contents/MacOS/Demiurge"
"$2" -port 7790 -ordner "$RUNNER_TEMP/server" > bilder/server.txt 2>&1 & SRV=$!
cat game/desktop/pruefen-mac.js game/desktop/pruefen-klein.js > bilder/pruefen.js
for L in 1 2; do
  P="$W/bilder/lauf$L.txt"; T=$(date +%s)
  DEMIURGE_VERMITTLUNG=http://localhost:7790 DEMIURGE_PROTOKOLL="$P" DEMIURGE_PRUEFEN="$W/bilder/pruefen.js" "$A/Contents/MacOS/Demiurge" > "bilder/ausgabe$L.txt" 2>&1 & N=$!
  sleep 5; bild "lauf$L-start"
  for i in $(seq 90); do grep -q 'fertig\|FEHLER' "$P" 2>/dev/null && break; kill -0 $N 2>/dev/null || break; sleep 1; done
  bild "lauf$L-ende"; for i in $(seq 14); do kill -0 $N 2>/dev/null || break; sleep 1; done
  if kill -0 $N 2>/dev/null; then nein "beendet sich nicht"; kill -9 $N; fi
  echo "--- Lauf $L nach $(($(date +%s) - T)) s"; cat "$P"; head -40 "bilder/ausgabe$L.txt"
  grep -q fertig "$P" || nein "nicht fertig"; grep -q 'FEHLER\|WebKit neu' "$P" && nein Fehler; grep -q 'Ende$' "$P" || nein "kein sauberes Ende"
done
grep -q 'Laden 4[0-9][0-9][0-9]' bilder/lauf2.txt || nein Spielstand; grep -q 'Mehrspieler laeuft.*wiedergefunden' bilder/lauf1.txt || nein Mehrspieler; [ "$(LC_ALL=en_US.UTF-8 pbpaste)" = "Code ABC123 ä" ] || nein "Zwischenablage: $(pbpaste)"
# Wie beim Spieler: ueber den Finder oeffnen, dann regulaer beenden
open "$A"; sleep 8; pgrep -x Demiurge >/dev/null && echo "Finder-Start ok" || nein "Finder-Start"; bild finder; osascript -e 'with timeout of 10 seconds' -e 'tell application id "spiel.demiurge.app" to quit' -e 'end timeout' 2>&1 | head -2; sleep 3; pgrep -x Demiurge >/dev/null && { echo "laeuft nach Beenden noch"; pkill -x Demiurge; }
# Was sieht jemand, der die App aus dem Internet geladen hat? Nur zum Anschauen, zaehlt nicht als Fehler
mkdir -p "$RUNNER_TEMP/neu"; cp -R "$A" "$RUNNER_TEMP/neu/"; xattr -r -w com.apple.quarantine "0081;$(printf %x "$(date +%s)");Safari;" "$RUNNER_TEMP/neu/Demiurge.app"; spctl --status; spctl -a -vv "$RUNNER_TEMP/neu/Demiurge.app" 2>&1 | head -3; (open "$RUNNER_TEMP/neu/Demiurge.app" 2>&1 | head -3) & sleep 9; bild download; pkill -x Demiurge
ls ~/Library/Application\ Support/Demiurge; ls ~/Library/Logs/DiagnosticReports 2>/dev/null | grep -i demiurge && nein Absturzbericht
kill $SRV; exit $schlecht
