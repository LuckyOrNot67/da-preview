---
tags: qg, technique, web
resume: Le QG, la ville des agents : comment il marche.
---
# QG

Page : https://luckyornot67.github.io/da-preview/qg/ — la ville des agents en 3D.
Elle lit qg/etat.json, fabriqué par `python3 outils/qg.py construire` à partir de :
- .claude/agents/*.md (les agents), entreprise/poles.json (les pôles),
- cerveau/**/*.md (les notes ; chaque sous-dossier = une catégorie, déclarée dans `CATEGORIES` de qg/donnees.js : un nouveau sous-dossier doit y être ajouté, sinon le panneau Cerveau plante), entreprise/journal.jsonl (tâches, messages, demandes, rapports).
- À chaque construction, `outils/index_cerveau.py` refait aussi `cerveau/index.md` (sommaire par thèmes) à partir de l'en-tête `tags:` / `resume:` de chaque note ; une note sans `tags:` est signalée par « ATTENTION ».
- **Mode local (principal)** : Lucas tape `bash lancer.sh` sur son Mac ; le QG tourne sur http://localhost:4400/qg/ (`outils/local.py`). Il écrit **dans le QG** ; chaque message lance Max (`claude -p` + `outils/consigne-max.md`).
- **En ligne (secours)** : après un `git push` sur main, le QG en ligne se met à jour en une à deux minutes ; un fichier dans `entreprise/boite/` lance Max via `.github/workflows/max.yml`.
- **Fichiers reçus = Mac seulement** (duo Axel + Léo, 2026-12-05) : ce que Lucas envoie depuis le QG (`entreprise/recus/`) reste sur le Mac, ignoré par git (`.gitignore` : `entreprise/recus/*` sauf `.gitkeep` ; les 4 captures du 2026-12-04 déjà suivies restent). Avant d'en copier un dans `livrables/` (dépôt public), vérifier qu'il ne contient **aucune donnée de personne** (nom, adresse, visage, plaque…). Limite : en mode en ligne, `qg/qg.js` envoie le fichier par l'API GitHub, donc il arrive quand même dans le dépôt.
- 2026-12-05, Lucas : envoi de fichiers hors Mac **non bloqué** (« pas grave »). Rien à coder.
- **Un seul endroit de travail à la fois** (Lucas, 2026-12-04) : soit le Mac, soit le cloud, jamais les deux en même temps (deux versions qui se contredisent ; à la sauvegarde, la version du Mac gagne).

