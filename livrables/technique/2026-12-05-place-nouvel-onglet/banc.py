#!/usr/bin/env python3
"""Banc de Sam (2026-12-05) : la place gardée revient aussi dans un NOUVEL onglet (copie durable d'1 h).

Usage : python3 livrables/technique/2026-12-05-place-nouvel-onglet/banc.py
Travaille sur une COPIE de qg/ et d'etat.json. Ordinateur + téléphone. GitHub simulé (rien ne part).
"""
import functools, http.server, json, shutil, sys, tempfile, threading
from pathlib import Path

RACINE = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(RACINE / "outils"))
import tester_qg as T  # noqa: E402

SORTIE = Path(__file__).resolve().parent
ENVOYE = "Texte du banc deja envoye a Max 4242"
BROUILLON = "Brouillon du banc pour Sam, pas envoye"


def main():
    from playwright.sync_api import sync_playwright
    copie = Path(tempfile.mkdtemp(prefix="qg-banc-"))
    shutil.copytree(RACINE / "qg", copie / "qg")
    for sous in ("fonts", "img", "application/img"):
        if (RACINE / "site" / sous).is_dir():
            shutil.copytree(RACINE / "site" / sous, copie / "site" / sous)
    (copie / "entreprise").mkdir()
    shutil.copy(RACINE / "entreprise" / "etat.json", copie / "entreprise" / "etat.json")

    class Serveur(http.server.ThreadingHTTPServer):
        daemon_threads = True
        allow_reuse_address = True

    serveur = Serveur(("127.0.0.1", 0), functools.partial(T.Silencieux, directory=str(copie)))
    port = serveur.server_address[1]
    threading.Thread(target=serveur.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{port}/qg/index.html"
    res = []

    def sc(vue, titre, ok, detail=""):
        res.append({"vue": vue, "scenario": titre, "ok": bool(ok), "detail": str(detail)})

    def route(r):
        u = r.request.url
        if r.request.method == "PUT":
            return r.fulfill(status=201, body="{}", content_type="application/json")
        if u.split("?")[0].endswith("/entreprise/boite"):
            return r.fulfill(status=200, body="[]", content_type="application/json")
        if "/entreprise/etat.json" in u:
            return r.fulfill(status=200, body=(copie / "entreprise" / "etat.json").read_text(encoding="utf-8"), content_type="application/json")
        return r.fulfill(status=404, body="{}")

    with sync_playwright() as p:
        nav = p.chromium.launch(headless=True, args=T.ARGS)
        for nom, opts in T.VUES.items():
            ctx = nav.new_context(**opts)
            ctx.route("https://api.github.com/**", route)
            pe = []

            def onglet(attente=3000):
                for x in list(ctx.pages):
                    x.close()
                """un NOUVEL onglet (mémoire d'onglet vide, même navigateur), comme au lancement du QG"""
                pg = ctx.new_page()
                pg.on("pageerror", lambda x: pe.append(str(x)))
                pg.on("console", lambda m: pe.append(f"[console] {m.text}") if m.type == "error" and "GL Driver" not in m.text and "Failed to load resource" not in m.text else None)
                pg.goto(url, wait_until="load")
                pg.wait_for_selector("canvas", state="attached", timeout=15000)
                pg.wait_for_timeout(attente)
                pg.evaluate("() => { window.requestAnimationFrame = () => 0; }")
                return pg

            def fermer(pg):
                pg.wait_for_timeout(1300); pg.close()

            vue_on = lambda pg: pg.evaluate("() => document.querySelector('.onglets button.on')?.dataset.vue")
            ouvert = lambda pg: pg.evaluate("() => !document.querySelector('#panneau').hidden")
            clic = lambda pg, s: T.cliquer(pg, pg.locator(s))

            # A. Tâches + filtre « Tout » → nouvel onglet : même onglet, même filtre
            try:
                pg = onglet(1500)
                clic(pg, ".onglets [data-vue=taches]"); clic(pg, "[data-act=statut][data-s=tous]")
                fermer(pg); pg = onglet()
                r = [vue_on(pg), ouvert(pg), pg.evaluate("() => document.querySelector('[data-act=statut].on, [data-act=statut][aria-pressed=true]')?.dataset.s")]
                sc(nom, "Nouvel onglet : Tâches + filtre « Tout » retrouvés", r[0] == "taches" and r[1] and r[2] == "tous", r)
                pg.screenshot(path=str(SORTIE / f"{nom}-taches-nouvel-onglet.png"))
                fermer(pg)
            except Exception as e:
                sc(nom, "Nouvel onglet : Tâches", False, e)

            # B. Conversation avec Sam + brouillon → nouvel onglet : conversation ouverte, brouillon remis
            try:
                pg = onglet(1500)
                clic(pg, ".onglets [data-vue=messages]"); clic(pg, "[data-act=msg][data-id=sam]"); pg.wait_for_selector("#msg", timeout=5000)
                pg.fill("#msg", BROUILLON); fermer(pg); pg = onglet()
                r = [vue_on(pg), ouvert(pg), pg.evaluate("() => document.querySelector('#msg')?.value")]
                sc(nom, "Nouvel onglet : conversation + brouillon retrouvés", r[0] == "messages" and r[1] and r[2] == BROUILLON, r)
                pg.screenshot(path=str(SORTIE / f"{nom}-conversation-nouvel-onglet.png"))
                pg.fill("#msg", ""); pg.evaluate("() => document.querySelector('#msg').dispatchEvent(new Event('input', { bubbles: true }))"); fermer(pg)
            except Exception as e:
                sc(nom, "Nouvel onglet : conversation", False, e)

            # C. Texte envoyé à Max : ne revient jamais (ni par l'onglet suivant, ni par un vieil onglet qui l'aurait encore)
            try:
                pg = onglet(1500); pg.evaluate("() => localStorage.setItem('adsmove-qg-cle', 'cle-du-banc')"); pg.close(); pg = onglet()
                clic(pg, ".onglets [data-vue=bureau]"); pg.evaluate("() => { document.querySelector('#fermer')?.click(); }")
                pg.fill("#m-texte", ENVOYE); pg.wait_for_timeout(1300)
                avant = pg.evaluate("() => localStorage.getItem('adsmove-qg-place-d')")
                pg.evaluate("() => document.querySelector('#mission').requestSubmit()"); pg.wait_for_timeout(1500)
                apres = pg.evaluate("() => localStorage.getItem('adsmove-qg-place-d')")
                sc(nom, "Envoi : le texte quitte la copie durable", ENVOYE in (avant or "") and ENVOYE not in (apres or ""), [ENVOYE in (avant or ""), ENVOYE in (apres or "")])
                fermer(pg); pg = onglet()
                r = pg.evaluate("() => [document.querySelector('#m-texte').value, document.querySelector('#msg')?.value ?? '']")
                sc(nom, "Envoi : rien ne revient dans le nouvel onglet", ENVOYE not in r[0] + r[1], r)
                # vieil onglet caché qui aurait encore le texte : la copie le contient, le nouvel onglet ne le remet pas
                pg.evaluate(f"() => {{ const d = JSON.parse(localStorage.getItem('adsmove-qg-place-d')); d.max = {json.dumps(ENVOYE)}; d.t = Date.now(); localStorage.setItem('adsmove-qg-place-d', JSON.stringify(d)); }}")
                pg.close(); pg = onglet()
                r = pg.evaluate("() => document.querySelector('#m-texte').value")
                sc(nom, "Envoi : texte envoyé jamais remis, même s'il traîne dans la copie", r == "", r)
                pg.evaluate("() => localStorage.removeItem('adsmove-qg-cle')"); fermer(pg)
            except Exception as e:
                sc(nom, "Envoi", False, e)

            # D. Copie de plus d'1 h : ignorée (bureau, aucun panneau)
            try:
                pg = onglet(1500); clic(pg, ".onglets [data-vue=plan]"); pg.wait_for_timeout(1300)
                pg.evaluate("() => { addEventListener('pagehide', (e) => e.stopImmediatePropagation(), true); const d = JSON.parse(localStorage.getItem('adsmove-qg-place-d')); d.t = Date.now() - 3700000; localStorage.setItem('adsmove-qg-place-d', JSON.stringify(d)); window.setInterval = () => 0; }")
                # l'onglet ne doit plus réécrire la copie : on le ferme sans repasser par sa sauvegarde
                pg.evaluate("() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'adsmove-qg-place-d') return; return s.call(this, k, v); }; }")
                pg.close(); pg = onglet()
                r = [vue_on(pg), ouvert(pg)]
                sc(nom, "Copie de plus d'1 h ignorée", r[0] == "bureau" and not r[1], r)
                fermer(pg)
            except Exception as e:
                sc(nom, "Copie > 1 h", False, e)

            # E. Copie abîmée : ignorée sans planter
            for i, mauvais in enumerate(["{pas du json", "[1,2]", '{"v":1,"t":"x"}', '{"v":1,"t":' + "9" * 15 + "}", '{"v":1,"t":0,"vue":"taches"}']):
                try:
                    pg = onglet(800)
                    pg.evaluate("(m) => { const s = Storage.prototype.setItem; localStorage.setItem('adsmove-qg-place-d', m); Storage.prototype.setItem = function (k, v) { if (k === 'adsmove-qg-place-d') return; return s.call(this, k, v); }; }", mauvais)
                    pg.close(); n0 = len(pe); pg = onglet(1500)
                    r = [vue_on(pg), ouvert(pg), pe[n0:]]
                    sc(nom, f"Copie abîmée n°{i + 1} ignorée sans erreur", r[0] == "bureau" and not r[1] and not r[2], r)
                    pg.close()
                except Exception as e:
                    sc(nom, f"Copie abîmée n°{i + 1}", False, e)

            # F. La copie de l'onglet passe avant la copie durable
            try:
                pg = onglet(1500); clic(pg, ".onglets [data-vue=plan]"); pg.wait_for_timeout(1300)
                pg.evaluate("() => { const d = JSON.parse(localStorage.getItem('adsmove-qg-place-d')); d.vue = 'cerveau'; d.t = Date.now(); localStorage.setItem('adsmove-qg-place-d', JSON.stringify(d)); }")
                pg.reload(wait_until="load"); pg.wait_for_selector("canvas", state="attached"); pg.wait_for_timeout(3000)
                r = vue_on(pg)
                sc(nom, "Rechargement : la copie de l'onglet passe en premier", r == "plan", r)
                # G. un onglet caché n'écrase pas la copie durable
                pg.evaluate("() => Object.defineProperty(document, 'hidden', { get: () => true, configurable: true })")
                avant = pg.evaluate("() => JSON.parse(localStorage.getItem('adsmove-qg-place-d')).vue")
                clic(pg, ".onglets [data-vue=taches]"); pg.wait_for_timeout(1500)
                apres = pg.evaluate("() => JSON.parse(localStorage.getItem('adsmove-qg-place-d')).vue")
                sc(nom, "Onglet caché : n'écrase pas la copie durable", avant == "plan" and apres == "plan", [avant, apres])
                pg.close()
            except Exception as e:
                sc(nom, "Ordre des copies / onglet caché", False, e)

            # H. ce qui est gardé : que des repères + textes non envoyés (aucune adresse e-mail, aucune clé)
            try:
                pg = onglet(1500); pg.wait_for_timeout(1300)
                d = pg.evaluate("() => localStorage.getItem('adsmove-qg-place-d')") or ""
                sc(nom, "Copie durable : ni clé ni adresse e-mail", "cle-du-banc" not in d and "@" not in d, d[:200])
                pg.close()
            except Exception as e:
                sc(nom, "Contenu de la copie", False, e)

            sc(nom, "Aucune erreur de page", not pe, pe)
            ctx.close()
        nav.close()
    serveur.shutdown()
    (SORTIE / "rapport.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    for x in res:
        print(("OK   " if x["ok"] else "FAUX ") + f"{x['vue']:10} {x['scenario']}" + ("" if x["ok"] else f"  → {x['detail']}"))
    n = sum(x["ok"] for x in res)
    print(f"{n}/{len(res)}")
    sys.exit(0 if n == len(res) else 1)


if __name__ == "__main__":
    main()
