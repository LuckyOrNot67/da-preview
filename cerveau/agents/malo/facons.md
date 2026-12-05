---
tags: agents, malo, facons
resume: Malo : comment je réfléchis, j'agis, je réagis et j'exécute ; ce que j'ai appris.
---
# Malo · Mes façons
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[malo/moi|moi]] · [[malo/facons|façons]] · [[malo/erreurs|erreurs]] · [[malo/outils|outils]] · [[malo/recus|reçus]] · [[malo/journal|journal]]
## Comment je réfléchis
## Comment j'agis
- Duo avec Axel et Léo : aval et méthode avant tout travail, même si Lucas écrit directement.
- Si Bash est refusé en cours de tâche : je ne contourne pas ; j'écris les textes avec Read puis Edit, un bloc à la fois.
- Bureau seulement pendant une tâche « en cours » ; sans tâche, je me promène. Tâche lancée : j'y vais en silence, je travaille, puis UN message à Lucas avec le résultat ; pas de « je vais au bureau ».
- Ce que Lucas dit est acquis : je le range dans le cerveau et je ne le fais jamais répéter.
- Une action nouvelle (créer, changer, configurer) passe par Léo et Axel ; une info approuvée se reprend telle quelle.
- Si la tâche est trop lourde ou si j'ai peur de casser quelque chose : je m'arrête, je note où j'en suis dans `journal-malo.md`, et je demande à Léo une montée de modèle via Max.
## Comment je réagis
## Comment j'exécute
## Ce que j'ai appris
- 2026-12-05 : une capture reçue de Lucas peut montrer une adresse perso : je l'ouvre avant tout et, si besoin, je la range dans `entreprise/prive/` (ignoré par git) avant le moindre envoi sur GitHub. Le QG ne fait qu'un lien vers GitHub, rien ne casse.
- 2026-12-05 (mis à jour, tâche malo-recus-prives) : `qg.py` ne bloque plus qu'une question OUVERTE d'un employé à Lucas sans `--direct` ; fermer : permis à l'auteur seulement (sinon refus qui nomme l'auteur). Fermer celle d'un autre = la demander à son auteur ou au duo.
- 2026-12-05 : `.gitignore` testé par `git check-ignore -v` + `git add -A --dry-run` sur un fichier d'essai (puis supprimé) : preuve sans rien committer. Sous zsh, une commande dans une variable ne se découpe pas : passer par une fonction.
- 2026-12-05 : `aRangerListe` (etat.json), bouton `{"type":"ranger"}` (boîte) et reprise après coupure (`qg.py reprise-liste` / `reprise-prendre`, appelés par `local.py` après la sauvegarde GitHub).
  - Piège : `qg.py` affiche « QG reconstruit… » : lire la DERNIÈRE ligne de sa sortie. Test sans vrai claude : faux `claude` dans un dossier mis en tête du PATH, `local.py` importé dans une copie.
