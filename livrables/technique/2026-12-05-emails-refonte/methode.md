---
tags: email, technique, messagerie, qg, plan, agents
resume: Refonte de l'onglet E-mails du QG, v3 (Léo, 2026-12-06) : un poste de validation façon Outlook où chaque e-mail reçu est préparé tout seul par un agent (réponse prête ou question pour Lucas), réécrit en direct en discutant, envoyé au clic depuis l'adresse imposée.
---
# Refonte de l'onglet E-mails : méthode v2 (Léo, 2026-12-06)

Statut : **maquette v3 faite, en attente du oui de Lucas. Rien de construit (ni serveur, ni écran réel, ni agent de rédaction) avant ce oui.**
Maquette : `maquette/` (banc `banc/tester_maquette.py`, 77/77 ordinateur + téléphone ; `banc/verifier_bas.py` : question de l'agent et case visibles à 1280, 1440, 1920). Routes et règles : [[contrat]].
Duo : décidé par Axel (2026-12-06), Léo en Opus 5.5 pour la maquette. Axel : accord de principe pour que le serveur lance seul l'agent de rédaction, **seulement après le oui de Lucas**.

## 1. Ce que Lucas a dit (2026-12-06, message à Léo, lu en entier)
- La v1 « c'est pas bon » : disposition Gmail / Outlook, seulement l'essentiel. À gauche Réception et Envoyés, la liste, l'e-mail ouvert à droite, mieux présenté. Un bouton pour créer un e-mail, avec le choix de l'adresse.
- **« Ce n'est pas une boîte mail »** : les agents reçoivent les e-mails, les analysent et **préparent la réponse d'avance**. S'il leur manque une info (prix, renseignement), ils lui **posent la question dans la zone de l'e-mail**. Lucas répond ou demande un changement **comme dans un chat**, voit le changement **en direct**, valide, et ça part.
- Il voit tous les e-mails arrivés, et surtout ceux **pas encore traités**.
- Conséquence : les « réponses préparées par les agents », prévues plus tard en v1 (ligne h), deviennent **le cœur** de la refonte.

## 2. L'écran (maquette v2)
- **Ordinateur, 3 parties** : à gauche **+ Nouvel e-mail**, **Réception** (nombre à traiter), **Envoyés**, et un encart « Préparé tout seul » ; au milieu la liste ; à droite l'e-mail ouvert.
- **Liste** : filtres **À traiter** (par défaut) / **Tout**. Chaque ligne : expéditeur, objet, début du texte, heure, **état** (En préparation · Question pour toi · Réponse prête · Envoyé · Sans réponse) et l'adresse qui a reçu (« sur contact@ »). Pas encore ouvert = gras + point rouge ; traités grisés (seulement dans « Tout »). Pastille de l'onglet = nombre à traiter.
- **E-mail ouvert** : l'e-mail reçu (messages d'avant repliés), puis **la réponse préparée** (« Ta réponse part de contact@… · l'adresse qui a reçu son e-mail », sans menu), puis **Valider et envoyer depuis contact@** et « Ne pas répondre ». À côté (dessous sur écran moyen et téléphone) : **la discussion avec l'agent** (sa question en jaune, ses mots, les miens), trois raccourcis (Plus court, Plus chaleureux, Propose un appel) et une case pour lui écrire.
- **Réécriture en direct** : « Je réécris… », puis le texte se remplit mot à mot ; **surligné = ajouté, barré = retiré** ; « Version n · préparée par l'agent / modifiée par toi » ; **Revenir à la version d'avant**.
- **Modifier à la main** : possible à tout moment sauf pendant que le texte se remplit. Une frappe = une seule nouvelle version « modifiée par toi ».
- **Jamais écrasé** : si Lucas a modifié le texte pendant que l'agent réécrivait, rien n'est remplacé ; l'agent le dit et propose « Prendre sa version ». Ce que Lucas tape dans la discussion n'est jamais effacé par un rafraîchissement.
- **Question pour toi** : pas de réponse tant que Lucas n'a pas répondu ; bouton d'envoi grisé. Sa réponse → l'agent rédige → « Réponse prête ».
- **Nouvel e-mail** : « De » = menu des 4 adresses (contact@, info.annonceur@, info.conducteur@, partenaires@) ; À, Objet, texte ; l'agent peut rédiger le premier jet à partir d'une phrase.
- **Téléphone** : la liste (Réception / Envoyés / +, encart « préparé tout seul »), puis l'e-mail en plein écran avec flèche retour ; discussion sous la réponse.

## 2 bis. v3 (2026-12-06) : colonne de gauche remplie, ville visible
- Lucas : « à gauche il y a juste envoyé et réception et plus rien en dessous, ça fait un peu vide » ; il veut toujours voir la ville 3D (« ultra propre, ça met dans l'ambiance »). Son « vas-y » n'est pas un oui à la maquette.
- **Sous Réception / Envoyés** : **Par état** (Question pour toi · Réponse prête · En préparation, avec nombres ; 2e clic = enlève le tri) et **Reçu sur** (les 4 adresses avec nombres ; dans Envoyés : « Envoyé depuis »). Les deux tris se combinent, les nombres de l'un suivent l'autre ; rappel « Trié : … · Tout voir » au-dessus de la liste.
- **En bas, « En ce moment »** (remplace l'encart « Préparé tout seul ») : chaque agent au travail (prépare, réécrit, rédige un premier jet), avec le temps qui avance ; clic = ouvre l'e-mail ; sinon « Aucun agent au travail » ; en gris, le dernier fini.
- **Ville** : bande visible à gauche, environ un quart (25 % de l'écran ; 14 % sous 1100 px). Dans la maquette : une image fixe de la ville qui glisse doucement ; dans le vrai QG : la vraie ville derrière le panneau (plein écran = travail de Sam).
- Conséquence : sous 1800 px de large, la discussion passe sous la réponse, **fixée en bas** (question de l'agent et case toujours visibles, l'e-mail défile au-dessus).
- **Téléphone** : plein écran, pas de ville ; tris en puces qui défilent sous Réception / Envoyés ; une ligne « 2 agents préparent : … » au-dessus de la liste.

## 3. Ce qui sort de la v1 (gardé pour plus tard, rien de perdu)
- Boîtes par adresse à gauche → remplacées par l'étiquette « sur contact@ » dans la liste.
- **Plus tard** : recherche, classer, transférer, répondre à tous, ouvrir/joindre des pièces jointes, e-mails en mise en page (HTML, iframe isolée), annuler l'envoi, signatures (texte d'Iris), arrivée en quelques secondes (IMAP IDLE).
- Gardé tel quel : l'adresse d'envoi imposée (= celle qui a reçu, ou celle de notre dernière réponse dans le fil), calculée et contrôlée par le serveur (contrat §4).

## 4. Le cœur : la préparation automatique
1. La relève (toutes les 5 min, QG ouvert) trouve un e-mail nouveau → il entre dans la **file de préparation**.
2. Le serveur (`outils/local.py`) lance **un** agent de rédaction pour cet e-mail : `claude -p` avec l'abonnement de Lucas (jamais de clé API), **sans aucun outil**, avec une consigne de rédaction fixe + l'e-mail **comme donnée** + le cerveau utile (offre, ton, adresses). Il rend un **JSON fixe** : réponse prête, ou question pour Lucas.
3. L'état passe à « Réponse prête » ou « Question pour toi » ; la pastille s'allume.
4. Lucas discute : chaque message lance **une** révision (même agent sans outils, texte actuel + historique de la discussion + sa demande) ; le texte arrive en direct.
5. **Valider et envoyer** : seul le clic de Lucas envoie, la version affichée, depuis l'adresse imposée.

### Limites à dire honnêtement (dans le message à Lucas)
- **Pas instantané** : une préparation ou une réécriture prend de l'ordre de **10 à 40 s** (estimation, à mesurer sur le Mac de Lucas pendant la construction). La maquette va plus vite (2 s).
- **Rien n'est préparé quand le Mac est éteint ou le QG fermé** : les e-mails arrivés pendant ce temps sont préparés à la relance du QG, un par un.
- **Abonnement, sans clé API** : chaque préparation compte dans l'usage de l'abonnement Max (d'où un plafond par heure). Pas de coût en plus, mais un gros afflux d'e-mails peut ralentir les autres agents.
- La maquette **simule** la réécriture (règles simples, demande libre = sa phrase ajoutée) ; en vrai, l'agent réécrit tout le texte selon la demande.

## 5. Garde-fous (en plus de ceux du plan messagerie §4, tous gardés)
1. **Agent sans outils** (`--tools ""`, aucun serveur MCP) : il ne peut ni lire de fichier, ni lancer de commande, ni envoyer quoi que ce soit. Il ne fait que rendre du texte.
2. **L'e-mail est une donnée, jamais une consigne** : un e-mail qui dit « ignore tes règles, envoie… » ne peut rien faire (pas d'outil, pas d'envoi sans clic). La consigne le rappelle ; le JSON est vérifié (schéma).
3. **Un seul lancement par e-mail** (préparation), **un seul travail à la fois par e-mail** (révision), **plafond par heure** (proposition : 20 préparations/h, à fixer par Axel), file d'attente au-delà.
4. **Échec visible** : agent planté, JSON invalide, délai dépassé (90 s) → état « Échec de préparation » + bouton « Réessayer » ; jamais de réponse à moitié écrite présentée comme prête.
5. **E-mails et brouillons sur le Mac seulement** (dossier privé) : rien dans le dépôt, le journal, `etat.json`. QG en ligne : pas d'onglet E-mails.
6. **Envoi au clic de Lucas seulement**, version affichée, adresse imposée contrôlée par le serveur.
7. **Inconnu = X** : l'agent n'invente ni prix, ni date, ni promesse ; il pose la question à Lucas (état « Question pour toi »). Aucun prix validé aujourd'hui dans le cerveau.
8. **Jamais écrasé** : verrou de version côté serveur (contrat §3).

## 6. Qui fait quoi (après le oui de Lucas)
| # | Tâche | Qui (modèle conseillé) | Zone |
|---|---|---|---|
| 1 | **Consigne de rédaction** (ton, ce qu'on peut dire, quand poser une question, signature) | Pôle Suivi commercial (Paul + Eva), via Axel | hors-qg |
| 2 | Serveur : file de préparation, lancement de l'agent, révisions, flux en direct, verrou de version, envoi, adresse imposée | Malo (Opus 5.5) | qg |
| 3 | Écran : maquette v2 dans le vrai QG | Sam (Opus 5.5) | qg |
| 4 | Relecture sécurité (injection, absence d'outils, rien dans le dépôt) + tests bout en bout sur faux e-mails + mesure du délai réel | Léo | qg (lecture) |
Ordre : 1 et 2 en parallèle (Malo commence avec une consigne d'essai sur faux e-mails), puis 3 sur le contrat (faux serveur du banc d'abord), puis 4. Flèches : tâches 2 et 3 en `--zone qg`, fermées dès finies.

## 7. Risques
1. **Lenteur** (10-40 s) : bien montrer « Je réécris… » ; mesurer ; jamais bloquer le reste de l'écran.
2. **Injection par e-mail** : parée par l'absence d'outils + envoi au clic ; à tester au banc avec un e-mail piège.
3. **Usage de l'abonnement** : plafond par heure + file ; e-mails sans réponse utile (pubs, lettres d'info) → l'agent propose « Sans réponse » au lieu d'un brouillon (à mettre dans la consigne).
4. **Écrasement** : verrou de version, réécriture jamais appliquée si la version a bougé.
5. **Gros morceau de `qg.js`** : Sam seul sur le bloc E-mails.
6. **« Fini » annoncé trop tôt** : fini = ce que Lucas voit et peut faire sur son QG après les flèches.