## Rafraîchissement (décision de Lucas, 2026-12-04)
- Les **données** (messages, tâches, plan, agents) se mettent à jour toutes seules (QG local : relu toutes les 2 s).
- Les **durées** (« En cours · 4 min », « sans nouvelle depuis 21 min ») avancent seules, même sans nouvelle ligne de journal (2026-12-04, Léo) : `<span data-depuis>` remis à jour toutes les 5 s, Tâches redessiné chaque minute ; « sans nouvelle » (20 min sans ligne de l'agent) est calculé dans le navigateur (`silence()`, `snTache()`, `snAgent()` de `qg.js`), plus avec le chiffre figé d'`etat.json`. `occupe` et `tachesRecentes` des agents sont aussi repris à chaque rafraîchissement.
- Une nouvelle **version du code** du QG (`version_qg`) ne recharge rien : une **icône de flèches** apparaît, Lucas clique quand il veut.
- **Jamais de rechargement forcé**, et rien de ce que Lucas tape ou dicte ne doit être perdu (zone de texte, pièce jointe en attente).

## Ce que Lucas veut du QG (demandes du 2026-12-04, pôle Technique)
- Micro (dictée) dans toutes les zones d'écriture ; aucune limite de longueur de texte ; la zone de texte défile pour montrer la dernière ligne.
- Photo ou vidéo = pièce jointe qui attend et part avec le texte ; un seul message de confirmation par sujet.
- Case cochée par erreur dans le plan : annulable environ 30 s avant de partir. Notifications discrètes, pas en plein milieu de l'écran.
- Places des agents stables au rechargement, cohérentes avec ce qu'ils font ; Max à son bureau pendant un dispatch.
- Fiche de profil ultra-visuelle (résumé, tâche en cours, 3 dernières tâches) ; clic sur un agent = conversation d'abord ; la barre du milieu s'efface sous un panneau.
- Le QG a son propre plan « QG » (Technique), séparé de l'Identité : phase « qg » ajoutée en dernier dans `entreprise/plan.json` par Malo (2026-12-04), elle avance en parallèle des autres. Les coches sont des lignes `coche` du journal (`phase/etape`).
- But : un QG ultra-réaliste, ultra-humain, ultra-propre. Ce qui est fait ou non : voir le journal et la fiche de [[sam]].

## Direction artistique du QG (demande de Lucas, 2026-12-04 ; faite par Sam, à relire par Léo)
- La référence est écrite en tête de `qg/qg.css` (« RÉFÉRENCE DE STYLE DU QG ») : tout nouveau panneau la reprend, il n'invente pas son style.
- Un seul fond partout (`--surf`, plus noir et plus opaque qu'avant) : en-tête, voyants, menu Ville, barre du bas, panneaux, notifications. Flou léger seulement sur l'en-tête, le menu Ville et la barre du bas ; jamais sur un panneau (fluidité de la 3D).
- Un seul trait (`--edge`) pour contours et séparations ; deux niveaux dans un panneau (`--carte` bloc posé, `--creux` zone en creux) ; arrondis `--r-p`, `--r-c`, `--r-s`.
- Tous les panneaux : même en-tête (titre + précision + croix, puis un trait ; `tete()` dans `qg/qg.js`), même barre de défilement très fine et sombre, la zone de contenu défile (pas le grand panneau).
- Largeur : `.large` (celle de Messages) pour Messages, Profil, Cerveau, Plan, E-mails ; `.fin` (colonne fine, 440 px) pour Tâches (choix de Lucas, confirmé par Axel le 2026-12-04) ; étroite pour la fiche d'un pôle et la conversation ouverte depuis la carte ; toute la largeur sur téléphone.
- Profil d'un agent = une page : portrait rond (le personnage 3D redessiné à plat ; sinon l'initiale), nom, poste, pôle, statut, « À propos » (phrase faite des faits de la fiche + « Ce que je fais »), dernières tâches, points forts, puis son cerveau. Onglets Profil / Cerveau dans le même panneau, taille fixe.
  - Les fiches des agents sont écrites à la 3e personne et « Ma valeur pour adsmove » est vide : pour une vraie description en « je », il faut réécrire les fiches (chaque pôle) et passer ces champs dans `etat.json` (`outils/qg.py`).
- Saisie jamais perdue : brouillon d'un message gardé quand on passe par le profil ; refus d'e-mail gardé au rafraîchissement ; un clic sur la carte ne ferme pas un panneau où un texte est commencé.
- Test : `livrables/technique/2026-12-04-da-qg/test_da.py` (captures avant/après au même endroit).
## Bureau

Règle de Lucas (2026-12-04, remplace celle du 2026-12-03), à appliquer dans la ville 3D (`qg/qg.js`, Sam) :
- Sans tâche « en cours », l'agent n'est pas au bureau : il se promène librement (cafétéria, cerveau…), y compris pendant les échanges avant une tâche.
- Tâche lancée : il marche jusqu'à son bureau **en silence** (aucun message « je vais au bureau » ni « je suis au bureau »), travaille, puis envoie un seul message à Lucas avec le résultat.
- Rien ne s'affiche pendant la marche ; le message arrive à la fin.
- Tâche finie (`--etat fait`) : il repart se promener. Une tâche laissée « en cours » le garde au bureau.
- Bulle « <Nom> est en train d'écrire… » avant chaque réponse, affichée par le QG : l'agent n'a rien à faire.
- Aucun message perdu : si la 3D ne tourne pas (onglet caché, téléphone en veille), affichage normal ; au plus tard après 2 minutes d'attente.

## Données personnelles (dépôt public)

- `qg.py` masque toute adresse e-mail du genre prénom.nom@… (ou prénom-nom@…) quand il écrit le journal et quand il fabrique etat.json :
  elle devient « [adresse nominative masquée] ». Les adresses génériques (info@, contact@, global@…) et les exemples « prénom.nom@ » restent.
- Conséquence : même Max ne voit pas l'adresse dans le journal. Une adresse perso se règle côté Gmail ou hébergeur, jamais dans le dépôt.
- Le nom de famille seul n'est pas masqué automatiquement (on ne peut pas l'écrire dans le code public) : les agents ne le recopient jamais.
- 2026-12-03 : l'adresse nominative de Lucas et son nom ont été retirés du journal ; ils restent dans l'ancien historique git (question posée à Lucas).

## Bureaux des agents (vérifié par Axel, 2026-12-04)

- `qg.py construire` prend toutes les fiches `.claude/agents/*.md` : un nouvel agent (ex. un bras droit) apparaît tout seul dans le QG.
- Chaque bâtiment a autant de postes que d'agents dans le pôle (`qg/batiments.js`, calculé au chargement).
- Corrigé le 2026-12-04 (« un bureau par agent ») : places fixes par pôle, manager d'abord, puis bras droit, puis employés ; plus de poste partagé.
- Droits des agents (`claude -p`) : `.claude/settings.json` écrit le 2026-12-04 (voir « Accès des agents sur le Mac » plus bas).

## Panneaux agent : conversation d'abord (règle de Lucas, 2026-12-04)

- Clic sur un agent (liste « Équipe », ville 3D, bulle, toast) ou message vers lui : ouvre directement sa **conversation**. Le profil ne s'ouvre que par le bouton « Profil » en haut de la conversation.
- Croix de la conversation : ferme tout. Croix du profil : ramène à la conversation si on en venait (`retourA`), sinon ferme tout.
- Code : `ficheAgent(a, sansVol, mode, retour)` dans `qg/qg.js` ; modes « conv » et « profil ».

