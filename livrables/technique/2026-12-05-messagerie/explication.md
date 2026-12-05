---
tags: email, technique, messagerie
resume: Brouillon de Malo (2026-12-05) : explication technique du fonctionnement de la messagerie du QG pour Lucas, à relire par Léo avant envoi.
---
# Explication technique de la messagerie (brouillon, pour Lucas)

État : **relu et corrigé par Léo, envoyé à Lucas tel quel par Malo (2026-12-05 07:25). Réponse attendue sur q-plan-messagerie.** Demande de Lucas (2026-12-05) : « donne-moi juste le fonctionnement, tu peux me parler en technique, et après je te dis oui ou non ».
Base : [[plan]] (même dossier). Envoi prévu par la tâche « malo-envoie-explication », après la relecture.

## Message (à envoyer tel quel avec `qg.py ajouter --type message --de malo --a lucas`)

```
Voilà comment ça marcherait, en technique (rien n'est construit, tout ça est le plan). **Ta réponse oui/non va sur la question du plan déjà ouverte.**

Le fonctionnement prévu
1. Lecture : quand le QG tourne sur ton Mac, son petit serveur se connecte à ta boîte Hostinger en IMAP (imap.hostinger.com) et lit la Réception sans marquer les e-mails comme lus. Ceux arrivés quand le QG est fermé restent dans ta boîte et sont relevés au lancement suivant.
2. Copie : chaque e-mail est copié dans un dossier privé de ton Mac, exclu du dépôt : il ne part jamais sur GitHub.
3. Affichage : un onglet « Messagerie » dans le QG, sur ton Mac seulement. Le QG en ligne ne le montre pas.
4. Brouillons : les agents trient et écrivent leurs réponses dans ce même dossier privé. Ils n'auront aucun moyen d'envoyer.
5. Envoi : tu cliques « Envoyer ». Le serveur envoie en SMTP (smtp.hostinger.com) avec l'adresse « De » que tu choisis (contact@adsmove.be, info.annonceur@adsmove.be…), répond dans le même fil, puis range lui-même une copie dans « Envoyés » en IMAP (le SMTP ne le fait pas).
6. Mot de passe : celui de ta boîte, déjà rangé dans le trousseau de ton Mac (c'est lui qui a servi aux essais). Le changer dans hPanel coupe tout d'un coup.

Les garde-fous prévus
- Le serveur refuse toute demande qui ne vient pas du QG lui-même (vérif de l'origine + jeton secret donné à la page). Aujourd'hui il ne le fait pas encore : c'est à construire.
- Plafond d'envois par jour dans le code, et un double clic n'envoie qu'une fois.
- Envoi raté : message rouge, ta réponse reste en brouillon, rien n'est perdu.
- Aucun contenu d'e-mail (nom, adresse, objet, texte) dans le journal du QG, qui part sur GitHub en public.
- Pas de webhook (il faudrait ouvrir ton Mac sur internet) ni d'API Hostinger.

Pourquoi pas les autres voies
- API Hostinger : sa demande d'envoi n'a pas de champ « De », elle envoie toujours depuis ta boîte à ton nom, donc jamais depuis tes alias.
- Gmail : seulement sur l'appli téléphone, et il envoie par la même porte smtp.hostinger.com que nous, donc même risque.

Ce qui est prouvé, ce qui ne l'est pas
- Prouvé : la connexion IMAP à ta boîte depuis le Mac (elle a compté tes e-mails, sans en ouvrir aucun), l'envoi SMTP depuis contact@adsmove.be, la réception sur contact@adsmove.be.
- Pas encore testé : ouvrir un e-mail sans le marquer lu, tout ce qui se passe dans le QG (liste, lecture, bouton Envoyer), l'envoi et la réception sur tes 3 autres adresses, la réponse dans le fil depuis le QG, la copie dans « Envoyés ».
- Limite d'envoi de Hostinger (aide officielle, lue le 2026-12-05) : par boîte, sur 24 h glissantes, 1 000 e-mails (Business Starter) ou 3 000 (Standard, Premium), 100 pendant l'essai gratuit ; ton forfait : X (Hostinger > Emails). Nous, on n'a plus aucune limite à nous (décision de Lucas, 2026-12-05). Et l'aide Hostinger ne parle d'envoi depuis un alias que dans son webmail ; pour une autre appli, elle conseille d'en faire une vraie boîte. L'essai depuis contact@ a marché, mais rien ne garantit que ça dure.

Les risques (rien n'est promis)
- Hostinger peut bloquer l'envoi depuis un alias un jour. Tu continues à recevoir ; secours : répondre depuis la messagerie Hostinger, ou faire de cette adresse une vraie boîte (gratuite si ton forfait a une place libre, sinon payée à Hostinger ; seulement avec ton accord). Le plus probable si ça arrive : toutes les adresses en plus d'un coup, pas une seule. Supprimer et recréer l'adresse ne servirait à rien (même blocage) et ferait perdre les e-mails reçus entre-temps.
- Ça ne marche que quand le QG tourne sur ton Mac.
- Le contenu de tes e-mails est lu par Claude (c'est lui qui trie et prépare les réponses).

Rien n'est construit avant ton oui, et on avance étape par étape, chacune testée.
```

## Pour Léo (relecture)

- Consigne du duo suivie : un message, technique autorisé (IMAP, SMTP, alias, webhook, jeton), étapes numérotées, sans nom de fichier ni durée, pas de copie du plan.
- Longueur : bien plus que 5 lignes. Choix assumé : Lucas a demandé le fonctionnement complet en technique ; la règle des 5 lignes est tenue par la 1re ligne (l'essentiel + l'action en gras). À couper si tu juges trop long (piste : fusionner « Pourquoi pas les autres voies » en une puce).
- Pas de nouvelle question : renvoi à q-plan-messagerie (sans dire son identifiant à Lucas : « la question du plan déjà ouverte »).
- Hôtes vérifiés dans le code : imap.hostinger.com:993 (essai de lecture) et smtp.hostinger.com:465 (envoi).
- Mots gardés en technique car demandés : IMAP, SMTP, webhook, API, jeton. « GitHub » gardé : Lucas le connaît (voyant du QG).

## Relecture de Léo (2026-12-05) : OK à envoyer, corrigé dans le fichier

- **Présent → prévu** : le brouillon décrivait le système comme s'il existait (« le serveur refuse… »). Tout est au conditionnel ou marqué « prévu », 1re ligne : « rien n'est construit ». Ajouté : la vérif d'origine n'existe pas encore dans le serveur local (garde-fou 10 du plan).
- **« Prouvé : la lecture » trop fort** : l'essai de lecture se connecte et compte les e-mails (STATUS), il n'en ouvre aucun. Corrigé en « connexion IMAP… a compté tes e-mails » ; « ouvrir sans marquer lu » passé en « pas testé ».
- **Hostinger** : « ne promet nulle part » → ce que dit vraiment l'aide (alias documenté dans le webmail seulement, vraie boîte conseillée pour une autre appli).
- **Adresses en entier** (contact@adsmove.be) : Lucas avait dit « j'ai pas compris » sur des adresses coupées (4/12).
- Ajouts honnêtes : e-mails arrivés QG fermé relevés au lancement suivant (IMAP les garde sur le serveur) ; la réception continue si l'envoi bloque ; copie « Envoyés » faite par nous, pas par le SMTP.
- Longueur gardée : Lucas a demandé le fonctionnement complet en technique.
