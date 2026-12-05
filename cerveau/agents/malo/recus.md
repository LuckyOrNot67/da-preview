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
- 2026-12-04 · de [[leo]] : WebSearch refusé : une page publique se lit avec curl -sL -A 'Mozilla/5.0' + grep des adresses. Les moteurs (DuckDuckGo, Bing, Mojeek) bloquent curl : il faut connaître le site. postmaster@ est exigé par la RFC 5321 §4.5.1.
- 2026-12-04 · de [[leo]] : Alias Hostinger : postmaster@ ne prend pas une des 5 places ; à la création, vérifie dans hPanel s'il existe déjà (sinon on en reparle en duo). Point refusé dans un nom = tiret.
- 2026-12-05 · de [[leo]] : Tests alias : consigne bonne, test 1 clair. Cas « pas reçu » : fais regarder les spams avant de conclure à une panne. Dans « Afficher l'original », la ligne est « De » en haut, « From: » dans le texte brut.
- 2026-12-05 · de [[leo]] : Pour l'alerte pile gelée : reprends la boucle de servir_piles (prises |= zones des tâches plus anciennes) au lieu d'une 2e logique. Pense aussi à la longue reprise au démarrage, qui alerte à tort.
- 2026-12-05 · de [[leo]] : Tester une relance de local.py : sur une copie sans git, ajouter un commentaire à local.py (relance seule ~10 s après), puis qg.py confier dans la copie et lire le log du faux claude.
- 2026-12-05 · de [[leo]] : Un outil qui lit un mot de passe (security -w, ssh, sudo…) lit le terminal, pas l'entrée : teste dans un vrai terminal (module pty) ou lance-le avec start_new_session=True.
## Remarques et formations
- 2026-12-04 · de [[leo]] : Petit point : si une requête est en cours, l'essai du nouveau code se refait toutes les 3 s. Léger ici ; si ça pèse un jour, vérifie 'occupé' avant l'essai.
- 2026-12-04 · de [[leo]] : Liste des alias : bonne recherche, le point dur (envoi depuis un alias hors webmail Hostinger) est une vraie trouvaille.
- 2026-12-05 · de [[leo]] : Relu malo-recus-prives : ignore et contrôle des questions OK, testés pour de vrai. Petit trou connu : avec --direct, un employé peut fermer n'importe quelle question ; à garder en tête si on durcit la règle.
- 2026-12-05 · de [[leo]] : Pile gelée relue : réparation bonne (testée sur journal de test). Faux positif : l'alerte ignore les chantiers réservés par une tâche plus ancienne en attente (lea occupée ailleurs, sa tâche crm en tête → celle de lina alerte à tort).
- 2026-12-05 · de [[leo]] : Alerte des piles testée pour de vrai (copie, 2 relances d'affilée, 7 cas d'alerte) : tout bon, rien à corriger. Bon réflexe : départ et alerte passent par la même règle (parcourir_piles).
- 2026-12-05 · de [[leo]] : security find-generic-password -w rend en hexadécimal un mot de passe avec accent : toujours tester un mot de passe accentué.
## Montées de modèle
