#!/bin/bash
# Gibt Webseiten und Programmen auf diesem Server eine eigene Adresse mit Verschlüsselung. Darunter arbeitet Caddy.
set -e
D=/etc/caddy/seiten W=/srv/www
hilfe() { cat <<'T'
So bekommt etwas auf diesem Server seine eigene Adresse:

  seite spiel spiel.deine-domain.de         das Spiel Demiurge
  seite neu blog.deine-domain.de            eine Webseite aus einem Ordner
  seite port app.deine-domain.de 3000       ein Programm, das auf Port 3000 läuft
  seite liste                               zeigt alles, was eingerichtet ist
  seite weg blog.deine-domain.de            nimmt die Adresse weg (Dateien bleiben liegen)

Vorher bei deinem Domain-Anbieter für die Subdomain einen A-Eintrag auf die IP dieses Servers anlegen.
T
}
stopp() { echo "FEHLER: $*"; exit 1; }
name() { N="$(echo "$1" | tr '[:upper:]' '[:lower:]' | sed 's#^https\?://##; s#/.*$##')"; [[ "$N" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]] || stopp "\"$1\" ist keine Adresse. So sieht eine aus: spiel.deine-domain.de"; }
caddy_da() {
  if ! command -v caddy >/dev/null; then
    ! ss -Hltn '( sport = :80 or sport = :443 )' | grep -q . || stopp "Auf Port 80 oder 443 läuft schon ein anderer Webserver. Bitte erst klären, was das ist: ss -ltnp"
    echo "Richte einmalig den Webserver ein ..."; apt-get update -qq; DEBIAN_FRONTEND=noninteractive apt-get install -y -qq caddy >/dev/null
  fi
  mkdir -p "$D" "$W"; grep -qF "import $D/*.caddy" /etc/caddy/Caddyfile 2>/dev/null || printf '\nimport %s/*.caddy\n' "$D" >> /etc/caddy/Caddyfile
  if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi
}
schreib() { # Name, Inhalt. Passt etwas nicht, gilt wieder der alte Stand
  local f="$D/$1.caddy" a="" log; [ -f "$f" ] && a="$(cat "$f")"
  printf '%s {\n\tencode gzip\n%s\n}\n' "$1" "$2" > "$f"
  if ! log="$(caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1)"; then if [ -n "$a" ]; then printf '%s\n' "$a" > "$f"; else rm -- "${D:?}/${1:?}.caddy"; fi; echo "$log" | tail -3; stopp "Das hat nicht geklappt, nichts wurde geändert."; fi
  systemctl enable -q caddy; if systemctl is-active -q caddy; then systemctl reload caddy; else systemctl start caddy; fi
}
zeigt() { # Zeigt die Domain schon hierher?
  local ziel; ziel="$(getent ahostsv4 "$1" | awk 'NR==1{print $1}' || true)"
  if [ -z "$ziel" ]; then echo "ACHTUNG: $1 gibt es noch nicht. Leg bei deinem Domain-Anbieter einen A-Eintrag auf die IP dieses Servers an. Danach geht es von selbst, das kann etwas dauern."
  elif ! hostname -I | tr ' ' '\n' | grep -qxF "$ziel" && [ "$ziel" != 127.0.0.1 ]; then echo "ACHTUNG: $1 zeigt auf $ziel. Prüf, ob das die IP dieses Servers ist. Wenn nicht, ändere den A-Eintrag."; fi
}
case "$1" in spiel|neu|port|weg) [ "$(id -u)" = 0 ] || stopp "Bitte als root anmelden." ;; esac
case "$1" in
  spiel) name "$2"; caddy_da; schreib "$N" "	reverse_proxy 127.0.0.1:7777"; echo "FERTIG: https://$N zeigt das Spiel."; zeigt "$N" ;;
  neu) name "$2"; caddy_da; mkdir -p "$W/$N"
    [ -n "$(ls -A "$W/$N")" ] || printf '<!doctype html><meta charset="utf-8"><title>%s</title><h1>%s</h1><p>Hier entsteht etwas. Die Dateien liegen in %s</p>\n' "$N" "$N" "$W/$N" > "$W/$N/index.html"
    schreib "$N" "	root * $W/$N
	file_server"; echo "FERTIG: https://$N zeigt die Dateien aus $W/$N"; zeigt "$N" ;;
  port) name "$2"; [[ "$3" =~ ^[0-9]{1,5}$ ]] && [ "$3" -ge 1 ] && [ "$3" -le 65535 ] || stopp "Es fehlt der Port, zum Beispiel: seite port $N 3000"; caddy_da; schreib "$N" "	reverse_proxy 127.0.0.1:$3"; echo "FERTIG: https://$N zeigt das Programm auf Port $3."; zeigt "$N" ;;
  liste) L=0; for f in "$D"/*.caddy; do [ -f "$f" ] || continue; L=1; b="$(basename "$f" .caddy)"; echo "https://$b  ->  $(awk '/reverse_proxy|root/{print $NF}' "$f")"; done; [ $L = 1 ] || echo "Noch nichts eingerichtet." ;;
  weg) name "$2"; [ -f "$D/$N.caddy" ] || stopp "$N ist nicht eingerichtet."; rm -- "${D:?}/${N:?}.caddy"; systemctl reload caddy; echo "FERTIG: $N ist weg. Dateien in $W/$N bleiben liegen, falls es welche gibt." ;;
  *) hilfe ;;
esac