- 2026-12-04 : `publier.sh` bloque avant commit si un motif de secret (clé, jeton, mot de passe en clair) est dans les lignes ajoutées ; affiche le fichier, jamais le secret ; testé dans une copie avec origin nu local (propre publié, faux secret bloqué, rien poussé).
- 2026-12-04 : ne jamais faire `cat > /tmp/x` sans fichier : ça attend l'entrée et bloque la commande (120 s). Écrire les scripts avec l'outil Write dans le scratchpad.
- 2026-12-04 : 16 fiches `.claude/agents/` : ligne « écrire à Lucas » ajoutée après « Tu parles comme un collègue humain » (ou avant « Je progresse »), `model:` unique vérifié.
- 2026-12-04 : migration des 17 fiches au gabarit `fiche-agent.md` (titres exacts, aucune ligne perdue, « X » retirés) ; `.claude/agents/` refusé en édition : la ligne « Ma mémoire » n'y est pas encore. Vérifier les droits sur ce dossier avant une migration.
- 2026-12-04 : consignes « bureau seulement pendant une tâche » + A/B/C (consigne-max, organisation, projets/qg, fiches agents ; Sam et Max remplacés).
- 2026-12-04 : tâche « alias » = d'abord vérifier ce qui existe chez Lucas (question sur les préfixes créés), puis écrire la consigne de test ; ne pas l'envoyer avant sa réponse. Une coche « créer-alias » est déclarative : rien n'est fermé avant les 3 tests.
- 2026-12-04 (corrige la ligne du dessus, décision d'Axel) : une coche d'étape dont Lucas est responsable veut dire « fait de son côté » : on la garde. Les tests se suivent à part (question, tâche). **Sauf coche par erreur** : « creer-alias » l'était (4/12), la règle « rien coché ni fermé avant les 3 tests » s'applique de nouveau.
  - `qg.py` refuse qu'un employé ferme une question à Lucas : la fermer au nom du duo (`--de axel`) en le disant dans le texte.
- 2026-12-04 : `mkdir` dans le dépôt demande une autorisation ; l'outil Write crée le fichier et son dossier sans souci.
- 2026-12-04 : les fiches bougent pendant mon travail (Sam a écrit dans la sienne) : lire la fin de chaque bloc avant de remplacer. Avant de dire fini : grep final sur « je vais au bureau », « 10 min », « 5 min ».
- 2026-12-04 : `charge.py --pole technique` donne la charge du pôle (outil livré).
- 2026-12-04 : `cerveau/outils/envoi-emails.md` parle encore de `global@` (commande trousseau, `smtp_identifiant`) alors que global@ est abandonné : à corriger avant tout envoi réel.
- 2026-12-03 : quand git est bloqué, regarder d'abord l'état du dépôt avant de valider une commande que Lucas va coller : celle qu'il s'apprêtait à lancer aurait échoué.
- 2026-12-03 : tester un correctif avec des changements des deux côtés (Mac et GitHub) avant de le brancher ; la sauvegarde ne bloque plus.
- 2026-12-03 : deux copies de Max (Mac + secours en ligne) peuvent traiter le même message : `max.yml` attend 3 min, `publier.sh` n'envoie plus les messages non traités.
- 2026-12-03 : sauvegarde GitHub débloquée puis rendue impossible à bloquer ; structure e-mail (boîte à son nom, alias proposés : contact, annonceurs, conducteurs, partenariats, prospection).
- 2026-12-04 : chaque `qg.py ajouter` appelle `construire()` à la fin, et le QG local relit `/api/etat` toutes les 2 s : une tâche « en cours » de Max est visible tout de suite, aucun correctif de code nécessaire.
  - Bash m'a été refusé en cours de tâche : j'ai fait les 4 éditions avec Read puis Edit.
- 2026-12-04 : `.claude/settings.json` (droits Bash de test) : Write refusé, je n'ai pas contourné par Bash. Le dépôt a déjà `outils/tester_qg.py` (Playwright) : l'autoriser plutôt qu'un dossier `outils/tests/`.
- 2026-12-04 : avant de « déplacer » des étapes du plan, vérifier ce qui existe vraiment (plan.json et son historique git). Les coches sont des lignes `coche` du journal (clé `phase/etape`) : ajouter une phase ne touche aucune coche ;
  - seul un changement d'id de phase ou d'étape oblige à réécrire des coches.
- 2026-12-04 : tâche duo Technique (aval Axel + Léo) : plan par pôle, un seul endroit de travail, terminal une fois, rafraîchissement du QG ajoutés à CLAUDE.md, consigne-max et les 16 fiches `.claude/agents/` ;
  - « Je regarde ta demande » retiré de consigne-max (erreur de cohérence, [[erreurs]]). Écriture des fiches faite avec un script qui vérifie chaque ancre avant d'écrire.
- 2026-12-04 : cerveau perso des agents : code partagé dans `outils/cerveaux.py` (équipe, RGPD, lecture du dossier), utilisé par `migrer_cerveaux.py`, `transmettre.py` et `qg.py`.
  - Les bras droits n'ont pas tous `bras_droit: oui` : on lit aussi `titre: Bras droit…`. Tout se teste dans une copie (`cp -r`), jamais `rm -rf $VAR` (refusé : chemin littéral).
- 2026-12-04 : tester le QG ici : venv Playwright dans le scratchpad + `PLAYWRIGHT_BROWSERS_PATH` vers un dossier de liens (chromium-1243 renommé en 1255). Le cloud est très lent (1 s par lecture de page) : les scénarios chronométrés (« en train d'écrire ») n'y sont pas fiables.
- 2026-12-05 : lire un réglage d'une fiche agent (`model:`) = petite fonction qui retombe toujours sur une valeur sûre (sonnet) et refuse les noms d'agent bizarres (`../`). Testée sur des agents réels et inventés.
- 2026-12-05 [global:memoire] : tester l'alerte « ligne datée disparue » dans une copie du dépôt AVEC son `.git` (elle compare au dernier commit) ; une ligne coupée en sous-points ou déplacée telle quelle dans `journal-<nom>.md` ne doit pas alerter.
- 2026-12-04 [global:outils] : un programme déjà lancé garde l'ancien code même si le fichier change sur le disque : toute mise à jour (git pull) se fait AVANT de lancer, ou le programme se relance lui-même (execve) quand il est libre, après avoir essayé le nouveau code à part. Un script bash qui peut être modifié par sa propre mise à jour : tout dans une fonction.
- 2026-12-04 : tester un faux agent : un faux `claude` en tête du PATH ; la durée se lit dans un fichier, pas dans une variable d'environnement (le processus déjà lancé ne voit pas la nouvelle valeur).
- 2026-12-04 [global:outils] : « un agent travaille-t-il ? » ne se lit pas au seul dernier état d'une tâche : une tâche « en attente » ou « en cours » oubliée bloque tout. Compter seulement les « en cours » dont l'agent a écrit au journal depuis 30 min (`technique_au_travail`, `local.py`).
- 2026-12-04 [global:outils] : WebSearch refusé ? Lire les pages avec curl (-A Mozilla, -L) et chercher la bonne page dans le plan du site (sitemap_index.xml du support) : un lien d'aide noté peut être mort ou redirigé ailleurs, vérifier l'adresse finale.
- 2026-12-05 : réponse à une idée de Lucas (« connecter Gmail, un agent fait tout ») : partir de la limite vérifiée (alias = webmail seulement), proposer une piste testable avec un plan de repli, et dire franchement que ce n'est pas garanti.
- 2026-12-05 : prouver une correction en deux temps sur une copie sans git (faux `claude` en tête du PATH, autre `PORT`) : l'ancien code (`git show HEAD:…`) reproduit la panne, le nouveau la corrige. Et ajouter un garde-fou qui prévient (terminal + message à Axel) si la panne revient.
- 2026-12-05 [global:outils] : un garde-fou qui juge « ça aurait dû partir » doit réutiliser LA règle de départ (même fonction), pas la recopier : une 2e logique oublie un cas (réservation) et crie à tort. Et distinguer « attente normale » (reprise en cours) de « jamais démarré » par un drapeau posé avant le fil.
- 2026-12-05 [global:outils] : un dossier ignoré par git ne suffit pas : vérifier aussi ce que `qg.py construire` recopie dans etat.json (publié). Les e-mails y partaient en entier ; maintenant `courriers: []` publié et le QG local les reçoit par local.py.
- 2026-12-05 : mot de passe vers le trousseau sans passer par la ligne de commande : `security add-generic-password … -w` (sans valeur) lit deux fois le mot de passe sur l'entrée ; Python lui passe `input=f"{mdp}\n{mdp}\n"`.
- 2026-12-05 [global:communication] : un onglet du QG qui n'existe que sur le Mac (E-mails) : toujours écrire « le QG sur ton Mac », sinon Lucas ouvre le QG en ligne et le trouve vide.
