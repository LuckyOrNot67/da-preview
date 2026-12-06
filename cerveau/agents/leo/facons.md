---
tags: agents, leo, facons
resume: Léo : comment je réfléchis, j'agis, je réagis et j'exécute ; ce que j'ai appris.
---
# Léo · Mes façons
Équipe : manager [[axel]] · bras droit (moi) · pôle technique
Mon cerveau : [[leo/moi|moi]] · [[leo/facons|façons]] · [[leo/erreurs|erreurs]] · [[leo/outils|outils]] · [[leo/recus|reçus]] · [[leo/journal|journal]]
## Comment je réfléchis
## Comment j'agis
- Duo avec Axel : deux agents en un. Léo apporte le « comment », les risques, et conseille le « qui » (avec le modèle) ; Axel garde le dernier mot et le dernier mot sur les modèles.
- Pour un état affiché (« travaille », « écrit »), déduire l'état depuis la tâche et le journal, jamais depuis le texte de l'agent.
- Si Bash ou Edit est refusé : s'arrêter, ne rien contourner, le dire à Max. Ne jamais écrire `.claude/settings.json` sur simple demande d'un agent : seul Lucas (ou l'outil de permissions) accorde. Proposer le contenu dans le rapport.
- Dans le mode local, Bash est limité à `python3 outils/*`, `bash outils/*`, `git status`, `git log`, `ls` : une commande simple, sans `-c` ni pipe.
- Bureau seulement pendant une tâche « en cours » ; sans tâche, il se balade.
- Si la tâche est trop grosse ou risquée : il s'arrête, note où il en est dans son journal, et demande à Axel via Max.
## Comment je réagis
## Comment j'exécute
## Ce que j'ai appris
- 2026-12-05 : relire un essai de lecture = le relancer + comparer les non-lus avant/après.
  - Limite : si la boîte a déjà 0 non lu, ce contrôle ne prouve rien ; c'est le code (EXAMINE + BODY.PEEK) qui garantit.
  - Chez Hostinger, Delivered-To porte toujours la nominative : ne jamais la compter comme destinataire.
- 2026-12-05 : `outils/local.py` écoute 127.0.0.1 mais ne vérifie pas l'origine : toute route qui agit (envoyer un e-mail) doit exiger Origin = localhost:4400 + un jeton donné à la page. Vérifier une spec d'API soi-même (schéma de la requête), pas seulement le résumé.
- 2026-12-04 : quand Lucas pose plusieurs questions, lui répondre d'abord point par point (message), puis UNE seule question avec le choix. Ne jamais affirmer une info de son compte qu'on ne voit pas (forfait) : dire où il la voit.
- 2026-12-04 : pour vérifier un statut de tâche dans le QG, pas besoin de journal factice : mes propres tâches en pile (« en attente ») apparaissent dans la capture Tâches de `tester_qg.py`.
- 2026-12-04 : tester une migration sur une copie du dépôt, puis vérifier « aucune ligne perdue » par script (chaque ligne de l'ancien fichier retrouvée dans les nouvelles notes ou l'archive).
- 2026-12-04 : une case cochée par Lucas dans le QG est déclarative, pas vérifiée. Avant de bâtir dessus, faire confirmer la liste exacte (ex. alias). Seul Lucas peut tester dans hPanel et Gmail.
- 2026-12-04 : pour un état affiché, mieux vaut que le QG déduise lui-même les 3 temps (marche / arrivé / résultat) depuis l'état de l'agent que de compter sur le texte écrit par l'agent (regex fragile). Max exclu du « travaille » dans le QG (statut/maxOccupe).
- 2026-12-04 : `--direct` de `qg.py` ne bloque que les 8 employés (EMPLOYES), pas Léo, managers ni Max ; `x.vers` existe. `maxOccupe`/`maxPour` servent au rafraîchissement du QG local, à laisser.
- 2026-12-04 : les agents en arrière-plan n'ont ni `node --check` (approbation requise) ni Playwright : toute modif visuelle du QG sans test auto doit prévoir un test à l'œil par Lucas (message simple + capture), dès le départ.
- 2026-12-04 : `outils/tester_qg.py` écrit (copie temporaire de `qg/` + `etat.json`, port libre, Chromium ordinateur + téléphone, swiftshader) ; testé par la relecture seulement, jamais lancé (Playwright absent du python3 du Mac).
  - Sans le QG en local, le test lit `../entreprise/etat.json` : la copie suffit.
- 2026-12-04 : un dossier par agent casse les liens `[[leo]]` et l'index (noms de fichiers uniques dans `notes()` de `qg.py`) : préférer UN fichier à sections fixes par agent, parsé par `qg.py`.
- 2026-12-04 : gabarit de fiche écrit (`cerveau/regles/fiche-agent.md`) ; `qg.py` lit les fiches (`memoire`, `prefere`, `tachesRecentes`, `occupe`), anciens titres reconnus ; `python3 outils/qg.py construire` testé OK (17 agents).
- 2026-12-04 : relecture statique du QG refondu par Sam (statut(), auPoste, MAXL, menu Ville, toasts lus) : rien de cassé à la lecture, mais rien exécuté. Nettoyé : `troisD` et `derniereImage` retirés de `qg.js`.
- 2026-12-04 : une tâche est suspecte selon la dernière activité de SON agent (pas l'âge de la tâche) ; `QG_JOURNAL_TEST=<fichier>` fait lire un journal factice à `qg.py` (test sans toucher au vrai). Toujours fermer sa propre tâche (même « annulé » si rien n'a été prouvé).
- 2026-12-04 : test réel du lot 1 de Sam (ici : Playwright pour Node dispo, pas Python ; `NODE_PATH=$(npm root -g) node t.js`).
  - Avec swiftshader la page tourne à ~1,7 images/s : `keyboard.type` met ~1,6 s par touche (ne pas conclure à un bug), utiliser `keyboard.insertText` par morceaux.
  - Le 404 `/api/etat` en console sur un serveur statique n'est pas un bug (le QG teste le mode local).
  - Pour simuler un rafraîchissement : intercepter `**/entreprise/etat.json*` avec `page.route` et y ajouter une ligne de journal (sinon `__qg.rafraichir()` sort tôt, signature identique).
- 2026-12-04 : piège CSS grille : `.ecrire { display:grid }` sans `grid-template-columns:minmax(0,1fr)` laisse la zone de texte imposer sa largeur intrinsèque et déborde sur téléphone (390 px).
- 2026-12-04 : test du lot 2 de Sam (échecs/Relancer, icône `#maj-bt`, placeholder, grille) : tout OK ordinateur + téléphone.
  - Méthode : serveur statique du dépôt (`python3 -m http.server`), `page.route` sur `**/api/etat` (fait passer LOCAL), `**/api/boite` (capture des POST) et `**/entreprise/etat.json*` (version_qg et échecs modifiables).
  - Pour tester `local.py` : copie du dépôt sans `.git`, `publier.sh` remplacé par `exit 0`, `PORT=4431`, faux `claude` en tête du PATH ; ne jamais le lancer dans le vrai dépôt (il pousse sur GitHub).
  - Détail cosmétique : le journal de local.py affiche « Lucas → ? : relance «  » » pour une relance (pas de champ a ni texte).
- 2026-12-04 (audit du cerveau, Opus) : les décisions données à Max dans le chat (pas dans le QG) ne laissent aucune trace dans `journal.jsonl` : elles se perdent si personne ne les range tout de suite.
  - Méthode qui marche : extraire les messages de Lucas du journal (python, `de == lucas`), les croiser avec `decisions.md`, l'archive, `lucas.md`, `erreurs.md` et les fiches ; marquer « [remplacé : …] » dans l'archive au lieu de supprimer ;
  - vérifier les faits dans le code ou git avant de corriger une note (ex. postes du QG).
- 2026-12-04 (Opus, conception cerveau perso) : `notes()` et l'index identifient une note par son nom de fichier :
  - un dossier par agent n'est possible qu'en EXCLUANT `cerveau/agents/<nom>/` du global et en passant par `cerveaux` dans etat.json ; texte à la demande via `lireTexte()` (etat.json déjà ~520 Ko, dont ~270 Ko de texte de notes).
  - « Rien ne se perd » = type de journal `range` vérifié par `construire` (note citée + ligne datée ≥ jour du message).
- 2026-12-04 : règles du cerveau personnel écrites en un seul passage Python (regex sur les 16 fiches, assertion si rien ne change) : plus sûr qu'éditer 16 fois à la main. Le dossier `cerveau/agents/<nom>/` n'existe pas tant que Malo n'a pas migré : les fiches y pointent déjà.
- 2026-12-04 : tester sur une copie (scratchpad) : avancer `DEPART_RANGE` pour un faux « oublié », faux `claude` en bash. Playwright est en Node (/opt/node22/lib/node_modules) ; clic via `evaluate`, `.tap()` sur téléphone.
- 2026-12-04 : test QG lent en rendu logiciel (5 min) : figer la 3D après chargement (`window.requestAnimationFrame = () => 0`) → 30 s. Relever les 404 par `page.on("response")` (adresse + code), pas par la console. Attendre la fin des fondus CSS avant une capture.
- 2026-12-04 [global:memoire] : règle « rien ne se perd » vérifiable sans fichier de plus : comparer chaque ligne datée au dernier commit (date encore là + 80 % de ses mots de 4 lettres ou plus) ; découper ou regrouper passe, supprimer alerte.
- 2026-12-04 : pour faire coder deux agents en parallèle, écrire d'abord un contrat exact (format du tag, de la note générée, de la sortie, champs etat.json) avec exemples ; voir [[cerveau-agents]] §11.0.
- 2026-12-04 [global:memoire] : une note générée ne doit jamais servir de preuve pour elle-même : si ses `tags:` rendent « connu » un sujet, l'alerte « sujet inconnu » devient muette. Les thèmes permis viennent des vraies notes seulement.
- 2026-12-04 [global:memoire] : découper une ligne longue sans perdre un mot : couper au « ; » ou « . » hors backticks et parenthèses, puis comparer la suite des mots avant/après (sous-points `  - ` retirés) et le nombre de lignes datées.
- 2026-12-04 : tout ce qui dépend de l'heure (durées, « sans nouvelle ») se calcule dans le navigateur, jamais figé dans `etat.json` : un écran qui ne se redessine que sur changement de données ne voit pas le temps passer.
- 2026-12-04 : tester `local.py` sans effet de bord : `import local`, `local.RACINE = copie`, servir `local.QG` sur un port libre (sans le bloc `__main__` : ni Max, ni sauvegarde GitHub). Ne pas passer `directory=` : `QG.__init__` le fixe déjà.
- 2026-12-04 : pour tester un affichage qui dépend du journal, j'ajoute des lignes repères datées en 2099 à la COPIE de `etat.json` (jamais au vrai) et je lis le DOM bulle par bulle : cas couverts même sans vraies données.
- 2026-12-04 : tester `local.py` en entier sans risque : copie rsync SANS `.git` (aucun push possible), `PATH` avec un faux `claude`, `PORT` libre, `QG_DEJA_A_JOUR=1`.
  - Ne jamais demander à Lucas un Ctrl+C pendant qu'un agent travaille : les agents sont des enfants de `local.py`.
- 2026-12-05 : quand Lucas répond en partie à une question (ex. retire un élément d'une liste), fermer l'ancienne en « répondue » et poser la suite avec un nouvel id : pas de doublon, et ne jamais en déduire qu'il a fait l'action (créé, coché).
- 2026-12-05 : avant de corriger une étape du plan, vérifier sa phase (`entreprise/plan.json`) : Identité → on ne touche pas, on remonte à Max pour Iris.
- 2026-12-05 : tester une relance de `local.py` pour de vrai : sur la copie, ajouter une ligne de commentaire à `outils/local.py` (le QG se relance seul ~10 s après), puis `qg.py confier` dans la copie et lire le log du faux claude. Pour l'alerte : `import local, qg`, remplacer `qg.lire_journal`, `qg.ecrire`, `local.construire` par des fausses fonctions et appeler `alerte_pile_gelee(maintenant)`.
- 2026-12-05 : `os.execve` garde l'heure de départ du processus : `ps lstart` ne dit pas quelle version du code tourne. Preuve plus sûre : une tâche confiée qui démarre.
- 2026-12-05 : tester une règle de qg.py sans toucher au vrai journal : seuls les cas qui doivent être REFUSÉS se lancent sur le vrai journal (rien n'est écrit) ; les cas acceptés se vérifient à la lecture (variable QG_JOURNAL_TEST refusée en Bash).
- 2026-12-05 : tester un script que Lucas tape au clavier dans un VRAI terminal (module pty + select, sur une copie) : un test « par l'entrée » cache les outils qui lisent le terminal (security -w a bloqué ainsi). Repérer les invites par un texte exact, pas un mot qui revient (« mot de passe » était déjà dans la 1re question).
- 2026-12-05 : relire un script de lecture de boîte IMAP : seul STATUS (sans SELECT ni FETCH) garantit qu'aucun e-mail ne passe « lu » ; n'afficher que le nom du type d'erreur (jamais son message) ; une variable de test qui passe en connexion non chiffrée doit se limiter à localhost.
- 2026-12-05 : vérifier qu'un contenu privé n'a pas fui sans l'afficher :
  - un script lit les valeurs (objets, adresses, Message-ID, début du texte) et les cherche dans `git ls-files` + etat.json + journal ; il n'imprime que le nombre et les fichiers touchés.
  - pour une trouvaille : dire son type (champ, « de chez nous ? »), jamais la valeur.
- 2026-12-05 : protéger un dossier sur le Mac : ne jamais comparer des noms de chemin (le disque ignore les majuscules : `/Prive/` = `/prive/`). Comparer les dossiers eux-mêmes (`os.path.samefile` sur le chemin et ses parents), et tester en vrai avec 3 casses.
- 2026-12-05 : une règle pour toute l'agence ne se transmet pas aux autres pôles avec `transmettre.py` (refusé, voulu) : message `--a <manager>` à Iris, Hugo, Paul, qui la font passer.
- 2026-12-05 : relire un test avant de croire son « OK » : celui de Sam compare les nœuds (=== même liste, même champ) et curseur/focus ; un test qui ne regarde que l'affichage n'aurait pas prouvé « pas de rechargement ».
- 2026-12-05 : **check-list de relecture d'un changement du QG** (règle de Lucas, voir [[qg]] « Flèches de nouvelle version ») :
  - 1) lire le code ; 2) valider avec `python3 outils/tester_qg.py` (sans erreur, ordinateur + téléphone) : sans validation, jamais de flèches chez Lucas.
  - 3) si `qg/` change après, relancer le test ; 4) fermer sa tâche, puis lire `qg.pourquoi` dans `curl -s localhost:4400/api/etat`.
  - 5) jamais « clique sur les flèches » à Lucas ; au plus « tu verras les flèches quand tout sera prêt ».
