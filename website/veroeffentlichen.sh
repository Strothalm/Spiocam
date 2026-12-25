#!/bin/bash
# Stellt einen neuen Stand auf GitHub bereit; der Server holt ihn sich selbst.
# Nur Webseiten:      REPO=name/projekt bash veroeffentlichen.sh
# Neue Spielversion:  REPO=name/projekt VERSION=3.6.8 LADEN=ordner-mit-den-spiel-zips bash veroeffentlichen.sh
# In LADEN liegen Demiurge-Windows-VERSION.zip, Demiurge-Mac-VERSION.zip und Server-VERSION.zip. PROBE=1 baut nur und zeigt den Ordner.
set -euo pipefail; umask 022
cd "$(dirname "$0")"; : "${REPO:?}"; ID="$(date -u +%Y%m%d-%H%M%S)"; TAG="web-$ID"
git diff --quiet HEAD -- haupt spiel politik && [ -z "$(git ls-files -o --exclude-standard haupt spiel politik)" ] || { echo "Erst committen und pushen."; exit 1; }
C="$(git rev-parse HEAD)"; B="$(mktemp -d)"; mkdir "$B/auf" "$B/s"; cp -r haupt spiel politik "$B/s/"
curl -fsSL -o "$B/alt.txt" "https://github.com/$REPO/releases/latest/download/stand.txt" 2>/dev/null || : > "$B/alt.txt"
if [ -n "${LADEN:-}" ]; then : "${VERSION:?}"; cp "$LADEN/Demiurge-Windows-$VERSION.zip" "$LADEN/Demiurge-Mac-$VERSION.zip" "$B/auf/"; cp "$LADEN/Server-$VERSION.zip" "$B/auf/Demiurge-Server.zip"; fi
ID="$ID" TAG="$TAG" VERSION="${VERSION:-}" python3 -I - "$B" <<'P'
import os,sys,hashlib,subprocess
B=sys.argv[1]; e=os.environ; sha=lambda p: hashlib.sha256(open(p,'rb').read()).hexdigest()
alt=[l.split() for l in open(B+'/alt.txt')]; ver=e['VERSION'] or next((l[1] for l in alt if l[0]=='version'),''); assert ver,'Es gibt noch keine Spielversion, bitte VERSION und LADEN angeben'
neu=sorted(os.listdir(B+'/auf'))
spiele=[[sha(f'{B}/auf/{n}'),os.path.getsize(f'{B}/auf/{n}'),e['TAG'],n] for n in neu] if neu else [[l[1],int(l[2]),l[3],l[4]] for l in alt if l[0]=='datei' and l[5]=='laden']
assert len(spiele)==3,spiele
mb=lambda t: str(round(next(s[1] for s in spiele if t in s[3])/1048576))
w={'__VERSION__':ver,'__WIN_MB__':mb('Windows'),'__MAC_MB__':mb('Mac'),'__SRV_MB__':mb('Server'),'__SUMMEN__':'\n'.join(f'{s[0]}  {s[3]}' for s in spiele)}
p=B+'/s/spiel/index.html'; t=open(p,encoding='utf8').read()
for k,v in w.items(): t=t.replace(k,v)
assert '__' not in t.replace('__DOMAIN__',''); open(p,'w',encoding='utf8').write(t)
subprocess.run(['tar','--sort=name','--owner=0','--group=0','--numeric-owner','-czf',B+'/auf/seiten.tar.gz','-C',B+'/s','haupt','spiel','politik'],check=True)
z=[f"stand {e['ID']}",f'version {ver}']; s=B+'/auf/seiten.tar.gz'; z.append(f"datei {sha(s)} {os.path.getsize(s)} {e['TAG']} seiten.tar.gz seiten")
z+=[f'datei {a} {b} {c} {d} laden' for a,b,c,d in spiele]; open(B+'/auf/stand.txt','w').write('\n'.join(z)+'\n'); print('\n'.join(z))
P
[ -z "${PROBE:-}" ] || { echo "$B"; exit 0; }
# Erst als Entwurf, damit der Server nie einen halben Stand sieht
R="$(gh api "repos/$REPO/releases" -f tag_name="$TAG" -f target_commitish="$C" -f name="Webseiten $ID" -f body="Stand für den Webserver. Der Server holt ihn von selbst." -F draft=true --jq .id)"
for f in "$B"/auf/*; do gh api -X POST "https://uploads.github.com/repos/$REPO/releases/$R/assets?name=$(basename "$f")" -H 'Content-Type: application/octet-stream' --input "$f" --jq '"hoch: \(.name) \(.size)"'; done
[ "$(gh api "repos/$REPO/releases/$R" --jq '.assets|length')" = "$(ls "$B/auf" | wc -l)" ] || { echo "Nicht alles angekommen, Entwurf $R bleibt liegen."; exit 1; }
gh api -X PATCH "repos/$REPO/releases/$R" -F draft=false -f make_latest=true --jq '"online: \(.tag_name)"'; rm -rf -- "${B:?}"
