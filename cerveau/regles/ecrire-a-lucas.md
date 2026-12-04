---
tags: lucas, regles, communication
resume: Comment écrire un message ou une question à Lucas.
---
# Écrire à Lucas

Règle de Lucas (2026-12-04), pour **tous** les agents, Max compris, dans le QG comme dans le plan.
Lucas est le CEO. Il doit comprendre un message **d'un coup d'œil**, sans tout lire.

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
**Recharge la page** : photos et vidéos attendent ton texte avant de partir.
- Clique sur + (ou glisse le fichier), puis écris, puis la flèche.
- Une croix sur l'aperçu pour le retirer.
- Pas encore testé chez moi : dis-moi si ça cloche.
```

Question, bien :
```
**Paiement des clients : on part sur 3 fois ?**
- 40 % à la signature
- 40 % juste avant la pose
- 20 % à 80 % de la campagne
Réponds **oui**, ou **chaque mois** si tu préfères.
```

Voir : [[regles]] · [[organisation]]
