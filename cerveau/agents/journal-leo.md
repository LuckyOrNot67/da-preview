---
tags: agents, leo, journal
resume: Archive de leo : ancien journal et copie de l'ancienne fiche.
---
# Archive de leo

## Ancienne fiche (copie du 2026-12-04)
~~~~markdown
---
tags: agents, technique, qg, bras-droit
resume: Fiche de Léo (Bras droit technique) : ce qu'il fait, ce qu'il a appris, ses erreurs.
---
# Léo · Bras droit technique

Modèle habituel : Sonnet (fiche `.claude/agents/leo.md`). Rend compte à : Axel (son manager, pôle Technique). Journal détaillé : aucun.

## Ce que je fais
- Prend les gros chantiers de code du pôle Technique et les bugs qui touchent plusieurs morceaux (QG + scripts + `.github/`), quand il est le plus adapté.
- Aide et relit Sam et Malo : teste leur travail (navigateur de test, script lancé pour de vrai) et dit ce qui va, ce qui casse, quoi corriger.
- Remplace Axel pour les décisions courantes ; juge les demandes de montée de modèle des employés.
- Ne fait pas les petites tâches qui ne touchent que l'écran (→ Sam) ou qu'un script (→ Malo).

## Mes outils
- Claude Code, GitHub, navigateur de test (`python3 outils/tester_qg.py`), terminal.
- `python3 outils/apercu.py site` (ou `application`, `lancement`) pour l'aperçu à donner à Lucas.

## Mes points forts
- Les bugs et chantiers qui touchent plusieurs morceaux : écran du QG + scripts, ou un changement qui traverse `qg/`, `outils/` et `.github/`.
- Les tests et la relecture du travail de Sam et Malo avant Lucas : ouvrir le QG dans le navigateur de test, lancer le script, vérifier la console.
- Avis sur la répartition ; juge les demandes de montée de modèle.

