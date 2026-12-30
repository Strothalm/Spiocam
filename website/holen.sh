#!/bin/bash
# Laeuft alle paar Minuten auf dem Server, ohne Admin-Rechte: Gibt es im Zweig BRANCH auf GitHub neue Webseiten oder liegen neue
# Spiel-Dateien in SPIELE, wird alles geprueft und in einem Schritt ausgetauscht. Geht etwas schief, bleibt der alte Stand online.
# Achtung: Was in website/ in einem der Ordner aus SEITEN auf diesen Zweig gepusht wird, ist kurz darauf im Internet.
set -euo pipefail; umask 022
A="${ORDNER:-/srv/www/auto}" SPIELE="${SPIELE:-/srv/www/spiele}"; : "${REPO:?}" "${BRANCH:?}" "${DOMAIN:?}"
SEITEN=(haupt spiel politik auswahl theorb)
stopp() { echo "FEHLER: $*" >&2; exit 1; }
hol() { curl -fsSL --proto '=https' --proto-redir '=https' --retry 2 --connect-timeout 20 --max-time 900 --max-filesize "$3" -o "$2" "$1"; }
# Liegt eine eigene Kopie des Projekts auf dem Server (server/privat.sh), wird von dort gelesen. Dann darf das Projekt auf GitHub privat sein.
Q="${QUELLE:-/var/lib/quelle/projekt.git}"; g() { git -c safe.directory="$Q" --git-dir="$Q" "$@"; }
exec 9>"$A/.sperre"; flock -n 9 || exit 0
find "$A" -mindepth 1 -maxdepth 1 -name '.neu-*' -exec rm -rf -- {} +
T="$(mktemp -d "$A/.neu-XXXXXX")"; trap 'rm -rf -- "${T:?}"' EXIT; chmod 755 "$T"
if [ -r "$Q/HEAD" ]; then C="$(g rev-parse --verify -q "refs/heads/$BRANCH^{commit}")" || stopp "Die Kopie des Projekts ist nicht lesbar."
else C="$(curl -fsS --proto '=https' --retry 2 --connect-timeout 20 --max-time 60 -H 'Accept: application/vnd.github.sha' "https://api.github.com/repos/$REPO/commits/$BRANCH" | head -c 100)" || stopp "GitHub antwortet nicht, naechster Versuch folgt."; fi
[[ "$C" =~ ^[0-9a-f]{40}$ ]] || stopp "Die Antwort von GitHub ist nicht lesbar."
# Neueste Spielversion, die es fuer Windows und Mac gibt
V="$(cd "$SPIELE" && ls | sed -n 's/^Demiurge-Windows-\([0-9.]\{1,20\}\)\.zip$/\1/p' | sort -V | while read -r v; do if [ -f "Demiurge-Mac-$v.zip" ]; then echo "$v"; fi; done | tail -1)"
[ -n "$V" ] && [ -f "$SPIELE/Demiurge-Server.zip" ] || stopp "In $SPIELE fehlen Spiel-Dateien."
D=("Demiurge-Windows-$V.zip" "Demiurge-Mac-$V.zip" Demiurge-Server.zip)
{ echo "stand ${#SEITEN[@]} $C"; (cd "$SPIELE" && stat -c '%n %s %Y' "${D[@]}"); } > "$T/stand.txt"
cmp -s "$T/stand.txt" "$A/aktuell/stand.txt" && exit 0
H="$(sha256sum < "$T/stand.txt" | cut -c1-64)"; [ "$(cat "$A/.schlecht" 2>/dev/null || true)" != "$H" ] || exit 0

