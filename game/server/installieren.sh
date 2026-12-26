#!/bin/bash
# Richtet den Demiurge-Server auf Debian oder Ubuntu ein oder bringt ihn auf den neuen Stand. Welten bleiben erhalten.
# Dazu kommt der Befehl "seite", mit dem beliebige Webseiten und Programme ihre eigene Adresse auf diesem Server bekommen.
# Aufruf als root: bash installieren.sh [SERVER-PASSWORT | --offen]   (ohne Angabe bleibt alles, wie es ist)
set -e
[ "$(id -u)" = 0 ] || { echo "Bitte als root starten: sudo bash $0"; exit 1; }
cd "$(dirname "$0")"
case "$(uname -m)" in x86_64) P=demiurge-server-linux ;; aarch64) P=demiurge-server-linux-arm64 ;; *) echo "Dieser Prozessor wird nicht unterstützt: $(uname -m)"; exit 1 ;; esac
id demiurge >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin demiurge
install -Dm755 "$P" /opt/demiurge/demiurge-server
install -m644 demiurge.service /etc/systemd/system/demiurge.service
install -m755 seite.sh /usr/local/bin/seite
if [ -n "$1" ]; then
  install -d -m755 -o demiurge -g demiurge /var/lib/demiurge
  if [ "$1" = --offen ]; then rm -f /var/lib/demiurge/serverpasswort.txt
  else (umask 077; printf '%s\n' "$1" > /var/lib/demiurge/serverpasswort.txt); chown demiurge:demiurge /var/lib/demiurge/serverpasswort.txt; fi
fi
systemctl daemon-reload
systemctl enable demiurge >/dev/null 2>&1
systemctl restart demiurge
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow 7777/tcp >/dev/null; fi
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if (exec 3<>/dev/tcp/127.0.0.1/7777) 2>/dev/null; then
    echo; echo "FERTIG. Der Demiurge-Server läuft."; if [ -s /var/lib/demiurge/serverpasswort.txt ]; then echo "Server-Passwort: ist gesetzt"; else echo "Server-Passwort: keins, jeder mit der Adresse kann hier spielen"; fi; echo "Weitere Sachen hosten: seite hilfe"; exit 0
  fi
  sleep 1
done
echo; echo "FEHLER: Der Server antwortet nicht. Das hier sagt er:"; journalctl -u demiurge -n 15 --no-pager; exit 1
