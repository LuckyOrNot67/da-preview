#!/usr/bin/env python3
"""Test du QG dans un navigateur sans écran (Chromium headless, Playwright).

Usage : python3 outils/tester_qg.py

- Travaille sur une COPIE (dossier temporaire) de qg/ et de entreprise/etat.json :
  le vrai état et le journal ne sont jamais modifiés.
- Serveur local sur un port libre, fermé à la fin (et au plus tard après 5 minutes).
- Vue ordinateur (1440x900) et vue téléphone (390x844, tactile) : erreurs de console,
  erreurs de page, requêtes en échec, captures d'écran.
- Options SwiftShader pour la 3D sans carte graphique (voir CLAUDE.md).
- Résultat : livrables/technique/2026-12-04-tests-qg/ (captures + rapport.json).
- Ne télécharge rien : si Playwright ou Chromium manquent, le script le dit et s'arrête.
- Si `import playwright` échoue, il se relance tout seul avec ~/.adsmove-tests/bin/python (s'il existe).
"""
import functools, http.server, json, os, re, shutil, socketserver, sys, tempfile, threading
from datetime import datetime
from pathlib import Path

PY_TESTS = Path.home() / ".adsmove-tests" / "bin" / "python"  # Python de test (Playwright), sur le Mac de Lucas
RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / "livrables" / "technique" / "2026-12-04-tests-qg"
VUES = {
    "ordinateur": dict(viewport={"width": 1440, "height": 900}),
    "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True),
}
ARGS = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
# vues du QG à photographier : (nom du fichier, bouton à cliquer ou None)
ONGLETS = [("bureau", None), ("taches", "Tâches"), ("messages", "Messages"), ("plan", "Plan"), ("emails", "E-mails")]


