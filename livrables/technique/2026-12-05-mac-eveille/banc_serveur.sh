#!/bin/bash
# Banc réel « Mac éveillé » : bash banc_serveur.sh <dossier_copie> <port>   (jamais 4400)
# Copie sans git (aucun push), journal vide, faux claude, trousseau/SMTP/IMAP de test (rien ne part). Le serveur est coupé à la fin (trap).
set -u
SRC=/Users/lucas/Desktop/adsmove; C="$1"; P="$2"; ICI=$(cd "$(dirname "$0")" && pwd)
[ "$P" = 4400 ] && { echo "jamais le port 4400"; exit 1; }
mkdir -p "$C" && rsync -a --delete --exclude .git --exclude entreprise/prive --exclude entreprise/.qg-valide --exclude livrables "$SRC/" "$C/"
: > "$C/entreprise/journal.jsonl"; find "$C/entreprise/boite" -name '*.json' -delete 2>/dev/null
mkdir -p "$C/bin" "$C/banc" && cp "$ICI/faux_claude" "$C/bin/claude" && rm -rf "$C/banc/"*
cd "$C"
PATH="$C/bin:$PATH" BANC_DIR="$C/banc" PORT=$P QG_SANS_SAUVEGARDE=1 ADSMOVE_MESSAGERIE="$C/banc/messagerie" \
  ADSMOVE_TROUSSEAU=adsmove-banc-inexistant ADSMOVE_SMTP_TEST=localhost:9 ADSMOVE_IMAP_TEST=localhost:9 \
  python3 outils/local.py > "$C/banc/log-serveur" 2>&1 &
S=$!; trap 'kill $S 2>/dev/null' EXIT
compte() {  # nb de caffeinate « -i -w <PID du serveur> » ; nb vus par pmset en PreventUserIdleSystemSleep ; drapeaux interdits
  local pids=$(ps -axo pid=,command= | awk -v w="caffeinate -i -w $S" 'index($0,w) && $2 ~ /caffeinate$/ {print $1}')
  local n=0 v=0; local pm=$(pmset -g assertions)
  for p in $pids; do n=$((n+1)); echo "$pm" | grep -q "pid $p(caffeinate).*PreventUserIdleSystemSleep" && v=$((v+1)); done
  local mauvais=$(ps -axo command= | grep -E "^/usr/bin/caffeinate .*-(d|s)( |$)" | grep -c "$S")
  echo "$n $v $mauvais"
}
echantillon() { for i in $(seq 1 "$1"); do echo "$(date +%T) $(compte) | $(tail -1 banc/log-claude 2>/dev/null)"; sleep 1; done; }
sleep 8; echo "serveur PID $S"
echo "== B1 au repos (attendu 0)"; echantillon 3
echo "== B2 sam (qg) + leo (outils) en même temps, puis Max réveillé par la fin (attendu 1 tout du long, puis 0)"
python3 outils/qg.py confier --a sam --id t1 --texte "travail" --consigne "travail" --zone qg --de max >/dev/null
python3 outils/qg.py confier --a leo --id t2 --texte "travail" --consigne "travail" --zone outils --de max >/dev/null
echantillon 28
echo "== B3 lina plante (attendu 1 pendant, 0 après)"
python3 outils/qg.py confier --a lina --id t3 --texte "plante" --consigne "plante" --zone crm --de max >/dev/null
echantillon 18
echo "== B4 serveur tué (kill -9) pendant un travail : caffeinate doit partir tout seul (-w)"
python3 outils/qg.py confier --a tom --id t4 --texte "travail" --consigne "travail" --zone site --de max >/dev/null
echantillon 6; kill -9 $S; sleep 2; echo "après kill -9 : $(compte)"
echo "--- log-claude"; cat banc/log-claude; echo "--- log-serveur"; grep -v "^$" banc/log-serveur | tail -20
pkill -f "$C/bin/claude" 2>/dev/null; true
