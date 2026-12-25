#!/bin/bash
# Einmal als root ausfuehren: Danach holt sich der Server neue Webseiten selbst von GitHub.
# Neue Spielversion: die ZIPs nach /srv/www/spiele legen, der Rest passiert von selbst.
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
[ -e "$A/aktuell/haupt/index.html" ] || stopp "Es kam nichts an. Deine Seiten laufen unverändert weiter."

# Den Webserver auf die neuen Ordner zeigen lassen
ALT="$(mktemp -d)"; cp -a "$S/." "$ALT/"
um() { sed -i "s#^\(\s*root \* \).*#\1$A/aktuell/$2#" "$S/$1.caddy"; }
um "$DOMAIN" haupt; um "spiel.$DOMAIN" spiel; um "powi-test.$DOMAIN" politik
if ! L="$(caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1)" || ! systemctl reload caddy; then cp -a "$ALT/." "$S/"; systemctl reload caddy || true; echo "$L" | tail -3; stopp "Der Webserver nimmt die Änderung nicht an. Es gilt wieder der alte Stand."; fi
rm -rf -- "${ALT:?}"; systemctl enable -q --now "$U.timer"
echo; echo "FERTIG. Änderungen an den Webseiten kommen ab jetzt von selbst, spätestens nach etwa sechs Minuten."
