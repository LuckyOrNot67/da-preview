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
