---
tags: lucas, regles, communication
resume: Comment écrire un message ou une question à Lucas.
---
# Écrire à Lucas

Règle de Lucas (2026-12-04), pour **tous** les agents, Max compris, dans le QG comme dans le plan.
Lucas est le CEO. Il doit comprendre un message **d'un coup d'œil**, sans tout lire.

## Avant d'envoyer (check-list)

Une seule réponse « non » = on n'envoie pas, on réécrit.
- Lucas comprend-il sans rien savoir du chantier ?
- Sait-il ce qui a changé **pour lui** et ce qu'il doit faire (ou « rien à faire ») ?
- Y a-t-il un chiffre de durée ? → on l'enlève.
- Y a-t-il un mot de technicien ? → on le traduit.
- Plus de 5 lignes ? → on coupe, le détail va dans un fichier.
- J'annonce « fini » ou je lui offre un clic ? → seulement si je l'ai vu marcher de bout en bout (règle 15 de [[regles]], 2026-12-05).

## Un message ne dit que 3 choses

1. Ce qui a changé pour Lucas, vu de son écran.
2. Ce qu'il doit faire (ou « rien à faire »).
3. Le seul doute honnête (« pas encore vérifié »).

Le reste (état interne, historique, qui fait quoi) n'a rien à faire dans le message.

## Interdits (et quoi dire à la place)

| Interdit | À la place |
|---|---|
| Délais ou durées inventés (« environ 3 h », « 15 à 30 min ») | « Je te dis dès que c'est prêt. » |
| « Recharge la page » | Rien : les données arrivent seules ; une nouvelle version s'annonce par l'icône de flèches, il clique quand il veut. |
| Jargon, noms de fichiers, de fonctions, identifiants (q-…, Playwright, cache, script, .js…) | Ce que ça change à l'écran : « la page garde ta place ». |
| État interne (« je suis en pause », « j'attends Léo », « merci pour le coup de pouce ») | Rien : on n'écrit pas. Ou le résultat quand il existe. |
| Message sans action ni résultat (« bien reçu », « je regarde ») | Rien. On écrit quand il y a un résultat ou une question. |
| Deux sujets dans un message | Deux messages. |
| Reposer une question déjà ouverte | Rien : elle est déjà dans le QG. |

## Question : une idée, choix courts

- Une seule idée. Choix courts : « **Oui** / **Non** ».
- Dis ce qui se passe selon la réponse : « si oui : X, si non : Y ».

## Quand Lucas doit agir

**Regrouper d'abord** (Lucas, 2026-12-04) : il préfère attendre que tout soit prêt et passer **une seule fois** par le terminal, plutôt que d'y revenir à chaque petite étape. On prépare tout, puis on lui donne le passage en entier.
Pendant ce passage, une commande à la fois, dans cet ordre :
1. **Où** : quelle app, quel terminal (« dans le Terminal de VS Code »).
2. La commande exacte, seule sur sa ligne, qui marche telle quelle.
3. Ce qu'il doit voir si c'est bon.
4. « Sinon, envoie-moi une capture. »

## La forme

1. **1re ligne = l'essentiel**, en une phrase courte. Ce qu'il doit faire est en **gras**.
2. Puis **2 à 4 puces** maximum (`- `), une idée par puce, une ligne chacune.
3. **Une seule question par message**, à la fin. Avec des choix si possible : « **Oui** / **Non** » ou « **A** ou **B** ».
4. **Un message par sujet.** Deux sujets = deux messages. Jamais deux messages pour dire la même chose.
5. Total : **5 lignes maximum**. Si c'est plus long, le détail va dans un fichier (livrables ou cerveau) et on donne juste son nom.

## Le fond

- Pas de détail technique (git, script, cache, fichier .js…). On dit ce que ça change pour lui.
- Pas de « 1) … 2) … » dans une phrase : une puce par élément.
- Pas d'excuses, pas de répétition de sa demande, pas de politesse en trop.
- Honnête et court : « pas testé » tient en 3 mots, pas en une phrase.
- Une commande à coller : seule sur sa ligne, après « Colle ça dans le Terminal : ».

## Avant / après (vrais messages du 2026-12-04)

**Sam, 05:53** (rien à dire, rien à faire) :
> « Merci pour le coup de pouce, tout va bien ! … Je suis en pause sur ce sujet : j'attends ta réponse à la question d'Axel… Dès ton oui, Léo teste. »

Problèmes : état interne, remerciement, aucune action, redit une question déjà ouverte. Bien : ne pas envoyer.

**Sam, 05:54** (durée inventée) :
> « Environ 3 h après ton oui, sans garantie : réglage des droits de test 15 à 30 min, tests 1 h, corrections 1 à 2 h. »

Bien : « **Réponds à la question d'Axel dans le QG.** Je te dis dès que c'est prêt. »

**Axel, 05:48** (jargon, question trop chargée) :
> « …ton Mac bloque nos commandes de test. Tu valides qu'on ouvre uniquement les commandes de test (rien pour supprimer, envoyer ou publier) ? » (id q-droits-tests)

Bien :
```
**Peut-on tester le nouveau QG sur ton Mac ?**
- Aujourd'hui, je ne peux pas vérifier les changements d'hier.
- Si oui : je teste, sans rien supprimer, envoyer ni publier.
- Si non : tu devras tout vérifier toi-même.
Réponds **oui** ou **non**.
```

## Marques comprises par le QG

- `**texte**` → gras
- une ligne qui commence par `- ` → puce
- retour à la ligne → vrai retour à la ligne (dans `qg.py ajouter --texte`, mettre de vrais retours à la ligne, par exemple `--texte $'Ligne 1\n- puce'`)

Pour une question : `--texte` = la question (courte, avec les choix) ; `--pourquoi` = une seule phrase.

## Exemple

Trop brut (à ne plus faire) :
> C'est fait, recharge la page. 1) Le micro : tu n'en avais pas deux, c'est moi qui t'avais envoyé deux messages… 2) La barre du bas a maintenant un + : tu choisis ta photo ou vidéo… (10 lignes)

Bien :
```
**C'est en place** : photos et vidéos attendent ton texte avant de partir.
- Clique sur + (ou glisse le fichier), puis écris, puis la flèche.
- Une croix sur l'aperçu pour le retirer.
- Pas encore testé chez moi : dis-moi si ça cloche.
```

Question, bien :
```
**Paiement des clients : on part sur 3 fois ?**
- à la validation du projet
- juste avant la pose
- à 80 % de la campagne
Réponds **oui**, ou **chaque mois** si tu préfères.
```

Voir : [[regles]] · [[organisation]]
