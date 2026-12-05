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

## Demande de Lucas sur les alias (2026-12-04, soir)

- Aucun alias créé : il attend une liste « ultra pertinente » pour toute la boîte, les importants d'abord.
- À vérifier pour lui : nombre d'alias possibles (il croit 5, non confirmé), et si on peut en supprimer un puis en recréer un.

## Limites Hostinger vérifiées (Malo, 2026-12-04, pages officielles lues)
- Alias par boîte : Starter 5, Standard 10, Premium 30 (page de vente Hostinger « business email »). Forfait de Lucas : X (visible dans Hostinger > Emails).
- Supprimer un alias libère la place pour un autre nom ; pas de renommage (supprimer puis recréer). Gestion : Emails > Mailboxes > « Email Alias ». Compteur « x sur 5 » : pas vu dans l'aide.
- Recevoir : tout arrive dans la boîte principale. Répondre/envoyer depuis un alias : OK dans le webmail Hostinger (champ « De », nom affiché réglable).
- **Point dur** : Hostinger écrit que l'envoi depuis un alias ne marche QUE dans son webmail, pas dans les apps externes (Gmail, Apple Mail, donc le QG aussi). Non supporté = peut marcher ou être refusé : test 3 décisif. Sinon : webmail, plan B (vraies boîtes) ou QG depuis la boîte principale.
- Liste proposée par importance : contact@, annonceurs@, conducteurs@, prospection@, partenariats@ ; factures@ plus tard. Brouillon pour Léo : livrables/technique/2026-12-04-liste-alias/reponse.md. Écart signalé : decisions.md garde l'ancienne liste du 12-03 (info@…).
- Note : prospection en nombre depuis le domaine = risque de réputation (indésirables) ; à voir avec le pôle Prospection.

## Liste revue avec la réponse de Lucas (Léo, 2026-12-04, soir)
- Réponse de Lucas : contact@ OK ; prospection@ NON ; partenariats → nom plus global ; annonceurs/conducteurs OK sous la forme « info.annonceur ».
- Liste reposée (question q-alias-liste, mise à jour, pas de doublon) : contact@, info.annonceur@, info.conducteur@, partenaires@. 4 alias, 1 place libre sur 5 (factures@ plus tard ; pro@ en réserve). Rien créé avant son oui.
- Point dans un alias : NON écrit dans l'aide Hostinger (pages alias Hostinger Email, Titan et webmail lues le 4/12, rien sur les caractères). Indice : la boîte nominative de Lucas contient déjà un point. Si refusé à la création : tiret (info-annonceur@).
- Risque remonté à Axel (pour Hugo), pas à Lucas : sans prospection@, les réponses aux e-mails d'approche arriveront sur l'adresse d'envoi (souvent contact@ ou la nominative) ; prospection en nombre depuis le domaine = risque de réputation.
- Astuce : l'aide Hostinger se cherche par `https://www.hostinger.com/support/wp-json/wp/v2/search?search=<mots>` (l'ancien lien support.hostinger.com redirige vers une mauvaise page).
- 2026-12-04, 20 h : Lucas « j'ai pas compris » → réexpliqué sans technique : 4 adresses en plus, toutes dans sa boîte habituelle, écrites en entier avec un exemple de qui écrit. Même question q-alias-liste, rien créé avant son oui.

## Comparaison avec les concurrents (Léo, 2026-12-04, soir)
Détail et sources : livrables/technique/2026-12-04-benchmark-emails/comparaison.md.
- Petits acteurs (Rainbooh, BBDO) : une seule adresse générale pour tout, vie privée comprise. Plusieurs publics (Taxis Verts, Cambio) : une adresse par public. Personne n'a d'adresse « vie privée » à part.
- Règles : Belgique = e-mail + téléphone obligatoires sur le site si services en ligne (SPF Économie) ; RGPD = coordonnées du responsable, pas d'adresse dédiée ; postmaster@ exigé pour tout domaine qui reçoit des e-mails (RFC 5321).
- **5 alias proposés (définitifs, en attente du oui de Lucas)** : contact@, info.annonceur@, info.conducteur@, partenaires@, postmaster@. factures@ plus tard. Inconnu : Hostinger gère-t-il postmaster@ tout seul (X).
- Écart : `outils/entreprise.json` garde global@ comme identifiant d'envoi (abandonné le 3/12) → Malo.

## Liste définitive des 5 alias (Léo, 2026-12-04, 20 h 45, demande de Lucas)
- contact@ (général, vie privée comprise) · info.annonceur@ · info.conducteur@ · partenaires@ · factures@ (paiements). Tous vers la boîte principale.
- postmaster@ sort des 5 (consigne du duo) : adresse technique, gérée à part ; Hostinger la gère-t-il seul : X, à vérifier par Malo.
- Pas d'adresse vie privée : personne n'en a chez les concurrents et le RGPD ne l'exige pas (contact@ suffit).
- Point refusé à la création → tiret. Question q-alias-liste mise à jour (créer les 5 ?). Rien créé avant son oui ; puis les 3 tests.

