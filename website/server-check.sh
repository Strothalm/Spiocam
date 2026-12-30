#!/bin/bash
# Sicherheits-Check fuer den eigenen Server. Liest nur und aendert nichts. Als root ausfuehren.
# Die Ausgabe enthaelt keine Passwoerter und Schluessel, fremde Adressen sind gekuerzt.
export LC_ALL=C; set -u
[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen."; exit 1; }
gut=0; schlecht=0
ok() { gut=$((gut+1)); echo "  ok       $*"; }
acht() { schlecht=$((schlecht+1)); echo "  ACHTUNG  $*"; }
info() { echo "           $*"; }
kurz() { sed -E 's/([0-9]+\.[0-9]+)\.[0-9]+\.[0-9]+/\1.x.x/g; s/([0-9a-f]+:[0-9a-f]+):[0-9a-f:]+/\1:x/g'; }

echo "== Anmeldung (SSH)"
C="$(sshd -T 2>/dev/null || true)"; w() { awk -v k="$1" '$1==k{print $2; exit}' <<<"$C"; }
if [ -z "$C" ]; then info "SSH-Einstellungen nicht lesbar"; else
  if [ "$(w passwordauthentication)" = yes ]; then acht "Anmelden per Passwort ist erlaubt"; else ok "Anmelden nur mit Schlüssel"; fi
  case "$(w permitrootlogin)" in yes) acht "root darf sich mit Passwort anmelden";; *) ok "root nicht per Passwort";; esac
  [ "$(w permitemptypasswords)" = no ] && ok "leere Passwörter verboten" || acht "leere Passwörter erlaubt"
fi
if systemctl is-active -q fail2ban 2>/dev/null; then ok "fail2ban sperrt Angreifer aus"; else acht "Kein Schutz gegen Passwort-Raten (fail2ban fehlt)"; fi
L="$(timeout 40 journalctl -t sshd -t sshd-session --since '-7 days' -o short-iso --no-pager 2>/dev/null || true)"
info "Falsche Anmeldungen in 7 Tagen: $(grep -c 'Failed password\|Invalid user' <<<"$L")"
info "Erfolgreiche Anmeldungen in 7 Tagen, nach Herkunft (sollten alle von dir sein):"
grep 'Accepted ' <<<"$L" | sed -E 's/^([0-9-]+)T.* Accepted ([a-z-]+)[^ ]* for ([^ ]+) from ([^ ]+) .*/\4 \3 \2/' | sort | uniq -c | sort -rn | head -8 | kurz | sed 's/^/             /'

echo "== Benutzer"
N="$(awk -F: '$3==0{print $1}' /etc/passwd | tr '\n' ' ')"; [ "$N" = "root " ] && ok "nur root hat alle Rechte" || acht "Mehrere mit root-Rechten: $N"
N="$(awk -F: '$2==""{print $1}' /etc/shadow | tr '\n' ' ')"; [ -z "$N" ] && ok "niemand ohne Passwort" || acht "Ohne Passwort: $N"
info "Anmelden können sich: $(awk -F: '$7 !~ /(nologin|false|sync)$/{print $1}' /etc/passwd | tr '\n' ' ')"
while IFS=: read -r n _ _ _ _ h _; do f="$h/.ssh/authorized_keys"; [ -s "$f" ] && info "Schlüssel bei $n: $(grep -cE '^[^#]*(ssh-|ecdsa|sk-)' "$f")"; done < /etc/passwd

