#!/bin/bash
# Laeuft als root und fuehrt nichts aus, was gebaut wurde: Nimmt die fertigen Pakete, legt sie auf die Webseite und tauscht den Spiel-Server aus.
# Gewartet wird, bis gerade niemand spielt, laengstens einen Tag. Vorher werden die Welten gesichert. Startet der neue Server nicht, laeuft wieder der alte.
set -euo pipefail; umask 022
A="${ORDNER:?}" U="${NUTZER:?}" SPIELE="${SPIELE:-/srv/www/spiele}" WELTEN="${WELTEN:-/var/lib/demiurge}" ZIEL=/opt/demiurge/demiurge-server N=/opt/spiel-automatik
stopp() { echo "FEHLER: $*" >&2; exit 1; }
neuer() { [ "$1" != "$2" ] && [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | tail -1)" = "$1" ]; }
als() { setpriv --reuid "$U" --regid "$U" --clear-groups --no-new-privs "$@"; }   # gelesen wird nur mit den Rechten des Bau-Nutzers
V="$(als ls "$A/fertig" 2>/dev/null | grep -E '^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}$' | sort -V | tail -1 || true)"; [ -n "$V" ] || exit 0
[ "$V" != "$(cat "$N/schlecht" 2>/dev/null || true)" ] || exit 0
ALT="$(ls "$SPIELE" | sed -n 's/^Demiurge-Windows-\([0-9.]\{1,20\}\)\.zip$/\1/p' | sort -V | tail -1)"; neuer "$V" "${ALT:-0}" || exit 0
systemctl is-active -q demiurge || stopp "Der Spiel-Server laeuft gerade nicht, darum bleibt alles beim Alten."
seit="$(als stat -c %Y "$A/fertig/$V")"; if [ -n "$(ss -Htn state established 'sport = :7777')" ] && [ $(( $(date +%s) - seit )) -lt 86400 ]; then echo "Version $V wartet, gerade spielt jemand."; exit 0; fi

T="$(mktemp -d "$SPIELE/.neu-XXXXXX")"; trap 'rm -rf -- "${T:?}"' EXIT
for f in "Demiurge-Windows-$V.zip" "Demiurge-Mac-$V.zip" Demiurge-Server.zip server; do als head -c 200000000 "$A/fertig/$V/$f" > "$T/$f"; [ "$(stat -c %s "$T/$f")" -gt 3000000 ] || stopp "$f ist unvollstaendig."; done
for f in "$T"/*.zip; do [ "$(head -c 2 "$f")" = PK ] || stopp "$f ist keine ZIP-Datei."; done; [ "$(head -c 4 "$T/server" | tail -c 3)" = ELF ] || stopp "Der Server ist kein Programm."
S="/root/welten-automatik/vor-$V"; mkdir -p "$S"; chmod 700 /root/welten-automatik
antwortet() { for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do sleep 1; if (exec 3<>/dev/tcp/127.0.0.1/7777) 2>/dev/null && systemctl is-active -q demiurge; then return 0; fi; done; return 1; }
systemctl stop demiurge; cp -a "$WELTEN/." "$S/" || { systemctl start demiurge; stopp "Die Welten lassen sich nicht sichern."; }
cp -p "$ZIEL" "$ZIEL.alt"; install -m755 "$T/server" "$ZIEL.neu"; mv -f "$ZIEL.neu" "$ZIEL"; systemctl start demiurge || true
if ! antwortet; then systemctl stop demiurge || true; mv -f "$ZIEL.alt" "$ZIEL"; find "${WELTEN:?}" -mindepth 1 -delete; cp -a "$S/." "$WELTEN/"; systemctl reset-failed demiurge || true; systemctl start demiurge; echo "$V" > "$N/schlecht"; stopp "Version $V startet nicht, die alte laeuft wieder."; fi
rm -f "$T/server"; chmod 644 "$T"/*; mv -f "$T/Demiurge-Server.zip" "$T/Demiurge-Mac-$V.zip" "$SPIELE/"; mv -f "$T/Demiurge-Windows-$V.zip" "$SPIELE/"
ls -d /root/welten-automatik/vor-* | sort -V | head -n -5 | while read -r d; do rm -rf -- "${d:?}"; done
echo "Version $V ist online."
