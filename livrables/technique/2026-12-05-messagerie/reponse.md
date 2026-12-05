# Brouillon : réponse de Malo à Lucas sur la messagerie du QG

État : **relu et corrigé par Léo (2026-12-05), prêt à envoyer par Malo tel quel.**
Demande de Lucas (2026-12-05) : vraie messagerie dans le QG (e-mails des alias reçus et répondus dans le QG, agents qui trient, analysent et préparent les réponses ; connecteur Gmail accepté si besoin). Voir cerveau/projets/email.md.
Décision du duo Axel + Léo : faisable avec l'abonnement, sans Gmail. Rien à coder maintenant, rien à envoyer par e-mail.

## Message (à envoyer avec `qg.py ajouter --type message --de malo --a lucas`)

```
Ta messagerie dans le QG, c'est faisable, sans Gmail : **réponds à ma question juste après.**
- Le QG lit directement ta boîte Hostinger : les e-mails de toutes tes adresses, et tu réponds avec celle de ton choix.
- Des agents les trient et te préparent les réponses ; rien ne part sans ton clic.
- Seulement quand le QG tourne sur ton Mac : tes e-mails ne vont jamais sur le QG en ligne.
- Envoyer avec tes adresses n'est pas garanti par Hostinger hors de sa messagerie, mais ton essai avec contact@ a marché.
```

## Question (à poser juste après, une seule)

- `--type question --de malo --a lucas --id q-messagerie-hostinger --etat ouverte`
- `--texte` : « **On branche la messagerie du QG directement sur ta boîte Hostinger, sans Gmail : OK ?** Réponds **oui** ou **non**. »
- `--pourquoi` : « Si oui : on commence, rien à faire pour toi. Si non : on regarde Gmail, où l'envoi avec tes adresses n'est pas garanti non plus. »

## Pour Léo (relecture)

- Check-list ecrire-a-lucas : pas de durée, pas de nom de fichier ni de jargon (« Claude » gardé : Lucas le connaît, c'est l'abonnement). 6 lignes avec la dernière : à couper si tu juges trop long (la ligne « par étapes » peut partir).
- Honnêteté couverte : Mac allumé seulement, pas de mise en ligne, contenu lu par Claude, envoi depuis un alias non garanti (essai contact@ réussi).
- Plan du duo après son oui (NE PAS lancer) : Léo page de méthode et sécurité ; Malo relève et envoi ; Sam onglet Messagerie ; tri et brouillons = pôle Suivi commercial à saisir (Paul).

## Relecture de Léo (2026-12-05) : OK pour envoi, corrigé dans le fichier
- Longueur : 6 lignes → 5 (1re ligne avec l'action en gras + 4 puces). Ligne « par étapes, aucun mot de passe » retirée : le mot de passe est déjà dans le trousseau du Mac, la lecture réutilise le même, rien à dire.
- Exactitude : « Mac allumé » → « quand le QG tourne sur ton Mac » (Mac allumé ne suffit pas : le QG local doit être lancé). « 4 adresses » → « toutes tes adresses » (la boîte contient aussi sa nominative ; réception testée seulement sur contact@). « Un agent » → « des agents » (tri prévu au Suivi commercial).
- Honnêteté : limites gardées (Mac, pas en ligne, envoi alias non garanti). « Claude lit le contenu » retiré : c'est le principe même d'agents qui trient, il l'a demandé.
- Question : ajout de « si oui / si non » (règle ecrire-a-lucas). Si non → Gmail, honnête sur la même limite d'envoi.
