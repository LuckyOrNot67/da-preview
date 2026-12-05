---
tags: email, technique, messagerie, qg
resume: Onglet E-mails réuni (Sam, 2026-12-05) : Reçus, Envoyés, Brouillons, À valider + Écrire et Répondre, branchés sur les routes de Malo ; bancs et limites.
---
# Onglet E-mails réuni (Sam, 2026-12-05)

Demande de Lucas (2026-12-05, 08:49) : « voir les e-mails reçus, envoyés, envoyer des e-mails… rien n'est bon ». Constat du duo [[axel]] + [[leo]] : deux onglets confondus (« E-mails » à valider et « Messagerie » cachée), envoyés / écrire / répondre pas construits.
Routes côté serveur : [[envoi]] (Malo). Lecture : [[routes]], [[releve]]. Plan : [[plan]].

## Ce que Lucas voit
- **Un seul onglet « E-mails »** (l'onglet « Messagerie » n'existe plus). Pastille = e-mails reçus non lus + e-mails des agents à valider.
- Sous-parties : **Reçus** (filtres par adresse, lecture, marquer lu/non lu, couper la relève) · **Envoyés** (copie du dossier Envoyés de la boîte + ce qui vient de partir du QG ; compteur du jour, sans limite affichée (Lucas, 12-05 : pas de limite par jour ; le plafond du serveur est à retirer par Malo) ; couper/rallumer l'envoi) · **Brouillons** · **À valider** (e-mails préparés par les agents, comme avant).
- **Écrire** (en haut à droite) et **Répondre** (en haut d'un e-mail reçu, même fil, De / À / « Re: » pré-remplis). Choix de l'adresse « De » (4 adresses + la nominative).
- Brouillon enregistré pendant la frappe (rien ne se perd, même si le panneau se ferme). **Envoyer = deux appuis** (« Sûr ? Appuie encore »), comme « OK, envoie ». Refus (adresse mal écrite, plafond, envoi coupé…) : phrase en rouge, le texte reste. Après l'envoi : on passe sur Envoyés.
- En ligne (sans le Mac) : seulement « À valider ».

## Fichiers
`qg/qg.js` (section « E-mails »), `qg/qg.css` (fin : `.em-*`), `qg/index.html` (onglet Messagerie retiré, versions montées), `qg/dictee.js` (`data-lignes` : Entrée = nouvelle ligne et taille gardée dans l'écran d'écriture).

## Tests
- `~/.adsmove-tests/bin/python livrables/technique/2026-12-05-messagerie/banc/tester_emails.py` : **53/53** (faux serveurs de Malo, ordinateur + téléphone, en ligne) : réponse pré-remplie, Entrée = ligne, un seul micro, brouillon enregistré, mises à jour auto sans toucher au champ tapé (même élément, focus gardé), 1 appui = rien, 2 appuis = un envoi dans le fil, Envoyés, adresse mal écrite = rouge + rien parti + texte gardé, envoi depuis info.annonceur@, brouillon gardé / rouvert / supprimé, À valider, 0 erreur.
- `tester_onglet.py` (Reçus : pièges HTML, filtres, lu/non lu, relève) adapté : **33/33**. `outils/tester_qg.py` : OK.
- Vraie boîte, **lecture seule** sur le QG de Lucas (nouvel écran injecté, aucun e-mail ouvert, aucun POST) : 12 reçus, 5 envoyés, 0 erreur, ordinateur + téléphone. Captures effacées (vraies adresses).
- **Pas testé** : un vrai envoi (le premier sera celui de Lucas, au clic).

## Pièges notés
- `dictee.js` : Entrée envoie le formulaire de TOUTE zone de texte et un micro s'ajoute à chaque champ texte. Écran d'écriture : `data-lignes` sur le formulaire, `data-micro="1"` posé sur les champs avant l'ajout.
- Un champ qui disparaît (après envoi / suppression) peut encore lancer « change » : la sauvegarde ne vise que le brouillon ouvert (`MX.compo`), sinon 409/404.

## Relecture Léo (2026-12-05)
- Bancs rejoués : `tester_emails.py` 53/53, `tester_onglet.py` OK, `outils/tester_qg.py` OK (ordinateur + téléphone).
- **Bug trouvé et corrigé** (`qg/qg.js`, `compoSauver`, ?v=20261205q) : ouvrir un brouillon A, taper, ouvrir B puis rouvrir A avant le tour de 10 s montrait l'ancien A (champ vide) ; la frappe suivante aurait écrasé le texte. La liste `MX.brs` garde maintenant la version enregistrée. Banc : `banc/tester_brouillons_leo.py` (échoue sur l'ancien code, 4/4 après).
- Petit plus : un clic sur les flèches enregistre d'abord la dernière frappe d'un e-mail en cours (`await compoSauver()` avant le rechargement).
- Vrai QG (port 4400), lecture seule (`banc/regarder_vrai_qg_leo.py` : tout POST bloqué, aucun e-mail ouvert, aucune capture) : 4 parties, 12 reçus, 5 envoyés, Écrire visible, 0 erreur, ordinateur + téléphone.
- Restes connus : plafond de 20 envois par jour encore actif côté serveur (Lucas n'en veut pas, Malo) ; le titre d'un brouillon dans la liste se met à jour au tour suivant (10 s), sans perte.