## Échecs, relance et version (décision de Lucas, 2026-12-04)

- Tâche `bloqué` ou `raté` (dernier état) → listée dans `echecs` de `etat.json` (id, agent, pôle, texte, date, `relances`) et par `python3 outils/qg.py echecs`.
- Relance : bouton du QG → POST `/api/boite` avec `{"type": "relance", "id": "<id de la tâche>"}` (ou `python3 outils/qg.py relancer <id>`). `qg.py boite` le verse au journal (ligne `relance`, `relances` = compteur) ; au-delà de 2 relances par tâche, message clair à Lucas, rien n'est relancé.
  **Depuis le 2026-12-05 (malo-limite-relance-1205)** : une tâche confiée avec une consigne retourne TOUT DE SUITE « en attente » dans la pile de l'agent (même consigne, modèle, chantier), sans attendre Max ; la ligne `relance` (`directe: true`, `rid`) prévient quand même Max pour que le duo cherche la cause (il ne relance rien). Sans consigne : Max la reconfie, comme avant. Une relance mangée par la limite de l'abonnement est marquée `perdue` et ne compte pas dans les 2. Avant, la relance passait par Max, qui butait lui-même sur la limite et ne repartait qu'au message suivant de Lucas.
- **Limite de l'abonnement Claude (2026-12-05)** : `local.py` lit la fin des sorties d'un lancement raté (textes réels « You've hit your … limit · resets 9:30pm (Europe/Brussels) ») ; une ligne pour Lucas (`de: qg`, `auto`, `pourquoi: « plus de crédits, retour vers HH:MM »`) une fois par limite ; plus rien ne part (Max, piles, reprise) jusqu'à l'heure + 1 min, puis tout repart seul. Tâche coupée : remise en attente en tête de pile (5 fois de suite au plus). Heure illisible : `jusqua: null`, nouvel essai toutes les 30 min. Contrat Malo/Sam : `limite: {jusqua: ISO|null, vu: ISO}` (ou null) dans `/api/etat` et `/entreprise/etat.json` servi en local ; gardée dans `entreprise/.limite.json` (non versionné). Prévenir AVANT : impossible proprement (pas de moyen documenté depuis `claude -p`). Détail : `livrables/technique/2026-12-05-limite-relance/notes.md`.
  - Écran (Sam, 2026-12-05) : bandeau rouge sous la barre « Plus de crédits : ça revient vers HH:MM » (« demain vers », ou « l'heure du retour n'est pas connue » si `jusqua: null`), caché dès que l'heure est passée ; lu dans `etat.json` et `/api/etat`. Bouton Relancer (Échecs) : « Remise en file » ou « Attend le retour des crédits ».
- **Garder sa place au rafraîchissement** (demande de Lucas, 2026-12-05) : le QG garde dans l'onglet du navigateur (sessionStorage `adsmove-qg-place`) l'onglet, le panneau ouvert (profil + son sous-onglet, conversation, pôle), phase du Plan, filtres des Tâches, note du Cerveau, sous-partie des E-mails, défilements et tout ce qui est tapé (agents, barre de Max, réponses). Remis une fois au chargement ; élément disparu = bureau ; aucun champ ne prend le focus sur téléphone ; la caméra 3D n'est pas touchée ; un geste de Lucas arrête la remise en place. Banc : `livrables/technique/2026-12-05-place-bandeau/banc.py`.
  - **Aussi dans un nouvel onglet** (demande de Lucas, 2026-12-05) : le lancement du QG ouvre un nouvel onglet, qui avant repartait de zéro. Le QG garde donc en plus une copie dans le navigateur (`adsmove-qg-place-d`, datée). Au démarrage : la copie de l'onglet d'abord ; sinon cette copie si elle a moins d'1 h ; plus vieille ou abîmée = ignorée (bureau). Seul l'onglet que Lucas regarde l'écrit (un vieil onglet caché ne l'écrase pas). Un texte envoyé n'y revient jamais : à l'envoi on retire le texte de la copie et on garde seulement son empreinte (pas le texte) 1 h pour le filtrer. Jamais de clé ni d'adresse e-mail dedans. Le même filtre s'applique à la copie de l'onglet, et une réponse grisée (envoi en cours) n'est jamais gardée (correctif Léo, 2026-12-05). Banc : `livrables/technique/2026-12-05-place-nouvel-onglet/banc.py` (30/30).
