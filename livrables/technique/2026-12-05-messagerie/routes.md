---
tags: email, technique, messagerie
resume: Messagerie étape 2, côté Malo : routes protégées de local.py (jeton, liste, fiche, lu/non lu, interrupteur), relève toutes les 5 min, dossier de test ; mode d'emploi pour l'onglet de Sam.
---
# Messagerie, étape 2 côté Malo : les routes (2026-12-05)

Plan : [[plan]] §7. Données : [[releve]]. Fichiers : `outils/local.py` (routes + relève automatique), `outils/releve.py` (`relever_tout()`, dossier de test).
**Aucun envoi.** Aucune route ne touche le serveur Hostinger ; seule la relève (lecture seule) s'y connecte.

## Protection (garde-fou 10), sur toutes les routes
- Refus 403 si l'appel ne vient pas du Mac, si `Host` n'est pas `localhost:4400` / `127.0.0.1:4400` (`{"erreur": "hôte refusé"}`), si `Origin` est là et n'est pas le QG (`"origine refusée"`), ou si l'en-tête `X-Adsmove-Jeton` est faux (`"jeton"`).
- Le jeton est tiré au démarrage de `local.py`, jamais écrit sur le disque. **Il change à chaque relance du QG local** : sur un 403 `"jeton"`, la page redemande le jeton une fois puis réessaie.
- En plus (trouvé en route) : les fichiers de `entreprise/prive/` (e-mails, courriers) ne sont plus servis comme fichiers (404), même avec `%70rive`, `//`, `/qg/../`. Avant, une simple adresse les servait.

## Routes
| Route | Rend |
|---|---|
| `GET /api/messagerie/jeton` (sans jeton) | `{"jeton": str}` |
| `GET /api/messagerie` | `{"active", "derniere_releve", "nb", "erreur", "en_cours", "messages": [...]}` du plus récent au plus ancien ; chaque élément : `uid, date, de, objet, boite, adresses_recues, apercu` (140 car. de `texte`), `nb_pieces, lu, lu_sur_serveur, sur_serveur, notre_envoi, trop_gros` |
| `GET /api/messagerie/<uid>` | fiche complète de [[releve]] **sans `html`**, + `lu` ; 404 si inconnu |
| `POST /api/messagerie/lu` `{"uid": int, "lu": bool}` | `{"uid", "lu"}` ; lu propre au QG dans `qg.json` (`{"version":1,"uidvalidity","lus":[…]}`, 600, atomique). UIDVALIDITY changée → tout redevient non lu. |
| `POST /api/messagerie/reglages` `{"releve": bool}` | interrupteur (garde-fou 8) dans `reglages.json` ; `false` = plus aucune connexion, `active: false` ; `true` = relève tout de suite |

Ajouts au §7 : `erreur` (null, ou phrase courte sans contenu : « le serveur de lecture refuse ce mot de passe », « rien dans le trousseau du Mac… », « serveur de lecture injoignable… », « relève en panne ») pour le rouge, `en_cours` (relève en train de tourner), et la route `reglages` pour que Lucas ait l'interrupteur dans l'onglet.

## Relève automatique
Fil à part dans `local.py` : au démarrage (et après une relance), puis toutes les 5 min tant que le QG tourne ; une seule à la fois (verrou) ; la relance du QG attend la fin d'une relève. Terminal et journal : des nombres seulement.

## Tester l'onglet (Sam) : faux e-mails seulement
`ADSMOVE_MESSAGERIE=<dossier>` remplace `entreprise/prive/messagerie/` dans `local.py` et `releve.py`. Sans faux serveur, la relève **refuse** le vrai (code 4) : un dossier de test ne reçoit jamais de vrais e-mails.
Banc testé (copie du dépôt sans .git, sans `entreprise/prive`, faux `claude` en tête du PATH) :
```
python3 livrables/technique/2026-12-05-messagerie/banc/faux_imap.py 4143 /tmp/imap.log &
PORT=4400 QG_SANS_SAUVEGARDE=1 ADSMOVE_TROUSSEAU=adsmove-inexistant ADSMOVE_MESSAGERIE=/tmp/faux-mails \
ADSMOVE_IMAP_TEST=localhost:4143 ADSMOVE_IMAP_TEST_COMPTE=lucas@adsmove.be ADSMOVE_IMAP_TEST_MDP=bon python3 outils/local.py
```
Attention : `Host` doit valoir le port réellement servi (variable `PORT`).

