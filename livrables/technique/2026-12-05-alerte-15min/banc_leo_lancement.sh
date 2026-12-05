#!/bin/bash
# Léo 2026-12-05 : avant_lancer.py sur une copie (jamais le 4400).
set -u
C=/private/tmp/leo-alerte; P=4474; ICI=/Users/lucas/Desktop/adsmove/livrables/technique/2026-12-05-relance-entre-taches
cd "$C"; : > entreprise/journal.jsonl
PORT=4498 python3 outils/avant_lancer.py >/dev/null; echo "aucun QG : code $? (attendu 0)"
mkdir -p bin banc && cp "$ICI/faux_claude" bin/claude && rm -f banc/*
PATH="$C/bin:$PATH" BANC_DIR="$C/banc" DUREE_AGENT=25 PORT=$P QG_SANS_SAUVEGARDE=1 ADSMOVE_MESSAGERIE="$C/banc/messagerie" \
  python3 outils/local.py > banc/log-serveur 2>&1 &
sleep 8
PORT=$P python3 outils/avant_lancer.py >/dev/null; echo "QG au repos : code $? (attendu 0)"
python3 outils/qg.py confier --a malo --id t1 --texte "travail" --consigne "travail" --zone outils --de max >/dev/null
sleep 6
PORT=$P python3 outils/avant_lancer.py; echo "tâche en cours : code $? (attendu 3)"
curl -s -H "Host: 127.0.0.1:$P" "http://127.0.0.1:$P/api/etat" | python3 -c "import sys,json;print('taches =', json.load(sys.stdin).get('taches'))"
sleep 30
PORT=$P python3 outils/avant_lancer.py >/dev/null; echo "tâche finie : code $? (attendu 0)"
lsof -nP -t -iTCP:$P -sTCP:LISTEN | xargs kill 2>/dev/null
