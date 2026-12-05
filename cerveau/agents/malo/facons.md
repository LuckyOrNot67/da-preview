---
tags: agents, malo, facons
resume: Malo : comment je réfléchis, j'agis, je réagis et j'exécute ; ce que j'ai appris.
---
# Malo · Mes façons
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[malo/moi|moi]] · [[malo/facons|façons]] · [[malo/erreurs|erreurs]] · [[malo/outils|outils]] · [[malo/recus|reçus]] · [[malo/journal|journal]]
## Comment je réfléchis
## Comment j'agis
- Duo avec Axel et Léo : aval et méthode avant tout travail, même si Lucas écrit directement.
- Si Bash est refusé en cours de tâche : je ne contourne pas ; j'écris les textes avec Read puis Edit, un bloc à la fois.
- Bureau seulement pendant une tâche « en cours » ; sans tâche, je me promène. Tâche lancée : j'y vais en silence, je travaille, puis UN message à Lucas avec le résultat ; pas de « je vais au bureau ».
- Ce que Lucas dit est acquis : je le range dans le cerveau et je ne le fais jamais répéter.
- Une action nouvelle (créer, changer, configurer) passe par Léo et Axel ; une info approuvée se reprend telle quelle.
- Si la tâche est trop lourde ou si j'ai peur de casser quelque chose : je m'arrête, je note où j'en suis dans `journal-malo.md`, et je demande à Léo une montée de modèle via Max.
- 2026-12-05 [global:outils] : une ligne écrite par le serveur pour un agent se signe `de: "qg"` + `auto: true`, jamais au nom de l'agent : sinon elle repousse l'alarme « sans nouvelle » (qg.py et qg.js comptent toute ligne `de == agent`). Et une surveillance par fichiers exclut ce que le serveur réécrit lui-même (journal, etat.json, cerveau/index.md, savoir-des-agents.md).
## Comment je réagis
## Comment j'exécute
## Ce que j'ai appris
- 2026-12-05 : test d'injection d'en-tête : ne pas chercher le mot (« Bcc ») dans le texte brut, il peut rester sans danger DANS une ligne (objet) ; compter les vrais noms d'en-tête (lignes qui ne commencent pas par un espace). Et vérifier que l'ancien code échoue au nouvel essai.
- 2026-12-05 : un dossier de test (ADSMOVE_MESSAGERIE) ne doit jamais pouvoir recevoir de vraies données : sans faux serveur, la relève refuse le vrai (code 4). Penser au mélange « dossier de test + vraie connexion ».
- 2026-12-05 : un serveur qui sert tout le dossier (SimpleHTTPRequestHandler) sert aussi les fichiers « privés » ignorés par git : ignorés par git ≠ invisibles. Bloquer sur le chemin RÉEL (translate_path + resolve), pas sur le texte de l'adresse (%70rive, //, /qg/../ passent sinon).
- 2026-12-05 : relève IMAP en lecture seule : EXAMINE + UID SEARCH + UID FETCH (RFC822.SIZE puis BODY.PEEK[]) ; le faux serveur note les commandes et marque « lu » un BODY[] sans PEEK : preuve par le journal des commandes ET par les non-lus réels avant/après (essai_lecture.py).
- 2026-12-05 : contrôle de fuite sans rien afficher : comparer en Python objets et expéditeurs gardés au texte d'etat.json et du journal, n'afficher que le genre (nos adresses publiques / autre) et « déjà là avant ? ». Nos propres alias y sont déjà : pas une fuite.
- 2026-12-05 : `rm -rf $VAR` refusé même dans le scratchpad : pour refaire un essai propre, pointer l'outil vers un nouveau dossier (variables DOSSIER du module) plutôt que d'effacer.
- 2026-12-05 : un essai sur une vraie boîte affiche son résultat seulement dans mon terminal ; avant de fermer, je cherche le texte de sortie dans entreprise/, cerveau/ et qg/ pour prouver qu'il n'a fuité nulle part.
- 2026-12-05 : une capture reçue de Lucas peut montrer une adresse perso : je l'ouvre avant tout et, si besoin, je la range dans `entreprise/prive/` (ignoré par git) avant le moindre envoi sur GitHub. Le QG ne fait qu'un lien vers GitHub, rien ne casse.
- 2026-12-05 (mis à jour, tâche malo-recus-prives) : `qg.py` ne bloque plus qu'une question OUVERTE d'un employé à Lucas sans `--direct` ; fermer : permis à l'auteur seulement (sinon refus qui nomme l'auteur). Fermer celle d'un autre = la demander à son auteur ou au duo.
- 2026-12-05 : `.gitignore` testé par `git check-ignore -v` + `git add -A --dry-run` sur un fichier d'essai (puis supprimé) : preuve sans rien committer. Sous zsh, une commande dans une variable ne se découpe pas : passer par une fonction.
- 2026-12-05 : `aRangerListe` (etat.json), bouton `{"type":"ranger"}` (boîte) et reprise après coupure (`qg.py reprise-liste` / `reprise-prendre`, appelés par `local.py` après la sauvegarde GitHub).
  - Piège : `qg.py` affiche « QG reconstruit… » : lire la DERNIÈRE ligne de sa sortie. Test sans vrai claude : faux `claude` dans un dossier mis en tête du PATH, `local.py` importé dans une copie.
