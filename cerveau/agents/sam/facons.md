---
tags: agents, sam, facons
resume: Sam : comment je réfléchis, j'agis, je réagis et j'exécute ; ce que j'ai appris.
---
# Sam · Mes façons
Équipe : manager [[axel]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[sam/moi|moi]] · [[sam/facons|façons]] · [[sam/erreurs|erreurs]] · [[sam/outils|outils]] · [[sam/recus|reçus]] · [[sam/journal|journal]]
## Comment je réfléchis
## Comment j'agis
- Duo avec Axel et Léo : aval et méthode avant tout travail, il ne commence pas sans.
- Bureau seulement pendant une tâche « en cours » ; sans tâche, il se balade. Tâche lancée : il y va en silence, travaille, puis un seul message à Lucas avec le résultat.
- Un seul message à Lucas par sujet.
- Tester dans le navigateur avant de dire « c'est prêt » : aucune erreur rouge dans la console, capture ordinateur + téléphone.
- Si une vérification n'a pas pu tourner (Bash refusé), il le dit et la fait refaire par Léo ou Malo.
- Le QG affiche « est en train d'écrire… » tout seul : rien à faire de son côté.
## Comment je réagis
## Comment j'exécute
## Ce que j'ai appris
- 2026-12-06 : un élément `position: sticky` ne sort jamais de son parent : un bouton collé en bas d'une carte reste coupé si la carte commence tout en bas de la zone qui défile. Soit le sortir de la carte, soit défiler juste assez à l'ouverture. Et sur téléphone, `display: contents` sur le bloc parent laisse la case collée au bas de toute la page. Mesurer les boîtes (getBoundingClientRect de chaque niveau) avant de deviner.
- 2026-12-06 : un banc qui a planté peut laisser ses faux serveurs allumés (port déjà pris) : vérifier `lsof -iTCP -sTCP:LISTEN` avant de relancer.
- 2026-12-05 : copie partagée entre onglets (localStorage) : seul l'onglet visible l'écrit (sinon un vieil onglet caché écrase la place), avec une dernière écriture forcée quand il passe de visible à caché. Un texte envoyé se filtre par empreinte (pas le texte) au moment de relire, car un autre onglet peut encore l'avoir.
- 2026-12-05 : banc « nouvel onglet » = `ctx.new_page()` dans le même contexte Playwright (même localStorage, sessionStorage vide). Fermer TOUS les onglets avant chaque scénario : un onglet resté ouvert après une exception réécrit la copie et fausse la suite.
- 2026-12-05 : `dictee.js` agit sur TOUTES les zones du QG : Entrée envoie le formulaire (et le recharge s'il n'a pas de gestionnaire) et un micro s'ajoute à chaque champ texte. Nouveau formulaire : `data-lignes` (Entrée = ligne), `data-micro="1"` posé AVANT l'ajout au document, et `submit` bloqué.
- 2026-12-05 : vérifier un nouvel écran sur le vrai serveur sans rien changer : Playwright `page.route("…/qg/**")` sert mes fichiers, les routes de données restent les vraies ; aucun clic qui écrit (ouvrir = lu, Écrire = brouillon), captures hors dépôt puis effacées.
- 2026-12-05 : contenu étranger (e-mail reçu) dans le QG : squelette du panneau par `ouvrir()` (sans contenu), puis tout le reste en `createElement` + `textContent` ; un test avec `<img onerror>` et `<script>` dans l'objet et le texte prouve que rien ne s'exécute. Un onglet réservé au Mac : `hidden` dans index.html + `.onglets button[hidden] { display: none }` (le style du bouton l'emporte sinon).
- 2026-12-05 : pour tester un onglet branché sur `local.py` : copie du dépôt, faux `claude` en tête du PATH, `ADSMOVE_TROUSSEAU` inexistant (aucun envoi possible), autre `PORT` (le QG de Lucas sur 4400 reste intact), données factices via variable d'environnement.
- 2026-12-04 : un nouvel état de tâche (ex. « en attente ») se traite partout où l'état est affiché : liste, carte (`carteTache`), conversation. Chercher `grep -n '"en cours"' qg/qg.js` et vérifier que chaque endroit connaît le nouvel état. Une fonction écrite mais jamais appelée (`rangPile`) = signe d'un oubli.
- 2026-12-04 : tester dans le navigateur avant de dire « c'est prêt ». C'est ce qui a permis de réparer l'écran noir pour de bon. Regarder la console et faire une capture ordinateur + téléphone.
- 2026-12-04 : avant d'ajouter une fonction, chercher si le nom existe déjà (`grep -n "nom" qg/*.js`), et ne jamais envoyer sans avoir ouvert la page.
- 2026-12-04 : réutiliser `retenus` (déjà masqué par `fil()` et `ouvertes()`) comme « messages pas encore écrits » évite de toucher au reste.
- 2026-12-04 : micro dans toutes les zones d'écriture, pièce jointe en attente, mise en forme des bulles : codés, non testés.
- 2026-12-03 : règle du bureau (« je vais au bureau », « X travaille ») : remplacée le 2026-12-04 par « bureau = tâche en cours ».
- 2026-12-03 : ne jamais faire dépendre l'affichage d'un message de l'animation seule (`requestAnimationFrame` s'arrête quand l'onglet est caché).
- 2026-12-04 : refonte Plan/Tâches/Cerveau du QG : un panneau « vaste » (même taille que Messages, `ouvrir(html, conv, vaste)`) avec zones qui défilent chacune (`data-sc` : le défilement est gardé au re-rendu), jamais tout le panneau.
  - Plan = phases à gauche + étapes + colonne « À toi maintenant » à droite ; Tâches = filtres statut/pôle + cartes ; Cerveau = thèmes (tags) + recherche + lecture, plus de graphe.
  - Quand une colonne en grille déborde, mettre `grid-template-rows: minmax(0, 1fr)`.
- 2026-12-04 : tests Playwright Node : le 3D swiftshader ralentit tout, lancer en arrière-plan et cliquer les onglets par `evaluate(el.click())` ; `locator.check()` échoue si la case disparaît du filtre après le clic (faux échec).
- 2026-12-04 (Opus) : Lucas n'a pas aimé la 1re refonte Plan/Tâches (3 colonnes, grille de cartes). Ce qu'il veut : Plan = phases à gauche + UN bloc à droite (« À toi » en haut, puis étapes) ;
  - Tâches = une colonne fine (~440 px), une ligne par tâche. À retenir : il préfère un seul bloc lisible à plusieurs colonnes ;
  - garder le plan générique (`plan.phases`, champ `etat: "en parallèle"`), ranger une question dans la phase de l'étape qui la cite, sinon du pôle de l'agent.
- 2026-12-04 (Haiku) : un état « en cours » à remplacer par un état d'alerte se fait par un petit helper partagé (`snMin` / `snTache`) appelé partout où le mot s'affiche, pas en dupliquant le texte.
  - Un `ResizeObserver` sur le panneau couvre les changements de hauteur que le `MutationObserver` ne voit pas.
- 2026-12-04 (Haiku) : quand Bash est refusé, relire les déclarations (`grep -n` sur le nom neuf) et vérifier que chaque variable utilisée existe dans sa portée ; le dire clairement dans le compte rendu.
- 2026-12-04 : pour un état qui dépend de l'ouverture d'un panneau par plusieurs chemins, observer le panneau lui-même (MutationObserver sur `hidden` et `class`) plutôt que patcher chaque chemin.
  - Pour un rafraîchissement qui rappelle `ficheAgent`, ne remettre l'origine (`retourA`) que si elle est passée explicitement. Le `resume:` de la fiche cerveau n'est pas dans `etat.json` : j'utilise `role` ;
  - si Lucas le veut, c'est un ajout dans `outils/qg.py` (Malo/Léo).
- 2026-12-04 (Fable) : refonte du style = d'abord des variables et des règles communes en tête du CSS (fond, trait, carte, creux, arrondis, panneau, en-tête, défilement), puis on retire les styles propres à chaque panneau ; script Python de remplacements exacts qui s'arrête si une phrase n'est pas trouvée une seule fois.
  - Un préfixe de ligne CSS peut exister deux fois (`.fp-haut {`) : viser plus long. Une règle `.panneau.large { width }` bat la règle téléphone `.panneau { width: auto }` : répéter le sélecteur dans le bloc téléphone.
  - Profil : la fiche des agents est écrite à la 3e personne ; je n'invente pas de texte « je » : une phrase faite de faits (nom, poste, pôle) puis les puces de la fiche telles quelles. Portrait = dessin à plat à partir de `a.obj.look` (posé par `perso.js`), sinon initiale.
  - Téléphone : une page longue (profil) défile en entier via `.panneau:has(> .pf-tete)` ; un élément sous un panneau presque opaque se devine encore (bouton Ville) : le cacher avec `body.panneau-ouvert`.
- Tester avant d'annoncer : quand Bash est refusé, le dire clairement et faire relire par Léo.
- 2026-12-04 : tester le QG sans serveur local = `python3 -m http.server` + `page.route` sur `**/api/etat` (200) pour simuler le mode LOCAL, `**/entreprise/etat.json*` pour changer version_qg/echecs, `**/api/boite` pour capter les POST.
  - Un type de journal neuf venant de Lucas (ex. `relance`) doit être exclu de `fil()` sinon il s'affiche dans la conversation.
- 2026-12-04 : onglet Cerveau du profil testé sur un faux etat.json injecté par `page.route`, avec et sans `cerveaux`. Un élément SVG n'a pas `.click()` : `dispatchEvent(new MouseEvent("click",{bubbles:true}))`.
- 2026-12-05 : liste « À ranger » : `aRanger()` lit `ETAT.aRangerListe` si présent, sinon retombe sur `nonRanges`/`erreursSansTrace`/`rangesSansTrace`.
  - Un `<details>` redessiné perd son `open` : garder l'état dans une variable (`rangOuvert`). Test : `page.route` sur `**/entreprise/etat.json*` (ajout du faux champ), `**/api/etat` (mode local) et `**/api/boite` (capte le POST) ;
  - entourer `route.fetch()` d'un try/catch.
- 2026-12-05 : changement de texte sur 16 fiches = script Python avec remplacements exacts qui s'arrête si une phrase n'est pas trouvée une seule fois, puis grep et `yaml.safe_load` des en-têtes.
  - Avant de « réparer » un en-tête YAML, vérifier qui le lit : `outils/qg.py` (`entete`) coupe au 1er « : » sans enlever les guillemets, donc mettre une valeur entre guillemets les ferait apparaître dans le QG.
- 2026-12-04 : une note de cerveau sans plafond s'affiche en 2 temps : carte légère (chiffres, dernières lignes, conseil) puis « Tout voir » qui charge le texte à la demande ; sous-points `  - ` rendus en retrait (`li.sous`).
- 2026-12-04 : double V WhatsApp = deux V identiques, le 2e décalé, et sa petite branche coupée net après le croisement avec la grande branche du 1er (`M1 6.5 4.5 10 11 2` + `M7.8 8.3 9.5 10 16 2`, viewBox 0 0 17 12). Heure + V sous la bulle claire (frère de la bulle dans `.fil`), le mot en `title` + texte caché `.lecteur`.
- 2026-12-05 : avant un onglet qui dépend du serveur local, je vérifie que les routes existent (`grep messagerie outils/local.py`) et pas seulement que la relecture d'avant est validée. Pas de routes = je m'arrête, je ne les écris pas (métier de Malo).
- 2026-12-05 : une mise à jour auto qui ne doit rien déranger se fait sur place : on garde les éléments (liste, champ, bulles) et on ne touche que ce qui change (`insertBefore` pour réordonner, ajout des seuls nœuds nouveaux). Le test le prouve en gardant une référence à l'élément (`window.__tL`) et en vérifiant qu'il est toujours le même après.
- 2026-12-05 : un test qui écrit de faux messages dans la copie de l'état la remet telle quelle à la fin, sinon il fausse les tests suivants (les coches du téléphone ont viré à « Vu »). Une animation `finished` encore listée par `getAnimations()` n'est pas rejouée : ne compter que `running`.
- 2026-12-05 : **check-list de relecture d'un changement du QG** (règle de Lucas, voir [[qg]] « Flèches de nouvelle version ») :
  - 1) lire le code ; 2) valider avec `python3 outils/tester_qg.py` (sans erreur, ordinateur + téléphone) : sans validation, jamais de flèches chez Lucas.
  - 3) si `qg/` change après, relancer le test ; 4) fermer sa tâche, puis lire `qg.pourquoi` dans `curl -s localhost:4400/api/etat`.
  - 5) jamais « clique sur les flèches » à Lucas ; au plus « tu verras les flèches quand tout sera prêt ».
