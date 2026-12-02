# À compléter sur le site

## Informations de l'entreprise (un seul fichier)

Tout se remplit dans `outils/entreprise.json`, puis `python3 outils/construire.py`.
Une valeur vide s'affiche « X » sur le site (pied de page, Mentions légales, Vie privée).

- Nom de l'entreprise, forme juridique, adresse du siège
- Numéro d'entreprise (BCE) et numéro de TVA (obligatoires sur le site d'une entreprise belge)
- E-mail et téléphone de contact ; e-mail pour les questions de données (sinon l'e-mail de contact est repris)
- Durées de conservation : demande de campagne sans suite ; inscription conducteur sans campagne
- Hébergeur du site et outil qui reçoit les formulaires
- Adresse d'envoi des formulaires (`adresse_envoi_formulaires`, en https) : elle est ajoutée aux règles de sécurité des pages.
  Il faut aussi la mettre dans `site/config.js`.

Dès que l'e-mail est rempli, l'outil crée aussi `/.well-known/security.txt` (adresse pour signaler une faille).

## Parties communes

Le haut de page, le bloc final et le pied de page sont fabriqués par `outils/construire.py` pour toutes les pages.
Pour changer un lien ou un texte du pied de page : modifier le modèle dans ce fichier, puis relancer.
Pour une nouvelle page : l'ajouter dans `PAGES` (ou la fabriquer comme les pages de texte), puis relancer.

## Sécurité déjà en place

- Règles de sécurité dans chaque page : seul le code et les fichiers du site peuvent s'exécuter ou se charger.
- Aucune connexion à un service extérieur (polices hébergées sur le site, plus de Google Fonts).
- Formulaires : champ piège et délai minimum contre les robots, longueur des champs limitée, aucune clé dans le code.
- Page « introuvable » aux couleurs du site.

## À faire au lancement (hors code)

- Hébergement définitif : ajouter les en-têtes de sécurité côté serveur (interdiction d'afficher le site dans un cadre, HTTPS forcé).
- Compte GitHub, boîte e-mail et outil des formulaires : double vérification à la connexion activée.
- Retirer `noindex` et `robots.txt` (Disallow) pour que Google indexe le site.
- Conditions générales annonceurs et contrat conducteur : à rédiger avant la première campagne (prix, paiement, annulation, assurance, pose et retrait).
- Registre des traitements : fait, voir plus bas (compléter les « X »).
- Faire relire Mentions légales et Vie privée par un juriste ou le comptable.

## Registre des traitements (RGPD) — document interne, ne pas publier

- Version à jour (privée, épinglée dans Claude) : https://claude.ai/artifact/PZe7tuNhYPcQN14K3jKbyv
- Copie PDF de sauvegarde : Google Drive, dossier « adsmove — Juridique et RGPD »
- À montrer uniquement si l'Autorité de protection des données le demande. Après chaque mise à jour, refaire une copie PDF datée dans ce dossier.

## Application (site/application/)

Deux accès : annonceur et conducteur. Démo sans serveur : comptes, montants et dates fictifs.
- À décider : règles et montants des missions conducteur (montants en « X » ; seuil de 1 000 km, Gare du Midi et marché de Noël = exemples de démo).
  Minimum garanti et maximum affichés : 75 et 150 € (fourchette Medium validée sur le site).
- Activités contre les gains : visuels dessinés (site/application/img/activites/), à remplacer par les visuels des partenaires ; offres génériques sans marque (parc d'attractions, cinéma…), valeurs « X » ; à remplacer par les vrais partenaires une fois signés.
- Code de parrainage (ex. SAM-4821) : à demander au conducteur lors de l'appel d'inscription.
- Bon d'activité et bilan de campagne : modèles PDF d'exemple dans site/application/docs/ (données fictives).
- Anciennes campagnes de l'annonceur et montants payés : exemples de démo (« X € »).
- Pour la mise en service réelle : un serveur pour les comptes (création par adsmove, envoi du code par e-mail,
  mots de passe), le stockage des relevés et des photos du compteur, et la mise à jour de la page Vie privée.
- En pause (fichiers v3.html, app-v3.js, app-v3.css) : choix de campagne, candidature, réservation du créneau, contrat.
