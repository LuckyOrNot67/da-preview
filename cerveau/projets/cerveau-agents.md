---
tags: agents, memoire, qg, outils, technique
resume: Cahier des charges du cerveau personnel des agents (dossier, 6 notes, cerveaux dans etat.json, migration, sécurité, « rien ne se perd », mémoire sans plafond, savoir partagé, qg.py chercher).
---
# Cerveau personnel des agents · cahier des charges

Décision de Lucas : [[decisions-2026-12]] (2026-12-04, nuit). Plan validé par [[axel]], conception [[leo]] (étape a).
Gabarit des notes : [[fiche-agent]]. À coder : [[malo]] (scripts), [[sam]] (QG). Règles d'usage : Léo (étape suivante).

## 1. Fichiers
- `cerveau/agents/<nom>/` × 17 agents (16 de `.claude/agents/` + `max`) : `moi.md`, `facons.md`, `erreurs.md`, `outils.md`, `recus.md`, `journal.md`.
- `cerveau/agents/<nom>.md` devient un **renvoi** (en-tête `renvoi: cerveau/agents/<nom>/`) : les liens `[[leo]]` et l'index restent valides.
- `cerveau/agents/journal-<nom>.md` = **archive** de l'agent (existe pour hugo, iris, nino, sam ; créée sinon). Rien n'est supprimé.
- Manager et bras droit d'un pôle : lus dans `.claude/agents/*.md` (`manager: oui`, `bras_droit: oui`, `pole:`). Max : pas d'équipe.

## 2. Piège des noms (obligatoire)
`notes()` (qg.py) et `index_cerveau.py` identifient une note par son **nom de fichier** : 17 `moi.md` se marcheraient dessus.
- `notes()` et `construire_index()` **ignorent** tout fichier sous `cerveau/agents/<dossier>/` (test : `len(rel.parts) >= 3 and rel.parts[0] == "agents"`).
- Les notes perso n'existent que dans `etat.json > cerveaux`. Lien vers une note perso : `[[<nom>/<note>]]` (forme chemin, comprise par Obsidian).
- Malo : `grep -n rglob outils/*.py` avant de livrer ; `fiche()` lit le dossier s'il existe, sinon l'ancien `<nom>.md` (transition sans casse).

## 3. `etat.json > cerveaux` (léger : ~1,5 Ko par agent, ~25 Ko en tout)
Le texte complet **n'est pas inclus** : `notes[].t` pèse déjà ~270 Ko sur ~520 Ko. Le QG le charge **à la demande** avec `lireTexte(chemin)` (qg.js l. 48 : marche en local, en ligne sans clé et avec clé), mis en cache par `empreinte`.
```json
"cerveaux": { "leo": {
  "empreinte": "3f9a1c2e", "maj": "2026-12-04", "lignes": 182,
  "equipe": { "manager": "axel", "brasDroit": "leo" },
  "dernierRecu": { "de": "axel", "date": "2026-12-04", "texte": "Simuler le mode local avec page.route…" },
  "versGlobal": ["qg.md", "organisation.md", "ecrire-a-lucas.md"],
  "alertes": ["erreurs.md : ligne datée disparue (2026-12-04 « message à Lucas avec jargon… »)"],
  "notes": [ {
    "f": "erreurs.md", "chemin": "cerveau/agents/leo/erreurs.md", "titre": "Léo · Mes erreurs",
    "resume": "Toutes les erreurs de Léo et ce qu'il ne refait plus.", "tags": ["agents", "leo", "erreurs"],
    "lignes": 31, "points": 14, "maj": "2026-12-04",
    "derniers": ["2026-12-04 : message à Lucas avec jargon et durées inventées…"],
    "liens": [ {"vers": "axel", "type": "agent"}, {"vers": "leo/facons.md", "type": "perso"},
               {"vers": "ecrire-a-lucas.md", "type": "note"} ],
    "casses": [] } ] } }
```
- `empreinte` : sha1[:8] des 6 fichiers (signature de rafraîchissement + cache du texte). `maj` : date datée la plus récente des 6 notes (pas la date du fichier : un clone git la change).
- `lignes` : total ; `points` : lignes `- ` ; `derniers` : 2 dernières lignes datées (160 car. max, `[[x]]` → `x`, sans `**` ni backticks).
- `dernierRecu` : dernière ligne de `recus.md` au format `- AAAA-MM-JJ · de [[qui]] : astuce` (null sinon).
- `liens.type` : `note` (note globale existante, `f` comme `notes[].f`), `perso` (`<nom>/<note>.md`), `agent` (id connu). Cible introuvable → `casses`.
- `versGlobal` : les 5 notes globales les plus citées par les 6 notes (« ce vers quoi il réfléchit » : le mini-graphe de Sam part de là).
- Inchangés pour le profil actuel : `agents[i].memoire`, `prefere`, `resume`, remplis depuis le dossier (table ci-dessous).

