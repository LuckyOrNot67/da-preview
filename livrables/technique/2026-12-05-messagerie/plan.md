---
tags: email, technique, plan
resume: Plan sûr pour la messagerie du QG (lecture, brouillons, envoi depuis les alias) ; comparaison API Hostinger / système actuel / Gmail, sources lues le 2026-12-05.
---
# Messagerie du QG : plan sûr (Malo, 2026-12-05)

Statut : **validé par le duo et par Lucas (2026-12-05). Étape 1 (relève) faite le 2026-12-05 et relue par Léo (OK) : voir [[releve]] ; format pour l'onglet : §7. Étape 2 côté Malo (routes protégées, relève toutes les 5 min, interrupteur) faite le 2026-12-05 : voir [[routes]] ; onglet (Sam) fait le 2026-12-05, testé sur faux e-mails : voir [[onglet]] ; relu par Léo le 2026-12-05 (OK, 1 correction dans les routes : majuscules, voir [[routes]]).** Étape 4 côté Malo (envoyés, écrire, répondre dans le fil, choix « De », envoi au clic, copie dans Envoyés, échec en rouge ; plafond retiré le 12-05, banc 47/47) faite le 2026-12-05, testée sur faux serveurs (41/41) : voir [[envoi]] ; à relire par Léo, puis bouton de Sam, puis l'essai réel unique. Contrôle sur le vrai QG de Lucas (Léo, 2026-12-05 09:20, ordinateur + téléphone) : onglet visible, 11 e-mails reçus, lecture OK ; envoyés, écrire, répondre absents de l'écran (annoncé « fini » à tort, dit à Lucas). Étapes 3, 5 (sauf ce qui est déjà fait), 6 : à faire.

## Message à Lucas (relu par Léo)

