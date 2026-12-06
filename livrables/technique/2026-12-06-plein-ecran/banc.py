#!/usr/bin/env python3
"""Banc du plein écran (Sam, 2026-12-06) : E-mails, Messages, Plan en plein écran ; Cerveau, Tâches, Profil, Bureau inchangés.
3D allumée (SwiftShader). Copie de qg/ + état, rien de réel touché. Usage : ~/.adsmove-tests/bin/python livrables/technique/2026-12-06-plein-ecran/banc.py"""
import functools, http.server, json, shutil, sys, tempfile, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parents[3]; OUT = Path(__file__).parent / "captures"
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
VUES = {"ordinateur": dict(viewport={"width": 1440, "height": 900}),
        "petit-ordi": dict(viewport={"width": 1024, "height": 700}),
        "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
c = Path(tempfile.mkdtemp(prefix="plein-"))
shutil.copytree(R / "qg", c / "qg")
for s in ("fonts", "img", "application/img"):
    if (R / "site" / s).is_dir(): shutil.copytree(R / "site" / s, c / "site" / s)
(c / "entreprise").mkdir(); shutil.copy(R / "entreprise/etat.json", c / "entreprise/etat.json")
class Srv(http.server.ThreadingHTTPServer): daemon_threads = True
srv = Srv(("127.0.0.1", 0), functools.partial(S, directory=str(c))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
res = []
def ok(nom, cond, det=""): res.append((nom, bool(cond), det)); print(("OK   " if cond else "ECHEC"), nom, "" if cond else det)
ETAT = """() => { const P = document.querySelector('#panneau'), r = P.getBoundingClientRect(), cv = document.querySelector('#scene');
  return { ouvert: !P.hidden, plein: P.classList.contains('plein'), body: document.body.classList.contains('plein-ecran'), l: r.left, r: r.right, t: r.top, b: r.bottom,
  cvw: cv.clientWidth, cvpx: cv.width, bg: getComputedStyle(P).backgroundColor, w: innerWidth, h: innerHeight }; }"""
def clic(page, nom):
    page.get_by_role("button", name=nom, exact=False).first.evaluate("(e) => e.click()"); page.wait_for_timeout(900)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(headless=True, args=ARGS)
        for nv, o in VUES.items():
            ctx = nav.new_context(**o); page = ctx.new_page(); err = []
            page.on("pageerror", lambda x, e=err: e.append(str(x)))
            page.on("console", lambda m, e=err: e.append(m.text) if m.type == "error" and "GL Driver" not in m.text and "Failed to load resource" not in m.text else None)
            page.goto(f"http://127.0.0.1:{port}/qg/index.html"); page.wait_for_selector("canvas"); page.wait_for_timeout(2500)
            tel = nv == "telephone"
            for onglet in ("E-mails", "Messages", "Plan"):
                clic(page, onglet); page.wait_for_timeout(1800 if onglet == "Messages" else 600); e = page.evaluate(ETAT)
                ok(f"{nv} {onglet} : plein écran", e["ouvert"] and e["plein"] and e["body"], e)
                ok(f"{nv} {onglet} : fond plein sans transparence", e["bg"] == "rgb(12, 12, 15)", e["bg"])
                if tel:
                    ok(f"{nv} {onglet} : tout l'écran sous la barre", e["l"] <= 8 and e["r"] >= e["w"] - 8 and e["b"] >= e["h"] - 8 and 60 < e["t"] < 125, e)
                else:
                    bande = max(240, min(460, e["w"] * 0.25))
                    ok(f"{nv} {onglet} : bande de ville à gauche (~1/4)", abs(e["l"] - bande) < 2 and e["r"] >= e["w"] - 14, e)
                    ok(f"{nv} {onglet} : 3D dessinée seulement sur la bande", abs(e["cvw"] - (bande + 40)) < 2 and e["cvpx"] < e["w"], e)
                page.screenshot(path=str(OUT / f"{nv}-{onglet.lower().replace('-', '')}.png"))
            if not tel:
                # le point visé (agent de la conversation) est dans la bande visible
                clic(page, "Messages"); page.wait_for_timeout(1800)
                pos = page.evaluate("""() => { const q = window.__qg, P = document.querySelector('#panneau'), cv = document.querySelector('#scene');
                  const v = q.ctrl.target.clone().project(q.cam); return { x: (v.x + 1) / 2 * cv.clientWidth, bande: P.getBoundingClientRect().left }; }""")
                ok(f"{nv} caméra : le point visé est au milieu de la bande", 0 < pos["x"] < pos["bande"], pos)
            # Échap dans un champ : lâche le champ, garde le texte, ne ferme pas ; 2e Échap ferme
            clic(page, "Messages"); page.wait_for_timeout(1500)
            if tel:
                b = page.locator("#panneau .convs button, #panneau .convs [data-act]").first
                if b.count(): b.evaluate("(e) => e.click()"); page.wait_for_timeout(1200)
            z = page.locator("#panneau textarea:visible").first
            if z.count():
                z.fill("texte en cours ne pas perdre"); z.focus(); page.keyboard.press("Escape"); page.wait_for_timeout(300)
                e = page.evaluate(ETAT); v = z.input_value(); foc = page.evaluate("() => document.activeElement?.tagName")
                ok(f"{nv} Échap dans un champ : reste ouvert, texte gardé", e["ouvert"] and v == "texte en cours ne pas perdre" and foc != "TEXTAREA", (e["ouvert"], v, foc))
                z.fill(""); z.evaluate("(e) => e.blur()")
            else: ok(f"{nv} champ de conversation trouvé", False, "aucun textarea")
            page.keyboard.press("Escape"); page.wait_for_timeout(600); e = page.evaluate(ETAT)
            ok(f"{nv} Échap ferme et rend toute la ville", not e["ouvert"] and not e["body"] and e["cvw"] == e["w"], e)
            # croix
            clic(page, "E-mails"); page.locator("#panneau .fermer").first.evaluate("(e) => e.click()"); page.wait_for_timeout(600); e = page.evaluate(ETAT)
            ok(f"{nv} croix ferme le plein écran", not e["ouvert"] and not e["body"] and e["cvw"] == e["w"], e)
            # sections inchangées
            for onglet in ("Tâches", "Cerveau"):
                clic(page, onglet); e = page.evaluate(ETAT)
                ok(f"{nv} {onglet} : inchangé (pas plein écran)", e["ouvert"] and not e["plein"] and not e["body"] and e["cvw"] == e["w"], e)
            page.evaluate("() => { const b = document.createElement('button'); b.dataset.act = 'profil'; b.dataset.id = 'sam'; document.querySelector('#panneau').append(b); b.click(); }")
            page.wait_for_timeout(900); e = page.evaluate(ETAT)
            ok(f"{nv} Profil : inchangé", e["ouvert"] and not e["plein"] and not e["body"], e)
            page.screenshot(path=str(OUT / f"{nv}-profil.png"))
            # aller-retour rapide plein ↔ normal : la ville revient pleine largeur
            clic(page, "Plan"); clic(page, "Tâches"); clic(page, "E-mails"); clic(page, "Bureau"); page.wait_for_timeout(400); e = page.evaluate(ETAT)
            ok(f"{nv} retour au bureau : ville pleine page", not e["body"] and e["cvw"] == e["w"] and e["cvpx"] >= e["w"], e)
            ok(f"{nv} aucune erreur", not err, err)
            ctx.close()
        nav.close()
finally:
    srv.shutdown(); shutil.rmtree(c, ignore_errors=True)
n = sum(1 for r in res if r[1]); print(f"{n}/{len(res)}"); sys.exit(0 if n == len(res) else 1)
