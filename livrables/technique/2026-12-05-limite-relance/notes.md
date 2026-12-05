---
tags: technique, qg, limite, relance, modeles
resume: Limite de l'abonnement Claude (pause puis reprise toute seule) et bouton « Relancer » direct dans la pile (Malo, 2026-12-05, malo-limite-relance-1205).
---
# Limite de l'abonnement + « Relancer » (Malo, malo-limite-relance-1205)

Demande de Lucas (QG, 12-05) : être prévenu quand il n'y a plus de crédits et de l'heure de retour ; « la tâche bloquée ne se relance jamais, même quand je la relance ».
Méthode du duo Axel + Léo, partie serveur. La partie écran (bandeau, onglet gardé au rafraîchissement) est celle de Sam.

## 0. Correctifs de la relecture de Léo (alerte 15 min)
- Bras droit bloqué → l'alerte va à son manager (plus à lui-même) ; manager bloqué → son bras droit, sans copie.
- Plusieurs agents en même temps : seuls comptent les fichiers du chantier de l'agent (`DOSSIERS_ZONE`) et son cerveau perso, jamais celui d'un autre.
  Agent seul : tout fichier compte, comme avant.
- `banc_leo_alerte.py` : 21/22. Le cas 17 ne peut pas passer tel quel : il appelle `point_tache` sans remplir `travailleurs`, le serveur ne sait donc
  pas que deux agents tournent. Le vrai cas (travailleurs remplis, comme `un_agent` le fait) est couvert par A2-A5 de `banc_limite.py`.
- `banc_leo_lancement.sh` : 3 cas attendus bons ; le 4e (« tâche finie : 0 ») rend 3 parce que son faux Max confie `t2` à leo (comportement normal).

