---
tags: agents, malo, erreurs
resume: Malo : toutes mes erreurs et ce que je ne refais plus.
---
# Malo · Mes erreurs
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[malo/moi|moi]] · [[malo/facons|façons]] · [[malo/erreurs|erreurs]] · [[malo/outils|outils]] · [[malo/recus|reçus]] · [[malo/journal|journal]]
## Mes erreurs
- 2026-12-05 : une ligne `relance` avec un champ `agent` est comptée comme échec sans trace et comme relance de Lucas : la ligne de reprise n'a donc pas ce champ et `nb_relances` ignore `reprise:true`.
- 2026-12-04 : tester un script qui écrit dans le journal toujours dans une COPIE du dépôt (`cp -r` dans le scratchpad) ; j'ai lancé `qg.py boite` dans le vrai dépôt par réflexe de lecture (il reconstruit etat.json).
- Garder en tête une décision récente de Lucas : il lui a fait créer l'alias global@ alors que Lucas venait de décider que sa boîte à son nom serait la principale (2026-12-03).
- Relire `cerveau/decisions.md` avant de proposer une étape à Lucas : ne pas lui faire faire une chose qu'il vient d'écarter (alias global@, 2026-12-03).
- 2026-12-04 (constat Léo) : règle « Qui parle à Lucas » (consigne-max, `qg.py --direct`) livrée sans `py_compile` ni essai (Bash refusé) ; Edit refusé sur `.claude/agents/`. Code relu par Léo : logique correcte. Les fiches `.claude/agents/` restent à compléter.
- 2026-12-04 : sur `.claude/agents/`, le Edit a été refusé en cours de tâche : vérifier les droits avant de compter sur une édition, et tester le script (`py_compile`) avant de dire fini.
- 2026-12-04 : risque identique à Sam (durées estimées, jargon d'outils). À ne plus faire : pas de durée, pas de nom de fichier ni de commande interne dans un message à Lucas. Voir [[ecrire-a-lucas]].
- 2026-12-05 [global:outils] : `grep -vxF "$L"` avec une ligne qui commence par « - » : grep la prend pour une option, l'essai est faussé sans erreur visible. Toujours `grep -e "$L"`, et relire la sortie de chaque essai.
- 2026-12-04 : j'ai bâti la suite des alias sur une coche de Lucas (19 h 10) sans voir que la même case avait déjà été cochée PAR ERREUR à 4 h 44 (signalé par Lucas). Avant d'agir sur une coche : chercher dans le journal si cette case a déjà été annulée comme erreur.
- 2026-12-05 : malo-alerte-pile : la consigne de Max disait « pas de message à Lucas », j'ai suivi le modèle générique du lancement (« UN message à Lucas ») et je lui ai écrit quand même. La consigne précise de Max passe avant le gabarit : la relire juste avant d'envoyer.
- 2026-12-05 : test du point auto : deux « ÉCHEC » venaient de mon scénario (temps sautés : le point de 20 min est parti à 21 min), pas du code. Écrire l'attendu en suivant l'horloge du code, appel par appel, avant de conclure.
- 2026-12-05 : un `Edit` sur une ligne de chaîne Python collée (`"…\n\n"` puis `"Relis…`) via un remplacement scripté m'a laissé un guillemet seul : `py_compile` l'a vu tout de suite. Toujours compiler juste après un remplacement scripté.
- 2026-12-05 (vu par [[leo]], corrigé dans malo-pause-heure-passee-1205) : `heure_retour` mettait au LENDEMAIN une heure sans date déjà passée de quelques secondes (« resets 12:40pm » lu à 12:40:20, heure arrondie à la minute) → pause de 24 h. Une heure affichée arrondie peut être « déjà passée » : tester toujours heure lue = maintenant, +20 s, et les bords (59 min / 1 h / 61 min).
- 2026-12-05 (malo-alerte-veille-1205) : encore 2 attendus faux dans mon banc (alerte « 15 min après » sans compter que le passage tombe à la minute suivante ; réveils brefs qui gardent leur minute). Et une ligne du journal porte l'heure réelle, pas l'heure simulée : lire l'heure du passage qui a écrit. Calculer l'attendu passage par passage AVANT de lancer.
- 2026-12-05 (malo-fleches-zone-1205) : 2 attendus faux de plus dans mon banc (la tâche QG « fini » finissait APRÈS la modif de qg/, donc elle couvrait à juste titre). Une règle qui compare des dates : poser sur une ligne de temps TOUTES les lignes du journal du cas (y compris celles reprises d'un cas précédent) avant d'écrire l'attendu.

## Erreurs qui reviennent
- 2026-12-05 [global:outils] : la relance « quand personne ne travaille » n'arrivait jamais (agents et Max qui s'enchaînent) : Lucas a eu un nouvel écran sur un serveur de 6 h. Une condition « attendre un moment calme » doit FABRIQUER ce moment (ne plus lancer de nouvelle tâche), pas l'espérer. Et un correctif de local.py ne corrige pas le serveur qui tourne : prévoir comment l'ancien bascule.
- 2026-12-04 : `tester_qg.py` servait le QG avec `socketserver.TCPServer` (une requête à la fois, file de 5) : Chrome ouvre plusieurs connexions, d'où des RESET sur le Mac et un QG à moitié chargé.
  - Un serveur de test doit accepter plusieurs connexions : `ThreadingHTTPServer` + `daemon_threads`, `allow_reuse_address`, `request_queue_size = 64` (comme `local.py`).
- 2026-12-04 : `tester_qg.py` : le clic Playwright attend que le bouton soit « stable » ; avec la 3D qui occupe la page (surtout en rendu logiciel) cet état n'arrive jamais.
  - Toujours `wait_for(visible)` puis clic par `evaluate`, jamais de délai fixe. Le test doit aussi copier `site/fonts` et `site/img` : sinon 404 en console donc code 1.
- 2026-12-05 : aucune nouvelle erreur sur la tâche « modèle de reprise » ; réflexe gardé : `py_compile` + essai réel de la fonction avant de dire fini.
- 2026-12-04 [global:outils] : dans `publier.sh`, `git pull … || resoudre` est toujours vrai (resoudre rend 0 hors rebase) : le corps de la boucle tourne même si le pull échoue. Penser à ce « toujours vrai » avant d'ajouter une sortie visible dans la boucle (ATTENTION répété 4 fois si le réseau tombe).
- 2026-12-04 : un code juste testé sur `qg/` restait invisible pour Lucas (copie servie `entreprise/.qg-servi` en retard, icône bloquée par des tâches en attente). Le test du QG affiche maintenant la version réellement servie (`/api/etat`) : la relire avant de dire « c'est en place ».
- 2026-12-04 : le 12-03 j'avais construit tout le plan e-mail (Gmail « Envoyer en tant que », QG via SMTP) sans source lue ; l'aide Hostinger dit l'inverse (alias = webmail seulement). Ne plus bâtir un plan sur « probable » sans le marquer comme pari.
- 2026-12-05 [global:outils] : la relance du QG (execve, `QG_RELANCE`) sautait le seul endroit qui donnait le départ des piles (`reprise_finie.set()` dans `reprise_apres_coupure`) : tâches gelées sans aucune erreur visible. Un `Event` attendu par une boucle doit être posé sur TOUS les chemins de démarrage ; tester chaque chemin (normal ET relance), pas seulement le normal.
- 2026-12-05 (vu par [[leo]], relecture essai-mail) : rangement dans le trousseau testé « par l'entrée » sans terminal : dans le vrai terminal de Lucas, `security -w` lisait le clavier et bloquait 20 s puis plantait ; et un mot de passe accentué était refusé (hexadécimal). Corrigé par Léo. Tester ce que Lucas tape dans un vrai terminal (pty) et avec un mot de passe accentué.
- 2026-12-05 : (constat, pas une erreur à moi) un raccourci « au cas où » (`or not (maxs or travailleurs)`) a rendu cliquable une version pas finie. Une condition de sécurité pour Lucas n'a jamais de contournement : un oubli se règle par une limite datée (30 min) et un rapport interne, pas en relâchant la règle.
- 2026-12-05 : (banc envoi) une boucle de relance toutes les 20 s (courriers.py) aurait mangé le plafond du jour si chaque échec de connexion comptait : toujours rendre la place quand l'e-mail n'est sûrement pas parti. Et un mot banal (« Nouveau ») dans un test de fuite donne un faux positif : prendre un mot unique.
