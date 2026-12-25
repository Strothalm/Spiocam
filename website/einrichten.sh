#!/bin/bash
# Richtet die drei Webseiten und das Panel auf Debian oder Ubuntu ein oder bringt sie auf den neuen Stand.
# Konten, Links und das Spiel bleiben erhalten. Aufruf als root: bash einrichten.sh
set -e; umask 022
cd "$(dirname "$0")"
DOMAIN="__DOMAIN__" S=/etc/caddy/seiten W=/srv/www P=/opt/strothalm-panel/panel
stopp() { echo; echo "FEHLER: $*"; exit 1; }
[ "$(id -u)" = 0 ] || stopp "Bitte als root starten."
case "$(uname -m)" in x86_64) A=amd64 ;; aarch64) A=arm64 ;; *) stopp "Dieser Prozessor wird nicht unterstützt: $(uname -m)" ;; esac
if ! command -v caddy >/dev/null; then
  ! ss -Hltn '( sport = :80 or sport = :443 )' | grep -q . || stopp "Auf Port 80 oder 443 läuft schon ein anderer Webserver."
  echo "Richte einmalig den Webserver ein ..."; apt-get update -qq; DEBIAN_FRONTEND=noninteractive apt-get install -y -qq caddy >/dev/null
fi
mkdir -p "$S" "$W"; grep -qF "import $S/*.caddy" /etc/caddy/Caddyfile 2>/dev/null || printf '\nimport %s/*.caddy\n' "$S" >> /etc/caddy/Caddyfile

# Das Panel
id strothalm-panel >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin strothalm-panel
install -Dm755 "panel-$A" "$P"
cat > /etc/systemd/system/strothalm-panel.service <<'T'
[Unit]
Description=Panel der Website
After=network.target

[Service]
User=strothalm-panel
StateDirectory=strothalm-panel
StateDirectoryMode=0700
UMask=0077
ExecStart=/opt/strothalm-panel/panel
Restart=on-failure
MemoryMax=200M
TasksMax=60
NoNewPrivileges=true
ProtectSystem=strict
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
RestrictAddressFamilies=AF_INET AF_INET6
IPAddressAllow=localhost
IPAddressDeny=any
RestrictNamespaces=true
RestrictRealtime=true
RestrictSUIDSGID=true
LockPersonality=true
MemoryDenyWriteExecute=true
SystemCallArchitectures=native
SystemCallFilter=@system-service
SystemCallFilter=~@privileged @resources
CapabilityBoundingSet=

[Install]
WantedBy=multi-user.target
T
systemctl daemon-reload; systemctl enable -q strothalm-panel; systemctl restart strothalm-panel

# Die Dateien: erst daneben legen, dann austauschen. Was vorher da lag, kommt in die Sicherung.
lege() { # Ordner, Name
  local z="$W/$2" n="$W/.neu-$2"; rm -rf -- "${n:?}"; cp -r "$1" "$n"; chmod -R u=rwX,go=rX "$n"; touch "$n/.von-strothalm"
  if [ -L "$z" ]; then rm -- "$z"
  elif [ -e "$z" ]; then
    if [ -e "$z/.von-strothalm" ]; then rm -rf -- "${z:?}"; else mkdir -p /srv/sicherung; mv -- "$z" "/srv/sicherung/$2-$(date +%Y%m%d-%H%M%S)"; echo "Die alten Dateien von $2 liegen jetzt in /srv/sicherung"; fi
  fi
  mv -- "$n" "$z"
}
lege haupt "$DOMAIN"; lege spiel "spiel.$DOMAIN"; lege politik "powi-test.$DOMAIN"

