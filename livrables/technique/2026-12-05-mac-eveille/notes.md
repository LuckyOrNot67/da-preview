# Mac éveillé pendant le travail (malo-mac-eveille-1205)

Seul fichier de code : `outils/local.py` (garde `Eveille`, `_arreter_caffeinate`, 3 `with Eveille():` dans un_max, un_agent,
reprise_apres_coupure ; arrêt par sécurité avant `os.execve`). Part de la version avec `noter_veille` (relecture de Léo faite).

## Bancs (2026-12-05, sur copies dans /tmp, jamais le QG du port 4400)
- `python3 banc_garde.py <copie>` : 15 OK / 0 ÉCHEC (repos, 1 travail, 2 en même temps = même caffeinate, plantage relâché,
  4 fils dans le désordre ≤ 1, caffeinate tué de l'extérieur → relancé au travail suivant, QG_ESSAI rien, sans caffeinate rien).
- `bash banc_serveur.sh <copie> 14431` : vrai local.py, faux claude, trousseau/SMTP/IMAP de test, copie sans git.
  - B1 repos : 0. B2 sam + leo en même temps : 1 seul caffeinate, vu par pmset (PreventUserIdleSystemSleep), puis Max réveillé
    par la fin : 1, puis 0. B3 lina plante (code 1) : 1 pendant, 0 après (puis Max : 1, puis 0). B4 serveur tué (kill -9)
    pendant tom : caffeinate parti tout seul (-w). Jamais -d ni -s (colonne 3 = 0).
  - Trou d'environ 1 s à 0 entre la fin des agents et le réveil de Max : sans effet (la veille d'inactivité compte en minutes).

## Non vérifié
- Le QG de Lucas (port 4400) tourne encore l'ancien code : il se relance seul entre deux tâches (nouveau code vu). À vérifier
  après : `ps -axo command= | grep "caffeinate -i -w"` pendant une tâche réelle.
- Capot fermé et batterie : pas testés (limites connues, notées dans cerveau/projets/qg.md).
