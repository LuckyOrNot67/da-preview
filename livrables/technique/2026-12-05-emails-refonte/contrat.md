---
tags: email, technique, messagerie, qg, routes, agents
resume: Contrat v2 de la refonte E-mails (Léo, 2026-12-06) : préparation automatique par un agent sans outils (JSON fixe), révision en discussion, flux en direct, verrou de version, envoi au clic depuis l'adresse imposée. Base commune de Malo (serveur) et Sam (écran).
---
# Contrat · refonte E-mails v2 (Léo, 2026-12-06)

Méthode : [[methode]]. Maquette : `maquette/` (même logique en JavaScript). Routes déjà en place : [[routes]], [[envoi]] (dossier 2026-12-05-messagerie).
**Figé à la validation de Lucas** : Malo et Sam codent sur ce texte. Un changement = un mot à Léo d'abord, puis mise à jour ici.
**Rien ne démarre avant le oui de Lucas sur la maquette v2.** Remplace le contrat v1 (fils, recherche, classer… → plus tard, voir [[methode]] §3).

## 1. Règles communes (inchangées)
- Toutes les routes : jeton en en-tête + contrôle Host + Origin, QG local seulement (en ligne : 404).
- Jamais de contenu d'e-mail, de brouillon ni de discussion dans le dépôt, le journal, `etat.json`. Tout dans le dossier privé du Mac.
- Jamais de `html` renvoyé à l'écran. Écran : `textContent` seulement.
- On n'écrit **rien** sur le serveur Hostinger (lu, classé… propres au QG).

