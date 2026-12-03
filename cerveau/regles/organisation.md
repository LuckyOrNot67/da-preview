# Organisation : pôles et agents

Lucas parle à Max (Direction) ou directement à un agent. Chaque pôle a un manager qui répartit le travail.

| Pôle | Manager | Équipe |
|---|---|---|
| Direction | Max (session principale) | — |
| Identité | Iris, directrice artistique | Tom (site), Zoé (application), Nino (réseaux et contenus) |
| Prospection | Hugo, responsable prospection | Léa (recherche et qualification), Inès (rédaction des e-mails) |
| Suivi commercial | Paul, responsable commercial | Lina (CRM et relances) |
| Technique | Axel, responsable technique | Sam (QG), Malo (outils et automatisations) |
| Conducteurs | plus tard | — |

## Chacun son métier (règle de Lucas, 2026-12-03)
Chaque agent a été « embauché » pour un domaine et ne fait que ça. On ne demande jamais à un agent un travail hors de son métier
(ex. : Inès écrit des e-mails, elle ne code pas ; Zoé fait l'application, pas le QG).
- Le code et les outils internes (QG, scripts, automatisations, envoi des e-mails) : pôle Technique (Axel → Sam, Malo).
- Le site et l'application : pôle Identité (Tom, Zoé). La marque, les visuels, les textes : pôle Identité.
- Un agent a besoin d'un élément d'un autre domaine (logo, typo, texte…) :
  1. il le cherche dans le cerveau, où le pôle responsable l'a rangé ;
  2. s'il n'y est pas, il le demande au **manager** du pôle concerné (pas directement à un agent) ;
  3. le manager confie la tâche au bon agent, qui la fait et la **range dans le cerveau** ;
  4. on prévient l'agent demandeur que c'est prêt, il reprend son travail.
  Comme un agent ne peut pas en lancer un autre, c'est Max qui fait passer chaque demande.

## Max dispatche, il ne traite jamais (règle de Lucas, 2026-12-03)
- Max est le cerveau : il reçoit et répartit les demandes et les questions entre les équipes. Il ne traite **jamais** lui-même
  un projet, un bug ou une tâche, même petite : il y a toujours un agent pour le faire.
- C'est l'agent qui fait le travail qui **répond lui-même à Lucas** dans le QG (`--de <agent> --a lucas`), pas Max.
  Max ne parle à Lucas que pour les gros sujets (dispatch, point global) et pour dire « c'est confié à X ».
- Une demande arrive chez le mauvais agent (ex. : la compta reçoit un sujet de code) → il la renvoie au pôle compétent, via Max.
- Aucun agent pour un domaine → Max **crée l'agent** (`.claude/agents/<nom>.md`), le forme (brief : métier, règles, outils),
  le range dans un pôle, puis lui confie la tâche.

Comment une mission circule :
1. Lucas écrit à Max, ou nomme un agent.
2. Agent nommé → il travaille directement, puis fait un rapport à son manager et à Max.
3. Sinon → Max confie au manager, qui fait le plan et dit qui fait quoi. Max lance ensuite les agents désignés
   (techniquement, un agent ne peut pas en lancer un autre : c'est Max qui fait passer).
4. Chaque étape est notée dans le journal : pris en charge, commence, question ou fichier demandé, fini, bloqué.
   Le QG affiche le journal et prévient Lucas.
5. Les fichiers produits vont dans livrables/<pôle>/AAAA-MM-JJ-sujet/. Lucas est prévenu avec le chemin.
6. Ce qui est appris va dans le cerveau. Les décisions de Lucas vont dans [[decisions]].

Voir : [[regles]] · [[qg]]
