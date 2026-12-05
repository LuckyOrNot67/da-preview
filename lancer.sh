#!/usr/bin/env bash
# adsmove : LA commande pour tout lancer, depuis le terminal de Visual Studio Code ouvert sur ce dossier :
#     bash lancer.sh
# 1. Rattrape GitHub : en cas de désaccord sur un fichier, la version de GitHub gagne (le travail du Mac reste dans l'historique).
# 2. Lance le QG en local (http://localhost:4400/qg/) et l'ouvre dans le navigateur.
# 3. Rien ne part sur GitHub tout seul : seulement quand Lucas clique sur le voyant « GitHub » du QG (là, la version du Mac gagne).
# Fermer Visual Studio Code (ou Ctrl+C) arrête tout.
cd "$(dirname "$0")"
command -v claude >/dev/null || [ -x "$HOME/.local/bin/claude" ] || { echo "Claude Code n'est pas installé : curl -fsSL https://claude.ai/install.sh | bash"; exit 1; }
# Un QG tourne déjà avec une tâche d'agent en cours ? On prévient et on ne touche à rien (règle de Lucas, 2026-12-05 : ne pas couper à l'aveugle).
python3 outils/avant_lancer.py
if [ $? -eq 3 ]; then
  echo "  Je ne relance pas : rien n'a été coupé. Pour relancer, attends la fin de ce travail (il te prévient dans le QG), puis refais : bash lancer.sh"
  open "http://localhost:4400/qg/" 2>/dev/null
  exit 0
fi
# D'abord rattraper GitHub : sinon le QG démarre avec l'ancien programme et il faut le lancer deux fois (vu le 2026-12-04).
echo "Je rattrape GitHub…"; bash outils/publier.sh --github-gagne "Travail du Mac avant rattrapage" || echo "GitHub injoignable : je lance quand même."
(sleep 4 && open "http://localhost:4400/qg/" 2>/dev/null) &
exec python3 outils/local.py
