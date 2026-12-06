"""Vérifie que la case « écrire à l'agent » et son bouton restent entiers en bas du panneau (Léo, maquette v3).
Lancer : ~/.adsmove-tests/bin/python -u livrables/technique/2026-12-05-emails-refonte/banc/verifier_bas.py
"""
import pathlib
from playwright.sync_api import sync_playwright

URL = "http://localhost:4400/livrables/technique/2026-12-05-emails-refonte/maquette/"
CAP = pathlib.Path(__file__).parent / "captures"
with sync_playwright() as pw:
    nav = pw.chromium.launch()
    for l, h in ((1440, 900), (1280, 800), (1920, 1080)):
        page = nav.new_page(viewport={"width": l, "height": h})
        page.goto(URL)
        page.click(".ligne[data-id='m-julie']")
        page.wait_for_timeout(300)
        mail = page.locator("#mail").bounding_box()
        go = page.locator(".chat-saisie .bt").bounding_box()
        q = page.locator(".bulle.question").bounding_box()
        bas_mail = mail["y"] + mail["height"]
        print(f"{l}x{h} : bouton bas {go['y'] + go['height']:.0f} / panneau {bas_mail:.0f} ;"
              f" question visible sans défiler : {q['y'] + q['height'] <= bas_mail}", flush=True)
        page.screenshot(path=CAP / f"ordi-bas-{l}.png")
        page.close()
    nav.close()