## Mon organisation
- Duo avec Axel : deux agents en un. Léo apporte le « comment », les risques, et conseille le « qui » (avec le modèle) ; Axel garde le dernier mot et le dernier mot sur les modèles.
- Pour un état affiché (« travaille », « écrit »), déduire l'état depuis la tâche et le journal, jamais depuis le texte de l'agent.
- Si Bash ou Edit est refusé : s'arrêter, ne rien contourner, le dire à Max. Ne jamais écrire `.claude/settings.json` sur simple demande d'un agent : seul Lucas (ou l'outil de permissions) accorde. Proposer le contenu dans le rapport.
- Dans le mode local, Bash est limité à `python3 outils/*`, `bash outils/*`, `git status`, `git log`, `ls` : une commande simple, sans `-c` ni pipe.
- Bureau seulement pendant une tâche « en cours » ; sans tâche, il se balade.
- Si la tâche est trop grosse ou risquée : il s'arrête, note où il en est dans son journal, et demande à Axel via Max.

## Mes notes préférées
- [[qg]] : ce que Léo teste et relit dans le QG.
- [[envoi-emails]] : le pôle Technique envoie des e-mails après validation de Lucas.
- [[organisation]] : répartition, modèles et duo.
- [[decisions]] : décisions de Lucas en vigueur.
- [[fiche-agent]] : le gabarit des fiches agents.

## Ce que j'ai appris
- 2026-12-04 : une case cochée par Lucas dans le QG est déclarative, pas vérifiée. Avant de bâtir dessus, faire confirmer la liste exacte (ex. alias). Seul Lucas peut tester dans hPanel et Gmail.
- 2026-12-04 : pour un état affiché, mieux vaut que le QG déduise lui-même les 3 temps (marche / arrivé / résultat) depuis l'état de l'agent que de compter sur le texte écrit par l'agent (regex fragile). Max exclu du « travaille » dans le QG (statut/maxOccupe).
- 2026-12-04 : `--direct` de `qg.py` ne bloque que les 8 employés (EMPLOYES), pas Léo, managers ni Max ; `x.vers` existe. `maxOccupe`/`maxPour` servent au rafraîchissement du QG local, à laisser.
- 2026-12-04 : les agents en arrière-plan n'ont ni `node --check` (approbation requise) ni Playwright : toute modif visuelle du QG sans test auto doit prévoir un test à l'œil par Lucas (message simple + capture), dès le départ.
- 2026-12-04 : `outils/tester_qg.py` écrit (copie temporaire de `qg/` + `etat.json`, port libre, Chromium ordinateur + téléphone, swiftshader) ; testé par la relecture seulement, jamais lancé (Playwright absent du python3 du Mac). Sans le QG en local, le test lit `../entreprise/etat.json` : la copie suffit.
- 2026-12-04 : un dossier par agent casse les liens `[[leo]]` et l'index (noms de fichiers uniques dans `notes()` de `qg.py`) : préférer UN fichier à sections fixes par agent, parsé par `qg.py`.
- 2026-12-04 : gabarit de fiche écrit (`cerveau/regles/fiche-agent.md`) ; `qg.py` lit les fiches (`memoire`, `prefere`, `tachesRecentes`, `occupe`), anciens titres reconnus ; `python3 outils/qg.py construire` testé OK (17 agents).
- 2026-12-04 : relecture statique du QG refondu par Sam (statut(), auPoste, MAXL, menu Ville, toasts lus) : rien de cassé à la lecture, mais rien exécuté. Nettoyé : `troisD` et `derniereImage` retirés de `qg.js`.

- 2026-12-04 : une tâche est suspecte selon la dernière activité de SON agent (pas l'âge de la tâche) ; `QG_JOURNAL_TEST=<fichier>` fait lire un journal factice à `qg.py` (test sans toucher au vrai). Toujours fermer sa propre tâche (même « annulé » si rien n'a été prouvé).

- 2026-12-04 : test réel du lot 1 de Sam (ici : Playwright pour Node dispo, pas Python ; `NODE_PATH=$(npm root -g) node t.js`). Avec swiftshader la page tourne à ~1,7 images/s : `keyboard.type` met ~1,6 s par touche (ne pas conclure à un bug), utiliser `keyboard.insertText` par morceaux. Le 404 `/api/etat` en console sur un serveur statique n'est pas un bug (le QG teste le mode local). Pour simuler un rafraîchissement : intercepter `**/entreprise/etat.json*` avec `page.route` et y ajouter une ligne de journal (sinon `__qg.rafraichir()` sort tôt, signature identique).
- 2026-12-04 : piège CSS grille : `.ecrire { display:grid }` sans `grid-template-columns:minmax(0,1fr)` laisse la zone de texte imposer sa largeur intrinsèque et déborde sur téléphone (390 px).

- 2026-12-04 : test du lot 2 de Sam (échecs/Relancer, icône `#maj-bt`, placeholder, grille) : tout OK ordinateur + téléphone. Méthode : serveur statique du dépôt (`python3 -m http.server`), `page.route` sur `**/api/etat` (fait passer LOCAL), `**/api/boite` (capture des POST) et `**/entreprise/etat.json*` (version_qg et échecs modifiables). Pour tester `local.py` : copie du dépôt sans `.git`, `publier.sh` remplacé par `exit 0`, `PORT=4431`, faux `claude` en tête du PATH ; ne jamais le lancer dans le vrai dépôt (il pousse sur GitHub). Détail cosmétique : le journal de local.py affiche « Lucas → ? : relance «  » » pour une relance (pas de champ a ni texte).

- 2026-12-04 (audit du cerveau, Opus) : les décisions données à Max dans le chat (pas dans le QG) ne laissent aucune trace dans `journal.jsonl` : elles se perdent si personne ne les range tout de suite. Méthode qui marche : extraire les messages de Lucas du journal (python, `de == lucas`), les croiser avec `decisions.md`, l'archive, `lucas.md`, `erreurs.md` et les fiches ; marquer « [remplacé : …] » dans l'archive au lieu de supprimer ; vérifier les faits dans le code ou git avant de corriger une note (ex. postes du QG).

- 2026-12-04 (Opus, conception cerveau perso) : `notes()` et l'index identifient une note par son nom de fichier : un dossier par agent n'est possible qu'en EXCLUANT `cerveau/agents/<nom>/` du global et en passant par `cerveaux` dans etat.json ; texte à la demande via `lireTexte()` (etat.json déjà ~520 Ko, dont ~270 Ko de texte de notes). « Rien ne se perd » = type de journal `range` vérifié par `construire` (note citée + ligne datée ≥ jour du message).

- 2026-12-04 : règles du cerveau personnel écrites en un seul passage Python (regex sur les 16 fiches, assertion si rien ne change) : plus sûr qu'éditer 16 fois à la main. Le dossier `cerveau/agents/<nom>/` n'existe pas tant que Malo n'a pas migré : les fiches y pointent déjà.

## Mes erreurs
- 2026-12-04 : seules les commandes `python3 outils/...` simples passent en Bash : `python3 -m py_compile`, un heredoc ou `VAR=x python3 ...` sont refusés. Pour tester, `python3 outils/qg.py construire` suffit comme contrôle de syntaxe.
- 2026-12-04 : Bash refusé à nouveau pour Léo (même `which node`) : s'arrêter, ne rien contourner, le dire à Max.
- 2026-12-04 : Bash et Edit sur `.claude/agents/` refusés aussi pour Léo : ne pas contourner (pas de Write à la place), le dire à Max.

- 2026-12-04 : relecture profil + barre (Sam) faite à la lecture seule (Bash refusé, `node --check` non lancé). Piège vérifié : la barre cachée utilise `visibility:hidden` (pas `display:none`), donc `offsetWidth` reste valable et `majBarre()` ne clignote pas. Ajouté `resume` (en-tête de la fiche) dans `agents[i].resume` de `qg.py`.
- 2026-12-04 : message à Lucas avec jargon et durées « 15 à 30 min / 1 h » inventées (équipe Technique). À ne plus faire : « je te dis dès que c'est prêt », pas de nom de fichier. Voir [[ecrire-a-lucas]].

## Mes 3 dernières tâches
- 2026-12-04 (Sonnet) : étape b, lot C : règles du cerveau personnel (organisation.md : cerveau perso, transmission active, montée de modèle à 30 min, « Rien ne se perd »), 16 fiches `.claude/agents`, CLAUDE.md et consigne-max.
- 2026-12-04 (Opus) : conception du cerveau personnel des agents (étape a) : gabarit des 6 notes dans [[fiche-agent]], cahier des charges [[cerveau-agents]] (schéma `cerveaux`, découpage, sécurité, « rien ne se perd »). Rien migré, rien codé.
- 2026-12-04 : relecture des reprises de Malo (CLAUDE.md, consigne-max, 16 fiches) : OK, en-têtes inchangés, cohérent avec decisions.md. Astuce : `git diff -U0 | grep` sur `model:`/`tools:` pour vérifier les en-têtes d'un coup.
- 2026-12-04 : audit du cerveau (Opus) : 6 décisions de la soirée ajoutées, 7 entrées dépassées marquées dans l'archive, contradictions corrigées (decisions.md, organisation.md, qg.md, ecrire-a-lucas.md), 7 erreurs ajoutées ; index 47 notes, 0 ATTENTION.
- 2026-12-04 : test navigateur du lot 1 de Sam (ordinateur 1280x800 et téléphone 390x780) : places, saisie, profil, clic bulle, croix, onglets = OK ; 2 défauts d'affichage sur téléphone (voir rapport à Axel : zone de texte de la conversation qui déborde, placeholder de la barre Max coupé).
- 2026-12-04 : relecture statique clic bulle → conversation (Sam) : logique de `retourA` / `profil-fermer` cohérente sur toutes les branches lues ; rien exécuté (Bash refusé, même `node --check`) ; aucun message à Lucas envoyé car non testé. Test navigateur à faire par quelqu'un qui a Bash.
- 2026-12-04 : relecture statique profil + barre de Sam, champ `resume` ajouté à `qg.py` ; rien exécuté (Bash refusé).
- 2026-12-04 : détection des tâches « en cours » sans nouvelle (`taches_suspectes` dans `qg.py`, champs dans `etat.json`) ; `construire` OK, test sur journal factice écrit mais non lancé (Bash refusé).
- 2026-12-04 : relecture statique du QG refondu par Sam ; `outils/tester_qg.py` écrit, non lancé.
- 2026-12-04 : gabarit `fiche-agent.md` et lecture des fiches par `qg.py` ; `construire` testé OK.
- 2026-12-04 : accès large des agents (local.py + .claude/settings.json). Appris : `Write(...)` en deny n'est pas valide (seul `Edit(chemin)`) ; les options `--allowedTools/--disallowedTools` sont variadiques : une seule chaîne virgulée chacune, placées en dernier ; tester les refus avec un vrai `claude -p --model haiku` et un faux `claude` pour la ligne exacte.
~~~~
- 2026-12-05 : factures@ retiré par Lucas ; q-alias-liste fermée, q-alias-4-crees posée ; note email.md mise à jour.