> **Plan prêt : on garde notre système, avec un secours prêt. Tu valides ?**
> - Gmail ne protège pas mieux : il ne marche que sur ton téléphone, et il envoie par la même porte Hostinger que nous. S'il y a un blocage un jour, Gmail bloque aussi.
> - L'outil de ton image 2 n'envoie que depuis ta boîte à ton nom, jamais depuis contact@ : il ne règle pas ton souci.
> - Si un envoi bloque un jour : tu le vois en rouge, ton e-mail reste prêt (rien n'est perdu, tu continues à tout recevoir), et on fait de l'adresse bloquée une vraie boîte (gratuite ou payante selon ton forfait, avec ton accord).
> - Rien ne part sans ton clic ; tes e-mails restent sur ton Mac, jamais en ligne.
> On lance la construction, étape par étape ? **Oui** / **Non** (non : rien ne change pour toi).

## 1. Ce que dit la doc officielle (lue le 2026-12-05)

| Point | Réponse | Source |
|---|---|---|
| API Mail : envoyer depuis un alias | **Non.** La demande d'envoi n'a pas de champ « De » : l'expéditeur est toujours l'adresse de la boîte ; on ne règle que le nom affiché (`displayName`). Aucun mot « alias » dans toute la spécification (v1.4.0). | [spec OpenAPI](https://api.mail.hostinger.com/openapi/openapi.json), [doc Mail API](https://docs.hostinger.com/emails/mail-api.md) |
| Alias hors webmail en général | Hostinger : envoi depuis un alias documenté **dans le webmail seulement**. Pour choisir une autre adresse d'envoi dans une appli : « créer cette adresse comme sa propre boîte ». | [aide alias](https://www.hostinger.com/support/how-to-send-emails-from-an-email-alias-using-hostinger-mail-web-app/) |
| API incluse ou payante | « Agentic Mail est disponible sur tous les forfaits Hostinger Email. » Aucun prix à part trouvé. | [aide Agentic Mail](https://www.hostinger.com/support/how-to-use-agentic-mail-in-hostinger/) |
| Limites | « Trop de requêtes » → refus 429, adresse IP bloquée un temps si répété. Chiffre : **X** (non publié). Limite d'envoi par jour (Hostinger Mail, par boîte, 24 h glissantes) : 1 000 Starter / 3 000 Standard et Premium / 100 en essai ; forfait de Lucas : **X**. | doc Mail API + aide « Parameters and limits of Hostinger Mail » |
| Clé (jeton) : droits | Droits fixes : « toutes les actions SMTP/IMAP » + webhooks. **Pas de clé lecture seule.** Portée : toutes les boîtes ou boîtes choisies. Liée à une seule commande. Affichée une seule fois. | aide Agentic Mail, doc Mail API |
| Clé : révocation | « Créer et révoquer des clés » (hPanel > Emails > Agentic mail > API). | aide Agentic Mail, image 2 de Lucas |
| Envoi par l'API : copie dans Envoyés | Oui, automatique (« a copy is saved to INBOX.Sent »). Réponse dans le fil : oui (`inReplyTo`). Échec de livraison après acceptation : **non signalé**. | spec OpenAPI |
| Webhooks | Un seul événement (`message.received`). Envoyé vers une **adresse HTTPS publique** (pas d'adresse IP ni de machine interne). Contenu : expéditeur, objet, début du message, heure. | spec OpenAPI, aide Agentic Mail |
| MCP / connecteur Claude | Existe (connecteur « Hostinger Mail » dans Claude) : lire, envoyer, gérer. | aide Agentic Mail |
| Gmail (image 1) | Ajouter une boîte IMAP d'ailleurs : **appli téléphone seulement**. Sur ordinateur, Gmailify et la relève POP : plus pour les nouveaux après le 1er trimestre 2026, arrêt total en janvier 2027. | [aide Google](https://support.google.com/mail/answer/16604719?hl=en), [aide Google 2](https://support.google.com/mail/answer/21289?hl=en) |
| Gmail : porte d'envoi | Dans l'image 1, Gmail envoie par `smtp.hostinger.com` : **la même porte que notre système**, donc le même risque sur les alias. | image 1 de Lucas |

## 2. Les 3 voies, en une ligne

- **A · API Mail Hostinger** : officielle et incluse, mais n'envoie **pas** depuis contact@ (prouvé par la spec). Utile seulement si contact@ devient un jour une vraie boîte. **Pas retenue maintenant.**
- **B · Système actuel** (portes standard IMAP + SMTP, celles d'Apple Mail, Outlook, Gmail…) : lecture **prouvée**, envoi depuis contact@ **prouvé** (12-05), mais pas promis par écrit par Hostinger. **Retenu**, avec le secours ci-dessous.
- **C · Gmail** : téléphone seulement, même porte d'envoi Hostinger (même risque), Google en plus, et ni le QG ni les agents ne peuvent l'utiliser. **Écarté.**

**Le seul vrai risque** (« ça bloque du jour au lendemain ») ne touche que l'envoi depuis un alias, et il toucherait aussi Gmail. La seule parade **promise par Hostinger** : faire de l'adresse une vraie boîte. **Pas forcément payante** (corrigé le 2026-12-05) : si le forfait de Lucas a une place de boîte libre, c'est gratuit ; sinon une boîte en plus se paie à Hostinger, au prorata du temps restant de son forfait e-mail. Forfait de Lucas, places libres et prix : X (visibles dans hPanel > Emails > Boîtes). On ne l'achète pas d'avance : on la garde prête.

**Si Hostinger bloque un jour** (réponse à Lucas, 2026-12-05) : Hostinger n'écrit rien sur un tel blocage, donc l'étendue est inconnue. Le plus probable : toutes les adresses en plus d'un coup (même porte d'envoi, même règle), pas une seule. La réception continue ; secours : répondre depuis le webmail Hostinger (seul endroit où Hostinger documente l'envoi depuis un alias) ou vraie boîte. **Supprimer puis recréer l'alias : déconseillé** : il repasserait par la même porte, donc serait bloqué pareil, et les e-mails envoyés à cette adresse pendant qu'elle n'existe pas seraient perdus.

| Source (lue le 2026-12-05) | Ce qu'elle dit |
|---|---|
| [Boîtes en plus](https://www.hostinger.com/support/6272294-how-to-get-additional-email-accounts-with-hostinger-email/) | Boîtes en plus payantes sur les forfaits Business Email, prix au prorata du temps restant ; un alias n'est pas une boîte. Prix chiffré : non donné (X). |
| [Limites des hébergements](https://www.hostinger.com/support/10717644-new-web-and-cloud-hosting-limits-at-hostinger/) | E-mail gratuit inclus avec les hébergements web et cloud : de 1 à 100 boîtes (ou illimité) selon le forfait et sa version. |
| [Essai Business Email](https://www.hostinger.com/support/how-the-hostinger-mail-trial-works/) | Essai gratuit inclus avec les hébergements ; à la fin, passe en Business Starter payant si un moyen de paiement est enregistré. |
| [Supprimer une boîte](https://www.hostinger.com/support/11091718-how-to-change-or-delete-your-hostinger-email-mailbox/) | Supprimer une boîte efface ses e-mails (récupérable 30 jours) et libère sa place. |

## 3. Prouvé / à essayer

| Prouvé (12-05) | À essayer pendant la construction |
|---|---|
| Lire la boîte depuis le Mac (IMAP) | Lister et ouvrir les e-mails dans le QG sans les marquer lus |
| Envoyer depuis contact@ (SMTP), arrivé chez Lucas | Envoyer depuis info.annonceur@, info.conducteur@, partenaires@ (au 1er envoi réel) |
| Réception sur contact@ | Réception sur les 3 autres alias |
| Réponse dans le même fil (webmail) | Réponse dans le même fil depuis le QG |
| | Copie dans « Envoyés » depuis le QG (à faire nous-mêmes : la porte SMTP ne la fait pas) |

## 4. Garde-fous (tous obligatoires)

1. **Aucun envoi sans le clic de Lucas** dans le QG (bouton « Envoyer » sur un e-mail qu'il a lu). Les agents préparent des brouillons, jamais plus.
2. **Pas de MCP ni de connecteur avec droit d'envoi** donné aux agents (le connecteur Hostinger Mail permet d'envoyer : refusé). Pas de clé API créée tant qu'on ne prend pas la voie A.
3. **Mot de passe dans le trousseau du Mac**, jamais dans le dépôt ni le chat (déjà en place). Révocable : changer le mot de passe dans hPanel coupe tout accès d'un coup.
4. **E-mails gardés sur le Mac** (dossier privé ignoré par git), jamais dans le dépôt, le journal ou l'état publié (dépôt public, RGPD). Le QG en ligne ne montre pas la messagerie.
5. **Pas de webhook** : il exigerait d'ouvrir le Mac sur internet et ferait passer expéditeur + début du message par une adresse publique. La relève se fait depuis le Mac, quand le QG tourne.
6. **Échec d'envoi visible** : message rouge sur l'e-mail dans le QG + alerte à Malo ; l'e-mail reste en brouillon, rien n'est perdu.
7. **Un seul essai réel avant d'ouvrir** : un e-mail du QG vers Lucas, depuis contact@, avec son accord ; on vérifie arrivée, expéditeur, fil et copie dans « Envoyés ».
8. **Retrait** : un interrupteur coupe la relève et l'envoi ; pour tout retirer, supprimer le mot de passe du trousseau (commande donnée à Lucas le jour où il le veut).
9. **(Léo) Rien du contenu des e-mails dans le journal ni les messages du QG** : `journal.jsonl` part sur le dépôt public. Les agents qui trient écrivent leurs brouillons dans le dossier privé du Mac ; dans le journal, seulement « 3 brouillons prêts », sans nom, adresse, objet ni extrait.
10. **(Léo) Le bouton « Envoyer » n'accepte que le QG lui-même** : le serveur écoute déjà seulement le Mac (127.0.0.1), mais n'importe quelle page web ouverte dans le navigateur de Lucas peut lui écrire. Les routes de la messagerie (lire, envoyer) vérifient l'origine (`Origin` = localhost:4400) et un jeton de session donné à la page du QG au chargement ; sinon refus. Test : une demande venue d'une autre origine est refusée.
11. ~~**(Léo) Plafond d'envois par jour dans le code** (ex. 20, réglable)~~ **retiré par décision de Lucas (2026-12-05, « je veux pas de limite »)** ; reste : un seul envoi par clic (pas de double envoi si Lucas clique deux fois) : évite qu'une erreur fasse partir des dizaines d'e-mails et que Hostinger bloque la boîte.

## 5. Étapes (chacune testée avant la suivante)

| # | Étape | Qui | Test |
|---|---|---|---|
| 1 | Relève : lire la Réception (et les alias) sans marquer lu, copie sur le Mac seulement | Malo | copie du dépôt, vraie boîte en lecture seule, rien dans etat.json |
| 2 | Onglet « Messagerie » dans le QG (liste, lecture, adresse qui a reçu) | Sam | `tester_qg.py`, ordinateur + téléphone ; absent du QG en ligne |
| 3 | Brouillons : tri et réponses préparées, montrés à Lucas | Suivi commercial (Paul décide qui) | brouillons visibles, aucun envoi possible par l'agent |
| 4 | Envoi au clic, choix de l'adresse « De », réponse dans le fil, copie dans « Envoyés » | Malo (envoi), Sam (bouton) | faux serveur d'abord, garde-fous 10 et 11 testés, puis l'essai réel unique (garde-fou 7) |
| 5 | Échec visible + alerte + interrupteur | Malo, Sam | panne simulée (mauvais serveur) : rouge, brouillon gardé |
| 6 | Relecture et tests de bout en bout | Léo | avant de dire à Lucas que c'est prêt |

Secours prêt, pas lancé : si l'envoi depuis un alias est refusé un jour → le duo propose à Lucas d'en faire une vraie boîte (achat = son accord), puis on branche l'envoi sur cette boîte (SMTP, ou API A).

## 6. Points ouverts (X)

- Chiffre des limites : requêtes API X ; envois par jour : trouvés (voir tableau), forfait de Lucas X.
- Forfait e-mail de Lucas, places de boîte libres, prix d'une boîte en plus : X (hPanel > Emails > Boîtes).
- Passer contact@ d'alias à vraie boîte sans perdre d'e-mail : marche exacte X (à lire seulement si le secours sert).

## 7. Format de rangement pour l'onglet (Léo + Malo, 2026-12-05, fixé à la relecture de l'étape 1)

Données de la relève : **le format de [[releve]] (version 1) tel quel**, sans changement. Ce qui s'ajoute pour l'étape 2 :

**Côté Malo (dans `outils/local.py`, avant l'onglet)**
- Toutes les routes ci-dessous : refus si `Host` n'est pas `localhost:4400` / `127.0.0.1:4400` (contre le « rebinding »), si `Origin` (quand il est là) n'est pas le QG, ou si l'en-tête `X-Adsmove-Jeton` ne correspond pas. Jeton : tiré au hasard au démarrage de `local.py`, donné par `GET /api/messagerie/jeton` (mêmes vérifications d'hôte et d'origine), gardé en mémoire par la page (jamais dans `localStorage` ni le dépôt). Garde-fou 10.
- `GET /api/messagerie` → `{"active": bool, "derniere_releve": str, "nb": int, "messages": [...]}`, du plus récent au plus ancien ; chaque élément : `uid, date, de, objet, boite, adresses_recues, apercu` (les 140 premiers caractères de `texte`), `nb_pieces, lu` (QG), `lu_sur_serveur, sur_serveur, notre_envoi, trop_gros`.
- `GET /api/messagerie/<uid>` → la fiche complète **sans `html`** (étape 2 : texte seulement).
- `POST /api/messagerie/lu` `{"uid": int, "lu": bool}` → lu/non lu **propre au QG**, rangé dans `entreprise/prive/messagerie/qg.json` = `{"version": 1, "uidvalidity": int, "lus": [uid, …]}` (écrit seulement par `local.py`, atomique, 600). Si `uidvalidity` ne correspond plus à celui de la relève : on repart de `lus: []`. Le serveur Hostinger n'est jamais touché.
- Relève automatique : fil à part, toutes les 5 minutes tant que le QG tourne, une seule à la fois (verrou). Interrupteur (garde-fou 8) : `entreprise/prive/messagerie/reglages.json` `{"releve": true}` ; `false` = plus aucune connexion au serveur, `active: false` dans la liste.
- Dossier de test : `ADSMOVE_MESSAGERIE=<dossier>` remplace `entreprise/prive/messagerie/` (dans `releve.py` et `local.py`). Les tests de Sam utilisent un dossier de **faux** e-mails, jamais les vrais (captures comprises).

**Côté Sam (onglet, après les routes)**
- Onglet visible seulement si la page tourne sur `localhost` **et** que `GET /api/messagerie` répond ; sinon rien (QG en ligne : pas d'onglet, garde-fou 4).
- Affichage par `textContent` uniquement : objet, nom, adresse, texte. **Jamais `innerHTML` avec du contenu d'e-mail.** Pas de HTML ni de téléchargement de pièce à l'étape 2 (liste nom + taille seulement).
- Filtre par adresse qui a reçu (`boite`), « à trier » à part ; lu/non lu via la route `lu`. Ne jamais faire perdre ce que Lucas tape.

## Relecture de Léo (2026-12-05) : OK à envoyer, corrigé dans le fichier

- **API Hostinger : vérifié moi-même** (spec OpenAPI v1.4.0, `V1.Send.Request`) : champs `to, cc, bcc, subject, text, html, attachments, inReplyTo, forwardOf, displayName`, aucun champ d'expéditeur, zéro « alias » dans la spec. La conclusion de Malo tient.
- **Gmail : vérifié** sur l'image 1 (« Mobile uniquement », serveur sortant `smtp.hostinger.com`) et la page Google (Gmailify et POP qui s'arrêtent). Même porte d'envoi = même risque.
- **Message** : le brouillon ne répondait pas à la peur de Lucas (« Gmail, c'est un connecteur que Hostinger accepte »). Ajouté : Gmail passe par la même porte, donc bloquerait aussi. Ajouté : la réception continue même si l'envoi bloque. **Pas** promis « réponds depuis ta messagerie Hostinger » : répondre au webmail « bugue » chez lui (note e-mail, cause inconnue). « contact@ » → « l'adresse bloquée » (vaut pour les 4). « webmail » retiré (mot technique). 4 puces, une question oui/non avec ce que « non » veut dire.
- **Garde-fous ajoutés** : 9 (rien du contenu dans le journal public), 10 (le bouton Envoyer refuse les demandes qui ne viennent pas du QG : aujourd'hui `local.py` ne vérifie pas l'origine), 11 (plafond par jour + pas de double envoi).
- **Étapes** : bonnes, testées une par une ; je relis à l'étape 6 et aussi l'étape 4 avant l'essai réel.
