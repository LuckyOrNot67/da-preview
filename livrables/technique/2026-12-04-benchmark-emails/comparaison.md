---
tags: email, technique, concurrents
resume: Comparaison des adresses e-mail des concurrents et agences (sites publics, 4/12) + règles à respecter, pour figer les 5 alias.
---
# Adresses e-mail : comparaison et normes (Léo, 2026-12-04)

Méthode : sites publics lus le 4/12 (accueil, contact, mentions légales, confidentialité, conditions, pages chauffeurs).
Aucun formulaire, aucun envoi. Seules les adresses **de fonction** sont notées ; les adresses au nom d'une personne sont signalées « nominative (non recopiée) ».
Limite honnête : les moteurs de recherche étaient bloqués ; je n'ai donc lu que des sites dont je connaissais l'adresse. Pas trouvé d'autre plateforme belge de pub sur voitures de particuliers (X).

## Ce que font les autres

| Société | Type | Adresses de fonction vues | Vie privée (RGPD) | Source |
|---|---|---|---|---|
| Rainbooh (FR) | Concurrent direct (pub sur taxis/VTC) | contact@ (une seule, partout) ; page contact = formulaire | contact@ aussi | https://www.rainbooh.com/fr/mentions-legales |
| Carvertise (US) | Concurrent direct (pub sur voitures de chauffeurs) | aucune affichée : formulaire seulement | X (aucune adresse trouvée) | https://www.carvertise.com/contact |
| Taxis Verts (BE) | Flotte de véhicules, chauffeurs | cc@ (service client), info@, feedback@, bt@ (page chauffeurs), une adresse « chèques taxi » | cc@ (pas d'adresse dédiée) | https://www.taxisverts.be/legal/politique-de-confidentialite · https://www.taxisverts.be/chauffeurs |
| Cambio (BE) | Voitures partagées | une adresse par ville (bruxelles@) + business@ (entreprises) | X | https://www.cambio.be/fr-bxl/contact |
| Poppy (BE) | Voitures partagées | hello@, lease@ (+ une nominative, non recopiée) | X | https://poppy.be |
| BBDO Belgium | Agence de pub | info@ | contact = nominative (non recopiée) | https://www.bbdo.be/oag-belgium-privacy-notice |
| Air (BE) | Agence de pub | aucune : nominative seulement (non recopiée) | idem | https://air.be/contact |
| Clear Channel BE, JCDecaux BE, Mortierbrigade, Happiness | Affichage / agences | X (site illisible sans navigateur) | X | — |

## Ce qu'on en retient
1. Les petits (Rainbooh, BBDO) ont **une seule adresse générale** (contact@ ou info@) pour tout, vie privée comprise.
2. Ceux qui ont plusieurs publics (Taxis Verts, Cambio) **séparent par public** : clients, chauffeurs, entreprises. C'est exactement notre logique (annonceurs / conducteurs).
3. Personne n'a d'adresse « vie privée » à part. Personne n'utilise de point dans les noms (contact@, info@, hello@, business@) ; le point reste permis.
4. Les noms sont courts et en un mot.

## Règles vérifiées
| Règle | Ce qu'elle dit | Source |
|---|---|---|
| Belgique, site d'entreprise | Au moins deux moyens de contact ; si on vend ou propose des services en ligne : **une adresse e-mail et un téléphone obligatoires** | https://economie.fgov.be/fr/themes/line/commerce-electronique/vente-par-internet/site-dentreprise-et-comptes |
| RGPD art. 13 | Donner « l'identité et les coordonnées du responsable » (+ du DPO s'il y en a). **Pas d'adresse dédiée obligatoire** : contact@ suffit | https://gdpr-info.eu/art-13-gdpr/ (texte officiel : https://eur-lex.europa.eu/eli/reg/2016/679/oj) |
| RFC 5321 §4.5.1 | Un serveur qui reçoit des e-mails **doit** accepter postmaster@ (problèmes de livraison) | https://www.rfc-editor.org/rfc/rfc5321.txt |
| RFC 2142 | Noms d'usage : info@, sales@, support@ ; abuse@ (plaintes, surtout pour les hébergeurs) ; postmaster@, webmaster@ | https://www.rfc-editor.org/rfc/rfc2142.txt |
| Hostinger | 5 alias (Starter), 10 (Standard), 30 (Premium) ; supprimer libère la place (lu par Malo le 4/12) ; forfait de Lucas = X | voir cerveau/projets/email.md |
| Hostinger gère-t-il postmaster@ tout seul ? | X (non trouvé) | — |

## Conclusion : les 5 alias
Rien à changer sur les 4 de Lucas. MISE À JOUR 20 h 45 : 5e place = factures@ ; postmaster@ ne prend pas de place (géré à part).

1. contact@adsmove.be : adresse générale, mentions légales, vie privée (comme Rainbooh)
2. info.annonceur@adsmove.be : entreprises qui veulent une pub
3. info.conducteur@adsmove.be : conducteurs
4. partenaires@adsmove.be : garages, poseurs, imprimeurs, presse
5. postmaster@adsmove.be : alertes de livraison des e-mails (norme)

Plus tard : factures@ (prendra la place de postmaster@ si Hostinger le gère déjà tout seul, ou forfait supérieur).
Si Hostinger refuse le point : info-annonceur@ / info-conducteur@.

## Écart trouvé (pour Malo)
`outils/entreprise.json` garde `smtp_identifiant: global@adsmove.be`, adresse abandonnée le 3/12. À remplacer par l'identifiant de la boîte réelle, sans la recopier dans le dépôt public (à décider par le duo).
