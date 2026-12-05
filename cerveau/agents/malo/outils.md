---
tags: agents, malo, outils
resume: Malo : mes outils, commandes qui marchent, pièges et notes préférées.
---
# Malo · Mes outils
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[malo/moi|moi]] · [[malo/facons|façons]] · [[malo/erreurs|erreurs]] · [[malo/outils|outils]] · [[malo/recus|reçus]] · [[malo/journal|journal]]
## Mes outils
- Claude Code, GitHub, Terminal ; `python3 outils/qg.py` (journal, boîte, état du QG), `local.py`, `publier.sh` + `fusion_journal.py` (sauvegarde), `charge.py`, `courriers.py`, `apercu.py`.
- Les mots de passe restent dans le trousseau du Mac de Lucas, jamais dans le dépôt.
## Commandes qui marchent
- 2026-12-05 [global:outils] [global:memoire] : `python3 outils/qg.py chercher <mots> [--agent <nom>] [--json]` fouille tout le cerveau (global, cerveaux perso, archives) ; code 1 = rien trouvé. Lecture seule.
## Pièges des outils
## Mes notes préférées
- [[envoi-emails]] : la mécanique d'envoi (à corriger : elle parle encore de `global@`).
- [[qg]] : le mode local, le QG et la sauvegarde.
- [[email]] : le projet e-mail (boîte, alias, décisions).
- [[organisation]] : règles d'équipe, modèles et duo.
- [[decisions]] : décisions de Lucas en vigueur, à relire avant de proposer une étape.
- 2026-12-05 : `local.py` : `modele_agent(agent)` lit `model:` dans `.claude/agents/<agent>.md` pour la reprise après coupure (sonnet par défaut) ; Max reste `--model sonnet`. Le CLI `claude -p … --model claude-opus-5-5` est accepté (essai réel, réponse OK).
- 2026-12-05 : `courriers.py` : e-mails dans `entreprise/prive/courriers/` ; identifiant = champ compte du trousseau `adsmove-smtp` (`compte()`). `essai_mail.py` : range boîte + mot de passe (vérifiés auprès d'Hostinger sans envoi) et dépose l'e-mail d'essai de contact@. Tests : `ADSMOVE_TROUSSEAU` (autre élément) + `ADSMOVE_SMTP_TEST` (faux serveur).
