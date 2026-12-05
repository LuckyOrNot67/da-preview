---
tags: agents, malo, journal
resume: Malo : mes 3 dernières tâches et mon journal.
---
# Malo · Mon journal
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[malo/moi|moi]] · [[malo/facons|façons]] · [[malo/erreurs|erreurs]] · [[malo/outils|outils]] · [[malo/recus|reçus]] · [[malo/journal|journal]]
## Mes 3 dernières tâches
- 2026-12-05 : malo-alerte-pile (relecture Léo) : l'alerte « pile gelée » suit la même règle que le départ des tâches (une seule boucle partagée) et se tait pendant la reprise du démarrage ; 12 cas testés sur copie, vrai journal intact.
- 2026-12-05 : malo-suite-email (duo Axel + Léo) : réponse à Lucas sur la suite des e-mails (Gmail écarté, idée « e-mails dans le QG » après essai), question q-email-qg, tests 3 et réception des 3 autres alias demandés. Rien construit ni envoyé.
- 2026-12-05 : malo-recus-prives (décision du duo) : fichiers reçus ignorés par git, contrôle des questions de `qg.py` corrigé (ouvertes seulement, fermeture par l'auteur), règle dans [[qg]]. Testé sur copie.
- 2026-12-05 : étape 2 « cerveau qui s'enrichit » (contrat §11 A-F, aval Axel) : plafond de 40 lignes retiré, 280 car. = conseil, tag [global:…] + note générée savoir-des-agents, `qg.py chercher`, champs etat.json, alerte « ligne datée disparue » ; testé dans une copie.
- 2026-12-05 : lot « À ranger + reprise » (contrat §10, option B) : aRangerListe, bouton ranger, reprise au démarrage. Testé sur copies (1 reprise, 2e = raté, vieille tâche, max 3, état relu).
- 2026-12-04 : annulation de la suite des alias (coche par erreur) : q-alias et alias-contact rouvertes, q-alias-crees annulée, email.md, decisions, règles d'Axel, Léo et moi corrigées (« sauf coche par erreur »). Rien envoyé à Lucas.
- 2026-12-04 : suite des alias (duo Technique) : coche « créer-alias » gardée, questions fermées. ANNULÉ ensuite : la coche était une erreur de Lucas (voir ligne du dessus).
## Journal
- 2026-12-04 : règles « plan par pôle », « un seul endroit », « terminal une fois » et rafraîchissement du QG (CLAUDE.md, consigne-max, 16 fiches agents ; QG hors code).
- 2026-12-04 : phase « QG » ajoutée au plan (en dernier, avance en parallèle), 5 étapes faites + 3 à faire, 9 = 9 coches métier conservées.
## À trier
- 2026-12-04 : icône de nouvelle version débloquée : `technique_au_travail` ignore les tâches en attente et les « en cours » sans ligne au journal depuis 30 min (7 cas testés) ; `tester_qg.py` affiche la version servie à Lucas (test : tout OK). Le QG local se relance seul avec ce code. Non commité (consigne).
- 2026-12-05 : modèles par pôle, partie 2 : reprise après coupure suit le modèle de la fiche de l'agent ; identifiant `claude-opus-5-5` vérifié sur le CLI. Non commité (consigne).
- 2026-12-04 : `publier.sh` : `construire` muet avant le pull, ATTENTION visibles après le pull et avant « Échec ». Testé à blanc (faux distant + clone) : périmé masqué, à jour affiché, secret bloque (code 2). Non commité (consigne).
- 2026-12-04 : `tester_qg.py` passé sur un serveur multi-connexions (fin des RESET sur le Mac). Testé : code 0, aucun RESET. Non commité (consigne).
- 2026-12-04 : « relance après mise à jour » : `lancer.sh` met à jour avant de lancer Python ; `local.py` se relance seul (execve) si son code change, quand personne ne travaille. Testé sur copie avec faux claude : 5 tâches parties, pas de relance pendant un agent, code cassé refusé (message à Axel), aperçu gardé, même processus. Non commité (consigne). Relecture Léo demandée.
- 2026-12-04 : liste des alias + limites Hostinger lues sur les pages officielles (5/10/30 selon forfait, suppression libère la place, envoi depuis alias documenté seulement dans le webmail). Brouillon pour Léo, rien envoyé à Lucas.
- 2026-12-05 : tests des alias lancés : q-alias-4-crees fermée, consigne mise à jour (4 alias, contact@ d'abord), test 1 seul envoyé à Lucas. À relire par Léo. Rien coché.
- 2026-12-05 : essai 2 des alias : capture avec l'adresse nominative mise à l'abri (entreprise/prive/, .gitignore), 4 anciennes captures vérifiées (rien de perso), essai 2 donné à Lucas, proposition durable remontée à Axel. Rien coché.
- 2026-12-05 : malo-recus-prives : `entreprise/recus/*` ignoré par git (4 captures suivies gardées), `qg.py` : contrôle des questions limité aux ouvertes + fermeture par l'auteur seul (8 cas testés sur copie), règle notée dans [[qg]]. Limite signalée : en ligne, le QG envoie encore le fichier sur GitHub (Sam).
- 2026-12-05 : malo-pile-gelee : après une relance, le QG local ne donnait plus le départ aux tâches (cause Léo) ; corrigé dans local.py + alerte « pile gelée » (5 min → terminal + message à Axel). Testé sur copie : ancien code 0 agent lancé, nouveau OK ; alerte 1 fois, pas si agent ou chantier occupé. Prend effet après une relance à la main. Relecture Léo demandée.
- 2026-12-05 : malo-messagerie-qg : réponse à Lucas (messagerie dans le QG) + question q-email-essai. Rien construit ni envoyé.
- 2026-12-05 : relu par Léo (malo-pile-gelee) : correction validée ; faux positif de l'alerte quand un chantier est réservé par une tâche plus ancienne en attente (à corriger, voir recus).
- 2026-12-05 : malo-alerte-pile : `parcourir_piles()` partagé par servir_piles et alerte_pile_gelee (réservation des chantiers par les tâches plus anciennes) ; alerte muette si reprise en cours, attente comptée depuis la fin de la reprise ; bug « départ jamais donné » toujours détecté. Prend effet à la prochaine relance du QG.
- 2026-12-05 : malo-essai-mail : identifiant d'envoi dans le trousseau (compte), e-mails dans entreprise/prive/courriers, etat.json publié sans e-mails (local.py les sert au QG du Mac), ids sans adresse, `outils/essai_mail.py` (une commande pour Lucas). Testé sur copie + faux serveur + trousseau d'essai. Relecture Léo demandée avant d'envoyer la commande à Lucas.
- 2026-12-05 : malo-essai-mail-message : message de l'essai d'e-mail envoyé à Lucas (validé par Léo, retouche « QG sur ton Mac » reprise). J'attends son retour : reçu ? expéditeur contact@ ?
