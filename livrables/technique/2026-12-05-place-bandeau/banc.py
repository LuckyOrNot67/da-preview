#!/usr/bin/env python3
"""Banc de Sam (2026-12-05) : « garder sa place au rafraîchissement » + bandeau « Plus de crédits » + retour du bouton Relancer.

Usage : python3 livrables/technique/2026-12-05-place-bandeau/banc.py
Travaille sur une COPIE de qg/ et d'etat.json (le vrai état n'est jamais touché). Ordinateur + téléphone.
GitHub est simulé (page.route) pour le bouton Relancer : rien ne part nulle part.
"""
import base64, functools, http.server, json, shutil, sys, tempfile, threading
from datetime import datetime, timedelta, timezone
from pathlib import Path

RACINE = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(RACINE / "outils"))
import tester_qg as T  # noqa: E402

SORTIE = Path(__file__).resolve().parent
ISO = lambda d: d.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def main():
    from playwright.sync_api import sync_playwright
    copie = Path(tempfile.mkdtemp(prefix="qg-banc-"))
    shutil.copytree(RACINE / "qg", copie / "qg")
    for sous in ("fonts", "img", "application/img"):
        if (RACINE / "site" / sous).is_dir():
            shutil.copytree(RACINE / "site" / sous, copie / "site" / sous)
    (copie / "entreprise").mkdir()
    base = json.loads((RACINE / "entreprise" / "etat.json").read_text(encoding="utf-8"))
    maintenant = datetime.now(timezone.utc)
    base["echecs"] = [{"id": "banc-bloquee", "agent": "sam", "pole": "technique", "texte": "Tâche du banc, bloquée", "etat": "bloqué", "date": ISO(maintenant), "relances": 0}]

    def ecrire_etat(limite):
        e = dict(base); e.pop("limite", None)
        if limite is not None:
            e["limite"] = limite
        (copie / "entreprise" / "etat.json").write_text(json.dumps(e, ensure_ascii=False), encoding="utf-8")
    ecrire_etat(None)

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

    with sync_playwright() as p:
        nav = p.chromium.launch(headless=True, args=T.ARGS)
        for nom, opts in T.VUES.items():
            ctx = nav.new_context(**opts)
            page = ctx.new_page()
            pe = []
            page.on("pageerror", lambda x, q=pe: q.append(str(x)))
            page.on("console", lambda m, q=pe: q.append(f"[console] {m.text}") if m.type == "error" and "GL Driver" not in m.text and "Failed to load resource" not in m.text else None)

            def charger(attente=3000):
                page.wait_for_selector("canvas", state="attached", timeout=15000)
                page.wait_for_timeout(attente)  # remise en place : quelques passes de 200 ms
                page.evaluate("() => { window.requestAnimationFrame = () => 0; }")

            def recharger():
                page.reload(wait_until="load"); charger()

            def clic(sel):
                T.cliquer(page, page.locator(sel))

            page.goto(url, wait_until="load"); charger(1500)
            vue_on = lambda: page.evaluate("() => document.querySelector('.onglets button.on')?.dataset.vue")
            ouvert = lambda: page.evaluate("() => !document.querySelector('#panneau').hidden")

            # A. Tâches, filtre « Tout », liste défilée
            try:
                clic(".onglets [data-vue=taches]"); clic("[data-act=statut][data-s=tous]")
                y = page.evaluate("() => { const l = document.querySelector('[data-sc=taches]'), P = document.querySelector('#panneau'); const z = l.scrollHeight > l.clientHeight + 10 ? l : P; z.scrollTop = Math.min(300, z.scrollHeight - z.clientHeight); z.dispatchEvent(new Event('scroll')); return [z === l ? 'liste' : 'panneau', z.scrollTop]; }")
                page.wait_for_timeout(1200); recharger()
                apres = page.evaluate("(q) => { const l = document.querySelector('[data-sc=taches]'), P = document.querySelector('#panneau'); return [(q === 'liste' ? l : P)?.scrollTop, document.querySelector('[data-act=statut].on')?.dataset.s]; }", y[0])
                sc(nom, "Tâches : onglet, filtre « Tout » et défilement gardés", vue_on() == "taches" and ouvert() and apres[1] == "tous" and abs((apres[0] or 0) - y[1]) <= 3, f"avant {y} après {apres}")
                page.screenshot(path=str(SORTIE / f"{nom}-taches-apres-rechargement.png"))
            except Exception as e:
                sc(nom, "Tâches : onglet, filtre « Tout » et défilement gardés", False, e)

            # B. Plan : une autre phase choisie
            try:
                clic(".onglets [data-vue=plan]")
                ph = page.evaluate("() => { const b = [...document.querySelectorAll('.ph')].find((x) => !x.classList.contains('sel')); return b?.dataset.id; }")
                clic(f".ph[data-id='{ph}']"); page.wait_for_timeout(600); recharger()
                sel = page.evaluate("() => document.querySelector('.ph.sel')?.dataset.id")
                sc(nom, "Plan : la phase choisie reste choisie", vue_on() == "plan" and sel == ph, f"{ph} → {sel}")
            except Exception as e:
                sc(nom, "Plan : la phase choisie reste choisie", False, e)

            # C. Cerveau : une note ouverte
            try:
                clic(".onglets [data-vue=cerveau]")
                n = page.evaluate("() => { const d = document.querySelector('details.theme'); d.open = true; return d.querySelector('[data-act=note]').dataset.n; }")
                clic(f"[data-act=note][data-n='{n}']"); page.wait_for_timeout(600); recharger()
                lu = page.evaluate("() => [document.querySelector('#cv-lecture .cv-tete b')?.textContent, document.querySelector('.cv-cols')?.classList.contains('ouvert')]")
                sc(nom, "Cerveau : la note ouverte reste ouverte", vue_on() == "cerveau" and lu[0] == n.removesuffix(".md") and lu[1], f"{n} → {lu}")
                page.screenshot(path=str(SORTIE / f"{nom}-cerveau-apres-rechargement.png"))
            except Exception as e:
                sc(nom, "Cerveau : la note ouverte reste ouverte", False, e)

            # D. Profil de Sam, sous-onglet Cerveau
            try:
                page.evaluate("() => { const b = document.createElement('button'); b.dataset.act = 'profil'; b.dataset.id = 'sam'; b.id = 'banc-pf'; b.textContent = 'banc'; b.style.cssText = 'position:fixed;z-index:99;left:0;bottom:0'; document.body.append(b); }")
                clic("#banc-pf"); clic("[data-act=fp-onglet][data-t=cerveau]"); page.wait_for_timeout(600); recharger()
                pf = page.evaluate("() => [document.querySelector('#panneau .p-haut h2')?.textContent, document.querySelector('#panneau .pf-qui h2')?.textContent, JSON.parse(sessionStorage.getItem('adsmove-qg-place')).fpOnglet, document.querySelector('[data-act=fp-onglet].on, [data-act=fp-onglet][aria-selected=true], [data-act=fp-onglet][aria-pressed=true]')?.dataset.t]")
                sc(nom, "Profil de Sam, sous-onglet Cerveau gardé", ouvert() and pf[0] == "Profil" and pf[1] == "Sam" and pf[2] == "cerveau", pf)
                page.screenshot(path=str(SORTIE / f"{nom}-profil-apres-rechargement.png"))
            except Exception as e:
                sc(nom, "Profil de Sam, sous-onglet Cerveau gardé", False, e)

            # E. Conversation avec Sam : ce qu'il tape (agent + barre de Max) ; téléphone : le clavier ne s'ouvre pas seul
            try:
                page.evaluate("() => { const b = document.createElement('button'); b.dataset.act = 'msg'; b.dataset.id = 'sam'; b.id = 'banc-msg'; b.textContent = 'banc'; b.style.cssText = 'position:fixed;z-index:99;left:0;bottom:0'; document.body.append(b); }")
                clic(".onglets [data-vue=messages]"); clic("#banc-msg"); page.wait_for_selector("#msg", timeout=8000)
                page.fill("#msg", "brouillon du banc, pas fini"); page.evaluate("() => { const t = document.querySelector('#m-texte'); t.value = 'pour Max, pas fini'; t.dispatchEvent(new Event('input', { bubbles: true })); }")  # barre de Max cachée derrière le grand panneau sur ordinateur
                page.wait_for_timeout(600); recharger()
                r = page.evaluate("() => [document.querySelector('#msg')?.value, document.querySelector('#m-texte')?.value, document.activeElement?.id, document.querySelector('.onglets button.on')?.dataset.vue, document.querySelector('#panneau .c-haut b:not(.av)')?.textContent]")
                clavier_ok = nom == "ordinateur" or r[2] not in ("msg", "m-texte")
                sc(nom, "Messages : conversation avec Sam et textes tapés gardés" + (" (clavier fermé)" if nom == "telephone" else ""), r[0] == "brouillon du banc, pas fini" and r[1] == "pour Max, pas fini" and r[3] == "messages" and r[4] == "Sam" and clavier_ok, r)
                page.screenshot(path=str(SORTIE / f"{nom}-messages-apres-rechargement.png"))
                page.evaluate("() => { for (const s of ['#msg', '#m-texte']) { const t = document.querySelector(s); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); } }"); page.wait_for_timeout(300)
            except Exception as e:
                sc(nom, "Messages : conversation avec Sam et textes tapés gardés", False, e)

            # F. Élément disparu → bureau
            try:
                # au départ de la page, on écrit une place avec un agent qui n'existe pas (et on empêche le QG de l'écraser)
                page.evaluate("""() => { const f = (e) => { sessionStorage.setItem('adsmove-qg-place', JSON.stringify({ v: 1, vue: 'bureau', pan: { k: 'agent', id: 'fantome', mode: 'conv' } })); e.stopImmediatePropagation(); };
                  addEventListener('beforeunload', f, true); addEventListener('pagehide', f, true); document.addEventListener('visibilitychange', f, true); }""")
                avant = len(pe); recharger()
                sc(nom, "Agent disparu : retour au bureau, sans erreur", vue_on() == "bureau" and not ouvert() and len(pe) == avant, pe[avant:])
            except Exception as e:
                sc(nom, "Agent disparu : retour au bureau, sans erreur", False, e)

            # G. Bandeau « Plus de crédits »
            try:
                fin = maintenant + timedelta(hours=2)
                ecrire_etat({"jusqua": ISO(fin), "vu": ISO(maintenant)}); recharger()
                hh = page.evaluate("(d) => new Date(d).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' })", ISO(fin))
                t = page.evaluate("() => { const b = document.querySelector('#limite'); return [b && !b.hidden ? b.textContent : null]; }")[0]
                sc(nom, "Bandeau : « ça revient vers HH:MM »", t and "Plus de crédits" in t and hh in t, t)
                clic(".onglets [data-vue=taches]")
                geo = page.evaluate("() => [document.querySelector('#limite').getBoundingClientRect().bottom, document.querySelector('#panneau').getBoundingClientRect().top, document.querySelector('.barre').getBoundingClientRect().bottom, document.querySelector('#limite').getBoundingClientRect().top]")
                sc(nom, "Bandeau : sous la barre, le panneau ne le cache pas", geo[0] <= geo[1] and geo[3] >= geo[2], geo)
                pl = page.evaluate("() => [document.body.getBoundingClientRect().width, innerWidth, document.querySelector('#panneau').getBoundingClientRect().width]")
                sc(nom, "Bandeau : la page garde toute sa largeur (panneau normal)", abs(pl[0] - pl[1]) < 2 and pl[2] > 300, pl)
                page.screenshot(path=str(SORTIE / f"{nom}-bandeau-heure.png"))
                ecrire_etat({"jusqua": None, "vu": ISO(maintenant)}); recharger()
                t = page.evaluate("() => { const b = document.querySelector('#limite'); return b && !b.hidden ? b.textContent : null; }")
                sc(nom, "Bandeau : heure inconnue dite telle quelle", t and "pas connue" in t, t)
                page.screenshot(path=str(SORTIE / f"{nom}-bandeau-inconnue.png"))
                ecrire_etat({"jusqua": ISO(maintenant - timedelta(minutes=5)), "vu": ISO(maintenant - timedelta(hours=3))}); recharger()
                t = page.evaluate("() => [document.querySelector('#limite')?.hidden, document.body.classList.contains('sans-credits')]")
                sc(nom, "Bandeau : caché quand l'heure est passée", t[0] is True and t[1] is False, t)
                ecrire_etat(None); recharger()
                t = page.evaluate("() => document.querySelector('#limite')?.hidden")
                sc(nom, "Bandeau : caché sans limite", t is True, t)
            except Exception as e:
                sc(nom, "Bandeau", False, e)

            # H. Relancer : « Remise en file » ou « attend le retour des crédits » (GitHub simulé, rien ne part)
            for limite, attendu, court in ((None, "Remise en file", "Remise en file"), ({"jusqua": ISO(maintenant + timedelta(hours=1)), "vu": ISO(maintenant)}, "attend le retour des crédits", "Attend le retour des crédits")):
                titre = f"Relancer : « {court} »"
                try:
                    ecrire_etat(limite)

                    def route(r):
                        u = r.request.url
                        if r.request.method == "PUT":
                            return r.fulfill(status=201, body="{}", content_type="application/json")
                        if u.split("?")[0].endswith("/entreprise/boite"):
                            return r.fulfill(status=200, body="[]", content_type="application/json")
                        if "/entreprise/etat.json" in u:
                            return r.fulfill(status=200, body=(copie / "entreprise" / "etat.json").read_text(encoding="utf-8"), content_type="application/json")
                        return r.fulfill(status=404, body="{}")
                    page.unroute("https://api.github.com/**"); page.route("https://api.github.com/**", route)
                    page.evaluate("() => localStorage.setItem('adsmove-qg-cle', 'cle-du-banc')")
                    recharger()
                    if not page.evaluate("() => document.querySelector('.onglets button.on')?.dataset.vue === 'taches'"):
                        clic(".onglets [data-vue=taches]")
                    page.evaluate("() => { const d = document.querySelector('details.echecs:not(.aranger)'); if (d) d.open = true; }")
                    clic("[data-act=relancer][data-id=banc-bloquee]"); page.wait_for_timeout(800)
                    r = page.evaluate("() => [[...document.querySelectorAll('.notif.info small')].map((x) => x.textContent).join(' | '), document.querySelector('.echec .ok-r')?.textContent]")
                    sc(nom, titre, attendu in r[0] and r[1] == court, r)
                    page.screenshot(path=str(SORTIE / f"{nom}-relancer-{'credits' if limite else 'file'}.png"))
                except Exception as e:
                    sc(nom, titre, False, e)
                finally:
                    page.evaluate("() => localStorage.removeItem('adsmove-qg-cle')")
            page.unroute("https://api.github.com/**"); ecrire_etat(None)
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
