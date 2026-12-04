---
tags: agents, jade, outils
resume: Jade : mes outils, commandes qui marchent, pièges et notes préférées.
---
# Jade · Mes outils
Équipe : manager [[iris]] · bras droit (moi) · pôle identite
Mon cerveau : [[jade/moi|moi]] · [[jade/facons|façons]] · [[jade/erreurs|erreurs]] · [[jade/outils|outils]] · [[jade/recus|reçus]] · [[jade/journal|journal]]
## Mes outils
- Cerveau, dépôt de fichiers, GitHub, navigateur de test, recherche web.
- `python3 outils/construire.py` pour les parties communes du site (jamais à la main) ; `python3 outils/apercu.py site` (ou `application`, `lancement`) pour l'aperçu à donner à Lucas.
- Charte de référence : `livrables/identite/2026-12-03-charte/`. Kit logo : `livrables/identite/2026-12-03-kit-logo/`.
## Commandes qui marchent
- 2026-12-04 : annuler une partie d'un commit mélangé : `git checkout <commit>~1 -- <fichiers>` + `git rm` des fichiers créés, puis relancer construire.py et vérifier qu'il ne recrée rien.
- 2026-12-04 : Playwright sur le Mac de Lucas : pas installé dans python3.
  - `uv run --quiet --with playwright python mon_script.py` marche (navigateurs déjà dans ~/Library/Caches/ms-playwright).
  - L'appli s'ouvre sur l'accueil : passer par `#/connexion/annonceur` pour la fiche « Mot de passe oublié ».
## Pièges des outils
## Mes notes préférées
- [[identite]] : la direction artistique et les repères de la marque.
- [[fichiers-de-marque]] : l'inventaire des fichiers de marque.
- [[ton-et-interdits]] : le ton et ce qu'on ne dit pas.
- [[site]] : le site, ses pages et ses règles.
- [[application]] : l'application annonceur et conducteur.
