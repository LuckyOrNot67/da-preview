---
tags: email, technique, messagerie, qg, routes, agents
resume: Serveur de la refonte E-mails (Malo, 2026-12-06) : outils/redaction.py + routes de local.py, file de préparation, agent de rédaction sans outil, versions, flux, envoi ; banc 70/70 sur faux claude. Ce qui s'ajoute au contrat v2 et ce qui reste.
---
# Serveur de la refonte E-mails (Malo, 2026-12-06)

Contrat suivi : [[contrat]] v2 (§3 à §5, §7 partie Malo). Méthode : [[methode]].
Code : `outils/redaction.py` (nouveau) + routes dans `outils/local.py`. Banc : `banc/tester_serveur.py` + `banc/faux_claude.py` → **70/70** (rejoué 2 fois).
Anciens bancs rejoués : `tester_envoi.py` 49/49, `tester_onglet.py` 33/33, `tester_emails.py` 53/53 (une fois 52/53 au 1er passage, vert au 2e : timing Playwright), `tester_qg.py` vert.

## Ce qui est en place
- **Routes du contrat §5** : `GET liste`, `GET <id>`, `GET <id>/flux`, `POST <id>/discuter|brouillon|revenir|prendre|envoyer|sans-reponse|reessayer`, `POST nouveau`. Jeton + Host + Origin comme avant (refus testés sur liste, fiche, flux, discuter, envoyer).
- **Agent de rédaction** : `claude -p --tools "" --strict-mcp-config --no-session-persistence --disable-slash-commands --output-format stream-json --verbose --include-partial-messages --model sonnet --json-schema …`, consigne en `--system-prompt`, e-mail sur l'entrée (jamais dans la ligne de commande, visible dans `ps`). Dossier vide à part, clé API retirée de l'environnement (abonnement seulement). Jamais `--bare`.
  - S'il annonce un outil au démarrage (autre que `StructuredOutput`) ou un serveur MCP : coupé, échec.
  - Balises de fin dans l'e-mail neutralisées (`</email>` écrit par l'expéditeur ne ferme pas le bloc).
- **File** : un agent à la fois ; révisions de Lucas d'abord ; plafond **20 préparations/h** (compté sur le disque, gardé après relance) ; au-delà l'e-mail attend (`file: true`). Une demande de Lucas passe même plafond atteint.
- **90 s** au plus ; planté, JSON hors schéma, délai dépassé → `echec` + raison ; Réessayer.
- **Un seul lancement par e-mail** : marqueur `prep_lance` posé avant le lancement. QG coupé pendant un travail → au redémarrage, `echec` « interrompue » (préparation) ou un mot de l'agent (révision), jamais relancé seul ; l'agent resté seul est coupé (seulement si ce numéro est encore un `claude --json-schema`).
- **Verrou de version** : révision appliquée seulement si la dernière version est sa base, sinon `proposition` ; préparation jamais sur un brouillon « toi » ; modif à la main refusée (409) pendant que le texte se remplit ; une version « toi » par session d'édition.
- **Envoi** : via `envoi.py` (un clic = un envoi, double clic testé), version n = la dernière, `de` = `de_impose` (normal, plusieurs, copie cachée, suite du fil testés). Nouvel e-mail : « De » parmi les 4 alias.
- **Rien dehors** : fiches dans `entreprise/prive/messagerie/redaction/` (700/600) ; grep du mot unique du banc : rien dans la copie du dépôt (journal, etat.json) ni dans le terminal du QG.

## Ajouts au contrat (à valider par Léo avant que Sam s'en serve)
1. `GET liste` rend aussi `preparation {active, raison, plafond, lances_heure, en_file}` et `en_ce_moment {travaux, en_attente, dernier}` (colonne de gauche v3 « En ce moment »).
2. `travail` porte `type` et `file` (vrai = en attente, pas encore commencé). `discuter` et `reessayer` rendent ce `travail`.
3. Flux : en plus de `texte_partiel` / `fin` / `echec` / `proposition` : `debut`, `attente` (toutes les 15 s, garde la connexion), `annule` ; `fin` peut porter `question` ou `sansrep` ; chaque fin porte `etat`.
4. `GET liste?dossier=brouillons` : nouveaux e-mails pas encore partis (le contrat ne disait pas où ils vont).
5. Envoyés : `id` = `s-<uid>` (copie du serveur) ou `b-…` (envoi du QG), lisibles par `GET /api/messagerie/<id>`.
6. `POST reglages` accepte `preparation: vrai/faux` (interrupteur, comme relève et envoi).
7. `GET /api/messagerie/<uid>` garde les anciens champs (écran v1 de Lucas) **et** ajoute ceux du contrat : aucune clé en commun, l'écran actuel continue de marcher jusqu'à l'écran de Sam.

## Choix faits (à confirmer par le duo)
- **Seuls les e-mails arrivés après la mise en marche sont préparés tout seuls** (sinon les 500 anciens partiraient : 25 h d'abonnement). Daté de plus d'un jour avant la mise en marche = ancien, même relu plus tard (Réception renumérotée). Un ancien est « sansrep » ; « Réessayer » le prépare à la demande.
- La proposition « sans réponse » de l'agent le passe directement en `sansrep` (hors « À traiter »), avec sa raison dans la discussion. Si le duo préfère qu'il reste à traiter, c'est une ligne à changer.
- Réception renumérotée par le serveur : les fiches de rédaction de l'ancienne numérotation sont ignorées (jamais un brouillon sur le mauvais e-mail).

## Mise en marche (rien ne tourne aujourd'hui)
- La préparation ne démarre que si `outils/consigne-redaction.md` existe (consigne du pôle Suivi commercial, tâche 1 de la méthode). **Ne pas poser ce fichier avant la relecture sécurité de Léo** : dès qu'il est là, les nouveaux e-mails partent en préparation.
- Sans lui : `discuter` et `reessayer` répondent 503 « consigne de rédaction pas encore prête » ; modifier à la main et envoyer marchent.
- Le QG de Lucas prendra ce code à sa prochaine relance automatique (quand personne ne travaille).

## Ce que le banc ne prouve pas (pour la relecture de Léo)
- Le format réel du flux de `claude` avec `--json-schema` : je lis les deux formes (`input_json_delta` d'un outil `StructuredOutput`, ou `text_delta`) et `structured_output` / `result` à la fin ; un vrai `claude -p` m'a été refusé (c'est ton essai, contrat §7).
- La liste `tools` réelle annoncée au démarrage : si elle contient autre chose que `StructuredOutput`, l'agent sera coupé (échec visible, pas de fuite) : à regarder à ton essai.
- Les réglages **utilisateur** de Claude Code (`~/.claude`, crochets) s'appliquent encore dans le dossier vide ; à toi de juger s'il faut `--setting-sources` (pas essayé).
- Le délai réel (10-40 s estimé).
