---
tags: agents, organisation, qg, memoire
resume: Gabarit de la fiche de chaque agent (cerveau/agents/<nom>.md) : sections fixes lues par le QG pour le profil.
---
# Gabarit de la fiche agent

Un seul fichier `cerveau/agents/<nom>.md` par agent (le journal détaillé reste à part : `journal-<nom>.md`, lié depuis la fiche).
Les titres ci-dessous sont **exacts** : le QG (`outils/qg.py`) les lit pour fabriquer le profil. Un point = une ligne commençant par `- `, courte (une phrase).
Section absente ou vide : le QG l'ignore, rien ne casse. Pas de secret, pas de donnée de personne.

```
---
tags: agents, <pôle>, <thèmes>
resume: Fiche de <Prénom> (<titre>) : ce qu'il fait, ce qu'il a appris.
---
# <Prénom> · <titre>
Modèle habituel : … Rend compte à : … Journal détaillé : [[journal-<nom>]].

## Ce que je fais
- (mon rôle en 2 à 4 points)

## Mes outils
- (scripts, fichiers, commandes que j'utilise)

## Mes points forts
- (ce pour quoi on me confie une tâche)

## Mon organisation
- (comment je travaille : ordre, vérifications, quand je m'arrête)

## Mes notes préférées
- [[note-du-cerveau]] : pourquoi elle me sert

## Ce que j'ai appris
- AAAA-MM-JJ : savoir-faire, astuce qui marche (ajouter 1 à 2 lignes après chaque tâche)

## Mes erreurs
- AAAA-MM-JJ : ce qui a raté et à ne plus refaire

## Mes 3 dernières tâches
- AAAA-MM-JJ : tâche, résultat (remplie à la main en fin de tâche ; les 3 plus récentes seulement)
```

## Ce que le QG en fait (`etat.json`, par agent)
- `memoire` : `{fais, outils, forts, organisation, appris, erreurs, taches}`, chacun une liste de phrases courtes.
- `prefere` : les notes de « Mes notes préférées » qui existent dans le cerveau (`f`, `chemin`).
- `tachesRecentes` et `occupe` : calculés depuis `entreprise/journal.jsonl` (le journal fait foi, pas la fiche).

Voir : [[organisation]]
