"""Banc écran « Supprimer un échec » (Sam, 2026-12-06) : qg/ servi depuis le disque, état copié avec 2 faux échecs,
/api/boite intercepté (rien n'arrive dans le vrai journal). Ordinateur + téléphone."""
import json, functools, http.server, threading, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parents[3]; OUT = Path(__file__).parent
etat = json.loads((R / "entreprise/etat.json").read_text())
FAUX = [{"id": "faux-echec-a", "agent": "sam", "pole": "technique", "texte": "Faux échec A (relancé 2 fois)", "date": "2026-12-06T08:00:00+01:00", "etat": "bloqué", "relances": 2},
        {"id": "faux-echec-b", "agent": "malo", "pole": "technique", "texte": "Faux échec B", "date": "2026-12-06T07:00:00+01:00", "etat": "raté", "relances": 0}]
etat["echecs"] = FAUX + etat.get("echecs", [])
H = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(R)))
H.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=H.serve_forever, daemon=True).start(); U = f"http://localhost:{H.server_port}/qg/"
VUES = {"ordinateur": dict(viewport={"width": 1440, "height": 900}), "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}
ok_n = ko = 0
def v(t, c):
    global ok_n, ko
    ok_n += bool(c); ko += (not c); print(("OK " if c else "KO ") + t)
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    for nom, o in VUES.items():
        print("--", nom); ctx = b.new_context(**o); pg = ctx.new_page(); boite = []; errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.route("**/entreprise/etat.json*", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(etat)))
        pg.route("**/api/etat", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"taches": []})))
        pg.route("**/api/boite", lambda r: (boite.append(json.loads(r.request.post_data)), r.fulfill(status=200, body="{}")))
        pg.goto(U); pg.wait_for_timeout(2500)
        pg.get_by_role("button", name="Tâches").first.evaluate("e => e.click()"); pg.wait_for_timeout(600)
        det = pg.locator("details.echecs:not(.aranger)")
        if not det.evaluate("d => d.open"): det.locator("summary").evaluate("e => e.click()")
        A = det.locator(".echec", has_text="Faux échec A"); B = det.locator(".echec", has_text="Faux échec B")
        v("A (2 relances) : pas de Relancer, mais Supprimer visible", A.locator('[data-act="relancer"]').count() == 0 and A.locator('[data-act="retirer"]').is_visible())
        v("B : Relancer et Supprimer côte à côte", B.locator('[data-act="relancer"]').is_visible() and B.locator('[data-act="retirer"]').is_visible())
        pg.screenshot(path=str(OUT / f"{nom}-1-avant.png"))
        A.locator('[data-act="retirer"]').evaluate("e => e.click()"); pg.wait_for_timeout(300)
        v("1er appui : bouton armé « Sûr ? Supprimer », rien envoyé", A.locator(".retirer.arme").inner_text() == "Sûr ? Supprimer" and not boite)
        pg.screenshot(path=str(OUT / f"{nom}-2-arme.png"))
        pg.wait_for_timeout(4400)
        v("sans 2e appui : désarmé après 4 s, rien envoyé", A.locator(".retirer.arme").count() == 0 and not boite)
        A.locator('[data-act="retirer"]').evaluate("e => e.click()"); pg.wait_for_timeout(200)
        A.locator('[data-act="retirer"]').evaluate("e => e.click()"); pg.wait_for_timeout(500)
        v("2e appui : ordre « retirer faux-echec-a » envoyé", [x.get("type") for x in boite] == ["retirer"] and boite[0].get("id") == "faux-echec-a")
        v("ligne A retirée tout de suite, B toujours là", det.locator(".echec", has_text="Faux échec A").count() == 0 and B.count() == 1)
        v("pastille passée à " + str(len(etat["echecs"]) - 1), det.locator(".pastille").inner_text() == str(len(etat["echecs"]) - 1))
        pg.wait_for_timeout(1500)
        v("A ne revient pas au rafraîchissement", det.locator(".echec", has_text="Faux échec A").count() == 0)
        pg.screenshot(path=str(OUT / f"{nom}-3-apres.png"))
        v("0 erreur de page", not errs) or print(errs)
        ctx.close()
    b.close()
H.shutdown(); print(f"{ok_n}/{ok_n + ko}"); sys.exit(1 if ko else 0)
