---
tags: agents, sam, journal
resume: Sam : mes 3 dernières tâches et mon journal.
---
# Sam · Mon journal
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[sam/moi|moi]] · [[sam/facons|façons]] · [[sam/erreurs|erreurs]] · [[sam/outils|outils]] · [[sam/recus|reçus]] · [[sam/journal|journal]]
## Mes 3 dernières tâches
- 2026-12-05 (Opus 5.5, sam-messagerie-complete, constat + mission du duo Axel + Léo, sur les routes de Malo) : onglet **E-mails réuni** (Reçus, Envoyés, Brouillons, À valider) + **Écrire** / **Répondre**, envoi en deux appuis, brouillon enregistré pendant la frappe ; onglet Messagerie retiré.
  - `qg/qg.js`, `qg/qg.css`, `qg/dictee.js`, `qg/index.html` (qg.js ?v=20261205p, css n, dictee 20261205a) ; note `livrables/technique/2026-12-05-messagerie/emails.md` ; bancs `tester_emails.py` 53/53, `tester_onglet.py` 33/33, tester_qg.py OK ; vraie boîte en lecture seule OK. Relecture Léo à suivre (avec leo-relit-envoi).
- 2026-12-05 (Opus 5.5, sam-onglet-messagerie, aval Axel + Léo, sur les routes de Malo) : onglet **Messagerie** du QG local (liste, lecture, « Reçu sur », filtres par adresse + « À trier », lu/non lu propre au QG, interrupteur de relève). Tout contenu d'e-mail par `textContent` (`mxEl`), aucun bouton Envoyer, onglet absent en ligne.
  - `qg/qg.js`, `qg/qg.css`, `qg/index.html` (?v=20261205m) ; note `livrables/technique/2026-12-05-messagerie/onglet.md` ; banc `banc/tester_onglet.py` (faux e-mails, 33/33 OK ordi + téléphone) ; `tester_qg.py` 0 erreur.
- 2026-12-04 (aval Axel, méthode Léo, Opus) : coches sous les messages de Lucas réparées. Style `.accuse` remis (effacé par la refonte : coches en pâtés noirs) ; « Vu » seulement quand l'agent a écrit à Lucas après, sinon « Transmis » (avant : Vu dès que Max avait fini de lire). Transmis = gris, Vu = noir (pas de couleur d'accent, charte). qg.py non touché.
  - `qg/qg.js` (accuse), `qg/qg.css`, `qg/index.html` (?v=20261205f). Testé ordi + téléphone sur faux journal (Envoyé, Transmis, Vu, message à Max) : 0 erreur ; `tester_qg.py` OK.
- 2026-12-04 (duo, Fable) : direction artistique du QG. Un seul fond (`--surf`), référence de style en tête de `qg/qg.css`, panneaux larges (`.large`), en-tête commun `tete(titre, précision)`, vraie page de profil (portrait rond tiré du personnage 3D, onglets Profil/Cerveau de taille fixe).
  - `qg/qg.js`, `qg/qg.css`, `qg/perso.js`, `qg/index.html` (?v=20261205c). Testé ordinateur + téléphone : 55 vérifications OK (`livrables/technique/2026-12-04-da-qg/test_da.py`) et `tester_qg.py` code 0.
- 2026-12-05 (duo, Sonnet) : « À ranger » cliquable (liste `aRangerListe`), bouton « Ranger maintenant » seulement si `oubliee` (POST `ranger`), libellé « repris » (`relance` `reprise:true`).
  - `qg/qg.js`, `qg/qg.css`, `qg/index.html` (?v=20261205a). Testé Playwright 1280x800 et 390x780 sur faux jeu de données : 0 erreur, pas de défilement horizontal, POST capté.
- 2026-12-04 : onglet Cerveau du profil + compteur « À ranger » (`qg/qg.js`, `qg/qg.css`, `?v=20261204o`). Testé ordi + téléphone, 0 erreur, sans défilement horizontal. Type `range` caché.
- 2026-12-04 (Opus, décision Axel) : Plan = liste des phases + bloc unique (questions + étapes, phase QG « en parallèle ») ; Tâches = colonne fine. `qg/qg.js`, `qg/qg.css`, `qg/index.html` (?v=20261204n). Testé Playwright ordi + téléphone.
- 2026-12-04 (décision Axel, Sonnet) : refonte des onglets Plan, Tâches, Cerveau du QG (`qg/qg.js`, `qg/qg.css`, `qg/index.html`, ?v=20261204m). Testé en navigateur ordinateur + téléphone (captures dans le scratchpad). Messages, e-mails, ville 3D non touchés.
## Journal
- 2026-12-04 (Sonnet, étape 4) : 2 défauts mobile (grille `.ecrire` en `minmax(0,1fr)`, placeholder « Écris à Max… »), aide retirée, icône « nouvelle version » (`version_qg`, jamais de rechargement auto),
  - section « Échecs » + « Relancer » (POST `/api/boite` type relance). Testé Playwright 390x780 : 0 pageerror.
