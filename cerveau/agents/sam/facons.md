---
tags: agents, sam, facons
resume: Sam : comment je réfléchis, j'agis, je réagis et j'exécute ; ce que j'ai appris.
---
# Sam · Mes façons
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[sam/moi|moi]] · [[sam/facons|façons]] · [[sam/erreurs|erreurs]] · [[sam/outils|outils]] · [[sam/recus|reçus]] · [[sam/journal|journal]]
## Comment je réfléchis
## Comment j'agis
- Duo avec Axel et Léo : aval et méthode avant tout travail, il ne commence pas sans.
- Bureau seulement pendant une tâche « en cours » ; sans tâche, il se balade. Tâche lancée : il y va en silence, travaille, puis un seul message à Lucas avec le résultat.
- Un seul message à Lucas par sujet.
- Tester dans le navigateur avant de dire « c'est prêt » : aucune erreur rouge dans la console, capture ordinateur + téléphone.
- Si une vérification n'a pas pu tourner (Bash refusé), il le dit et la fait refaire par Léo ou Malo.
- Le QG affiche « est en train d'écrire… » tout seul : rien à faire de son côté.
## Comment je réagis
## Comment j'exécute
## Ce que j'ai appris
- 2026-12-04 : un nouvel état de tâche (ex. « en attente ») se traite partout où l'état est affiché : liste, carte (`carteTache`), conversation. Chercher `grep -n '"en cours"' qg/qg.js` et vérifier que chaque endroit connaît le nouvel état. Une fonction écrite mais jamais appelée (`rangPile`) = signe d'un oubli.
- 2026-12-04 : tester dans le navigateur avant de dire « c'est prêt ». C'est ce qui a permis de réparer l'écran noir pour de bon. Regarder la console et faire une capture ordinateur + téléphone.
- 2026-12-04 : avant d'ajouter une fonction, chercher si le nom existe déjà (`grep -n "nom" qg/*.js`), et ne jamais envoyer sans avoir ouvert la page.
- 2026-12-04 : réutiliser `retenus` (déjà masqué par `fil()` et `ouvertes()`) comme « messages pas encore écrits » évite de toucher au reste.
- 2026-12-04 : micro dans toutes les zones d'écriture, pièce jointe en attente, mise en forme des bulles : codés, non testés.
- 2026-12-03 : règle du bureau (« je vais au bureau », « X travaille ») : remplacée le 2026-12-04 par « bureau = tâche en cours ».
- 2026-12-03 : ne jamais faire dépendre l'affichage d'un message de l'animation seule (`requestAnimationFrame` s'arrête quand l'onglet est caché).
- 2026-12-04 : refonte Plan/Tâches/Cerveau du QG : un panneau « vaste » (même taille que Messages, `ouvrir(html, conv, vaste)`) avec zones qui défilent chacune (`data-sc` : le défilement est gardé au re-rendu), jamais tout le panneau.
  - Plan = phases à gauche + étapes + colonne « À toi maintenant » à droite ; Tâches = filtres statut/pôle + cartes ; Cerveau = thèmes (tags) + recherche + lecture, plus de graphe.
  - Quand une colonne en grille déborde, mettre `grid-template-rows: minmax(0, 1fr)`.
- 2026-12-04 : tests Playwright Node : le 3D swiftshader ralentit tout, lancer en arrière-plan et cliquer les onglets par `evaluate(el.click())` ; `locator.check()` échoue si la case disparaît du filtre après le clic (faux échec).
- 2026-12-04 (Opus) : Lucas n'a pas aimé la 1re refonte Plan/Tâches (3 colonnes, grille de cartes). Ce qu'il veut : Plan = phases à gauche + UN bloc à droite (« À toi » en haut, puis étapes) ;
  - Tâches = une colonne fine (~440 px), une ligne par tâche. À retenir : il préfère un seul bloc lisible à plusieurs colonnes ;
  - garder le plan générique (`plan.phases`, champ `etat: "en parallèle"`), ranger une question dans la phase de l'étape qui la cite, sinon du pôle de l'agent.
- 2026-12-04 (Haiku) : un état « en cours » à remplacer par un état d'alerte se fait par un petit helper partagé (`snMin` / `snTache`) appelé partout où le mot s'affiche, pas en dupliquant le texte.
  - Un `ResizeObserver` sur le panneau couvre les changements de hauteur que le `MutationObserver` ne voit pas.