ALT="$(mktemp -d)"; cp -a "$S/." "$ALT/"
kopf() { # Was der Browser darf (Content-Security-Policy)
  cat <<T
	encode gzip
	header {
		Content-Security-Policy "$1; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; upgrade-insecure-requests"
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options nosniff
		X-Frame-Options DENY
		Referrer-Policy strict-origin-when-cross-origin
		Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
		Cross-Origin-Opener-Policy same-origin
		-Server
	}
	@versteckt path */.*
	respond @versteckt 404
T
}
# Holt sich der Server die Seiten schon selbst (automatik.sh), bleibt es dabei
dateien() { local o="$W/$1"; [ ! -e "$W/auto/aktuell/$2/index.html" ] || o="$W/auto/aktuell/$2"; printf '\troot * %s\n\tfile_server\n' "$o"; }
{ echo "$DOMAIN {"; kopf "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'self'"
  printf '\t@panel path /admin /admin/* /links.json\n\treverse_proxy @panel 127.0.0.1:7780\n'; if [ -e "$W/auto/aktuell/auswahl/index.html" ]; then dateien "$DOMAIN" auswahl; else dateien "$DOMAIN" haupt; fi; echo "}"; } > "$S/$DOMAIN.caddy"
printf 'www.%s {\n\tredir https://%s{uri} permanent\n}\n' "$DOMAIN" "$DOMAIN" > "$S/www.$DOMAIN.caddy"
{ echo "spiel.$DOMAIN {"; kopf "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; form-action 'none'"; dateien "spiel.$DOMAIN" spiel; echo "}"; } > "$S/spiel.$DOMAIN.caddy"
{ echo "powi-test.$DOMAIN {"; kopf "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; form-action 'none'"; dateien "powi-test.$DOMAIN" politik; echo "}"; } > "$S/powi-test.$DOMAIN.caddy"
if ! L="$(caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1)"; then
  find "$S" -maxdepth 1 -name '*.caddy' -delete; cp -a "$ALT/." "$S/"; echo "$L" | tail -3; stopp "Der Webserver nimmt die Einstellungen nicht an. Es gelten wieder die alten."
fi
rm -rf -- "${ALT:?}"
systemctl enable -q caddy; if systemctl is-active -q caddy; then systemctl reload caddy; else systemctl start caddy; fi
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi

for _ in 1 2 3 4 5 6 7 8 9 10; do (exec 3<>/dev/tcp/127.0.0.1/7780) 2>/dev/null && O=1 && break; sleep 1; done
[ "$O" = 1 ] || { journalctl -u strothalm-panel -n 15 --no-pager; stopp "Das Panel startet nicht. Schick mir den Text hier drüber."; }

# Mit diesem Befehl bekommt der Chef jederzeit einen neuen Link, auch wenn er sein Passwort vergessen hat
cat > /usr/local/bin/chef-link <<T
#!/bin/bash
[ "\$(id -u)" = 0 ] || { echo "Bitte als root anmelden."; exit 1; }
cd / && C="\$(runuser -u strothalm-panel -- $P -chef-link -ordner /var/lib/strothalm-panel)" && echo "https://$DOMAIN/admin/#einladung=\$C"
T
chmod 755 /usr/local/bin/chef-link

IP="$(hostname -I | tr ' ' '\n')"; for n in "$DOMAIN" "www.$DOMAIN" "spiel.$DOMAIN" "powi-test.$DOMAIN"; do
  Z="$(getent ahostsv4 "$n" | awk 'NR==1{print $1}' || true)"
  if [ -z "$Z" ]; then echo "ACHTUNG: Für $n fehlt noch der A-Eintrag. Sobald er da ist, geht es von selbst."
  elif ! grep -qxF "$Z" <<<"$IP"; then echo "ACHTUNG: $n zeigt auf $Z. Prüf, ob das dieser Server ist."; fi
done
echo; echo "FERTIG."; echo "  https://$DOMAIN"; echo "  https://spiel.$DOMAIN"; echo "  https://powi-test.$DOMAIN"
if ! grep -q '"chef": true' /var/lib/strothalm-panel/panel.json 2>/dev/null; then
  echo; echo "Dein persönlicher Link fürs Panel. Er gilt 48 Stunden und nur einmal, gib ihn niemandem:"; echo; echo "  $(chef-link)"
fi