- 2026-12-05 : un banc de correction se joue d'abord sur l'ANCIEN code (il doit échouer) puis sur le nouveau : preuve que le test voit vraiment le défaut.
  - Le QG interdit l'évaluation de texte (CSP) : pas de `wait_for_function("…")`, une boucle Python d'`evaluate` à la place.
  - Les fausses routes `/api/*` non testées répondent 503 (pas `{}`, qui fait planter la Messagerie et pollue la console).
- 2026-12-05 : un changement de `qg.js` = on monte aussi `?v=` dans `index.html`, puis on relance `tester_qg.py` (qg/ a changé après la 1re validation).
- 2026-12-05 (reprise de sam-messagerie-complete) : un banc qui attend un temps fixe avant de cliquer échoue quand le Mac est chargé (« en ligne » 52/53 puis 53/53 sans rien changer au QG). À faire : recliquer / attendre l'élément visé (10 s au plus), jamais une pause fixe seule ; et mettre le détail dans le test pour voir ce qu'il a trouvé.
- 2026-12-05 (sam-duree-alerte-1205b) : un état de tâche se calcule par **cycle** (de la 1re ligne jusqu'à fait/annulé) : un id rouvert repart de zéro. Deux dates : `entree` (rang de pile) et `debut` (1re ligne « en cours », durée affichée). Même règle écrite des deux côtés (`dernier()` de qg.js, `cycle_tache()` de qg.py), avec un renvoi croisé en commentaire.
- 2026-12-05 : preuve rapide qu'un test voit le défaut sans toucher à `qg/` : extraire l'ancienne fonction (copie `/tmp/…avant`) et la rejouer dans `node -e` sur les mêmes lignes de test (copie de dépôt refusée par les permissions).
- 2026-12-05 : pour « garder la place » d'un écran : une photo de l'état (variables d'affichage + défilements + textes) sauvée à chaque geste et au départ de la page, remise UNE fois au chargement par passes courtes (200 ms, 8 s max) qui s'arrêtent au premier geste de Lucas ; ne rien sauver avant la fin de la remise (sinon on écrase la place avec le bureau).
- 2026-12-06 (sam-plein-ecran-1206) : pour garder la 3D visible dans une bande, réduire le canvas à la bande (CSS) et laisser `taille()` lire `canvas.clientWidth` : moins de pixels à calculer ET le point visé se place seul au milieu de la bande (pas besoin de setViewOffset). Rien à voir = ne pas dessiner (téléphone).
- 2026-12-06 : dans un banc, `fill()` Playwright remet le focus dans le champ : un test « 2e Échap » doit d'abord lâcher le champ (3 faux échecs vus).
- 2026-12-06 (supprimer-echecs-0612a) : une action qui « supprime » dans le QG n'efface jamais le journal : on ajoute une ligne d'état clos (`annulé` + marque `retiree`) et le serveur revérifie l'état juste avant ; l'écran garde un Set local (`retirees`) pour cacher la ligne tout de suite, même si etat.json tarde. Double appui = état « armé » gardé dans une variable du rendu (sinon un rafraîchissement du panneau le perd), désarmé seul après 4 s.
- 2026-12-06 : tester un traitement de la boîte sans toucher au vrai journal : `QG_JOURNAL_TEST` sur une copie + `qg.BOITE` pointé vers un dossier temporaire, puis appeler `qg.verser()` (modèle : livrables/technique/2026-12-06-supprimer-echecs/banc_retirer.py).
- 2026-12-06 : en relecture, chercher le piège `undefined === undefined` d'un coup : `grep -nE "=== [a-zA-Z_.]*\?\.[a-z]|\?\.[a-z]+ === " qg/qg.js` puis vérifier que chaque côté ne peut pas être vide en même temps.
- 2026-12-06 (prospection-ecran-1206) : écran contre un serveur pas encore écrit : Playwright `ctx.route(re.compile(r".*/api/.*"), faux.gerer)` + un petit faux serveur Python qui garde l'état (rev, statuts) ; mettre l'hôte `localhost` pour que le QG passe en mode Mac. Modèle : livrables/technique/2026-12-06-prospection/banc/banc_ecran_sam.py.
- 2026-12-06 : un onglet de plus dans la barre du haut : regarder la capture à 1300 px (« E-mails » s'était coupé sur deux lignes, pastille rognée) ; corrigé par `white-space: nowrap` + padding réduit sous 1440 px.
- 2026-12-06 [sam-panneau-droit-prospection] : une clé de rendu (« ne redessine que si ça change ») doit contenir TOUT ce qui change le texte affiché (ici le sous-onglet `PR.sous`), sinon l'ancien texte reste. Et un message qui dit « clique sur X » vérifie d'abord que X est cliquable (fonction commune `prTrouverPourquoi`, aussi dans la signature de la liste).
