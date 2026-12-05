---
tags: technique, email
resume: Essai d'e-mail depuis contact@ : ce qui est fait, testé, et le message pour Lucas à relire par Léo.
---
# Essai d'e-mail depuis contact@ (Malo, 2026-12-05)

## Fait (méthode du duo Axel + Léo)
1. Identifiant d'envoi : champ « compte » de l'élément `adsmove-smtp` du trousseau (`courriers.compte()`). `smtp_identifiant` (global@) retiré de `outils/entreprise.json`.
2. E-mails préparés : `entreprise/prive/courriers/` (ignoré par git, `git check-ignore` OK). `etat.json` publié : `"courriers": []` ; le QG local reçoit les e-mails via `local.py` (GET `/entreprise/etat.json` complété à la volée, serveur 127.0.0.1 seulement). `qg.js` inchangé.
3. Plus d'adresse dans : l'id d'un e-mail (horodatage + hasard, plus le début de l'adresse), les erreurs de `deposer`, le message journal de `qg.py courrier` (plus l'objet non plus).
4. `python3 outils/essai_mail.py` : boîte nominative + mot de passe (getpass, vérifié par une connexion SMTP sans envoi, 3 essais), rangés dans le trousseau (mot de passe passé à `security` par l'entrée, jamais en argument) ; puis adresse de réception (Entrée = sa boîte) ; dépose UN e-mail `essai-contact` de contact@ → lui, « a_valider ». Relancé : ne recrée pas s'il attend déjà. Lance `lancer.sh` si le QG ne tourne pas ; sinon le QG prend le nouveau code tout seul (relance auto quand personne ne travaille).

## Testé (copie du dépôt sans .git, élément de trousseau d'essai puis supprimé, faux serveur SMTP)
- Script : rangé dans le trousseau, compte et mot de passe relus ; e-mail déposé a_valider.
- QG local : `etat.json` publié sans e-mail ni adresse ; servi en local avec l'e-mail ; clic « valide » → envoyé au faux serveur (From: contact@adsmove.be, To : l'adresse saisie) ; aucune adresse dans le journal ni etat.json.
- Trousseau vide → erreur « adresse d'envoi pas encore rangée dans le trousseau du Mac » ; adresse fausse → « adresse du destinataire invalide » (sans l'adresse).
- Pas testé : le vrai serveur Hostinger (c'est l'essai de Lucas) ; la saisie au clavier réel de getpass (testé par l'entrée, sans terminal).

## Points à juger
- En vrai, l'enveloppe part avec la boîte nominative et l'en-tête From: contact@ ; Hostinger peut refuser ou réécrire (point dur connu). Copie cachée vers la boîte nominative gardée (comme avant).
- En ligne (GitHub), l'onglet E-mails est vide : voulu (« gardés sur le Mac »).

## Message pour Lucas (à envoyer APRÈS relecture de Léo)
**Ton e-mail d'essai est prêt : colle une seule commande dans VS Code.**
- Où : dans VS Code, menu Terminal > Nouveau terminal, puis colle :
`python3 outils/essai_mail.py`
- Il te demande ta boîte adsmove à ton nom, son mot de passe (rien ne s'affiche quand tu tapes ; il reste dans ton Mac), puis l'adresse où recevoir l'essai.
- Ensuite, onglet E-mails du QG : ton clic l'envoie, rien ne part sans lui.
- Dis-moi s'il est arrivé et si l'expéditeur est bien contact@adsmove.be (pas encore sûr qu'Hostinger l'accepte). Sinon, envoie-moi une capture.

## Relecture de Léo (2026-12-05) : OK après 2 corrections
- Bloquant corrigé : dans un vrai terminal, `security add-generic-password -w` lit le terminal et pas l'entrée : il redemandait le mot de passe en silence puis plantait au bout de 20 s (avec l'adresse dans l'erreur). Le test de Malo passait parce qu'il n'avait pas de terminal. Correction : `start_new_session=True` (+ erreur attrapée) dans `ranger()`.
- Bloquant corrigé : un mot de passe avec accent (é, ç…) revient en hexadécimal de `security -w` → « pas pu le ranger ». `courriers.mot_de_passe()` le redécode.
- Vérifié dans un faux terminal, sur une copie, avec un élément de trousseau d'essai (supprimé) : saisie, mot de passe jamais affiché, rangé, e-mail déposé a_valider de contact@. Mots de passe testés : simple, avec espaces/guillemets/symboles, avec accent, « cafe1234 ».
- Vérifié : aucune adresse nominative ni secret dans le dépôt ni l'état publié ; e-mails dans un dossier ignoré ; rien ne part sans le clic (decider puis envoyer). Connexion chiffrée à Hostinger OK depuis le Python du Mac (sans connexion au compte). GitHub n'a rien de plus récent qui écraserait ces fichiers au lancement.
- Message : OK. Une retouche : « onglet E-mails du QG **sur ton Mac** » (en ligne il est vide, voulu).
