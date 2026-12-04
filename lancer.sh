#!/usr/bin/env bash
# adsmove : LA commande pour tout lancer, depuis le terminal de Visual Studio Code ouvert sur ce dossier :
#     bash lancer.sh
# 1. Rattrape ce qui a changé sur GitHub et y sauvegarde le travail du Mac.
# 2. Lance le QG en local (http://localhost:4400/qg/) et l'ouvre dans le navigateur.
# 3. Pendant qu'il tourne : sauvegarde GitHub toutes les heures (ou au clic sur le voyant « GitHub » du QG).
# Fermer Visual Studio Code (ou Ctrl+C) arrête tout.
cd "$(dirname "$0")"
command -v claude >/dev/null || [ -x "$HOME/.local/bin/claude" ] || { echo "Claude Code n'est pas installé : curl -fsSL https://claude.ai/install.sh | bash"; exit 1; }
(sleep 4 && open "http://localhost:4400/qg/" 2>/dev/null) &
exec python3 outils/local.py
