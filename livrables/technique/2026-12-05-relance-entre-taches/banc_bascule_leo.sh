#!/bin/bash
# Banc de la bascule : serveur sur l'ANCIEN code, sam travaille, leo attend (même chantier), nouveau code posé sur le disque.
# Attendu : bascule.py met t2 en pause, sam finit, Max passe, l'ancien serveur se relance, t2 repart sur le nouveau code, message écrit.
set -u
SRC=/Users/lucas/Desktop/adsmove; C="$1"; P="$2"; ICI=/Users/lucas/Desktop/adsmove/livrables/technique/2026-12-05-relance-entre-taches
mkdir -p "$C" && rsync -a --delete --exclude .git --exclude entreprise/prive --exclude entreprise/.qg-valide --exclude livrables "$SRC/" "$C/"
(cd "$SRC" && git show 0dcf506^:outils/local.py > "$C/outils/local.py")
: > "$C/entreprise/journal.jsonl"; find "$C/entreprise/boite" -name '*.json' -delete 2>/dev/null
mkdir -p "$C/bin" "$C/banc" && cp "$ICI/faux_claude" "$C/bin/claude" && rm -f "$C/banc/"* && touch "$C/banc/max-a-confie"
cd "$C"
PATH="$C/bin:$PATH" BANC_DIR="$C/banc" DUREE_AGENT=20 PORT=$P QG_SANS_SAUVEGARDE=1 ADSMOVE_MESSAGERIE="$C/banc/messagerie" \
  python3 outils/local.py > "$C/banc/log-serveur" 2>&1 &
sleep 8
python3 outils/qg.py confier --a sam --id t1 --texte "travail" --consigne "travail" --zone qg --de max >/dev/null
sleep 1
python3 outils/qg.py confier --a leo --id t2 --texte "suite" --consigne "consigne longue de t2" --zone qg --modele opus --de max >/dev/null
sleep 3; cp "$SRC/outils/local.py" outils/local.py; echo "$(date +%T) nouveau code posé" >> banc/log-claude
echo "Messagerie visible : {nb} e-mails." > banc/msg.txt
python3 -I "$ICI/bascule.py" --racine "$C" --port $P --taches leo:t2,sam:inexistante --attente 120 --message banc/msg.txt > banc/log-bascule 2>&1
sleep 25
echo "--- log-claude"; grep -v "^Consigne\|^travail\|^suite\|^Relis\|^$\|^consigne" banc/log-claude
echo "--- log-serveur"; grep "^\[" banc/log-serveur
echo "--- log-bascule"; cat banc/log-bascule
echo "--- journal (t2 + messages)"; python3 -c "
import json
for l in open('entreprise/journal.jsonl'):
    x=json.loads(l)
    if x.get('id')=='t2' or x['type'] in ('message','rapport'): print(x['date'][11:19], x['type'], x.get('de'), x.get('a',''), x.get('etat',''), x.get('consigne',''), x.get('modele',''), x.get('zone',''), (x.get('texte') or '')[:90])"
lsof -nP -t -iTCP:$P -sTCP:LISTEN | xargs kill 2>/dev/null
