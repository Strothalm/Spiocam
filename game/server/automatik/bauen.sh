#!/bin/bash
# Laeuft alle zehn Minuten auf dem Server, als eigener Nutzer ohne Rechte: Steht im Zweig BRANCH auf GitHub eine hoehere
# Spielversion als in SPIELE, werden Windows-, Mac- und Server-Paket gebaut und in ORDNER/fertig bereitgelegt.
# Veroeffentlicht wird erst von einspielen.sh. Die Version steht in game/desktop/klein/bauen.sh.
set -euo pipefail; umask 022
A="${ORDNER:?}" SPIELE="${SPIELE:-/srv/www/spiele}" RC=/opt/spiel-automatik/rcodesign; : "${REPO:?}" "${BRANCH:?}"
stopp() { echo "FEHLER: $*" >&2; exit 1; }
neuer() { [ "$1" != "$2" ] && [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | tail -1)" = "$1" ]; }
hol() { curl -fsSL --proto '=https' --proto-redir '=https' --retry 2 --connect-timeout 20 --max-time 900 --max-filesize "$3" -o "$2" "$1"; }
# Liegt eine eigene Kopie des Projekts auf dem Server (server/privat.sh), wird von dort gelesen. Dann darf das Projekt auf GitHub privat sein.
Q="${QUELLE:-/var/lib/quelle/projekt.git}"; g() { git -c safe.directory="$Q" --git-dir="$Q" "$@"; }
mkdir -p "$A/fertig"; exec 9>"$A/.sperre"; flock -n 9 || exit 0
find "$A" -mindepth 1 -maxdepth 1 -name '.neu-*' -exec rm -rf -- {} +
T="$(mktemp -d "$A/.neu-XXXXXX")"; trap 'rm -rf -- "${T:?}"' EXIT
if [ -r "$Q/HEAD" ]; then C="$(g rev-parse --verify -q "refs/heads/$BRANCH^{commit}")" || stopp "Die Kopie des Projekts ist nicht lesbar."
else C="$(curl -fsS --proto '=https' --retry 2 --connect-timeout 20 --max-time 60 -H 'Accept: application/vnd.github.sha' "https://api.github.com/repos/$REPO/commits/$BRANCH" | head -c 100)" || stopp "GitHub antwortet nicht, naechster Versuch folgt."; fi
[[ "$C" =~ ^[0-9a-f]{40}$ ]] || stopp "Die Antwort von GitHub ist nicht lesbar."
[ "$C" != "$(cat "$A/.gesehen" 2>/dev/null || true)" ] || exit 0
if [ -r "$Q/HEAD" ]; then g show "$C:game/desktop/klein/bauen.sh" > "$T/v" || stopp "Die Versionsnummer laesst sich nicht laden."
else hol "https://raw.githubusercontent.com/$REPO/$C/game/desktop/klein/bauen.sh" "$T/v" 100000 || stopp "Die Versionsnummer laesst sich nicht laden."; fi
V="$(sed -n 's/.*DEMIURGE_VERSION:-\([0-9.]*\)}.*/\1/p' "$T/v" | head -1)"; [[ "$V" =~ ^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}$ ]] || stopp "Die Versionsnummer ist nicht lesbar."
ALT="$( (ls "$SPIELE"; ls "$A/fertig" | sed 's/.*/Demiurge-Windows-&.zip/') | sed -n 's/^Demiurge-Windows-\([0-9.]\{1,20\}\)\.zip$/\1/p' | sort -V | tail -1)"
if ! neuer "$V" "${ALT:-0}"; then echo "$C" > "$A/.gesehen"; exit 0; fi

echo "Baue Version $V, das dauert ein paar Minuten."
if [ -r "$Q/HEAD" ]; then g archive --format=tar.gz --prefix=x/ -o "$T/alles.tar.gz" "$C" game || stopp "Das Spiel laesst sich nicht laden."
else hol "https://codeload.github.com/$REPO/tar.gz/$C" "$T/alles.tar.gz" 200000000 || stopp "Das Spiel laesst sich nicht laden."; fi
mkdir "$T/q"; tar -xzf "$T/alles.tar.gz" -C "$T/q" --no-same-owner --no-same-permissions --strip-components=1 --wildcards '*/game/*'; [ -z "$(find "$T/q" ! -type f ! -type d -print -quit)" ] || stopp "Unerlaubte Datei im Paket."
export HOME="$A/cache" GOPATH="$A/cache/go" GOCACHE="$A/cache/bau" GOTOOLCHAIN=go1.26.9 GOFLAGS=-p=1 DEMIURGE_VERMITTLUNG="${VERMITTLUNG:-}" RCODESIGN="$RC" TMPDIR="$T"; mkdir -p "$HOME"
schritt() { if ! "$@" > "$T/log" 2>&1; then tail -15 "$T/log" >&2; echo "$C" >> "$A/.fehl"; if [ "$(grep -c "$C" "$A/.fehl")" -ge 3 ]; then echo "$C" > "$A/.gesehen"; fi; stopp "Version $V laesst sich nicht bauen. Es bleibt bei der alten."; fi; }
schritt bash "$T/q/game/desktop/klein/bauen.sh" "$T/w" normal; schritt bash "$T/q/game/desktop/klein/mac-bauen.sh" "$T/m" normal; schritt bash "$T/q/game/server/bauen.sh" "$T/s"
F="$T/f"; mkdir "$F"; mv "$T/w/Demiurge.zip" "$F/Demiurge-Windows-$V.zip"; mv "$T/m/Demiurge-Mac.zip" "$F/Demiurge-Mac-$V.zip"; mv "$T/s/Demiurge-Server.zip" "$F/"; case "$(uname -m)" in aarch64) mv "$T/s/demiurge-server-linux-arm64" "$F/server" ;; *) mv "$T/s/demiurge-server-linux" "$F/server" ;; esac
for f in "$F"/*.zip; do unzip -tqq "$f" >/dev/null || stopp "$f ist kaputt."; done
mv -T "$F" "$A/fertig/$V"; echo "$C" > "$A/.gesehen"; echo "Version $V ist gebaut."