## 4. Découpage de l'ancienne fiche (script `outils/migrer_cerveaux.py`, Malo)
Titre `##` reconnu par son début, en minuscules (même logique que `SECTIONS` de qg.py) :

| Ancien titre | Note | Section | `memoire` |
|---|---|---|---|
| ligne sous le `#` (Modèle habituel…) | moi | Qui je suis | — |
| ce que je fais | moi | Ce que je fais | fais |
| mes points forts, spécialités | moi | Mes points forts | forts |
| mes outils | outils | Mes outils | outils |
| mes notes préférées | outils | Mes notes préférées | prefere |
| mon organisation | facons | Comment j'agis | organisation |
| ce que j'ai appris, savoir-faire appris, appris… | facons | Ce que j'ai appris | appris |
| mes erreurs, erreurs à ne plus refaire, ce qu'il/elle fait moins bien | erreurs | Mes erreurs | erreurs |
| mes 3 dernières tâches | journal | 3 plus récentes (par date) → Mes 3 dernières tâches ; le reste → Journal | taches |
| autre titre (ex. `## 2026-12-03 · Règle du bureau`) | journal | À trier (titre gardé en `- `) | — |

- Sections neuves vides (titre seul) : Ma valeur, Là où j'ai besoin d'aide, J'aime / n'aime pas, Comment je réfléchis / réagis / j'exécute, Erreurs qui reviennent, Commandes qui marchent, Pièges des outils, tout `recus.md`.
- Avant d'écrire : **copie intégrale** de l'ancienne fiche en bas de `journal-<nom>.md` (`## Ancienne fiche (copie du AAAA-MM-JJ)`).
- (Migration du 2026-12-04, historique) Note > 40 lignes : points les plus récents gardés + `- Plus ancien : [[journal-<nom>]]`. **Plus de plafond depuis le §11** : ne plus couper ainsi.
- Texte jamais modifié ni coupé à la migration. Idempotent (renvoi déjà là → on passe). `--essai` : affiche sans écrire. Tester sur une copie du dépôt.

## 5. `outils/transmettre.py` (Malo)
`python3 outils/transmettre.py --de leo --a sam --genre astuce|remarque|modele --texte "…"` → ajoute `- AAAA-MM-JJ · de [[leo]] : …` dans la bonne section de `cerveau/agents/sam/recus.md`.
Refuse si `--de` n'est ni manager ni bras droit du pôle de `--a` (Max : seulement `remarque`), ou si le texte échoue au contrôle RGPD (§7). Plus de refus « note à 40 lignes » (§11). Texte > 240 caractères (pour que la ligne entière, date et « de [[…]] » compris, reste sous 280) : refusé avec « envoie-le en deux transmissions » (présentation, rien n'est perdu).

## 6. Alertes de `qg.py construire` (Malo ; affichées en `ATTENTION`, jamais bloquantes)
Lien cassé · en-tête sans `tags:`/`resume:` · section exacte manquante · contrôle RGPD (§7) · « Rien ne se perd » (§8) · ligne datée disparue d'une note (§11) · sujet `[global:…]` inconnu (§11).
Plus d'alerte « > 40 lignes » ; « point > 280 caractères » n'est plus une alerte mais un **conseil** (§11).

## 7. Sécurité
- **Dépôt public** : aucune personne (nom, e-mail, téléphone, adresse d'un prospect ou client), aucun secret. Contrôle (regex) : e-mail sauf `X@` et `prénom.nom@` ; téléphone `(\+32|0)4\d`… ; IBAN `BE\d{2}` ; jetons `ghp_`, `github_pat_`, `sk-`, `xox`, longues suites hexa/base64 (> 32 car.).
- **Global ou perso ?** Perso = ce qui concerne **l'agent** (lui, ses façons, ses erreurs, ses outils, ce qu'on lui a transmis, ses tâches). Global = faits de l'entreprise, décisions de Lucas, goûts de Lucas ([[lucas]]), notes de projet, méthode utile à 2 agents ou plus. Une décision ne se recopie jamais dans un cerveau perso : on met le lien.
- Un agent n'écrit que dans **son** dossier ; `recus.md` d'un autre seulement via `transmettre.py` (manager/bras droit).