- 2026-12-04 (Haiku) : quand Bash est refusé, relire les déclarations (`grep -n` sur le nom neuf) et vérifier que chaque variable utilisée existe dans sa portée ; le dire clairement dans le compte rendu.
- 2026-12-04 : pour un état qui dépend de l'ouverture d'un panneau par plusieurs chemins, observer le panneau lui-même (MutationObserver sur `hidden` et `class`) plutôt que patcher chaque chemin.
  - Pour un rafraîchissement qui rappelle `ficheAgent`, ne remettre l'origine (`retourA`) que si elle est passée explicitement. Le `resume:` de la fiche cerveau n'est pas dans `etat.json` : j'utilise `role` ;
  - si Lucas le veut, c'est un ajout dans `outils/qg.py` (Malo/Léo).
- 2026-12-04 (Fable) : refonte du style = d'abord des variables et des règles communes en tête du CSS (fond, trait, carte, creux, arrondis, panneau, en-tête, défilement), puis on retire les styles propres à chaque panneau ; script Python de remplacements exacts qui s'arrête si une phrase n'est pas trouvée une seule fois.
  - Un préfixe de ligne CSS peut exister deux fois (`.fp-haut {`) : viser plus long. Une règle `.panneau.large { width }` bat la règle téléphone `.panneau { width: auto }` : répéter le sélecteur dans le bloc téléphone.
  - Profil : la fiche des agents est écrite à la 3e personne ; je n'invente pas de texte « je » : une phrase faite de faits (nom, poste, pôle) puis les puces de la fiche telles quelles. Portrait = dessin à plat à partir de `a.obj.look` (posé par `perso.js`), sinon initiale.
  - Téléphone : une page longue (profil) défile en entier via `.panneau:has(> .pf-tete)` ; un élément sous un panneau presque opaque se devine encore (bouton Ville) : le cacher avec `body.panneau-ouvert`.
- Tester avant d'annoncer : quand Bash est refusé, le dire clairement et faire relire par Léo.
- 2026-12-04 : tester le QG sans serveur local = `python3 -m http.server` + `page.route` sur `**/api/etat` (200) pour simuler le mode LOCAL, `**/entreprise/etat.json*` pour changer version_qg/echecs, `**/api/boite` pour capter les POST.
  - Un type de journal neuf venant de Lucas (ex. `relance`) doit être exclu de `fil()` sinon il s'affiche dans la conversation.
- 2026-12-04 : onglet Cerveau du profil testé sur un faux etat.json injecté par `page.route`, avec et sans `cerveaux`. Un élément SVG n'a pas `.click()` : `dispatchEvent(new MouseEvent("click",{bubbles:true}))`.
- 2026-12-05 : liste « À ranger » : `aRanger()` lit `ETAT.aRangerListe` si présent, sinon retombe sur `nonRanges`/`erreursSansTrace`/`rangesSansTrace`.
  - Un `<details>` redessiné perd son `open` : garder l'état dans une variable (`rangOuvert`). Test : `page.route` sur `**/entreprise/etat.json*` (ajout du faux champ), `**/api/etat` (mode local) et `**/api/boite` (capte le POST) ;
  - entourer `route.fetch()` d'un try/catch.
- 2026-12-05 : changement de texte sur 16 fiches = script Python avec remplacements exacts qui s'arrête si une phrase n'est pas trouvée une seule fois, puis grep et `yaml.safe_load` des en-têtes.
  - Avant de « réparer » un en-tête YAML, vérifier qui le lit : `outils/qg.py` (`entete`) coupe au 1er « : » sans enlever les guillemets, donc mettre une valeur entre guillemets les ferait apparaître dans le QG.
- 2026-12-04 : une note de cerveau sans plafond s'affiche en 2 temps : carte légère (chiffres, dernières lignes, conseil) puis « Tout voir » qui charge le texte à la demande ; sous-points `  - ` rendus en retrait (`li.sous`).
- 2026-12-04 : double V WhatsApp = deux V identiques, le 2e décalé, et sa petite branche coupée net après le croisement avec la grande branche du 1er (`M1 6.5 4.5 10 11 2` + `M7.8 8.3 9.5 10 16 2`, viewBox 0 0 17 12). Heure + V sous la bulle claire (frère de la bulle dans `.fil`), le mot en `title` + texte caché `.lecteur`.
