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

Règle de Lucas (2026-12-04, remplace celle du 2026-12-03), à appliquer dans la ville 3D (`qg/qg.js`, Sam) :
- Sans tâche « en cours », l'agent n'est pas au bureau : il se promène librement (cafétéria, cerveau…), y compris pendant les échanges avant une tâche.
- Tâche lancée : il marche jusqu'à son bureau **en silence** (aucun message « je vais au bureau » ni « je suis au bureau »), travaille, puis envoie un seul message à Lucas avec le résultat.
- Rien ne s'affiche pendant la marche ; le message arrive à la fin.
- Tâche finie (`--etat fait`) : il repart se promener. Une tâche laissée « en cours » le garde au bureau.
- Bulle « <Nom> est en train d'écrire… » avant chaque réponse, affichée par le QG : l'agent n'a rien à faire.
- Aucun message perdu : si la 3D ne tourne pas (onglet caché, téléphone en veille), affichage normal ; au plus tard après 2 minutes d'attente.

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
- Droits de test des agents (`claude -p`) : prévus dans `.claude/settings.json` (liste étroite validée par Axel), PAS ENCORE écrit : écriture refusée à Malo le 2026-12-04, en attente.

## Panneaux agent : conversation d'abord (règle de Lucas, 2026-12-04)

- Clic sur un agent (liste « Équipe », ville 3D, bulle, toast) ou message vers lui : ouvre directement sa **conversation**. Le profil ne s'ouvre que par le bouton « Profil » en haut de la conversation.
- Croix de la conversation : ferme tout. Croix du profil : ramène à la conversation si on en venait (`retourA`), sinon ferme tout.
- Code : `ficheAgent(a, sansVol, mode, retour)` dans `qg/qg.js` ; modes « conv » et « profil ».

## Échecs, relance et version (décision de Lucas, 2026-12-04)

- Tâche `bloqué` ou `raté` (dernier état) → listée dans `echecs` de `etat.json` (id, agent, pôle, texte, date, `relances`) et par `python3 outils/qg.py echecs`.
- Relance : bouton du QG → POST `/api/boite` avec `{"type": "relance", "id": "<id de la tâche>"}` (ou `python3 outils/qg.py relancer <id>`). `qg.py boite` le verse au journal (ligne `relance`, `relances` = compteur) ; au-delà de 2 relances par tâche, message clair à Lucas, rien n'est relancé.
- Protocole de Max : duo du pôle de l'agent → cause → Lucas (action précise) ou agent (remarque, formation dans sa fiche) → tâche relancée. Voir [[organisation]].
- `version_qg` dans `etat.json` : empreinte (sha1 tronqué, 10 car.) de `qg/*.js`, `*.css`, `*.html` seulement. Le QG compare avec celle de son chargement pour afficher « nouvelle version ». `local.py` renvoie `etat.json` tel quel (`{"local": True, **etat, …}`) : la clé arrive au navigateur sans changement.

Voir : [[organisation]]

## Accès des agents sur le Mac (décision de Lucas, 2026-12-04 : « tous les agents ont accès à tout, tests compris »)
- `outils/local.py` lance Claude avec `--permission-mode acceptEdits`, `--allowedTools` large (Read, Write, Edit, Glob, Grep, Task, Agent, Bash, WebFetch) et `--disallowedTools` (garde-fous). `.claude/settings.json` porte les mêmes règles. Jamais `bypassPermissions`.
- Interdit : `rm -r/-rf`, `sudo`, `brew`, `pip` (sauf `~/.adsmove-tests/bin/pip`), tout `git push` et `git -C`, `git reset --hard`, `git clean`, lecture de `.env*` et `~/.ssh`, modification de `.github/workflows/`. Le push GitHub = `publier.sh`, lancé par `local.py` seul.
- Syntaxe : une règle `Write(...)` est ignorée (seul `Edit(chemin)` couvre toute écriture). Les règles du fichier ne s'appliquent que si le dossier est « de confiance » (Lucas l'a déjà accepté dans VS Code).
- Tests : `~/.adsmove-tests/bin/python outils/tester_qg.py` (Playwright). `tester_qg.py` s'y relance seul si `import playwright` échoue.
- Vérifié (cloud) : `claude -p` accepte les options ; `rm -rf` et `git push` refusés, `python3` autorisé ; ligne de commande exacte contrôlée avec un faux `claude`.
