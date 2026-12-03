# État des lieux de l'identité adsmove

Iris, 3 décembre 2026. Tout ce qui suit a été vérifié dans le dépôt (fichiers ouverts, SVG affichés).

## En une phrase

La marque a un logo vectoriel propre et un site cohérent, mais **rien pour vendre en dehors du site** :
pas de document à envoyer à un prospect, pas de maquette « votre marque sur une voiture », pas de charte à jour,
pas de vraie photo, pas de coordonnées. Priorité n°1 : **le kit de vente annonceur**.

---

## 1. Ce qui existe

### Logo (vectoriel, utilisable)

| Fichier | Contenu | Remarque |
|---|---|---|
| `site/img/logo/adsmove.svg` | Logo horizontal : picto + mot « adsmove » | Version utilisée sur le site (barre, pied de page). Lettres déjà vectorisées (ce n'est plus une police). |
| `site/img/logo/picto.svg` | Picto seul (forme anguleuse en « toits / M ») | Sert de favicon du site et de l'application. |
| `site/img/logo/typo.svg` | Mot « adsmove » seul | Pas utilisé sur le site aujourd'hui. |
| `site/img/logo/adsmove-ov.svg` · `typo-ov.svg` | Variante : le « o » et le « v » de move fusionnés | Prévue dans le site (`data-ov="oui"`) mais désactivée partout (`data-ov="non"`). Choix à trancher. |
| `site/application/img/logo.svg` · `picto.svg` | Copies identiques des fichiers du site | — |
| `lancement/img/logo.svg` | Copie identique du logo | — |

Constats :
- Les SVG viennent d'Illustrator en français (calques « Calque_1 », « Calque_2 ») : un fichier source `.ai` a donc existé quelque part.
  **Il n'est pas indispensable** : les SVG contiennent déjà les tracés exacts, on peut en tirer PDF, PNG et fichiers d'impression.
- Couleur dans les fichiers : `#0E0E0E`, alors que la charte dit `#0B0B0D`. Sans effet sur le site (le logo y est coloré par le code), mais à aligner dans le kit.
- Il n'existe **que** du SVG : aucun PNG, PDF, version blanche en fichier, icône d'application, favicon PNG/ICO, ni icône iPhone (`apple-touch-icon`).

### Couleurs et polices (en place sur le site et l'application)

- Noir `#0B0B0D`, blanc cassé `#F4F4F2`, gris `#A2A2A8` ; cartes `#141417`, lignes `#2A2A31` (`site/site.css`, `site/application/app.css`).
- Titres : Inter Tight ExtraBold en capitales ; texte : Inter. Fichiers web seulement : `site/fonts/*.woff2` + `site/fonts/polices.css`.
  Polices gratuites (licence libre OFL) : les versions bureau (pour Figma, Canva, PDF) se téléchargent sans achat.
- Toujours en mode nuit (fond noir).

### Images

- Site : `site/img/` (hero, formats Classique/Medium/Complet, villes, partage `partage.jpg` 1200×630 pour les aperçus de liens).
- Application : `site/application/img/` (voitures, affiches de démonstration, activités dessinées).
- **Toutes créées par IA**, sans client réel (mention déjà présente dans le pied de page du site).
- Bases de voitures blanches détourées, réutilisables pour des maquettes : `assets/golf_white.webp` + `assets/golf_mask.webp` (2292×836),
  `assets/r5_white.webp` + `r5_mask.webp`, `shared/img/car_base.webp` (1800×616), `shared/img/v2_template.webp` (zones à habiller).

### Site et application

- Site : `site/` (accueil, conducteur, demande de campagne, mentions légales, vie privée). Contact affiché : « X ».
- Application : `site/application/` (démo annonceur + conducteur), modèles PDF d'exemple dans `site/application/docs/`.

### Recherches passées (historique, à ne pas réutiliser telles quelles)

| Dossier | Contenu | Statut |
|---|---|---|
| `da-adsmove/` | « Identité visuelle v1 » du 8 nov. : picto rond « lecture », Archivo + Anton, accent jaune `#FFE100`, règles, gabarits | **Périmée** : le logo, le picto et les polices ont changé depuis. Bonne base pour la structure d'une charte (zones de protection, tailles minimales, mockups). |
| `da-logos-adsmove/` | 6 pistes de logo (chevron, arc, voie, roue, point, monogramme) | Exploration, aucune retenue. |
| `da-typos-adsmove/`, `da-intertight/` | Essais de mot (empilé, une ligne, Inter Tight vs Syne) | Ont mené au logo actuel. |
| `da-logo/`, `premium-v2/`, `directions/` | Recherches sous l'ancien nom provisoire « roam » | Archives. |
| `da-nom/` | Recherche de nom (4ᵉ tour) | Archives ; `da-adsmove/` note adsmove.be et .fr libres au 8 nov. |
| `moodboard/` | Références de Lucas et analyse | Archives utiles pour l'esprit. |
| `shared/favicon.svg` | Ancien favicon jaune et noir | Plus utilisé par le site. |

---

## 2. Ce qui manque

Classé par effet sur la vente.

| Manque | Pourquoi ça bloque | Qui peut le faire |
|---|---|---|
| **Maquette « votre marque sur une voiture »** prête à personnaliser par prospect | Sans références ni photos réelles, c'est la seule preuve qu'on peut montrer à un annonceur, et c'est ce qui fait répondre. | Équipe (Iris + Nino) |
| **Plaquette annonceur** (PDF court à joindre ou à laisser après un rendez-vous) | Les e-mails de prospection de Hugo n'ont rien à joindre ; le site ne suffit pas en rendez-vous. | Équipe (Iris, textes repris du site) |
| **Coordonnées** (domaine, e-mail, téléphone) | Tout document commercial et le site affichent « X ». | **Lucas seul** |
| **Spécifications du poseur / imprimeur** | On promet « maquette validée avant impression » et des prix de pose : il faut savoir quel fichier il attend. | **Lucas seul** |
| **Kit logo** (PNG, PDF, blanc, noir, picto, favicon, icône appli) | Nécessaire pour la plaquette, LinkedIn, la signature, les stickers. | Équipe (Iris, depuis les SVG) |
| **Charte courte à jour** (1 page) | La v1 (`da-adsmove/`) contredit le site : risque de mélange. | Équipe (Iris) |
| **Signature e-mail** | Chaque e-mail de prospection est une vitrine. | Équipe (Iris) |
| **Modèle de devis aux couleurs** | Après le premier « oui », il faut un devis propre vite. | Équipe (Iris pour la mise en forme, Paul pour le contenu) |
| **Page LinkedIn + compte Instagram** | Un prospect vérifie qui on est. Création = action externe. | **Lucas** crée ; Nino prépare tout le contenu |
| **Une vraie photo** | Tous les visuels sont IA : un vrai cliché rassure. | **Lucas** (photos) ; équipe fait le montage |
| Cartes de visite, sticker vitrine | Utiles plus tard ; impression = achat. | Équipe (fichiers) quand Lucas veut |

---

## 3. Priorité n°1 : le kit de vente annonceur

**Quoi** : (a) un gabarit de maquette où l'on dépose le logo d'un prospect sur une voiture (formats Classique, Medium, Complet),
et (b) une plaquette PDF de 4 à 6 pages, aux couleurs du site.

**Pourquoi c'est le n°1** : adsmove n'a ni client, ni conducteur, ni photo réelle. Le site explique l'offre, mais
ce qui convainc un commerçant, c'est **voir sa propre marque sur une voiture**. Une maquette personnalisée jointe au premier
e-mail, c'est un argument que personne d'autre ne lui envoie. Et ça se fait sans rien acheter : les bases de voitures existent déjà
dans le dépôt (`assets/golf_white.webp` + masque). Mention obligatoire : « Simulation, image de démonstration ».

Le kit logo et la charte courte passent juste avant, parce que la plaquette en a besoin (une demi-journée).

---

## 4. Plan

| Étape | Quoi | Qui | Dépend de |
|---|---|---|---|
| 1 | Kit logo depuis les SVG : noir, blanc, picto ; PNG transparents (512, 1024, 2048 px), PDF vectoriel ; couleur alignée sur `#0B0B0D` ; favicon PNG 32 px, icône iPhone 180 px, icône appli 512 px. | Iris | Choix « o » ou « ov » (question 5) |
| 2 | Charte courte v2 (1 page) : logo, zone de protection, couleurs, polices, à éviter. Remplace `da-adsmove/` comme référence. | Iris | Étape 1 |
| 3 | Gabarit de maquette prospect : 3 vues (profil, arrière, 3/4) × 3 formats, à partir des bases existantes ; mode d'emploi pour personnaliser en 15 min. | Iris (gabarit) + Nino (production des maquettes par prospect) | Étape 1 ; specs du poseur pour les cotes exactes (sinon « indicatif ») |
| 4 | Plaquette annonceur PDF : offre, 3 formats, prix indicatifs validés, méthode, suivi sans GPS, contact. Textes repris du site, rien d'inventé. | Iris | Coordonnées (question 1) |
| 5 | Signature e-mail + modèle de devis aux couleurs. | Iris (forme), Paul (contenu du devis) | Coordonnées |
| 6 | Site : favicon PNG + icône iPhone, coordonnées réelles via `outils/entreprise.json`, variante de logo choisie. | Tom | Étapes 1, question 1 et 5 |
| 7 | Application : même icône (512 px) et même logo. Rien d'urgent tant qu'elle n'est pas en service. | Zoé | Étape 1 |
| 8 | Réseaux : photo de profil (picto), bannière LinkedIn, texte « À propos », 6 premiers posts prêts à publier (sans faux client, mention IA). Lucas publie. | Nino | Étape 1 ; comptes créés par Lucas (question 7) |
| 9 | Maquettes des deux contacts chauds en premier. | Nino, validé par Iris | Étape 3 ; noms des entreprises (question 8) |

À faire passer par Max : Tom (étape 6), Zoé (étape 7), Nino (étapes 8 et 9), Paul (contenu du devis, étape 5).
Hugo doit savoir que la plaquette et les maquettes arrivent, pour les joindre aux premiers e-mails.

---

## 5. Fichiers et réponses à demander à Lucas

Uniquement ce que lui seul peut fournir. Tout le reste, l'équipe le crée.

| # | Quoi | À quoi ça sert | Format |
|---|---|---|---|
| 1 | Coordonnées à afficher : domaine, e-mail de contact, téléphone pro | Plaquette, signature, devis, site (aujourd'hui « X ») | Texte (ou remplir `outils/entreprise.json`) |
| 2 | Le nom de ton poseur / imprimeur et ce qu'il attend comme fichier (ou : « je n'en ai pas encore ») | Gabarits aux bonnes cotes, fichiers d'impression sans retouche, promesse « maquette validée » tenable | Son cahier des charges en PDF, ou son e-mail tel quel |
| 3 | Photos d'une vraie voiture (la tienne ou d'un proche), 4 côtés + 3/4 avant | Première maquette adsmove sur une vraie voiture : preuve concrète, sans IA | JPG du téléphone, taille originale, plein jour, voiture entière ; on floute la plaque |
| 4 | Une photo de toi (portrait) | LinkedIn et plaquette : un vrai visage derrière une agence sans références | JPG ≥ 2000 px, fond simple. **Pas dans le dépôt public** (Drive), RGPD |

Questions sans fichier : choix de la variante de logo, existence du `.ai`, création des comptes réseaux, nom des deux contacts chauds
(voir la liste numérotée dans le rapport à Max).
