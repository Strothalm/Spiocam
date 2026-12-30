#!/bin/bash
# Laeuft alle paar Minuten auf dem Server: Hat sich im Zweig BRANCH auf GitHub etwas in apogaeum/spiel geaendert, kommt der neue Stand
# nach /opt/apogaeum und der Dienst startet neu. Antwortet er danach nicht, laufen wieder der alte Stand und die alten Spielstaende.
# Geladen und ausgepackt wird ohne Rechte, das Spiel selbst laeuft als eigener Nutzer "apogaeum".
set -euo pipefail; umask 022
: "${REPO:?}" "${BRANCH:?}" "${PORT:?}"; O=/opt/apogaeum N=/opt/apogaeum-automatik D=/var/lib/apogaeum SI=/var/lib/apogaeum-sicherung
stopp() { echo "FEHLER: $*" >&2; exit 1; }
# Liegt eine eigene Kopie des Projekts auf dem Server (server/privat.sh), wird von dort gelesen. Dann darf das Projekt auf GitHub privat sein.
Q="${QUELLE:-/var/lib/quelle/projekt.git}"; GR=--clear-groups; [ ! -r "$Q/HEAD" ] || GR="--groups quelle"
als() { setpriv --reuid nobody --regid nogroup $GR --no-new-privs "$@"; }
g() { als git -c safe.directory="$Q" --git-dir="$Q" "$@"; }
hol() { als curl -fsSL --proto '=https' --proto-redir '=https' --retry 2 --connect-timeout 20 --max-time 600 --max-filesize "$2" "$1"; }
exec 9>"$N/.sperre"; flock -n 9 || exit 0
if [ -r "$Q/HEAD" ]; then P="$(g rev-parse --verify -q "refs/heads/$BRANCH^{commit}")" && C="$(g rev-parse --verify -q "$P:apogaeum/spiel")" || stopp "Die Kopie des Projekts ist nicht lesbar."
else C="$(hol "https://api.github.com/repos/$REPO/commits?sha=$BRANCH&path=apogaeum/spiel&per_page=1" 1000000 | grep -oE '"sha": *"[0-9a-f]{40}"' | sed -n '1s/.*"\([0-9a-f]*\)"$/\1/p')" || stopp "GitHub antwortet nicht, naechster Versuch folgt."; fi
[[ "$C" =~ ^[0-9a-f]{40}$ ]] || stopp "Die Antwort von GitHub ist nicht lesbar."
[ "$C" != "$(cat "$N/stand" 2>/dev/null || true)" ] && [ "$C" != "$(cat "$N/schlecht" 2>/dev/null || true)" ] || exit 0

T="$(mktemp -d)"; trap 'rm -rf -- "${T:?}" "$O.neu"' EXIT; chmod 711 "$T"; install -d -o nobody -g nogroup "$T/q"
if [ -r "$Q/HEAD" ]; then g archive --format=tar.gz --prefix=x/ "$P" apogaeum/spiel > "$T/alles.tar.gz" || stopp "Das Spiel laesst sich nicht laden."
else hol "https://codeload.github.com/$REPO/tar.gz/$C" 200000000 > "$T/alles.tar.gz" || stopp "Das Spiel laesst sich nicht laden."; fi; chmod 644 "$T/alles.tar.gz"
als tar -xzf "$T/alles.tar.gz" -C "$T/q" --no-same-owner --no-same-permissions --strip-components=3 --wildcards '*/apogaeum/spiel/*' || stopp "Im Paket fehlt das Spiel."
[ -z "$(find "$T/q" ! -type f ! -type d -print -quit)" ] || stopp "Unerlaubte Datei im Paket."
[ "$(du -sm "$T/q" | cut -f1)" -le 100 ] && [ "$(find "$T/q" | wc -l)" -le 3000 ] || stopp "Das Paket ist zu gross."
[ -s "$T/q/server.js" ] && [ -s "$T/q/public/index.html" ] && [ -s "$T/q/node_modules/ws/index.js" ] || stopp "Das Paket ist unvollstaendig."
rm -rf -- "$O.neu"; cp -rP "$T/q" "$O.neu"; chown -R root:root "$O.neu"; chmod -R u=rwX,go=rX "$O.neu"

antwortet() { for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do sleep 1; if curl -fs --noproxy '*' --max-time 3 "http://127.0.0.1:$PORT/health" | grep -q '"projekte"'; then return 0; fi; done; return 1; }
systemctl stop apogaeum 2>/dev/null || true
install -d -m700 "$SI"; S="$SI/$(date +%Y%m%d-%H%M%S)-${C:0:7}"; if [ -d "$D" ]; then cp -a "$D" "$S"; fi
rm -rf -- "$O.alt"; [ ! -d "$O" ] || mv "$O" "$O.alt"; mv "$O.neu" "$O"; systemctl start apogaeum || true
if ! antwortet; then
  journalctl -u apogaeum -n 12 --no-pager -o cat >&2 || true; systemctl stop apogaeum || true; echo "$C" > "$N/schlecht"; mv "$O" "$O.neu"
  [ -d "$O.alt" ] || stopp "Der Stand ${C:0:7} startet nicht."
  mv "$O.alt" "$O"; if [ -d "$S" ]; then find "$D" -mindepth 1 -delete; cp -a "$S/." "$D/"; fi
  systemctl reset-failed apogaeum || true; systemctl start apogaeum; stopp "Der Stand ${C:0:7} startet nicht, der alte laeuft wieder."
fi
echo "$C" > "$N/stand"; rm -rf -- "$O.alt"
find "$SI" -mindepth 1 -maxdepth 1 -type d | sort | head -n -5 | while read -r d; do rm -rf -- "${d:?}"; done
echo "Apogaeum ${C:0:7} ist online."
