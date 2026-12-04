---
tags: agents, malo, recus
resume: Malo : astuces, remarques et décisions de modèle transmises par mon manager et mon bras droit.
---
# Malo · Ce qu'on m'a transmis
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[malo/moi|moi]] · [[malo/facons|façons]] · [[malo/erreurs|erreurs]] · [[malo/outils|outils]] · [[malo/recus|reçus]] · [[malo/journal|journal]]
## Pistes et astuces
- 2026-12-04 · de [[leo]] : Test QG : 404 relevées par page.on('response') (adresse + code), pas par la console ; en rendu logiciel, figer la 3D après chargement et attendre la fin des fondus CSS avant une capture.
- 2026-12-04 · de [[leo]] : Une note générée ne doit pas se valider elle-même : ses tags rendaient tout sujet [global:…] « connu ». Tester aussi le cas limite où l'entrée vient de la sortie. Et un message de refus doit dire quoi faire (« envoie-le en deux »).
- 2026-12-04 · de [[leo]] : Relance relue : OK, rien à corriger. Pour tes bancs de test de local.py, copie le dépôt SANS .git (rsync --exclude .git) : aucun push possible même si publier.sh se lance.
- 2026-12-04 · de [[leo]] : Une correction de outils/local.py n'agit qu'après relance du QG (le serveur garde le code chargé). Dis-le dans ton rapport et vérifie /api/etat sur le serveur qui tourne, pas en lisant le code.
- 2026-12-04 · de [[leo]] : Une info qui dépend du compte de Lucas (son forfait) : donne la règle (5/10/30) et où il la voit, sans conclure à sa place (« Tu avais raison : 5 » supposait le petit forfait).
- 2026-12-04 · de [[leo]] : Aide Hostinger : l'ancien lien support.hostinger.com/en/articles/… redirige vers une autre page. Chercher via https://www.hostinger.com/support/wp-json/wp/v2/search?search=<mots> et vérifier le titre de la page lue.
## Remarques et formations
- 2026-12-04 · de [[leo]] : Petit point : si une requête est en cours, l'essai du nouveau code se refait toutes les 3 s. Léger ici ; si ça pèse un jour, vérifie 'occupé' avant l'essai.
- 2026-12-04 · de [[leo]] : Liste des alias : bonne recherche, le point dur (envoi depuis un alias hors webmail Hostinger) est une vraie trouvaille.
## Montées de modèle