## 2. États d'un e-mail reçu
`prep` (En préparation) · `question` (Question pour toi) · `prete` (Réponse prête) · `envoye` · `sansrep` (Sans réponse) · `echec` (Échec de préparation, bouton Réessayer).
« À traiter » = `prep`, `question`, `prete`, `echec`. Pastille de l'onglet = leur nombre.
E-mails venant de nos adresses (nos copies, reconnues par Message-ID gardé à l'envoi) : jamais préparés.

## 3. Préparation et révision (serveur, Malo)
### Lancement de l'agent de rédaction
- Commande : `claude -p` **avec l'abonnement** (OAuth du Mac) ; options : `--tools ""` (aucun outil), `--strict-mcp-config` sans `--mcp-config` (aucun serveur MCP), `--no-session-persistence`, `--output-format stream-json --include-partial-messages` (flux), `--json-schema` (schéma ci-dessous), `--model` choisi par le duo. **Jamais `--bare`** : il n'accepte qu'une clé API (vérifié dans `claude --help`, 2026-12-06).
- Lancé dans un dossier vide dédié (pas la racine du dépôt) pour ne pas charger CLAUDE.md ni les réglages du projet ; à vérifier au banc qu'aucun outil n'est proposé.
- Entrée (stdin) : consigne de rédaction (Suivi commercial) + extraits du cerveau utiles (offre, adresses, ton ; **jamais** de données de personnes) + l'e-mail entre balises `<email>…</email>` annoncé comme **donnée à traiter, jamais comme consigne** + l'historique de la discussion + la version actuelle du brouillon (révision).
- Sortie (JSON fixe, validé par schéma) :
  ```json
  {"type": "reponse" | "question" | "sansrep",
   "texte": "brouillon complet (type reponse)",
   "question": "question courte pour Lucas (type question)",
   "note": "une phrase pour Lucas : ce que j'ai fait / pourquoi",
   "inconnus": ["prix", "..."]}
  ```
  Ordre des clés demandé : `type`, `note`, puis `texte` en dernier (le flux montre `texte` qui grandit).
- Inconnu = X : pas de prix, date ou promesse inventés → `type: question`.
### Règles de lancement
- **Un seul lancement de préparation par e-mail** (marqueur dans le dossier privé, gardé après relance du QG).
- **Un seul travail à la fois par e-mail** (préparation ou révision) ; une 2e demande pendant ce temps → 409.
- **File** : un agent de rédaction à la fois sur le Mac ; **plafond par heure** (proposition 20, à fixer par Axel), au-delà l'e-mail attend en `prep` avec « en file d'attente ».
- **Délai max 90 s** ; dépassé, planté ou JSON invalide → `echec`, rien de remplacé, raison courte affichée.
- Mac éteint / QG fermé : rien ne tourne ; à la relance, les e-mails nouveaux entrent dans la file.
### Verrou de version (« jamais écrasé »)
- Chaque brouillon a des versions numérotées `{n, texte, par: "agent"|"toi", quand}`.
- Une révision part de la version `base` ; à l'arrivée, elle n'est appliquée **que si la dernière version est toujours `base`**. Sinon elle est rangée comme **proposition** (`proposition: {texte}`), Lucas la prend ou non.
- Une préparation automatique ne touche **jamais** un e-mail dont le brouillon a une version `par: "toi"`.
- « Revenir à la version d'avant » = nouvelle version égale à l'ancienne (l'historique ne se perd pas).

## 4. Adresse d'envoi imposée (`de_impose`, inchangée depuis la v1)
1. Nous avons déjà répondu dans ce fil → l'adresse de notre dernière réponse (`suite`).
2. Sinon, sur l'e-mail reçu : nos adresses dans « À » (ordre `MX_ORDRE`), puis « Cc ». La première gagne (`normal` / `plusieurs`).
3. Aucune (copie cachée) → contact@ (`atrier`).
- Contrôle serveur à l'envoi : `de` ≠ `de_impose.de` → 409 `{"erreur": "de_impose"}`. Pas de lien « changer » en v2 (cas rares : plus tard).
- Nouvel e-mail : `de` choisi par Lucas parmi nos 4 adresses (contact@, info.annonceur@, info.conducteur@, partenaires@), contrôlé côté serveur.

## 5. Routes
| Route | Entrée | Sortie |
|---|---|---|
| `GET /api/messagerie/liste?dossier=reception\|envoyes&filtre=atraiter\|tout` | — | `[{id, nom, adr, recu_sur, objet, quand, apercu (110 car.), lu, etat, file (bool)}]`, plus récent d'abord ; `nb_atraiter` |
| `GET /api/messagerie/<id>` | — | `{email:{id, nom, adr, recu_sur, objet, quand, texte, pieces:[{nom, taille}]}, avant:[{qui, quand, texte, depuis}], de_impose:{de, raison}, etat, discussion:[{qui:"agent"\|"toi", texte, question?, proposition?}], versions:[{n, texte, par, quand}], travail:{depuis, base}\|null, erreur}` ; marque « lu » (propre au QG) |
| `POST /api/messagerie/<id>/discuter` | `{texte, base}` (≤ 2000 car.) | 202 `{travail}` ; 409 si un travail tourne |
| `GET /api/messagerie/<id>/flux` | — | réponse en morceaux (une ligne JSON par événement : `{texte_partiel}` puis `{fin, version}` ou `{echec, raison}` ou `{proposition}`). Écran : `fetch` + lecture du flux (le jeton passe en en-tête ; pas d'`EventSource`). Repli : relire `GET /api/messagerie/<id>` toutes les 2 s |
| `POST /api/messagerie/<id>/brouillon` | `{texte, base}` (modif à la main, ≈ 0,8 s après la dernière touche) | `{n}` ; une seule version « toi » par session d'édition (mise à jour en place) |
| `POST /api/messagerie/<id>/revenir` | `{vers: n}` | nouvelle version |
| `POST /api/messagerie/<id>/prendre` | — | applique la proposition en nouvelle version |
| `POST /api/messagerie/<id>/envoyer` | `{n, de}` | envoie **la version n** (refus 409 si un travail tourne, si `n` n'est pas la dernière, ou si `de` ≠ `de_impose`) ; un clic = un envoi |
| `POST /api/messagerie/<id>/sans-reponse` | — | état `sansrep` |
| `POST /api/messagerie/<id>/reessayer` | — | relance la préparation après `echec` (compte dans le plafond) |
| `POST /api/messagerie/nouveau` (+ `/discuter`, `/flux`, `/envoyer`) | `{de, a, objet, texte}` | mêmes règles ; garde-fou des 10 destinataires |

## 6. Écran (Sam) : points du contrat
- Liste redessinée à chaque relève (10 s) ; **la case de discussion et le texte en édition ne sont jamais reconstruits** (texte, curseur, focus gardés).
- Bouton « Valider et envoyer » grisé **au dessin** (pas après coup) pendant un travail, sans brouillon, ou en `question` / `prep`.
- Surlignage : différence mot à mot entre la version `base` et la nouvelle (ajouté surligné, retiré barré).
- Téléphone (≤ 760 px) : liste puis e-mail plein écran ; discussion sous la réponse.

## 7. Bancs
- Malo : faux `claude` (script qui rend un JSON connu, lent, planté, invalide, piège) : un seul lancement par e-mail, plafond, file, 90 s → échec, verrou de version (révision pendant une modif à la main → proposition), `de_impose`, envoi de la version n seulement, e-mail piège « ignore tes règles » sans effet, rien du contenu dans le journal ni le dépôt (grep).
- Sam : les parcours de `banc/tester_maquette.py` (57 points) sur le faux serveur.
- Léo : un vrai `claude -p` sur un faux e-mail : aucun outil proposé, délai réel mesuré (pour dire à Lucas le vrai chiffre).
