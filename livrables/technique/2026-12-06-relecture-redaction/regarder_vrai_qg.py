#!/usr/bin/env python3
"""Léo, 2026-12-06 : coup d'œil en LECTURE SEULE sur l'onglet E-mails du vrai QG (port 4400, vrais e-mails).
N'ouvre AUCUN e-mail (ouvrir = marquer lu), ne tape rien, ne clique sur aucun bouton d'action. 1280, 1920 et téléphone.
Le nouvel écran est servi depuis le disque (index.html du dépôt). Captures : non gardées dans le dépôt (vrais noms) → /tmp.
Usage : ~/.adsmove-tests/bin/python -u regarder_vrai_qg.py"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

CAP = Path("/tmp/leo-vrai-qg")
CAP.mkdir(exist_ok=True)
bon, total, erreurs = 0, 0, []


def ok(nom, cond, detail=""):
    global bon, total
    total += 1
    bon += bool(cond)
    print(("OK   " if cond else "ÉCHEC ") + nom + (f"  → {detail}" if not cond and detail else ""), flush=True)


with sync_playwright() as p:
    nav = p.chromium.launch(args=["--use-angle=metal", "--ignore-gpu-blocklist"])
    for nom, taille, tel in (("1280", (1280, 800), False), ("1920", (1920, 1000), False), ("telephone", (390, 844), True)):
        ctx = nav.new_context(viewport={"width": taille[0], "height": taille[1]}, is_mobile=tel, has_touch=tel, device_scale_factor=2 if tel else 1)
        page = ctx.new_page()
        page.on("pageerror", lambda e, n=nom: erreurs.append(f"{n} : {e}"))
        ouverts = []
        page.on("request", lambda r: ouverts.append(r.url) if "/api/messagerie/" in r.url and r.method == "POST" else None)
        page.goto("http://localhost:4400/qg/")
        page.wait_for_function("() => window.__qgPret", timeout=60000)
        page.click(".onglets button[data-vue='emails']")
        page.wait_for_selector("#ml .ml-liste" if tel else "#ml .ml-nav", timeout=20000)  # téléphone : une colonne (la liste)
        page.wait_for_timeout(1500)
        page.screenshot(path=CAP / f"{nom}-1-atraiter.png")
        boutons = page.locator("#ml button", has_text="Tout")
        if boutons.count():
            boutons.first.click()
            page.wait_for_selector("#ml .ml-ligne", timeout=20000)
        n = page.locator(".ml-ligne").count()
        ok(f"{nom} : Réception (Tout) affiche les e-mails ({n})", n >= 10, n)
        page.screenshot(path=CAP / f"{nom}-2-tout.png")
        ok(f"{nom} : aucune action envoyée au serveur (lecture seule)", not ouverts, ouverts)
        ctx.close()
    nav.close()
ok("aucune erreur JavaScript", not erreurs, erreurs)
print(f"{bon}/{total}")
sys.exit(0 if bon == total else 1)
