#!/bin/bash
# Einmal als root ausfuehren, solange das Projekt noch oeffentlich ist. Danach darf es auf GitHub privat sein, und alles kommt weiter von selbst:
# Der Server bekommt einen eigenen Schluessel, der nur lesen darf, und haelt damit eine Kopie des Projekts. Webseiten, Demiurge und Apogaeum
# holen ihre neuen Staende dann aus dieser Kopie. Fehlt Apogaeum noch, wird es vorher eingerichtet. Noch einmal ausfuehren schadet nicht.
# Aufruf: bash privat.sh DOMAIN GITHUB-NAME/PROJEKT ZWEIG COMMIT     Abschalten: systemctl disable --now quelle-holen.timer und /var/lib/quelle wegnehmen
set -euo pipefail; umask 022
DOMAIN="${1:-}" REPO="${2:-}" B="${3:-}" C="${4:-}" U=quelle D=/var/lib/quelle E=/etc/quelle; Q="$D/projekt.git" K="$E/schluessel"
WEGE=(${QUELLE_WEGE:-"ssh://git@github.com/$REPO.git" "ssh://git@ssh.github.com:443/$REPO.git"}); WARTEN="${QUELLE_WARTEN:-1200}"
stopp() { echo; echo "FEHLER: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || stopp "Bitte als root anmelden."
[[ "$DOMAIN" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]+$ && "$REPO" =~ ^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$ && "$B" =~ ^[A-Za-z0-9._/-]+$ && "$C" =~ ^[0-9a-f]{40}$ ]] || stopp "Angaben fehlen."
T="$(mktemp -d)"; trap 'rm -rf -- "${T:?}"' EXIT

if [ ! -s /opt/apogaeum-automatik/stand ]; then
  echo "== Zuerst Apogäum"; curl -fsSL --proto '=https' -o "$T/apogaeum.sh" "https://raw.githubusercontent.com/$REPO/$C/apogaeum/einrichten.sh" || stopp "Apogäum lässt sich nicht laden."
  bash "$T/apogaeum.sh" "apogaeum.$DOMAIN" "$REPO" "$B" "$C"; echo
fi

echo "== Schlüssel für GitHub"
if ! command -v git >/dev/null || ! command -v ssh-keygen >/dev/null; then apt-get update -qq; DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends git openssh-client >/dev/null; fi
id "$U" >/dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir "$D" --shell /usr/sbin/nologin "$U"
install -d -m750 -o root -g "$U" "$E"; install -d -m750 -o "$U" -g "$U" "$D"
[ -s "$K" ] || { rm -f -- "$K" "$K.pub"; ssh-keygen -q -t ed25519 -N '' -C '' -f "$K"; }; chown "$U:$U" "$K" "$K.pub"; chmod 400 "$K"
# Fester Ausweis von GitHub (steht auch unter https://api.github.com/meta), damit sich niemand dazwischensetzen kann
[ -n "${QUELLE_WEGE:-}" ] || printf '%s ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl\n' github.com '[ssh.github.com]:443' > "$E/bekannt"
S="ssh -F none -i $K -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=15 -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$E/bekannt -o GlobalKnownHostsFile=/dev/null"
als() { setpriv --reuid "$U" --regid "$U" --clear-groups --no-new-privs env HOME="$D" GIT_SSH_COMMAND="$S" GIT_TERMINAL_PROMPT=0 "$@"; }
finde() { for W in "${WEGE[@]}"; do if als timeout 40 git ls-remote --exit-code "$W" "refs/heads/$B" >/dev/null 2>"$T/log"; then return 0; fi; done; return 1; }
if ! finde; then
  cat <<X

  Jetzt bist du dran. Lass dieses Fenster offen und mach das im Browser:

  1. Öffne  https://github.com/$REPO/settings/keys/new
  2. Bei "Title" schreibst du:  Server
  3. Bei "Key" fügst du diese ganze Zeile ein:

$(cut -d' ' -f1,2 "$K.pub")

  4. Den Haken bei "Allow write access" NICHT setzen.
  5. Auf "Add key" klicken.

  Ich warte hier und mache dann von selbst weiter ...
X
  ENDE=$((SECONDS + WARTEN)); until finde; do [ $SECONDS -lt $ENDE ] || { tail -2 "$T/log"; stopp "Der Schlüssel ist noch nicht bei GitHub angekommen. Nichts ist kaputt, alles läuft wie vorher. Führ den Befehl einfach noch einmal aus."; }; sleep 8; done
