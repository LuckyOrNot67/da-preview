---
tags: email, technique
resume: Boîte e-mail, alias, Hostinger, Gmail.
---
# E-mail

Le nom de domaine est choisi et les adresses existent. Fournisseur de messagerie : Hostinger. Domaine : adsmove.be. Adresse principale : l'adresse nominative de Lucas, prénom.nom@adsmove.be (décision de Lucas, 2026-12-03, remplace global@). Boîte pas encore créée.
Besoin exprimé par Lucas :
- des alias (ex. info-conducteur@…) qui arrivent tous dans la boîte principale ;
- répondre depuis l'alias qui a reçu le message, dans le même fil, pour que la personne voie sa question puis la réponse.
Faisable avec la plupart des messageries pro (ex. Google Workspace : alias + « Envoyer en tant que » + « répondre depuis l'adresse qui a reçu le message »).
Le fil reste groupé tant qu'on répond au message (et pas en écrivant un nouveau). Réglage exact : dépend du fournisseur.

## À vérifier avant de valider (2026-12-03)
Inconnu : Hostinger accepte-t-il d'envoyer depuis un alias en se connectant avec global@ ? Non garanti. Test : e-mail d'essai vers Lucas
depuis un alias.

## Verdict de Malo (2026-12-03)
Web refusé : docs Hostinger/Gmail NON relues aujourd'hui. Avis basé sur le fonctionnement courant, à confirmer par test réel.
- Choisir global@ ne risque rien : si les alias échouent, plan B (une vraie boîte par adresse, voir [[envoi-emails]]), global@ reste la principale.
- À tester une fois la boîte créée : les 3 tests de [[envoi-emails]] ; points faibles : expéditeur d'alias via SMTP Hostinger, nombre d'alias du forfait (X).
- Décision du matin : global@ retenu. REMPLACÉE ensuite par la décision de Lucas ci-dessous (principale = adresse nominative).

## Adresse nominative de Lucas (2026-12-03)
Lucas veut une adresse nominative (prénom.nom@adsmove.be, non recopiée : dépôt public). Rien créé.

## Décision de Lucas : la principale, c'est son nom (2026-12-03)
- La vraie boîte (créée dans hPanel) = prénom.nom@adsmove.be. Raison de Lucas : si global@ et les alias ne marchent pas, il ne veut pas avoir payé pour rien ; avec son nom, l'adresse sert dans tous les cas.
- global@ et les alias (info@, factures@, info-conducteur@…) viennent EN PLUS, comme alias de cette boîte, si le test le permet. Sinon plan B : une boîte par adresse ([[envoi-emails]]).
- Casse : le domaine n'est jamais sensible à la casse, et en pratique la partie avant le @ non plus. On crée et on écrit tout en minuscules.
- Adresse exacte non recopiée ici (dépôt public).
- À faire : Lucas crée la boîte dans hPanel, puis les 3 tests de [[envoi-emails]].

## Boîte créée (2026-12-03)
- Lucas confirme : la boîte nominative existe dans Hostinger. Étape « email-pro » cochée.
- Prochaine étape : Lucas crée l'alias global@ (hPanel > Emails > alias/redirections), puis tests d'envoi depuis un alias (inconnu : Hostinger l'autorise-t-il ? nombre d'alias du forfait : X).

## Ordre des étapes (2026-12-03)
Lucas demande : Hostinger ou Gmail d'abord ? Malo : Hostinger d'abord (l'alias se crée dans hPanel), Gmail ensuite pour lire et répondre depuis l'alias. Mots de passe jamais dans le dépôt.

## global@ abandonné (2026-12-03)
Lucas : plus besoin de global@. Pas d'alias global@. Boîte principale = adresse nominative ; on teste directement un alias utile (ex. info@) : Hostinger envoie-t-il depuis un alias, et combien d'alias le forfait permet (X). Correction de Malo : son message de 19:10 demandait à tort global@.

## Alias proposés (2026-12-03)
Lucas : la principale = son nom ; il faut maintenant les alias pour tout le reste. Proposés par Malo, tous vers la boîte principale : info@ (contact général), info-conducteur@ (conducteurs), pub@ (annonceurs, devis), factures@ (paiements), prospection@ (e-mails d'approche). On crée info@ d'abord et on teste l'envoi depuis l'alias, puis les autres. Liste à confirmer par Lucas. Nombre d'alias du forfait : X.

## Alias revus (2026-12-03, demande de Lucas)
Pas de facturation pour l'instant. Proposés, tous vers la boîte principale :
- contact@ : contact global (site, mentions légales)
- annonceurs@ : entreprises qui veulent une pub (devis, page /demande)
- conducteurs@ : conducteurs qui veulent porter une pub (page /conducteur)
- partenariats@ : garages, imprimeurs, poseurs, presse
- prospection@ : réponses aux e-mails d'approche
Remplacent info@, info-conducteur@, pub@. factures@ : plus tard.
Suppression/modification d'un alias et limite du forfait Hostinger : NON vérifié (web refusé), donc X.
Source à lire : https://support.hostinger.com/en/articles/1583295-how-to-create-an-email-alias-at-hostinger

## Adresse dans l'historique du dépôt (2026-12-04)
L'adresse retirée du QG le 3/12 était l'adresse pro nominative (pas une adresse perso ; aucune adresse Gmail ou privée dans l'historique). Publique de toute façon : on laisse l'historique, pas de nettoyage (question fermée). Prochaine étape : créer l'alias contact@ avec Malo (question alias-contact).

## Point de Malo (2026-12-04) : alias, tests à venir
- Liste retenue à confirmer par Lucas (question q-alias, 2026-12-04) : contact@, annonceurs@, conducteurs@, partenariats@, prospection@ (toutes vers la boîte principale). Lucas a coché « créer-alias » dans le QG le 4/12 vers 4 h 44 : PAR ERREUR (il l'a signalé à 4 h 48), décochée par Léo.
- Ce qui reste à savoir : la liste (q-alias) et la création du premier alias, contact@ (alias-contact) ; limite du forfait Hostinger = X (non vérifiée, web refusé).
- Tests à venir (consigne : livrables/technique/2026-12-04-tests-alias/consigne.md, EN ATTENTE : rien n'est créé) :
  1. réception d'un alias dans la boîte principale ; 2. réponse depuis l'alias qui a reçu, même fil ; 3. envoi depuis l'alias.
- Étape « alias-contact » (question) et « creer-alias » du plan : pas fermées ni cochées tant que les 3 tests ne sont pas réussis.
- 2026-12-04 (annule la suite de la coche, décision d'Axel et Léo) : la coche « creer-alias » de 19 h 10 était aussi une erreur de Lucas, décochée. Aucun alias n'est créé à notre connaissance. Questions q-alias et alias-contact rouvertes, q-alias-crees annulée (sans objet). Règle remise : rien n'est coché ni fermé avant les 3 tests.

Voir : [[crm]] · [[site]]