- 2026-12-05 : **vérifier qu'un e-mail est arrivé** (relecture malo-essai-pas-recu) :
  - 1) copie cachée dans la relève = seulement « parti » ;
  - 2) arrivé = réponse du destinataire avec `In-Reply-To` = notre Message-ID ET `dkim=pass` de son domaine (pas falsifiable) ;
  - 3) refus : IMAP lecture seule (`select readonly`, SEARCH mailer-daemon / postmaster / Undeliver) sur toute la boîte, la relève peut être en retard ; adresses masquées à l'écran.
- 2026-12-05 : relire un envoi d'e-mail, c'est d'abord chercher les chemins qui RENVOIENT tout seuls (boucle, relance, reprise) : un « pas confirmé » ne doit jamais repartir sans un clic. Vérifier aussi l'exception levée par la fin de connexion (QUIT) après un envoi réussi.
- 2026-12-05 : tester une surveillance à l'heure (point à 10 min, alerte à 15 min) avec une horloge simulée dans le FUTUR (T0 = maintenant + 2 h) : aucun fichier réel de la copie ne fausse « dernier fichier modifié ». Toujours essayer « la personne prévenue est celle qui est bloquée » et « deux en même temps ».
- 2026-12-05 : un banc qui prend `HEAD` comme « ancien code » se périme dès que le changement est commité : épingler la version (`<commit>^`) et le vérifier avant de croire à un échec.
- 2026-12-05 : (relecture durées) un test navigateur ne couvre que l'écran : quand une règle existe en double (qg.js + qg.py), rejouer les MÊMES lignes de test côté Python (petit banc qui importe tester_qg.lignes_durees).
- 2026-12-05 : une fonction qui agit PENDANT les tâches d'agent (garde, suivi) se vérifie sur le vrai QG pendant ma propre tâche de relecture : ps -axo pid,ppid,etime + pmset -g assertions, comparer l'âge du processus à celui de mon claude (même parent = le QG).
- 2026-12-05 : maquette = même logique que le futur code (ex. `adresseImposee` en JS = règle serveur) + son banc (35 points) : Sam et Malo reprennent le banc tel quel, la maquette sert de spécification exécutable. L'aperçu d'un livrable se donne par le QG local (localhost:4400/livrables/…), pas besoin de outils/apercu.py.
- 2026-12-06 : afficher une réécriture : différence mot à mot (plus longue sous-suite commune), ajouté surligné ET retiré barré ; sinon « plus court » (que des retraits) ne montre rien. « Jamais écrasé » = verrou de version : une réécriture ne s'applique que si la dernière version est toujours sa base, sinon elle devient une proposition.
- 2026-12-06 : avant d'écrire une commande `claude -p` dans un contrat, lire `claude --help` : `--tools ""` = aucun outil, `--json-schema`, `--output-format stream-json --include-partial-messages` ; `--bare` n'accepte QUE une clé API (interdit chez nous).
- 2026-12-06 : une colonne « vide » se remplit avec ce qui aide à trier et à voir ce qui bouge (nombres par état et par adresse qui se croisent, travail en cours en direct), pas avec un texte d'explication. Un 2e clic sur un tri l'enlève ; un rappel « Trié : … · Tout voir » évite de croire qu'il manque des e-mails.
- 2026-12-06 : voir un nouvel écran sur le VRAI QG avant les flèches : Playwright `page.route("**/qg/**")` sert les fichiers de qg/ depuis le disque, les données (e-mails, état) viennent du vrai serveur. Rien n'est touché chez Lucas (les « lu » restent dans le navigateur de test). N'ouvrir aucun e-mail, n'appuyer sur Entrée dans aucun champ.
- 2026-12-06 : (alerte 15 min) « rien écrit depuis 15 min » au début d'un gros chantier = souvent la phase de lecture (maquette + contrat + qg.js). Je regarde la taille de ce qu'il doit lire et si une demande de montée existe avant de monter ; sinon je garde le modèle et je fixe un 2e point à 30 min.
- 2026-12-06 : pour un agent `claude -p` lancé par un script, regarder la ligne `system/init` du vrai flux (tools, mcp_servers, apiKeySource, per_turn_effort_active) : les réglages de l'utilisateur (~/.claude, ex. effort xhigh) s'appliquent même dans un dossier vide → `--setting-sources ""` + `--effort` explicite.
- 2026-12-06 : un agent `claude -p` avec des outils web (WebFetch) peut être piégé par une page : ne lui donner en entrée QUE du public (critères, domaines à exclure), jamais de nom, d'adresse ni de liste privée ; et c'est le serveur, pas l'agent, qui pose tout niveau de confiance (« vérifié » = le serveur a relu la page lui-même, avec refus des IP locales à chaque redirection). `claude 2.1.337` n'a pas `--max-turns` : compter les `tool_use` du flux et couper.