- **Supprimer un échec (2026-12-06, supprimer-echecs-0612a)** : bouton « Supprimer » à côté de « Relancer » (toujours là, même après 2 relances), double appui (le 1er arme le bouton 4 s : « Sûr ? Supprimer »). Envoie `{"type": "retirer", "id"}` à la boîte ; la ligne disparaît tout de suite à l'écran (`retirees` dans qg.js). Serveur : `retirer()` de `qg.py` (ou `python3 outils/qg.py retirer <id>`) revérifie que le dernier état est bloqué/raté (sinon refus + message à Lucas), puis ajoute une ligne `tache` « annulé » (`confie_par: lucas`, `retiree: true`, `pourquoi: retirée par Lucas`) au nom de l'agent. Rien n'est effacé du journal. Plus de trace réclamée dans le cerveau (`_retirees()` dans `erreurs_sans_trace`, décision d'Axel). Piles et reprise ne la reprennent pas (« annulé » est clos). Bancs : `livrables/technique/2026-12-06-supprimer-echecs/`.
- Protocole de Max : duo du pôle de l'agent → cause → Lucas (action précise) ou agent (remarque, formation dans sa fiche) → tâche relancée. Voir [[organisation]].
- `version_qg` dans `etat.json` : empreinte (sha1 tronqué, 10 car.) de `qg/*.js`, `*.css`, `*.html` seulement. En ligne, le QG compare avec celle de son chargement. **En local** (2026-12-04, Léo) : `/api/etat` calcule l'empreinte EN DIRECT (`version_qg()` de `local.py`, même calcul, refait seulement si un fichier change) ; la référence est l'empreinte de la première réponse de `/api/etat` au chargement : l'icône apparaît quelques secondes après un changement de code, sans « construire ». Un ancien `local.py` (sans la clé) → repli sur `etat.json`. Clic sur l'icône : brouillon à Max et brouillons des conversations gardés (sessionStorage `adsmove-qg-brouillons`) puis rechargement. Changer `local.py` (ou `qg.py`, `courriers.py`) : il se relance tout seul (voir « Relance après mise à jour »).

Voir : [[organisation]]

## Accès des agents sur le Mac (décision de Lucas, 2026-12-04 : « tous les agents ont accès à tout, tests compris »)
- `outils/local.py` lance Claude avec `--permission-mode acceptEdits`, `--allowedTools` large (Read, Write, Edit, Glob, Grep, Task, Agent, Bash, WebFetch) et `--disallowedTools` (garde-fous). `.claude/settings.json` porte les mêmes règles. Jamais `bypassPermissions`.
- Interdit : `rm -r/-rf`, `sudo`, `brew`, `pip` (sauf `~/.adsmove-tests/bin/pip`), tout `git push` et `git -C`, `git reset --hard`, `git clean`, lecture de `.env*` et `~/.ssh`, modification de `.github/workflows/`. Le push GitHub = `publier.sh`, lancé par `local.py` seul.
- Syntaxe : une règle `Write(...)` est ignorée (seul `Edit(chemin)` couvre toute écriture). Les règles du fichier ne s'appliquent que si le dossier est « de confiance » (Lucas l'a déjà accepté dans VS Code).
- Tests : `~/.adsmove-tests/bin/python outils/tester_qg.py` (Playwright). `tester_qg.py` s'y relance seul si `import playwright` échoue (corrigé le 2026-12-04 : il compare `sys.prefix`, car le python du venv a le même chemin réel que celui de Homebrew et la relance ne se faisait jamais). Ne teste que l'interface par-dessus la 3D (onglets, menu Ville, profil, coches Envoyé / Transmis / Vu des conversations Sam et Max avec des lignes de test datées 2099 ajoutées à la copie ; 3D figée après chargement), environ 30 s ; dans le cloud : `pip install playwright==<version du Playwright Node>` et `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`.
- Vérifié (cloud) : `claude -p` accepte les options ; `rm -rf` et `git push` refusés, `python3` autorisé ; ligne de commande exacte contrôlée avec un faux `claude`.

