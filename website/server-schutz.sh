#!/bin/bash
# Schutz gegen Passwort-Raten (fail2ban) und eine Tuer weniger (LLMNR). Als root ausfuehren, noch einmal schadet nicht.
# An der Anmeldung selbst aendert sich nichts: Das Passwort gilt weiter.
export LC_ALL=C DEBIAN_FRONTEND=noninteractive; set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen."; exit 1; }
stopp() { echo; echo "FEHLER: $*"; echo "Schick mir den Text hier drüber."; exit 1; }

echo "1. Schutz gegen Passwort-Raten ..."
{ apt-get update && apt-get install -y fail2ban python3-systemd; } >/tmp/schutz.$$ 2>&1 || { tail -5 /tmp/schutz.$$; rm -f /tmp/schutz.$$; stopp "fail2ban ließ sich nicht installieren."; }; rm -f /tmp/schutz.$$
N=/etc/fail2ban/jail.d/schutz.local; [ ! -e "$N" ] || cp -a "$N" "$N.alt"
cat > "$N" <<'T'
# Wer sich in 10 Minuten achtmal vertippt, wird 15 Minuten gesperrt, beim naechsten Mal laenger, hoechstens eine Woche
[DEFAULT]
bantime = 15m
bantime.increment = true
bantime.maxtime = 1w
findtime = 10m
maxretry = 8
ignoreip = 127.0.0.1/8 ::1
[sshd]
enabled = true
backend = systemd
mode = normal
T
# Neuere Server melden Fehlversuche unter dem Namen sshd-session
F=/etc/fail2ban/filter.d/sshd.local; printf '[Definition]\n_daemon = sshd(?:-session)?\njournalmatch = _SYSTEMD_UNIT=ssh.service + _COMM=sshd + _COMM=sshd-session\n' > "$F"
if ! fail2ban-client -t >/dev/null 2>&1; then if [ -e "$N.alt" ]; then mv "$N.alt" "$N"; else rm -f "$N"; fi; stopp "Die Einstellung für fail2ban passt nicht. Sie ist wieder weg."; fi; rm -f "$N.alt"
systemctl enable fail2ban >/dev/null 2>&1; systemctl restart fail2ban; for _ in $(seq 20); do fail2ban-client status sshd >/dev/null 2>&1 && break; sleep 1; done
fail2ban-client status sshd >/dev/null 2>&1 || stopp "fail2ban startet nicht."; echo "   läuft"

echo "2. Tür 5355 schließen ..."
if systemctl is-active -q systemd-resolved; then
  mkdir -p /etc/systemd/resolved.conf.d; printf '[Resolve]\nLLMNR=no\nMulticastDNS=no\n' > /etc/systemd/resolved.conf.d/schutz.conf; systemctl restart systemd-resolved; sleep 1
  getent hosts deb.debian.org >/dev/null || getent hosts github.com >/dev/null || { rm -f /etc/systemd/resolved.conf.d/schutz.conf; systemctl restart systemd-resolved; stopp "Der Server findet keine Adressen mehr. Die Änderung ist zurückgenommen."; }
fi
if ss -Hltnu | grep -q ':5355 '; then echo "   ACHTUNG: noch offen"; else echo "   zu"; fi

echo "3. Alle Anmeldungen der letzten 14 Tage. Warst das immer du?"
{ timeout 60 journalctl -t sshd -t sshd-session --since '-14 days' -o short-iso --no-pager 2>/dev/null || true; } | { grep 'Accepted ' || true; } | sed -E 's/^([0-9-]+)T([0-9]+:[0-9]+).* for ([^ ]+) from ([0-9a-f]+[.:][0-9a-f]+)[^ ]* .*/   \1 \2 Uhr  \4.x.x/' | tail -40
echo "   (Uhrzeiten in $(date +%Z))"
echo; echo "FERTIG. Gerade gesperrt: $(fail2ban-client status sshd | awk -F: '/Currently banned/{gsub(/[ \t]/,"",$2); print $2}') Angreifer."
