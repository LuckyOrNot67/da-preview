#!/usr/bin/env python3
"""Banc court (Sam, 2026-12-06) : texte du panneau de droite qui suit le sous-onglet Annonceurs/Conducteurs,
et liste vide qui dit pourquoi « Trouver des annonceurs » est grisé. Reprend le faux serveur du banc Prospection (données inventées)."""
import functools, http.server, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent / "2026-12-06-prospection" / "banc"))
from banc_ecran_sam import Faux, RACINE, ARGS

CAPT = ICI / "captures"; CAPT.mkdir(exist_ok=True)
res = []
def ok(nom, c, d=""): res.append(bool(c)); print(("OK   " if c else "ECHEC"), nom, "" if c else d)

class S(http.server.ThreadingHTTPServer): daemon_threads = True
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = S(("127.0.0.1", 0), functools.partial(Q, directory=str(RACINE))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

JS_SOUS = "(v) => document.querySelector(`[data-pa=sous][data-v=${v}]`).click()"
texte = lambda page: page.evaluate("() => document.querySelector('#pr-l').textContent")
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True, args=ARGS)
    for vue, opts in {"ordinateur": dict(viewport={"width": 1300, "height": 820}), "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}.items():
        F = Faux(); ctx = nav.new_context(**opts); page = ctx.new_page(); err = []
        page.on("pageerror", lambda x: err.append(str(x)))
        ctx.route(re.compile(r".*/api/.*"), F.gerer)
        page.goto(f"http://localhost:{port}/qg/index.html", wait_until="load")
        page.wait_for_function("() => window.__qgPret === true", timeout=30000)
        page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
        page.evaluate("() => document.querySelector('[data-vue=prospection]').click()")
        page.wait_for_selector("#pr-lignes .pr-ligne", timeout=10000)
        A, C = "tu tries les entreprises", "conducteurs qui porteront"
        ok(f"{vue} : Annonceurs → texte annonceurs", A in texte(page))
        page.evaluate(JS_SOUS, "conducteurs"); page.wait_for_timeout(400)
        ok(f"{vue} : Conducteurs → texte conducteurs", C in texte(page) and A not in texte(page), texte(page)[:120])
        if vue == "ordinateur": page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())"); page.screenshot(path=str(CAPT / f"{vue}-conducteurs.png"))
        page.evaluate(JS_SOUS, "annonceurs"); page.wait_for_timeout(400)
        ok(f"{vue} : retour Annonceurs → texte annonceurs", A in texte(page) and C not in texte(page), texte(page)[:120])
        # ouvrir puis fermer une fiche, puis changer de sous-onglet
        page.evaluate("() => document.querySelector('[data-pa=ouvrir]').click()"); page.wait_for_selector("#pr-l .pr-bloc", timeout=8000)
        page.evaluate("() => document.querySelector('[data-pa=retour]').click()"); page.wait_for_timeout(300)
        page.evaluate(JS_SOUS, "conducteurs"); page.wait_for_timeout(400)
        ok(f"{vue} : après fiche fermée, Conducteurs → texte conducteurs", C in texte(page), texte(page)[:120])
        # fiche conducteur ouverte puis Annonceurs directement
        page.evaluate("() => document.querySelector('[data-pa=ouvrir]').click()"); page.wait_for_selector("#pr-l .pr-bloc", timeout=8000)
        page.evaluate(JS_SOUS, "annonceurs"); page.wait_for_timeout(400)
        ok(f"{vue} : fiche conducteur ouverte puis Annonceurs → texte annonceurs", A in texte(page) and C not in texte(page), texte(page)[:120])
        page.evaluate(JS_SOUS, "conducteurs"); page.wait_for_timeout(400)
        ok(f"{vue} : et retour Conducteurs → texte conducteurs", C in texte(page), texte(page)[:120])
        page.evaluate(JS_SOUS, "annonceurs"); page.wait_for_timeout(400)
        # liste vide « à trier » : recherche coupée, puis lot en cours, puis possible
        for f in F.A.values(): f["statut"] = "ecarte"
        base = F.etat
        def etat_coupe(): e = base(); e["recherche"]["active"] = False; e["recherche"]["raison"] = "coupée"; return e
        vide = lambda: page.evaluate("() => document.querySelector('#pr-lignes').textContent")
        for nom, fn, attendu in [("coupée", etat_coupe, "La recherche est coupée"),
                                 ("plafond", lambda: (lambda e: (e["recherche"]["semaine"].update(lances=4), e)[1])(base()), "plafond"),
                                 ("possible", base, "Clique sur « Trouver des annonceurs »")]:
            F.etat = fn
            page.evaluate("() => window.__qg?.rafraichir?.()"); page.evaluate(JS_SOUS, "conducteurs"); page.wait_for_timeout(300); page.evaluate(JS_SOUS, "annonceurs")
            page.wait_for_function("(t) => document.querySelector('#pr-lignes').textContent.includes(t)", arg=attendu, timeout=8000) if True else None
            ok(f"{vue} : liste vide, recherche {nom}", attendu in vide() and (nom == "possible" or "Clique" not in vide()), vide())
            if nom == "coupée": page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())"); page.screenshot(path=str(CAPT / f"{vue}-liste-vide-coupee.png"))
        ok(f"{vue} : aucune erreur de page", not err, " | ".join(err))
        ctx.close()
srv.shutdown()
print(f"{sum(res)}/{len(res)}"); sys.exit(0 if all(res) else 1)
