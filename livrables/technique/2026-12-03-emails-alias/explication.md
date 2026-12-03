# Les e-mails adsmove, expliqué simplement (Malo, 2026-12-03)

## L'idée, en 4 étapes

1. **Une seule vraie boîte** chez Hostinger (provisoirement `global@adsmove.be`). C'est la boîte aux lettres. Les clients ne la voient jamais.
2. **Des alias** (`info@`, `factures@`, `info-conducteur@`…) : ce sont juste des **étiquettes** collées sur la même boîte. Tout ce qui arrive à une étiquette tombe dans la boîte.
3. **Gmail** : la boîte fait suivre automatiquement tout le courrier vers ton Gmail. Tu lis tout au même endroit.
4. **Répondre** : dans Gmail (ou depuis le QG), tu réponds « au nom de » l'étiquette qui a reçu le message. Le client voit `info@`, jamais `global@`.

## Ce qui est sûr / pas sûr

- **Sûr** : le programme du QG est prêt pour ça (il envoie au nom de l'alias, connecté avec la boîte principale, et t'en garde une copie). Vérifié en relisant le code.
- **Pas sûr** (pas pu le vérifier sur les sites de Hostinger et Google aujourd'hui) :
  - que Hostinger accepte d'envoyer au nom d'un alias (on pense que oui) ;
  - le nombre d'alias permis par ton forfait (X) ;
  - le réglage Gmail « Envoyer en tant que » avec Hostinger (on pense que oui).
- **À éviter** : faire « aller chercher » le courrier par Gmail (POP). Google a annoncé l'arrêt de cette fonction : on utilise le **transfert automatique** de Hostinger.

## Le test de 2 minutes, avant de tout construire

Une fois la boîte et l'alias `info@` créés :
1. Dans le webmail Hostinger, envoie un e-mail **depuis `info@`** à ton Gmail perso.
2. Dans Gmail, ouvre-le : l'expéditeur affiché est-il `info@adsmove.be` ? **Oui = c'est bon, on continue. Non = plan B.**
3. (Ensuite on refait la même chose depuis le QG, et avec « Envoyer en tant que » dans Gmail.)

**Tu n'es pas bloqué si ça rate.** Choisir `global@` comme boîte principale ne t'enferme pas : le nom de la boîte ne compte pas pour les alias.

## Plan B (si le test rate)

On crée de **vraies boîtes** au lieu d'alias (`info@`, `factures@`…), chacune transférée vers ton Gmail. Ça marche à coup sûr, ça demande juste un mot de passe par boîte (et peut-être un forfait plus grand : X).
