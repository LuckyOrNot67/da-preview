#!/usr/bin/env bash
# Publie le travail de Max : reconstruit le QG, commit, et pousse sur main (réessaie si quelqu'un a poussé entre-temps).
set -u
cd "$(dirname "$0")/.."
python3 outils/qg.py construire >/dev/null
git add -A
# Un message de Lucas pas encore traité (nouveau fichier dans entreprise/boite/) ne part JAMAIS sur GitHub :
# sinon le secours en ligne (max.yml) le traiterait en même temps que ce Max, et les deux lanceraient les mêmes agents.
git diff --cached --name-only --diff-filter=A -z -- entreprise/boite | xargs -0 -r git reset -q --
git diff --cached --quiet && { echo "Rien à publier."; exit 0; }
git commit -qm "${1:-Max : QG}"
for i in 1 2 3 4; do
  git pull -q --rebase origin main && git push -q origin main && { echo "Publié."; exit 0; }
  sleep $((i * 3))
done
echo "Échec du push."; exit 1
