#!/bin/bash
# Laeuft alle paar Minuten auf dem Server, ohne Admin-Rechte: Gibt es auf GitHub einen neuen Stand der Webseiten oder Spiele,
# wird er geladen, geprueft und in einem Schritt ausgetauscht. Geht etwas schief, bleibt der alte Stand online.
set -euo pipefail; umask 022
A="${ORDNER:-/srv/www/auto}" Q="https://github.com/${REPO:?}/releases"; : "${DOMAIN:?}"
stopp() { echo "FEHLER: $*" >&2; exit 1; }
hol() { curl -fsSL --proto '=https' --proto-redir '=https' --retry 2 --connect-timeout 20 --max-time 900 --max-filesize "$3" -o "$2" "$1"; }
exec 9>"$A/.sperre"; flock -n 9 || exit 0
find "$A" -mindepth 1 -maxdepth 1 -name '.neu-*' -exec rm -rf -- {} +
T="$(mktemp -d "$A/.neu-XXXXXX")"; trap 'rm -rf -- "${T:?}"' EXIT; chmod 755 "$T"
hol "$Q/latest/download/stand.txt" "$T/stand.txt" 20000 || stopp "GitHub antwortet nicht, naechster Versuch folgt."
cmp -s "$T/stand.txt" "$A/aktuell/stand.txt" && exit 0
H="$(sha256sum < "$T/stand.txt" | cut -c1-64)"; [ "$(cat "$A/.schlecht" 2>/dev/null || true)" != "$H" ] || exit 0
ID="$(sed -n '1s/^stand \([0-9]\{8\}-[0-9]\{6\}\)$/\1/p' "$T/stand.txt")"; [ -n "$ID" ] || stopp "Der Stand ist nicht lesbar."
mkdir "$T/laden"; N=0 SEITEN=0
while read -r art sha gross tag name ziel rest; do
  [ "$art" = datei ] || continue
  N=$((N+1)); [ $N -le 12 ] || stopp "Zu viele Dateien."
  [[ "$sha" =~ ^[0-9a-f]{64}$ && "$gross" =~ ^[0-9]{1,9}$ && "$tag" =~ ^web-[0-9]{8}-[0-9]{6}$ && "$name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$ && -z "$rest" ]] || stopp "Unerlaubte Zeile im Stand."
  [ "$gross" -le 200000000 ] || stopp "$name ist zu gross."
  case "$ziel" in seiten) Z="$T/seiten.tar.gz" SEITEN=1 ;; laden) Z="$T/laden/$name" ;; *) stopp "Unerlaubtes Ziel." ;; esac
  ALT="$A/aktuell/laden/$name"
  if [ "$ziel" = laden ] && [ -f "$ALT" ] && [ "$(sha256sum < "$ALT" | cut -c1-64)" = "$sha" ]; then ln "$ALT" "$Z"; continue; fi
  hol "$Q/download/$tag/$name" "$Z" "$gross" || stopp "$name laesst sich nicht laden."
  [ "$(sha256sum < "$Z" | cut -c1-64)" = "$sha" ] || stopp "$name ist beschaedigt oder veraendert."
done < "$T/stand.txt"
[ $SEITEN = 1 ] || stopp "Die Webseiten fehlen."
# Nur normale Dateien und Ordner, keine Verknuepfungen
tar -tvzf "$T/seiten.tar.gz" > "$T/liste"; ! grep -qv '^[-d]' "$T/liste" || stopp "Unerlaubte Datei im Paket."
[ "$(wc -l < "$T/liste")" -le 2000 ] && [ "$(awk '{s+=$3} END{print s+0}' "$T/liste")" -le 200000000 ] || stopp "Das Paket ist zu gross."
mkdir "$T/seiten"; tar -xzf "$T/seiten.tar.gz" -C "$T/seiten" --no-same-owner --no-same-permissions
for s in haupt spiel politik; do
  [ -s "$T/seiten/$s/index.html" ] && grep -q '</html>' "$T/seiten/$s/index.html" || stopp "Die Seite $s ist unvollstaendig."
  sed -i "s/__DOMAIN__/$DOMAIN/g" "$T/seiten/$s/index.html"; mv "$T/seiten/$s" "$T/$s"
done
grep -o 'href="laden/[^"]*"' "$T/spiel/index.html" | cut -d'"' -f2 | sort -u > "$T/liste"; while read -r l; do [ -f "$T/$l" ] || stopp "Der Download $l fehlt."; done < "$T/liste"
mv "$T/laden" "$T/spiel/laden"; ln -s spiel/laden "$T/laden"; rm -rf -- "$T/seiten" "$T/seiten.tar.gz" "$T/liste"; chmod -R u=rwX,go=rX "$T"

# Austauschen ist ein einziger Schritt. Zeigt der Webserver danach nicht die neue Seite, geht es zurueck.
zeigt() { curl -sk --noproxy '*' --max-time 10 --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/" | cmp -s - "$A/aktuell/haupt/index.html"; }
setze() { ln -sfn "$1" "$A/.akt" && mv -T "$A/.akt" "$A/aktuell"; }
VOR="$(readlink "$A/aktuell" 2>/dev/null || true)"; PRUEF=0; [ -z "$VOR" ] || ! zeigt || PRUEF=1
NEU="stand-$ID-$(date +%s)"; mv "$T" "$A/$NEU"; trap - EXIT; setze "$NEU"
if [ $PRUEF = 1 ] && ! zeigt; then setze "$VOR"; echo "$H" > "$A/.schlecht"; rm -rf -- "${A:?}/$NEU"; stopp "Der neue Stand $ID wird nicht richtig angezeigt, der alte ist wieder da."; fi
for d in "$A"/stand-*; do b="$(basename "$d")"; [ "$b" = "$NEU" ] || [ "$b" = "$VOR" ] || rm -rf -- "${A:?}/$b"; done
echo "Neuer Stand $ID ist online."
