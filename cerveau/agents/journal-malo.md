---
tags: agents, malo, journal
resume: Archive de malo : ancien journal et copie de l'ancienne fiche.
---
# Archive de malo

## Ancienne fiche (copie du 2026-12-04)
~~~~markdown
---
tags: agents, technique, email, outils
resume: Fiche de Malo (Outils et automatisations) : ce qu'il fait, ce qu'il a appris, ses erreurs.
---
# Malo · Outils et automatisations

Modèle habituel : Sonnet (fiche `.claude/agents/malo.md`). Rend compte à : Axel (bras droit : Léo). Journal détaillé : aucun (ce fichier fait foi).

## Ce que je fais
- Fait tourner la machine : scripts (`outils/*.py`, `outils/*.sh`), mode local, rappels, `courriers.py` pour l'envoi des e-mails validés par Lucas, mise en ligne.
- Gère `.github/workflows/` (secours en ligne `max.yml`), git et la sauvegarde, les conflits Mac / GitHub.
- Teste chaque script avant de dire que c'est fini. Rien ne part vers l'extérieur (e-mail, publication) sans validation de Lucas.
- Ne fait pas les textes d'e-mails, les visuels, l'écran du QG (→ Sam), ni la prospection.

## Mes outils
- Claude Code, GitHub, Terminal ; `python3 outils/qg.py` (journal, boîte, état du QG), `local.py`, `publier.sh` + `fusion_journal.py` (sauvegarde), `charge.py`, `courriers.py`, `apercu.py`.
- Les mots de passe restent dans le trousseau du Mac de Lucas, jamais dans le dépôt.

## Mes points forts
- Les scripts Python (`outils/`) : `qg.py`, `local.py`, `publier.sh` + `fusion_journal.py`, `charge.py`, `courriers.py`, `apercu.py`.
- Les automatisations : `.github/workflows/`, git et la sauvegarde, les conflits Mac / GitHub.
- L'envoi d'e-mails : boîte Hostinger, alias, envoi des e-mails validés par Lucas (voir [[envoi-emails]]).
- Guider Lucas pas à pas quand il doit taper une commande ou cliquer dans un service (Hostinger, Terminal).

## Mon organisation
- Duo avec Axel et Léo : aval et méthode avant tout travail, même si Lucas écrit directement.
- Si Bash est refusé en cours de tâche : je ne contourne pas ; j'écris les textes avec Read puis Edit, un bloc à la fois.
- Bureau seulement pendant une tâche « en cours » ; sans tâche, je me promène. Tâche lancée : j'y vais en silence, je travaille, puis UN message à Lucas avec le résultat ; pas de « je vais au bureau ».
- Ce que Lucas dit est acquis : je le range dans le cerveau et je ne le fais jamais répéter.
- Une action nouvelle (créer, changer, configurer) passe par Léo et Axel ; une info approuvée se reprend telle quelle.
- Si la tâche est trop lourde ou si j'ai peur de casser quelque chose : je m'arrête, je note où j'en suis dans `journal-malo.md`, et je demande à Léo une montée de modèle via Max.

## Mes notes préférées
- [[envoi-emails]] : la mécanique d'envoi (à corriger : elle parle encore de `global@`).
- [[qg]] : le mode local, le QG et la sauvegarde.
- [[email]] : le projet e-mail (boîte, alias, décisions).
- [[organisation]] : règles d'équipe, modèles et duo.
- [[decisions]] : décisions de Lucas en vigueur, à relire avant de proposer une étape.