## Messages, « Vu » et nouvelle version sur clic (réparé par Max, 2026-12-04, sur accord de Lucas)
Ce que Lucas voyait : messages qui disparaissent après rechargement, agent qui ne répond pas pendant un autre travail, minuteur figé, écran noir, « Envoyé ✓ » pâle qui ne changeait jamais.
- **Causes** : le message ne vivait que dans `entreprise/boite/` tant que Max n'avait pas fini son travail en cours ; un seul Max à la fois ; `etat.json` pouvait être lu à moitié écrit ; le code du QG modifié par un agent arrivait en direct, même à moitié fait ; la marque `en_attente` restait pour toujours dans le journal.
- **Message** : versé dans le journal dès l'envoi (`qg.verser`), avec `a_traiter`. Il survit à tout rechargement.
- **Max** : un seul à la fois depuis la décision « piles » (plus bas). Chacun réserve ses messages (`pris`, variable `QG_PRISE`) ; `qg.py boite` ne liste que les siens et pose `vu` ; `qg.py traite` ne ferme que les siens. Un Max qui échoue rend ses messages ; pas de relance en boucle.
- **Accusé** sous chaque message de Lucas : « Envoyé » (pas encore lu) → « Transmis » (Max l'a lu, l'agent pas encore) → « Vu » en bleu (Max, ou l'agent a écrit depuis).
- **Journal** : un seul écrivain à la fois (verrou), fichiers remplacés d'un coup (jamais à moitié écrits).
- **Code du QG** : le mode local sert une copie (`entreprise/.qg-servi/`, hors dépôt). L'icône verte ne s'allume que quand c'est fini (fichiers calmes 30 s, plus de tâche Technique en cours ou plus aucun Max). Clic = tout appliqué d'un coup, l'historique reste. Écran noir après le clic : retour automatique à l'ancienne version en 25 s (`qg/garde.js`) et message à Axel.
- **Durées** de l'onglet Tâches : redessinées toutes les 30 s.
- **Aux agents** : ne plus dire « recharge la page » mais « clique sur l'icône verte en haut quand elle s'allume ». Relancer `bash lancer.sh` applique aussi la dernière version.
- **Limite connue** : « Vu » pour un agent = il a écrit quelque chose depuis que Max a lu ; ce n'est pas une preuve qu'il a lu ce message précis s'il travaillait déjà sur autre chose.
- **Testé dans le cloud** avec un faux Claude (envoi, rechargement, 2 Max en parallèle, clic, version cassée) ; pas encore sur le Mac.

## Piles de tâches par agent (décision de Lucas, 2026-12-04)
- **Max confie et redevient libre** : il lance le duo (court), puis met le travail dans la pile de l'agent (`qg.py confier --a <agent> --id … --texte … --consigne … [--modele …]`). Il n'attend jamais la fin d'un travail.
- **Un agent = une tâche à la fois** : ses tâches « en attente » se font une par une, la plus ancienne d'abord (`outils/local.py`, un lancement `claude -p --agent` par tâche). Jamais d'annulation, jamais deux modifications en même temps par le même agent. Des agents différents travaillent en même temps (4 au plus).
- **Fin de tâche** : le QG réveille Max (ligne « Fin de tâche ») pour la suite éventuelle (relecture, autre agent). C'est son seul rôle après avoir confié.
- **Tâches** dans le QG : « En cours » puis « En attente » (avec le rang dans la pile).
- L'icône verte de nouvelle version attend que la Technique ait vraiment fini (voir « Flèches de nouvelle version : seulement quand tout est prêt »).
- Secours en ligne (GitHub) : pas de piles, Max lance les agents lui-même comme avant.
- **Jamais deux agents sur les mêmes fichiers** (Lucas, 2026-12-04) : chaque tâche a un chantier (`--zone qg`, `site`, `application`, `outils`… ; par défaut tout le pôle de l'agent). Deux tâches du même chantier passent l'une après l'autre, même pour deux agents différents ; des chantiers différents avancent en même temps. Une tâche qui va ensemble ne se coupe pas en deux.
- **Un seul Max à la fois** : ce que Lucas écrit pendant qu'il est occupé est lu à son retour, juste après. Dans le chat, un petit signe animé dit ce qu'il fait (« Max parle avec le pôle Technique », `qg.py statut "…"`), puis disparaît.
- Limite connue : le chantier est déclaré par Max ; s'il se trompe de chantier, rien ne le rattrape. Sans chantier déclaré, le pôle entier sert de garde-fou.

## Mélange de versions du 2026-12-04 (réparé par Max)
- **Cause** : corrections faites dans le cloud en même temps que Sam sur le Mac ; la sauvegarde du Mac a gardé ses morceaux de `qg/qg.js`, `qg.css`, `index.html` et jeté les miens.
- **Icône de nouvelle version** (voulu par Lucas) : en local, une seule règle, celle du serveur. Une fois allumée, elle reste fixe (flèches qui tournent) jusqu'au clic ; le clic demande d'abord au serveur de servir le nouveau code, puis recharge. Les brouillons de Lucas sont gardés (ajout de Sam conservé).
- **Lancement** : `lancer.sh` rattrape GitHub avant de démarrer le programme (sinon il fallait lancer deux fois).
- **Piles** : l'état d'une tâche se lit par date, pas par ordre du fichier (une fusion GitHub peut mélanger les lignes).
- Tâches en attente annulées car déjà faites ici : sam-double-coche, sam-pastille-attente, malo-relance-apres-maj.
- **À faire par la Technique** : la règle « le Mac gagne » de la sauvegarde peut encore écraser un travail fait ailleurs ; tant que c'est le cas, personne ne touche `qg/` depuis le cloud pendant qu'un agent y travaille sur le Mac.

## Flèches de nouvelle version : seulement quand tout est prêt (règle de Lucas, 2026-12-05)
- **Pourquoi** : Lucas a cliqué sur les flèches avant la fin du travail (« je dois pouvoir cliquer dessus quand tout est bon »). L'ancien `or not (maxs or travailleurs)` les allumait malgré une tâche Technique ouverte ; un trou existait entre la fin d'une tâche et la relecture confiée ; et le clic ne revérifiait rien.
- **Les flèches s'allument seulement si TOUT est vrai** (`etat_qg` dans `outils/local.py`) : 30 s sans modification de `qg/` ; serveur local déjà reparti sur son nouveau code ; version de `qg/` **validée** par `python3 outils/tester_qg.py` (sans erreur, ordinateur et téléphone : il écrit l'empreinte dans `entreprise/.qg-valide`, non versionné) ; aucune tâche Technique « en cours » ou « en attente » (oubliée = rien depuis 30 min : ne compte plus) ; aucun agent Technique qui tourne ni Max qui prépare du travail pour elle ; aucune ligne de la Technique au journal depuis 3 min.
- `/api/etat` donne `qg.pourquoi` : la condition qui manque (pour les agents). `/api/appliquer` revérifie tout et refuse (409) sans rien copier si ce n'est pas prêt.
- Version non validée depuis 30 min sans activité Technique : rapport à Max et Axel (jamais à Lucas), une fois par version.
- **Check-list de relecture d'un changement du QG** : lire le code ; **valider avec `python3 outils/tester_qg.py`** (sans validation, jamais de flèches) ; relancer le test si `qg/` change après.
- **Règle de parole** : personne n'écrit à Lucas « clique sur les flèches » ; au plus « tu verras les flèches quand tout sera prêt ».
- Essai : `python3 outils/essai_fleches.py` (32 cas, dont « tâche ouverte sans agent qui tourne = pas de flèches »).
- **Zone des tâches (décision du duo Axel + Léo, 2026-12-05, Malo)** : seules les tâches qui **touchent ce qui est servi à Lucas** (`qg/`, `outils/local.py`, `outils/qg.py`) bloquent les flèches.
  - La tâche le dit : `qg.py ajouter --type tache … --zone hors-qg` (ou `qg` ; à la mise en pile : `confier --zone outils,hors-qg`). **Sans zone ou zone inconnue = qg** : bloque comme avant. La dernière zone donnée pour un id gagne ; un id rouvert après « fait » repart sans zone.
  - Même logique pour « un agent Technique tourne » (croisé avec sa tâche) et la fenêtre de 3 min (seulement après une tâche qg ; ligne d'un agent sans tâche connue = qg). « Max prépare du travail » : inchangé.
  - **qg/ modifié sans tâche qg ouverte** (ni ouverte depuis) : pas de flèches, motif « qg/ a changé sans tâche QG… » (`qg_change_sans_tache`). Une tâche qg ouverte après qui reprend la version lève le blocage.
  - `hors-qg` n'est pas un chantier des piles (`zones_de` l'ignore : chantier = le pôle de l'agent).
  - Relu par Léo (2026-12-05) : 30/30 confirmé sur copie + parcours réel `confier --zone outils,hors-qg` → « en cours » sans zone (la zone suit).
    - Correctif : version **validée** mais bloquée par `qg_change_sans_tache`, Technique calme 30 min → rapport à Max et Axel (une fois par version), Max réveillé tout de suite (`distribuer`, aussi pour « version non validée »). Essai : 32 cas.
- **Écran (Sam, 2026-12-05, relu par Léo)** : les flèches suivent `s.qg.prete` dans les deux sens (allumées / éteintes, jamais pendant un clic) ; un 409 sur `/api/appliquer` éteint les flèches et affiche « Pas encore prêt : les flèches reviendront quand tout sera fini. », sans rechargement, saisie intacte.
- **Piège du contrôle sur le vrai QG** : `local.py` ne se relance que quand AUCUN Max ni agent ne tourne ; une relecture (agent) ne peut donc jamais voir le nouveau serveur pendant sa tâche. Contrôle à faire après la relance (port 4400 : `/api/etat` donne `qg.pourquoi`, `/entreprise/prive/` → 404, faux `Host` → 403).
  - Depuis 2026-12-05 (décision d'Axel, Malo) : `local.py` fait ce contrôle **tout seul** après chaque vraie relance (`controle_apres_relance`, jamais au premier lancement) et écrit une ligne rapport malo → axel (cc leo) « Après relance (version X) : hôte 403 ok/non, privé 404 ok/non, pourquoi ok/non », « ÉCHEC (…) » en tête si un point rate (Max réveillé). Rien n'est annoncé à Lucas (flèches, verrou) avant une ligne sans échec.
- Relu et validé par Léo (2026-12-05) : code serveur OK, `essai_fleches.py` 14/14, `tester_qg.py` 10/10 (version 7381152ce0 validée).
  - Pas encore vu de bout en bout : le QG de Lucas tournait encore sur l'ancien code (pas de `qg.pourquoi` dans `/api/etat`) ; à revérifier après sa relance automatique.
- **Piège du 2026-12-05 (Malo) : la relance n'arrivait jamais.** Serveur lancé à 6 h 03, encore là à 8 h 50 : une tâche en attente partait pendant que Max tournait, et Max repartait à chaque fin de tâche, donc jamais « personne ne travaille ». Lucas a cliqué les flèches : nouvel écran, ancien serveur → `/api/messagerie/jeton` en 404, onglet Messagerie caché.
  - Correction (`relancer_si_besoin`) : dès qu'un nouveau code est vu, **plus aucune nouvelle tâche ne part** (celles en cours finissent, Max répond toujours) ; relance à la fin du dernier agent ou juste après un Max ; puis les tâches en attente partent sur le nouveau code. `/api/etat` → `code: {nouveau, depuis, pourquoi}` (« attend la fin de la tâche en cours (sam) »). L'alerte « pile gelée » se tait pendant cette attente. Banc : `livrables/technique/2026-12-05-relance-entre-taches/banc.sh` (ancien code : relance après toute la chaîne ; nouveau : entre deux tâches).
  - Un ancien serveur ne se corrige pas de l'extérieur : bascule unique par `bascule.py` (même dossier) : met en pause les tâches en attente, laisse l'ancien serveur se relancer après Max, les remet telles quelles (même rang), vérifie la messagerie (nombre seulement).
  - L'onglet Messagerie redemande la liste toutes les 10 s : il apparaît seul après la relance, sans recharger.

## GitHub : qui gagne, et quand ça part (décision de Lucas, 2026-12-04)
- **Au lancement** (`bash lancer.sh`) : le Mac prend d'office la version de GitHub. Si un même passage a changé des deux côtés, GitHub gagne. Ce qui n'existe que sur le Mac est gardé. Rien n'est envoyé. Le travail du Mac d'avant est repéré par la branche locale `avant-rattrapage`.
- **Ensuite, rien ne part tout seul** : plus de sauvegarde automatique (ni au démarrage, ni chaque heure, ni après une tâche).
- **Clic sur le voyant « GitHub »** (barre du haut) : envoie le travail du Mac ; là, le Mac gagne. Le voyant est orange « à envoyer » quand le Mac a du travail que GitHub n'a pas.
- Conséquence : le secours en ligne et le cloud ne voient le travail du Mac qu'après un clic. Avant de travailler ailleurs que sur le Mac : cliquer d'abord.
- Remplace : sauvegarde automatique au démarrage et toutes les heures, « la version du Mac gagne » partout.
## Relance après mise à jour (Malo, 2026-12-04, méthode Léo)
- **Piège** : `local.py` lancé à 11:06:54, la mise à jour GitHub de démarrage (11:06:56) a ensuite changé `outils/local.py` ; Python garde en mémoire le code du lancement, donc l'ancien code (sans les piles) tournait et les tâches « en attente » ne partaient jamais (40 min). Un fichier changé sur le disque ne change rien à un programme déjà lancé.
- `lancer.sh` fait la mise à jour (`publier.sh`) AVANT de lancer Python (`QG_DEJA_A_JOUR=1` : pas de 2e sauvegarde au démarrage ; échec → `local.py` la refait comme avant). Le script est dans une fonction : bash le lit en entier, même si la mise à jour le modifie.
- `local.py` garde l'empreinte (sha1) de son code et des modules d'`outils/` chargés. Toutes les 3 s (`veille_piles`) : si elle a changé ET que personne ne travaille (aucun Max, agent, sauvegarde, requête POST ou envoi d'e-mail), il essaie le nouveau code à part (`QG_ESSAI=1`) puis se relance (`os.execve`, même terminal, même processus). À la relance : pas de copie du QG (c'est Lucas qui clique), pas de reprise, pas de sauvegarde ; aperçus rouverts au même lien.
- Nouveau code qui ne démarre pas : l'ancien continue, message à Axel, pas de nouvel essai tant que le code ne change pas encore.
- **Relu et testé par Léo** (2026-12-04, copie sans git, faux Claude) : relance quelques secondes après une modification de `local.py` ou `qg.py` sans aucune sauvegarde, même processus ; attend la fin d'un travail en cours ; code cassé → l'ancien continue + message à Axel ; code remis comme avant → pas de relance (inutile). À savoir : `lancer.sh` attend la fin de la mise à jour GitHub avant d'ouvrir le QG (pas de délai maximum, comme avant). Prend effet après UNE relance à la main (Ctrl+C puis `bash lancer.sh`), à faire quand la pile Technique est vide (Ctrl+C arrête aussi les agents en cours).
- **Piège des piles gelées** (2026-12-05, Malo, cause trouvée par Léo) : à la relance (`QG_RELANCE=1`), `local.py` ne lançait pas `reprise_apres_coupure`, seul endroit qui donnait le départ (`reprise_finie.set()`). `servir_piles` attend ce départ : plus aucune tâche « en attente » ne partait (Lucas a cru que les agents ne travaillaient pas), et plus aucune relance de code non plus. Corrigé : à la relance, `reprise_finie.set()` directement (rien à reprendre, la relance n'a lieu que quand personne ne travaille). Testé sur une copie sans git, faux Claude : ancien code relancé → 0 agent lancé ; nouveau → les tâches partent en quelques secondes. Prend effet après UNE relance à la main de `bash lancer.sh`.
- **Garde-fou** (`alerte_pile_gelee`, dans `veille_piles`) : une tâche en tête de pile qui attend depuis plus de 5 min alors que son agent, son chantier et une place sont libres → une ligne « ATTENTION » dans le terminal + un message `qg → axel` (`a_traiter`), une seule fois par tâche.

## Mac éveillé pendant le travail (oui de Lucas à q-mac-eveille, 2026-12-05 ; Malo, méthode du duo)
- Pendant qu'un Max, un agent ou une reprise après coupure travaille, `local.py` empêche la mise en veille du Mac par inactivité ; quand plus personne ne travaille, tout redevient normal.
- Comment : un seul garde partagé (`Eveille`, verrou + compteur) autour des 3 lancements de `claude -p`. De 0 à 1 travail : `caffeinate -i -w <PID du QG>` ; retour à 0 : arrêté. Deux tâches en même temps = un seul caffeinate. Une tâche qui plante relâche le garde. Avant une relance du code (`execve`), il est arrêté par sécurité.
- Jamais `-d` ni `-s` : l'écran s'éteint comme d'habitude, et rien n'est forcé « sur secteur ».
- Rien dans le cloud (pas de caffeinate) ni en mode essai (`QG_ESSAI`). QG arrêté ou planté : caffeinate s'arrête tout seul (`-w`).
- **Limites** : capot fermé, le Mac dort quand même (sauf écran externe branché) ; sur batterie, le Mac reste éveillé donc la batterie descend plus vite, et macOS peut quand même le mettre en veille quand la batterie est presque vide. Le menu Pomme > Suspendre, lui, marche toujours.
- Preuve (2026-12-05, copie sans git, port 14431, faux Claude) : `pmset -g assertions` montre « PreventUserIdleSystemSleep » par caffeinate pendant le travail, plus rien après. Bancs : `livrables/technique/2026-12-05-mac-eveille/` (garde 15/15, serveur réel B1-B4).
- Prend effet quand le QG du Mac se relance sur le nouveau code (relance toute seule entre deux tâches).
- **Vérifié sur le vrai QG** (Léo, 2026-12-05, pendant sa tâche leo-relit-mac-eveille-1205) : `caffeinate -i -w <PID du QG>` lancé à la même seconde que l'agent, vu par `pmset` (« on behalf of » le QG). Banc garde rejoué sur copie : 15/15.

## Fond des panneaux : plein (demande de Lucas, 2026-12-04, fait par Max)
- Panneaux (Plan, Tâches, Cerveau, Messages, E-mails, profil, fiche de pôle) et menu Ville : fond plein `var(--plein)`, plus aucune transparence ; on ne voit plus la ville à travers.
- L'en-tête, la barre du bas et les notifications gardent leur léger flou.
- Voyant « à envoyer » (corrigé le 2026-12-04) : il s'allumait à tort juste après le lancement, parce que le fichier d'état est refabriqué à chaque fois. Il compare maintenant le vrai contenu avec GitHub, sans ce fichier.
- Pour Lucas, deux gestes seulement : `bash lancer.sh` = récupérer GitHub ; clic sur le voyant « GitHub » = envoyer le travail du Mac.

## Cases du plan : une minute pour annuler (demande de Lucas, 2026-12-04, fait par Max)
- Lucas avait coché par erreur des cases « À toi maintenant » (Identité) sans pouvoir revenir en arrière. Les 6 cases ont été remises à « pas fait ».
- Maintenant : un clic sur une case lance un chrono de 60 s (« Annuler · 59 s ») à côté de « Toi ». Recliquer annule, rien n'est parti. À la fin du chrono seulement, la case est validée et l'équipe prévenue. Pareil pour décocher.
- Si la page est rechargée pendant le chrono, la case n'est pas validée.
- La dernière coche fait foi **par date** (et non par ordre du fichier), côté QG et côté `construire`.
- Voyant GitHub, texte clarifié (2026-12-04) : Lucas lisait « à envoyer » comme « ta mise à jour n'a pas marché ». Le voyant dit maintenant « GitHub · envoyer mon travail ↑ » (orange : le Mac a du travail en plus, c'est normal dès qu'on a écrit un message) ou « GitHub · à jour ».
  - Relu par Léo (2026-12-05) : banc 30/30 ordi + téléphone ; sur le vrai QG du Mac, e-mail reçu ouvert et brouillon ouvert remis à l'identique après rechargement (ordi + téléphone). Reste mineur : frappe de moins de 0,7 s dans un brouillon avant F5 non enregistrée.

## Plein écran des sections (demande de Lucas, 2026-12-06 ; fait par Sam, relu par Léo le 06/12)
- E-mails, Messages et Plan s'ouvrent en plein écran (le Plan reste à faire valider par Lucas) ; Cerveau, Tâches, Profil, Bureau gardent leur taille.
- Ordinateur : une bande de ville 3D vivante (environ un quart) reste à gauche, recadrée sur le point choisi ; la 3D ne se dessine que sur cette bande. Téléphone : tout l'écran sous la barre du haut.
- Se ferme à la croix ou avec Échap. Détails : `livrables/technique/2026-12-06-plein-ecran/note.md`.
- Relu par Léo (2026-12-06) : banc Sam 59/59 ; sur le vrai QG (vrais e-mails, nouveau code) 27/27 ordi + téléphone ; 3D environ 3,6 fois moins de points dessinés. Restes mineurs : ciel coupé net à droite de la bande ; Messages rouvre sur la 1re discussion non lue (le texte en cours reste gardé sous l'autre).
