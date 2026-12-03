# QG

Page : https://luckyornot67.github.io/da-preview/qg/ — la ville des agents en 3D.
Elle lit qg/etat.json, fabriqué par `python3 outils/qg.py construire` à partir de :
- .claude/agents/*.md (les agents), entreprise/poles.json (les pôles),
- cerveau/**/*.md (les notes), entreprise/journal.jsonl (tâches, messages, demandes, rapports).
Après un `git push` sur main, le QG se met à jour en une à deux minutes et prévient Lucas des nouveaux messages.
Lucas ne peut pas écrire aux agents depuis le QG (il faudrait un serveur) : il écrit dans Claude ; le QG copie son message pour lui.

## Bureau

Règle de Lucas (2026-12-03), appliquée dans la ville 3D (`qg/qg.js`) :
- Un agent est **au travail** s'il a une tâche « en cours » pas finie, ou une activité dans le journal depuis moins de 10 minutes
  (ce qu'il fait ou reçoit : tâche, message, rapport, question, demande, réponse ou message de Lucas).
- Au travail : il va à son bureau et y reste. Pas de pause, pas de cerveau.
- Du travail arrive alors qu'il est dehors : bulle « Je vais au bureau et je travaille » au-dessus de lui, il marche (plus vite) jusqu'à son bureau.
- Ses nouveaux messages pour Lucas (bulle, notification, discussion, Messages, questions du Plan) n'apparaissent qu'à son arrivée au bureau.
  Déjà au bureau : tout de suite.
- Aucun message perdu : si la 3D ne tourne pas (onglet caché, téléphone en veille), affichage normal ; et au plus tard après 2 minutes d'attente.
- Plus rien depuis 10 minutes (et aucune tâche en cours) : il peut repartir se promener (cafétéria ou cerveau).
- Donc : un agent qui finit une mission doit noter `--etat fait` ; une tâche laissée « en cours » le garde au bureau.

Voir : [[organisation]]