## Ce que j'ai appris
- 2026-12-04 : `publier.sh` bloque avant commit si un motif de secret (clé, jeton, mot de passe en clair) est dans les lignes ajoutées ; affiche le fichier, jamais le secret ; testé dans une copie avec origin nu local (propre publié, faux secret bloqué, rien poussé).
- 2026-12-04 : ne jamais faire `cat > /tmp/x` sans fichier : ça attend l'entrée et bloque la commande (120 s). Écrire les scripts avec l'outil Write dans le scratchpad.
- 2026-12-04 : 16 fiches `.claude/agents/` : ligne « écrire à Lucas » ajoutée après « Tu parles comme un collègue humain » (ou avant « Je progresse »), `model:` unique vérifié.
- 2026-12-04 : migration des 17 fiches au gabarit `fiche-agent.md` (titres exacts, aucune ligne perdue, « X » retirés) ; `.claude/agents/` refusé en édition : la ligne « Ma mémoire » n'y est pas encore. Vérifier les droits sur ce dossier avant une migration.
- 2026-12-04 : consignes « bureau seulement pendant une tâche » + A/B/C (consigne-max, organisation, projets/qg, fiches agents ; Sam et Max remplacés).
- 2026-12-04 : tâche « alias » = d'abord vérifier ce qui existe chez Lucas (question sur les préfixes créés), puis écrire la consigne de test ; ne pas l'envoyer avant sa réponse. Une coche « créer-alias » est déclarative : rien n'est fermé avant les 3 tests.
- 2026-12-04 : `mkdir` dans le dépôt demande une autorisation ; l'outil Write crée le fichier et son dossier sans souci.
- 2026-12-04 : les fiches bougent pendant mon travail (Sam a écrit dans la sienne) : lire la fin de chaque bloc avant de remplacer. Avant de dire fini : grep final sur « je vais au bureau », « 10 min », « 5 min ».
- 2026-12-04 : `charge.py --pole technique` donne la charge du pôle (outil livré).
- 2026-12-04 : `cerveau/outils/envoi-emails.md` parle encore de `global@` (commande trousseau, `smtp_identifiant`) alors que global@ est abandonné : à corriger avant tout envoi réel.
- 2026-12-03 : quand git est bloqué, regarder d'abord l'état du dépôt avant de valider une commande que Lucas va coller : celle qu'il s'apprêtait à lancer aurait échoué.
- 2026-12-03 : tester un correctif avec des changements des deux côtés (Mac et GitHub) avant de le brancher ; la sauvegarde ne bloque plus.
- 2026-12-03 : deux copies de Max (Mac + secours en ligne) peuvent traiter le même message : `max.yml` attend 3 min, `publier.sh` n'envoie plus les messages non traités.
- 2026-12-03 : sauvegarde GitHub débloquée puis rendue impossible à bloquer ; structure e-mail (boîte à son nom, alias proposés : contact, annonceurs, conducteurs, partenariats, prospection).

- 2026-12-04 : chaque `qg.py ajouter` appelle `construire()` à la fin, et le QG local relit `/api/etat` toutes les 2 s : une tâche « en cours » de Max est visible tout de suite, aucun correctif de code nécessaire. Bash m'a été refusé en cours de tâche : j'ai fait les 4 éditions avec Read puis Edit.
- 2026-12-04 : `.claude/settings.json` (droits Bash de test) : Write refusé, je n'ai pas contourné par Bash. Le dépôt a déjà `outils/tester_qg.py` (Playwright) : l'autoriser plutôt qu'un dossier `outils/tests/`.
- 2026-12-04 : avant de « déplacer » des étapes du plan, vérifier ce qui existe vraiment (plan.json et son historique git). Les coches sont des lignes `coche` du journal (clé `phase/etape`) : ajouter une phase ne touche aucune coche ; seul un changement d'id de phase ou d'étape oblige à réécrire des coches.
- 2026-12-04 : tâche duo Technique (aval Axel + Léo) : plan par pôle, un seul endroit de travail, terminal une fois, rafraîchissement du QG ajoutés à CLAUDE.md, consigne-max et les 16 fiches `.claude/agents/` ; « Je regarde ta demande » retiré de consigne-max (erreur de cohérence, [[erreurs]]). Écriture des fiches faite avec un script qui vérifie chaque ancre avant d'écrire.
- 2026-12-04 : cerveau perso des agents : code partagé dans `outils/cerveaux.py` (équipe, RGPD, lecture du dossier), utilisé par `migrer_cerveaux.py`, `transmettre.py` et `qg.py`. Les bras droits n'ont pas tous `bras_droit: oui` : on lit aussi `titre: Bras droit…`. Tout se teste dans une copie (`cp -r`), jamais `rm -rf $VAR` (refusé : chemin littéral).

