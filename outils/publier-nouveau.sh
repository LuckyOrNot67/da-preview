#!/usr/bin/env bash
# NON TESTÉ : version corrigée de publier.sh (règle seule les conflits journal/état). À tester avec /tmp/test-publier.sh avant de remplacer publier.sh.
# Publie le travail de Max : reconstruit le QG, commit, et pousse sur main (réessaie si quelqu'un a poussé entre-temps).
# Si GitHub a changé en même temps les mêmes fichiers du QG (journal, état), le script règle seul le conflit :
#  - journal.jsonl : on garde les lignes des deux côtés ;  - etat.json : on le reconstruit.
set -u
cd "$(dirname "$0")/.."
export GIT_EDITOR=true

fusion_journal() {
  python3 outils/fusion_journal.py
}

# Termine un rebase en cours (ou resté bloqué) en réglant les conflits connus ; sinon l'annule proprement.
resoudre() {
  local n=0 f autres
  while [ -d "$(git rev-parse --git-path rebase-merge)" ] || [ -d "$(git rev-parse --git-path rebase-apply)" ]; do
    n=$((n + 1))
    if [ $n -gt 30 ]; then git rebase --abort; return 1; fi
    autres=0
    for f in $(git diff --name-only --diff-filter=U); do
      case "$f" in
        entreprise/journal.jsonl) fusion_journal && git add entreprise/journal.jsonl || autres=1 ;;
        entreprise/etat.json) git checkout -q --ours -- entreprise/etat.json 2>/dev/null; git add entreprise/etat.json ;;
        *) autres=1 ;;
      esac
    done
    if [ $autres = 1 ]; then git rebase --abort; return 1; fi
    python3 outils/qg.py construire >/dev/null 2>&1
    git add entreprise/etat.json 2>/dev/null
    git rebase --continue >/dev/null 2>&1 || true
  done
  return 0
}

resoudre || { echo "Un ancien blocage n'a pas pu être réglé."; exit 1; }
python3 outils/qg.py construire >/dev/null
git add -A
# Un message de Lucas pas encore traité (nouveau fichier dans entreprise/boite/) ne part JAMAIS sur GitHub :
# sinon le secours en ligne (max.yml) le traiterait en même temps que ce Max, et les deux lanceraient les mêmes agents.
git diff --cached --name-only --diff-filter=A -z -- entreprise/boite | xargs -0 -r git reset -q --
git diff --cached --quiet && { echo "Rien à publier."; exit 0; }
git commit -qm "${1:-Max : QG}"
for i in 1 2 3 4; do
  if git pull -q --rebase origin main >/dev/null 2>&1 || resoudre; then
    python3 outils/qg.py construire >/dev/null 2>&1
    if ! git diff --quiet entreprise/etat.json; then git add entreprise/etat.json; git commit -qm "Max : QG (état reconstruit)"; fi
    git push -q origin main && { echo "Publié."; exit 0; }
  else
    resoudre
  fi
  sleep $((i * 3))
done
echo "Échec du push."; exit 1