if [ -r "$Q/HEAD" ]; then g archive --format=tar.gz --prefix=x/ -o "$T/alles.tar.gz" "$C" website || stopp "Die Webseiten lassen sich nicht laden."
else hol "https://codeload.github.com/$REPO/tar.gz/$C" "$T/alles.tar.gz" 200000000 || stopp "Die Webseiten lassen sich nicht laden."; fi
# Nur normale Dateien und Ordner, keine Verknuepfungen
tar -tvzf "$T/alles.tar.gz" | grep -E " [^/ ]+/website/($(IFS='|'; echo "${SEITEN[*]}"))/" > "$T/liste" || stopp "Die Webseiten fehlen."
! grep -qv '^[-d]' "$T/liste" || stopp "Unerlaubte Datei im Paket."
[ "$(wc -l < "$T/liste")" -le 2000 ] && [ "$(awk '{s+=$3} END{print s+0}' "$T/liste")" -le 200000000 ] || stopp "Das Paket ist zu gross."
mkdir "$T/seiten"; tar -xzf "$T/alles.tar.gz" -C "$T/seiten" --no-same-owner --no-same-permissions --strip-components=2 --wildcards "${SEITEN[@]/#/*/website/}" 2>/dev/null || stopp "Eine der Seiten fehlt."
mkdir "$T/seiten/spiel/laden" && cp "${D[@]/#/$SPIELE/}" "$T/seiten/spiel/laden/"; L="$T/seiten/spiel/laden"
for d in "${D[@]}"; do [ "$(head -c 2 "$L/$d")" = PK ] || stopp "$d ist keine ZIP-Datei."; done
mb() { echo $(( ($(stat -c %s "$L/$1") + 524288) / 1048576 )); }
declare -A W=([DOMAIN]="$DOMAIN" [VERSION]="$V" [WIN_MB]="$(mb "${D[0]}")" [MAC_MB]="$(mb "${D[1]}")" [SRV_MB]="$(mb "${D[2]}")" [SUMMEN]="$(cd "$L" && sha256sum "${D[@]}")")
for s in "${SEITEN[@]}"; do
  I="$T/seiten/$s/index.html"; [ -s "$I" ] && grep -q '</html>' "$I" || stopp "Die Seite $s ist unvollstaendig."
  t="$(<"$I")"; for k in "${!W[@]}"; do t="${t//"__${k}__"/"${W[$k]}"}"; done; printf '%s\n' "$t" > "$I"
  ! grep -qE '__[A-Z_]+__' "$I" || stopp "In der Seite $s fehlt noch etwas."
  mv "$T/seiten/$s" "$T/$s"
done
grep -o 'href="laden/[^"]*"' "$T/spiel/index.html" | cut -d'"' -f2 | sort -u > "$T/liste"; while read -r l; do [ -f "$T/spiel/$l" ] || stopp "Der Download $l fehlt."; done < "$T/liste"
rm -rf -- "$T/seiten" "$T/alles.tar.gz" "$T/liste"; chmod -R u=rwX,go=rX "$T"

# Austauschen ist ein einziger Schritt. Zeigt der Webserver danach nicht die neue Seite, geht es zurueck.
zeigt() { curl -sk --noproxy '*' --max-time 10 --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/" | cmp -s - "$A/aktuell/auswahl/index.html"; }
setze() { ln -sfn "$1" "$A/.akt" && mv -T "$A/.akt" "$A/aktuell"; }
VOR="$(readlink "$A/aktuell" 2>/dev/null || true)"; PRUEF=0; [ -z "$VOR" ] || ! zeigt || PRUEF=1
ID="${C:0:7} mit Spiel $V"; NEU="stand-${C:0:7}-${T##*-}"; mv "$T" "$A/$NEU"; trap - EXIT; setze "$NEU"
if [ $PRUEF = 1 ] && ! zeigt; then setze "$VOR"; echo "$H" > "$A/.schlecht"; rm -rf -- "${A:?}/$NEU"; stopp "Der neue Stand $ID wird nicht richtig angezeigt, der alte ist wieder da."; fi
for d in "$A"/stand-*; do b="$(basename "$d")"; [ "$b" = "$NEU" ] || [ "$b" = "$VOR" ] || rm -rf -- "${A:?}/$b"; done
echo "Neuer Stand $ID ist online."
