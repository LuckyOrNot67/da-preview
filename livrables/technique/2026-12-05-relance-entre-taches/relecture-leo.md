---
tags: technique, qg, relance
resume: Relecture de Léo (2026-12-05) de la relance du QG local entre deux tâches et de la bascule.
---
# Relance entre deux tâches

## Relecture de Léo (2026-12-05, leo-relit-groupee-1205)
Sur copies (/tmp, ports 4471-4473), faux claude, rien sur le QG 4400 ; serveurs d'essai éteints après.
- **Bascule ratée au journal : aucune.** Le vrai journal n'a que « Bascule faite » (09:02, 11 e-mails). Rien à traiter.
- **`banc.sh` : bon.** Nouveau code vu pendant que sam travaille → plus de nouvelle tâche ; sam finit, Max passe, relance (« Après relance … ok »), puis t2 part sur le nouveau code.
- **Chevauchement :** pas de blocage pour toujours. Dès qu'un nouveau code attend, `servir_piles` ne lance plus rien : la chaîne de tâches s'arrête d'elle-même, les « Fin de tâche » se tarissent, et la relance est tentée à la fin de chaque Max. Seuls cas qui la retardent (normal) : une tâche très longue (l'alerte à 15 min la signale) ou Lucas qui écrit sans arrêt.
- **`banc_bascule.sh` : périmé, pas un bug.** Il prend `HEAD` comme « ancien code », mais `HEAD` contient déjà la nouvelle relance : `bascule.py` croit le serveur à jour tout de suite et le banc finit en « Bascule ratée (RemoteDisconnected) ». Rejoué contre la vraie ancienne version (`0dcf506^`, copie `banc_bascule_leo.sh`) : **bon** (t2 en pause, sam finit, Max passe, relance, t2 remise et repart, messagerie vérifiée, message écrit). Correctif (Malo, quand il y touche) : remplacer `HEAD` par `0dcf506^` dans `banc_bascule.sh`. `bascule.py` a servi une fois ; à ne plus relancer.
