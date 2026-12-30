#!/bin/bash
# Einmal als root ausfuehren: richtet Apogäum samt Adresse ein. Danach holt sich der Server neue Stände selbst von GitHub (holen.sh).
# Noch einmal ausfuehren schadet nicht. Aufruf: bash einrichten.sh ADRESSE GITHUB-NAME/PROJEKT ZWEIG COMMIT [PORT]
# Fasst nur eigene Sachen an: /opt/apogaeum*, /var/lib/apogaeum* (Spielstände), die Dienste apogaeum* und die eine Caddy-Datei der Adresse.
# Abschalten: systemctl disable --now apogaeum-holen.timer
set -euo pipefail; umask 022
N="${1:-}" REPO="${2:-}" B="${3:-}" C="${4:-}" PORT="${5:-3040}" O=/opt/apogaeum U=/etc/systemd/system/apogaeum.service A=/opt/apogaeum-automatik S=/etc/caddy/seiten
stopp() { echo; echo "FEHLER: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || stopp "Bitte als root anmelden."
[[ "$N" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ && "$REPO" =~ ^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$ && "$B" =~ ^[A-Za-z0-9._/-]+$ && "$C" =~ ^[0-9a-f]{40}$ ]] || stopp "Angaben fehlen."
[[ "$PORT" =~ ^[0-9]{4,5}$ ]] && [ "$PORT" -ge 1024 ] && [ "$PORT" -le 65535 ] || stopp "Der Port muss eine Zahl zwischen 1024 und 65535 sein."
command -v caddy >/dev/null && [ -d "$S" ] || stopp "Hier fehlt der Webserver Caddy mit $S. Nichts wurde geändert."
F="$S/$N.caddy"; if [ -f "$F" ] && ! grep -q '^# Apogaeum' "$F"; then stopp "$N gehört schon zu einer anderen Seite. Nichts wurde geändert."; fi
if [ ! -f "$U" ] && ss -Hltn "sport = :$PORT" | grep -q .; then stopp "Port $PORT ist schon belegt. Nimm einen anderen: häng an den Befehl noch 3041 an"; fi

echo "1/3 Programm Node.js"
if [ ! -x /usr/bin/node ]; then apt-get update -qq; DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends nodejs >/dev/null; fi
[ "$(/usr/bin/node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || stopp "Node.js ist zu alt."

echo "2/3 Spiel holen und starten"
id apogaeum >/dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir /var/lib/apogaeum --shell /usr/sbin/nologin apogaeum
install -d -m755 "$A"; H="$(mktemp)"; trap 'rm -f -- "$H"' EXIT
if grep -qs apogaeum/spiel "$(dirname "$0")/holen.sh"; then cp "$(dirname "$0")/holen.sh" "$H"; else curl -fsSL --proto '=https' -o "$H" "https://raw.githubusercontent.com/$REPO/$C/apogaeum/holen.sh"; fi
bash -n "$H"; install -m755 "$H" "$A/holen.sh"; rm -f -- "$A/schlecht" "$A/stand"
cat > "$U" <<T
[Unit]
Description=Apogaeum (Raketenspiel)
After=network.target

[Service]
User=apogaeum
Group=apogaeum
WorkingDirectory=$O
Environment=NODE_ENV=production HOST=127.0.0.1 PORT=$PORT DATA_DIR=/var/lib/apogaeum
ExecStart=/usr/bin/node $O/server.js
Restart=always
RestartSec=3
MemoryMax=400M
TasksMax=64
StateDirectory=apogaeum
StateDirectoryMode=0700
UMask=0077
NoNewPrivileges=true
CapabilityBoundingSet=
ProtectSystem=strict
ProtectHome=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
PrivateTmp=true
PrivateDevices=true
RestrictSUIDSGID=true
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX

[Install]
WantedBy=multi-user.target
T
cat > /etc/systemd/system/apogaeum-holen.service <<T
[Unit]
Description=Neuen Stand von Apogaeum holen
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
Environment=REPO=$REPO BRANCH=$B PORT=$PORT
ExecStart=$A/holen.sh
TimeoutStartSec=20min
UMask=0022
PrivateTmp=true
ProtectHome=true
ProtectSystem=strict
ReadWritePaths=/opt /var/lib
InaccessiblePaths=-/var/lib/strothalm-panel -/var/lib/demiurge
NoNewPrivileges=true
T
cat > /etc/systemd/system/apogaeum-holen.timer <<T
[Unit]
Description=Alle fuenf Minuten nach einem neuen Stand von Apogaeum sehen

[Timer]
OnCalendar=*:3/5
RandomizedDelaySec=45
Persistent=true

[Install]
WantedBy=timers.target
T
systemctl daemon-reload
systemctl start apogaeum-holen.service || { journalctl -u apogaeum-holen -n 15 --no-pager -o cat; stopp "Das Holen klappt nicht. Deine anderen Seiten laufen unverändert weiter. Schick mir den Text hier drüber."; }
systemctl enable -q apogaeum; systemctl enable -q --now apogaeum-holen.timer

echo "3/3 Adresse"
FA=""; [ ! -f "$F" ] || FA="$(cat "$F")"
cat > "$F" <<T
# Apogaeum
$N {
	header {
		Strict-Transport-Security "max-age=31536000"
		X-Frame-Options DENY
		Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
		-Server
	}
	reverse_proxy 127.0.0.1:$PORT {
		header_up X-Real-IP {remote_host}
	}
}
T
chmod 644 "$F"
if ! L="$(caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1)" || ! systemctl reload caddy; then
  if [ -n "$FA" ]; then printf '%s\n' "$FA" > "$F"; else rm -f -- "$F"; fi
  systemctl reload caddy || true; echo "$L" | tail -3; stopp "Der Webserver nimmt die Adresse nicht an. Deine anderen Seiten laufen wie vorher."
fi
Z="$(getent ahostsv4 "$N" | awk 'NR==1{print $1}' || true)"
if [ -z "$Z" ]; then echo "ACHTUNG: Für $N fehlt noch der A-Eintrag beim Domain-Anbieter. Sobald er da ist, geht es von selbst."
elif ! hostname -I | tr ' ' '\n' | grep -qxF "$Z"; then echo "ACHTUNG: $N zeigt auf $Z. Prüf, ob das dieser Server ist."; fi
G=0; for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do if curl -fs --noproxy '*' --max-time 5 --resolve "$N:443:127.0.0.1" "https://$N/health" | grep -q '"projekte"'; then G=1; break; fi; sleep 2; done
echo; if [ $G = 1 ]; then echo "FERTIG: https://$N läuft. Neue Stände kommen ab jetzt von selbst."; else echo "FAST FERTIG: Das Spiel läuft, nur die Verschlüsselung für https://$N ist noch nicht da. Meist kommt sie in ein paar Minuten von selbst."; fi
