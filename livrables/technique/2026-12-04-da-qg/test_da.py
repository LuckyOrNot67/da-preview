import functools, http.server, json, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
RACINE = Path(sys.argv[1]); SORTIE = RACINE / "livrables/technique/2026-12-04-da-qg"; SORTIE.mkdir(parents=True, exist_ok=True)
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
VUES = {"ordinateur": dict(viewport={"width": 1440, "height": 900}), "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class S(http.server.ThreadingHTTPServer):
    daemon_threads = True; allow_reuse_address = True; request_queue_size = 64
srv = S(("127.0.0.1", 0), functools.partial(H, directory=str(RACINE))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
ETAT = json.loads((RACINE / "entreprise/etat.json").read_text(encoding="utf8"))
ETAT["courriers"] = [{"id": "test-1", "agent": "ines", "objet": "Objet de test (faux e-mail)", "de": "test@exemple.be", "a": "client@exemple.be", "corps": "Bonjour,\n\nCeci est un faux e-mail pour le test d'affichage.\n\nBien à vous", "date": "2026-12-04T09:00:00+01:00", "etat": "a_valider"}]
tour = {"n": 0}
def etat_route(route):
    tour["n"] += 1; e = dict(ETAT)
    e["journal"] = ETAT["journal"] + [{"date": f"2026-12-04T10:00:{i:02d}+01:00", "type": "message", "de": "sam", "a": "lucas", "texte": f"Message de test {i}"} for i in range(min(tour["n"] // 3, 50))]
    route.fulfill(status=200, content_type="application/json", body=json.dumps(e))
res = {}
def sc(nom, titre, ok, detail=""):
    res[nom].append((bool(ok), titre, str(detail)[:300]))
JS_CLIC = "(el) => el.click()"
FIN = """() => Promise.race([new Promise((r) => setTimeout(r, 1500)), new Promise((r) => setTimeout(r, 60)).then(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))])"""
def clic(page, sel, role=None):
    loc = (page.get_by_role("button", name=role) if role else page.locator(sel)).first
    loc.wait_for(state="visible", timeout=8000); loc.evaluate(JS_CLIC); page.evaluate(FIN)
def injecte(page, act, ident):
    page.evaluate("""([a, i]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.act = a; b.dataset.id = i; b.hidden = true; document.body.append(b); b.click(); b.remove(); }""", [act, ident]); page.evaluate(FIN)
BOITE = "() => { const r = document.querySelector('#panneau').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }"
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True, args=ARGS)
    for nom, opts in VUES.items():
        res[nom] = []; ctx = nav.new_context(**opts); page = ctx.new_page(); err = []
        page.on("console", lambda m, e=err: e.append(f"[{m.type}] {m.text}") if m.type in ("error", "warning") and "GL Driver" not in m.text and not m.text.startswith("Failed to load resource") else None)
        page.on("pageerror", lambda x, e=err: e.append(f"[pageerror] {x}"))
        page.on("response", lambda r, e=err: e.append(f"[{r.status}] {r.url}") if r.status >= 400 else None)
        page.route("**/api/etat", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"maj_locale": time.time(), "sauvegarde": {"derniere": time.time()}, "occupe": False, "pour": []})))
        page.route("**/entreprise/etat.json*", etat_route)
        page.route("**/api/boite", lambda r: r.fulfill(status=200, content_type="application/json", body="{}"))
        page.goto(f"http://127.0.0.1:{port}/qg/index.html", wait_until="load")
        page.wait_for_selector("#ville-bt", state="attached", timeout=60000); page.wait_for_timeout(1500)
        page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
        ordi = nom == "ordinateur"; W = opts["viewport"]["width"]
        page.screenshot(path=str(SORTIE / f"apres-{nom}-bureau.png"))
        # un seul fond
        fonds = page.evaluate("""() => { const b = document.createElement('button'); b.className = 'notif'; document.querySelector('.notifs').append(b);
          const r = ['.barre', '.ville-bt', '.ville-menu', '.mission', '#panneau', '.notif'].map((s) => { const e = document.querySelector(s), c = getComputedStyle(e); return [s, c.backgroundColor, c.backdropFilter]; }); b.remove(); return r; }""")
        sc(nom, "un seul fond partout", len({f[1] for f in fonds}) == 1, fonds)
        sc(nom, "flou : en-tête, Ville, barre du bas seulement", all((f[2] != "none") == (f[0] in (".barre", ".ville-bt", ".ville-menu", ".mission")) for f in fonds), fonds)
        tailles = {}
        for fichier, bouton in [("plan", "Plan"), ("taches", "Tâches"), ("cerveau", "Cerveau"), ("messages", "Messages"), ("emails", "E-mails")]:
            clic(page, None, bouton); page.wait_for_selector("#panneau:not([hidden])", state="visible", timeout=8000)
            page.screenshot(path=str(SORTIE / f"apres-{nom}-{fichier}.png")); tailles[fichier] = page.evaluate(BOITE)
            sc(nom, f"{fichier} : titre + croix communs", page.evaluate("() => !!document.querySelector('#panneau > .p-haut > h2') && !!document.querySelector('#panneau > .p-haut > .fermer')"))
            sc(nom, f"{fichier} : pas de débordement horizontal", page.evaluate("() => { const P = document.querySelector('#panneau'); return P.scrollWidth <= P.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; }"))
        # e-mails : la saisie d'un refus survit au rafraîchissement
        clic(page, '[data-act="mail-non"]'); page.locator("form.refus textarea").fill("à revoir : test de saisie")
        avant = tour["n"]; page.wait_for_function("(n) => document.querySelectorAll('#panneau').length && window.__t !== n", arg=0, timeout=1000) if False else None
        page.wait_for_timeout(9000)
        sc(nom, "e-mails : la saisie du refus est gardée après rafraîchissement", page.evaluate("() => { const t = document.querySelector('form.refus textarea'); return !!t && t.value === 'à revoir : test de saisie' && !t.closest('form').hidden; }"), f"tours {avant}->{tour['n']}")
        page.screenshot(path=str(SORTIE / f"apres-{nom}-emails-refus.png"))
        # plan : réponse à une question gardée
        clic(page, None, "Plan")
        if page.locator("#panneau form.repondre textarea").count():
            page.locator("#panneau form.repondre textarea").first.fill("ma réponse en cours"); page.wait_for_timeout(7000)
            sc(nom, "plan : réponse en cours gardée après rafraîchissement", page.evaluate("() => [...document.querySelectorAll('#panneau form.repondre textarea')].some((t) => t.value === 'ma réponse en cours')"))
        # messages → Sam
        clic(page, None, "Messages"); clic(page, '[data-act="msg"][data-id="sam"]'); page.wait_for_selector("#panneau #fil", state="attached")
        page.locator("#msg").fill("brouillon à ne pas perdre"); page.wait_for_timeout(7000)
        sc(nom, "messages : texte en cours gardé après rafraîchissement", page.evaluate("() => document.querySelector('#msg')?.value") == "brouillon à ne pas perdre")
        sc(nom, "messages : de nouveaux messages sont bien arrivés pendant la saisie", page.evaluate("() => /Message de test/.test(document.querySelector('#fil').innerText)"))
        # glisser pour répondre
        g = page.evaluate("""() => { const m = [...document.querySelectorAll('#fil .msg.glissable')].at(-1); if (!m) return 'aucun'; m.scrollIntoView({ block: 'center' }); const r = m.getBoundingClientRect(), x = r.left + 20, y = r.top + r.height / 2, o = (t, dx) => m.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x + dx, clientY: y, button: 0 }));
          o('pointerdown', 0); o('pointermove', 20); o('pointermove', 90); o('pointerup', 90); return !document.querySelector('#cite').hidden; }""")
        sc(nom, "messages : glisser un message ouvre la réponse", g is True, g)
        page.screenshot(path=str(SORTIE / f"apres-{nom}-messages-sam-reponse.png"))
        page.evaluate("() => document.querySelector('[data-act=\"cite-non\"]')?.click()")
        # dépôt de fichier
        d = page.evaluate("""() => { const P = document.querySelector('#panneau'), dt = new DataTransfer(); dt.items.add(new File(['bonjour'], 'essai.txt', { type: 'text/plain' }));
          P.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt })); const vu = getComputedStyle(document.querySelector('.depot')).display !== 'none';
          P.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); return [vu, document.querySelectorAll('#ecrire .pj-i').length]; }""")
        sc(nom, "messages : déposer un fichier l'ajoute à la zone d'écriture", d == [True, 1], d)
        page.evaluate("() => document.querySelector('#ecrire .pj-x')?.click()")
        # profil depuis Messages
        clic(page, '#panneau [data-act="profil"][data-id="sam"]'); page.wait_for_selector("#panneau .pf-tete")
        b1 = page.evaluate(BOITE); page.screenshot(path=str(SORTIE / f"apres-{nom}-profil.png"))
        sc(nom, "profil : même taille que Messages", b1 == tailles["messages"], f"{b1} / {tailles['messages']}")
        sc(nom, "profil : portrait rond du personnage", page.evaluate("() => { const p = document.querySelector('.pf-tete .portrait'); return !!p?.querySelector('svg') && getComputedStyle(p).borderRadius.startsWith('50') ; }"))
        sc(nom, "profil : nom, rôle, pôle, statut, à propos, tâches, forces, cerveau", page.evaluate("() => { const t = document.querySelector('#panneau').textContent; return ['Sam', 'Développeur du QG', 'Pôle Technique', \"Je m'appelle Sam\", 'Dernières tâches', 'Mes points forts', 'Mon cerveau'].filter((k) => !t.includes(k)); }") == [])
        if not ordi:
            page.evaluate("() => { document.querySelector('#panneau').scrollTop = 99999; }"); page.wait_for_timeout(200); page.screenshot(path=str(SORTIE / f"apres-{nom}-profil-bas.png"))
        else:
            page.evaluate("() => { document.querySelector('#panneau .p-corps').scrollTop = 99999; }"); page.wait_for_timeout(200); page.screenshot(path=str(SORTIE / f"apres-{nom}-profil-bas.png"))
        clic(page, '#panneau [data-act="fp-onglet"][data-t="cerveau"]'); page.wait_for_selector("#panneau .ag-cols")
        b2 = page.evaluate(BOITE); page.screenshot(path=str(SORTIE / f"apres-{nom}-profil-cerveau.png"))
        sc(nom, "profil : la taille ne bouge pas entre Profil et Cerveau", b1 == b2, f"{b1} / {b2}")
        clic(page, '#panneau [data-act="fp-note"][data-k="p:facons.md"]'); clic(page, '#panneau [data-act="fp-tout"]'); page.wait_for_timeout(800)
        page.screenshot(path=str(SORTIE / f"apres-{nom}-profil-cerveau-note.png"))
        sc(nom, "profil : note du cerveau lue en entier", page.evaluate("() => (document.querySelector('#ag-texte')?.textContent.length ?? 0) > 200"))
        sc(nom, "profil : pas de débordement horizontal", page.evaluate("() => { const P = document.querySelector('#panneau'); return P.scrollWidth <= P.clientWidth + 1; }"))
        clic(page, '#panneau [data-act="profil-fermer"]'); page.wait_for_selector("#panneau #fil", state="attached")
        sc(nom, "profil : la croix ramène à la conversation, brouillon intact", page.evaluate("() => document.querySelector('#msg')?.value") == "brouillon à ne pas perdre")
        # depuis la carte : conversation étroite, puis profil
        page.evaluate("() => document.querySelector('[data-act=\"fermer\"]')?.click()"); injecte(page, "agent", "lea"); page.wait_for_selector("#panneau #fil", state="attached")
        page.screenshot(path=str(SORTIE / f"apres-{nom}-conv-carte.png"))
        if ordi: sc(nom, "carte : conversation en panneau étroit", page.evaluate(BOITE)[2] == 380, page.evaluate(BOITE))
        clic(page, '#panneau [data-act="profil"][data-id="lea"]'); page.wait_for_selector("#panneau .pf-tete")
        sc(nom, "carte : profil même taille que Messages", page.evaluate(BOITE) == tailles["messages"], page.evaluate(BOITE)); page.screenshot(path=str(SORTIE / f"apres-{nom}-profil-lea.png"))
        clic(page, '#panneau [data-act="profil-fermer"]'); sc(nom, "carte : la croix du profil ramène à la conversation", page.evaluate("() => !!document.querySelector('#panneau #fil')"))
        injecte(page, "profil", "max"); page.wait_for_selector("#panneau .pf-tete"); page.screenshot(path=str(SORTIE / f"apres-{nom}-profil-max.png"))
        injecte(page, "pole", "technique"); page.screenshot(path=str(SORTIE / f"apres-{nom}-pole.png"))
        page.evaluate("() => document.querySelector('[data-act=\"fermer\"]')?.click()")
        clic(page, "#ville-bt"); page.screenshot(path=str(SORTIE / f"apres-{nom}-menu-ville.png")); clic(page, "#ville-bt")
        if not ordi: clic(page, "#voy-bt"); page.screenshot(path=str(SORTIE / f"apres-{nom}-voyants.png"))
        sc(nom, "aucune erreur dans la console", not err, " | ".join(err[:6]))
        ctx.close()
    nav.close()
srv.shutdown()
bad = 0
for nom, L in res.items():
    for ok, t, d in L:
        print("OK   " if ok else "ECHEC", nom, "-", t, "" if ok else d); bad += not ok
(SORTIE / "rapport-da.json").write_text(json.dumps({k: [{"ok": o, "scenario": t, "detail": d} for o, t, d in v] for k, v in res.items()}, ensure_ascii=False, indent=1), encoding="utf8")
sys.exit(1 if bad else 0)
