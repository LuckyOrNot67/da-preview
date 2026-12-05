---
tags: email, technique, messagerie
resume: Messagerie étape 4, côté Malo : envoyés, écrire, répondre dans le fil, choix de l'adresse, envoi au clic, copie dans Envoyés, aucune limite par jour (retirée le 12-05), échec en rouge ; routes pour l'onglet de Sam et banc de test.
---
# Messagerie, étape 4 côté Malo : l'envoi (2026-12-05)

Plan : [[plan]] §4-5 (garde-fous 1, 6, 8, 9, 10, 11). Routes déjà en place : [[routes]]. Données : [[releve]].
Fichiers : `outils/envoi.py` (nouveau), `outils/local.py` (routes), `outils/releve.py` (relève de « Envoyés »), `outils/courriers.py` (Message-ID gardé, « peut-être parti » jamais relancé).
**Aucun envoi réel fait.** Testé seulement sur faux serveurs. L'essai réel unique (garde-fou 7) attend la relecture de Léo puis l'accord de Lucas.

## Ce qui marche côté serveur
- **Envoyés** : la relève (toutes les 5 min) copie aussi le dossier « Envoyés » du serveur (Hostinger : `INBOX.Sent`, trouvé par son drapeau `\Sent`), en lecture seule, dans `entreprise/prive/messagerie/envoyes/` (même format que `messages/`, + `depuis`). Vraie boîte, lecture seule : 5 envoyés copiés, rien dans le dépôt.
- **Écrire** : brouillon gardé sur le Mac (`brouillons/b-<16 hex>.json`, 600) : rien de ce que Lucas tape ne se perd.
- **Répondre dans le même fil** : `{"reponse_a": uid}` pré-remplit De (l'adresse qui a reçu), À (Répondre-à, sinon l'expéditeur), « Re: objet », `In-Reply-To` et `References`.
- **Choix de l'adresse** « De » : les 4 alias + la boîte nominative (du trousseau). Connexion d'envoi = la nominative, en-tête From = l'adresse choisie (comme l'essai réussi du 12-05 avec contact@).
- **Envoi seulement au clic** : une seule route (`envoyer`), protégée par Host + Origin + jeton ; un brouillon part **une fois** (2e clic, même simultané → 409).
- **Copie dans Envoyés** : après l'envoi, `APPEND` dans « Envoyés » du serveur, marquée lue (seule écriture sur la boîte). Ratée → l'e-mail est parti, « parti, mais pas copié dans Envoyés » + alerte.
- **Aucune limite par jour** (Lucas, 2026-12-05 : « je veux pas de limite ») : l'ancien plafond de 20 (une sécurité anti-bug ajoutée par nous, pas une règle de Hostinger) est retiré, avec le refus 429 et le réglage `plafond_jour`. Chaque e-mail part seulement au clic de Lucas. `envoyes_aujourdhui` reste, pour l'affichage seulement (compté sur les brouillons envoyés + les e-mails de `courriers.py` partis aujourd'hui, plus de fichier compteur). Limite propre à Hostinger : voir [[email]] (1 000 ou 3 000 par jour et par boîte selon le forfait, 100 en essai gratuit).
- **Échec en rouge** : le brouillon reste, avec `erreur` (phrase courte). Refus de l'alias, mot de passe refusé, e-mail refusé, peut-être parti → message `qg → malo` dans le journal (sans adresse ni contenu ; à traiter si rien n'est parti).
- **Interrupteur** : `reglages` `{"envoi": false}` = plus aucun envoi (garde-fou 8).
- **Envoi interrompu** (QG arrêté pendant l'envoi) : jamais renvoyé tout seul ; le brouillon revient avec « peut-être parti : vérifie dans Envoyés avant de renvoyer ».
- **Peut-être parti** (coupure après avoir confié l'e-mail au serveur) : jamais relancé tout seul, ni par la messagerie ni par `courriers.py` (boucle de 20 s) ; en rouge « peut-être parti : vérifie dans Envoyés », Lucas décide au clic. Relance automatique seulement quand l'e-mail n'est sûrement pas parti (serveur injoignable, coupure avant de le confier).
- Journal et terminal : « un e-mail envoyé (3 aujourd'hui) », jamais d'adresse, d'objet ni de texte (garde-fou 9).

## Routes pour l'onglet (Sam)
Même protection que [[routes]] : `X-Adsmove-Jeton`, Host, Origin. Réponses JSON ; refus = `{"erreur": "phrase à afficher"}`.

| Route | Rend |
|---|---|
| `GET /api/messagerie` | comme avant + `repondu` sur chaque e-mail, + `envoi_actif`, `envoyes_aujourdhui` (affichage seulement) |
| `GET /api/messagerie/adresses` | `{"de": [{adresse, boite}], "envoi_actif", "envoyes_aujourdhui"}` (liste du menu « De ») |
| `GET /api/messagerie/brouillons` | `{"brouillons": [...]}` (pas envoyés), du plus récent au plus ancien |
| `GET /api/messagerie/brouillons/<id>` | un brouillon (404 si inconnu) |
| `POST /api/messagerie/brouillon` | sans `id` : crée (`{"reponse_a": uid}` pour répondre ; sinon champs libres) ; avec `id` : enregistre `de, a, cc, objet, texte` (409 si déjà envoyé). Rend le brouillon. |
| `POST /api/messagerie/brouillon/supprimer` `{"id"}` | `{"ok": true}` ; 409 pour un envoyé |
| `POST /api/messagerie/envoyer` `{"id", de, a, cc, objet, texte}` | enregistre ce que Lucas voit, puis envoie. **200** brouillon `etat: "envoye"` (avec `copie_envoyes`, et `erreur` si la copie a raté) ; **502** brouillon avec `erreur` (serveur) ; **409** déjà envoyé / en cours ; **422** champ (adresse mal écrite, De, objet, message vide, plus de 10 destinataires) ; **423** envoi coupé (plus de 429 : aucune limite par jour) |
| `GET /api/messagerie/envoyes` | `{"envoyes": [{source: "serveur"\|"qg", uid, id, date, de, a, objet, apercu, nb_pieces, notre_envoi, erreur}]}` ; `qg` = parti du QG, pas encore revu dans « Envoyés » |
| `GET /api/messagerie/envoyes/<uid>` | fiche d'un envoyé, **sans `html`** |
| `POST /api/messagerie/reglages` | accepte aussi `{"envoi": bool}` ; rend `{"releve", "envoi"}` |

Champs `a` et `cc` : texte tel que tapé (séparés par `,` `;` ou retour à la ligne ; « Nom <adresse> » accepté). Le serveur vérifie tout à l'envoi.
À l'onglet : bouton « Envoyer » désactivé pendant l'appel ; erreur en rouge sous le brouillon ; texte de l'e-mail par `textContent` (comme l'étape 2) ; enregistrer le brouillon pendant la frappe sans jamais réécrire le champ que Lucas est en train de taper.

## Tests (2026-12-05)
`python3 livrables/technique/2026-12-05-messagerie/banc/tester_envoi.py` : copie sans .git ni `prive`, faux `claude`, faux IMAP (`INBOX.Sent` + `APPEND`) et faux SMTP (`banc/faux_serveurs.py`), port 4466. **41/41 OK** : relève Réception + Envoyés ; adresses ; refus sans jeton / mauvais jeton / Host piégé / Origin étrangère (brouillon et envoyer) ; réponse pré-remplie dans le fil ; brouillon 600 ; double clic simultané = 1 envoi ; enveloppe = nominative, From = alias, `In-Reply-To` + `References` ; copie dans Envoyés lue + même Message-ID ; envoyé ni modifiable ni supprimable ; « répondu » ; nouvel e-mail depuis un autre alias avec Cc sans doublon ; 5 erreurs de saisie (rien envoyé) ; alias refusé (place rendue, alerte à Malo à traiter, sans contenu) ; destinataire refusé ; coupure après envoi (« pas confirmé », place comptée) ; interrupteur ; plafond ; Envoyés sans doublon après relève ; fiche sans HTML ; rien dans journal, etat.json ni terminal ; dossier de test sans faux SMTP → refus ; envoi interrompu ; plafond partagé avec `courriers.py` ; serveur éteint → « injoignable ».
**Mise à jour 2026-12-05 (limite retirée) : 47/47 OK**, aucun vrai envoi : tests du plafond retirés ; ajoutés : 25 envois de suite tous partis (aucun 429), coupure de la messagerie = rien renvoyé tout seul, Lucas reclique = part une fois, `courriers.py` part sans plafond, **confié puis coupure = « peut-être parti », 1 seul envoi en 45 s malgré la boucle de 20 s de `local.py`**, revalidation = drapeau effacé et part une fois, serveur éteint = sûrement pas parti → reste validé (relance auto).
Banc de l'onglet (Sam) relancé : 33/33. Vraie boîte (lecture seule) : `python3 outils/releve.py` → 5 envoyés copiés, `git check-ignore` OK.
**Pas testé** : un vrai envoi (attend Léo + Lucas), l'onglet (pas encore fait), le QG de Lucas (prend le code à sa prochaine relance automatique, quand personne ne travaille).

## Limites connues (pour Léo)
- Un programme qui tourne sur le Mac (un agent avec le terminal) peut demander le jeton et appeler `envoyer` : la protection vise les pages web, pas les programmes locaux. La règle (aucun envoi sans le clic de Lucas) + la ligne au journal restent la barrière. Piste si besoin : confirmation tapée dans la page.
- ~~`courriers.py` (e-mails validés) se relance toutes les 20 s après un échec : un échec « pas confirmé » peut repartir.~~ Corrigé par Léo (voir plus bas).

## Relecture de Léo (2026-12-05, avant l'essai réel)
Code relu (`envoi.py`, routes de `local.py`, relève d'« Envoyés », `courriers.py`) ; banc relancé 41/41 avant et après la correction. Aucun vrai envoi.
- **Bon pour l'essai réel**, côté serveur : un seul chemin d'envoi (clic), un brouillon part une fois, plafond partagé, interrupteur, rien de privé dans le journal ni le terminal, en-têtes impossibles à piéger (Python refuse un retour à la ligne).
- **Corrigé (1)** : `courriers.py` renvoyait toutes les 20 s un e-mail validé dont l'envoi s'était coupé en plein milieu (doublons possibles chez le prospect, jusqu'au plafond). Maintenant : coupure pendant l'envoi → l'e-mail revient « à valider » avec « envoi pas confirmé : regarde dans Envoyés avant de le revalider » (Message-ID gardé, place comptée) ; accepté par le serveur mais fin de connexion ratée → « envoyé ». Vérifié sur copie avec faux serveur : 1 envoi au lieu d'un toutes les 20 s ; revalidation → part une fois.
- **Restent (petits, pour Malo, pas bloquants pour l'essai)** :
  1. `envoi.py` : une erreur inattendue pendant la copie dans « Envoyés » (après un envoi réussi) fait revenir le brouillon en « pas confirmé » : Lucas pourrait renvoyer à la main (le message lui dit de regarder Envoyés d'abord). Mettre `copier_dans_envoyes` dans son propre `try`.
  2. `envoi.py` : répondre à un e-mail piégé dont l'en-tête `References`/`Message-ID` contient un retour à la ligne codé → erreur 500 à l'envoi (pas d'injection : Python refuse). Nettoyer `\r\n` dans `creer()`.
  3. Le jeton reste lisible par tout programme du Mac (limite connue) : la règle + la ligne au journal suffisent pour l'essai ; la confirmation tapée dans la page reste une piste.

## Restes de Léo traités (Malo, 2026-12-05, tâche malo-envoi-restes, décision du duo)
- **1. Copie dans « Envoyés » qui plante** : `copier_dans_envoyes` est dans son propre `try` dans `envoyer()`. Une erreur imprévue pendant ce rangement (après l'envoi) laisse le brouillon « envoyé » avec « parti, mais pas copié dans Envoyés » + alerte, au lieu de « pas confirmé ».
- **2. Réponse à un e-mail piégé** : `_une_ligne()` remplace retours à la ligne, tabulations et séparateurs de ligne Unicode par un espace dans l'objet, le Message-ID et les References repris par `creer()`, et à nouveau dans `construire_message()` (brouillons gardés avant le correctif). Avant : `ValueError` → erreur 500 ; maintenant l'e-mail part, sans aucun en-tête ajouté.
- **Banc** : 2 essais ajoutés (e-mail piégé ; copie qui plante après l'envoi) → **49/49** (47 + 2), faux serveurs seulement, tous éteints à la fin (ports 4466, 4163, 4165 et 14399 libres). Vérifié aussi que l'ancien code plante sur l'e-mail piégé.
- **3. Piste (rien de codé)** : le jeton de la messagerie reste lisible par tout programme du Mac de Lucas. Pour l'essai, la règle + la ligne au journal suffisent. Piste si on durcit : une confirmation tapée dans la page au moment d'envoyer (que le jeton seul ne permet pas). À décider en duo.
- À relire par Léo avec malo-sans-limite-envoi. Le QG de Lucas aura ce code à sa prochaine relance automatique.

## Relecture de Léo (2026-12-05, relecture groupée leo-relit-groupee-1205 : limite retirée + restes)
Code relu (`envoi.py`, `courriers.py`, routes de `local.py`) ; banc relancé : **49/49 OK**, faux serveurs seulement, tous éteints après. Aucun vrai envoi, rien sur le QG 4400.
- **Limite par jour retirée : bon.** Plus de compteur, plus de 429 ; « envoyés aujourd'hui » n'est qu'un compte (brouillons + `courriers.py` du jour). Chaque e-mail part toujours au seul clic de Lucas.
- **Aucune relance automatique d'un e-mail confié au serveur sans confirmation : bon** dans les cas testés. Messagerie : jamais relancé (états en mémoire, « envoi interrompu, peut-être parti »). `courriers.py` : confié puis coupure → « à valider » + `peut_etre_parti`, 1 seul envoi en 45 s ; serveur injoignable avant l'envoi → reste validé et repart tout seul (sûrement pas parti) ; revalidation par Lucas → part une fois.
- **Les deux finitions (malo-envoi-restes) : bonnes.** Copie dans Envoyés dans son propre `try` (reste « envoyé », 1 envoi, alerte) ; `_une_ligne()` sur objet / Message-ID / References dans `creer()` et `construire_message()` (l'e-mail piégé part, aucun en-tête ajouté).
- **Limite de 10 destinataires par e-mail : à garder (mon avis pour le duo).** Ce n'est pas une limite de volume (Lucas peut envoyer autant d'e-mails qu'il veut), c'est un garde-fou par e-mail : une liste collée par erreur dans « À » ferait voir les adresses de tout le monde à tout le monde (fuite de données, RGPD) et ressemblerait à un envoi de masse (risque de spam pour le domaine). La prospection, c'est un e-mail par entreprise. Rien retiré.
- **À corriger (Malo, petit, pas bloquant)** :
  1. `courriers.py` : rien n'est écrit sur le disque avant de confier l'e-mail au serveur. Si le QG est coupé net pendant l'envoi (VS Code fermé, Ctrl+C, Mac qui s'éteint — la relance automatique, elle, attend), l'e-mail reste « validé » et **repart tout seul** au redémarrage (doublon possible). Correctif : écrire `etat="envoi"` juste avant `confier()` ; dans `envoyer_en_attente()` (ou `lire()`), un « envoi » trouvé au démarrage → « à valider » + `peut_etre_parti` + même message, comme `envoi.py`. Ajouter le cas au banc (tuer le processus pendant l'envoi du faux SMTP lent).
  2. (déjà là avant, à noter) `courriers.py` : mauvais mot de passe ou destinataire refusé → l'e-mail reste « validé » et est réessayé toutes les 20 s, sans fin. Un mot de passe faux = une connexion ratée toutes les 20 s chez Hostinger (risque de blocage du compte). Correctif : pour ces deux erreurs, repasser « à valider » (ou mettre une pause), au lieu de réessayer en boucle.
