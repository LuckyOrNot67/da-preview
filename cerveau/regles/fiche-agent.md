---
tags: agents, organisation, qg, memoire
resume: Gabarit du cerveau personnel de chaque agent (dossier cerveau/agents/<nom>/, 6 notes) et du renvoi <nom>.md.
---
# Gabarit du cerveau d'un agent

Décision de Lucas (2026-12-04, nuit) : chaque agent a **son propre cerveau**, en plus du cerveau global. Cahier des charges technique : [[cerveau-agents]].
Un dossier `cerveau/agents/<nom>/` avec **6 notes**, ~40 lignes maximum chacune (en-tête compris). L'ancien `cerveau/agents/<nom>.md` devient un **renvoi** (il garde les liens `[[<nom>]]`).
Les titres `##` ci-dessous sont **exacts** : `outils/qg.py` les lit. Un point = une ligne `- ` courte (une phrase, 280 caractères max).
Lignes datées : `- AAAA-MM-JJ : texte`. On **ajoute en bas** (sauf « Mes 3 dernières tâches » : la plus récente en haut, 3 lignes).
Liens : notes globales `[[qg]]` ; mes notes `[[<nom>/erreurs]]` ; un agent `[[axel]]` (son renvoi). Pas de secret, pas de personne (dépôt public).

## En-tête et 2 premières lignes (les 6 notes)
```
---
tags: agents, <nom>, <moi|facons|erreurs|outils|recus|journal>
resume: <une ligne : ce que contient cette note pour cet agent>
---
# <Prénom> · <Qui je suis | Mes façons | Mes erreurs | Mes outils | Ce qu'on m'a transmis | Mon journal>
Équipe : manager [[<manager>]] · bras droit [[<bras-droit>]] · pôle <pôle>
Mon cerveau : [[<nom>/moi|moi]] · [[<nom>/facons|façons]] · [[<nom>/erreurs|erreurs]] · [[<nom>/outils|outils]] · [[<nom>/recus|reçus]] · [[<nom>/journal|journal]]
```
Manager : « rend compte à [[max]] » à la place de « manager ». Bras droit : « bras droit (moi) ». Max : « Équipe : [[organisation]] ».

## moi.md · qui je suis
- `## Qui je suis` : modèle habituel, pôle, à qui je rends compte (1 à 2 lignes).
- `## Ce que je fais` : mon rôle en 2 à 4 points, et ce que je ne fais pas (→ qui).
- `## Ma valeur pour adsmove` : ce que j'apporte au but de Lucas (ex. `- Sans moi, les relances partent en retard et les prospects refroidissent.`).
- `## Mes points forts` : pourquoi on me confie une tâche.
- `## Là où j'ai besoin d'aide` : `- 2026-12-04 : les tests en navigateur 3D (lents) → demander la méthode à [[leo]].`
- `## Ce que j'aime / n'aime pas` : préférences (`- J'aime : un seul gros lot testé. N'aime pas : les petites retouches sans test.`).

## facons.md · comment je réfléchis, agis, réagis, exécute
- `## Comment je réfléchis` : `- Je lis l'existant (grep du nom) avant d'écrire une ligne.`
- `## Comment j'agis` : ordre de travail, vérifications (reprend l'ancien « Mon organisation »).
- `## Comment je réagis` : si ça bloque, si Bash est refusé, si je galère (`- Bloqué 20 min : je m'arrête, je note où j'en suis, je demande à [[leo]].`).
- `## Comment j'exécute` : ma liste « avant de dire fini » (`- Console sans erreur rouge, capture ordinateur + téléphone.`).
- `## Ce que j'ai appris` : `- 2026-12-04 : piège CSS grille : minmax(0,1fr) sinon la zone de texte déborde sur téléphone.`

## erreurs.md · toutes mes erreurs
- `## Mes erreurs` : `- 2026-12-04 : fonction déclarée deux fois, QG noir chez Lucas. Cause : pas testé. À ne plus faire : ouvrir la page avant d'annoncer.`
- `## Erreurs qui reviennent` : une erreur vue plusieurs fois, regroupée : `- Annoncer sans tester (2026-12-03, 2026-12-04 ×4) → règle : test d'abord.`
- On ne supprime jamais une erreur : trop de lignes → on regroupe dans « qui reviennent » (dates gardées) ou on archive (voir [[cerveau-agents]]).

## outils.md · tous mes outils
- `## Mes outils` : `- Navigateur de test : python3 -m http.server 4400 + Playwright (Chromium).`
- `## Commandes qui marchent` : `- python3 outils/qg.py construire : contrôle de syntaxe rapide de qg.py.`
- `## Pièges des outils` : `- 2026-12-04 : keyboard.type ~1,6 s par touche en swiftshader : utiliser insertText.`
- `## Mes notes préférées` : `- [[qg]] : ce que je teste dans le QG.` (seulement des notes globales qui existent)

## recus.md · ce qu'on m'a transmis (manager, bras droit)
- `## Pistes et astuces` : **de qui, date, astuce** : `- 2026-12-04 · de [[leo]] : simuler le mode local avec page.route sur **/api/etat.`
  Suivi optionnel en fin de ligne : ` (appliqué 2026-12-05)`.
- `## Remarques et formations` : après un échec ou un « Relancer » : `- 2026-12-04 · de [[axel]] : tâche relancée ; faute = pas de test ; réexpliqué : tester avant d'annoncer.`
- `## Montées de modèle` : `- 2026-12-04 · de [[leo]] : Opus refusé pour le lot 2 (tâche courte) ; Léo revérifie à la fin.`
- Seuls le manager, le bras droit du pôle (et Max pour l'organisation) écrivent ici, via `outils/transmettre.py`.

## journal.md · ce que j'ai fait
- `## Mes 3 dernières tâches` : exactement 3, la plus récente en haut : `- 2026-12-04 : refonte Plan/Tâches, testé ordi + téléphone.`
- `## Journal` : une ligne par tâche, ajout en bas : `- 2026-12-04 : lot 2 (échecs, Relancer) · Sonnet · testé · fait.`
- `## À trier` : ce que la migration n'a pas su ranger (l'agent le déplace à sa prochaine tâche).
- Trop long : les plus anciennes lignes partent dans l'archive [[journal-<nom>]] (fichier existant, hors du dossier).

## Renvoi `cerveau/agents/<nom>.md` (après migration)
```
---
tags: agents, <pôle>
resume: <resume de moi.md>
renvoi: cerveau/agents/<nom>/
---
# <Prénom> · <titre>
Mon cerveau est un dossier : [[<nom>/moi|qui je suis]] · [[<nom>/facons|mes façons]] · [[<nom>/erreurs|mes erreurs]] · [[<nom>/outils|mes outils]] · [[<nom>/recus|ce qu'on m'a transmis]] · [[<nom>/journal|mon journal]]
Équipe : manager [[<manager>]] · bras droit [[<bras-droit>]] · archive : [[journal-<nom>]]
```

Voir : [[cerveau-agents]] · [[organisation]]
