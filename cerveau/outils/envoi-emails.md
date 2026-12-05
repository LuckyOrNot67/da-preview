---
tags: email, outils, technique, qg
resume: Envoi des e-mails depuis le QG (clic « OK » de Lucas).
---
# Envoi des e-mails depuis le QG

Les agents préparent les e-mails ; **rien ne part sans le clic de Lucas** (voir [[regles]]).

## Comment ça marche

1. Un agent dépose un e-mail : `python3 outils/qg.py courrier --de contact@adsmove.be --a … --objet … --corps … --agent …`.
   Il apparaît dans l'onglet **E-mails** du QG (fichier dans `entreprise/courriers/`).
2. Lucas lit, puis clique **OK, envoie** (deux appuis, pour éviter une erreur) ou **Non / à revoir** (avec un petit mot pour l'agent).
3. L'envoi se fait **seulement** depuis le Mac de Lucas, quand `python3 outils/local.py` tourne. Si Lucas valide depuis le QG en ligne,
   l'e-mail reste « validé » et part dès que le QG local est ouvert.
4. L'e-mail part par le serveur d'envoi Hostinger (`smtp.hostinger.com`, port 465, chiffré). L'adresse affichée comme expéditeur est
   l'alias choisi (ex. `contact@adsmove.be`). Une copie cachée arrive dans la Réception de la boîte principale.
5. Si le texte change après le clic de Lucas, l'e-mail revient à « à valider ».

## Ranger le mot de passe (une seule fois, sur le Mac)

Le mot de passe de la boîte principale ne va **jamais** dans le dépôt ni dans un fichier. Il est rangé dans le trousseau du Mac
(service `adsmove-smtp`) par `python3 outils/essai_mail.py`. L'identifiant (la boîte nominative de Lucas) est le champ « compte »
du même élément du trousseau : plus de `global@` ni de `smtp_identifiant` dans la config publique (2026-12-05).
- Tant que ce n'est pas fait, le QG affiche « mot de passe pas encore configuré » et **rien n'est envoyé**.
- Un mot de passe avec accent revient en hexadécimal de `security -w` : `courriers.mot_de_passe()` le redécode.

## Tests

Sans toucher à la vraie boîte : lancer un faux serveur (`python3 -m aiosmtpd -n -l localhost:1025`) puis
`ADSMOVE_SMTP_TEST=localhost:1025 python3 outils/local.py`. L'e-mail est reçu par le faux serveur, pas envoyé.

## Ce qui est prouvé (état au 2026-12-05, remplace le tableau du 3/12)

| Point | État |
|---|---|
| 4 alias sur la boîte Hostinger (contact@, info.annonceur@, info.conducteur@, partenaires@) | créés par Lucas le 5/12, le point est accepté |
| Recevoir sur un alias | prouvé pour contact@ (test 1) ; les 3 autres : à vérifier |
| Répondre depuis l'alias dans le webmail Hostinger, même fil | prouvé (test 2) |
| **Envoyer depuis contact@ par le QG** (SMTP smtp.hostinger.com:465, connecté avec la boîte nominative) | **prouvé** le 5/12 (arrivé, expéditeur contact@). Preuve revérifiée le 5/12 à 08:23 (Lucas « rien reçu ») : pas seulement la copie cachée ; dans la relève, une réponse venue de l'adresse Gmail destinataire, 4 min après l'envoi, avec `In-Reply-To` = notre Message-ID et le texte de l'essai cité. Aucun avis de non-livraison. Heures du QG = heure belge (06:08 juste). Hostinger ne le promet pas par écrit hors webmail : si ça changeait, l'envoi échouerait visiblement ; repli = une vraie boîte par adresse. Les autres alias : vérifiés à leur premier envoi |
| **Lire la boîte par le QG** (IMAP imap.hostinger.com:993, même mot de passe du trousseau) | **prouvé** le 5/12 par `outils/essai_lecture.py` (lecture seule : STATUS de la Réception, aucun e-mail ouvert ni marqué lu, rien écrit) |
| Gmail | abandonné (même limite d'envoi depuis un alias, pas nécessaire) |

| **Relève des e-mails vers le Mac** (`outils/releve.py`, lecture seule : EXAMINE + BODY.PEEK) | **faite et relue** le 5/12 (Malo, relu par Léo) : copie dans `entreprise/prive/messagerie/` (ignoré par git, 700/600), tri par À/Cc. **Automatique** depuis le 5/12 : `local.py` relève toutes les 5 min quand le QG tourne, interrupteur dans `reglages.json` ; routes protégées pour l'onglet (jeton) : livrables/technique/2026-12-05-messagerie/routes.md. Format : livrables/technique/2026-12-05-messagerie/releve.md |

Outils de diagnostic (gardés, lecture seule) : `python3 outils/essai_lecture.py` = mot de passe OK + nombre d'e-mails et de non-lus (STATUS, rien ouvert) ; pratique pour prouver « non-lus avant = après » autour d'une relève. `--en-tetes` = nombres par adresse sur les 20 derniers.
| **Envoi depuis la messagerie du QG** (`outils/envoi.py` + routes de `local.py`) | **côté serveur fait** le 5/12 (Malo), testé sur faux serveurs (47/47 après retrait du plafond), **aucun vrai envoi** : envoyés (relève de `INBOX.Sent`), écrire, répondre dans le fil (`In-Reply-To` / `References`), choix « De » (4 alias + nominative), envoi au clic une seule fois, copie dans Envoyés (`APPEND`), aucune limite par jour (plafond de 20 retiré le 5/12, décision de Lucas), « peut-être parti » jamais relancé tout seul, échec en rouge + alerte à Malo, interrupteur `envoi`. Relu par Léo le 5/12 (49/49 ; 10 destinataires max par e-mail gardé : garde-fou anti-fuite, pas une limite de volume ; à corriger par Malo : coupure nette pendant un envoi de `courriers.py` = repart au redémarrage). Reste : bouton de Sam, essai réel unique avec l'accord de Lucas. Détails : livrables/technique/2026-12-05-messagerie/envoi.md |

Dossier « Envoyés » Hostinger = `INBOX.Sent` (drapeau `\Sent`, vu en lecture seule le 5/12) ; la porte d'envoi (SMTP) n'y pose pas de copie : on la pose nous-mêmes.
Plan validé par Lucas le 5/12 (q-messagerie-hostinger). Les e-mails lus restent sur le Mac (jamais dans le dépôt, le journal ou l'état publié).

## API Mail Hostinger (lue le 2026-12-05)
- Incluse dans tous les forfaits ; jeton à droits fixes (toutes actions SMTP/IMAP + webhooks, pas de lecture seule), portée par boîte, révocable. Envoi = toujours depuis l'adresse de la boîte (pas d'alias), copie auto dans Envoyés, fil via `inReplyTo`. Webhooks : adresse HTTPS publique obligatoire. Sources et comparaison : livrables/technique/2026-12-05-messagerie/plan.md.

Pages d'aide Hostinger : chercher via `https://www.hostinger.com/support/wp-json/wp/v2/search?search=<mots>`.

Voir aussi : [[ton-et-interdits]]
