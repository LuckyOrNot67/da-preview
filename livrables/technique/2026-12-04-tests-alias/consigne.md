# Tests des alias (à faire par Lucas, une étape à la fois)

> **Mise à jour 2026-12-05** : les 4 alias sont créés (confirmé par Lucas) : contact@, info.annonceur@, info.conducteur@, partenaires@ (adsmove.be), tous vers la boîte principale.
> Ordre : **contact@ d'abord, les 3 tests** ; ensuite les 3 autres, **test 1 (réception) seulement**.
> Rien n'est coché dans le plan (alias-email / creer-alias) avant que les 3 tests de contact@ soient réussis (décision d'Axel). Si le test 3 échoue : plan B décidé par le duo Axel + Léo.
> Relue par Léo le 2026-12-05 : test 1 déjà donné correct ; ajouts : spams si rien reçu, « De » / « From: » dans l'original. On donne à Lucas un test à la fois, la suite après sa réponse.

Objectif : vérifier qu'un alias reçoit bien dans ta boîte principale,
qu'on peut répondre depuis lui, et qu'on peut envoyer depuis lui.
Ne tape aucune adresse perso ni aucun mot de passe dans le QG ni dans un message : le dépôt est public.

Avant de commencer : il te faut une autre adresse à toi (Gmail perso, par exemple) pour écrire et lire.

Point connu (aide Hostinger, voir la note e-mail du cerveau) : envoyer ou répondre **depuis un alias** n'est prévu que dans le **webmail Hostinger**, pas dans Gmail ou Apple Mail. Les tests 2 et 3 se font donc dans le webmail Hostinger.

## Partie A : contact@ (3 tests)

### Test 1 : l'alias reçoit dans la boîte principale

1. Depuis ton Gmail perso, écris un e-mail à contact@adsmove.be, sujet « test 1 ».
2. Va dans ta boîte principale adsmove (webmail Hostinger).
3. Dis-moi : **le message est-il arrivé ?** « oui » ou « non » (ou une capture, sans ton adresse perso visible si possible).

Si ça n'arrive pas : attends quelques minutes et regarde aussi dans les indésirables (spams) de la boîte adsmove. Toujours rien : ne fais pas les tests 2 et 3, dis-le-moi, on regarde l'alias.

### Test 2 : répondre depuis l'alias, dans le même fil

1. Dans le webmail Hostinger, ouvre le message « test 1 ».
2. Clique sur Répondre. Vérifie que le champ « De » affiche contact@ (sinon choisis-le dans la liste). Écris « réponse test 2 ». Envoie.
3. Regarde dans ton Gmail perso : la réponse est-elle dans le même fil que « test 1 » ?
4. Ouvre la réponse, clique sur les 3 petits points, puis « Afficher l'original ».
5. Cherche la ligne « De » (en haut du tableau ; dans le texte brut, elle s'appelle « From: »). Elle doit afficher contact@adsmove.be, pas ta boîte principale.
6. Dis-moi : **même fil oui ou non, et expéditeur = contact@ oui ou non ?**

### Test 3 : envoyer un nouveau message depuis l'alias

1. Dans le webmail Hostinger, clique sur Nouveau message.
2. Dans le champ « De » (ou « Expéditeur »), choisis contact@.
3. Écris à ton Gmail perso, sujet « test 3 ». Envoie.
4. Dans ton Gmail perso, ouvre « test 3 », 3 petits points, « Afficher l'original », cherche la ligne « De » (ou « From: »).
5. Dis-moi : **le « De : » affiche-t-il contact@ ?** Et : **Hostinger t'a-t-il affiché un message d'erreur ou une limite ?** (copie le texte exact si oui).

## Partie B : les 3 autres alias (réception seulement)

Seulement après la partie A. Pour chacun : info.annonceur@, info.conducteur@, partenaires@ :
1. Depuis ton Gmail perso, écris à l'alias, sujet « test réception » + le nom de l'alias.
2. Dis-moi : **arrivé dans la boîte principale, oui ou non ?**

## Ce que tu me renvoies

- contact@ test 1 : oui / non
- contact@ test 2 : même fil (oui / non), expéditeur contact@ (oui / non)
- contact@ test 3 : expéditeur contact@ (oui / non), erreur ou limite (texte exact, ou « rien »)
- info.annonceur@, info.conducteur@, partenaires@ : reçu oui / non

Rien n'est envoyé à quelqu'un d'autre pendant ces tests, et rien n'est coché dans le QG.
