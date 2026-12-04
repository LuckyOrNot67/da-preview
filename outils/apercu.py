#!/usr/bin/env python3
"""Ouvre (ou garde ouvert) un aperçu local pour Lucas, et affiche son lien.

    python3 outils/apercu.py site          → http://localhost:4401/ (le site)
    python3 outils/apercu.py application   → l'application annonceur / conducteur
    python3 outils/apercu.py lancement     → la page de lancement

Le QG local (outils/local.py) doit tourner. L'aperçu se ferme tout seul après 3 h sans utilisation,
et quand Lucas ferme Visual Studio Code (tout s'arrête avec le QG). Relancer cette commande le rouvre.
"""
import json, sys, urllib.request

nom = sys.argv[1] if len(sys.argv) > 1 else "site"
try:
    r = urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:4400/api/apercu?nom={nom}", method="POST", data=b""), timeout=10)
    print(json.load(r)["lien"])
except urllib.error.HTTPError as e:
    sys.exit(json.load(e).get("erreur", str(e)))
except OSError:
    sys.exit("Le QG local ne tourne pas : Lucas doit le lancer (bash lancer.sh).")
