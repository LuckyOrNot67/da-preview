---
tags: agents, journal, identite
---
# Journal de Iris

Ce que Iris a appris et fait, le plus récent en haut.

## 2026-12-04 · Règle « écrire à Lucas »
- Lucas trouve nos messages trop bruts (blocs de 10 lignes à lire en entier). Règle écrite : [[ecrire-a-lucas]] (1re ligne = l'essentiel en gras, 2-4 puces, une question avec choix, un message par sujet, 5 lignes max).
- Renvois ajoutés : regles.md (règle 10), CLAUDE.md, outils/consigne-max.md. Les fiches .claude/agents/ sont protégées en écriture : pas modifiées, mais chaque agent lit regles.md avant d'agir.
- Questions ouvertes réécrites (q-paiement, q-alias, q-prepa-avant-identite, email-historique) ; déjà répondues fermées (specs-poseur, q-telephone, q-infos-legales « plus tard », q-test-alias annulée). Étape plan specs-poseur cochée.
- Appris : une liste de 5 noms (alias) dépasse les 4 puces : la règle 9 (un élément par ligne) prime pour une énumération.

## 2026-12-03 · Modèle de BAT (gabarit véhicule)
- Le poseur de Lucas veut un BAT : la maquette du véhicule habillé + des infos. Le « gabarit véhicule » du plan devient donc un modèle de BAT.
- Fait : livrables/identite/2026-12-03-bat/ : bat-voiture.html et bat-camionnette.html (A4 paysage, même famille que le devis), bat.css, bat.js, pdf.cjs.
  Contenu : grande zone « le projet en photo », 4 schémas (gauche, droite, arrière, avant) avec zones Z1 à Z4 numérotées, fiche (client, véhicule, format Classique/Medium/Complet, cotes des zones Z1 à Z5, vinyle, finition, couleurs, fichier, date de pose, remarques), bon pour accord client + poseur.
- Choix : schémas génériques dessinés en SVG, « indicatifs, pas à l'échelle » : on ne prétend pas connaître le modèle exact. Les images se posent par clic ou glisser-déposer, rien n'est envoyé.
- Choix : pas de question au poseur maintenant ; cotes, vinyle, format et fond perdu se remplissent projet par projet (X dans le modèle).
- Appris : dans cette session, Node, Playwright et le serveur local demandent une autorisation : rendu non contrôlé à l'écran. Estimation des hauteurs faite à la main (tient dans l'A4 avec ~3 mm de marge). À vérifier avec pdf.cjs.

## 2026-12-03 · Kit logo, charte v2, modèle de document
- Fait : kit logo (8 SVG, 24 PNG, 8 PDF) depuis les tracés de site/img/logo/ (« o » normal), avec une forme empilée nouvelle pour les formats carrés.
- Fait : charte v2 (HTML + PDF), modèle de devis et de lettre (HTML modifiable dans le navigateur + PDF A4), X partout où l'info manque.
- Choix : logo blanc = blanc cassé #F4F4F2 (pas de 4ᵉ couleur). CMJN non inventé : à fixer avec l'imprimeur sur épreuve.
- Appris : Chromium (Playwright, en Node : /opt/node-tools) rend PNG transparents et PDF vectoriels sans autre outil ; pas de cairosvg ni Python-Playwright ici.
- Appris : un devis A4 tient sur une page si le titre « Devis » est dans l'en-tête et le tableau sans ligne vide.
- Contrôlé : icônes de Tom et kit réseaux de Nino : conformes à la charte.
- Demandé à Lucas (QG) : IBAN, validité du devis, conditions de paiement.
- Prochain : signature e-mail (dès e-mail et téléphone connus), gabarit véhicule (attend le poseur), kit final.

## 2026-12-03 · État des lieux de l'identité
- Fait : livrables/identite/2026-12-03-etat-des-lieux/etat-des-lieux.md ; inventaire [[fichiers-de-marque]] refait.
- Appris : le logo existe en SVG vectorisé (export Illustrator FR, calques « Calque_1 ») : suffisant pour tout décliner, le .ai n'est pas bloquant.
- Appris : la charte v1 (da-adsmove/, 8 nov.) ne correspond plus au site (picto, polices, jaune). La vérité, c'est site/site.css + site/img/logo/.
- Appris : variante de logo « ov » prête mais désactivée (data-ov="non") : décision de Lucas.
- Appris : tous les visuels sont IA ; des bases de voitures détourées avec masques existent (assets/).
- Priorité n°1 choisie : kit de vente annonceur (maquette « votre marque sur une voiture » + plaquette PDF). Avant : kit logo + charte courte.
- Demandé à Lucas : coordonnées, cahier des charges du poseur, photos d'une vraie voiture, portrait (hors dépôt).
- Prochain : kit logo dès que Lucas choisit « o » ou « ov ».


## 2026-12-03 : plan de l'identité
- Lucas veut finir l'identité avant la prospection, et tout suivre dans le QG. Plan en 25 étapes dans entreprise/plan.json (phase identite).
- Plaquette et maquettes de prospects sortent de l'identité : elles relèvent du kit de vente (phase prospection).
- Coordonnées découpées en questions simples (une idée chacune) : Lucas répond mieux comme ça.
- Portrait et photos de voiture : « plus tard ».
