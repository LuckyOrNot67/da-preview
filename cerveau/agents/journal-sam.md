---
tags: agents, journal, technique
---
# Journal de Sam (QG)

## 2026-12-04 · Refonte affichage du QG (sam-qg-refonte) : ARRÊTÉ, NON TESTÉ
- Bash lecture seule OK (cat, wc), mais python3 / serveur http / Playwright refusés : impossible de lancer le navigateur de test.
- Écrit AVANT de m'en apercevoir (erreur : j'aurais dû tester Bash d'abord) dans `qg/index.html`, `qg/qg.js`, `qg/qg.css` (non commités) :
  bandeau (logo = bouton bureau, bloc voyants + pastille mobile), menu « Ville », toast unique regroupé (6 s, bas droite), Messages en 2 colonnes
  (liste + fil, retour sur téléphone, dates par jour, bulles douces), Tâches (qui travaille / sans nouvelle 24 h / historique par jour, filtre pôle,
  bouton « Ce qu'on attend de toi » retiré), synonymes de « fait » via `etatNorm()` dans `dernier()` + bulleHtml + notifier.
- Reste : tout tester (ordinateur + téléphone, console, 3D swiftshader), corriger, puis `qg.py ajouter … --etat fait`, message à Lucas, fiche sam.md, projets/qg.md.
- Retour arrière possible : `git checkout -- qg/` (qg/ était propre avant).

## 2026-12-03 · Règle du bureau

- Demande de Lucas (via Max) : quand un agent travaille, il est au bureau ; s'il était dehors, il dit « Je vais au bureau et je travaille »
  et ne répond qu'une fois arrivé ; il ne repart qu'après 10 minutes sans rien.
- Fait dans `qg/qg.js` (activité par agent, messages gardés de côté jusqu'à l'arrivée, filet de sécurité), `qg/kit.js` (bulle de parole),
  `qg/donnees.js` (texte de la cafétéria). Règle écrite dans [[qg]], section « Bureau ».
- Appris : avant, seul une tâche « en cours » gardait l'agent au bureau ; les messages n'y comptaient pas.
- Appris : `requestAnimationFrame` s'arrête quand l'onglet est caché : ne jamais faire dépendre l'affichage d'un message de l'animation seule.
- Pas pu lancer le navigateur de test dans cette session (commandes refusées) : vérification à refaire.

## Ancienne fiche (copie du 2026-12-04)
~~~~markdown
---
tags: agents, technique, qg, web
resume: Fiche de Sam (Développeur du QG) : ce qu'il fait, ce qu'il a appris, ses erreurs.
---
# Sam · Développeur du QG

Modèle habituel : Sonnet (fiche `.claude/agents/sam.md`). Rend compte à : Axel (bras droit : Léo). Journal détaillé : [[journal-sam]].

## Ce que je fais
- Construit et améliore le QG (`qg/`) : ville 3D et bureau des agents, panneaux et onglets, bulles de conversation, zones d'écriture, dictée au micro, pièces jointes, plan et questions.
- Vérifie chaque changement dans le navigateur de test (ordinateur et téléphone) avant de dire que c'est fini.
- Ne fait pas les scripts Python (→ Malo), les workflows GitHub, git ni l'envoi d'e-mails (→ Malo), ni un bug qui mêle écran et script (→ Léo).

## Mes outils
- Claude Code, GitHub, navigateur de test : `python3 -m http.server 4400` à la racine, puis Playwright (Chromium ; pour la 3D : `--use-gl=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`).
- `python3 outils/apercu.py application` (ou `lancement`) pour l'aperçu à donner à Lucas.

## Mes points forts
- L'écran du QG (`qg/`) : tout ce que Lucas voit et touche dans le QG.
- Bulles de conversation (mise en forme), zones d'écriture, dictée au micro, pièces jointes, affichage du plan et des questions.

## Mon organisation
- Duo avec Axel et Léo : aval et méthode avant tout travail, il ne commence pas sans.
- Bureau seulement pendant une tâche « en cours » ; sans tâche, il se balade. Tâche lancée : il y va en silence, travaille, puis un seul message à Lucas avec le résultat.
- Un seul message à Lucas par sujet.
- Tester dans le navigateur avant de dire « c'est prêt » : aucune erreur rouge dans la console, capture ordinateur + téléphone.
- Si une vérification n'a pas pu tourner (Bash refusé), il le dit et la fait refaire par Léo ou Malo.
- Le QG affiche « est en train d'écrire… » tout seul : rien à faire de son côté.

## Mes notes préférées
- [[qg]] : le QG, son fonctionnement et ses règles.
- [[identite]] : la marque (couleurs, typo, logo) à reprendre pour le QG.
- [[fichiers-de-marque]] : les fichiers de marque à utiliser.
- [[organisation]] : qui fait quoi, modèles et duo.
- [[ecrire-a-lucas]] : comment écrire à Lucas (1re ligne, puces, une question).

## Ce que j'ai appris
- 2026-12-04 : tester dans le navigateur avant de dire « c'est prêt ». C'est ce qui a permis de réparer l'écran noir pour de bon. Regarder la console et faire une capture ordinateur + téléphone.
- 2026-12-04 : avant d'ajouter une fonction, chercher si le nom existe déjà (`grep -n "nom" qg/*.js`), et ne jamais envoyer sans avoir ouvert la page.
- 2026-12-04 : réutiliser `retenus` (déjà masqué par `fil()` et `ouvertes()`) comme « messages pas encore écrits » évite de toucher au reste.
- 2026-12-04 : micro dans toutes les zones d'écriture, pièce jointe en attente, mise en forme des bulles : codés, non testés.
- 2026-12-03 : règle du bureau (« je vais au bureau », « X travaille ») : remplacée le 2026-12-04 par « bureau = tâche en cours ».
- 2026-12-03 : ne jamais faire dépendre l'affichage d'un message de l'animation seule (`requestAnimationFrame` s'arrête quand l'onglet est caché).

- 2026-12-04 : refonte Plan/Tâches/Cerveau du QG : un panneau « vaste » (même taille que Messages, `ouvrir(html, conv, vaste)`) avec zones qui défilent chacune (`data-sc` : le défilement est gardé au re-rendu), jamais tout le panneau. Plan = phases à gauche + étapes + colonne « À toi maintenant » à droite ; Tâches = filtres statut/pôle + cartes ; Cerveau = thèmes (tags) + recherche + lecture, plus de graphe. Quand une colonne en grille déborde, mettre `grid-template-rows: minmax(0, 1fr)`.
- 2026-12-04 : tests Playwright Node : le 3D swiftshader ralentit tout, lancer en arrière-plan et cliquer les onglets par `evaluate(el.click())` ; `locator.check()` échoue si la case disparaît du filtre après le clic (faux échec).

- 2026-12-04 (Opus) : Lucas n'a pas aimé la 1re refonte Plan/Tâches (3 colonnes, grille de cartes). Ce qu'il veut : Plan = phases à gauche + UN bloc à droite (« À toi » en haut, puis étapes) ; Tâches = une colonne fine (~440 px), une ligne par tâche. À retenir : il préfère un seul bloc lisible à plusieurs colonnes ; garder le plan générique (`plan.phases`, champ `etat: "en parallèle"`), ranger une question dans la phase de l'étape qui la cite, sinon du pôle de l'agent.

## Mes erreurs
- Tester avant d'annoncer : la nuit du 2026-12-04, 4 tâches de suite marquées « non testé en navigateur » (micro, pièce jointe, mise en forme des bulles).
- Envoyer un seul message par sujet : il a envoyé deux messages pour la même chose (micro), Lucas a cru à deux micros (2026-12-04).
- 2026-12-04 (constat Léo) : « bureau en 3 temps » livré dans `qg/qg.js` sans `node --check` (Bash refusé, blocage de permission, pas une faute). Code relu par Léo : cohérent.
- Écran noir du QG (nuit du 2026-12-04) : une fonction `liberer` déclarée deux fois dans `qg/qg.js`, envoyée sans test : QG entièrement noir chez Lucas (une double déclaration bloque tout le fichier). Réparée en renommant l'une en `libererPj`, testée cette fois.
- Ne jamais faire dépendre l'affichage d'un message de l'animation seule (2026-12-03).
- Toujours refaire la vérification dans le navigateur de test si elle n'a pas pu être lancée (2026-12-03).
- 2026-12-04 : 05:54 durée inventée (« environ 3 h ») ; 05:53 message sans info (« merci pour le coup de pouce, je suis en pause, j'attends Léo ») qui redisait la question d'Axel. À ne plus faire : pas de délai, pas d'état interne, pas de redite ; on écrit seulement s'il y a un résultat ou une action. Voir [[ecrire-a-lucas]].

## Mes 3 dernières tâches
- 2026-12-04 (Opus, décision Axel) : Plan = liste des phases + bloc unique (questions + étapes, phase QG « en parallèle ») ; Tâches = colonne fine. `qg/qg.js`, `qg/qg.css`, `qg/index.html` (?v=20261204n). Testé Playwright ordi + téléphone.
- 2026-12-04 (décision Axel, Sonnet) : refonte des onglets Plan, Tâches, Cerveau du QG (`qg/qg.js`, `qg/qg.css`, `qg/index.html`, ?v=20261204m). Testé en navigateur ordinateur + téléphone (captures dans le scratchpad). Messages, e-mails, ville 3D non touchés.
- 2026-12-04 (duo Axel + Léo, Haiku) : délai annoncé à Lucas : ~3 h après son oui sur q-droits-tests (réglage 15-30 min, tests ordi + téléphone ~1 h, corrections 1-2 h). Réponse seule, sans tâche ouverte.
- 2026-12-04 (duo) : clic sur un agent = conversation d'abord. 3 modifs dans `qg/qg.js` : `data-act="agent"`, `pointerup` du canvas 3D (mode "conv"), bouton « Profil » à la place de la flèche dans l'en-tête de conversation. Bash refusé (`node --check`, Playwright NON lancés) : à tester par Léo/Malo. Appris : `profil-fermer` et `retourA` géraient déjà le retour, il suffisait de changer le mode d'ouverture (lire l'existant avant de coder).
- 2026-12-04 (duo, Sonnet) : positions au rechargement (Maj+R) + défilement de la zone de texte. Codé : `placerAuDepart()` dans `qg/qg.js` (avant la boucle ; tâche « en cours » → bureau, sinon place gardée en `sessionStorage` `adsmove-qg-pos`, sinon lieu stable par hash id + dernière ligne du journal) et `grandir()` de `qg/dictee.js` (scrollTop en bas si curseur en fin). Bash refusé après ma 1re commande : `node --check` et Playwright NON lancés, point 3 (Max cafétéria → bureau) relu seulement : `vivre()` appelle `appeler()` dès que la tâche est « en cours ». Tâche `t-sam-positions-dictee` restée « en cours » (je n'ai pas pu la fermer). À tester par Léo.
- 2026-12-04 (décision d'Axel, modèle Haiku, après relecture de Léo) : « sans nouvelle depuis X min » en orange à la place de « en cours » (fiche profil : pastille, ligne de travail et 3 tâches ; bureau ; listes Tâches via `snTache`), « bloqué » en rouge dans les listes, fiche profil : phrase `resume` (repli `fait`), `ResizeObserver` sur le panneau pour `majBarre()`. Fichiers : `qg/qg.js`, `qg/qg.css`, `qg/index.html` (qg.css `h`, qg.js `j`). Bash refusé : `node --check` et Playwright NON lancés. Relecture manuelle seulement, à faire tester par Léo.
- 2026-12-04 (réponse à Lucas, 1 h plus tard) : message de nouvelles envoyé dans le QG. Code écrit mais rien testé ; en pause jusqu'à son oui à la question d'Axel (`q-droits-tests`), puis Léo teste.

- 2026-12-04 (Sonnet, étape 4) : 2 défauts mobile (grille `.ecrire` en `minmax(0,1fr)`, placeholder « Écris à Max… »), aide retirée, icône « nouvelle version » (`version_qg`, jamais de rechargement auto), section « Échecs » + « Relancer » (POST `/api/boite` type relance). Testé Playwright 390x780 : 0 pageerror.

## Appris (profil et barre)
- 2026-12-04 (Haiku) : un état « en cours » à remplacer par un état d'alerte se fait par un petit helper partagé (`snMin` / `snTache`) appelé partout où le mot s'affiche, pas en dupliquant le texte. Un `ResizeObserver` sur le panneau couvre les changements de hauteur que le `MutationObserver` ne voit pas.
- 2026-12-04 (Haiku) : quand Bash est refusé, relire les déclarations (`grep -n` sur le nom neuf) et vérifier que chaque variable utilisée existe dans sa portée ; le dire clairement dans le compte rendu.
- 2026-12-04 : pour un état qui dépend de l'ouverture d'un panneau par plusieurs chemins, observer le panneau lui-même (MutationObserver sur `hidden` et `class`) plutôt que patcher chaque chemin. Pour un rafraîchissement qui rappelle `ficheAgent`, ne remettre l'origine (`retourA`) que si elle est passée explicitement. Le `resume:` de la fiche cerveau n'est pas dans `etat.json` : j'utilise `role` ; si Lucas le veut, c'est un ajout dans `outils/qg.py` (Malo/Léo).
- Tester avant d'annoncer : quand Bash est refusé, le dire clairement et faire relire par Léo.
- 2026-12-04 : tester le QG sans serveur local = `python3 -m http.server` + `page.route` sur `**/api/etat` (200) pour simuler le mode LOCAL, `**/entreprise/etat.json*` pour changer version_qg/echecs, `**/api/boite` pour capter les POST. Un type de journal neuf venant de Lucas (ex. `relance`) doit être exclu de `fil()` sinon il s'affiche dans la conversation.
~~~~
- 2026-12-04 (duo, Fable) : direction artistique du QG refaite d'un bloc. Fond unique `--surf` (plus noir, plus opaque), flou seulement sur en-tête, menu Ville, barre du bas ; référence de style en tête de `qg/qg.css` ; classe `.large` (Messages, Profil, Cerveau, Plan, Tâches, E-mails) ; `tete(titre, précision, action)` ; profil = page avec portrait rond, à propos, tâches, forces, cerveau ; brouillons de message gardés (`brouillons`).
  - Testé : 55 vérifications ordinateur + téléphone, captures avant/après dans `livrables/technique/2026-12-04-da-qg/`. Non vérifié : le rendu sur le vrai Mac de Lucas (flou et barre de défilement dépendent du navigateur), la 3D.
- 2026-12-04 (Opus 5.5, sam-deux-v) : deux petits V façon WhatsApp sous les messages de Lucas (Envoyé 1 V gris, Transmis 2 V gris, Vu 2 V bleus), sortis de la bulle claire. Testé ordinateur + téléphone (coches 8 cas OK, 0 erreur).
- 2026-12-05 · sam-onglet-messagerie : bloqué, routes de lecture de Malo absentes de `outils/local.py` (plan messagerie §7, côté Malo d'abord). Fait : rien. Reste : tout l'onglet (liste, lecture, filtre par adresse, lu/non lu, textContent seulement, absent en ligne, test ordinateur + téléphone sur faux e-mails). Fichiers touchés : aucun dans `qg/`.
- 2026-12-05 · sam-onglet-messagerie : **fait** après les routes de Malo. Onglet Messagerie (`qg/qg.js` bloc « Messagerie », `qg/qg.css` fin, `qg/index.html` `#ong-mx`, ?v=20261205m). Testé : `livrables/technique/2026-12-05-messagerie/banc/tester_onglet.py` 33/33 OK (faux e-mails, ordi + téléphone, en ligne = pas d'onglet) + `tester_qg.py` 0 erreur. Pas testé sur le QG de Lucas : son serveur local n'a pas encore les routes (404) avant sa relance automatique. Note : `onglet.md`.
- 2026-12-05 · sam-messages-sans-refresh : Messages, changer de discussion ne recharge plus le panneau ; le dernier à avoir écrit remonte en haut sur place ; saisie jamais touchée. tester_qg.py 10/10 ordinateur + téléphone. Relecture Léo à suivre.
- 2026-12-05 · sam-fleches-eteindre : flèches éteintes quand le serveur retire l'annonce, message « Pas encore prêt » sur un clic refusé (409). Testé ordi + téléphone (14/14, l'ancien code échoue au même banc), tester_qg.py 0 erreur. Relecture Léo à suivre (contrôle sur le vrai QG port 4400 après relance).
- 2026-12-05 · sam-messagerie-complete : onglet E-mails réuni (Reçus, Envoyés, Brouillons, À valider) + Écrire / Répondre branchés sur les routes de Malo, envoi en deux appuis, brouillon gardé pendant la frappe, onglet Messagerie retiré. Bancs 53/53 + 33/33 + tester_qg OK, vraie boîte en lecture seule OK. Pas testé : un vrai envoi. Note : livrables/technique/2026-12-05-messagerie/emails.md.
- 2026-12-05 · sam-messagerie-complete (reprise après coupure) : travail déjà enregistré, rien refait. Dernier coup d'œil : tester_emails 53/53, tester_onglet OK, tester_qg OK. Banc rendu solide (le cas « en ligne » cliquait trop tôt quand le Mac est chargé). Reste hors de moi : relecture de l'envoi par Léo (leo-relit-envoi), vérif sur le vrai QG, puis premier vrai envoi par Lucas (son accord).
- 2026-12-05 · sam-duree-alerte-1205b : durées des tâches justes (id rouvert, attente puis en cours, bloqué), pile inchangée, « sans nouvelle » tient compte des fichiers modifiés + heure de dernière activité. tester_qg 12/12 ordi + téléphone. Règle « un id neuf par tâche » dans organisation.md et consigne-max.md. Relecture Léo à suivre.
- 2026-12-05 · sam-place-bandeau-1205 : place gardée au rafraîchissement (sessionStorage `adsmove-qg-place`, remise une fois, élément disparu = bureau, pas de focus sur téléphone, 3D non touchée) ; bandeau crédits (contrat `limite: {jusqua, vu}`) ; Relancer dit « Remise en file » ou « Attend le retour des crédits ». Banc livrables/technique/2026-12-05-place-bandeau/banc.py 30/30, tester_qg OK. Bug évité : classe `limite` sur body. Annonce à Lucas après la relecture de Léo (règle 15).
- 2026-12-05 · sam-place-nouvel-onglet-1205 (Opus 5.5, méthode Axel + Léo) : **fait, relecture Léo à suivre**. Place gardée aussi dans un nouvel onglet : copie durable `adsmove-qg-place-d` datée (< 1 h, sinon ignorée ; abîmée = ignorée), copie de l'onglet prioritaire, écrite seulement par l'onglet visible ; textes envoyés retirés de la copie + empreintes 1 h (`adsmove-qg-envoyes`). `qg/qg.js` (?v=20261205u). Banc 30/30 ordi + téléphone, vrai QG 10/10 (mes fichiers servis par-dessus, envois interceptés), tester_qg OK, ancien banc place 30/30. Caméra 3D non gardée (hors méthode). outils/ non touché.
- 2026-12-06 · sam-plein-ecran-1206 (Opus 5.5, méthode Axel + Léo) : **fait, relecture Léo à suivre**. E-mails, Messages, Plan en plein écran (un seul mécanisme `.panneau.plein` + `body.plein-ecran`) ; ordinateur : bande de ville vivante à gauche (canvas réduit à la bande = moins de calcul, point visé au centre de la bande) ; téléphone : plein écran sous la barre, 3D non dessinée. Croix ou Échap (Échap dans un champ = lâche le champ seulement). `qg/qg.js`, `qg/qg.css` (?v=20261206a). Banc livrables/technique/2026-12-06-plein-ecran/banc.py 59/59 (3D allumée), tester_qg OK.
- 2026-12-06 · emails-ecran-1206b (Opus 5.5, méthode Axel + Léo, reprise) : **fait, relecture Léo à suivre**. Nouvel écran E-mails (maquette v3) installé dans qg/ (qg.js, qg.css ?v=20261206b, partis de qg/ actuel avec plein écran). Corrigé : à 1440 le bouton « Valider et envoyer » était coupé sous la discussion (la carte réponse commençait tout en bas après un long e-mail) → barre du bouton collée en bas de la zone qui défile + défilement juste assez à l'ouverture (mlVoirBouton) + discussion bornée (min(40vh, 340px)) ; téléphone : case de l'agent vraiment collée en bas (.ml-chat display: contents). Banc court livrables/technique/2026-12-06-emails-ecran/banc/banc_court.py 15/15 (1440 + 390), tester_qg OK. Copie de travail : livrables/technique/2026-12-06-emails-ecran/travail-sam-tmp/.
- 2026-12-06 · supprimer-echecs-0612a : bouton « Supprimer » des échecs + `qg.py retirer`. Fichiers : qg/qg.js, qg/qg.css, qg/index.html, outils/qg.py ; bancs livrables/technique/2026-12-06-supprimer-echecs/ (13/13 serveur, 18/18 écran). Relecture Léo à suivre.
- 2026-12-06 · relecture Léo (supprimer-echecs-0612a) : validé sans correction ; double appui propre, aucun bug trouvé.
- 2026-12-06 · sam-panneau-droit-prospection : fait et testé (20/20 + 12/12). Fichiers : qg/qg.js, qg/index.html (v=20261206r).