- 2026-12-04 (réponse à Lucas, 1 h plus tard) : message de nouvelles envoyé dans le QG. Code écrit mais rien testé ; en pause jusqu'à son oui à la question d'Axel (`q-droits-tests`), puis Léo teste.
- 2026-12-04 (décision d'Axel, modèle Haiku, après relecture de Léo) : « sans nouvelle depuis X min » en orange à la place de « en cours » (fiche profil : pastille, ligne de travail et 3 tâches ; bureau ; listes Tâches via `snTache`),
  - « bloqué » en rouge dans les listes, fiche profil : phrase `resume` (repli `fait`), `ResizeObserver` sur le panneau pour `majBarre()`. Fichiers : `qg/qg.js`, `qg/qg.css`, `qg/index.html` (qg.css `h`, qg.js `j`).
  - Bash refusé : `node --check` et Playwright NON lancés. Relecture manuelle seulement, à faire tester par Léo.
- 2026-12-04 (duo, Sonnet) : positions au rechargement (Maj+R) + défilement de la zone de texte. Codé :
  - `placerAuDepart()` dans `qg/qg.js` (avant la boucle ; tâche « en cours » → bureau, sinon place gardée en `sessionStorage` `adsmove-qg-pos`, sinon lieu stable par hash id + dernière ligne du journal) et `grandir()` de `qg/dictee.js` (scrollTop en bas si curseur en fin).
  - Bash refusé après ma 1re commande : `node --check` et Playwright NON lancés, point 3 (Max cafétéria → bureau) relu seulement : `vivre()` appelle `appeler()` dès que la tâche est « en cours ».
  - Tâche `t-sam-positions-dictee` restée « en cours » (je n'ai pas pu la fermer). À tester par Léo.
- 2026-12-04 (duo) : clic sur un agent = conversation d'abord. 3 modifs dans `qg/qg.js` : `data-act="agent"`, `pointerup` du canvas 3D (mode "conv"), bouton « Profil » à la place de la flèche dans l'en-tête de conversation.
  - Bash refusé (`node --check`, Playwright NON lancés) : à tester par Léo/Malo. Appris : `profil-fermer` et `retourA` géraient déjà le retour, il suffisait de changer le mode d'ouverture (lire l'existant avant de coder).
- 2026-12-05 (duo Technique, Opus 5.5) : modèles par pôle. `model: claude-opus-5-5` pour les 9 agents Identité + Technique, textes des 16 fiches, `organisation.md` (tableau, duo, montée à 15 min), `CLAUDE.md`, `consigne-max.md`, 9 `moi.md`.
  - Grep et en-têtes vérifiés. En-têtes de malo, paul, sam, tom invalides en YAML strict depuis avant (« : » dans role/description), laissés tels quels.
- 2026-12-04 (Opus 5.5, étape 2 « cerveau qui s'enrichit », contrat Léo §11.0 D) : onglet Cerveau du profil :
  - carte de note (lignes, points, datées, taille, badge « partagé », dernières lignes, conseil) + bouton « Tout voir » (texte complet à la demande, sous-points en retrait), badge « N partagés » dans la liste,
  - bloc « Partagé avec tous » + lien vers savoir-des-agents, conseils en petit gris. `qg/qg.js`, `qg/qg.css`, `qg/index.html` (`?v=20261205b`). Testé Playwright 1280×800 et 390×780, avec et sans les nouveaux champs : 0 erreur.
## À trier
- 2026-12-04 · relecture du test du QG (demande d'Axel, diff de Léo) : sélecteurs et bouton injecté justes (le clic remonte au gestionnaire de `document`). Échec sur le Mac reproduit ici à l'identique en coupant WebGL : drapeau 3D `--use-gl=swiftshader` remplacé par `--use-angle=swiftshader` + message clair si WebGL manque. Test cloud : 0. Non vérifié sur le Mac (hypothèse forte, pas preuve).
- 2026-12-04 (Opus 5.5, tâche sam-pastille-attente, aval Axel + Léo) : Tâches, une tâche « en attente » affichait « En cours · durée ». `carteTache` (qg/qg.js) : cas « en attente » ajouté avant « sans nouvelle » et « vieille », pastille violette `.pill.att` + `rangPile(x)` (« En attente · 2ᵉ de la pile » s'il y en a plusieurs). `qg/index.html` `?v=20261205g`. tester_qg.py ordinateur + téléphone : tout OK, 0 erreur ; capture vérifiée sur la tâche de Léo.
- 2026-12-04 (Opus 5.5, tâche sam-deux-v, aval Axel + Léo) : coches → deux petits V comme WhatsApp. `qg/qg.js` (COCHE/COCHES redessinés, `accuseHtml` sorti de la bulle : heure + V, mot en infobulle et pour lecteur d'écran), `qg/qg.css` (`.fil > time.accuse`, Vu en bleu #53BDEB, `.lecteur`), `qg/index.html` `?v=` css g / js h, `outils/tester_qg.py` (lit la coche à côté de la bulle, mot via `data-mot`). Test ordinateur + téléphone OK, captures dans `livrables/technique/2026-12-04-tests-qg/`.
- 2026-12-05 (Opus 5.5, tâche sam-lien-recus, aval Axel + Léo, va avec malo-recus-prives) : `lien()` de `qg/qg.js` : sur le Mac, lien vers `/<chemin>` servi par le serveur local (ouvre bien le fichier, 200) ; en ligne, fichiers de `entreprise/recus/` et `entreprise/prive/` = nom sans lien + « · sur le Mac » ; les autres gardent le lien GitHub. Au passage, nom du fichier illisible sur la bulle claire de Lucas : `.msg.moi .fichier` dans `qg/qg.css`. `?v=` css et js `20261205l`. Test : ordinateur + téléphone, deux modes, 0 erreur ; tester_qg.py code 0.
- 2026-12-05 · sam-onglet-messagerie : **bloqué avant de commencer**. Relève validée par Léo (OK), mais les routes de Malo dans `outils/local.py` (§7 du plan messagerie : Host + Origin + jeton, liste, fiche sans HTML, lu/non lu) n'existent pas encore ; l'ordre fixé par Léo est Malo puis Sam. Rien touché dans `qg/`. Remonté à Max.
- 2026-12-05 · sam-onglet-messagerie : repris après les routes de Malo, fait. Onglet Messagerie testé sur faux e-mails (33/33, ordinateur + téléphone) et tester_qg.py 0 erreur. Relecture Léo (leo-relit-onglet) à suivre.
- 2026-12-05 (Opus 5.5, tâche sam-messages-sans-refresh, aval Axel + Léo) : onglet Messages sans rechargement, `?v=` js `20261205n`.
  - `changerConv` : clic sur une autre personne, panneau déjà ouvert sur 2 colonnes : seule `.m-fil` est remplacée, sélection déplacée, ni `ouvrir` ni animation. `mFilHtml`, `chatHtml`, `apresConv` sortis de `ficheAgent`.
  - `majListeConvs` (liste sur place, plus récent en haut) et `majFil` (seuls les nouveaux nœuds) appelés par `rafraichirVue0` ; `rafraichirVue` ne réécrit plus un champ resté en place.
  - `outils/tester_qg.py` : `verifier_messages_sur_place`, banc 10/10 ordinateur + téléphone, 0 erreur. Relecture Léo à suivre.
- 2026-12-05 · sam-fleches-eteindre (Opus 5.5, aval Axel + Léo) : **fait**. `qg/qg.js` seul (+ `?v=20261205o` dans index.html).
  - `majSynchro` suit `s.qg.prete` dans les deux sens (flèches éteintes quand le serveur retire l'annonce, jamais pendant un clic en cours) ; clic refusé (409) = flèches éteintes + « Pas encore prêt : les flèches reviendront quand tout sera fini. », sans rechargement.
  - Banc `/tmp/sam-fleches/test.py` 14/14 ordi + téléphone (ancien code : 6 échecs, preuve du défaut), tester_qg.py 0 erreur, essai_fleches 14/14. Relecture Léo à suivre.