## factures@ retiré (Lucas, 2026-12-05)
- Lucas n'a pas mis factures@ : pas besoin de facturer pour l'instant. La 5e place reste libre pour plus tard.
- Liste gardée : contact@, info.annonceur@, info.conducteur@, partenaires@ (4 alias, vers la boîte principale).
- Création : À CONFIRMER (question q-alias-4-crees : déjà créées, avec l'orthographe exacte vue chez Hostinger, ou guidage). Rien n'est considéré créé, rien coché. q-alias-liste fermée (répondue).
- Après sa réponse : tests, contact@ d'abord (Malo, Opus 5.5).

## 4 alias créés (Lucas, 2026-12-05)
- contact@adsmove.be, info.annonceur@adsmove.be, info.conducteur@adsmove.be, partenaires@adsmove.be : créés (le point est accepté). 5e place libre.
- Reste : les 3 tests (réception, réponse depuis l'alias dans le même fil, envoi depuis l'alias).
- 2026-12-05 (Malo) : consigne des tests mise à jour (livrables/technique/2026-12-04-tests-alias/consigne.md) : contact@ d'abord (3 tests, réponse et envoi dans le webmail Hostinger), puis réception seule pour les 3 autres. Test 1 envoyé à Lucas ; suite après sa réponse. Rien coché avant les 3 tests réussis ; test 3 raté → plan B par le duo.
- 2026-12-05 (Léo) : consigne des tests relue, test 1 donné à Lucas correct. Précisions ajoutées (spams, ligne « De »/« From: »). L'étape du plan « Valider les 5 adresses » (phase Identité) est à passer à 4 par Iris.
- 2026-12-05 (Jade, duo avec Iris) : étapes du plan mises à jour : « Tester tes 4 adresses e-mail » et « Créer les 4 adresses dans Hostinger » (fait le 5 déc.). Rien coché : les deux se cochent ensemble après les 3 essais réussis, confirmés par Iris.

## Essai contact@ : retour de Lucas (2026-12-05, QG, à Malo)
- Le message envoyé à contact@ est arrivé (test 1 réussi).
- En répondant dans le webmail Hostinger, l'adresse principale est proposée par défaut ; Lucas peut cliquer sur « De » et choisir l'alias. Il dit que c'est parfait (capture reçue).
- Pas encore confirmé : réponse réellement reçue depuis l'alias dans le même fil, et envoi d'un nouveau message depuis l'alias. Rien coché.
- Attention : la capture montre l'adresse nominative (dépôt public).
- 2026-12-05 (Malo, duo Axel + Léo) : la capture de Lucas montrait son adresse nominative : déplacée hors de ce qui est publié (dossier privé ignoré par git, jamais envoyée sur GitHub). Les 4 captures déjà publiées (12-04) ne montrent que le QG : rien de perso. Lucas a l'essai 2 à faire (répondre à « test 1 » en choisissant contact@, puis vérifier fil + expéditeur dans son Gmail). À chaque réponse, l'adresse principale est proposée par défaut : choisir l'alias à la main.

## Essai 2 réussi, question sur la suite (Lucas, 2026-12-05, QG, à Malo)
- La réponse arrive dans le même fil, envoyée avec l'alias qu'il a choisi (test 2 réussi). Il dit avoir tous les alias.
- Il demande comment faire le reste de la partie e-mail. Pistes citées, rien de tranché : écrire directement depuis le QG, ou connecter Gmail avec un agent qui y a accès et s'occupe de tout.
- 2026-12-05 (Malo, décision du duo Axel + Léo) : Gmail abandonné (envoi depuis un alias garanti seulement dans le webmail Hostinger). On reste au webmail pour l'instant.
  - Proposé à Lucas (question q-email-qg) : e-mails rangés dans le QG sur son Mac, un agent prépare les réponses, rien ne part sans son clic. Avant : un seul essai d'envoi depuis contact@ vers lui, avec son oui. Non garanti.
  - Si l'essai rate : lecture + brouillons dans le QG, envoi au webmail. S'il dit oui : mot de passe dans le trousseau du Mac, aucun e-mail ni adresse de personne dans le dépôt, le journal ou l'état publié.
  - Encore à confirmer par Lucas (demandé dans le même message) : nouveau message depuis l'alias (test 3) et réception sur les 3 autres alias. Rien coché avant.

## Choix de Lucas : plus de webmail Hostinger (2026-12-05)
- Réponse à q-email-qg : il veut notre messagerie (QG adsmove) avec un agent qui envoie les e-mails, ou sinon un connecteur Gmail ou autre. Le repli « envoyer au webmail » ne lui convient pas.
- Inchangé : rien ne part sans sa validation.
- 2026-12-05 (Malo, méthode du duo Axel + Léo) : réponse envoyée : messagerie dans le QG (lecture + réponses, Hostinger reste là où les e-mails arrivent, e-mails gardés sur le Mac, pas sur le QG en ligne), QG conseillé plutôt que Gmail. Question q-email-essai : son oui pour un seul e-mail d'essai depuis contact@ vers lui. q-email-qg réglée. Rien construit ni envoyé.

## Oui à l'essai (Lucas, 2026-12-05)
- « yess ! » à q-email-essai : messagerie dans le QG, d'abord un e-mail d'essai de contact@ vers lui.
- 2026-12-05 (Malo, méthode du duo Axel + Léo) : essai prêt, pas encore donné à Lucas (relecture de Léo d'abord). Identifiant d'envoi = sa boîte nominative, rangée dans le trousseau du Mac avec le mot de passe (plus de global@ dans la config publique). E-mails préparés gardés sur le Mac (dossier privé), jamais dans l'état publié : l'onglet E-mails n'est rempli que dans le QG du Mac. Testé avec un faux serveur ; le vrai envoi depuis contact@ reste à confirmer par Lucas (arrivé + expéditeur).
- 2026-12-05 (relecture Léo) : mot de passe rangé par `security add-generic-password -w` lancé hors du terminal (sinon il bloque dans un vrai terminal) ; un mot de passe avec accent revient en hexadécimal et est redécodé par `courriers.mot_de_passe()`. Connexion chiffrée à Hostinger OK depuis le Python du Mac.