fi
echo "Schlüssel klappt."

echo "== Eigene Kopie"
if ! als git -c safe.directory='*' --git-dir="$Q" rev-parse -q --git-dir >/dev/null 2>&1; then rm -rf -- "${Q:?}"; (umask 027; als git init -q --bare "$Q"); fi
g() { als git --git-dir="$Q" "$@"; }
g config core.sharedRepository 0640; g config gc.autoDetach false; g config remote.origin.url "$W"; g config --replace-all remote.origin.fetch "+refs/heads/$B:refs/heads/$B"
(umask 027; g fetch -q --no-tags origin) || stopp "Die Kopie lässt sich nicht laden. Alles läuft wie vorher."
if g push -q --dry-run origin "refs/heads/$B:refs/heads/schreib-probe" 2>/dev/null; then echo "ACHTUNG: Der Schlüssel darf auch schreiben. Bitte lösch ihn bei GitHub und leg ihn ohne den Haken neu an."; fi
cat > /etc/systemd/system/quelle-holen.service <<X
[Unit]
Description=Eigene Kopie des GitHub-Projekts auffrischen
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
User=$U
Environment=HOME=$D GIT_TERMINAL_PROMPT=0 "GIT_SSH_COMMAND=$S"
ExecStart=/usr/bin/git --git-dir=$Q fetch -q --no-tags origin
TimeoutStartSec=10min
UMask=0027
MemoryMax=500M
TasksMax=50
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$D
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
RestrictSUIDSGID=true
CapabilityBoundingSet=
X
cat > /etc/systemd/system/quelle-holen.timer <<X
[Unit]
Description=Alle zwei Minuten nach Neuem auf GitHub sehen

[Timer]
OnCalendar=*:0/2
RandomizedDelaySec=15
Persistent=true

[Install]
WantedBy=timers.target
X

echo "== Umstellen"
# Dienst, Skript auf dem Server, Skript im Projekt. Klappt eines nicht, gilt dort wieder das alte.
FEHL=""
for z in "webseite-holen /opt/webseite-holen/holen.sh website/holen.sh" "spiel-bauen /opt/spiel-automatik/bauen.sh game/server/automatik/bauen.sh" "apogaeum-holen /opt/apogaeum-automatik/holen.sh apogaeum/holen.sh"; do
  read -r d ziel weg <<< "$z"; [ -f "$ziel" ] && [ -f "/etc/systemd/system/$d.service" ] || continue
  g show "$C:$weg" > "$T/neu"; bash -n "$T/neu"; grep -q /var/lib/quelle "$T/neu" || stopp "Im Projekt liegt noch der alte Stand von $weg."
  cp -p "$ziel" "$T/$d.alt"; install -m755 "$T/neu" "$ziel.neu"; mv -f "$ziel.neu" "$ziel"
  mkdir -p "/etc/systemd/system/$d.service.d"; printf '[Unit]\nAfter=quelle-holen.service\n\n[Service]\nSupplementaryGroups=%s\n' "$U" > "/etc/systemd/system/$d.service.d/quelle.conf"
done
systemctl daemon-reload; systemctl start quelle-holen.service || stopp "Die Kopie lässt sich nicht auffrischen: journalctl -u quelle-holen -n 15"
systemctl enable -q --now quelle-holen.timer
for d in webseite-holen apogaeum-holen spiel-bauen; do
  [ -f "$T/$d.alt" ] || continue
  if systemctl start "$d.service"; then echo "$d: in Ordnung"; else
    journalctl -u "$d" -n 8 --no-pager -o cat || true; case $d in webseite-holen) z=/opt/webseite-holen/holen.sh ;; spiel-bauen) z=/opt/spiel-automatik/bauen.sh ;; *) z=/opt/apogaeum-automatik/holen.sh ;; esac
    cp -p "$T/$d.alt" "$z"; FEHL="$FEHL $d"; fi
done
echo; [ -z "$FEHL" ] || stopp "Das klappt noch nicht:$FEHL. Dort gilt wieder das Alte. Lass das Projekt bitte öffentlich und schick mir den Text hier drüber."
echo "FERTIG. Alles kommt jetzt über den Schlüssel. Du kannst das Projekt auf GitHub auf privat stellen."
