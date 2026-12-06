---
tags: agents, leo, outils
resume: Léo : mes outils, commandes qui marchent, pièges et notes préférées.
---
# Léo · Mes outils
Équipe : manager [[axel]] · bras droit (moi) · pôle technique
Mon cerveau : [[leo/moi|moi]] · [[leo/facons|façons]] · [[leo/erreurs|erreurs]] · [[leo/outils|outils]] · [[leo/recus|reçus]] · [[leo/journal|journal]]
## Mes outils
- Claude Code, GitHub, navigateur de test (`python3 outils/tester_qg.py`), terminal.
- `python3 outils/apercu.py site` (ou `application`, `lancement`) pour l'aperçu à donner à Lucas.
## Commandes qui marchent
## Pièges des outils
- 2026-12-04 [global:outils] : `awk length` compte des octets (accents = 2) : pour la limite des 280 caractères, compter en Python (`len` de la chaîne), comme `cerveaux.py`.
## Mes notes préférées
- [[qg]] : ce que Léo teste et relit dans le QG.
- [[envoi-emails]] : le pôle Technique envoie des e-mails après validation de Lucas.
- [[organisation]] : répartition, modèles et duo.
- [[decisions]] : décisions de Lucas en vigueur.
- [[fiche-agent]] : le gabarit des fiches agents.
- 2026-12-04 : test du QG dans le cloud : lancer `python3 outils/tester_qg.py` avec le Python système (Playwright accordé à Chromium 1243 de /opt/pw-browsers). Le venv du scratchpad réclame Chromium 1255, absent : « Chromium introuvable ».
- 2026-12-04 : pour ouvrir un panneau du QG sans dépendre d'un autre écran, injecter un bouton `data-act=… data-id=…` dans le body et le cliquer (le QG écoute les clics sur tout le document). Sonde utile : ouvrir conversation + profil des 17 agents et relever les `pageerror`.
- 2026-12-04 : WebSearch refusé → lire les sites publics avec curl + un petit extracteur d'adresses (script hors du dossier téléchargé, `python3 -I`). DuckDuckGo, Bing et Mojeek bloquent curl : partir d'adresses de sites connues. Sites en React (Clear Channel, JCDecaux) illisibles sans navigateur.
- 2026-12-05 : sur le Mac, Chromium de test avec `--use-angle=metal` (carte graphique) est ~10 fois plus rapide que SwiftShader (QG prêt 2,6 s au lieu de 11 s). Jamais deux bancs navigateur en même temps : tout rame jusqu'à expirer. Tester du nouveau code sur le vrai QG (port 4400, servi en ancienne version) : `page.route` qui sert les fichiers de `qg/` + `bypass_csp=True` pour `wait_for_function`.
- 2026-12-06 : (relecture supprimer-echecs, Sam) les bancs écran demandent le Python de tests `~/.adsmove-tests/bin/python` (le python3 système n'a pas Playwright) ; tester_qg.py se relance seul, pas les bancs des livrables.
- 2026-12-06 : (essai Prospection) vrai `claude -p` avec WebSearch/WebFetch : flux de ~0,2 Mo pour 18 appels (WebSearch ~8 Ko par résultat, beaucoup de `stream_event`), lot de 5 demandé → 3 rendues en 75 s. WebFetch rend un résumé (adresses parfois masquées par Cloudflare : l'agent met null, le serveur saurait les lire). Pour voir le flux : petit script qui appelle claude puis `tee` dans le scratchpad, effacé après.
