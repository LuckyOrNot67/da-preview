#!/usr/bin/env python3
"""Règle un conflit de rebase sur entreprise/journal.jsonl : garde les lignes de GitHub, puis celles du Mac (sans doublon).
Utilisé par publier.sh. Code de sortie 0 = fichier réécrit."""
import subprocess
import sys


def version(n):
    r = subprocess.run(["git", "show", f":{n}:entreprise/journal.jsonl"], capture_output=True, text=True)
    return r.stdout.splitlines() if r.returncode == 0 else []


vu, sortie = set(), []
for ligne in version(2) + version(3):  # 2 = GitHub (pendant un rebase), 3 = nos changements
    if ligne.strip() and ligne not in vu:
        vu.add(ligne)
        sortie.append(ligne)
if not sortie:
    sys.exit(1)
with open("entreprise/journal.jsonl", "w", encoding="utf-8") as f:
    f.write("\n".join(sortie) + "\n")
