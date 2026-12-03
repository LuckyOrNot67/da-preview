#!/usr/bin/env bash
# Sauvegarde sur GitHub : récupère ce qui a changé en ligne, ajoute le travail local, pousse sur main.
# Ne laisse JAMAIS le dépôt bloqué au milieu d'un « rebase » : soit ça passe, soit tout est remis comme avant.
# - entreprise/journal.jsonl : fusion « union » (.gitattributes) : on garde les lignes des deux côtés.
# - entreprise/etat.json : fichier fabriqué : on garde le nôtre puis on le reconstruit.
set -u
cd "$(dirname "$0")/.."
export GIT_EDITOR=true GIT_TERMINAL_PROMPT=0
git config merge.qg-etat.name "état du QG : garder le nôtre, il est reconstruit"
git config merge.qg-etat.driver true

en_rebase() { [ -d "$(git rev-parse --git-path rebase-merge)" ] || [ -d "$(git rev-parse --git-path rebase-apply)" ]; }

# Règle les conflits connus d'un rebase en cours ; sinon l'annule proprement. 0 = rebase terminé.
resoudre() {
  local n=0 f
  while en_rebase; do
    n=$((n + 1)); [ $n -gt 50 ] && { git rebase --abort; return 1; }
    for f in $(git diff --name-only --diff-filter=U); do
      case "$f" in
        entreprise/journal.jsonl) python3 outils/fusion_journal.py && git add "$f" || { git rebase --abort; return 1; } ;;
        entreprise/etat.json) git checkout -q --ours -- "$f" 2>/dev/null; git add "$f" ;;
        *) git rebase --abort; return 1 ;;
      esac
    done
    git rebase --continue >/dev/null 2>&1 || git rebase --skip >/dev/null 2>&1 || true
  done
  return 0
}

resoudre || echo "Un ancien blocage a été annulé (rien n'est perdu)."
python3 outils/qg.py construire >/dev/null
git add -A
# Un message de Lucas pas encore traité (nouveau fichier dans entreprise/boite/) ne part pas sur GitHub :
# sinon le secours en ligne (max.yml) le traiterait en même temps que le Mac.
git diff --cached --name-only --diff-filter=A -z -- entreprise/boite | xargs -0 -r git reset -q --
git diff --cached --quiet || git commit -qm "${1:-Sauvegarde du QG}"
for i in 1 2 3 4; do
  if git pull -q --rebase origin main >/dev/null 2>&1 || resoudre; then
    python3 outils/qg.py construire >/dev/null 2>&1
    git diff --quiet -- entreprise/etat.json || { git add entreprise/etat.json; git commit -qm "QG : état reconstruit"; }
    if [ -z "$(git log origin/main..HEAD --oneline 2>/dev/null)" ]; then echo "Publié."; exit 0; fi
    git push -q origin main && { echo "Publié."; exit 0; }
  fi
  sleep $((i * 3))
done
echo "Échec de la sauvegarde (le travail reste sur le Mac)."; exit 1
