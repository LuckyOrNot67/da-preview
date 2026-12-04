---
tags: email, outils, technique, qg
resume: Envoi des e-mails depuis le QG (clic « OK » de Lucas).
---
# Envoi des e-mails depuis le QG

Les agents préparent les e-mails ; **rien ne part sans le clic de Lucas** (voir [[regles]]).

## Comment ça marche

1. Un agent dépose un e-mail : `python3 outils/qg.py courrier --de info@adsmove.be --a … --objet … --corps … --agent …`.
   Il apparaît dans l'onglet **E-mails** du QG (fichier dans `entreprise/courriers/`).
2. Lucas lit, puis clique **OK, envoie** (deux appuis, pour éviter une erreur) ou **Non / à revoir** (avec un petit mot pour l'agent).
3. L'envoi se fait **seulement** depuis le Mac de Lucas, quand `python3 outils/local.py` tourne. Si Lucas valide depuis le QG en ligne,
   l'e-mail reste « validé » et part dès que le QG local est ouvert.
4. L'e-mail part par le serveur d'envoi Hostinger (`smtp.hostinger.com`, port 465, chiffré). L'adresse affichée comme expéditeur est
   l'alias choisi (ex. `info@adsmove.be`). Une copie cachée (Bcc) arrive dans la boîte principale : Lucas la voit dans Gmail.
5. Si le texte change après le clic de Lucas, l'e-mail revient à « à valider ».

## Ranger le mot de passe (une seule fois, sur le Mac)

Le mot de passe de la boîte principale ne va **jamais** dans le dépôt ni dans un fichier. Il se range dans le trousseau du Mac.
Dans le Terminal, tape cette commande (elle te demande le mot de passe, il ne s'affiche pas et n'est pas écrit dans la commande) :

```
security add-generic-password -s adsmove-smtp -a global@adsmove.be -w
```

- Si tu changes le mot de passe plus tard : ajoute `-U` après `add-generic-password`.
- Tant que ce n'est pas fait, le QG affiche « mot de passe pas encore configuré » et **rien n'est envoyé**.
- L'adresse d'identifiant (provisoirement `global@adsmove.be`) est dans `outils/entreprise.json`, champ `smtp_identifiant`. Vide = pas d'envoi.
- La première fois, macOS peut demander l'autorisation de lire le trousseau : choisis « Toujours autoriser » pour `python3`.

## Tests

Sans toucher à la vraie boîte : lancer un faux serveur (`python3 -m aiosmtpd -n -l localhost:1025`) puis
`ADSMOVE_SMTP_TEST=localhost:1025 python3 outils/local.py`. L'e-mail est reçu par le faux serveur, pas envoyé.

## Ce qui est vérifié (Malo, 2026-12-03)

**Mise à jour 2026-12-04 : pages Hostinger lues, voir [[email]] (« Limites Hostinger vérifiées »). Point dur : Hostinger ne documente l'envoi depuis un alias que dans son webmail, pas dans Gmail ni une app externe (donc test 2 et 3 décisifs).** Ancien lien d'aide (1583295) mort : remplacé par https://www.hostinger.com/support/5240877-how-to-set-up-an-email-alias-with-hostinger-email/

**Sources en ligne (2026-12-03) : PAS vérifiées ce jour-là.** L'accès au web (recherche et lecture de pages) a été refusé à Malo pendant cette mission.
Rien ci-dessous ne vient donc d'une source lue ce jour. Pages à relire dès que l'accès web est ouvert :
- Hostinger, alias : https://support.hostinger.com/en/articles/1583295-how-to-create-an-email-alias-at-hostinger
- Hostinger, réglages IMAP/SMTP : https://support.hostinger.com/en/articles/1575756-how-to-get-email-account-configuration-details-for-hostinger-email
- Gmail, « Envoyer en tant que » : https://support.google.com/mail/answer/22370
- Gmail, « Consulter d'autres comptes » (POP, Gmailify) : https://support.google.com/mail/answer/21289

| Point | État | Ce qu'on croit (à confirmer) |
|---|---|---|
| Alias sur une boîte Hostinger | pas confirmé | Oui, créés dans hPanel ; nombre max selon le forfait : X |
| Envoyer depuis un alias (webmail Hostinger) | pas confirmé | Probable |
| Envoyer depuis un alias via smtp.hostinger.com connecté avec la boîte principale | pas confirmé | Probable (l'alias appartient à la boîte) ; risque : refus ou expéditeur réécrit |
| Gmail « Envoyer en tant que » via SMTP Hostinger + « répondre depuis l'adresse qui a reçu le message » | pas confirmé | Réglage Gmail connu, toujours proposé à notre connaissance |
| Réception dans Gmail | pas confirmé | Utiliser le **transfert automatique Hostinger → Gmail**, pas le POP : Google a annoncé fin 2025 l'arrêt de « Consulter d'autres comptes » (POP) et de Gmailify dans Gmail en 2026 (date exacte : X) |

**Code (`outils/courriers.py`), relu ligne à ligne (test automatique pas lancé : commande refusée pendant la mission) :**
- connexion : `smtp.hostinger.com:465` chiffré, identifiant = `smtp_identifiant` (boîte principale), mot de passe lu dans le trousseau : OK ;
- en-tête `From` = l'alias choisi : OK ; pas de `Reply-To` : pas nécessaire, la réponse du client va au `From`, donc à l'alias ;
- copie cachée vers la boîte principale (pas d'en-tête Bcc) : OK ;
- l'« enveloppe » (adresse technique de retour, visible seulement dans les détails techniques de l'e-mail) = boîte principale.
  Si Lucas veut que `global@` n'apparaisse nulle part, on pourra mettre l'alias à la place, une fois le test 2 réussi ;
- pas encore géré : répondre « dans le fil » depuis le QG (en-têtes `In-Reply-To` / `References`). Pour l'instant, les réponses dans le fil se font depuis Gmail.

**Le test de 2 minutes (une fois la boîte et un alias `info@` créés), AVANT de bâtir le reste :**
1. Webmail Hostinger : écrire depuis `info@` vers son Gmail perso. Dans Gmail, « Afficher l'original » : l'expéditeur est-il bien `info@` ?
2. Depuis le QG (mode local) : un e-mail de test `info@` → Gmail perso. Même contrôle. Réussi = le QG marche avec les alias.
3. Gmail : ajouter `info@` dans « Envoyer en tant que » (serveur smtp.hostinger.com, port 465, SSL, identifiant = boîte principale),
   cocher « Répondre à partir de l'adresse à laquelle le message a été envoyé ». Envoyer un e-mail à `info@` depuis le Gmail perso, répondre : la réponse part-elle de `info@` ?

**Plan B si un test échoue :** créer de vraies boîtes (une par adresse : `info@`, `factures@`…), chacune avec son mot de passe, chacune transférée vers Gmail.
Coût : selon le forfait (souvent plusieurs boîtes incluses, nombre : X). Le QG suit : il faudra un mot de passe par adresse dans le trousseau (Malo adapte `courriers.py`).

Voir aussi : [[ton-et-interdits]]
