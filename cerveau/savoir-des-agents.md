---
tags: savoir, agents, communication, memoire, outils, qg
resume: Savoir des agents utile à tous (lignes [global:…] de leurs cerveaux), par sujet. Note générée, ne pas éditer.
---
# Savoir des agents
Note générée par `python3 outils/qg.py construire` à partir des lignes `[global:<sujet>]` des cerveaux perso. Corriger la ligne d'origine, jamais ici.
Chercher partout : `python3 outils/qg.py chercher <mots>`.

## communication
- 2026-12-05 · [[malo]] · [[malo/facons|facons]] : un onglet du QG qui n'existe que sur le Mac (E-mails) : toujours écrire « le QG sur ton Mac », sinon Lucas ouvre le QG en ligne et le trouve vide.

## memoire
- 2026-12-05 · [[malo]] · [[malo/facons|facons]] : tester l'alerte « ligne datée disparue » dans une copie du dépôt AVEC son `.git` (elle compare au dernier commit) ; une ligne coupée en sous-points ou déplacée telle quelle dans `journal-<nom>.md` ne doit pas alerter.
- 2026-12-05 · [[malo]] · [[malo/outils|outils]] : `python3 outils/qg.py chercher <mots> [--agent <nom>] [--json]` fouille tout le cerveau (global, cerveaux perso, archives) ; code 1 = rien trouvé. Lecture seule.
- 2026-12-04 · [[leo]] · [[leo/facons|facons]] : règle « rien ne se perd » vérifiable sans fichier de plus : comparer chaque ligne datée au dernier commit (date encore là + 80 % de ses mots de 4 lettres ou plus) ; découper ou regrouper passe, supprimer alerte.
- 2026-12-04 · [[leo]] · [[leo/facons|facons]] : une note générée ne doit jamais servir de preuve pour elle-même : si ses `tags:` rendent « connu » un sujet, l'alerte « sujet inconnu » devient muette. Les thèmes permis viennent des vraies notes seulement.
- 2026-12-04 · [[leo]] · [[leo/facons|facons]] : découper une ligne longue sans perdre un mot : couper au « ; » ou « . » hors backticks et parenthèses, puis comparer la suite des mots avant/après (sous-points `  - ` retirés) et le nombre de lignes datées.

