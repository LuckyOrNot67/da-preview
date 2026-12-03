# QG

Page : https://luckyornot67.github.io/da-preview/qg/ — la ville des agents en 3D.
Elle lit qg/etat.json, fabriqué par `python3 outils/qg.py construire` à partir de :
- .claude/agents/*.md (les agents), entreprise/poles.json (les pôles),
- cerveau/**/*.md (les notes), entreprise/journal.jsonl (tâches, messages, demandes, rapports).
Après un `git push` sur main, le QG se met à jour en une à deux minutes et prévient Lucas des nouveaux messages.
Lucas ne peut pas écrire aux agents depuis le QG (il faudrait un serveur) : il écrit dans Claude ; le QG copie son message pour lui.

Voir : [[organisation]]
