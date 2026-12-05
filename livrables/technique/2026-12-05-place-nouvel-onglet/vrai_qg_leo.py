import sys, mimetypes
from pathlib import Path
sys.path.insert(0, "outils"); import tester_qg as T
from playwright.sync_api import sync_playwright
QG = Path("qg").resolve(); URL = "http://localhost:4400/qg/"
envoyes = []
def mes_fichiers(r):
    chemin = r.request.url.split("/qg/", 1)[1].split("?")[0] or "index.html"
    f = QG / chemin
    if not f.is_file(): return r.continue_()
    r.fulfill(status=200, body=f.read_bytes(), content_type=mimetypes.guess_type(str(f))[0] or "application/octet-stream")
def boite(r):
    envoyes.append(r.request.post_data); r.fulfill(status=200, body="{}", content_type="application/json")
res = []
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True, args=["--use-angle=metal"])
    for nom, opts in T.VUES.items():
        ctx = nav.new_context(**opts); ctx.route("http://localhost:4400/qg/**", mes_fichiers); ctx.route("http://localhost:4400/api/boite", boite)
        pe = []
        def onglet(att=3000):
            for x in list(ctx.pages): x.wait_for_timeout(1300); x.close()
            pg = ctx.new_page(); pg.on("pageerror", lambda e: pe.append(str(e)))
            pg.goto(URL, wait_until="load"); pg.wait_for_selector("canvas", state="attached", timeout=20000); pg.wait_for_timeout(att); return pg
        pg = onglet(2000)
        v = pg.evaluate("() => document.querySelector('script[src*=\"qg.js\"]').src"); res.append((nom, "mon code servi", "20261205v" in v, v))
        T.cliquer(pg, pg.locator(".onglets [data-vue=messages]")); pg.wait_for_timeout(600); T.cliquer(pg, pg.locator("[data-act=msg][data-id=leo]")); pg.wait_for_selector("#msg")
        pg.fill("#msg", "brouillon vrai QG banc"); pg = onglet()
        r = pg.evaluate("() => [document.querySelector('.onglets button.on')?.dataset.vue, document.querySelector('#panneau .tete, #panneau h2')?.textContent?.slice(0,40), document.querySelector('#msg')?.value]")
        res.append((nom, "nouvel onglet : Messages + Léo + brouillon", r[0] == "messages" and r[2] == "brouillon vrai QG banc", r))
        pg.screenshot(path=f"/tmp/leo-place/{nom}-vrai-qg-nouvel-onglet.png")
        pg.evaluate("() => document.querySelector('#ecrire').requestSubmit()"); pg.wait_for_timeout(1000)
        pg = onglet()
        r = pg.evaluate("() => [document.querySelector('#msg')?.value ?? '', document.querySelector('#m-texte').value, (localStorage.getItem('adsmove-qg-place-d') || '').includes('brouillon vrai QG')]")
        res.append((nom, "brouillon envoyé (intercepté) ne revient pas", r[0] == "" and r[1] == "" and not r[2], r))
        pg.evaluate("() => { const d = JSON.parse(localStorage.getItem('adsmove-qg-place-d')); d.t = Date.now() - 3700000; localStorage.setItem('adsmove-qg-place-d', JSON.stringify(d)); Storage.prototype.setItem = function () {}; }")
        pg.close(); pg = onglet()
        r = pg.evaluate("() => [document.querySelector('.onglets button.on')?.dataset.vue, document.querySelector('#panneau').hidden]")
        res.append((nom, "copie de plus d'1 h ignorée", r == ["bureau", True], r))
        pg.close(); pg = onglet()
        pg.evaluate("() => { localStorage.setItem('adsmove-qg-place-d', '{\"v\":1,\"t\":\"abc\",\"vue\":[1,2'); Storage.prototype.setItem = function () {}; }")
        pg.close(); pg = onglet()
        r = pg.evaluate("() => [document.querySelector('.onglets button.on')?.dataset.vue, document.querySelector('#panneau').hidden]")
        res.append((nom, "copie abîmée ignorée", r == ["bureau", True], r))
        # Léo : texte envoyé resté dans la copie de l'onglet (cas réponse grisée) -> ne revient pas au rafraîchissement
        pg.fill("#m-texte", "envoi test leo place"); pg.evaluate("() => document.querySelector('#mission').requestSubmit()"); pg.wait_for_timeout(800)
        pg.evaluate("() => { const o = JSON.parse(sessionStorage.getItem('adsmove-qg-place')); o.max = 'envoi test leo place'; sessionStorage.setItem('adsmove-qg-place', JSON.stringify(o)); Storage.prototype.setItem = function () {}; }")
        pg.reload(wait_until="load"); pg.wait_for_selector("canvas", state="attached", timeout=20000); pg.wait_for_timeout(3000)
        r = pg.evaluate("() => document.querySelector('#m-texte').value")
        res.append((nom, "rafraîchi : texte envoyé ne revient pas (copie de l'onglet)", r == "", r))
        res.append((nom, "aucune erreur de page", not pe, pe))
        ctx.close()
    nav.close()
for x in res: print("OK  " if x[2] else "FAUX", *x[:2], "" if x[2] else x[3])
print("envois interceptés (jamais partis) :", len(envoyes))
