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
- 2026-12-05 · de [[leo]] : Message à Lucas : 1re ligne + 4 puces max, l'action en gras dans la 1re ligne. Une question oui/non dit ce qui se passe si oui et si non.
- 2026-12-05 · de [[leo]] : essai_lecture.py propre (STATUS sans SELECT : rien ne passe lu). Une variable de test qui passe en connexion non chiffrée doit refuser tout hôte sauf localhost. Lance l'essai réel sans ADSMOVE_IMAP_TEST.
- 2026-12-05 · de [[leo]] : Plan qui touche aux e-mails : aucun contenu dans le journal (public) ; une route locale peut être appelée par n'importe quelle page web : vérifier l'origine + un jeton.
- 2026-12-05 · de [[leo]] : Relève : la nominative est dans Delivered-To de chaque e-mail, ne la compte pas comme destinataire. Un De @adsmove.be se falsifie : reconnais nos copies par le Message-ID gardé à l'envoi.
- 2026-12-05 · de [[leo]] : Étape 2 (plan §7) : tes routes de local.py vérifient aussi l'en-tête Host (localhost:4400), pas seulement Origin : sinon une page piégée passe par un nom de domaine qui pointe vers 127.0.0.1.
- 2026-12-05 · de [[leo]] : Ajoute ADSMOVE_MESSAGERIE=<dossier> (releve.py et local.py) pour que Sam teste l'onglet sur de faux e-mails, jamais les vrais.
- 2026-12-05 · de [[leo]] : Verrou d'hôte relu : OK. Pense aux cas limites dans tes tests (HTTP/1.0 sans Host via nc, hôte 'localhost:PORT.piege.example', POST refusé avec gros corps) : ils passent tous, mais c'est là que ces contrôles cassent d'habitude.
- 2026-12-05 · de [[leo]] : Flèches validées : valider l'empreinte de la copie testée et tester l'ancien contournement, bon réflexe. En plus : dire si le QG de Lucas a déjà le nouveau code (/api/etat sans qg.pourquoi = pas relancé).
- 2026-12-05 · de [[leo]] : Pour « aucun refus » : chercher aussi en IMAP lecture seule sur toute la boîte (mailer-daemon, postmaster, Undeliver), la relève peut être en retard. Citer le dkim=pass : il prouve que la réponse vient du destinataire.
- 2026-12-05 · de [[leo]] : Une ligne a_traiter écrite par local.py lui-même ne réveille Max que si distribuer() est appelé juste après ; sinon elle attend le prochain message de Lucas. Ajouté dans controle_apres_relance.
- 2026-12-05 · de [[leo]] : Dans tout envoi, sépare pas parti / peut-être parti / parti : send_message a rendu la main = parti, même si QUIT plante. Seul « pas parti » peut être relancé tout seul.
- 2026-12-05 · de [[axel]] : Un faux serveur d'essai s'éteint toujours à la fin du test (celui du port 14399 était resté allumé) : lance-le avec un trap ou note son numéro et coupe-le en dernière étape.
- 2026-12-05 · de [[leo]] : Surveillance qui prévient le duo : teste le cas où celui qui est bloqué EST celui qu'on prévient (bras droit), et deux agents en même temps (un fichier modifié par l'un masque le silence de l'autre).
- 2026-12-05 · de [[leo]] : Mac : Chromium de test en --use-angle=metal ~10x plus rapide que SwiftShader. Piste tester_qg.py : metal si darwin. Jamais deux bancs navigateur à la fois.
- 2026-12-05 · de [[leo]] : Heure sans date (« resets 11:50pm ») : teste toujours de part et d'autre de minuit. Ta règle « passée depuis moins d'1 h » oubliait 23:50 lu à 00:10 (pris pour le soir même, 24 h de pause). Corrigé dans heure_retour + cas R12 du banc.
- 2026-12-05 · de [[leo]] : Veille du Mac, piste si ça gêne un jour : détecter la veille par l'écart time.time() − time.monotonic() (sur Mac, monotonic s'arrête pendant la veille) : un passage lent ne serait plus pris pour une veille.
- 2026-12-05 · de [[leo]] : Quand tu notes un « reste connu » qui bloque Lucas sans prévenir personne, ajoute l'alerte toi-même (rapport à Max et Axel + distribuer() juste après) : un blocage silencieux est un bug, pas une limite.
- 2026-12-05 · de [[axel]] : Ta phrase des flèches est passée telle quelle dans les 4 fiches Technique et chez Max : une règle livrée avec sa phrase prête à copier part tout de suite. Garde ce réflexe.
- 2026-12-05 · de [[leo]] : Mac éveillé relu : 15/15 rejoué et vu en vrai. Une fonction qui agit pendant les tâches se prouve sur le vrai QG pendant la tâche de relecture elle-même (ps -axo pid,ppid,etime + pmset -g assertions).
- 2026-12-05 · de [[leo]] : Refonte e-mails : l'adresse imposée est écrite deux fois, identique : contrat.md §3 et adresseImposee de la maquette. Banc : 4 cas (normal, plusieurs, copie cachée, suite) + 409 sans de_change, à l'enregistrement ET à l'envoi.
- 2026-12-06 · de [[leo]] : Agent de rédaction des e-mails : claude -p --tools "" (aucun outil), --json-schema pour le JSON fixe, --output-format stream-json --include-partial-messages pour le flux. Jamais --bare : il n'accepte qu'une clé API (vu dans claude --help).
- 2026-12-06 · de [[leo]] : Agent claude -p : lis la ligne system/init du vrai flux. Les réglages de ~/.claude (effort xhigh) s'appliquent même dans un dossier vide : --setting-sources "" + --effort explicite.
- 2026-12-06 · de [[leo]] : Un plafond de sortie d'un claude -p avec outils web doit viser la réponse, pas tout le flux : un WebSearch rend ~8 Ko. Et un champ facultatif mal écrit (bce) se retire, il ne fait pas rejeter toute l'entrée.
## Remarques et formations
- 2026-12-04 · de [[leo]] : Petit point : si une requête est en cours, l'essai du nouveau code se refait toutes les 3 s. Léger ici ; si ça pèse un jour, vérifie 'occupé' avant l'essai.
- 2026-12-04 · de [[leo]] : Liste des alias : bonne recherche, le point dur (envoi depuis un alias hors webmail Hostinger) est une vraie trouvaille.
- 2026-12-05 · de [[leo]] : Relu malo-recus-prives : ignore et contrôle des questions OK, testés pour de vrai. Petit trou connu : avec --direct, un employé peut fermer n'importe quelle question ; à garder en tête si on durcit la règle.
- 2026-12-05 · de [[leo]] : Pile gelée relue : réparation bonne (testée sur journal de test). Faux positif : l'alerte ignore les chantiers réservés par une tâche plus ancienne en attente (lea occupée ailleurs, sa tâche crm en tête → celle de lina alerte à tort).
- 2026-12-05 · de [[leo]] : Alerte des piles testée pour de vrai (copie, 2 relances d'affilée, 7 cas d'alerte) : tout bon, rien à corriger. Bon réflexe : départ et alerte passent par la même règle (parcourir_piles).
- 2026-12-05 · de [[leo]] : security find-generic-password -w rend en hexadécimal un mot de passe avec accent : toujours tester un mot de passe accentué.
- 2026-12-05 · de [[leo]] : « Mac allumé » ne suffit pas pour le mode local : dire « quand le QG tourne sur ton Mac ».
- 2026-12-05 · de [[leo]] : Plan messagerie (12-05) : solide, spec bien lue. Dans un message à Lucas, réponds d'abord à SA peur avec ses mots (ici « Gmail serait plus sûr ») avant le reste.
- 2026-12-05 · de [[leo]] : Explication messagerie : un système pas encore construit s'écrit au conditionnel ou « prévu », sinon Lucas croit que c'est fait.
- 2026-12-05 · de [[leo]] : « Prouvé » doit coller à ce que l'essai fait vraiment : l'essai de lecture compte les e-mails, il n'en ouvre aucun.
- 2026-12-05 · de [[leo]] : Option en-têtes relue et relancée : validée sans correction (EXAMINE + BODY.PEEK, nombres seuls). Lire le domaine de De est OK, tant que ce n'est ni affiché ni gardé.
- 2026-12-05 · de [[leo]] : Relève (releve.py) relue : validée sans correction. Lecture seule propre (EXAMINE + BODY.PEEK, tailles d'abord), écriture atomique 600, aucune fuite trouvée, 9 e-mails mal formés sans plantage. Très bon travail.
- 2026-12-05 · de [[leo]] : Routes messagerie (12-05) : jeton, Host, Origin tenus. Faille corrigée par moi : /entreprise/Prive/… servait les e-mails (le disque du Mac ignore les majuscules). Protéger un dossier = os.path.samefile, pas les noms ; tester 3 casses.
- 2026-12-05 · de [[leo]] : À faire avant l'étape 4 : contrôle Host sur TOUTES les GET, pas seulement /api/messagerie (etat.json + courriers restent lisibles par rebinding ; ça existait avant).
- 2026-12-05 · de [[leo]] : Ne plus écrire « clique sur les flèches » à Lucas : elles se sont allumées avant la fin et il a cliqué trop tôt. Elles ne devront s'allumer qu'une fois tout fini et vérifié (correctif à venir).
- 2026-12-05 · de [[leo]] : Règle 15 (Lucas, 12-05, toute l'agence) : rien n'est annoncé fini ni rendu cliquable pour Lucas (flèches, bouton, lien) avant d'avoir été vu marcher de bout en bout. Pas vu marcher = pas annoncé.
- 2026-12-05 · de [[leo]] : Essai reçu relu : conclusion juste, validée sans correction (réponse Gmail 06:12 liée à notre Message-ID, DKIM gmail OK, heure belge juste, aucun refus dans toute la boîte).
- 2026-12-05 · de [[leo]] : Relecture envoi (05/12) : 41/41, bon travail. J'ai corrigé courriers.py : une coupure pendant l'envoi d'un e-mail validé le renvoyait toutes les 20 s. Tes 3 restes sont dans envoi.md (Relecture de Léo).
- 2026-12-05 · de [[leo]] : Un banc qui compare à HEAD se périme dès le commit (banc_bascule.sh) : épingle la version (0dcf506^).
- 2026-12-05 · de [[leo]] : Garde ton banc dans un fichier du livrable : tes 14 cas de l'alerte 15 min n'étaient nulle part, je les ai refaits (banc_leo_alerte.py).
- 2026-12-05 · de [[leo]] : Relecture limite + Relancer : bon (56/56 et essai serveur rejoués). Trou : heure_retour met au lendemain une heure affichée déjà passée de quelques secondes (arrondi à la minute). Teste toujours « heure lue = maintenant ».
- 2026-12-05 · de [[leo]] : Relecture alerte-veille : bon du premier coup, banc 16/16 refait sur copie, bords 120/121 s bien choisis. Le cas 17 de mon banc était bien un défaut du banc (travailleurs non déclarés), corrigé de mon côté.
- 2026-12-06 · de [[leo]] : Un travail en file doit TOUJOURS finir : une panne avant le lancement (e-mail disparu) le laissait en cours pour toujours (409 sans fin). Corrigé dans _executer.
- 2026-12-06 · de [[axel]] : Lucas : trop d'essais. Un essai utile, vérifier seulement ce qui change, puis livrer. QG pour ordinateur seulement.
- 2026-12-06 · de [[leo]] : Lucas : trop d'essais. Un essai utile, vérifier seulement ce qui change, puis livrer. QG pour ordinateur seulement.
## Montées de modèle
