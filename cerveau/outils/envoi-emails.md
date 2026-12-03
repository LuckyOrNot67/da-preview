# Envoi des e-mails depuis le QG

Les agents préparent les e-mails ; **rien ne part sans le clic de Lucas** (voir [[regles]]).

## Comment ça marche

1. Un agent dépose un e-mail : `python3 outils/qg.py courrier --de info@adsmove.be --a … --objet … --corps … --agent …`.
   Il apparaît dans l'onglet **E-mails** du QG (fichier dans `entreprise/courriers/`).
2. Lucas lit, puis clique **OK, envoie** (deux appuis, pour éviter une erreur) ou **Non / à revoir** (avec un petit mot pour l'agent).
3. L'envoi se fait **seulement** depuis le Mac de Lucas, quand `python3 outils/local.py` tourne. Si Lucas valide depuis le QG en ligne,
   l'e-mail reste « validé » et part dès que le QG local est ouvert.
4. L'e-mail part par le serveur d'envoi Hostinger (`smtp.hostinger.com`, port 465, chiffré). L'adresse affichée comme expéditeur est
   l'alias choisi (ex. `info@adsmove.be`). Une copie cachée (Bcc) arrive dans la boîte principale : Lucas la voit dans Gmail.
5. Si le texte change après le clic de Lucas, l'e-mail revient à « à valider ».

## Ranger le mot de passe (une seule fois, sur le Mac)

Le mot de passe de la boîte principale ne va **jamais** dans le dépôt ni dans un fichier. Il se range dans le trousseau du Mac.
Dans le Terminal, tape cette commande (elle te demande le mot de passe, il ne s'affiche pas et n'est pas écrit dans la commande) :

```
security add-generic-password -s adsmove-smtp -a global@adsmove.be -w
```

- Si tu changes le mot de passe plus tard : ajoute `-U` après `add-generic-password`.
- Tant que ce n'est pas fait, le QG affiche « mot de passe pas encore configuré » et **rien n'est envoyé**.
- L'adresse d'identifiant (provisoirement `global@adsmove.be`) est dans `outils/entreprise.json`, champ `smtp_identifiant`. Vide = pas d'envoi.
- La première fois, macOS peut demander l'autorisation de lire le trousseau : choisis « Toujours autoriser » pour `python3`.

## Tests

Sans toucher à la vraie boîte : lancer un faux serveur (`python3 -m aiosmtpd -n -l localhost:1025`) puis
`ADSMOVE_SMTP_TEST=localhost:1025 python3 outils/local.py`. L'e-mail est reçu par le faux serveur, pas envoyé.

Voir aussi : [[ton-et-interdits]]
