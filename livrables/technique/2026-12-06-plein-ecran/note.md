---
tags: qg, technique
resume: Plein écran des sections du QG (Sam, 2026-12-06) : E-mails, Messages, Plan prennent la page, une bande de ville 3D vivante reste à gauche sur ordinateur.
---
# Plein écran des sections du QG (Sam, 2026-12-06)

Méthode : duo Axel + Léo (Opus 5.5). Demande de Lucas : sections en plein écran comme la Messagerie, mais toujours voir la ville 3D.

## Ce qui est fait
- **Un seul mécanisme** : `ouvrir(html, conv, vaste, plein)` pose `.panneau.plein` ; `majPlein()` (observateur du panneau) pose `body.plein-ecran`.
  Utilisé par E-mails (`panneauEmails`), Messages (liste et conversation dans l'onglet Messages) et Plan. Cerveau, Tâches, Profil, Bureau : inchangés.
- **Ordinateur** : panneau de `--bande` (clamp(240px, 25vw, 460px)) jusqu'au bord droit, fond `var(--plein)` (aucune transparence).
  Le canvas 3D est réduit à la bande (+40 px sous l'arrondi) : la 3D ne calcule plus qu'environ un quart de l'écran (charge en baisse),
  et le point visé (bâtiment ou agent choisi) se retrouve naturellement au milieu de la bande. La ville reste vivante (animée, cliquable).
- **Téléphone** : tout l'écran sous la barre du haut ; la 3D, cachée, n'est plus dessinée (`pleinTel`), elle reprend à la fermeture.
- **Fermer** : la croix, ou Échap. Échap dans un champ lâche seulement le champ (le texte reste) ; un 2e Échap ferme. Rien n'est redessiné ni effacé, pas de rechargement.
- `?v=20261206a` pour qg.js et qg.css.

## Vérifié
- `banc.py` (ce dossier) : 59/59, 3D allumée, ordinateur 1440×900, petit ordinateur 1024×700, téléphone 390×844 ; captures dans `captures/`.
- `outils/tester_qg.py` : tout OK ordinateur + téléphone, 0 erreur, version e9b8eb4009 validée.
- Pas vu sur le vrai QG de Lucas avec ses vrais e-mails : le serveur local sert l'ancienne version tant que les flèches n'ont pas été cliquées. À faire à la relecture (Léo).
- **Relecture Léo (2026-12-06)** : `banc_leo_vrai_qg.py` sur le vrai QG (port 4400, vrais e-mails, nouveau qg/ servi depuis le disque) : 27/27 ordinateur + téléphone (texte gardé après Échap, Échap, réouverture ; E-mails → Tâches ; fenêtre rétrécie puis agrandie ; croix). Captures `captures/vrai-qg-*`. Aucune correction.

## Pas touché
- Colonne de gauche des e-mails (maquette de Léo). Le contenu E-mails s'étire simplement sur la nouvelle largeur.
- Petit détail visible : au-dessus du panneau, à droite de la bande (entre la barre et le panneau), le fond est noir uni au lieu du ciel (presque invisible, le ciel est noir).
