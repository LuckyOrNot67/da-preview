#!/bin/bash
# Banc « relance entre deux tâches » : bash banc.sh <dossier_copie> <port> [ancien]
# Copie sans git, journal vide, faux claude. sam travaille ; on change local.py ; Max confie t2 à leo pendant qu'il tourne.
# Attendu (nouveau code) : t2 ne part pas avant la relance ; la relance a lieu ; t2 part ensuite.
set -u
SRC=/Users/lucas/Desktop/adsmove; C="$1"; P="$2"; ICI=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$C" && rsync -a --delete --exclude .git --exclude entreprise/prive --exclude entreprise/.qg-valide --exclude livrables "$SRC/" "$C/"
[ "${3:-}" = ancien ] && (cd "$SRC" && git show HEAD:outils/local.py > "$C/outils/local.py")
: > "$C/entreprise/journal.jsonl"; find "$C/entreprise/boite" -name '*.json' -delete 2>/dev/null
mkdir -p "$C/bin" "$C/banc" && cp "$ICI/faux_claude" "$C/bin/claude" && rm -f "$C/banc/"*
cd "$C"
PATH="$C/bin:$PATH" BANC_DIR="$C/banc" PORT=$P QG_SANS_SAUVEGARDE=1 ADSMOVE_MESSAGERIE="$C/banc/messagerie" \
  python3 outils/local.py > "$C/banc/log-serveur" 2>&1 &
sleep 8
python3 outils/qg.py confier --a sam --id t1 --texte "travail" --consigne "travail" --zone qg --de max >/dev/null
sleep 6; echo "# change" >> outils/local.py; echo "$(date +%T) code change" >> banc/log-claude
for i in $(seq 1 30); do sleep 2; curl -s -m 2 "http://127.0.0.1:$P/api/etat" -H "Host: 127.0.0.1:$P" | python3 -c "import sys,json;d=json.load(sys.stdin);print('$(date +%T)' if 0 else '', d.get('code'), d['occupe'])" 2>/dev/null | head -1 >> banc/log-etat; done
echo "--- log-claude"; cat banc/log-claude; echo "--- log-serveur"; cat banc/log-serveur | grep -v "^$" | tail -25; echo "--- etat"; sort -u banc/log-etat
pkill -f "PORT_BANC_NEVER" ; lsof -ti tcp:$P | xargs kill 2>/dev/null