class Silencieux(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def ecrire_etat(copie, modif):
    """Modifie l'état de la COPIE de test (jamais le vrai état ni le journal)."""
    p = copie / "entreprise" / "etat.json"
    e = json.loads(p.read_text(encoding="utf-8"))
    modif(e)
    p.write_text(json.dumps(e, ensure_ascii=False), encoding="utf-8")


def ajouter(copie, **x):
    x.setdefault("date", datetime.now().astimezone().isoformat(timespec="seconds"))
    ecrire_etat(copie, lambda e: e["journal"].append(x))


JS_EN_ROUTE = """() => { const q = __qg, a = q.AGENTS.find((x) => x.id === 'sam');
  q.partir(a, q.cafe, q.libre(q.cafe), 'va en pause', 'en pause'); }"""
# fait avancer la simulation jusqu'à ce que la condition soit vraie (au plus n pas de 0,05 s)
JS_JUSQUA = """([cond, n]) => { const q = __qg, a = q.AGENTS.find((x) => x.id === 'sam'); const f = new Function('q', 'a', 'return ' + cond);
  for (let i = 0; i < n && !f(q, a); i++) q.pas(1); return !!f(q, a); }"""


def scenarios(page, copie, nom, res, port):
    """Scénarios du bureau (tâche « en cours » seulement) et de « X est en train d'écrire… »."""
    def sc(titre, ok, detail=""):
        res.append({"scenario": titre, "ok": bool(ok), "detail": str(detail)})

    ecrire_etat(copie, lambda e: e.update(journal=[x for x in e["journal"] if x.get("type") != "tache"]))
    page.goto(f"http://127.0.0.1:{port}/qg/index.html", wait_until="load")
    page.wait_for_timeout(4000)
    ev = page.evaluate
    nb = lambda sel: page.locator(sel).count()
    fil = lambda: page.locator("#fil").inner_text()

    sc("sans tâche en cours : personne au bureau", ev("() => __qg.AGENTS.every((a) => !a.enCours)"))
    page.get_by_role("button", name="Messages").first.click(timeout=3000)
    page.wait_for_timeout(500)
    page.locator('[data-act="msg"][data-id="sam"]').first.click(timeout=3000)
    page.wait_for_timeout(500)
    sc("historique : jamais de « en train d'écrire »", nb("#fil .msg.saisie") == 0)

    # 1) un message d'agent : points animés, puis le message
    t1 = "Test un : le message arrive après les points."
    ajouter(copie, type="message", de="sam", a="lucas", texte=t1)
    ev("() => __qg.rafraichir()")
    page.wait_for_timeout(400)
    sc("message : « Sam est en train d'écrire » visible", nb("#fil .msg.saisie") == 1 and "Sam est en train d'écrire" in page.locator("#fil .msg.saisie").inner_text())
    sc("message : trois points animés", nb("#fil .msg.saisie .pts i") == 3)
    sc("message : texte caché pendant la saisie", t1 not in fil())
    page.screenshot(path=str(SORTIE / f"{nom}-saisie.png"))
    try:
        page.wait_for_function("() => !document.querySelector('#fil .msg.saisie')", timeout=8000)
    except Exception:
        pass
    sc("message : affiché après les points", t1 in fil() and nb("#fil .msg.saisie") == 0)

    # 2) deux messages d'affilée : une seule saisie à la fois, dans l'ordre
    t2, t3 = "Test deux : premier de la file.", "Test trois : second de la file."
    ajouter(copie, type="message", de="sam", a="lucas", texte=t2)
    ajouter(copie, type="message", de="sam", a="lucas", texte=t3)
    ev("() => __qg.rafraichir()")
    page.wait_for_timeout(400)
    sc("file : 2 messages en attente, 1 seule saisie affichée", ev("() => __qg.files.get('sam').length") == 2 and nb("#fil .msg.saisie") == 1)
    try:
        page.wait_for_function("(t) => document.querySelector('#fil').innerText.includes(t)", arg=t2, timeout=8000)
    except Exception:
        pass
    sc("file : le premier s'affiche, le second reste caché, la saisie continue", t2 in fil() and t3 not in fil() and nb("#fil .msg.saisie") == 1)
    try:
        page.wait_for_function("(t) => document.querySelector('#fil').innerText.includes(t)", arg=t3, timeout=8000)
    except Exception:
        pass
    page.wait_for_timeout(200)
    sc("file : le second s'affiche, plus de saisie", t3 in fil() and nb("#fil .msg.saisie") == 0)

    # 3) tâche « en cours » alors que Sam est à la cafétéria : il marche sans rien dire, puis « travaille »
    ev(JS_EN_ROUTE)
    ev(JS_JUSQUA, ["a.ici.L === q.cafe && !a.chemin.length", 6000])
    sc("Sam est arrivé à la cafétéria (sans tâche)", ev("() => { const a = __qg.AGENTS.find((x) => x.id === 'sam'); return a.ici.L === __qg.cafe && !a.chemin.length && !a.enCours; }"))
    avant = nb("#fil .msg.agent")
    ajouter(copie, type="tache", de="sam", id="test-bureau", etat="en cours", texte="Tâche de test")
    ev("() => __qg.rafraichir()")
    ev("() => __qg.pas(10)")
    page.wait_for_timeout(700)
    sc("tâche en cours : il rejoint son bureau", ev("() => { const a = __qg.AGENTS.find((x) => x.id === 'sam'); return a.enCours && a.appele; }"))
    sc("en marche : pas de « travaille » affiché", "Sam travaille" not in fil())
    ev(JS_JUSQUA, ["!a.chemin.length && a.ici.s === a.chezLui.s", 12000])
    page.wait_for_timeout(700)
    sc("au bureau : « Sam travaille »", "Sam travaille" in fil())
    sc("aucune bulle « je vais au bureau »", not re.search(r"je vais au bureau|va au bureau", page.inner_text("body"), re.I) and nb("#fil .msg.agent") == avant)

    # 4) tâche finie : plus de « travaille », il repart se balader
    ajouter(copie, type="tache", de="sam", id="test-bureau", etat="fait", texte="Tâche de test")
    ev("() => __qg.rafraichir()")
    page.wait_for_timeout(700)
    sc("tâche faite : plus de « travaille »", "Sam travaille" not in fil() and ev("() => !__qg.AGENTS.find((x) => x.id === 'sam').enCours"))
    ev(JS_JUSQUA, ["a.chemin.length > 0 || a.ici.s !== a.chezLui.s", 2000])
    sc("tâche faite : il part en balade", ev("() => { const a = __qg.AGENTS.find((x) => x.id === 'sam'); return a.chemin.length > 0 || a.ici.s !== a.chezLui.s; }"))

    # 5) une tâche s'ouvre pendant qu'il marche vers la cafétéria : il revient à son bureau
    ev(JS_JUSQUA, ["!a.chemin.length", 6000])
    ev(JS_EN_ROUTE)
    ev("() => __qg.pas(20)")
    ajouter(copie, type="tache", de="sam", id="test-bureau2", etat="en cours", texte="Deuxième tâche de test")
    ev("() => __qg.rafraichir()")
    ok = ev(JS_JUSQUA, ["!a.chemin.length && a.ici.s === a.chezLui.s && a.etat === 'travaille'", 15000])
    sc("tâche pendant la marche vers la cafétéria : retour au bureau", ok)
    sc("zéro file restante", ev("() => (__qg.files.get('sam')?.length ?? 0) === 0"))


def main():
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        # Sur le Mac de Lucas, Playwright vit dans un environnement à part (pip système bloqué par Homebrew) : on s'y relance.
        if os.path.realpath(sys.executable) != os.path.realpath(PY_TESTS) and os.access(PY_TESTS, os.X_OK) and not os.environ.get("ADSMOVE_TEST_RELANCE"):
            os.environ["ADSMOVE_TEST_RELANCE"] = "1"  # évite toute boucle
            os.execv(PY_TESTS, [str(PY_TESTS), *sys.argv])
        sys.exit("Playwright est introuvable (ni ici, ni dans " + str(PY_TESTS) + "). Rien n'est téléchargé. "
                 "Dis-le à Max : Lucas doit créer l'environnement de test (python3 -m venv ~/.adsmove-tests, puis son pip install playwright).")
    copie = Path(tempfile.mkdtemp(prefix="qg-test-"))
    shutil.copytree(RACINE / "qg", copie / "qg")
    (copie / "entreprise").mkdir()
    shutil.copy(RACINE / "entreprise" / "etat.json", copie / "entreprise" / "etat.json")
    SORTIE.mkdir(parents=True, exist_ok=True)

    serveur = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Silencieux, directory=str(copie)))
    port = serveur.server_address[1]
    threading.Thread(target=serveur.serve_forever, daemon=True).start()
    garde = threading.Timer(600, lambda: serveur.shutdown())  # fermeture automatique
    garde.daemon = True
    garde.start()

    rapport = {}
    try:
        with sync_playwright() as p:
            try:
                nav = p.chromium.launch(headless=True, args=ARGS)
            except Exception as e:
                sys.exit(f"Chromium introuvable ({str(e).splitlines()[0]}). Rien n'est téléchargé : signale-le à Max.")
            for nom, opts in VUES.items():
                ctx = nav.new_context(**opts)
                page = ctx.new_page()
                erreurs, echecs = [], []
                page.on("console", lambda m, e=erreurs: e.append(f"[{m.type}] {m.text}") if m.type in ("error", "warning") else None)
                page.on("pageerror", lambda x, e=erreurs: e.append(f"[pageerror] {x}"))
                page.on("requestfailed", lambda r, f=echecs: f.append(f"{r.url} : {r.failure}"))
                page.goto(f"http://127.0.0.1:{port}/qg/index.html", wait_until="load")
                page.wait_for_timeout(4000)  # 3D + notifications du chargement (1,2 s)
                for fichier, bouton in ONGLETS:
                    if bouton:
                        try:
                            page.get_by_role("button", name=bouton).first.click(timeout=3000)
                            page.wait_for_timeout(600)
                        except Exception as e:
                            erreurs.append(f"[test] clic « {bouton} » impossible : {str(e).splitlines()[0]}")
                            continue
                    page.screenshot(path=str(SORTIE / f"{nom}-{fichier}.png"))
                # menu « Ville »
                try:
                    page.get_by_role("button", name="Ville").first.click(timeout=3000)
                    page.wait_for_timeout(300)
                    page.screenshot(path=str(SORTIE / f"{nom}-menu-ville.png"))
                except Exception as e:
                    erreurs.append(f"[test] menu Ville : {str(e).splitlines()[0]}")
                rapport[nom] = {"erreurs_console": erreurs, "requetes_en_echec": echecs,
                                "toast": page.locator("#toast").count(), "canvas": page.locator("canvas").count()}
                # scénarios bureau / « en train d'écrire » : page neuve, données de test dans la copie
                res = []
                try:
                    scenarios(page, copie, nom, res, port)
                except Exception as e:
                    res.append({"scenario": "exécution des scénarios", "ok": False, "detail": str(e).splitlines()[0]})
                rapport[nom]["scenarios"] = res
                rapport[nom]["erreurs_console"] = erreurs
                ctx.close()
            nav.close()
    finally:
        garde.cancel()
        serveur.shutdown()
        serveur.server_close()
        shutil.rmtree(copie, ignore_errors=True)
    (SORTIE / "rapport.json").write_text(json.dumps(rapport, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(rapport, ensure_ascii=False, indent=2))
    print(f"Captures : {SORTIE}")
    for nom, v in rapport.items():
        for s in v.get("scenarios", []):
            print(("OK   " if s["ok"] else "ECHEC"), nom, "-", s["scenario"], s["detail"] if not s["ok"] else "")
    sys.exit(1 if any(v["erreurs_console"] or not all(s["ok"] for s in v.get("scenarios", [])) for v in rapport.values()) else 0)


if __name__ == "__main__":
    main()
