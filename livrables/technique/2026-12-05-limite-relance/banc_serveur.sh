#!/bin/bash
# Malo 2026-12-05 : essai de bout en bout sur une COPIE (port 4476, jamais le 4400), faux claude, faux message de limite.
# 1er lancement d'agent : « You've hit your session limit · resets H:MMam (Europe/Brussels) » (dans 2 min) ; ensuite : réussite.
set -u
C=/private/tmp/malo-limite; P=4476
rsync -a --delete --exclude .git --exclude entreprise/prive --exclude livrables /Users/lucas/Desktop/adsmove/ "$C/"
cd "$C"; : > entreprise/journal.jsonl; rm -f entreprise/.limite.json; mkdir -p bin banc; rm -f banc/*
RETOUR=$(python3 -c "import datetime,zoneinfo;d=(datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Brussels'))+datetime.timedelta(minutes=2));print(d.strftime('%-I:%M')+d.strftime('%p').lower())")
cat > bin/claude <<F
#!/bin/bash
if [[ " \$* " == *" --agent "* ]]; then
  echo "\$(date +%T) agent \$*" | cut -c1-80 >> "$C/banc/log-claude"
  if [ ! -f "$C/banc/deja" ]; then touch "$C/banc/deja"; echo "You've hit your session limit · resets $RETOUR (Europe/Brussels)"; exit 1; fi
  exit 0
fi
echo "\$(date +%T) max" >> "$C/banc/log-claude"; exit 0
F
chmod +x bin/claude
trap 'lsof -nP -t -iTCP:$P -sTCP:LISTEN | xargs kill 2>/dev/null' EXIT
PATH="$C/bin:$PATH" PORT=$P QG_SANS_SAUVEGARDE=1 ADSMOVE_MESSAGERIE="$C/banc/messagerie" python3 outils/local.py > banc/log-serveur 2>&1 &
sleep 8
etat() { curl -s -H "Host: 127.0.0.1:$P" "http://127.0.0.1:$P/api/etat" | python3 -c "import sys,json;e=json.load(sys.stdin);print('  limite =',e.get('limite'),'| taches =',[t['id'] for t in e.get('taches',[])])"; }
tache() { python3 -c "import sys;sys.path.insert(0,'outils');import qg;c=qg.cycle_de('sam','e2e');print('  tâche :',c.get('etat'),'|',c.get('pourquoi',''))"; }
echo "retour annoncé par le faux message : $RETOUR"
python3 outils/qg.py confier --a sam --id e2e --texte "essai" --consigne "consigne e2e" --modele claude-opus-5-5 --zone qg --de max >/dev/null
sleep 8; echo "après le 1er lancement :"; etat; tache
python3 outils/qg.py ajouter --type message --de lucas --a max --texte "coucou pendant la limite" >/dev/null 2>&1
curl -s -X POST -H "Host: 127.0.0.1:$P" -H "Content-Type: application/json" -d '{"type":"message","a":"max","texte":"coucou pendant la limite"}' "http://127.0.0.1:$P/api/boite" >/dev/null
sleep 5; echo "message de Lucas pendant la limite → Max lancé ? $(grep -c ' max$' banc/log-claude) (attendu 0)"
echo "attente du retour (+1 min de marge)…"
for i in $(seq 1 60); do sleep 5; grep -q "a fini « e2e »" banc/log-serveur && break; done
echo "après le retour :"; etat; tache
echo "Max relancé tout seul : $(grep -c ' max$' banc/log-claude) fois (attendu ≥ 1)"
echo "message à Lucas :"; python3 -c "
import json
for l in open('entreprise/journal.jsonl'):
    x=json.loads(l)
    if x.get('limite'): print('  ',x['pourquoi'],'|',x['texte'])"
echo "--- serveur"; grep -v "^$" banc/log-serveur | tail -8
