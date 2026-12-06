"""Découpe l'image de la ville pour la maquette v3 (Léo, 2026-12-06) : sans la barre du QG, le bouton « Ville », l'encart de messages ni la case « Écris à Max ».
Lancer : ~/.adsmove-tests/bin/python livrables/technique/2026-12-05-emails-refonte/banc/decouper_ville.py
"""
import pathlib
from playwright.sync_api import sync_playwright

ICI = pathlib.Path(__file__).resolve().parent
SOURCE = ICI.parents[1] / "2026-12-04-da-qg" / "apres-ordinateur-bureau.png"
SORTIE = ICI.parent / "maquette" / "ville.jpg"

with sync_playwright() as pw:
    nav = pw.chromium.launch()
    page = nav.new_page(viewport={"width": 1440, "height": 900})
    page.goto(SOURCE.as_uri())
    # Zone gardée : x 10 → 1070, y 135 → 780 (au-dessus de la case d'écriture, à gauche de l'encart de messages)
    page.screenshot(path=str(SORTIE), type="jpeg", quality=82, clip={"x": 10, "y": 135, "width": 1060, "height": 645})
    nav.close()
print("ok", SORTIE)
