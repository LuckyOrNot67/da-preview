---
tags: technique, qg, alerte, modeles
resume: Relecture de Léo (2026-12-05) du point auto toutes les 10 min et de l'alerte à 15 min (malo-alerte-15min).
---
# Point auto et alerte à 15 min (Malo, malo-alerte-15min)

## Relecture de Léo (2026-12-05, leo-relit-groupee-1205)
Code relu : `suivre_tache` / `point_tache` dans `local.py`, `outils/avant_lancer.py`, `lancer.sh`. Le banc de Malo (14 cas) n'a pas été gardé dans un fichier : rejoué à ma façon dans `banc_leo_alerte.py` (copie /tmp, horloge simulée) et `banc_leo_lancement.sh` (copie, port 4474, faux claude). Rien sur le QG 4400, tout éteint après.
- **Bon (17/22)** : rien à 9 min ; point auto à 10 min et 20 min ; **le point auto ne réveille pas Max** (pas `a_traiter`, `prendre()` ne le voit pas, `distribuer` pas appelé) ; seule l'alerte « Point à 15 min » réveille Max ; une seule alerte par silence, réarmée quand l'agent reparle ; fichier modifié = activité ; index du cerveau et `entreprise/` ignorés ; lignes `auto` ne comptent pas comme nouvelles ; duo par pôle juste (lea → noah cc hugo, tom → jade cc iris, lina → eva cc paul, malo → leo cc axel).
- **lancer.sh** : pas de QG → lance (0) ; QG au repos → lance (0) ; tâche en cours → prévient, ne coupe rien, ouvre le QG (3). Bon.
- **Bug 1 (à corriger, Malo)** : **un bras droit bloqué s'alerte lui-même.** Tâche de leo → message « à leo, cc axel » ; pareil noah, jade, eva. Il doit aller au manager. Correctif dans `point_tache` :
  `dest, cc = (manager, []) if agent == bras else (bras, [] if agent == manager else [manager])`, puis `"a": dest, "cc": cc` et le texte avec le nom de `dest`. Ajouter les 4 cas au banc.
- **Bug 2 (à corriger, Malo)** : **deux agents en même temps, le fichier de l'un cache le silence de l'autre.** sam modifie un fichier à 14 min, malo muet depuis 15 min → pas d'alerte pour malo (seulement un point). Avec 4 agents en parallèle, c'est le cas courant : l'alerte ne partirait presque jamais. Correctif simple : quand plusieurs tâches tournent (`len(travailleurs) > 1`), ne compter que les fichiers du chantier de l'agent (ses zones, `journal_qg.zones_de`, ex. `qg/` pour qg, `outils/` pour outils) ou, à défaut, seulement ses lignes au journal. Une fausse alerte ne coupe rien ; une alerte manquée, si.
- Après correction : rejouer `banc_leo_alerte.py` (attendu 22/22) et `banc_leo_lancement.sh`.
- Préparer la copie avant : `rsync -a --delete --exclude .git --exclude entreprise/prive --exclude livrables ./ /private/tmp/leo-alerte/` puis `python3 livrables/technique/2026-12-05-alerte-15min/banc_leo_alerte.py`.
