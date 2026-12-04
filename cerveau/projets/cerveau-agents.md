---
tags: agents, memoire, qg, outils, technique
resume: Cahier des charges du cerveau personnel des agents (dossier, 6 notes, cerveaux dans etat.json, migration, sécurité, « rien ne se perd »).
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
  "alertes": ["erreurs.md : 46 lignes (max 40)"],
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
- Note > 40 lignes : garder les points les plus récents, ajouter `- Plus ancien : [[journal-<nom>]]` (le texte est déjà dans la copie).
- Texte jamais modifié ni coupé à la migration. Idempotent (renvoi déjà là → on passe). `--essai` : affiche sans écrire. Tester sur une copie du dépôt.

## 5. `outils/transmettre.py` (Malo)
`python3 outils/transmettre.py --de leo --a sam --genre astuce|remarque|modele --texte "…"` → ajoute `- AAAA-MM-JJ · de [[leo]] : …` dans la bonne section de `cerveau/agents/sam/recus.md`.
Refuse si `--de` n'est ni manager ni bras droit du pôle de `--a` (Max : seulement `remarque`), si le texte échoue au contrôle RGPD (§7), ou si la note dépasse 40 lignes (dire d'archiver).

## 6. Alertes de `qg.py construire` (Malo ; affichées en `ATTENTION`, jamais bloquantes)
Note perso > 40 lignes · point > 280 caractères · lien cassé · en-tête sans `tags:`/`resume:` · section exacte manquante · contrôle RGPD (§7) · « Rien ne se perd » (§8).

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
