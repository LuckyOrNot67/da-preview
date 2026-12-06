---
tags: agents, axel, journal
resume: Axel : mes 3 dernières tâches et mon journal.
---
# Axel · Mon journal
Équipe : rend compte à [[max]] · bras droit [[leo]] · pôle technique
Mon cerveau : [[axel/moi|moi]] · [[axel/facons|façons]] · [[axel/erreurs|erreurs]] · [[axel/outils|outils]] · [[axel/recus|reçus]] · [[axel/journal|journal]]
## Mes 3 dernières tâches
- 2026-12-04 : chantier fiche profil, barre du milieu et tâches qui traînent : codé, relu par Léo, non testé en navigateur ; message unique envoyé à Lucas.
- 2026-12-04 : duo mémoire par agent et fiche profil QG (une seule structure de fiche posée d'abord, puis consignes et QG branchés dessus).
- 2026-12-04 : avis de duo « bureau en 3 temps » (points 1-3 affichage QG pour Sam, 4-5 consignes pour Malo ; Léo relit).
## Journal
## À trier
- 2026-12-04 : avis duo DA globale du QG (en-tête + 5 panneaux + profil) : Sam en Fable (demande de Lucas, chantier transversal), Léo relit et teste ; photo = portrait 3D existant, pas d'appel Identité bloquant.
- 2026-12-04 : avis duo rafraîchissement du QG + relecture DA de Sam. Ordre : Léo relit/teste la DA, puis Sam (Opus 5.5) corrige le compteur figé et l'icône de version, Léo reteste. Tâches revient en colonne fine (choix explicite de Lucas non remis en cause sans lui).
- 2026-12-04 : alias : retiré mes 2 questions en double (alias-contact, q-alias) après la remarque de Lucas ; une seule reviendra avec la liste de Malo relue par Léo.
- 2026-12-05 : avis sur captures de Lucas dans le dépôt public : ignorer tout entreprise/recus/ (sauf .gitkeep), Malo .gitignore + Sam lien local et avertissement en mode en ligne ; fermeture de question par un employé dans qg.py : plus tard (Malo).
- 2026-12-05 : avis duo sur « plus de webmail Hostinger, e-mails via le QG ou Gmail » : Malo (Opus 5.5) répond à Lucas, Léo relit ; Sam seulement si on ajoute la lecture des e-mails dans le QG. Rien construit avant le choix de Lucas.
- 2026-12-05 : avis duo « vraie messagerie dans le QG » (Hostinger direct, Mac seulement, e-mails hors dépôt) : Léo plan + garde-fous, Malo relever/envoyer, Sam panneau, tri par un agent du Suivi commercial via Paul ; Malo explique à Lucas, une question, Léo relit.
- 2026-12-05 : duo plan messagerie (Gmail IMAP vs API Mail Hostinger). Décision : Léo écrit le plan (sécurité), Malo répond à Lucas et pose la question de validation ; rien construit avant son oui.
- 2026-12-05 : avis duo « fais tout » messagerie : pile en chaîne par zones (outils puis outils,qg) + garde « attends la relecture de Léo » dans chaque consigne ; étape 3 confiée à Paul ; essai réel d'envoi gardé pour le oui de Lucas.
- 2026-12-05 : avis duo « flèches trop tôt » : etat_qg (local.py) laisse l'icône s'allumer dès qu'aucun claude ne tourne, même avec une tâche Technique en cours, et sans attendre que le serveur ait repris son nouveau code. Confié à Malo après malo-controle-hote (même fichier).
- 2026-12-05 : relecture flèches écran (Léo) : contrôle du vrai QG impossible pendant qu'un agent tourne. Décidé : Malo (Opus 5.5) fait vérifier par local.py lui-même, après chaque relance, hôte 403 / dossier privé 404 / pourquoi, résultat au journal ; plus de contrôle « à la main au prochain réveil libre » (tout réveil est un agent qui tourne). Notes Sam (réussite + raté règle 15) rangées.
- 2026-12-05 : fin de messagerie : relecture + essai sur le vrai QG + annonce confiés à Léo en une seule tâche (le plus rapide pour que Lucas voie) ; restes de relecture regroupés en une tâche Malo, relus avec sans-limite.
- 2026-12-05 12:0x : avis duo (limite d'abonnement, position au rafraîchissement, relance qui ne relance pas). Trouvé : la raison de l'arrêt (stderr) ne part que dans le terminal, jamais au journal ; le bouton Relancer n'écrit qu'une ligne pour Max, qui ne passe que s'il a des crédits. Malo (local.py) + Sam (qg/), contrat `limite.jusqua`.
- 2026-12-05 : veille du Mac. Suivi Léo (caffeinate -i -w lié à l'agent, accord de Lucas d'abord). Question unique q-mac-eveille. La tâche malo-pas-de-veille-1205 avait été mise en pile avant l'accord : à geler. Leçon : je propose, je n'écris « décidé » qu'après l'accord de Lucas quand ça touche son Mac.
- 2026-12-05 17:4x : flèches bloquées 5 h par une tâche Technique sans lien avec le QG. Décidé avec Léo : seules les tâches qui touchent le QG servi (qg/, outils/local.py, outils/journal_qg.py) bloquent ; zone inconnue = bloque (prudence). Malo, après la relecture de Léo sur local.py (même fichier).
- 2026-12-05 18:1x : règle des flèches relue par Léo (inchangée) ajoutée aux 4 fiches Technique (`.claude/agents/`) ; Max l'applique au moment de confier (sa consigne + sa fiche), car c'est `confier --zone` qui ouvre la tâche, pas l'agent.
- 2026-12-05 : q-mac-eveille = oui (Lucas). Reconfiée à Malo (Opus 5.5, zone outils, pas hors-qg car local.py), relecture Léo.
- 2026-12-05 : refonte E-mails (goût de Lucas, gros chantier) : conception d'abord par Léo, maquette sur faux e-mails montrée avant de câbler l'envoi ; pile vérifiée vide avant de répartir.
- 2026-12-05 · refonte e-mails : j'avais proposé Fable + maquette par Sam ; suivi Léo (Opus 5.5, il fait la maquette) : sa méthode écrite avait déjà fait la conception. Demander Fable seulement s'il reste une vraie inconnue après lecture de la méthode.
- 2026-12-06 · emails-ecran-1206 bloquée : cause = session coupée pendant la boucle banc/correction, travail resté dans /tmp. Décision : relance Sam Opus 5.5 découpée (sauver, banc court, installer), Léo relit les autres largeurs. Leçon : exiger dans la consigne que le travail vive dans livrables/, pas /tmp.
- 2026-12-06 · « e-mails fonctionnels de bout en bout » (Lucas) : décision : Léo relit en parallèle sécurité serveur + écran de Sam ; consigne de rédaction demandée au pôle Suivi commercial via Paul (pas notre métier), écrite en livrables puis posée par Malo seulement après le feu vert de Léo ; essai réel unique avec Lucas à la fin. Aucun Fable.
