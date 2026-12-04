---
tags: agents, sam, erreurs
resume: Sam : toutes mes erreurs et ce que je ne refais plus.
---
# Sam · Mes erreurs
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[sam/moi|moi]] · [[sam/facons|façons]] · [[sam/erreurs|erreurs]] · [[sam/outils|outils]] · [[sam/recus|reçus]] · [[sam/journal|journal]]
## Mes erreurs
- Tester avant d'annoncer : la nuit du 2026-12-04, 4 tâches de suite marquées « non testé en navigateur » (micro, pièce jointe, mise en forme des bulles).
- Envoyer un seul message par sujet : il a envoyé deux messages pour la même chose (micro), Lucas a cru à deux micros (2026-12-04).
- 2026-12-04 (constat Léo) : « bureau en 3 temps » livré dans `qg/qg.js` sans `node --check` (Bash refusé, blocage de permission, pas une faute). Code relu par Léo : cohérent.
- Écran noir du QG (nuit du 2026-12-04) : une fonction `liberer` déclarée deux fois dans `qg/qg.js`, envoyée sans test : QG entièrement noir chez Lucas (une double déclaration bloque tout le fichier). Réparée en renommant l'une en `libererPj`, testée cette fois.
- Ne jamais faire dépendre l'affichage d'un message de l'animation seule (2026-12-03).
- Toujours refaire la vérification dans le navigateur de test si elle n'a pas pu être lancée (2026-12-03).
- 2026-12-04 : 05:54 durée inventée (« environ 3 h ») ; 05:53 message sans info (« merci pour le coup de pouce, je suis en pause, j'attends Léo ») qui redisait la question d'Axel.
  - À ne plus faire : pas de délai, pas d'état interne, pas de redite ; on écrit seulement s'il y a un résultat ou une action. Voir [[ecrire-a-lucas]].
- 2026-12-05 : la classe `.rang` est déjà celle de la zone d'écriture (boutons ronds 36 px) : le bloc « À ranger » des Tâches la portait et s'affichait cassé. Renommée `aranger`. Avant de nommer une classe CSS, `grep -n "\.nom" qg/qg.css`.
- 2026-12-04 : encore un nom déjà pris (`taille`, fonction de redimensionnement 3D) : QG cassé au 1er test, vu avant livraison. `node --check qg/qg.js` ne le voit pas ; avant chaque nouveau nom : `grep -n "nom\b" qg/qg.js`.
## Erreurs qui reviennent
