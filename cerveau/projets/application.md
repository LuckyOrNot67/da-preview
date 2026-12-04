---
tags: web, application, identite
resume: L'application annonceur / conducteur (démo).
---
# Application

Aperçu : https://luckyornot67.github.io/da-preview/site/application/ — démo sans serveur, données fictives.
Deux accès : annonceur (campagnes, voitures, kilomètres, bilans) et conducteur (campagne, relevés, gains, missions).
Reste : serveur pour les comptes, montants des missions conducteur (« X »). Voir A_COMPLETER.md.
Icône iPhone et fiche d'installation (2026-12-04) : l'appli reprend les icônes du site (logo approuvé, `site/img/icones/`) et a sa propre fiche `site/application/manifest.webmanifest` (plein écran).
Coordonnées d'adsmove dans l'appli (e-mail, téléphone) : lues dans `outils/entreprise.json` via `site/application/entreprise.js`, refait par `python3 outils/construire.py` ; vide = « X », jamais inventé ; la ligne reste affichée même vide (décision courante de Jade, 2026-12-04, à confirmer par Iris).

Voir : [[identite]] · [[conducteurs]]