## Tests (2026-12-05, banc ci-dessus)
Jeton ; liste sans jeton / mauvais jeton / Host piégé / Origin étrangère (GET et POST) → 403 ; liste (3 e-mails, tri, aperçu 140) ; fiche sans `html` ; uid inconnu ou piégé → 404 ; lu → `qg.json` 600 ; mauvais types → 400/404 ; JSON illisible → 400 ; fichiers privés en direct (6 formes) → 404, QG et `etat.json` toujours servis ; rien du contenu dans `etat.json`, `/api/etat`, journal ni terminal ; interrupteur coupé → 0 connexion, remis → relève immédiate ; boucle (intervalle 1 s en essai) → 4 relèves en 3,5 s ; verrou → 0 relève en double ; mauvais mot de passe → `erreur` ; dossier de test sans faux serveur → code 4, aucune connexion ; UIDVALIDITY changée → lus remis à zéro ; `QG_ESSAI` (contrôle de la relance) → 0.
Vraie boîte (lecture seule) : 10 e-mails, 2 non lus avant et après ; `git add -A --dry-run` : rien de `prive/`.
**Pas testé** : le QG de Lucas en marche (il prend ce code à sa prochaine relance automatique, quand personne ne travaille) ; la relève sous le trousseau depuis le QG (même appel que l'envoi des e-mails, déjà en place).

## Relecture de Léo (2026-12-05) : OK après 1 correction
- Jeton, `Host`, `Origin` (y compris `null`), mauvais jeton en POST : tous refusés (403), vérifié sur une copie. Aucun envoi, aucun contenu dans le journal (des nombres et des noms d'erreur seulement).
- **Corrigé** : `/entreprise/Prive/…`, `/entreprise/PRIVE/…` ou `/Entreprise/prive/…` servaient les e-mails (200) : le disque du Mac ignore les majuscules, la comparaison des chemins non. Maintenant `_est_prive()` compare les dossiers eux-mêmes (`os.path.samefile`) : 6 formes → 404. Banc de Sam 33/33 et `tester_qg.py` OK après la correction.
- **Reste à faire (avant l'étape 4, Malo)** : les fichiers servis (dont `/entreprise/etat.json`, qui ajoute les e-mails préparés de `courriers`) ne vérifient pas `Host` : une page piégée par « rebinding » peut les lire. Ajouter le contrôle d'hôte à toutes les GET (pas seulement `/api/messagerie`). Existait avant la messagerie.
- **Pas vérifié sur le QG de Lucas** : son serveur n'a pas encore pris le code (routes en 404) ; il le prend tout seul quand plus aucun agent ne travaille.

## Verrou d'hôte sur tout le QG (2026-12-05, malo-controle-hote)
- `hote_refuse()` en tout début de GET, HEAD et POST du QG **et** des aperçus : `Host` différent de `localhost:<port>` / `127.0.0.1:<port>` (port réellement servi) → 403 sans contenu, connexion fermée. Le contrôle propre à la messagerie (Host + Origin + jeton) reste en plus.
- Testé sur une copie sans git (port 4490) : bon hôte → 200 sur /qg/, /entreprise/etat.json, /api/etat, /api/messagerie/jeton ; `piege.example:4400`, mauvais port, Host vide → 403 (GET, HEAD, POST /api/boite et /api/apercu, rien écrit) ; aperçu : bon hôte 200, faux hôte 403 ; /entreprise/prive/, /Prive/, /entreprise/PRIVE/… → 404.
- Agit chez Lucas seulement après la relance du QG (nouveau code chargé).

## Relecture de Léo du verrou d'hôte (2026-12-05) : OK, rien à corriger
- Copie sans git (port 4491) : bon hôte (`localhost` et `127.0.0.1`) → 200 sur /qg/, /entreprise/etat.json, /api/etat, /api/messagerie/jeton. Faux hôte, `localhost:4491.piege.example`, mauvais port, sans port, Host vide, HTTP/1.0 sans Host → 403 (GET, HEAD, POST). POST refusé de 2 Mo : 403 tout de suite, rien écrit dans la boîte. Aperçu : bon hôte 200, faux hôte ou port du QG → 403.
- Privé : 8 formes (casse, `%70rive`, `//`, `/qg/../`, dossier) → 404.
- `LOCALHOST:4491` (majuscules) → 403 : sans risque (les navigateurs écrivent l'hôte en minuscules), on laisse.
- `tester_qg.py` : 10/10 (ordinateur + téléphone) une fois le travail de Sam fini ; les échecs vus par Malo venaient bien du chantier de Sam en cours.
- **QG de Lucas : ancien code encore chargé** à 8 h 3x (routes messagerie 404, faux hôte 200, `/entreprise/prive/` listé en 200). Le nouveau code passe à la prochaine relance automatique ; à revérifier ensuite.
