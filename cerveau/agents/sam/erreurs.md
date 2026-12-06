---
tags: agents, sam, erreurs
resume: Sam : toutes mes erreurs et ce que je ne refais plus.
---
# Sam · Mes erreurs
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[sam/moi|moi]] · [[sam/facons|façons]] · [[sam/erreurs|erreurs]] · [[sam/outils|outils]] · [[sam/recus|reçus]] · [[sam/journal|journal]]
## Mes erreurs
- 2026-12-04 : le « nouveau look » du QG a effacé le style des coches (`.accuse`) : coches dessinées en pâtés noirs, Lucas l'a vu (« double V beugé »). En plus « Vu » s'allumait dès que Max avait lu.
  - À ne plus faire : avant de réécrire la feuille de style, lister les classes que qg.js fabrique et vérifier qu'elles ont encore un style.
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
- 2026-12-04 : deux fois dans la même tâche, un commentaire `//` glissé au milieu d'une ligne longue a mis la fin de la ligne en commentaire (`P.hidden = false` jamais exécuté, puis accolade perdue = QG cassé environ 1 minute sur le Mac).
  - À ne plus faire : dans `qg/qg.js` (une instruction par longue ligne), un commentaire va sur SA ligne, au-dessus. Et `node --input-type=module --check < qg/qg.js` seul, juste après chaque modification, avant toute autre commande.
- 2026-12-04 : sur le Mac, le QG local sert `qg/` en direct et la sauvegarde horaire envoie tout sur GitHub : mes fichiers à moitié faits peuvent partir avant la relecture de Léo (c'est arrivé à 10:13, par chance sur une version testée).
  - À faire pour un gros chantier : travailler sur une copie (`/tmp/...`), tester la copie, puis remplacer les fichiers de `qg/` d'un coup.
- 2026-12-05 (évité, vu au banc) : un champ qui disparaît après l'envoi lançait encore « change » → sauvegarde d'un brouillon déjà parti (409). À faire : une sauvegarde automatique vérifie que le formulaire est encore celui ouvert.
- 2026-12-05 (vu au banc, avant livraison) : la classe `limite` du bandeau était aussi posée sur `<body>` : la page entière prenait le style du bandeau (écran réduit à une bande). Renommées `bandeau-credits` (bandeau) et `sans-credits` (page).
  - À ne plus faire : une classe posée sur `body` n'a JAMAIS le même nom qu'une classe de composant ; et regarder les captures, pas seulement les « OK » du banc (les chiffres étaient bons, l'écran non).
## Erreurs qui reviennent
- 2026-12-05 (évité) : la couleur d'un élément partagé (`.fichier`, texte clair) se perd sur la bulle claire de Lucas. À faire : tout nouvel élément dans une bulle se regarde aussi dans `.msg.moi`, capture à l'appui.
- 2026-12-05 (évité) : j'allais oublier de monter `?v=` de qg.js après la correction des flèches (le navigateur de Lucas aurait pu garder l'ancien code). À faire : `?v=` monté dans la même passe que le remplacement du fichier.
- 2026-12-05 (vu par Axel, sam-fleches-eteindre) : message à Lucas parti avant la vérification sur son vrai QG (règle 15). Code juste du premier coup et banc avant/après propre (réussite) ; mais l'annonce attend toujours le feu vert de la relecture.
- 2026-12-05 (vu par Léo, sam-messagerie-complete) : réussite, onglet E-mails complet, 53/53, annonce bien laissée à la relecture (règle 15 respectée). Raté corrigé par Léo : brouillon rouvert juste après un autre = ancienne version à l'écran (copie MX.brs pas mise à jour après l'enregistrement).
- 2026-12-05 [sam-duree-alerte-1205] : tâche arrêtée en 19 s, sans travail fait (probablement limite d'abonnement, non prouvé) ; pas une faute de code. Reconfiée et faite en sam-duree-alerte-1205b. À faire : rien de plus, reprendre depuis la consigne quand ça arrive.
- 2026-12-05 · relu par [[leo]] (place nouvel onglet) : filtre des textes envoyés appliqué à la copie durable seulement ; la copie de l'onglet gardait une réponse grisée (envoi en cours) → revenait au rafraîchissement. Corrigé par Léo (champ grisé ignoré + filtre sur les deux copies).
- 2026-12-06 [prospection-panneau] : piège de test évité de justesse : le QG local (localhost:4400) sert une COPIE (entreprise/.qg-servi), pas qg/ ; mon 1er essai testait l'ancien code et montrait encore le bug. À faire : pour tester qg/ avec la vraie API, servir qg/ par-dessus (Playwright `ctx.route("**/qg/**")` → fichiers du dossier) et afficher la version `?v=` lue.
