#!/bin/bash
# Einmal als root ausfuehren: Danach baut und veroeffentlicht der Server neue Spielversionen selbst, sobald auf GitHub eine hoehere Version steht.
# Noch einmal ausfuehren schadet nicht. Aufruf: bash einrichten.sh GITHUB-NAME/PROJEKT ZWEIG COMMIT VERMITTLUNG
# Abschalten: systemctl disable --now spiel-bauen.timer
set -e; umask 022
stopp() { echo; echo "FEHLER: $*"; exit 1; }
[ "$(id -u)" = 0 ] || stopp "Bitte als root starten."
REPO="$1" B="$2" C="$3" M="$4" U=spiel-bauen N=/opt/spiel-automatik A=/var/lib/spiel-bauen
[[ "$REPO" =~ ^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$ && "$B" =~ ^[A-Za-z0-9._/-]+$ && "$C" =~ ^[0-9a-f]{40}$ && "$M" =~ ^https?://[A-Za-z0-9.:-]+$ ]] || stopp "Angaben fehlen."
[ -x /opt/demiurge/demiurge-server ] && [ -d /srv/www/spiele ] || stopp "Spiel-Server oder Webseite sind noch nicht eingerichtet."
[ "$(uname -m)" = x86_64 ] || stopp "Dieser Prozessor wird nicht unterstützt: $(uname -m)"
[ "$(df -Pm /var/lib | awk 'NR==2{print $4}')" -gt 4000 ] || stopp "Es sind weniger als 4 GB Platz frei."
echo "Richte alles ein, das dauert ein paar Minuten ..."
apt-get update -qq; DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends curl ca-certificates golang-go zip unzip python3 iproute2 >/dev/null
id "$U" >/dev/null 2>&1 || useradd -r -M -d "$A" -s /usr/sbin/nologin "$U"
install -d -m700 -o "$U" -g "$U" "$A"; install -d -m755 "$N"; T="$(mktemp -d)"; trap 'rm -rf -- "${T:?}"' EXIT
for f in bauen einspielen; do if [ -f "$(dirname "$0")/$f.sh" ]; then cp "$(dirname "$0")/$f.sh" "$T/"; else curl -fsSL --proto '=https' -o "$T/$f.sh" "https://raw.githubusercontent.com/$REPO/$C/game/server/automatik/$f.sh"; fi; bash -n "$T/$f.sh"; install -m755 "$T/$f.sh" "$N/$f.sh"; done
# Werkzeug fuer die einfache Mac-Signatur, feste Fassung mit Pruefsumme
curl -fsSL --proto '=https' -o "$T/rc.tgz" "https://github.com/indygreg/apple-platform-rs/releases/download/apple-codesign%2F0.29.0/apple-codesign-0.29.0-x86_64-unknown-linux-musl.tar.gz"
echo "dbe85cedd8ee4217b64e9a0e4c2aef92ab8bcaaa41f20bde99781ff02e600002  $T/rc.tgz" | sha256sum -c --quiet || stopp "Das Mac-Werkzeug hat die falsche Prüfsumme."
tar -xzf "$T/rc.tgz" -C "$T" --strip-components=1; install -m755 "$T/rcodesign" "$N/rcodesign"; rm -f "$N/schlecht"
cat > /etc/systemd/system/spiel-bauen.service <<E
[Unit]
Description=Neue Demiurge-Version bauen
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
User=$U
Environment=REPO=$REPO BRANCH=$B ORDNER=$A VERMITTLUNG=$M
ExecStart=$N/bauen.sh
TimeoutStartSec=45min
UMask=0022
Nice=15
IOSchedulingClass=idle
CPUWeight=20
MemoryMax=3G
TasksMax=300
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$A
InaccessiblePaths=-/var/lib/strothalm-panel -/var/lib/demiurge -/srv/www/auto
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
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX AF_NETLINK
RestrictNamespaces=true
RestrictRealtime=true
RestrictSUIDSGID=true
LockPersonality=true
CapabilityBoundingSet=
E
cat > /etc/systemd/system/spiel-einspielen.service <<E
[Unit]
Description=Neue Demiurge-Version einspielen
After=spiel-bauen.service

[Service]
Type=oneshot
Environment=ORDNER=$A NUTZER=$U
ExecStart=$N/einspielen.sh
TimeoutStartSec=15min
PrivateTmp=true
E
for q in "bauen:2/10:Alle zehn Minuten nach einer neuen Demiurge-Version sehen" "einspielen:4/5:Fertige Demiurge-Versionen einspielen"; do IFS=: read -r n t d <<< "$q"; cat > "/etc/systemd/system/spiel-$n.timer" <<E
[Unit]
Description=$d

[Timer]
OnCalendar=*:$t
Persistent=true

[Install]
WantedBy=timers.target
E
done
systemctl daemon-reload; echo "Baue das Spiel zum ersten Mal, das dauert etwa fünf Minuten. Bitte warten ..."
systemctl start spiel-bauen.service || { journalctl -u spiel-bauen -n 15 --no-pager; stopp "Das Bauen klappt nicht. Dein Server läuft unverändert weiter. Schick mir den Text hier drüber."; }
systemctl start spiel-einspielen.service || { journalctl -u spiel-einspielen -n 15 --no-pager; stopp "Das Einspielen klappt nicht. Schick mir den Text hier drüber."; }
systemctl enable -q --now spiel-bauen.timer spiel-einspielen.timer
echo; journalctl -u spiel-einspielen -n 40 -o cat --no-pager | grep '^Version' | tail -1 || true
echo "Auf der Webseite: Version $(ls /srv/www/spiele | sed -n 's/^Demiurge-Windows-\([0-9.]*\)\.zip$/\1/p' | sort -V | tail -1)"
echo "FERTIG. Neue Spielversionen kommen ab jetzt von selbst."
