---
tags: email, technique, messagerie, qg
resume: Messagerie étape 2, côté Sam : l'onglet Messagerie du QG local (liste, lecture, adresse qui a reçu, filtres, lu/non lu, interrupteur), ses garde-fous et ses tests sur faux e-mails.
---
# Messagerie, étape 2 côté Sam : l'onglet (2026-12-05)

Plan : [[plan]] §7. Routes : [[routes]] (Malo). Données : [[releve]]. Fichiers : `qg/qg.js` (bloc « Messagerie »), `qg/qg.css` (fin du fichier), `qg/index.html` (bouton `#ong-mx`).

## Ce que voit Lucas
- Un onglet **Messagerie** après « E-mails », avec une pastille rouge = e-mails non lus dans le QG (nos propres copies exclues).
- En haut : « Lecture seule · relevé HH:MM · toutes les 5 min », l'erreur de relève en rouge s'il y en a une, et un bouton **Couper la relève / Rallumer la relève** (garde-fou 8).
- Filtres : Toutes · chaque adresse qui a reçu des e-mails (nom tiré des e-mails eux-mêmes) · **À trier** à part, à droite.
- Liste : point rouge si non lu, expéditeur, date, objet, début du texte, adresse qui a reçu.
- Lecture : objet, De, **Reçu sur** (nos adresses), À, Cc, Répondre à, remarques (lu ailleurs, plus dans la boîte en ligne, trop gros), texte brut, pièces jointes (nom + taille, sans lien à l'étape 2). Ouvrir = lu ; bouton « Marquer non lu / lu ».
- Téléphone : la liste, puis l'e-mail avec une flèche retour.

## Garde-fous tenus
- **Aucun bouton Envoyer.** Le serveur de Lucas n'est jamais touché (lu = propre au QG, route `lu` de Malo).
- **Tout le contenu d'un e-mail passe par `textContent`** (fonction `mxEl`) ; le squelette du panneau (sans contenu d'e-mail) seul passe par `ouvrir()`. Le HTML de l'e-mail n'est jamais demandé (la route le retire).
- Onglet caché par défaut ; montré seulement si le QG tourne en local (`LOCAL`) **et** que `GET /api/messagerie` répond (garde-fou 4).
- Jeton en mémoire seulement (`MX.jeton`), redemandé une fois sur un 403 « jeton » (relance du QG local) (garde-fou 10).
- Rien dans `etat.json`, le journal ni le dépôt : la page lit les routes, n'écrit nulle part ailleurs.
- Mise à jour toutes les 10 s et au retour sur la page ; l'écran n'est redessiné que si la liste a changé ; défilement de la liste et du texte gardés. Pas de champ à taper dans cet onglet, pas de rechargement.

## Tests (2026-12-05) : faux e-mails seulement
`~/.adsmove-tests/bin/python livrables/technique/2026-12-05-messagerie/banc/tester_onglet.py` : copie du dépôt sans .git ni `prive`, faux `claude`, trousseau inexistant, `ADSMOVE_MESSAGERIE` = 5 faux e-mails (dont un objet et un texte piégés `<img onerror>` / `<script>`), `local.py` de la copie sur le port 4455.
Ordinateur et téléphone, **33/33 OK** : onglet + pastille, 5 e-mails, aucun bouton Envoyer, filtres (contact@ = 2, à trier = 1), « Reçu sur », piège affiché comme du texte (rien exécuté, aucune image ni script dans le panneau), HTML jamais affiché, ouvrir = lu (`qg.json`), marquer non lu, pièce jointe sans lien, retour (téléphone), couper / rallumer la relève (`reglages.json`), 0 erreur ; QG servi sans `local.py` (comme en ligne) : onglet absent. Captures : `banc/captures/`.
`python3 outils/tester_qg.py` : ordinateur et téléphone, 0 erreur, tous les scénarios OK.
**Pas testé** : le QG de Lucas en marche (son serveur local n'a pas encore les routes de Malo : 404 ; il les prend à sa prochaine relance automatique, puis l'onglet apparaît après le clic sur les flèches).

## Relecture de Léo (2026-12-05) : OK, sans correction
- Code relu : tout le contenu d'un e-mail passe par `mxEl` (`textContent`) ; le seul `ouvrir()` du bloc ne porte que le squelette. Jeton en mémoire seulement, redemandé une fois. Onglet caché si pas `LOCAL` ou pas de réponse. Pas de champ à taper, rien ne se perd ; défilement gardé.
- Banc relancé : 33/33 (ordinateur + téléphone, piège affiché en texte, en ligne = pas d'onglet) ; `tester_qg.py` OK.