echo "== Offene Türen (von außen erreichbar)"
P="$(ss -Hltnp | awk '$4 !~ /^(127\.|\[::1\])/{n=split($4,a,":"); p=a[n]; q=$6; sub(/.*\(\("/,"",q); sub(/".*/,"",q); print p, q}' | sort -un)"
while read -r p n; do [ -n "$p" ] || continue; case "$p" in 22|80|443|7777) ok "$p $n";; *) acht "$p $n: sollte das offen sein?";; esac; done <<<"$P"
U="$(ss -Hlunp | awk '$4 !~ /^(127\.|\[::1\])/{n=split($4,a,":"); q=$6; sub(/.*\(\("/,"",q); sub(/".*/,"",q); print a[n] "/" q}' | sort -u | tr '\n' ' ')"; info "UDP: ${U:-nichts}"
if command -v ufw >/dev/null && ufw status | grep -q 'Status: active'; then ok "Firewall ist an"; elif [ "$(nft list ruleset 2>/dev/null | grep -c 'hook input.*policy drop')" -gt 0 ]; then ok "Firewall ist an (nft)"; else acht "Keine Firewall auf dem Server"; fi

echo "== Updates"
. /etc/os-release; info "$PRETTY_NAME"
[ -n "$(find /var/lib/apt/lists -maxdepth 1 -name '*Release' -mtime -7 2>/dev/null | head -1)" ] && ok "Update-Liste ist frisch" || acht "Update-Liste ist älter als eine Woche"
A="$(timeout 60 apt list --upgradable 2>/dev/null | grep -c '/' || true)"; [ "$A" = 0 ] && ok "alles aktuell" || acht "$A Updates warten, davon Sicherheit: $(timeout 60 apt list --upgradable 2>/dev/null | grep -ci security)"
if [ "$(apt-config dump APT::Periodic::Unattended-Upgrade 2>/dev/null | grep -c '"1"')" -gt 0 ] && command -v unattended-upgrade >/dev/null; then ok "Sicherheits-Updates kommen von selbst"; else acht "Sicherheits-Updates kommen nicht von selbst"; fi
[ -e /run/reboot-required ] && acht "Neustart nötig, damit Updates wirken" || ok "kein Neustart nötig"

echo "== Deine Dienste"
for d in caddy strothalm-panel demiurge webseite-holen; do
  systemctl cat "$d" >/dev/null 2>&1 || continue; u="$(systemctl show -p User --value "$d")"; [ -n "$u" ] || u="$(systemctl show -p DynamicUser --value "$d" | sed 's/yes/eigener/;s/no/root/')"
  [ "$u" = root ] && acht "$d läuft als root" || ok "$d läuft als $u"
done
for f in /var/lib/strothalm-panel/panel.json /etc/shadow; do [ -e "$f" ] || continue; m="$(stat -Lc %a "$f")"; [ "$((8#$m & 7))" = 0 ] && ok "$(basename "$f") ist nicht für alle lesbar" || acht "$(basename "$f") kann jeder lesen ($m)"; done
F="$(find /etc /opt /srv /usr/local -xdev -type f -perm -0002 2>/dev/null | head -5)"; [ -z "$F" ] && ok "keine Dateien, die jeder ändern kann" || { acht "Jeder kann ändern:"; sed 's/^/             /' <<<"$F"; }
F="$(systemctl --failed --no-legend --plain 2>/dev/null | awk '{print $1}' | tr '\n' ' ')"; [ -z "$F" ] && ok "kein Dienst ist abgestürzt" || acht "Abgestürzt: $F"

echo "== Spuren von Einbrechern"
F="$(ls -l /proc/[0-9]*/exe 2>/dev/null | grep -E -- '-> (/tmp|/dev/shm|/var/tmp)/|-> /[^ ]* \(deleted\)' | sed 's/.*-> //' | sort -u | head -5)"; [ -z "$F" ] && ok "keine verdächtigen Programme" || { acht "Bitte ansehen (nach einem Update oft harmlos):"; sed 's/^/             /' <<<"$F"; }
F="$(find / -xdev -type f \( -perm -4000 -o -perm -2000 \) 2>/dev/null | while read -r f; do dpkg -S "$f" >/dev/null 2>&1 || dpkg -S "${f#/usr}" >/dev/null 2>&1 || echo "$f"; done | head -5)"; [ -z "$F" ] && ok "keine fremden Programme mit root-Rechten" || { acht "Fremde Programme mit root-Rechten:"; sed 's/^/             /' <<<"$F"; }
[ -s /etc/ld.so.preload ] && acht "/etc/ld.so.preload ist gefüllt" || ok "nichts in ld.so.preload"
info "Selbst angelegte Zeitpläne: $({ crontab -l 2>/dev/null | grep -cv '^#' || true; }) bei root, in cron.d: $(ls /etc/cron.d 2>/dev/null | tr '\n' ' ')"
info "Eigene Dienste: $(find /etc/systemd/system -maxdepth 1 -type f \( -name '*.service' -o -name '*.timer' \) -printf '%f ')"
info "Größter Verbrauch: $(ps -eo pcpu,comm --sort=-pcpu --no-headers | grep -v ' ps$' | head -3 | awk '{print $2" "$1"%"}' | paste -sd, )"
info "Platte: $(df -h / | awk 'NR==2{print $5" voll, "$4" frei"}')"
echo; echo "FERTIG: $gut Punkte gut, $schlecht zum Ansehen. Es wurde nichts geändert."
