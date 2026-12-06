# Brief pour Claude Code (à coller tel quel)

Tu travailles sur le dépôt `~/Desktop/adsmove` (agence belge de pub sur véhicules, fondateur : Lucas, seul).
Lucas parle français, tutoie, veut des réponses courtes, concrètes, sans jargon, et 100 % honnêtes sur ce qui marche ou non.
Il est très mécontent : les agents lui ont rendu des choses « finies » qui ne marchent pas. Ici, tu travailles directement avec lui, sans les agents.

## Règles de travail
1. Lis d'abord `CLAUDE.md`, `cerveau/regles/regles.md`, `cerveau/erreurs.md`, `cerveau/projets/qg.md`, `cerveau/projets/email.md`.
2. Rien n'est « fini » tant que tu ne l'as pas vu marcher de bout en bout sur le Mac de Lucas (QG sur http://localhost:4400/qg/). Dis net : prouvé / pas prouvé / pas fait.
3. UN essai utile, UNE vérification ciblée sur ce qui a changé, puis tu livres. Pas de tests sur plusieurs appareils : le QG est pensé pour ordinateur uniquement.
4. Pas de commande intermédiaire à renvoyer à Lucas : cherche toutes les causes d'un coup (différences Mac/cloud comprises).
5. Rien n'est envoyé ni publié sans son accord (aucun e-mail, aucun `git push` de ta propre initiative). Aucun secret dans le dépôt (public). Pas de données de personnes dans le dépôt.
6. Un seul endroit de travail : le Mac. Ne touche pas aux fichiers pendant qu'un agent y travaille (vérifie `python3 outils/qg.py boite` et les tâches en cours).
7. À la fin : range ce que tu as appris dans `cerveau/` (décisions en haut de `cerveau/decisions/decisions-2026-12.md`), sans doublon.

## Où on en est : les e-mails du QG
Besoin de Lucas : une vraie messagerie dans le QG. Les e-mails arrivés sur les alias (contact@, info.annonceur@, info.conducteur@, partenaires@…, tous dans sa boîte Hostinger adsmove.be) s'affichent dans le QG ; un agent les lit, prépare la réponse ; Lucas relit, demande des changements en langage normal, voit la réponse changer en direct, puis clique « Valider et envoyer ». La réponse part depuis l'alias qui a reçu le message. Pas de limite d'envois par jour. Rien ne part sans son clic.

Constat actuel (capture de Lucas, 6 déc.) : l'onglet E-mails affiche la liste (Réception : 5 / 4 / 1 / 1 par alias) mais « Préparation automatique pas encore en marche » : aucun e-mail n'est préparé par un agent (« À traiter 0 », « Réponse prête 0 »). La partie qui compte pour lui n'existe donc pas encore.

À faire, dans l'ordre :
1. Vérifie ce qui marche vraiment aujourd'hui (réception, envoi depuis un alias, fil de discussion) avec `outils/envoi.py`, `outils/courriers.py`, `outils/redaction.py`, `outils/essai_mail.py`, `qg/` (onglet E-mails). Fais la liste honnête.
2. Fais marcher la préparation automatique d'une réponse (un agent la rédige, en vouvoiement, réponse annoncée sous 24 h ; question à Lucas dans l'e-mail s'il manque une info) puis la modification en langage normal avec aperçu en direct, puis « Valider et envoyer ».
3. Signature de bas de mail : à créer (à proposer à Lucas).
4. Le QG garde sa ville 3D toujours visible, style « ultra propre » (référence en tête de `qg/qg.css`).
5. Ne casse pas le reste du QG. Teste le tout sur son Mac, ensuite dis-lui en 3 lignes ce qui marche.
