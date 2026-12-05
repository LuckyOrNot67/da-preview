#!/usr/bin/env python3
"""Relecture Léo (2026-12-05) : regarde l'onglet E-mails du VRAI QG (port 4400) en LECTURE SEULE.
Tout POST est bloqué ; aucun e-mail n'est ouvert ; aucune capture (vraies adresses). Affiche seulement des nombres.
Usage : ~/.adsmove-tests/bin/python livrables/technique/2026-12-05-messagerie/banc/regarder_vrai_qg_leo.py
"""
import sys

ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
VUES = {"ordinateur": dict(viewport={"width": 1440, "height": 900}),
        "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}


def main():
    from playwright.sync_api import sync_playwright
    bon = True
    with sync_playwright() as p:
        nav = p.chromium.launch(headless=True, args=ARGS)
        for nom, opts in VUES.items():
            ctx = nav.new_context(**opts); page = ctx.new_page(); err, posts = [], []
            page.route("**/*", lambda r, q=posts: (q.append(r.request.url), r.abort()) if r.request.method != "GET" else r.continue_())
            page.on("pageerror", lambda x, e=err: e.append(str(x)))
            page.goto("http://localhost:4400/qg/", wait_until="load")
            page.wait_for_selector('.onglets button[data-vue="emails"]', timeout=30000)
            page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
            page.wait_for_function("() => document.querySelector('#nb-mail') && !document.querySelector('#nb-mail').hidden", timeout=30000)
            page.locator('.onglets button[data-vue="emails"]').first.evaluate("el => el.click()")
            page.wait_for_selector("#em-sous button", timeout=15000); page.wait_for_timeout(1500)
            parts = [x.split("\n")[0] for x in page.locator("#em-sous button").all_inner_texts()]
            page.locator('#em-sous [data-o="recus"]').evaluate("el => el.click()"); page.wait_for_timeout(1500)
            nr = page.locator("#mx-liste .mx-l").count()
            page.locator('#em-sous [data-o="envoyes"]').evaluate("el => el.click()"); page.wait_for_timeout(3000)
            ne = page.locator("#mx-liste .mx-l").count()
            ecrire = page.locator(".em-ecrire").is_visible()
            print(f"{nom} : parties={parts} reçus={nr} envoyés={ne} écrire={ecrire} posts_bloqués={len(posts)} erreurs={err}")
            bon = bon and not err and nr > 0 and ecrire and len(parts) == 4
            ctx.close()
        nav.close()
    print("OK" if bon else "À REGARDER")
    return 0 if bon else 1


if __name__ == "__main__":
    sys.exit(main())
