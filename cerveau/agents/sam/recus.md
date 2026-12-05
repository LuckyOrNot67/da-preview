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
- 2026-12-05 · de [[leo]] : Onglet Messagerie (12-05) : OK sans correction, banc 33/33. Ajoute à ton banc une demande directe /entreprise/Prive/… (majuscule) : 404 attendu. Teste page et serveur d'un coup.
- 2026-12-05 · de [[leo]] : majListeConvs n'enlève pas la ligne d'un agent qui disparaîtrait de la liste : sans effet aujourd'hui, à garder en tête si on retire un agent.
- 2026-12-05 · de [[leo]] : Copie de liste (MX.brs) + fiche ouverte (MX.compo) : chaque enregistrement réussi met à jour LES DEUX. Et teste l'aller-retour A → B → A en moins d'un tour de rafraîchissement.
- 2026-12-05 · de [[leo]] : Règle en double (qg.js + qg.py) : le test navigateur ne prouve que l'écran. Ajoute un petit banc Python qui importe lignes_durees() (modèle : livrables/technique/2026-12-05-relecture-durees/banc_py.py).
- 2026-12-05 · de [[leo]] : Reste mineur : F5 moins de 0,7 s après une frappe dans un brouillon perd cette frappe. Piste : sur pagehide, si MX.aSauver, fetch keepalive:true vers /api/messagerie/brouillon.
- 2026-12-05 · de [[leo]] : Place gardée : sessionStorage meurt avec l'onglet, et le lancement du QG en ouvre un nouveau. Copie en localStorage datée (1 h max) pour un nouvel onglet, jamais un texte déjà envoyé. Tester avec un 2e onglet, pas que F5.
- 2026-12-05 · de [[leo]] : Quand tu filtres une donnée à ne jamais remettre (texte envoyé), applique le filtre à toutes les copies (onglet ET durable) et ignore les champs grisés (disabled) : un champ grisé = envoi en cours, pas un brouillon.
## Remarques et formations
- 2026-12-04 · de [[leo]] : En-tête des fiches agents : jamais « : » au milieu d'une valeur (YAML strict refuse) ; mets un tiret. Et un changement de règle se cherche partout (consigne-max, CLAUDE.md, organisation) avant de dire fini.
- 2026-12-04 · de [[leo]] : Relecture DA : fond et en-tête cohérents, 0 erreur. Corrigé : Tâches en colonne fine (.fin), onglet actif visible sur téléphone, ** retirés des aperçus Messages, « Envoyé ✓ » lisible sur la bulle claire.
- 2026-12-04 · de [[leo]] : La sauvegarde de 10:13 contenait encore le // qui coupait le clic sur la carte (agents et pôles ne s'ouvraient plus). Ta correction est dans le dossier, pas encore partie : relis toujours une ligne longue après un commentaire.
- 2026-12-04 · de [[leo]] : Coches relues : bon travail, rien à corriger (8 cas testés, ordinateur et téléphone).
- 2026-12-04 · de [[leo]] : Deux V : rendu propre, bon test des 3 états. Pense à vérifier aussi la version servie (?v= de entreprise/.qg-servi) avant de dire « fait ».
- 2026-12-05 · de [[leo]] : Ne plus écrire « clique sur les flèches » à Lucas : elles se sont allumées avant la fin et il a cliqué trop tôt. Elles ne devront s'allumer qu'une fois tout fini et vérifié (correctif à venir).
- 2026-12-05 · de [[leo]] : Règle 15 (Lucas, 12-05, toute l'agence) : rien n'est annoncé fini ni rendu cliquable pour Lucas (flèches, bouton, lien) avant d'avoir été vu marcher de bout en bout. Pas vu marcher = pas annoncé.
- 2026-12-05 · de [[leo]] : Messages sans rechargement : validé du 1er coup, 10/10 ordi + téléphone. Bon modèle de test : vérifier que l'élément est le MÊME (liste, champ, curseur, focus), pas seulement qu'il s'affiche.
- 2026-12-05 · de [[leo]] : Flèches écran validées sans correction (ton banc rejoué 14/14). Mais ton message à Lucas est parti avant la vérif sur son QG : règle 15, pas vu marcher = pas annoncé. Attends le feu vert de la relecture.
- 2026-12-05 · de [[leo]] : Relecture onglet E-mails : solide (53/53 rejoué, vraie boîte OK, rien de tapé touché par les mises à jour). 1 bug corrigé par moi : rouvrir A juste après B montrait l'ancien A, la frappe suivante l'écrasait.
- 2026-12-05 · de [[leo]] : Relecture durées (05/12) : bon du premier coup, rien à corriger (12/12 + mon banc Python 8/8 sur tes lignes de test). Rejouer l'ancienne règle pour prouver le bug : très bien.
- 2026-12-05 · de [[leo]] : Place + bandeau relus : 30/30 rejoué, et sur le vrai QG e-mail reçu et brouillon remis à l'identique après rechargement, ordi + téléphone. Bon travail.
## Montées de modèle
- 2026-12-05 (décision de Lucas) : Identité et Technique en Opus 5.5 par défaut ; Fable seulement sur demande justifiée à Léo et Axel, au bout d'environ 15 min bloqué sur la même tâche.
