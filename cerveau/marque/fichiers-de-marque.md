---
tags: marque, identite, design, fichiers
resume: Où sont les fichiers de marque (logos, charte, modèles).
---
# Fichiers de marque

Inventaire tenu par Iris (manager Identité). Mis à jour le 3 décembre 2026 (kit logo, charte v2, modèle de document).
Détail et plan : livrables/identite/2026-12-03-etat-des-lieux/etat-des-lieux.md

## Existe

| Fichier | Format | Emplacement | Usage | État |
|---|---|---|---|---|
| Logo horizontal (picto + mot) | SVG vectorisé | site/img/logo/adsmove.svg (copies : site/application/img/logo.svg, lancement/img/logo.svg) | site, application | OK. Couleur interne #0E0E0E (charte : #0B0B0D) |
| Picto seul | SVG vectorisé | site/img/logo/picto.svg (copie : site/application/img/picto.svg) | favicon site et appli | OK |
| Mot seul | SVG vectorisé | site/img/logo/typo.svg | non utilisé | OK |
| Variante « ov » (o et v fusionnés) | SVG | site/img/logo/adsmove-ov.svg, typo-ov.svg | désactivée (data-ov="non") | abandonnée : Lucas garde le « o » normal (3 déc.) |
| Polices Inter, Inter Tight | WOFF2 (web seulement) | site/fonts/ | site, appli | OK. Versions bureau gratuites (OFL), à télécharger par l'équipe |
| Image de partage | JPG 1200×630 | site/img/partage.jpg | aperçu des liens | OK |
| Visuels site et appli | WebP | site/img/, site/application/img/ | site, appli | Tous créés par IA, aucun client réel |
| Bases de voitures détourées + masques | WebP | assets/golf_white.webp + golf_mask.webp, assets/r5_*, shared/img/car_base.webp, shared/img/v2_template.webp | base des maquettes prospects | IA, réutilisables |
| PDF d'exemple (bilan, bon) | PDF | site/application/docs/ | démo appli | données fictives |
| Kit logo : horizontal, empilé, picto, mot × noir #0B0B0D / blanc cassé #F4F4F2 | SVG (8), PNG transparent 512/1024/2048 (24), PDF vectoriel (8) | livrables/identite/2026-12-03-kit-logo/ (aperçu : index.html) | site, réseaux, documents, imprimeur | OK. Refaire : outil/fabriquer_svg.py puis outil/rendre.cjs |
| Charte v2 | HTML (+ PDF d'impression) | livrables/identite/2026-12-03-charte/index.html, charte-adsmove.pdf | référence unique : nom, logo, couleurs, polices, interdits, ton | OK. Source : modele.html → fabriquer.py |
| Modèle de document : devis, lettre | HTML modifiable + PDF A4 | livrables/identite/2026-12-03-modele-document/ (devis.html, lettre.html, modele.css, *-modele.pdf) | devis, lettres, PDF | OK, avec X : infos légales, e-mail, téléphone, IBAN, validité, paiement |
| Modèle de BAT (bon à tirer) : voiture, camionnette | HTML modifiable (A4 paysage, images par clic ou glisser-déposer) → PDF | livrables/identite/2026-12-03-bat/ (bat-voiture.html, bat-camionnette.html, bat.css, bat.js ; PDF et aperçus : node pdf.cjs) | à envoyer au poseur et au client avant chaque pose | Fait le 3 déc. Cotes, vinyle, finition, format et fond perdu = X par projet (à remplir avec le poseur). Rendu à contrôler (PDF pas encore généré) |
| Icônes du site (favicon, iPhone, appli) | PNG, ICO, SVG | site/img/icones/ | site | OK (Tom) |
| Kit réseaux : profil, bannière LinkedIn, bios | PNG, MD | livrables/identite/2026-12-03-kit-reseaux/ | LinkedIn, Instagram | OK (Nino), contrôlé par Iris |
| Charte v1 (8 nov.) | HTML | da-adsmove/index.html | — | PÉRIMÉE, remplacée par la charte v2 |

Archives de recherche : da-logo/, da-logos-adsmove/, da-typos-adsmove/, da-intertight/, da-nom/, moodboard/, directions/, premium-v2/, archive/.
Ancien favicon jaune non utilisé : shared/favicon.svg.

## Manque

| Fichier | Format voulu | Usage | Qui |
|---|---|---|---|
| Fichier source du logo | .ai | confort seulement : les SVG suffisent | Lucas, s'il l'a (question) |
| Gabarit de maquette prospect | fichier modifiable + PNG | kit de vente | équipe (Iris, Nino) |
| Plaquette annonceur | PDF 4-6 pages | prospection, rendez-vous | équipe (Iris) |
| Signature e-mail | HTML | prospection, vente | équipe (Iris), attend e-mail et téléphone |
| Couleurs d'impression CMJN / vinyle | valeurs | véhicules, imprimés | imprimeur (via Lucas, demande specs-poseur) |
| IBAN, validité du devis, conditions de paiement | texte | devis | Lucas (questions q-iban, q-devis-validite, q-paiement) |
| Coordonnées : e-mail pro, téléphone, infos officielles (domaine : adsmove.be) | texte | partout | Lucas (questions q-email, q-telephone, q-infos-legales) |
| Specs du poseur : format de fichier, fond perdu, vinyle | texte | à reporter dans chaque BAT | à demander au poseur au premier vrai projet (Lucas a répondu : il veut un BAT) |
| Photos d'une vraie voiture | JPG original | première maquette sur vraie voiture | Lucas, plus tard |
| Portrait de Lucas | JPG ≥ 2000 px | LinkedIn, plaquette | Lucas, plus tard |

Ordre de travail : phase « identite » de entreprise/plan.json (visible et cochable dans le QG).

Voir [[identite]].
