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
- 2026-12-05 : banc local.py : copie rsync sans .git ni entreprise/prive, faux claude en tête du PATH, PORT libre, QG_SANS_SAUVEGARDE=1, ADSMOVE_TROUSSEAU=inexistant ; faux serveur IMAP = livrables/technique/2026-12-05-messagerie/banc/faux_imap.py. Tester une boucle : `import local`, raccourcir la constante, lancer le fil 3 s.
- 2026-12-05 [global:outils] [global:memoire] : `python3 outils/qg.py chercher <mots> [--agent <nom>] [--json]` fouille tout le cerveau (global, cerveaux perso, archives) ; code 1 = rien trouvé. Lecture seule.
- `pmset -g log | grep -E "Sleep|Wake|DarkWake"` : heures réelles de veille et de réveil du Mac (pour rejouer un cas).

## Pièges des outils
## Mes notes préférées
- [[envoi-emails]] : la mécanique d'envoi (à corriger : elle parle encore de `global@`).
- [[qg]] : le mode local, le QG et la sauvegarde.
- [[email]] : le projet e-mail (boîte, alias, décisions).
- [[organisation]] : règles d'équipe, modèles et duo.
- [[decisions]] : décisions de Lucas en vigueur, à relire avant de proposer une étape.
- 2026-12-05 : `local.py` : `modele_agent(agent)` lit `model:` dans `.claude/agents/<agent>.md` pour la reprise après coupure (sonnet par défaut) ; Max reste `--model sonnet`. Le CLI `claude -p … --model claude-opus-5-5` est accepté (essai réel, réponse OK).
- 2026-12-05 : `courriers.py` : e-mails dans `entreprise/prive/courriers/` ; identifiant = champ compte du trousseau `adsmove-smtp` (`compte()`). `essai_mail.py` : range boîte + mot de passe (vérifiés auprès d'Hostinger sans envoi) et dépose l'e-mail d'essai de contact@. Tests : `ADSMOVE_TROUSSEAU` (autre élément) + `ADSMOVE_SMTP_TEST` (faux serveur).
- 2026-12-05 : `essai_lecture.py` : lecture seule de la boîte Hostinger (STATUS INBOX, codes 0 lu / 1 refusé / 2 trousseau vide / 3 injoignable). Test : `ADSMOVE_IMAP_TEST=hote:port` (faux serveur sans chiffrement). imaplib n'envoie que de l'ASCII : mot de passe accentué → AUTHENTICATE PLAIN en UTF-8.
- 2026-12-05 : doc GitBook (docs.hostinger.com) : ajouter `.md` à l'adresse d'une page donne le texte brut ; la spécification complète de l'API Mail est à https://api.mail.hostinger.com/openapi/openapi.json (chercher un champ dans `components.schemas`).
- 2026-12-05 : `local.py` : `controle_apres_relance()` + `version_code()` (empreinte courte du code chargé). Le serveur est créé (en écoute) avant `serve_forever`, le contrôle part dans un fil seulement si `relancee`. Envoyer un faux Host : `http.client` `putrequest(..., skip_host=True)` puis `putheader("Host", …)`.
- 2026-12-05 : message de limite Claude : le texte exact est dans les sessions `~/.claude/projects/<dossier>/*.jsonl` (lignes `isApiErrorMessage: true`, `error: rate_limit`), ex. « You've hit your session limit · resets 9:30pm (Europe/Brussels) », « … weekly limit · resets Nov 10 at 10am (…) ». `local.py` : `lire_sortie`, `heure_retour`, `noter_limite`, `entreprise/.limite.json`, `limite` dans /api/etat.
- 2026-12-06 : lire une page web côté serveur sans piège : résoudre le nom soi-même (`getaddrinfo`), refuser toute IP non publique, puis se connecter À CETTE IP (classe HTTPConnection dont `connect()` vise l'IP, SNI = le nom) ; refaire à chaque redirection. Chercher une adresse précise dans 2 Mo : jamais de regex « [chars]+@ » (quadratique sur une longue suite de lettres), chercher l'adresse exacte (re.escape) et retirer les balises avec `<[^<>]*>`.
