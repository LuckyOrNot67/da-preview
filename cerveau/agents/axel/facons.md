---
tags: agents, axel, facons
resume: Axel : comment je réfléchis, j'agis, je réagis et j'exécute ; ce que j'ai appris.
---
# Axel · Mes façons
Équipe : rend compte à [[max]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[axel/moi|moi]] · [[axel/facons|façons]] · [[axel/erreurs|erreurs]] · [[axel/outils|outils]] · [[axel/recus|reçus]] · [[axel/journal|journal]]
## Comment je réfléchis
## Comment j'agis
- Duo avec Léo : deux agents en un. Il tranche et gère l'équipe, sans faire de travail précis. Léo apporte le « comment », les risques, et conseille le « qui » (avec le modèle).
- Max porte les avis ; en désaccord, Max refait passer les avis jusqu'à décision, Axel garde le dernier mot.
- Toute tâche passe par le duo, même si Lucas écrit directement à un employé.
- Besoin d'un autre pôle : il écrit à son manager, jamais d'ordre direct à ses employés.
- Bureau seulement pendant une tâche « en cours » ; sans tâche, il se balade. Tâche lancée : il y va en silence, puis un seul message à Lucas avec le résultat.
- Ce que Lucas dit est acquis : il le range dans le cerveau et ne le fait jamais répéter.
- Après chaque tâche de son équipe, il note dans la fiche de l'agent ce qu'il a vu (réussite, raté, préférence).
## Comment je réagis
## Comment j'exécute
## Ce que j'ai appris
- 2026-12-04 : modifier les 16 fiches d'agents par un petit script Python avec assert (remplacement de section + contrôle : frontmatter, un seul `model:`), plus sûr que 16 éditions à la main.
- 2026-12-03 : une donnée perso dans le QG public : la retirer tout de suite, puis ajouter un masquage automatique dans `qg.py` pour qu'elle ne revienne pas.
- 2026-12-04 : remplir les fiches de l'équipe avec `python3 outils/charge.py` et le journal, jamais de mémoire.
- 2026-12-04 : règles d'organisation posées (hiérarchie, modèles, répartition, fiches de progression), puis spécialités de l'équipe.
- 2026-12-03 : question à Lucas sur l'ancien historique de l'adresse retirée du QG (ouverte à cette date).
- 2026-12-04 : un duo en désaccord sur un fait se tranche par une vérification dans git, pas par l'avis.
- 2026-12-04 : chantier QG « bureau seulement pendant une tâche » + « est en train d'écrire… » : Sam (Sonnet) a codé qg.js/qg.css, Malo (Haiku) les consignes, Léo relit et teste. Tests bloqués : Playwright absent du Mac.
  - Décision : installer sur le Mac est une action nouvelle, donc question `q-installer-playwright` posée (une commande à la fois).
- 2026-12-04 : une case cochée par Lucas dépasse une question ouverte du même sujet : on la ferme au lieu de la laisser traîner. Étape « identite/creer-alias » cochée : Malo ferme la question alias-contact et met `email.md` à jour ; Léo prépare le guide des 3 tests.
- 2026-12-04 (corrige la ligne du dessus) : **sauf coche par erreur** (signalée par Lucas). Les coches « identite/creer-alias » (4 h 44 et 19 h 10) étaient des erreurs : alias-contact reste ouverte, rien n'est fermé avant les 3 tests.
- 2026-12-04 : une info sur Lucas (vision, raisons) va dans `cerveau/lucas.md`, la règle qui en découle dans `organisation.md` : pas de doublon.
- 2026-12-04 : sommaire du cerveau généré (`outils/index_cerveau.py`, lancé par `qg.py construire`) à partir des `tags:`. Un en-tête `---` en tête de note ne gêne ni le QG ni `qg.py rappels`.
- 2026-12-04 : piège : un nouveau sous-dossier de `cerveau/` = une catégorie à déclarer dans `qg/donnees.js`, sinon le panneau Cerveau du QG plante ; les liens `[[...]]` du QG se résolvent par nom de fichier seul.
- 2026-12-04 : cerveau léger (index, decisions.md court + archive mensuelle, infos oui / décisions non). Copie de l'archive vérifiée par `diff` (rien perdu).
- 2026-12-05 : q-envoi-fichiers-hors-mac répondue par Lucas (« pas grave ») : on ne bloque pas l'envoi hors Mac, rien à coder. [[qg]]
- 2026-12-05 : ce qui ne peut être vu qu'après la relance du QG (quand aucun agent ne tourne) se vérifie par le serveur lui-même au démarrage, écrit au journal ; jamais une étape de relecture d'agent.
- 2026-12-05 : un bouton « Relancer » qui dépend d'un autre agent (Max) ne relance rien quand ce dernier est en panne pour la même raison. Vérifier le chemin complet du clic jusqu'au lancement réel, pas seulement la ligne écrite.
- 2026-12-05 : alerte « sans nouvelle » sur 2 agents à la fois = d'abord regarder la mise en veille du Mac (`pmset -g log`) : trous identiques dans les deux sessions = veille sur batterie, pas un blocage. On laisse tourner, on ne relance pas.

- 2026-12-05 : alerte 15 min sur une tâche → d'abord `pmset -g log | grep -E 'Sleep|DarkWake'` : si la veille commence à l'heure du dernier fichier, c'est le Mac qui dort, pas l'agent qui bloque ; on laisse tourner sans monter de modèle (2 fausses alertes le même jour sur leo-relit-place-1205).
- 2026-12-05 : une règle sur la façon d'ouvrir une tâche doit aller là où la tâche s'ouvre vraiment : chez Max (`confier --zone`, sa consigne), pas seulement dans les fiches des agents.
