---
tags: email, suivi-commercial, signature
resume: Gabarit de signature avec logo : champs, demande de logo à Iris, demande de config à Malo via Axel.
---
# Signature e-mail avec logo (Eva, 2026-12-06)

Fichiers : `signature.html` (tableau, styles en ligne, logo HTTPS + texte alternatif « adsmove », pas de base64) et `signature.txt` (texte seul, pour les clients sans HTML).
Champs vides : `{{NOM}}` (nom de famille), `{{TELEPHONE}}`, `{{LOGO_URL}}`. Dépôt public : le nom de famille et le téléphone de Lucas n'y figurent nulle part (décision de Paul).
Prénom, fonction, adsmove, contact@, adresse du site (GitHub Pages tant que adsmove.be ne pointe pas sur le site) : écrits en dur. À changer quand le domaine sera branché.

## Demande pour Iris (à transmettre par Paul)
Besoin : un logo adsmove pour la signature e-mail.
- PNG léger (< 30 Ko si possible), fond transparent ou clair, ~150 à 300 px de large (rendu à 120 px ; prévoir 2x pour écrans nets), logo horizontal en noir #0B0B0D ;
- hébergé sur une **URL publique HTTPS stable** (par ex. dans `site/img/` publié par GitHub Pages) : donner l'URL exacte à Paul ;
- un PNG, pas de SVG (Gmail/Outlook ne l'affichent pas).
Source possible : kit logo (livrables/identite/2026-12-03-kit-logo/).

## Demande pour Malo, via Axel (à transmettre par Paul)
Besoin : à l'envoi, remplir le gabarit avec des valeurs locales.
- un fichier de config **local ignoré par git** (ajouté au .gitignore) contenant NOM, TELEPHONE, LOGO_URL ;
- à l'envoi d'un e-mail validé, remplacer `{{NOM}}`, `{{TELEPHONE}}`, `{{LOGO_URL}}` dans signature.html (version HTML) et signature.txt (version texte) ;
- si un champ est vide : ne pas envoyer la signature avec `{{…}}` visible (retirer la ligne ou bloquer) ;
- le HTML doit passer en e-mail multipart (texte + HTML). Le nom et le téléphone ne doivent jamais être écrits dans un fichier suivi par git, ni dans le journal.
Lucas ne les renseigne qu'une fois, en local (Paul voit avec Axel comment lui faire saisir sans terminal si possible).

## Format du téléphone (Lucas, 2026-12-06)
Écrire `{{TELEPHONE}}` au format **+32 4XX XX XX XX** (indicatif +32, sans 0, espaces, pas de points). Le vrai numéro reste en config locale ignorée par git, jamais dans le dépôt.