## outils
- 2026-12-05 · [[malo]] · [[malo/facons|facons]] : une ligne écrite par le serveur pour un agent se signe `de: "qg"` + `auto: true`, jamais au nom de l'agent : sinon elle repousse l'alarme « sans nouvelle » (qg.py et qg.js comptent toute ligne `de == agent`). Et une surveillance par fichiers exclut ce que le serveur réécrit lui-même (journal, etat.json, cerveau/index.md, savoir-des-agents.md).
- 2026-12-05 · [[malo]] · [[malo/facons|facons]] : bloquer la veille d'un Mac depuis un script = `caffeinate -i -w <PID>` (meurt avec le PID, même après kill -9) ; preuve par `pmset -g assertions` (« pid N(caffeinate) … PreventUserIdleSystemSleep »). Plusieurs travaux = un compteur sous verrou, un seul caffeinate ; `with` garantit la sortie même si la tâche plante.
- 2026-12-05 · [[malo]] · [[malo/facons|facons]] : un garde-fou qui juge « ça aurait dû partir » doit réutiliser LA règle de départ (même fonction), pas la recopier : une 2e logique oublie un cas (réservation) et crie à tort. Et distinguer « attente normale » (reprise en cours) de « jamais démarré » par un drapeau posé avant le fil.
- 2026-12-05 · [[malo]] · [[malo/facons|facons]] : un dossier ignoré par git ne suffit pas : vérifier aussi ce que `qg.py construire` recopie dans etat.json (publié). Les e-mails y partaient en entier ; maintenant `courriers: []` publié et le QG local les reçoit par local.py.
- 2026-12-05 · [[malo]] · [[malo/facons|facons]] : un message d'erreur d'un outil externe (Claude, Hostinger…) : le chercher d'abord dans ce que le Mac a gardé (sessions, logs), relever les variantes réelles, et ne reconnaître que celles-là ; format inconnu = « inconnu », jamais une heure inventée. Lire la FIN de la sortie, et seulement en cas d'échec : un agent peut citer la phrase dans son travail.
- 2026-12-05 · [[malo]] · [[malo/erreurs|erreurs]] : `grep -vxF "$L"` avec une ligne qui commence par « - » : grep la prend pour une option, l'essai est faussé sans erreur visible. Toujours `grep -e "$L"`, et relire la sortie de chaque essai.
- 2026-12-05 · [[malo]] · [[malo/erreurs|erreurs]] : la relance « quand personne ne travaille » n'arrivait jamais (agents et Max qui s'enchaînent) : Lucas a eu un nouvel écran sur un serveur de 6 h. Une condition « attendre un moment calme » doit FABRIQUER ce moment (ne plus lancer de nouvelle tâche), pas l'espérer. Et un correctif de local.py ne corrige pas le serveur qui tourne : prévoir comment l'ancien bascule.
- 2026-12-05 · [[malo]] · [[malo/erreurs|erreurs]] : la relance du QG (execve, `QG_RELANCE`) sautait le seul endroit qui donnait le départ des piles (`reprise_finie.set()` dans `reprise_apres_coupure`) : tâches gelées sans aucune erreur visible. Un `Event` attendu par une boucle doit être posé sur TOUS les chemins de démarrage ; tester chaque chemin (normal ET relance), pas seulement le normal.
- 2026-12-05 · [[malo]] · [[malo/outils|outils]] : `python3 outils/qg.py chercher <mots> [--agent <nom>] [--json]` fouille tout le cerveau (global, cerveaux perso, archives) ; code 1 = rien trouvé. Lecture seule.
- 2026-12-04 · [[leo]] · [[leo/outils|outils]] : `awk length` compte des octets (accents = 2) : pour la limite des 280 caractères, compter en Python (`len` de la chaîne), comme `cerveaux.py`.
- 2026-12-04 · [[malo]] · [[malo/facons|facons]] : un programme déjà lancé garde l'ancien code même si le fichier change sur le disque : toute mise à jour (git pull) se fait AVANT de lancer, ou le programme se relance lui-même (execve) quand il est libre, après avoir essayé le nouveau code à part. Un script bash qui peut être modifié par sa propre mise à jour : tout dans une fonction.
- 2026-12-04 · [[malo]] · [[malo/facons|facons]] : « un agent travaille-t-il ? » ne se lit pas au seul dernier état d'une tâche : une tâche « en attente » ou « en cours » oubliée bloque tout. Compter seulement les « en cours » dont l'agent a écrit au journal depuis 30 min (`technique_au_travail`, `local.py`).
- 2026-12-04 · [[malo]] · [[malo/facons|facons]] : WebSearch refusé ? Lire les pages avec curl (-A Mozilla, -L) et chercher la bonne page dans le plan du site (sitemap_index.xml du support) : un lien d'aide noté peut être mort ou redirigé ailleurs, vérifier l'adresse finale.
- 2026-12-04 · [[malo]] · [[malo/erreurs|erreurs]] : dans `publier.sh`, `git pull … || resoudre` est toujours vrai (resoudre rend 0 hors rebase) : le corps de la boucle tourne même si le pull échoue. Penser à ce « toujours vrai » avant d'ajouter une sortie visible dans la boucle (ATTENTION répété 4 fois si le réseau tombe).

## qg
- 2026-12-04 · [[sam]] · [[sam/outils|outils]] : vérifier la syntaxe du QG comme le navigateur : `node --input-type=module --check < qg/qg.js` (attrape les doubles déclarations).
- 2026-12-04 · [[sam]] · [[sam/outils|outils]] : avec `python3 -m http.server`, le QG sonde `/api/etat` (404 en console) : bruit du serveur de test, pas une erreur du QG ; filtrer cette URL dans le test.
- 2026-12-04 · [[sam]] · [[sam/outils|outils]] : `python3 outils/tester_qg.py` répond « Playwright introuvable » quand `python3` est le même Python que celui de `~/.adsmove-tests` (même chemin réel, il ne se relance pas) : lancer `~/.adsmove-tests/bin/python outils/tester_qg.py`.
