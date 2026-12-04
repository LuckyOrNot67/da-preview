---
tags: agents, journal, technique
---
# Journal de Sam (QG)

## 2026-12-03 · Règle du bureau

- Demande de Lucas (via Max) : quand un agent travaille, il est au bureau ; s'il était dehors, il dit « Je vais au bureau et je travaille »
  et ne répond qu'une fois arrivé ; il ne repart qu'après 10 minutes sans rien.
- Fait dans `qg/qg.js` (activité par agent, messages gardés de côté jusqu'à l'arrivée, filet de sécurité), `qg/kit.js` (bulle de parole),
  `qg/donnees.js` (texte de la cafétéria). Règle écrite dans [[qg]], section « Bureau ».
- Appris : avant, seul une tâche « en cours » gardait l'agent au bureau ; les messages n'y comptaient pas.
- Appris : `requestAnimationFrame` s'arrête quand l'onglet est caché : ne jamais faire dépendre l'affichage d'un message de l'animation seule.
- Pas pu lancer le navigateur de test dans cette session (commandes refusées) : vérification à refaire.