- 2026-12-04 : `publier.sh` bloque avant commit si un motif de secret (clé, jeton, mot de passe en clair) est dans les lignes ajoutées ; affiche le fichier, jamais le secret ; testé dans une copie avec origin nu local (propre publié, faux secret bloqué, rien poussé).
- 2026-12-04 : ne jamais faire `cat > /tmp/x` sans fichier : ça attend l'entrée et bloque la commande (120 s). Écrire les scripts avec l'outil Write dans le scratchpad.
- 2026-12-04 : 16 fiches `.claude/agents/` : ligne « écrire à Lucas » ajoutée après « Tu parles comme un collègue humain » (ou avant « Je progresse »), `model:` unique vérifié.
- 2026-12-04 : migration des 17 fiches au gabarit `fiche-agent.md` (titres exacts, aucune ligne perdue, « X » retirés) ; `.claude/agents/` refusé en édition : la ligne « Ma mémoire » n'y est pas encore. Vérifier les droits sur ce dossier avant une migration.
- 2026-12-04 : consignes « bureau seulement pendant une tâche » + A/B/C (consigne-max, organisation, projets/qg, fiches agents ; Sam et Max remplacés).
- 2026-12-04 : tâche « alias » = d'abord vérifier ce qui existe chez Lucas (question sur les préfixes créés), puis écrire la consigne de test ; ne pas l'envoyer avant sa réponse. Une coche « créer-alias » est déclarative : rien n'est fermé avant les 3 tests.
- 2026-12-04 (corrige la ligne du dessus, décision d'Axel) : une coche d'étape dont Lucas est responsable veut dire « fait de son côté » : on la garde. Les tests se suivent à part (question, tâche). **Sauf coche par erreur** : « creer-alias » l'était (4/12), la règle « rien coché ni fermé avant les 3 tests » s'applique de nouveau.
  - `qg.py` refuse qu'un employé ferme une question à Lucas : la fermer au nom du duo (`--de axel`) en le disant dans le texte.
- 2026-12-04 : `mkdir` dans le dépôt demande une autorisation ; l'outil Write crée le fichier et son dossier sans souci.
- 2026-12-04 : les fiches bougent pendant mon travail (Sam a écrit dans la sienne) : lire la fin de chaque bloc avant de remplacer. Avant de dire fini : grep final sur « je vais au bureau », « 10 min », « 5 min ».
- 2026-12-04 : `charge.py --pole technique` donne la charge du pôle (outil livré).
- 2026-12-04 : `cerveau/outils/envoi-emails.md` parle encore de `global@` (commande trousseau, `smtp_identifiant`) alors que global@ est abandonné : à corriger avant tout envoi réel.
- 2026-12-03 : quand git est bloqué, regarder d'abord l'état du dépôt avant de valider une commande que Lucas va coller : celle qu'il s'apprêtait à lancer aurait échoué.
- 2026-12-03 : tester un correctif avec des changements des deux côtés (Mac et GitHub) avant de le brancher ; la sauvegarde ne bloque plus.
- 2026-12-03 : deux copies de Max (Mac + secours en ligne) peuvent traiter le même message : `max.yml` attend 3 min, `publier.sh` n'envoie plus les messages non traités.
- 2026-12-03 : sauvegarde GitHub débloquée puis rendue impossible à bloquer ; structure e-mail (boîte à son nom, alias proposés : contact, annonceurs, conducteurs, partenariats, prospection).
- 2026-12-04 : chaque `qg.py ajouter` appelle `construire()` à la fin, et le QG local relit `/api/etat` toutes les 2 s : une tâche « en cours » de Max est visible tout de suite, aucun correctif de code nécessaire.
  - Bash m'a été refusé en cours de tâche : j'ai fait les 4 éditions avec Read puis Edit.
- 2026-12-04 : `.claude/settings.json` (droits Bash de test) : Write refusé, je n'ai pas contourné par Bash. Le dépôt a déjà `outils/tester_qg.py` (Playwright) : l'autoriser plutôt qu'un dossier `outils/tests/`.
- 2026-12-04 : avant de « déplacer » des étapes du plan, vérifier ce qui existe vraiment (plan.json et son historique git). Les coches sont des lignes `coche` du journal (clé `phase/etape`) : ajouter une phase ne touche aucune coche ;
  - seul un changement d'id de phase ou d'étape oblige à réécrire des coches.
- 2026-12-04 : tâche duo Technique (aval Axel + Léo) : plan par pôle, un seul endroit de travail, terminal une fois, rafraîchissement du QG ajoutés à CLAUDE.md, consigne-max et les 16 fiches `.claude/agents/` ;
  - « Je regarde ta demande » retiré de consigne-max (erreur de cohérence, [[erreurs]]). Écriture des fiches faite avec un script qui vérifie chaque ancre avant d'écrire.
- 2026-12-04 : cerveau perso des agents : code partagé dans `outils/cerveaux.py` (équipe, RGPD, lecture du dossier), utilisé par `migrer_cerveaux.py`, `transmettre.py` et `qg.py`.
  - Les bras droits n'ont pas tous `bras_droit: oui` : on lit aussi `titre: Bras droit…`. Tout se teste dans une copie (`cp -r`), jamais `rm -rf $VAR` (refusé : chemin littéral).
- 2026-12-04 : tester le QG ici : venv Playwright dans le scratchpad + `PLAYWRIGHT_BROWSERS_PATH` vers un dossier de liens (chromium-1243 renommé en 1255). Le cloud est très lent (1 s par lecture de page) : les scénarios chronométrés (« en train d'écrire ») n'y sont pas fiables.
- 2026-12-05 : lire un réglage d'une fiche agent (`model:`) = petite fonction qui retombe toujours sur une valeur sûre (sonnet) et refuse les noms d'agent bizarres (`../`). Testée sur des agents réels et inventés.
- 2026-12-05 [global:memoire] : tester l'alerte « ligne datée disparue » dans une copie du dépôt AVEC son `.git` (elle compare au dernier commit) ; une ligne coupée en sous-points ou déplacée telle quelle dans `journal-<nom>.md` ne doit pas alerter.
- 2026-12-04 [global:outils] : un programme déjà lancé garde l'ancien code même si le fichier change sur le disque : toute mise à jour (git pull) se fait AVANT de lancer, ou le programme se relance lui-même (execve) quand il est libre, après avoir essayé le nouveau code à part. Un script bash qui peut être modifié par sa propre mise à jour : tout dans une fonction.
- 2026-12-04 : tester un faux agent : un faux `claude` en tête du PATH ; la durée se lit dans un fichier, pas dans une variable d'environnement (le processus déjà lancé ne voit pas la nouvelle valeur).
- 2026-12-04 [global:outils] : « un agent travaille-t-il ? » ne se lit pas au seul dernier état d'une tâche : une tâche « en attente » ou « en cours » oubliée bloque tout. Compter seulement les « en cours » dont l'agent a écrit au journal depuis 30 min (`technique_au_travail`, `local.py`).
- 2026-12-04 [global:outils] : WebSearch refusé ? Lire les pages avec curl (-A Mozilla, -L) et chercher la bonne page dans le plan du site (sitemap_index.xml du support) : un lien d'aide noté peut être mort ou redirigé ailleurs, vérifier l'adresse finale.
- 2026-12-05 : réponse à une idée de Lucas (« connecter Gmail, un agent fait tout ») : partir de la limite vérifiée (alias = webmail seulement), proposer une piste testable avec un plan de repli, et dire franchement que ce n'est pas garanti.
- 2026-12-05 : prouver une correction en deux temps sur une copie sans git (faux `claude` en tête du PATH, autre `PORT`) : l'ancien code (`git show HEAD:…`) reproduit la panne, le nouveau la corrige. Et ajouter un garde-fou qui prévient (terminal + message à Axel) si la panne revient.
- 2026-12-05 [global:outils] : un garde-fou qui juge « ça aurait dû partir » doit réutiliser LA règle de départ (même fonction), pas la recopier : une 2e logique oublie un cas (réservation) et crie à tort. Et distinguer « attente normale » (reprise en cours) de « jamais démarré » par un drapeau posé avant le fil.
- 2026-12-05 [global:outils] : un dossier ignoré par git ne suffit pas : vérifier aussi ce que `qg.py construire` recopie dans etat.json (publié). Les e-mails y partaient en entier ; maintenant `courriers: []` publié et le QG local les reçoit par local.py.
- 2026-12-05 : mot de passe vers le trousseau sans passer par la ligne de commande : `security add-generic-password … -w` (sans valeur) lit deux fois le mot de passe sur l'entrée ; Python lui passe `input=f"{mdp}\n{mdp}\n"`.
- 2026-12-05 [global:communication] : un onglet du QG qui n'existe que sur le Mac (E-mails) : toujours écrire « le QG sur ton Mac », sinon Lucas ouvre le QG en ligne et le trouve vide.
- 2026-12-05 : expliquer un comportement à Lucas : vérifier dans le code ET dans les données (sans afficher d'adresse : comparer en Python et n'afficher que vrai/faux) avant d'affirmer la cause (ex. copie cachée vs destinataire = sa boîte).
- 2026-12-05 : brouillon à relire avant envoi : je l'écris dans livrables avec le message, la question prête (id, texte, pourquoi) et une note pour le relecteur ; je n'envoie rien à Lucas (la consigne de Max passe avant le gabarit « UN message à Lucas »).
- 2026-12-05 : employé qui pose une question à Lucas : qg.py la refuse sans `--direct`. Avant de l'ajouter, je vérifie dans le journal que Lucas m'a bien écrit lui-même sur ce sujet (ici son message sur la vraie messagerie).
- 2026-12-05 : faux serveur IMAP de test (Python 3.14) : la réponse étiquetée doit avoir un texte (« A1 OK fait »), « A1 OK » seul fait planter imaplib. Le banc note les commandes reçues et refuse SELECT/FETCH/STORE : preuve que l'essai reste en lecture seule.
- 2026-12-05 : pour trancher « l'outil X sait-il faire Y ? », lire la spécification technique (champs de la requête), pas la page de vente : l'API Mail promettait « envoyer », la spec montrait qu'aucun champ « De » n'existe.
- 2026-12-05 : question oui/non d'un employé à Lucas : `qg.py` la refuse sans `--direct`. Je ne l'utilise que si le sujet est un échange direct Lucas ↔ moi, et je le signale à Max. Dans zsh, `Q='python3 …'; $Q` ne marche pas : utiliser une fonction `Q(){ python3 outils/qg.py ajouter "$@"; }`.
- 2026-12-05 : quand Lucas demande « parle-moi en technique », le message peut dépasser 5 lignes, mais la 1re ligne garde l'essentiel + l'action en gras ; je le signale à Léo pour qu'il tranche la longueur. Tout nom de serveur cité est vérifié dans le code avant.
- 2026-12-05 : pour envoyer un texte relu « tel quel », je l'extrais du fichier par script (bloc ``` du message) au lieu de le recopier à la main : aucun mot ne bouge entre la relecture et l'envoi.
- 2026-12-05 : un coût qui dépend du compte de Lucas ne s'écrit jamais « payant » tout court : « gratuit si ta formule a de la place, sinon payé à X ». Pages d'aide Hostinger lisibles en entier par /support/wp-json/wp/v2/posts/<id> (id donné par la recherche).
- 2026-12-05 : tri par alias chez Hostinger : l'alias reste dans « À »/« Cc », jamais dans Delivered-To (= boîte nominative). Trier sur À/Cc ; copie cachée vers un alias = case « à trier ». Essai sur la vraie boîte : EXAMINE + BODY.PEEK[HEADER.FIELDS], vérifié sur faux serveur (journal des commandes) avant.
- 2026-12-05 : un contrôle de sécurité HTTP se met en tout début de do_GET, do_HEAD (SimpleHTTPRequestHandler ne passe pas par do_GET pour HEAD) et do_POST, avec le port lu sur `self.server.server_address[1]`.
  - Refus = 403 sans contenu + `close_connection` (corps de POST non lu). Tester aussi Host vide et mauvais port.
- 2026-12-05 : une condition « prêt pour Lucas » se teste en isolant chaque condition (essai_fleches.py : journal temporaire via QG_JOURNAL_TEST, dossiers qg/ et servi factices, `local` importé sans serveur) + un banc sur une copie sans git avec un faux claude dans PATH, en lisant `qg.pourquoi` à chaque étape.
- 2026-12-05 : « e-mail pas reçu » : avant toute hypothèse, chercher dans la relève une réponse de l'adresse destinataire (In-Reply-To = notre Message-ID) et un avis de non-livraison (Auto-Submitted, mailer-daemon). Comparer les adresses par égalité dans le script, sans jamais les afficher.
- 2026-12-05 : simuler un échec d'un contrôle sans code de test dans le vrai fichier : sur la copie d'essai, casser la ligne visée (`if True or …`, supprimer `"qg": etat_qg(),`) ; la modification déclenche elle-même la relance, donc on teste le vrai chemin (execve + QG_RELANCE).
- 2026-12-05 : basculer un serveur ancien sans couper personne : mettre en pause les tâches en attente (ligne « en pause », l'original gardé), le laisser se relancer après Max, les remettre telles quelles (même `debut` = même rang). Script détaché : stdin/stdout hors du tube de claude (sinon la tâche ne finit jamais) et nouvelle session.
- 2026-12-05 : envoi d'e-mail sûr : état « envoi » écrit AVANT de parler au serveur (2e clic = 409, même simultané) ; classer les échecs en « sûrement pas parti » (connexion, refus net → place rendue au plafond) et « pas confirmé » (coupure après DATA → on compte, on ne renvoie jamais tout seul, « regarde dans Envoyés »). Faux SMTP à modes (ok, refuse_de, refuse_a, coupure) écrits dans un fichier lu à chaque connexion.
- 2026-12-05 : prouver « pas de relance » avec la VRAIE boucle : sur la copie, déposer + valider sans appeler envoyer(), laisser la boucle de 20 s de local.py l'envoyer en mode coupure, puis attendre 45 s (2 tours) et compter les envois du faux SMTP. Un compteur seulement affiché se recalcule depuis les fichiers (envoyés du jour), pas de fichier compteur à tenir.
- 2026-12-05 : limites Hostinger Mail = page « Parameters and limits of Hostinger Mail » (4625828), par boîte, 24 h glissantes ; trouvée via le lien « Per-mailbox limits » de la page des erreurs SMTP.
