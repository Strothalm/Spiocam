#!/bin/bash
# Einmal als root ausfuehren: Danach holt sich der Server neue Webseiten selbst von GitHub. Vorn steht die Auswahl, jede Person
# hat ihre eigene Adresse. Noch einmal ausfuehren schadet nicht.
# Neue Spielversion: siehe game/server/automatik, oder die ZIPs nach /srv/www/spiele legen.
# Aufruf: bash automatik.sh DOMAIN GITHUB-NAME/PROJEKT ZWEIG COMMIT     Abschalten: systemctl disable --now webseite-holen.timer
set -e; umask 022
stopp() { echo; echo "FEHLER: $*"; exit 1; }
[ "$(id -u)" = 0 ] || stopp "Bitte als root starten."
DOMAIN="$1" REPO="$2" B="$3" C="$4" A=/srv/www/auto S=/etc/caddy/seiten U=webseite-holen
[[ "$DOMAIN" =~ ^[a-z0-9.-]+\.[a-z]+$ && "$REPO" =~ ^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$ && "$B" =~ ^[A-Za-z0-9._/-]+$ && "$C" =~ ^[0-9a-f]{40}$ ]] || stopp "Angaben fehlen."
for n in "$DOMAIN" "spiel.$DOMAIN" "powi-test.$DOMAIN"; do [ -f "$S/$n.caddy" ] || stopp "$n ist noch nicht eingerichtet. Erst Website.zip einspielen."; done
command -v curl >/dev/null || { apt-get update -qq; DEBIAN_FRONTEND=noninteractive apt-get install -y -qq curl ca-certificates >/dev/null; }
id "$U" >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin "$U"
install -d -m755 -o "$U" -g "$U" "$A"; install -d -m755 /srv/www/spiele
if [ -z "$(ls -A /srv/www/spiele)" ]; then ls "/srv/www/spiel.$DOMAIN/laden/"*.zip >/dev/null 2>&1 || stopp "Die Spiel-Dateien fehlen noch. Erst Spiele1.zip und Spiele2.zip einspielen."; cp -p "/srv/www/spiel.$DOMAIN/laden/"*.zip /srv/www/spiele/; chmod 644 /srv/www/spiele/*; fi
if [ -f "$(dirname "$0")/holen.sh" ]; then H="$(dirname "$0")/holen.sh"; else H="$(mktemp)"; curl -fsSL --proto '=https' -o "$H" "https://raw.githubusercontent.com/$REPO/$C/website/holen.sh"; fi
bash -n "$H"; install -Dm755 "$H" /opt/webseite-holen/holen.sh
cat > "/etc/systemd/system/$U.service" <<T
[Unit]
Description=Neue Webseiten von GitHub holen
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
User=$U
Environment=DOMAIN=$DOMAIN REPO=$REPO BRANCH=$B
ExecStart=/opt/webseite-holen/holen.sh
TimeoutStartSec=30min
UMask=0022
MemoryMax=300M
TasksMax=50
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$A
InaccessiblePaths=-/var/lib/strothalm-panel -/var/lib/demiurge -/opt/demiurge
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectKernelLogs=true
ProtectControlGroups=true
ProtectClock=true
ProtectHostname=true
ProtectProc=invisible
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
RestrictNamespaces=true
RestrictRealtime=true
RestrictSUIDSGID=true
LockPersonality=true
SystemCallArchitectures=native
SystemCallFilter=@system-service
CapabilityBoundingSet=
T
cat > "/etc/systemd/system/$U.timer" <<T
[Unit]
Description=Alle fuenf Minuten nach neuen Webseiten sehen

[Timer]
OnCalendar=*:0/5
RandomizedDelaySec=45
Persistent=true

[Install]
WantedBy=timers.target
T
systemctl daemon-reload; echo "Hole den ersten Stand, das kann eine Minute dauern ..."
systemctl start "$U.service" || { journalctl -u "$U" -n 8 --no-pager; stopp "Das Holen klappt nicht. Deine Seiten laufen unverändert weiter. Schick mir den Text hier drüber."; }
[ -e "$A/aktuell/auswahl/index.html" ] && [ -e "$A/aktuell/theorb/index.html" ] || stopp "Es kam nichts an. Deine Seiten laufen unverändert weiter."

# Den Webserver auf die neuen Ordner zeigen lassen
ALT="$(mktemp -d)"; cp -a "$S/." "$ALT/"
um() { sed -i "s#^\(\s*root \* \).*#\1$A/aktuell/$2#" "$S/$1.caddy"; }
# Die Seiten der Personen bekommen dieselben Regeln wie die Hauptseite und die Spielseite
neu() { sed "1s/.*/$2.$DOMAIN {/" "$S/$1.caddy" > "$S/$2.$DOMAIN.caddy"; um "$2.$DOMAIN" "$3"; }
neu "$DOMAIN" strothalm haupt; neu "spiel.$DOMAIN" theorb theorb
um "$DOMAIN" auswahl; um "spiel.$DOMAIN" spiel; um "powi-test.$DOMAIN" politik
# Was sich nie aendert, behaelt der Browser. Bei allem anderen fragt er kurz nach, ob es neuer ist.
for f in "$S/$DOMAIN.caddy" "$S"/*."$DOMAIN.caddy"; do
  if grep -q '^	encode gzip$' "$f" && ! grep -q '@fest' "$f"; then sed -i '/^	encode gzip$/r /dev/stdin' "$f" <<'T'
	@fest query v=*
	header @fest Cache-Control "public, max-age=31536000, immutable"
	@bild {
		path /schrift/* /bilder/*
		not query v=*
	}
	header @bild Cache-Control "public, max-age=86400"
	@sonst {
		not path /schrift/* /bilder/* /admin /admin/* /links.json
		not query v=*
	}
	header @sonst Cache-Control no-cache
T
  fi
done
if ! L="$(caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1)" || ! systemctl reload caddy; then find "$S" -maxdepth 1 -name '*.caddy' -delete; cp -a "$ALT/." "$S/"; systemctl reload caddy || true; echo "$L" | tail -3; stopp "Der Webserver nimmt die Änderung nicht an. Es gilt wieder der alte Stand."; fi
rm -rf -- "${ALT:?}"; systemctl enable -q --now "$U.timer"
echo; for n in "$DOMAIN" "strothalm.$DOMAIN" "theorb.$DOMAIN"; do
  Z="$(getent ahostsv4 "$n" | awk 'NR==1{print $1}' || true)"
  if [ -z "$Z" ]; then echo "ACHTUNG: Für $n fehlt noch der A-Eintrag. Sobald er da ist, geht es von selbst."
  elif ! hostname -I | tr ' ' '\n' | grep -qxF "$Z"; then echo "ACHTUNG: $n zeigt auf $Z. Prüf, ob das dieser Server ist."; fi
done
echo "FERTIG. Änderungen an den Webseiten kommen ab jetzt von selbst, spätestens nach etwa sechs Minuten."
