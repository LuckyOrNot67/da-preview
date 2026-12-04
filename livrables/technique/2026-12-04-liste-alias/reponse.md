# Liste des alias : brouillon de Malo pour Léo (2026-12-04)

Brouillon NON envoyé. Léo relit, corrige, envoie en mon nom (message + mise à jour de q-alias, sans doublon avec alias-contact).

## Ce que dit Hostinger (pages lues aujourd'hui)

Sources :
- Forfaits : https://www.hostinger.com/business-email (page de vente, lue le 2026-12-04)
- Créer / supprimer un alias : https://www.hostinger.com/support/5240877-how-to-set-up-an-email-alias-with-hostinger-email/
- Envoyer depuis un alias : https://www.hostinger.com/support/how-to-send-emails-from-an-email-alias-using-hostinger-mail-web-app/
- Alias, redirection, fourre-tout : https://www.hostinger.com/support/4469114-differences-and-applications-of-catch-all-forwarder-and-email-alias-at-hostinger/
- L'ancien lien noté dans le cerveau (1583295) renvoie maintenant vers une page sans rapport : remplacé.

| Point | Réponse officielle | Sûr ? |
|---|---|---|
| Nombre d'alias par boîte | Starter : **5** · Standard : **10** · Premium : **30** | Confirmé (page de vente). Le forfait de Lucas : **inconnu** (X). Lucas avait raison s'il est en Starter. |
| Supprimer puis recréer | Oui : bouton « Delete » qui « libère la place » pour un autre nom | Confirmé |
| Changer le nom d'un alias | Pas de renommage : on supprime et on recrée | Confirmé (le nom ne se modifie pas dans le webmail, seulement via le tableau de bord) |
| Où voir ses alias | Tableau de bord Hostinger > Emails > Mailboxes (à côté d'adsmove.be) > menu de gauche « Email Alias » | Confirmé. Un compteur « X sur 5 » : **pas vu dans l'aide**, à regarder sur place. Le forfait se voit au même endroit. |
| Recevoir sur un alias | Tout arrive dans la boîte principale | Confirmé |
| Répondre / envoyer depuis un alias | Oui dans le **webmail Hostinger** (champ « De »), la réponse du client revient sur l'alias. Nom affiché réglable par alias. L'adresse principale n'est pas montrée. | Confirmé |
| Envoyer depuis un alias ailleurs (Gmail, Apple Mail, le QG) | Hostinger écrit : « l'envoi depuis un alias ne marche que dans le webmail Hostinger, pas dans les applications de messagerie externes ». Pour une autre app, il conseille une **vraie boîte** par adresse. | **Point dur, nouveau.** Pas supporté officiellement : peut marcher techniquement ou être refusé. À tester (test 3). |

## Conséquence pour le plan (pour Axel et Léo, pas pour Lucas)

- Le plan « tout lire et répondre depuis Gmail » et « le QG envoie depuis l'alias » repose sur l'envoi hors webmail : **non garanti par Hostinger**.
- Ce qui est garanti : lire et répondre depuis chaque alias **dans le webmail Hostinger**.
- Si le test 3 échoue : soit Lucas répond depuis le webmail, soit plan B (une vraie boîte par adresse importante, payante), soit le QG n'envoie que depuis la boîte principale. Décision au duo puis à Lucas, plus tard, une fois le test fait.

## Écart entre les listes (à corriger)

- `cerveau/decisions.md` (ligne « Alias proposés », 12-03) garde l'**ancienne** liste : info@, info-conducteur@, pub@, factures@, prospection@.
- La liste revue du 12-03 (projets/email.md, « Alias revus ») et la question q-alias disent : contact@, annonceurs@, conducteurs@, partenariats@, prospection@ ; factures@ plus tard. Aucun écart entre « Alias revus » et q-alias, sauf l'ordre.
- À faire (Max, qui tient decisions.md) : remplacer la ligne de decisions.md par la liste revue, en précisant « proposée, pas validée par Lucas ».

## Liste proposée, par importance (5 places, cas du forfait le plus petit)

1. **contact@** : l'adresse de tout le monde (site, mentions légales, cartes).
2. **annonceurs@** : les entreprises qui veulent une pub (devis).
3. **conducteurs@** : les gens qui veulent porter une pub sur leur voiture.
4. **prospection@** : les réponses à nos e-mails d'approche.
5. **partenariats@** : poseurs, imprimeurs, garages, presse.

Plus tard (place libre ou forfait plus grand) : factures@.

Note interne (pas pour Lucas) : la prospection en nombre depuis le domaine peut abîmer sa réputation (e-mails classés en indésirables, y compris pour contact@). Volume et réglages d'envoi à voir avec le pôle Prospection (Hugo, Noah) avant le premier envoi groupé. Hors de mon métier : je signale seulement.

## Ordre de travail (rien coché ni fermé avant)

1. Lucas valide la liste (q-alias).
2. Il crée **contact@ seul**, je le guide.
3. Les 3 tests sur contact@ : recevoir ; répondre dans le même fil ; envoyer depuis l'alias (webmail, puis Gmail / QG = le point dur ci-dessus).
4. Si OK : les 4 autres d'un coup.

## Message proposé à Lucas (mise à jour de q-alias, pas de nouvelle question)

Texte :
```
**Ces 5 adresses te vont ?** (rangées de la plus importante à la moins importante)
- contact@ : tout le monde
- annonceurs@ : entreprises qui veulent une pub
- conducteurs@ : gens qui portent une pub
- prospection@ : réponses à nos e-mails
- partenariats@ : poseurs, garages, presse
```
Pourquoi : `Hostinger permet 5, 10 ou 30 adresses selon ton forfait, et on peut en supprimer une pour en créer une autre. Réponds **oui**, ou change un nom.`

Message de résultat (si Léo juge utile en plus de la question) :
```
**Tu avais raison : 5 adresses avec le petit forfait Hostinger** (10 ou 30 avec les plus grands).
- Une adresse se supprime quand tu veux, et la place se libère pour une autre.
- Ton forfait se voit dans Hostinger, rubrique E-mails.
- Pas encore vérifié : répondre depuis ces adresses ailleurs que sur le site d'Hostinger.
```