## 8. Rien ne se perd (demande de Lucas, 2026-12-04)
Constat : l'audit a retrouvé 6 décisions et 7 erreurs jamais rangées. Règle vérifiable : **chaque parole de Lucas a une trace « rangé » dans le journal, sinon alerte.**
- **Nouveau type de journal `range`** (Malo, `TYPES` de qg.py) : `python3 outils/qg.py ajouter --type range --de <agent> --reponse_a <date du message> --notes "cerveau/decisions.md,cerveau/agents/sam/erreurs.md" --texte "décision rangée"`.
  Rien à ranger (simple question) : `--notes rien --texte "<pourquoi>"`.
- **À ranger** : toute ligne `de == "lucas"` de type `message`, `reponse`, `fichier`, postérieure au **départ du contrôle** (constante `DEPART_RANGE` = date de mise en service ; l'avant est couvert par l'audit du 2026-12-04). Range : le destinataire (`a`), son manager ou bras droit, ou Max.
- **Contrôle automatique** dans `construire` : une ligne `range` avec `reponse_a` = la date du message ; chaque note citée existe **et** contient une ligne datée ≥ jour du message (sinon : « rangé sans trace »). Sans `range` après **60 min** → `etat.json > nonRanges`.
- **Erreurs** : chaque tâche de `echecs()` et chaque `relance` exige, dans les 60 min, une ligne contenant l'id de la tâche (`- AAAA-MM-JJ [t-id] : …`) dans `cerveau/agents/<agent>/erreurs.md` ou `recus.md` (Remarques). Sinon → `erreursSansTrace`.
```json
"nonRanges": [ {"date": "2026-12-05T09:12:00+01:00", "a": "sam", "texte": "Le micro coupe…(80 car.)", "depuis_min": 75} ],
"erreursSansTrace": [ {"id": "t-sam-positions", "agent": "sam", "depuis_min": 130} ]
```
- **QG (Sam)** : compteur discret « À ranger » (Tâches et profil de l'agent concerné), une ligne par élément ; Max le voit à chaque réveil et réveille le duo du pôle.
- **Chat cloud (hors QG)** : Max journalise lui-même chaque message de Lucas, avant toute autre action : `python3 outils/qg.py ajouter --type message --de lucas --a max --texte "(chat cloud) …"` (déjà fait le 2026-12-04 à 07:31). Même contrôle ensuite. Option plus sûre, à faire valider par Lucas (réglage `.claude/settings.json`) : un crochet `UserPromptSubmit` qui le fait seul, désactivé en mode local (local.py journalise déjà). Attention : ce texte part dans le dépôt public, comme les messages du QG.

## 9. Répartition
- [[malo]] (Sonnet) : `migrer_cerveaux.py`, `transmettre.py`, `cerveaux` + `fiche()` sur dossier + exclusions §2 dans qg.py/index_cerveau.py, alertes §6, type `range` + `nonRanges` + `erreursSansTrace`, script du crochet (sans l'installer).
- [[sam]] (Sonnet) : onglet « Cerveau » du profil (6 cartes, `derniers`, `dernierRecu`, texte chargé à la demande, mini-graphe depuis `liens` + `versGlobal`), compteur « À ranger », sur un faux jeu de données au format §3 et §8.
- [[leo]] : règles (relire avant, nourrir après, transmission, montée de modèle, rangement) ; relit et teste les deux lots.

## 10. Contrat « À ranger + reprise » (Léo, 2026-12-05 ; décision Axel : option B)
- **`etat.json > aRanger`** (liste détaillée ; remplace `nonRanges` et `erreursSansTrace`, ou les fusionne) : `{"id","type","agent","texte","depuis_min","oubliee","action"}`.
  `type` = `message` (parole de Lucas sans ligne `range`) | `echec` (tâche en échec sans trace dans `erreurs.md`/`recus.md`) | `range_sans_trace` (ligne `range` dont les notes citées n'ont pas de ligne datée). `texte` ≤ 80 car., sans secret. `id` = date du message ou id de la tâche.
  `oubliee` = vrai si aucun agent n'est « en cours » (même test que le compteur du QG, hors Max) ET l'élément n'est pas rangé ; `action` = `"ranger"` si `oubliee`, sinon `null`.
- **Bouton « Ranger maintenant »** (visible seulement si `oubliee`) : POST `/api/boite` avec `{"type":"ranger","id":"<id de l'élément>"}` → fichier `entreprise/boite/<horodatage>-ranger.json`, comme `relance`.
- **`qg.py boite`** : verse une ligne de journal `{"type":"message","de":"qg","a":"<agent concerné>","texte":"(à ranger) <id> : range cette info ou dis pourquoi rien à ranger","reponse_a":"<id>"}` ; si `aRanger` ne contient plus l'id, il ignore (déjà rangé). Max est réveillé (`claude -p`) et fait ranger par l'agent concerné.
- **Reprise (`local.py`, une fois au démarrage, avant d'ouvrir le QG)** : candidates = tâches dont le dernier état est `en cours`, `de` ∉ {max, lucas}, hors discussions duo (id commençant par `duo-` ou tâche du manager/bras droit en avis), date < 24 h ; **3 au plus**, **une par une** (la suivante part quand l'agent précédent a fini) ; l'état est **relu juste avant chaque lancement** (déjà `fait`/`annulé` → on saute).
- **Ligne de journal `relance`** : `{"date","type":"relance","de":"local","a":"<agent>","id":"<id de la tâche>","texte":"reprise après coupure","reprise":true}` ; si une `relance` `reprise:true` existe déjà pour cet id → pas de 2e reprise : la tâche passe en `raté` (`--etat raté`, texte « coupée deux fois »), ce qui alimente `aRanger` (type `echec`).
- **Consigne envoyée à l'agent** : « La session a été coupée. Relis `git diff`, `git status` et les fichiers de la tâche <id>, continue là où c'est resté **sans refaire** ce qui est fait. Aucun envoi ni publication sans l'accord de Lucas. Ferme la tâche (`--etat fait`) ou, si tu ne peux pas, `--etat bloqué` avec la raison. »
- **QG** : une tâche reprise (ligne `relance` avec `reprise:true`) affiche un petit libellé « repris » à côté de son état (optionnel, aucun autre changement). Malo : `qg.py`, `local.py`, `etat.json`. Sam : bouton et libellé.

## 11. Mémoire sans plafond et savoir partagé (Léo, 2026-12-04 ; décision Axel, suite à [[decisions-2026-12]] « le cerveau s'enrichit, il ne s'efface jamais »)

### 11.0 Contrat pour Malo (scripts) et Sam (QG) : codez en parallèle à partir d'ici
**A. Tag dans une ligne de cerveau perso.** `[global:<sujet>]`, juste après la date (et après un éventuel `[t-id]`) :
`- 2026-12-04 [global:playwright] : keyboard.type ~1,6 s par touche en swiftshader : utiliser insertText.`
`- 2026-12-04 [t-sam-x] [global:tests] [global:qg] : …` (plusieurs tags permis).
- Regex : `\[global:([a-z0-9][a-z0-9-]*)\]`. `sujet` = un thème de [[index]] (minuscules, sans accent, tirets). Sujet absent de l'index → alerte `ATTENTION` « cerveau de <nom> · <note>.md : sujet global inconnu : <sujet> (prends un thème de l'index, ou ajoute-le aux tags d'une note globale) », la ligne est quand même reprise.
- Lu dans les 6 notes de `cerveau/agents/<nom>/` seulement (pas dans les notes globales, ni `journal-<nom>.md`). Une ligne taguée garde ses sous-points (lignes suivantes qui commencent par `  - `).
- Le contrôle RGPD (§7) s'applique comme pour toute ligne perso.

**B. Note générée `cerveau/savoir-des-agents.md`** (écrite par `qg.py construire`, seulement si le contenu change ; jamais éditée à la main) :
```
---
tags: savoir, agents, <sujets utilisés, triés, séparés par ", ">
resume: Savoir des agents utile à tous (lignes [global:…] de leurs cerveaux), par sujet. Note générée, ne pas éditer.
---
# Savoir des agents
Note générée par `python3 outils/qg.py construire` à partir des lignes `[global:<sujet>]` des cerveaux perso. Corriger la ligne d'origine, jamais ici.
Chercher partout : `python3 outils/qg.py chercher <mots>`.

## <sujet>
- 2026-12-04 · [[sam]] · [[sam/outils|outils]] : keyboard.type ~1,6 s par touche en swiftshader : utiliser insertText.
  - <sous-point recopié tel quel>
```
- Sujets en ordre alphabétique ; dans un sujet : date la plus récente d'abord, puis nom d'agent, puis ordre dans la note. Ligne sans date : `- (sans date) · …`, en dernier.
- Texte = ligne d'origine **entière**, sans la date, sans les tags `[global:…]` ni `[t-id]` (aucune coupure). Une ligne à 2 tags apparaît sous les 2 sujets.
- `tags:` de la note générée = `savoir, agents` + les sujets **déjà thèmes d'une vraie note globale** (Léo, 2026-12-04, bug « [global:tests] ») : sinon la note générée rendrait connu n'importe quel sujet et l'alerte « sujet inconnu » se contredirait. Un sujet inconnu garde sa section `## <sujet>` et son alerte ; pour le rendre connu, l'ajouter aux `tags:` d'une note globale qui en parle.
- Aucune ligne taguée : un seul paragraphe `Aucune ligne [global:…] pour l'instant.` après l'intro (pas de `##`), et `tags: savoir, agents`.
- Elle est une note globale comme les autres (index, `notes[]` avec `t`, liens `[[<nom>/<note>|…]]` valides). Exclue de : la recherche `chercher` (doublon), le contrôle « ligne datée disparue », et elle ne compte pas comme trace d'un `range` (§8) : citée **avec** une vraie note, elle est simplement ignorée ; citée **seule**, alerte « rangé sans trace » (« note générée seule : cite la note d'origine »).

**C. Commande `python3 outils/qg.py chercher <mot> [<mot>…] [--agent <nom>] [--max 30] [--json]`**
- Cherche dans **tout** `cerveau/` : notes globales, 6 notes de chaque agent, archives (`journal-<nom>.md`, `decisions/`). Exclus : `index.md`, `savoir-des-agents.md`.
- Une ligne trouvée = elle contient **tous** les mots (minuscules, accents ignorés, mot ≥ 2 lettres). `--agent sam` : seulement `cerveau/agents/sam/` et `journal-sam.md`.
- Ordre : 1. lignes taguées `[global:…]` ; 2. autres lignes des cerveaux perso ; 3. notes globales ; 4. archives. Dans chaque groupe : date la plus récente d'abord (lignes sans date après), puis chemin, puis n° de ligne.
- Sortie texte (une ligne par résultat, texte coupé à 200 caractères avec `…`, `**` et backticks retirés) :
```
cerveau/agents/sam/outils.md:14 · sam · 2026-12-04 · keyboard.type ~1,6 s par touche en swiftshader : utiliser insertText.
cerveau/qg.md:40 · global · Le QG lit entreprise/etat.json…
-- 2 résultats (2 affichés). Rien d'utile ? Demande à ton bras droit et ton manager (via Max).
```
  `qui` = nom de l'agent, `global` (note globale) ou `archive`. Rien trouvé : `Rien trouvé pour « <mots> » dans le cerveau. Demande à ton bras droit et ton manager (via Max).`, code de sortie **1** ; sinon code **0**.
- `--json` : `[{"chemin","ligne","qui","groupe":"global-tag|perso|global|archive","date":"AAAA-MM-JJ"|null,"texte"}]` (texte non coupé), même ordre ; pour les tests.
- Lecture seule : n'écrit rien, ne reconstruit rien.

**D. `etat.json` (Malo écrit, Sam lit ; faux jeu de données pour Sam dans ce format)**
- `cerveaux.<nom>.notes[]` : on **ajoute** `"datees": 14` (lignes `- AAAA-MM-JJ` en colonne 0), `"globaux": 2` (lignes taguées), `"octets": 3120`. `points` = lignes `- ` en colonne 0 (les sous-points `  - ` n'en sont pas).
- `cerveaux.<nom>.partages` : les 5 lignes taguées les plus récentes de l'agent : `[{"sujet":"playwright","f":"outils.md","date":"2026-12-04","texte":"keyboard.type…(160 car.)"}]` ; `partagesTotal` : nombre total.
- `cerveaux.<nom>.conseils` : `["facons.md : un point de 306 caractères (découper en sous-points)"]` (remplace l'alerte 280 ; **pas** dans `ATTENTION`, une ligne « Conseil » discrète dans la sortie de `construire`).
- `cerveaux.<nom>.alertes` : on **retire** « N lignes (max 40) » ; on **ajoute** « <note> : ligne datée disparue (<date> « <40 premiers car.>… ») » (point E).
- `etat.json > savoir` (nouveau, léger) : `{"chemin":"cerveau/savoir-des-agents.md","total":12,"sujets":[{"sujet":"playwright","n":3,"agents":["leo","sam"]}]}` (sujets triés par `n` décroissant).
- **« Tout voir » = comme aujourd'hui** : le texte complet d'une note perso n'est **pas** dans `etat.json` (il grossit sans plafond) ; le QG le charge à la demande avec `lireTexte(chemin)`, en cache par `empreinte`. `savoir-des-agents.md` est lu comme toute note globale (`notes[].t`).
- QG (Sam) : carte de note = `derniers` + badge `globaux` si > 0 ; bouton « Tout voir » → texte complet chargé à la demande, sous-points indentés ; bloc « Partagé avec tous » depuis `partages` ; `conseils` en petit, gris. Plus aucun affichage « max 40 ».

**E. Contrôle « ligne datée disparue » (Malo, dans `construire`)**
- Référence : la version du dernier commit (`git show HEAD:<chemin>`) ; pas de git ou fichier nouveau → pas de contrôle, sans erreur.
- Notes contrôlées : `moi`, `facons`, `erreurs`, `outils`, `recus` (le savoir) ; `journal.md` contrôlé **avec** son archive `journal-<nom>.md` (une ligne déplacée telle quelle dans l'archive est conservée).
- Une ligne datée de l'ancienne version est **conservée** si, dans la nouvelle (note, + archive pour le journal) : sa date apparaît encore **et** au moins 80 % de ses mots de 4 lettres ou plus (minuscules, sans accent) apparaissent encore. Couper en sous-points, corriger une faute, regrouper des doublons en gardant leurs dates : pas d'alerte. Supprimer : alerte.
- L'alerte disparaît quand la ligne est remise, ou après le commit (suppression voulue, ex. donnée de personne retirée pour le RGPD : le dire dans son journal).

**F. Le reste du code** : `MAX_LIGNES` (cerveaux.py) et ses usages retirés (alerte, `transmettre.py`, `migrer_cerveaux.py` ne coupe plus) ; `MAX_CAR = 280` reste pour le conseil et `transmettre.py`.
Répartition : [[malo]] A, B, C, D (côté `etat.json`), E, F ; [[sam]] D (côté QG). [[leo]] relit et teste les deux lots ; les 12 lignes trop longues se découpent ensuite (étape 3).

### 11.1 Règles (résumé ; détail pour les agents : [[organisation]] « Cerveau personnel », gabarit [[fiche-agent]])
- **Aucun plafond** de lignes par note. Un agent fort a beaucoup de mémoire.
- **280 caractères = conseil de présentation** : une idée longue se découpe en une ligne datée + sous-points `  - ` (2 espaces), **aucun mot supprimé**.
- **Seul le journal se résume** : quand `## Journal` est long, les vieilles lignes partent **telles quelles** dans `journal-<nom>.md`, puis une ligne de résumé `- AAAA-MM-JJ à AAAA-MM-JJ : <résumé> (détail : [[journal-<nom>]])`.
- **Le savoir** (`moi`, `facons`, `erreurs`, `outils`, `recus`) **n'est jamais résumé ni supprimé**. Seuls les doublons se regroupent, en gardant toutes les dates (ex. `- Annoncer sans tester (2026-12-03, 2026-12-04 ×4) → test d'abord.`).
- **Savoir utile aux autres** → tag `[global:<sujet>]` sur la ligne ; il remonte seul dans `cerveau/savoir-des-agents.md` (note générée). On ne recopie rien à la main.
- **Chercher avant de demander** : `python3 outils/qg.py chercher <mots>` fouille le cerveau global et les cerveaux de tous les agents.
