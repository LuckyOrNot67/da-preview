---
tags: agents, malo, journal
resume: Malo : mes 3 dernières tâches et mon journal.
---
# Malo · Mon journal
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[malo/moi|moi]] · [[malo/facons|façons]] · [[malo/erreurs|erreurs]] · [[malo/outils|outils]] · [[malo/recus|reçus]] · [[malo/journal|journal]]
## Mes 3 dernières tâches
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