## 1. Le message de limite (textes réels, relevés sur le Mac, `~/.claude/projects`, champ `error: rate_limit`)
- `You've hit your 5-hour limit · resets 11:40am (Europe/Brussels) · out of usage credits` (la panne de `sam-duree-alerte-1205`, 10:49)
- `You've hit your session limit · resets 9:30pm (Europe/Brussels)` / `… resets 11am (Europe/Brussels)`
- `You've hit your weekly limit · resets Nov 10 at 10am (Europe/Brussels)`
- Pas une limite de l'abonnement (seul le modèle est touché) : `Fable 5 requires usage credits…`, `You're out of usage credits. Switch to another model…`
  → tâche bloquée avec la raison, aucune pause générale.
- Lu sur la FIN (600 derniers caractères) de la sortie normale ET d'erreur, seulement si le lancement a échoué (un agent peut citer la phrase).
- Format sans heure lisible → heure inconnue (`jusqua: null`) : nouvel essai toutes les 30 min, sans réannoncer à Lucas.

## 2. Pendant la limite (`outils/local.py`)
- Une ligne au journal pour Lucas, une seule fois par limite : `de: qg, a: lucas, auto`, `pourquoi: « plus de crédits, retour vers HH:MM »`, `limite: {jusqua, vu}`.
- Plus rien ne part : Max (`distribuer`), piles (`servir_piles`), reprise du démarrage ; l'alerte « piles gelées » se tait.
- Tâche coupée par la limite : retour « en attente » en tête de sa pile (même consigne, modèle, chantier) + « relis git status/diff » ; pas de « Fin de tâche » à Max,
  pas de repos de 10 min. Garde-fou : 5 coupures de suite → « bloqué » avec la raison.
- Max coupé : ses messages sont rendus, il n'est plus « en panne » (avant : il attendait un nouveau message de Lucas).
- Heure passée (+1 min) : la limite s'efface, le QG est reconstruit, Max et les piles repartent seuls.
- La limite est gardée dans `entreprise/.limite.json` (non versionné) : elle survit à une relance du QG.
- Contrat Malo/Sam : `/api/etat` et `/entreprise/etat.json` servi en local exposent `limite: {jusqua: ISO|null, vu: ISO}` ou `null`.

## 3. « Relancer » (`outils/qg.py relancer`, même chemin pour le bouton du QG via la boîte)
- Tâche confiée avec une consigne : remise TOUT DE SUITE « en attente » dans la pile de l'agent (même consigne, modèle, chantier), sans attendre Max.
  Max reçoit quand même la ligne (`directe: true`) pour que le duo cherche la cause ; il ne relance rien (`consigne-max.md`).
- Tâche sans consigne (ouverte à la main) : comme avant, Max la reconfie.
- Relance mangée par la limite : marquée `perdue: "limite"`, ne compte pas dans les 2 (ni dans « à ranger »).
- Cause du bug vu par Lucas : la relance passait par Max ; Max lui-même butait sur la limite et passait « en panne », il ne repartait qu'au message suivant.

## Prévenir AVANT la limite
Pas faisable proprement : aucun moyen documenté de lire l'usage restant depuis `claude -p` (seulement `/usage` à l'écran). Pas de clé API ni de point d'accès
non documenté (règle de Lucas). On prévient donc au moment où la limite tombe, avec l'heure de retour.

## Essais (copie `/private/tmp/malo-limite`, jamais le 4400)
- `banc_limite.py` : 56/56 (correctifs Léo, 6 textes réels lus, format inconnu, Fable, phrase citée par un agent, pause, reprise, coupure, garde-fou, Max, Relancer, relance perdue, bouton).
- `banc_serveur.sh` : serveur de test port 4476 + faux claude (limite « dans 2 min ») : tâche remise en attente, `limite` dans `/api/etat`, message de Lucas
  pendant la limite non traité, puis à l'heure + 1 min : Max relancé seul, tâche relancée seule et finie. Serveur éteint (trap).

## À savoir
- Le QG de Lucas n'a ce code qu'après sa relance automatique (quand plus personne ne travaille) ; `/api/etat` sans clé `limite` = pas encore relancé.
- Infobulle de « Relancer » corrigée par Léo (relecture 12-05) : « Remise en file : elle repart toute seule. »

## Relecture de Léo (leo-relit-limite-1205)
- banc_limite 56/56 et banc_serveur bons (rejoués sur copie). Bon pour la suite.
- À corriger (Malo) : `heure_retour` sans date, si l'heure affichée est déjà passée de peu (arrondi à la minute : « resets 12:40pm » lu à 12:40:20), elle passe au LENDEMAIN → QG en pause ~24 h et Lucas lit « ça revient demain ». Piste : heure passée depuis moins d'1 h → réessai dans quelques minutes (sans réannoncer), pas +1 jour ; ajouter ce cas au banc.

## Correctif heure déjà passée (Malo, malo-pause-heure-passee-1205 ; méthode tranchée par Axel)
- `heure_retour` (heure sans date) : passée depuis MOINS d'1 h (`DEJA_PASSEE`) → rendue telle quelle (aujourd'hui) ; 1 h ou plus → lendemain, comme avant.
  Avec date (« Dec 5 at 10am ») : passée de moins d'1 h → telle quelle ; plus d'1 h (mais moins d'un jour) → heure inconnue (`None`, essai toutes les 30 min), jamais devinée.
- `noter_limite` : heure rendue déjà passée → nouvel essai dans `REESSAI` (5 min, + 1 min de marge), AUCUN message à Lucas (ni 1re fois, ni au retour d'une limite annoncée).
  Le journal du serveur dit « heure annoncée (HH:MM) déjà passée, nouvel essai vers HH:MM ». Un 2e agent sur la même : rien de plus.
- Banc : cas R1-R11 (12:40pm lu à 12:40:20, heure lue = maintenant, 59 min, 59 min 59 s, 1 h pile, 61 min, date passée 10 min / 2 h, vraie horloge, retour d'une limite annoncée).
  `banc_limite.py` 73/73 sur copie fraîche ; avec l'ancienne règle remise dans la copie : 9 échecs (R1×4, R5, R6, R8, R9, R10) → le banc attrape bien le bug.
  Le banc se rejoue toujours sur une copie refaite (rsync de l'en-tête) : relancé deux fois de suite sur la même copie, il plante au cas A1.
- Le QG de Lucas n'aura ce correctif qu'à sa prochaine relance automatique. 4400 pas touché, publier.sh pas lancé.


## Relecture de Léo (leo-relit-pause-1205)
- `heure_retour` + `noter_limite` relus : bons (réessai 5 min sans message, 2e agent ignoré, retour d'une limite annoncée sans 2e message). Banc rejoué sur copie fraîche : 73/73.
- Trou trouvé et corrigé (seule correction) : heure passée de peu MAIS avant minuit (« resets 11:50pm » lu à 00:10) → prise pour le soir même (pause ~24 h, « demain » annoncé).
  `heure_retour` : heure sans date plus de 23 h dans le futur → c'était hier, passée de moins d'1 h → réessai. Banc : cas R12 (00:10, 00:49:59, 00:50 pile, 23:00). 77/77 sur copie fraîche.
- Vrai QG (4400, lecture seule) : expose `limite` (code de la pause présent) ; les deux correctifs de l'heure passée n'y seront qu'après sa relance automatique. Pas vu sur une vraie limite.
