---
tags: email, technique, messagerie
resume: Étape 1 de la messagerie (relève en lecture seule vers le Mac) : ce qui est fait, les tests, et le format des données pour l'onglet de Sam (étape 2).
---
# Messagerie, étape 1 : la relève (Malo, 2026-12-05)

Plan : [[plan]] (§5, étape 1). Outil : `outils/releve.py`. **Aucun envoi, aucun onglet** (étape 2 = Sam).

## Ce que fait l'outil

`python3 outils/releve.py` : copie les nouveaux e-mails de la Réception Hostinger sur le Mac, dans `entreprise/prive/messagerie/` (ignoré par git, dossier 700, fichiers 600).
- Lecture seule : `EXAMINE` + `UID SEARCH` + `UID FETCH (RFC822.SIZE)` + `BODY.PEEK[]` (ou `BODY.PEEK[HEADER]` au-delà de 25 Mo). Jamais SELECT, STORE, COPY, MOVE, EXPUNGE, APPEND.
- Incrémental par UID ; si le serveur change d'UIDVALIDITY, on repart de zéro. 1re relève : 500 derniers au plus.
- À chaque relève, met à jour `lu_sur_serveur` et `sur_serveur` des e-mails déjà gardés (rien n'est effacé du Mac).
- Terminal : des nombres seulement (nouveaux, gardés, par boîte). Jamais d'adresse, d'objet ni de contenu.
- Mot de passe : trousseau du Mac (service `adsmove-smtp`, via `courriers.py`). Codes de sortie : 0 relevé, 1 refusé, 2 trousseau vide, 3 serveur/coupure.

**Automatique depuis le 2026-12-05** : `local.py` la lance toutes les 5 min quand le QG tourne (voir [[routes]]).

## Tri par adresse

Sur À + Cc seulement (Delivered-To = toujours la nominative, ignoré). `boite` = la 1re de nos adresses trouvée dans l'ordre contact, info.annonceur, info.conducteur, partenaires, puis nominative ; aucune = `a_trier`. Toutes celles trouvées sont dans `adresses_recues`.

## Format des données (pour Sam, étape 2)

`entreprise/prive/messagerie/etat.json`
```json
{"version": 1, "uidvalidity": 123, "dernier_uid": 10, "derniere_releve": "2026-12-05T07:50:00+01:00", "nb": 10}
```
`entreprise/prive/messagerie/messages/<uid>.json` (un e-mail) + `<uid>.eml` (brut, pièces comprises) :

| Champ | Type | Sens |
|---|---|---|
| `uid` | int | numéro sur le serveur (clé) |
| `message_id`, `en_reponse_a`, `references` | str | pour répondre dans le fil (étape 4) |
| `date` | str ISO, heure de Bruxelles (`""` si illisible) | date de l'e-mail |
| `recu_le` | str ISO | heure de la relève |
| `de` | `{nom, adresse}` | expéditeur |
| `a`, `cc`, `repondre_a` | `[{nom, adresse}]` | adresses en minuscules |
| `objet` | str | |
| `texte` | str | texte brut (tiré du HTML s'il n'y a que du HTML) |
| `html` | str | HTML tel quel, ou `""` : **ne jamais l'injecter dans le QG** (contenu étranger) ; l'afficher dans un `iframe sandbox` sans scripts, ou s'en tenir à `texte` |
| `pieces` | `[{nom, type, taille}]` | pièces jointes (contenu dans le `.eml`) |
| `taille` | int | octets |
| `trop_gros` | bool (absent sinon) | > 25 Mo : en-têtes seulement |
| `adresses_recues` | `[str]` | nos adresses vues dans À/Cc |
| `boite` | `contact` \| `info.annonceur` \| `info.conducteur` \| `partenaires` \| `nominative` \| `a_trier` | adresse qui a reçu |
| `lu_sur_serveur` | bool | déjà lu par Lucas ailleurs (webmail, téléphone) |
| `sur_serveur` | bool | encore dans la Réception |
| `notre_envoi` | bool | copie d'un e-mail envoyé par le QG (voir plus bas) |

## Consignes pour l'étape 2 (Sam, et Malo pour `local.py`)

1. Le QG **local** seulement : `local.py` sert la liste sur une route à lui (jamais dans `etat.json`, que `qg.py construire` publie). Garde-fou 10 : la route vérifie `Origin` = localhost:4400 et un jeton de session donné à la page au chargement.
2. Relève automatique quand le QG tourne : `local.py` appelle `releve.relever()` (ou lance l'outil) à intervalle, sur un fil à part, avec l'interrupteur du garde-fou 8. Côté Malo, à faire avec l'étape 2.
3. Afficher « lu / non lu » **propre au QG** (le serveur n'est jamais modifié) : un fichier à part sur le Mac, pas dans les fiches de la relève (elles sont réécrites).
4. Le QG en ligne ne montre pas l'onglet.
5. `notre_envoi` reste faux tant que `courriers.py` ne garde pas le Message-ID à l'envoi : à ajouter à l'étape 4 (champ `message_id` dans le courrier). On ne se fie pas au « De @adsmove.be » (falsifiable). **Fait le 2026-12-05** (étape 4) : `courriers.py` et la messagerie gardent le Message-ID ; la relève copie aussi « Envoyés » (voir [[envoi]]).

## Tests (2026-12-05)

- **Faux serveur IMAP** (copie du dépôt sans .git) : 7 e-mails (contact@, Cc info.annonceur@ HTML seul + pièce, nominative, copie cachée, 2 alias + accents, mal formé), mauvais mot de passe (code 1), 2e relève sans nouveauté, e-mail arrivé / lu ailleurs / effacé du serveur, changement d'UIDVALIDITY, e-mail trop gros, serveur non local refusé. Commandes reçues : seulement CAPABILITY, LOGIN, EXAMINE, UID SEARCH, UID FETCH (SIZE, BODY.PEEK) et LOGOUT ; aucun e-mail passé lu.
- **Vraie boîte** (copie, puis le Mac) : 10 e-mails copiés ; non-lus 2 avant, 2 après. Par boîte : contact 5, info.annonceur 2, partenaires 1, à trier 2 (une copie cachée de nos envois, un e-mail sans destinataire visible). Rien dans etat.json ni le journal (vérifié en comparant objets et expéditeurs, sans les afficher : seules nos adresses publiques y figuraient déjà). `git add -A --dry-run` : aucun fichier de la messagerie.

## Relecture de Léo (2026-12-05) : OK, sans correction

- Lecture seule vérifiée dans le code : `select(readonly=True)` = EXAMINE, `UID SEARCH`, `UID FETCH (RFC822.SIZE)` puis `BODY.PEEK[]` / `BODY.PEEK[HEADER]` ; aucune commande qui modifie. Relancée pour de vrai : non-lus 2 avant, 2 après (compté par `essai_lecture.py`).
- Rien qui fuit : objets, Message-ID, adresses extérieures et débuts de texte des 10 e-mails cherchés dans les 889 fichiers suivis par git + `etat.json` + journal : une seule trouvaille, l'objet de **notre** e-mail d'essai du 5/12 (déjà écrit dans `outils/essai_mail.py`), pas un e-mail reçu. `git add -A --dry-run` : rien de `prive/`. Dossier 700, 20 fichiers 600, `.gitignore` couvre `entreprise/prive/`.
- Mot de passe : seulement le trousseau (`courriers.compte()` / `mot_de_passe()`) ; le faux serveur ne reçoit jamais le vrai.
- E-mails mal formés (vide, binaire, jeu de caractères inconnu, adresses cassées, date folle, multipart sans bord, pièce base64 cassée, majuscules dans l'adresse, HTML avec script) : aucun plantage, tri juste.
- `outils/essai_lecture.py` : **gardé** comme outil de diagnostic (STATUS sans rien ouvrir), noté dans [[envoi-emails]].
- À savoir (pas un bug) : si Hostinger renumérote la Réception (UIDVALIDITY), la copie du Mac est vidée puis refaite avec les 500 derniers au plus.
- Format pour l'onglet : fixé dans [[plan]] §7 (routes de `local.py` d'abord, côté Malo, puis l'onglet de Sam).
