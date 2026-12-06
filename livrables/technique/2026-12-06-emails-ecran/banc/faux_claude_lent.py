#!/usr/bin/env python3
"""Enveloppe du faux claude de Malo (faux_claude.py) pour le banc de l'écran : « MODE-LONGUEPAUSE » dans la demande de Lucas
= 15 s de réflexion avant d'écrire (le temps de modifier le texte à la main pendant ce temps). Le reste : faux_claude.py tel quel."""
import subprocess, sys, time
from pathlib import Path

entree = sys.stdin.read()
zone = entree.split("<demande_de_lucas>")[-1] if "<demande_de_lucas>" in entree else ""
if "MODE-LONGUEPAUSE" in zone:
    time.sleep(15)
faux = Path(__file__).resolve().parents[3] / "technique" / "2026-12-05-emails-refonte" / "banc" / "faux_claude.py"
sys.exit(subprocess.run([sys.executable, str(faux), *sys.argv[1:]], input=entree.encode()).returncode)
