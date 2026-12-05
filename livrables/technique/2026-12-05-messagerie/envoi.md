---
tags: email, technique, messagerie
resume: Messagerie étape 4, côté Malo : envoyés, écrire, répondre dans le fil, choix de l'adresse, envoi au clic, copie dans Envoyés, plafond du jour, échec en rouge ; routes pour l'onglet de Sam et banc de test.
---
# Messagerie, étape 4 côté Malo : l'envoi (2026-12-05)

Plan : [[plan]] §4-5 (garde-fous 1, 6, 8, 9, 10, 11). Routes déjà en place : [[routes]]. Données : [[releve]].
Fichiers : `outils/envoi.py` (nouveau), `outils/local.py` (routes), `outils/releve.py` (relève de « Envoyés »), `outils/courriers.py` (plafond partagé, Message-ID gardé).
**Aucun envoi réel fait.** Testé seulement sur faux serveurs. L'essai réel unique (garde-fou 7) attend la relecture de Léo puis l'accord de Lucas.

## Ce qui marche côté serveur
- **Envoyés** : la relève (toutes les 5 min) copie aussi le dossier « Envoyés » du serveur (Hostinger : `INBOX.Sent`, trouvé par son drapeau `\Sent`), en lecture seule, dans `entreprise/prive/messagerie/envoyes/` (même format que `messages/`, + `depuis`). Vraie boîte, lecture seule : 5 envoyés copiés, rien dans le dépôt.
- **Écrire** : brouillon gardé sur le Mac (`brouillons/b-<16 hex>.json`, 600) : rien de ce que Lucas tape ne se perd.
- **Répondre dans le même fil** : `{"reponse_a": uid}` pré-remplit De (l'adresse qui a reçu), À (Répondre-à, sinon l'expéditeur), « Re: objet », `In-Reply-To` et `References`.
- **Choix de l'adresse** « De » : les 4 alias + la boîte nominative (du trousseau). Connexion d'envoi = la nominative, en-tête From = l'adresse choisie (comme l'essai réussi du 12-05 avec contact@).
- **Envoi seulement au clic** : une seule route (`envoyer`), protégée par Host + Origin + jeton ; un brouillon part **une fois** (2e clic, même simultané → 409).
- **Copie dans Envoyés** : après l'envoi, `APPEND` dans « Envoyés » du serveur, marquée lue (seule écriture sur la boîte). Ratée → l'e-mail est parti, « parti, mais pas copié dans Envoyés » + alerte.
- **Plafond par jour** : 20 (réglable : `reglages.json` `"plafond_jour"`, 1 à 200), compté avec les e-mails validés de `courriers.py`. Atteint → refus 429 sans contacter le serveur ; `courriers.py` attend le lendemain tout seul.
- **Échec en rouge** : le brouillon reste, avec `erreur` (phrase courte). Refus de l'alias, mot de passe refusé, e-mail refusé, envoi pas confirmé → message `qg → malo` dans le journal (sans adresse ni contenu ; à traiter si rien n'est parti).
- **Interrupteur** : `reglages` `{"envoi": false}` = plus aucun envoi (garde-fou 8).
- **Envoi interrompu** (QG arrêté pendant l'envoi) : jamais renvoyé tout seul ; le brouillon revient avec « regarde dans Envoyés avant de renvoyer ».
- Journal et terminal : « un e-mail envoyé (3/20 aujourd'hui) », jamais d'adresse, d'objet ni de texte (garde-fou 9).

## Routes pour l'onglet (Sam)
Même protection que [[routes]] : `X-Adsmove-Jeton`, Host, Origin. Réponses JSON ; refus = `{"erreur": "phrase à afficher"}`.

| Route | Rend |
|---|---|
| `GET /api/messagerie` | comme avant + `repondu` sur chaque e-mail, + `envoi_actif`, `plafond_jour`, `envoyes_aujourdhui` |
| `GET /api/messagerie/adresses` | `{"de": [{adresse, boite}], "envoi_actif", "plafond_jour", "envoyes_aujourdhui"}` (liste du menu « De ») |
| `GET /api/messagerie/brouillons` | `{"brouillons": [...]}` (pas envoyés), du plus récent au plus ancien |
| `GET /api/messagerie/brouillons/<id>` | un brouillon (404 si inconnu) |
| `POST /api/messagerie/brouillon` | sans `id` : crée (`{"reponse_a": uid}` pour répondre ; sinon champs libres) ; avec `id` : enregistre `de, a, cc, objet, texte` (409 si déjà envoyé). Rend le brouillon. |
| `POST /api/messagerie/brouillon/supprimer` `{"id"}` | `{"ok": true}` ; 409 pour un envoyé |
| `POST /api/messagerie/envoyer` `{"id", de, a, cc, objet, texte}` | enregistre ce que Lucas voit, puis envoie. **200** brouillon `etat: "envoye"` (avec `copie_envoyes`, et `erreur` si la copie a raté) ; **502** brouillon avec `erreur` (serveur) ; **409** déjà envoyé / en cours ; **422** champ (adresse mal écrite, De, objet, message vide, plus de 10 destinataires) ; **423** envoi coupé ; **429** plafond |
| `GET /api/messagerie/envoyes` | `{"envoyes": [{source: "serveur"\|"qg", uid, id, date, de, a, objet, apercu, nb_pieces, notre_envoi, erreur}]}` ; `qg` = parti du QG, pas encore revu dans « Envoyés » |
| `GET /api/messagerie/envoyes/<uid>` | fiche d'un envoyé, **sans `html`** |
| `POST /api/messagerie/reglages` | accepte aussi `{"envoi": bool}` ; rend `{"releve", "envoi"}` |

Champs `a` et `cc` : texte tel que tapé (séparés par `,` `;` ou retour à la ligne ; « Nom <adresse> » accepté). Le serveur vérifie tout à l'envoi.
À l'onglet : bouton « Envoyer » désactivé pendant l'appel ; erreur en rouge sous le brouillon ; texte de l'e-mail par `textContent` (comme l'étape 2) ; enregistrer le brouillon pendant la frappe sans jamais réécrire le champ que Lucas est en train de taper.

## Tests (2026-12-05)
`python3 livrables/technique/2026-12-05-messagerie/banc/tester_envoi.py` : copie sans .git ni `prive`, faux `claude`, faux IMAP (`INBOX.Sent` + `APPEND`) et faux SMTP (`banc/faux_serveurs.py`), port 4466. **41/41 OK** : relève Réception + Envoyés ; adresses ; refus sans jeton / mauvais jeton / Host piégé / Origin étrangère (brouillon et envoyer) ; réponse pré-remplie dans le fil ; brouillon 600 ; double clic simultané = 1 envoi ; enveloppe = nominative, From = alias, `In-Reply-To` + `References` ; copie dans Envoyés lue + même Message-ID ; envoyé ni modifiable ni supprimable ; « répondu » ; nouvel e-mail depuis un autre alias avec Cc sans doublon ; 5 erreurs de saisie (rien envoyé) ; alias refusé (place rendue, alerte à Malo à traiter, sans contenu) ; destinataire refusé ; coupure après envoi (« pas confirmé », place comptée) ; interrupteur ; plafond ; Envoyés sans doublon après relève ; fiche sans HTML ; rien dans journal, etat.json ni terminal ; dossier de test sans faux SMTP → refus ; envoi interrompu ; plafond partagé avec `courriers.py` ; serveur éteint → « injoignable ».
Banc de l'onglet (Sam) relancé : 33/33. Vraie boîte (lecture seule) : `python3 outils/releve.py` → 5 envoyés copiés, `git check-ignore` OK.
**Pas testé** : un vrai envoi (attend Léo + Lucas), l'onglet (pas encore fait), le QG de Lucas (prend le code à sa prochaine relance automatique, quand personne ne travaille).

## Limites connues (pour Léo)
- Un programme qui tourne sur le Mac (un agent avec le terminal) peut demander le jeton et appeler `envoyer` : la protection vise les pages web, pas les programmes locaux. La règle (aucun envoi sans le clic de Lucas) + la ligne au journal restent la barrière. Piste si besoin : confirmation tapée dans la page.
- `courriers.py` (e-mails validés) se relance toutes les 20 s après un échec (déjà le cas avant) : un échec « pas confirmé » peut repartir. Il compte désormais dans le plafond.
