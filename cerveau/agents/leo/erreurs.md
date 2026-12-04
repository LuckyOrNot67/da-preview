---
tags: agents, leo, erreurs
resume: Léo : toutes mes erreurs et ce que je ne refais plus.
---
# Léo · Mes erreurs
Équipe : manager [[axel]] · bras droit (moi) · pôle technique
Mon cerveau : [[leo/moi|moi]] · [[leo/facons|façons]] · [[leo/erreurs|erreurs]] · [[leo/outils|outils]] · [[leo/recus|reçus]] · [[leo/journal|journal]]
## Mes erreurs
- 2026-12-04 : l'ancien lien d'aide Hostinger (support.hostinger.com/en/articles/…) redirige vers une autre page : vérifier le titre de la page lue. Chercher via wp-json (voir [[email]]).
- 2026-12-04 : seules les commandes `python3 outils/...` simples passent en Bash : `python3 -m py_compile`, un heredoc ou `VAR=x python3 ...` sont refusés. Pour tester, `python3 outils/qg.py construire` suffit comme contrôle de syntaxe.
- 2026-12-04 : Bash refusé à nouveau pour Léo (même `which node`) : s'arrêter, ne rien contourner, le dire à Max.
- 2026-12-04 : Bash et Edit sur `.claude/agents/` refusés aussi pour Léo : ne pas contourner (pas de Write à la place), le dire à Max.
- 2026-12-04 : relecture profil + barre (Sam) faite à la lecture seule (Bash refusé, `node --check` non lancé).
  - Piège vérifié : la barre cachée utilise `visibility:hidden` (pas `display:none`), donc `offsetWidth` reste valable et `majBarre()` ne clignote pas. Ajouté `resume` (en-tête de la fiche) dans `agents[i].resume` de `qg.py`.
- 2026-12-04 : message à Lucas avec jargon et durées « 15 à 30 min / 1 h » inventées (équipe Technique). À ne plus faire : « je te dis dès que c'est prêt », pas de nom de fichier. Voir [[ecrire-a-lucas]].
## Erreurs qui reviennent
- 2026-12-04 : « Playwright introuvable » sur le Mac alors que `~/.adsmove-tests` est là : le test comparait le chemin réel du python, identique entre venv et Homebrew. Vérifier un relanceur en le lançant pour de vrai, pas en le lisant. Corrigé (`sys.prefix`).
- 2026-12-04 : un échec de test « 8 s dépassées » n'est pas forcément un bug : vérifier d'abord que la cible existe vraiment (le modèle n'apparaît pas dans le profil, seulement dans la conversation ouverte depuis la ville).
- 2026-12-04 : test « profil : s'ouvre » en échec sur le Mac (tous les clics expirent), non reproduit dans le cloud avec le même état : ne pas conclure à un bug du QG sans le reproduire. Le test isole maintenant le profil (bouton injecté) et note l'étape exacte du parcours Messages → Sam.
- 2026-12-04 : « stop » de Lucas (10 h 21) lu seulement à 11 h 07, après une coupure. Un « stop / annule » de Lucas passe avant tout : on arrête, on ferme la tâche en `annulé`, sans revenir en arrière sur le code (d'autres corrections ont pu passer depuis), et on lui dit honnêtement quand on l'a lu.
- 2026-12-04 : à chaque reprise après coupure, lire d'abord les messages de Lucas qui me sont adressés (journal, `a: leo`) avant de continuer : un « stop / annule » peut être arrivé pendant la coupure.
- 2026-12-04 : « deux petits V » (Lucas) : on avait dit « coches » et « réparé » alors que Lucas voyait encore l'ancienne version. Avant de dire « réparé » : `curl localhost:4400/api/etat` (servie, prete) et comparer `?v=` de la copie servie avec `qg/index.html`. Le serveur du QG garde le code Python chargé au démarrage : une correction de `outils/local.py` ne compte qu'après relance. Une tâche Technique « en cours » (même la mienne de relecture) bloque la flèche : fermer la tâche d'abord, revérifier `prete`, puis écrire à Lucas. Dire ses mots à lui (« deux petits V »), pas les nôtres.
- 2026-12-04 : « j'ai pas compris » (Lucas) sur les adresses e-mail. Pas clair : adresses coupées (« contact@ » sans le domaine), mot « alias » jamais expliqué, détails techniques mêlés (point/tiret, Hostinger, place libre, factures, prospection), et rien ne disait que tout arrive dans sa boîte habituelle. À faire : dire d'abord ce que c'est pour lui, adresses en entier, un exemple concret de qui écrit, zéro détail de réglage.
- 2026-12-04 : 5e alias = postmaster@ proposé à Lucas, alors qu'une adresse technique ne doit pas prendre une place utile ; corrigé (factures@) dans le message « définitif ». Une norme technique ≠ un alias que Lucas choisit.
