---
tags: agents, sam, outils
resume: Sam : mes outils, commandes qui marchent, pièges et notes préférées.
---
# Sam · Mes outils
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[sam/moi|moi]] · [[sam/facons|façons]] · [[sam/erreurs|erreurs]] · [[sam/outils|outils]] · [[sam/recus|reçus]] · [[sam/journal|journal]]
## Mes outils
- Claude Code, GitHub, navigateur de test : `python3 -m http.server 4400` à la racine, puis Playwright (Chromium ; pour la 3D : `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, qui marche aussi sur Mac ; l'ancien `--use-gl=swiftshader` y coupe WebGL).
- `python3 outils/apercu.py application` (ou `lancement`) pour l'aperçu à donner à Lucas.
## Commandes qui marchent
## Pièges des outils
- 2026-12-04 [global:qg] : vérifier la syntaxe du QG comme le navigateur : `node --input-type=module --check < qg/qg.js` (attrape les doubles déclarations).
- 2026-12-04 [global:qg] : avec `python3 -m http.server`, le QG sonde `/api/etat` (404 en console) : bruit du serveur de test, pas une erreur du QG ; filtrer cette URL dans le test.
- 2026-12-04 : un `h3` en majuscules CSS : `innerText` rend les majuscules, `textContent` le texte d'origine ; tester avec `textContent`.
- 2026-12-04 [global:qg] : `python3 outils/tester_qg.py` répond « Playwright introuvable » quand `python3` est le même Python que celui de `~/.adsmove-tests` (même chemin réel, il ne se relance pas) : lancer `~/.adsmove-tests/bin/python outils/tester_qg.py`.
- 2026-12-04 : test complet de l'habillage du QG (fond unique, tailles, saisies gardées, glisser-pour-répondre, dépôt de fichier, profil) : `~/.adsmove-tests/bin/python livrables/technique/2026-12-04-da-qg/test_da.py <racine du dépôt>`.
## Mes notes préférées
- [[qg]] : le QG, son fonctionnement et ses règles.
- [[identite]] : la marque (couleurs, typo, logo) à reprendre pour le QG.
- [[fichiers-de-marque]] : les fichiers de marque à utiliser.
- [[organisation]] : qui fait quoi, modèles et duo.
- [[ecrire-a-lucas]] : comment écrire à Lucas (1re ligne, puces, une question).
- 2026-12-04 : sans WebGL, `qg/qg.js` s'arrête à la création du rendu 3D, avant les gestionnaires de clics : aucun onglet ne répond. Signature dans le test : « 6 clics expirés » + « profil : s'ouvre » en échec. Regarder d'abord `[pageerror] Error creating WebGL context` dans le rapport.
- 2026-12-05 : tester le mode Mac (LOCAL) sans le vrai serveur : Playwright `page.route("**/api/etat", …fulfill(200, {"local": true, "qg": {}, "sauvegarde": {}}))` sur un simple serveur de fichiers. En mode Mac le fil se redessine toutes les 2 s : jamais de `scroll_into_view` sur un élément gardé, passer par `page.evaluate`.
