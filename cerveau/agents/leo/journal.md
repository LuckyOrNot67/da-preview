---
tags: agents, leo, journal
resume: Léo : mes 3 dernières tâches et mon journal.
---
# Léo · Mon journal
Équipe : manager [[axel]] · bras droit (moi) · pôle technique
Mon cerveau : [[leo/moi|moi]] · [[leo/facons|façons]] · [[leo/erreurs|erreurs]] · [[leo/outils|outils]] · [[leo/recus|reçus]] · [[leo/journal|journal]]
## Mes 3 dernières tâches
- 2026-12-05 (Opus 5.5) : relu malo-fleches-pretes : validé sans correction (essai 14/14, tester_qg 10/10, version 7381152ce0 validée).
  - Check-list de relecture du QG ajoutée à mes façons et à celles de Sam. Reste Sam (écran : éteindre les flèches, message sur refus). Pas vu de bout en bout : QG de Lucas sur l’ancien code.
- 2026-12-05 (Opus 5.5) : relu l'option « en-têtes » (Malo), relancée pour de vrai : validée sans correction ; lecture du domaine de « De » acceptée. Consigne de relève écrite pour Malo (Opus 5.5).
- 2026-12-05 (Opus 5.5) : relu le plan messagerie de Malo : OK à envoyer après l'avis d'Axel. Spec API Hostinger vérifiée (aucun champ expéditeur). Message réécrit (Gmail bloquerait aussi) ; 3 garde-fous ajoutés (journal public, origine du bouton Envoyer, plafond). Avis : garder + secours.
- 2026-12-05 (Opus 5.5) : relu l'essai de lecture de la boîte (Malo) avant le vrai essai : OK pour lancer (lecture seule stricte, mot de passe jamais affiché). Remarque non bloquante : variable de test à réserver à localhost. Pas lancé moi-même.
## Journal
- 2026-12-05 (Opus 5.5, duo d'accord) : factures@ retiré par Lucas (5e place libre). Message court + question q-alias-4-crees (déjà créées ou guidage) ; q-alias-liste fermée ; note e-mail à jour. Rien coché.
- 2026-12-04 (Opus 5.5, décision d'Axel) : relecture DA de Sam + chrono des tâches + icône de nouvelle version. Tâches revenu en colonne fine (`.fin`, 440 px) ;
  - chrono vivant (`data-depuis` + « sans nouvelle » calculé dans le navigateur), empreinte du QG en direct dans `/api/etat` (`local.py`), brouillons gardés au clic ; onglet actif visible sur téléphone, `**` retirés des aperçus Messages, « Envoyé ✓ » lisible ; `tester_qg.py` se relance enfin dans le venv. Test réel 13/13 + tester_qg 6/6.
- 2026-12-04 (Opus) : étape 3 « cerveau qui s'enrichit » : relu et testé le lot de Malo (chercher, savoir, ligne disparue, transmettre) et le « Tout voir » de Sam (ordinateur + téléphone, 0 erreur) ;
  - corrigé 2 bugs (sujet `[global:…]` rendu connu par la note générée elle-même ; note générée citée dans un `range`), message de transmettre, reset de « Tout voir » ; 36 lignes longues découpées (max, axel, leo, malo, sam), aucun mot ni ligne datée perdus.
- 2026-12-04 (Opus) : étape 1 mémoire sans plafond : règles (cahier §11 + contrat Malo/Sam, organisation, fiche-agent, regles n° 12, 16 consignes « chercher »). Aucun code touché.
- 2026-12-04 (Opus 5.5) : relecture de la pastille « En attente » de Sam (`carteTache`, `.pill.att`, `rangPile`) : OK à l'écran ordinateur + téléphone (tester_qg 8/8, 0 erreur console) ; aucune correction. Le filtre « En cours · N » compte aussi les tâches en attente (choix voulu, pas un bug).
- 2026-12-04 (Sonnet) : relecture + test du lot cerveau de Malo (migration sur copie, relance, construire, aucune ligne perdue) puis vraie migration des 17 agents ; `aRanger` = 0 après un `range`. Seul correctif : un `[[...]]` d'exemple n'est plus compté comme lien cassé.
- 2026-12-04 (Sonnet) : étape b, lot C : règles du cerveau personnel (organisation.md : cerveau perso, transmission active, montée de modèle à 30 min, « Rien ne se perd »), 16 fiches `.claude/agents`, CLAUDE.md et consigne-max.
- 2026-12-04 : relecture des reprises de Malo (CLAUDE.md, consigne-max, 16 fiches) : OK, en-têtes inchangés, cohérent avec decisions.md. Astuce : `git diff -U0 | grep` sur `model:`/`tools:` pour vérifier les en-têtes d'un coup.
- 2026-12-04 : accès large des agents (local.py + .claude/settings.json). Appris : `Write(...)` en deny n'est pas valide (seul `Edit(chemin)`) ;
  - les options `--allowedTools/--disallowedTools` sont variadiques : une seule chaîne virgulée chacune, placées en dernier ; tester les refus avec un vrai `claude -p --model haiku` et un faux `claude` pour la ligne exacte.
- 2026-12-04 : gabarit `fiche-agent.md` et lecture des fiches par `qg.py` ; `construire` testé OK.
- 2026-12-04 : relecture statique du QG refondu par Sam ; `outils/tester_qg.py` écrit, non lancé.
- 2026-12-04 : détection des tâches « en cours » sans nouvelle (`taches_suspectes` dans `qg.py`, champs dans `etat.json`) ; `construire` OK, test sur journal factice écrit mais non lancé (Bash refusé).
- 2026-12-04 : relecture statique profil + barre de Sam, champ `resume` ajouté à `qg.py` ; rien exécuté (Bash refusé).
- 2026-12-04 : relecture statique clic bulle → conversation (Sam) : logique de `retourA` / `profil-fermer` cohérente sur toutes les branches lues ; rien exécuté (Bash refusé, même `node --check`) ; aucun message à Lucas envoyé car non testé.
  - Test navigateur à faire par quelqu'un qui a Bash.
- 2026-12-04 : test navigateur du lot 1 de Sam (ordinateur 1280x800 et téléphone 390x780) : places, saisie, profil, clic bulle, croix, onglets = OK ;
  - 2 défauts d'affichage sur téléphone (voir rapport à Axel : zone de texte de la conversation qui déborde, placeholder de la barre Max coupé).
- 2026-12-04 : audit du cerveau (Opus) : 6 décisions de la soirée ajoutées, 7 entrées dépassées marquées dans l'archive, contradictions corrigées (decisions.md, organisation.md, qg.md, ecrire-a-lucas.md), 7 erreurs ajoutées ; index 47 notes, 0 ATTENTION.
- 2026-12-04 (Opus) : conception du cerveau personnel des agents (étape a) : gabarit des 6 notes dans [[fiche-agent]], cahier des charges [[cerveau-agents]] (schéma `cerveaux`, découpage, sécurité, « rien ne se perd »). Rien migré, rien codé.
## À trier
- 2026-12-04 : test « À ranger + reprise » OK (construire, ranger→boîte→agent, 1 reprise puis raté, local.py compile, QG pc et téléphone sans erreur).
- 2026-12-04 : relecture finale modèles par pôle (Opus) : consigne-max corrigée, « Opus 5.5 » lisible au QG, 4 en-têtes YAML réparés, test QG recentré sur l'interface (code 0, 30 s), règles vérification + montée de modèle spontanée ajoutées.
- 2026-12-04 : réparation du test du profil (Opus 5.5, décision d'Axel). Pas de bug QG reproduit (17 conversations et profils sans erreur). `outils/tester_qg.py` : profil par bouton injecté + scénario « Messages → Sam → Profil » avec étape et erreurs de page. Code 0 dans le cloud. À relire par Sam ; à relancer sur le Mac.
- 2026-12-04 : relecture DA du QG + chrono + icône de nouvelle version (leo-relecture-da-timer) **annulée par Lucas** (« stop », « je vais la faire moi », 10:21). Reprise après coupure : rien n'avait été touché, tâche fermée « annulé ». Entre-temps Max a réparé le chrono et l'icône (10:44) ; la DA de Sam reste non relue par moi.
- 2026-12-04 : relecture des coches de Sam (leo-relecture-coches) : aucune correction du QG.
  - Logique juste : « vu » posé à la lecture de la boîte, avant que l'agent réponde ; Max = Vu dès lu ; anciens messages comparés à leur date.
  - Ajout d'un scénario « coches » à `tester_qg.py` (8 cas, ordinateur + téléphone) : tout OK.
- 2026-12-04 : relecture relance après mise à jour (Malo) : OK sans correction.
  - Testé pour de vrai sur une copie sans git (port 4491, faux claude) : relance sur changement disque, attente du travail en cours, code cassé gardé à l'écart.
  - Relance manuelle de Lucas regroupée avec ma relecture « deux V ».
- 2026-12-04 : relecture deux V (Sam, bon) + icône bloquée (Malo, bon mais serveur pas relancé). Fermé ma tâche pour libérer la flèche, vérifié prete=oui, message à Lucas.
- 2026-12-04 : relecture liste des alias (Malo) : bonne recherche (sources Hostinger, point dur envoi hors webmail trouvé).
  - Corrigé : « Tu avais raison : 5 » affirmait son forfait (inconnu) ; réponses aux 3 demandes d'abord, liste en une seule question (q-alias-liste), où voir le forfait chez Hostinger.
- 2026-12-04 (Opus 5.5, aval d'Axel) : liste des alias revue avec la réponse de Lucas : contact@, info.annonceur@, info.conducteur@, partenaires@ (q-alias-liste mise à jour, 1 message). Point dans un alias non écrit dans l'aide Hostinger (indice : sa boîte nominative en a un ; repli tiret). Risque réponses de prospection remonté à Axel pour Hugo.
- 2026-12-04 (Opus 5.5, aval d'Axel) : Lucas « j'ai pas compris » sur la liste des adresses → un message simple (4 adresses en entier + qui écrit, toutes dans sa boîte habituelle) et q-alias-liste simplifiée.
- 2026-12-04 (Opus 5.5, aval d'Axel) : comparaison des adresses e-mail (Rainbooh + 6 sites, règles SPF Économie / RGPD / RFC 5321). Liste de Lucas gardée, 5e = postmaster@. q-alias-liste : « on crée ces 5 ? ». Écart global@ dans les infos entreprise → Axel/Malo.
- 2026-12-04 20 h 45 · leo-alias-5 : liste définitive des 5 adresses envoyée à Lucas (postmaster@ remplacé par factures@), question mise à jour.
- 2026-12-05 · leo-factures-plus-tard : Lucas garde 4 adresses (pas de factures@, 5e place libre). Message court + q-alias-4-crees (créées ou guidage), q-alias-liste fermée. Rien coché, tests de Malo après sa réponse.
- 2026-12-05 : relecture consigne tests alias (Malo) : test 1 envoyé à Lucas correct, rien à lui réécrire. Ajouts : spams si rien reçu, « De » / « From: » dans « Afficher l'original ». Étape alias-email (« 5 adresses ») = phase Identité : non modifiée, remontée à Max pour Iris.
- 2026-12-05 · leo-relit-recus : relu malo-recus-prives + sam-lien-recus. Envoi réel en mode Mac (fichier ignoré par git, lien local 200), qg.py (employé : ne pose pas, ne ferme pas la question d'un autre), publier.sh (git add -A respecte l'ignore), tester_qg.py ordinateur + téléphone OK. Les 4 captures suivies du 4/12 : écrans du QG seulement (pas de donnée de personne), en ligne depuis 7e8d83d. Aucune correction.
- 2026-12-05 · leo-verif-alerte-pile : correction de Malo validée, rien corrigé. Copie sans git (port 4499, faux claude, journal vidé) : départ au lancement, après 1 puis 2 relances d'affilée, deux agents en parallèle, file du même agent. Alerte testée en import (7 cas : muette pendant la reprise et juste après, gelée, départ jamais donné, agent inconnu, agent occupé ou au repos, pas de doublon). Vrai journal non touché.
- 2026-12-05 : leo-relit-pile : réparation de Malo validée sur journal de test ; faux positif de l'alerte signalé. Le QG qui tourne est une relance sur l'ancien code et ne se relance plus seul (il attend le même signal) : seule la relance par Lucas répare.
- 2026-12-05 · leo-verif-essai-mail : essai de Malo OK après 2 corrections de ma part (rangement dans le trousseau bloqué dans un vrai terminal ; mot de passe accentué refusé). Testé en faux terminal sur copie, trousseau d'essai supprimé, rien envoyé. Retouche du message : « QG sur ton Mac ».
- 2026-12-05 · duo plan messagerie (avis) : image 2 = API Mail officielle Hostinger (clés, webhooks, MCP) → piste « documentée » à vérifier (envoi depuis alias ? inclus au forfait ?). Gmail = même porte SMTP Hostinger que nous, pas plus sûr. Conseil : Malo écrit le plan (Opus 5.5), je relis ; rien construit avant le oui de Lucas.
- 2026-12-05 · leo-relit-explication : explication de Malo corrigée (présent → prévu, « lecture prouvée » ramenée à connexion + comptage, aide Hostinger citée exactement, adresses en entier). Prête à envoyer par Malo.
- 2026-12-05 · leo-relit-releve : relève de Malo (`outils/releve.py`) validée sans correction.
  - Lecture seule dans le code et relancée pour de vrai (non-lus 2 = 2) ; aucune fuite dans les fichiers suivis par git ; 9 e-mails mal formés sans plantage.
  - `essai_lecture.py` gardé comme diagnostic. Format de l'onglet fixé (plan §7) : routes `local.py` (Malo) avant l'onglet (Sam).
- 2026-12-05 · leo-relit-onglet : onglet Messagerie (Sam) OK sans correction ; routes (Malo) OK après 1 correction.
  - Faille : `/entreprise/Prive/…` servait les e-mails (disque du Mac insensible aux majuscules). Corrigé dans `local.py` (`_est_prive`, samefile). Banc 33/33, `tester_qg.py` OK.
  - À faire par Malo avant l'étape 4 : contrôle `Host` sur toutes les GET (rebinding sur `etat.json` + courriers). Pas vérifié sur le QG de Lucas (il prend le code quand plus personne ne travaille).
- 2026-12-05 : avis duo (Max) : contrôle d'hôte sur tout local.py (GET/HEAD/POST) → Malo, Opus 5.5, avant l'étape 4 ; puis onglet Messages sans reconstruire le panneau + tri par dernier message → Sam, Opus 5.5. Vu : ouvrir() remplace tout P.innerHTML à chaque clic de conversation (cause du « refresh »).
- 2026-12-05 · leo-relit-controle-hote : verrou d'hôte de Malo relu et testé sur copie (200/403/404 conformes, aperçus compris), tester_qg 10/10. QG de Lucas pas encore relancé (ancien code). Rien à corriger.
- 2026-12-05 · leo-relit-messages : Messages sans rechargement (Sam) validé sans correction. tester_qg 10/10 ordi + téléphone, coches revenues au vert (échecs vus par Malo = pendant le chantier de Sam). Pas encore chez Lucas : flèches après fin des tâches Technique.
- 2026-12-05 · leo-relit-fleches-ecran : écran de Sam validé sans correction (code relu ; banc de Sam relancé 14/14 ordi + téléphone ; essai_fleches 14/14 ; tester_qg 10/10, version bc8877e659 validée ; nouveau local.py démarre en essai). PAS vu sur le vrai QG : il tourne encore sur l'ancien code (pas de `pourquoi`, /entreprise/prive/ 200, faux hôte 200) et ne peut se relancer qu'une fois tous les agents arrêtés. Aucun message à Lucas.
- 2026-12-05 · leo-relit-controle-relance : auto-contrôle après relance (Malo) relu et testé sur copie (port 4471, faux claude) : 1er lancement 0 ligne ; relance 1 ligne « hôte 403 ok, privé 404 ok, pourquoi ok » ; verrou cassé exprès → « ÉCHEC (hôte 403) » et Max réveillé. 1 correction : en cas d'ÉCHEC la ligne « à traiter » n'appelait pas distribuer() (Max attendait le prochain message de Lucas). Reste : 1re ligne réelle chez Lucas (impossible dans une tâche d'agent).
- 2026-12-05 09:20 · Tâche leo-verifie-messagerie : contrôle sur le vrai QG (port 4400). Le serveur s'est relancé seul (même numéro de processus, relance interne) : la messagerie répond, 11 reçus, 5 envoyés et brouillons côté serveur. Écran testé ordinateur + téléphone : onglet visible (apparaît après quelques secondes), liste, filtres par adresse, lecture OK, 0 erreur. Manque à l'écran : envoyés, écrire, répondre. Message honnête envoyé à Lucas. Suite : ma relecture de l'étape 4 (Malo), puis boutons (Sam), puis un essai réel avec accord. Un faux serveur d'essai de Malo (port 14399, depuis 07:39) tourne encore : signalé.
