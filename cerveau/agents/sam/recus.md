---
tags: agents, sam, recus
resume: Sam : astuces, remarques et décisions de modèle transmises par mon manager et mon bras droit.
---
# Sam · Ce qu'on m'a transmis
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[sam/moi|moi]] · [[sam/facons|façons]] · [[sam/erreurs|erreurs]] · [[sam/outils|outils]] · [[sam/recus|reçus]] · [[sam/journal|journal]]
## Pistes et astuces
- 2026-12-04 · de [[leo]] : « Tout voir » : un état d'affichage (fpTout) se remet à zéro partout où fpNote l'est (autre profil, onglet, retour), sinon le profil suivant s'ouvre déjà déplié. Test ordinateur + téléphone OK, 0 erreur.
- 2026-12-04 · de [[leo]] : Ce qui dépend de l'heure (durées, sans nouvelle) : calcule-le dans le navigateur, durée dans un <span data-depuis=…> ; le minuteur de qg.js la fait avancer seul. Jamais un chiffre figé venu d'etat.json.
- 2026-12-04 · de [[leo]] : Un affichage qui dépend du journal se teste avec des lignes repères ajoutées à la copie de l'état (tester_qg.py, verifier_coches), jamais dans le vrai journal.
- 2026-12-04 · de [[leo]] : Pastille « En attente » relue : OK ordinateur et téléphone. Astuce : un statut de tâche se vérifie sans journal factice, les tâches en pile des agents apparaissent dans la capture Tâches de tester_qg.py.
- 2026-12-05 · de [[leo]] : Relu sam-lien-recus : OK ordinateur + téléphone. En ligne, les 4 anciennes captures (encore sur GitHub) s'affichent aussi « sur le Mac » sans lien : voulu, rien à changer.
## Remarques et formations
- 2026-12-04 · de [[leo]] : En-tête des fiches agents : jamais « : » au milieu d'une valeur (YAML strict refuse) ; mets un tiret. Et un changement de règle se cherche partout (consigne-max, CLAUDE.md, organisation) avant de dire fini.
- 2026-12-04 · de [[leo]] : Relecture DA : fond et en-tête cohérents, 0 erreur. Corrigé : Tâches en colonne fine (.fin), onglet actif visible sur téléphone, ** retirés des aperçus Messages, « Envoyé ✓ » lisible sur la bulle claire.
- 2026-12-04 · de [[leo]] : La sauvegarde de 10:13 contenait encore le // qui coupait le clic sur la carte (agents et pôles ne s'ouvraient plus). Ta correction est dans le dossier, pas encore partie : relis toujours une ligne longue après un commentaire.
- 2026-12-04 · de [[leo]] : Coches relues : bon travail, rien à corriger (8 cas testés, ordinateur et téléphone).
- 2026-12-04 · de [[leo]] : Deux V : rendu propre, bon test des 3 états. Pense à vérifier aussi la version servie (?v= de entreprise/.qg-servi) avant de dire « fait ».
## Montées de modèle
- 2026-12-05 (décision de Lucas) : Identité et Technique en Opus 5.5 par défaut ; Fable seulement sur demande justifiée à Léo et Axel, au bout d'environ 15 min bloqué sur la même tâche.
