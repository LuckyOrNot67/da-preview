---
tags: erreurs, organisation, agents, regles
resume: Les erreurs déjà faites par l'équipe, pour ne pas les refaire (à lire avant de dispatcher ou d'agir).
---
# Erreurs à ne pas refaire (toute l'équipe)

Une ligne par erreur : date, qui, ce qui s'est passé, la bonne façon. Le détail reste dans la fiche de l'agent ([[max]], [[sam]]…).
Chaque agent qui fait (ou voit) une erreur importante l'ajoute ici, en haut. Relire avant de dispatcher ou de commencer une tâche.

- 2026-12-04 · Max : j'ai corrigé le QG depuis le cloud pendant que Sam modifiait les mêmes fichiers sur le Mac. La sauvegarde du Mac (« le Mac gagne ») a écrasé une partie de mes corrections sans rien dire : icône de mise à jour qui clignote et dont le clic ne change rien, « En attente » affiché « En cours », double coche cassée (style perdu). En plus, au premier lancement après une mise à jour, le QG tournait encore avec l'ancien programme (tâches confiées jamais démarrées). **Bonne façon** : un seul endroit de travail à la fois sur un même fichier ; après chaque sauvegarde croisée, vérifier que les corrections sont toujours là ; `lancer.sh` rattrape maintenant GitHub avant de démarrer. Détail : [[qg]].
- 2026-12-04 · Technique : Lucas voit « En cours · 41 min » sur la tâche de la double coche, alors qu'elle était « en attente » et n'avait jamais démarré. La bonne façon : l'écran dit le vrai état, et on vérifie qu'une tâche confiée démarre. [[qg]]
- 2026-12-04 · Technique : Lucas constate que deux choses annoncées ne marchent pas : (1) le rafraîchissement des données toutes les 2 s (durée d'une tâche figée à 2 min pendant 7 min, juste après Maj+R) ; (2) l'icône de nouvelle version dans l'en-tête, qu'il ne voit pas. La bonne façon : ne dire « c'est fait » qu'après l'avoir vu marcher à l'écran, sans recharger. [[qg]]
- 2026-12-05 · Technique + Max : Lucas a dû relancer **4 fois** la commande de test sur son Mac (test validé seulement dans le cloud, puis 3 causes découvertes une par une : réglage 3D, clics, serveur de test). Il s'est énervé. Règle : ne jamais renvoyer une commande à Lucas sans avoir cherché **toutes** les causes possibles d'un coup (différences Mac/cloud comprises) ; dire clairement quand le résultat est bon (« ça passe, tu n'as plus rien à faire »). [[lucas]]
- 2026-12-04 · Max : **6 décisions et des erreurs données par Lucas dans le chat jamais rangées** (retrouvées seulement par l'audit de Léo). Pour Lucas, c'est comme un employé qui oublie de rendre un travail pendant 2 semaines : inacceptable. Règle : **chaque décision, préférence ou erreur dite par Lucas est rangée dans le cerveau dans la même réponse, avant tout le reste** (archive du mois + `decisions.md`, ou `lucas.md`, ou `erreurs.md`). Rien ne reste « pour plus tard ». [[decisions]]
- 2026-12-04 · Max : à la cafétéria, a dit « je regarde ta demande » puis « c'est envoyé » sans passer par son bureau. Incohérent : on ne dispatche pas sans son ordinateur. Il peut répondre d'où il est (« je pose mon café, je file au bureau »), mais dispatche depuis son bureau (tâche « en cours »). [[organisation]]
- 2026-12-04 · Max : a écrit « il te répond ici ». Faux : « Je confie ça à X, il te prévient quand c'est bon ».
- 2026-12-04 · Sam, Léo : tâches laissées « en cours » 17 et 46 min sans nouvelle ; Lucas ne savait pas si c'était cassé. Fermer sa tâche (fait, bloqué ou annulé) dès qu'on s'arrête. [[organisation]]
- 2026-12-04 · Sam : deux messages pour le même sujet (micro) ; Lucas a cru avoir deux micros. Un seul message par sujet. [[ecrire-a-lucas]]
- 2026-12-04 · Technique : question « e-mail historique » que Lucas n'a pas pu comprendre (« j'ai pas compris quel email il y a encore »). Une question doit se comprendre sans rien savoir du chantier. [[ecrire-a-lucas]]
- 2026-12-03 · Max : a confié le QG à Zoé (pôle Identité, application). Faux : QG = Technique ; chacun son métier. Le travail du QG a aussi été mêlé aux tâches et questions de l'Identité : le QG a maintenant son propre plan « QG ». [[organisation]]
- 2026-12-03 · Max : a écrit dans la conversation de Lucas avec Hugo (« Hugo va au travail »). Message direct à un agent : Max n'écrit rien ; au plus « Hugo m'a remonté X, je le confie à Y ».
- 2026-12-04 · Max : a confié la façon d'écrire des agents à l'**Identité**. Faux : Identité = la marque (logo, charte, typo, site, posts) ; QG, cerveau, fiches et règles des agents = **Technique**. Se demander « marque ou fonctionnement de l'équipe ? » avant de choisir le pôle. [[organisation]]
- 2026-12-04 · Max : a nommé directement des employés (« Sam fait ça, Malo fait ça »). Faux : Max donne la demande au **duo manager + bras droit**, qui choisit qui fait et avec quel modèle.
- 2026-12-04 · Sam : code envoyé sans test (même nom déclaré deux fois) → QG en écran noir. Toujours tester dans un navigateur avant de dire « c'est prêt ».
- 2026-12-04 · agents techniques : messages à Lucas avec durées inventées et jargon. Suivre [[ecrire-a-lucas]].
