#!/usr/bin/env python3
"""Relecture Léo (2026-12-06) : le plein écran de Sam sur le VRAI QG (port 4400, vrais e-mails), avec le nouveau code de qg/ servi
depuis le disque (Playwright route) : le serveur de Lucas n'est pas touché. N'ouvre aucun e-mail, n'envoie rien, n'écrit aucun brouillon d'e-mail.
Usage : ~/.adsmove-tests/bin/python -u livrables/technique/2026-12-06-plein-ecran/banc_leo_vrai_qg.py"""
import mimetypes, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parents[3]; OUT = Path(__file__).parent / "captures"; OUT.mkdir(exist_ok=True)
URL = "http://localhost:4400/qg/"
res = []
def ok(nom, cond, det=""): res.append((nom, bool(cond))); print(("OK   " if cond else "ECHEC"), nom, "" if cond else det, flush=True)
def disque(route):
    chemin = route.request.url.split("localhost:4400/", 1)[1].split("?")[0] or "qg/index.html"
    if chemin.endswith("/"): chemin += "index.html"
    f = R / chemin
    if not f.is_file(): return route.continue_()
    route.fulfill(body=f.read_bytes(), content_type=mimetypes.guess_type(str(f))[0] or "application/octet-stream")
ETAT = """() => { const P = document.querySelector('#panneau'), r = P.getBoundingClientRect(), cv = document.querySelector('#scene');
  return { ouvert: !P.hidden, plein: P.classList.contains('plein'), body: document.body.classList.contains('plein-ecran'), l: Math.round(r.left), r: Math.round(r.right),
  cvw: cv.clientWidth, px: cv.width * cv.height, w: innerWidth, textes: P.innerText.slice(0, 160).replace(/\\s+/g, ' ') }; }"""
def onglet(page, nom):
    page.locator(".onglets button", has_text=nom).first.evaluate("(e) => e.click()"); page.wait_for_timeout(1500)
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True, args=["--use-angle=metal", "--ignore-gpu-blocklist"])
    for nv, o in {"ordinateur": dict(viewport={"width": 1440, "height": 900}),
                  "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}.items():
        ctx = nav.new_context(**o); page = ctx.new_page(); err = []
        page.route("**/qg/**", disque)
        page.on("pageerror", lambda x, e=err: e.append(str(x)))
        page.goto(URL); page.wait_for_selector("canvas"); page.wait_for_timeout(3000)
        v = page.evaluate("() => [...document.scripts].map(s => s.src).filter(s => s.includes('qg.js'))[0]")
        ok(f"{nv} nouveau code chargé (qg.js 20261206a)", "20261206a" in (v or ""), v)
        normal = page.evaluate(ETAT)
        for nom in ("E-mails", "Messages", "Plan"):
            onglet(page, nom); e = page.evaluate(ETAT)
            ok(f"{nv} {nom} plein écran", e["plein"] and e["body"], e)
            if nv == "ordinateur": ok(f"{nv} {nom} : 3D réduite à la bande ({e['px']} px contre {normal['px']})", e["px"] < normal["px"] * 0.4, e)
            page.screenshot(path=str(OUT / f"vrai-qg-{nv}-{nom.lower().replace('-', '')}.png"))
            if nom == "E-mails": ok(f"{nv} E-mails : vraies parties (Reçus, Envoyés…)", "Reçus" in page.locator("#em-sous").inner_text(), page.locator("#em-sous").inner_text())
        # Messages : texte en cours gardé après Échap, Échap, réouverture
        onglet(page, "Messages")
        if nv == "telephone":
            page.locator(".convs [data-id], .convs button").first.evaluate("(e) => e.click()"); page.wait_for_timeout(1200)
        m = page.locator("#msg")
        SEL = "() => document.querySelector('.convs button.sel')?.dataset.id"
        avant = page.evaluate(SEL)
        if m.count():
            m.fill("essai Léo, ne pas envoyer"); m.focus(); page.keyboard.press("Escape"); page.wait_for_timeout(300)
            e = page.evaluate(ETAT); ok(f"{nv} 1er Échap dans le champ : reste ouvert", e["ouvert"], e)
            page.keyboard.press("Escape"); page.wait_for_timeout(500); e = page.evaluate(ETAT)
            ok(f"{nv} 2e Échap : ferme, ville entière", not e["ouvert"] and not e["body"] and e["cvw"] == e["w"], e)
            onglet(page, "Messages")
            if nv == "telephone":
                page.locator(".convs [data-id], .convs button").first.evaluate("(e) => e.click()"); page.wait_for_timeout(1200)
            val = page.locator("#msg").input_value() if page.locator("#msg").count() else None
            apres = page.evaluate(SEL)
            if nv == "ordinateur" and apres != avant:
                print(f"     info : réouverture sur une autre discussion ({avant} → {apres}) ; je reviens sur {avant}", flush=True)
                page.locator(f".convs button[data-id='{avant}']").evaluate("(e) => e.click()"); page.wait_for_timeout(800)
                val = page.locator("#msg").input_value()
            ok(f"{nv} texte retrouvé à la réouverture", val == "essai Léo, ne pas envoyer", val)
            if page.locator("#msg").count(): page.locator("#msg").fill("")
        else: ok(f"{nv} champ de message trouvé", False)
        # passage direct d'une section pleine à une section normale
        onglet(page, "E-mails"); onglet(page, "Tâches"); e = page.evaluate(ETAT)
        ok(f"{nv} E-mails → Tâches : Tâches normal, ville entière", e["ouvert"] and not e["plein"] and not e["body"] and e["cvw"] == e["w"], e)
        onglet(page, "Cerveau"); e = page.evaluate(ETAT); ok(f"{nv} Cerveau normal", e["ouvert"] and not e["plein"] and not e["body"], e)
        if nv == "ordinateur":
            # clic dans la bande de ville (vide) avec E-mails ouvert
            onglet(page, "E-mails"); page.mouse.click(30, 860); page.wait_for_timeout(800); e = page.evaluate(ETAT)
            print("     info : clic dans la bande, panneau", "fermé" if not e["ouvert"] else "ouvert", flush=True)
            # fenêtre rétrécie en téléphone puis rouverte, section pleine ouverte
            onglet(page, "Plan"); page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(800)
            page.set_viewport_size({"width": 1440, "height": 900}); page.wait_for_timeout(800); e = page.evaluate(ETAT)
            ok(f"{nv} fenêtre rétrécie puis agrandie : bande remise", e["plein"] and e["body"] and e["l"] > 200, e)
            page.screenshot(path=str(OUT / "vrai-qg-ordinateur-apres-retaille.png"))
            page.locator("#panneau .fermer").first.evaluate("(e) => e.click()"); page.wait_for_timeout(600); e = page.evaluate(ETAT)
            ok(f"{nv} croix : ferme, ville entière", not e["ouvert"] and not e["body"] and e["cvw"] == e["w"], e)
        ok(f"{nv} aucune erreur", not err, err)
        ctx.close()
    nav.close()
print(f"{sum(c for _, c in res)}/{len(res)}"); sys.exit(0 if all(c for _, c in res) else 1)