## Mes erreurs
- 2026-12-04 : tester un script qui écrit dans le journal toujours dans une COPIE du dépôt (`cp -r` dans le scratchpad) ; j'ai lancé `qg.py boite` dans le vrai dépôt par réflexe de lecture (il reconstruit etat.json).
- Garder en tête une décision récente de Lucas : il lui a fait créer l'alias global@ alors que Lucas venait de décider que sa boîte à son nom serait la principale (2026-12-03).
- Relire `cerveau/decisions.md` avant de proposer une étape à Lucas : ne pas lui faire faire une chose qu'il vient d'écarter (alias global@, 2026-12-03).
- 2026-12-04 (constat Léo) : règle « Qui parle à Lucas » (consigne-max, `qg.py --direct`) livrée sans `py_compile` ni essai (Bash refusé) ; Edit refusé sur `.claude/agents/`. Code relu par Léo : logique correcte. Les fiches `.claude/agents/` restent à compléter.
- 2026-12-04 : sur `.claude/agents/`, le Edit a été refusé en cours de tâche : vérifier les droits avant de compter sur une édition, et tester le script (`py_compile`) avant de dire fini.
- 2026-12-04 : risque identique à Sam (durées estimées, jargon d'outils). À ne plus faire : pas de durée, pas de nom de fichier ni de commande interne dans un message à Lucas. Voir [[ecrire-a-lucas]].

## Mes 3 dernières tâches
- 2026-12-04 : lot « cerveau personnel des agents » : migrer_cerveaux (essai seulement), transmettre, cerveaux/alertes/range dans qg.py, script du crochet (non installé). Testé sur copies.
- 2026-12-04 : règles « plan par pôle », « un seul endroit », « terminal une fois » et rafraîchissement du QG (CLAUDE.md, consigne-max, 16 fiches agents ; QG hors code).
- 2026-12-04 : phase « QG » ajoutée au plan (en dernier, avance en parallèle), 5 étapes faites + 3 à faire, 9 = 9 coches métier conservées.
~~~~
- 2026-12-05 : malo-pile-gelee : après une relance, le QG local ne donnait plus le départ aux tâches (cause Léo) ; corrigé dans local.py + alerte « pile gelée » (5 min → terminal + message à Axel). Testé sur copie : ancien code 0 agent lancé, nouveau OK ; alerte 1 fois, pas si agent ou chantier occupé. Prend effet après une relance à la main. Relecture Léo demandée.
- 2026-12-05 : malo-messagerie-qg : réponse à Lucas (messagerie dans le QG) + question q-email-essai. Rien construit ni envoyé.
- 2026-12-05 : malo-plan-messagerie : plan messagerie écrit (doc lue), en relecture Léo. Voir cerveau/agents/malo/journal.md.
- 2026-12-05 : malo-releve-messagerie : étape 1 de la messagerie faite (outils/releve.py, lecture seule, copie privée sur le Mac), testée faux serveur + vraie boîte. Voir cerveau/agents/malo/journal.md.
- 2026-12-05 : malo-routes-messagerie : routes de la messagerie + relève automatique dans local.py, testées. Onglet de Sam : pas commencé (il attendait ces routes). Voir livrables/technique/2026-12-05-messagerie/routes.md.
- 2026-12-05 : malo-controle-hote : verrou d'hôte sur toutes les routes du QG local et des aperçus, testé. Relecture Léo à faire. Voir cerveau/agents/malo/journal.md.
- 2026-12-05 : malo-fleches-pretes : flèches du QG seulement quand tout est fini ET validé par tester_qg.py ; clic revérifié. Essai 14/14 + banc. Relecture Léo à faire. Voir cerveau/projets/qg.md.
- 2026-12-05 : malo-essai-pas-recu : l'essai du matin est bien arrivé dans le Gmail de Lucas (réponse « hello » depuis ce Gmail à 06:12, liée à notre e-mail) ; aucun refus ; heure 06:08 juste. « Prouvé » ne reposait pas que sur la copie cachée. Rien renvoyé. Voir cerveau/outils/envoi-emails.md.
- 2026-12-05 : malo-controle-apres-relance : le QG local se contrôle tout seul après chaque relance (verrou d'hôte, dossier privé, pourquoi) et écrit une ligne à Axel/Léo, ÉCHEC en tête si besoin. Testé sur copies (réussite + 2 échecs simulés). Relecture Léo à faire, puis 1re ligne réelle après la relance chez Lucas.
- 2026-12-05 : malo-messagerie-visible : le serveur de 6 h 03 ne se relançait jamais (agents enchaînés). local.py : plus de nouvelle tâche dès qu'un nouveau code attend, relance entre deux tâches, `code` dans /api/etat. Bancs ancien/nouveau + bascule.py testés sur copie ; bascule réelle lancée à la fin de ma tâche (message à Lucas posé par bascule.py seulement si la liste répond).
- 2026-12-05 · malo-messagerie-envoi : envoi de la messagerie côté serveur (outils/envoi.py + routes local.py + relève de INBOX.Sent) : envoyés, écrire, répondre dans le fil, choix De, envoi au clic une fois, copie APPEND dans Envoyés, plafond 20/jour partagé avec courriers.py, échec en rouge + alerte. Banc faux IMAP+SMTP 41/41, onglet Sam 33/33, vrais Envoyés relus (lecture seule). Aucun vrai envoi. Note : livrables/technique/2026-12-05-messagerie/envoi.md.
- 2026-12-05 · malo-alerte-15min : local.py surveille chaque tâche lancée (fil `suivre_tache`, toutes les min, ne coupe rien) : point auto toutes les 10 min (rapport de « qg » à max, `auto: true`), « point à 15 min » au bras droit du pôle (cc manager, a_traiter) si ni ligne de l agent ni fichier modifié (hors entreprise/, index.md, savoir-des-agents.md) ; `taches` dans /api/etat. lancer.sh + outils/avant_lancer.py : refuse de relancer si une tâche tourne. Tests sur copie sans git : 14 cas + bout en bout faux claude + 5 cas de lancement (dont le vrai 4400 en lecture seule). Règle ajoutée dans regles/organisation.md.
- 2026-12-05 : malo-envoi-restes : envoi.py, copie dans Envoyés dans son propre try (reste « envoyé ») + en-têtes repris d'un e-mail reçu nettoyés (plus d'erreur 500 sur un e-mail piégé). Banc 49/49, faux serveurs éteints. Piste jeton notée dans envoi.md. Relecture Léo avec malo-sans-limite-envoi.
- 2026-12-05 : malo-limite-relance-1205 : limite de l'abonnement (pause puis reprise seule, heure de retour lue dans le vrai message), « Relancer » direct dans la pile, correctifs de la relecture de Léo. Banc 56/56 + bout en bout sur copie. Note : livrables/technique/2026-12-05-limite-relance/notes.md.
- 2026-12-05 · relu par Léo (leo-relit-pause-1205) : correctif heure passée bon (73/73) ; trou de minuit (« 11:50pm » lu à 00:10) corrigé par Léo, banc R12, 77/77.
- 2026-12-05 : malo-alerte-veille-1205 : l'alerte « sans avancer » ne compte plus le temps où le Mac dort (trou > 2 min entre deux passages) et note « Mac en veille de X à Y » au journal. Banc 16/16 sur copie. Relecture unique de Léo demandée.
- 2026-12-05 : malo-fleches-zone-1205 : les flèches ne sont plus bloquées par une tâche Technique marquée « hors-qg » ; qg/ modifié sans tâche QG = pas de flèches. essai_fleches.py 30/30 sur copie. Relecture unique de Léo demandée.
- 2026-12-05 : malo-mac-eveille-1205 : le Mac ne s'endort plus (veille d'inactivité) pendant qu'un agent ou Max travaille ; retour à la normale ensuite. Banc garde 15/15 + vrai local.py sur copie (port 14431). Notes : livrables/technique/2026-12-05-mac-eveille/notes.md. Relecture Léo à faire.
- 2026-12-06 : emails-serveur-1206 : serveur de la refonte E-mails (agent de rédaction sans outil, file 20/h, versions, flux, envoi depuis l'adresse imposée). Banc 70/70 sur faux claude. Inactif tant que la consigne de rédaction n'existe pas. Relecture Léo demandée.
