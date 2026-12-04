---
tags: qg, technique, web
resume: Le QG, la ville des agents : comment il marche.
---
# QG

Page : https://luckyornot67.github.io/da-preview/qg/ — la ville des agents en 3D.
Elle lit qg/etat.json, fabriqué par `python3 outils/qg.py construire` à partir de :
- .claude/agents/*.md (les agents), entreprise/poles.json (les pôles),
- cerveau/**/*.md (les notes ; chaque sous-dossier = une catégorie, déclarée dans `CATEGORIES` de qg/donnees.js : un nouveau sous-dossier doit y être ajouté, sinon le panneau Cerveau plante), entreprise/journal.jsonl (tâches, messages, demandes, rapports).
- À chaque construction, `outils/index_cerveau.py` refait aussi `cerveau/index.md` (sommaire par thèmes) à partir de l'en-tête `tags:` / `resume:` de chaque note ; une note sans `tags:` est signalée par « ATTENTION ».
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

## Données personnelles (dépôt public)

- `qg.py` masque toute adresse e-mail du genre prénom.nom@… (ou prénom-nom@…) quand il écrit le journal et quand il fabrique etat.json :
  elle devient « [adresse nominative masquée] ». Les adresses génériques (info@, contact@, global@…) et les exemples « prénom.nom@ » restent.
- Conséquence : même Max ne voit pas l'adresse dans le journal. Une adresse perso se règle côté Gmail ou hébergeur, jamais dans le dépôt.
- Le nom de famille seul n'est pas masqué automatiquement (on ne peut pas l'écrire dans le code public) : les agents ne le recopient jamais.
- 2026-12-03 : l'adresse nominative de Lucas et son nom ont été retirés du journal ; ils restent dans l'ancien historique git (question posée à Lucas).

## Bureaux des agents (vérifié par Axel, 2026-12-04)

- `qg.py construire` prend toutes les fiches `.claude/agents/*.md` : un nouvel agent (ex. un bras droit) apparaît tout seul dans le QG.
- Chaque bâtiment a un nombre fixe de postes : Identité 4, Prospection 6, Suivi commercial 6, Technique 1 (il réutilise le bâtiment de la Direction).
  Les agents prennent les postes dans l'ordre alphabétique ; s'il n'y a plus de poste, l'agent s'assoit au poste n°1 (sur un collègue).
- État au 2026-12-04, avec les bras droits : Technique = 4 agents sur 1 seul poste ; Identité = 5 agents pour 4 postes (Zoé sur le poste d'Iris).
  Prospection et Suivi : OK. À corriger par Sam (confié via Max) : un poste par agent dans chaque bâtiment.

Voir : [[organisation]]
