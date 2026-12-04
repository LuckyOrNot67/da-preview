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
- Ne teste PAS la 3D de la carte (déplacements, lieux, rendu) : règle de Lucas (2026-12-04), il signale lui-même
  les bugs 3D. On vérifie ce qui est par-dessus : chargement sans erreur, onglets (Plan, Tâches, Cerveau, Messages,
  E-mails), menu Ville, profil d'un agent (bouton injecté), parcours Messages → Sam → Profil. La 3D se charge mais on ne l'attend pas. Code 0 = tout va bien.
- Ne télécharge rien : si Playwright ou Chromium manquent, le script le dit et s'arrête.
- Si `import playwright` échoue, il se relance tout seul avec ~/.adsmove-tests/bin/python (s'il existe).
"""
import functools, http.server, json, os, shutil, sys, tempfile, threading
from pathlib import Path

PY_TESTS = Path.home() / ".adsmove-tests" / "bin" / "python"  # Python de test (Playwright), sur le Mac de Lucas
RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / "livrables" / "technique" / "2026-12-04-tests-qg"
VUES = {
    "ordinateur": dict(viewport={"width": 1440, "height": 900}),
    "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True),
}
# 3D sans carte graphique (SwiftShader). « --use-angle » marche sur Linux ET sur Mac ; l'ancien « --use-gl=swiftshader » n'est pas
# reconnu sur Mac : pas de WebGL, qg.js s'arrête net avant ses gestionnaires de clics, et tous les clics du test expirent.
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
# vues du QG à photographier : (nom du fichier, bouton à cliquer ou None)
ONGLETS = [("bureau", None), ("plan", "Plan"), ("taches", "Tâches"), ("cerveau", "Cerveau"), ("messages", "Messages"), ("emails", "E-mails")]


def cliquer(page, loc, delai=8000):
    """Clic par le DOM, après avoir attendu que le bouton soit visible. Le clic Playwright normal attend que le bouton soit « stable » :
    avec la 3D qui occupe la page (et le panneau qui se réaffiche), cet état n'arrive parfois jamais."""
    loc = loc.first
    loc.wait_for(state="visible", timeout=delai)
    loc.evaluate("(el) => el.click()", timeout=delai)
    # on attend la fin des fondus (animations CSS finies) : sinon la capture montre un panneau à moitié transparent
    loc.page.evaluate("""() => Promise.race([new Promise((r) => setTimeout(r, 1500)),
      new Promise((r) => setTimeout(r, 50)).then(() => Promise.all(document.getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))])""")


class Silencieux(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


PROFIL_OUVERT = "() => /derni.res t.ches/i.test(document.querySelector('#panneau')?.innerText || '')"


def verifier_profil(page, res, pe):
    """Profil de Sam, ouvert sans dépendre d'un autre écran : on injecte un bouton `data-act="profil" data-id="sam"` (le même que
    celui de la conversation) et on le clique. Puis : aucun modèle affiché en identifiant brut (« claude-… »)."""
    def sc(titre, ok, detail=""):
        res.append({"scenario": titre, "ok": bool(ok), "detail": str(detail)})
    avant = len(pe)
    try:
        page.evaluate("""() => { const b = document.createElement('button'); b.type = 'button'; b.id = 'test-profil';
          b.dataset.act = 'profil'; b.dataset.id = 'sam'; b.hidden = true; document.body.append(b); b.click(); b.remove(); }""")
        page.wait_for_function(PROFIL_OUVERT, timeout=8000)
        sc("profil : s'ouvre", not pe[avant:], "erreurs de page : " + " | ".join(pe[avant:]))
    except Exception as e:  # noqa: BLE001
        sc("profil : s'ouvre", False, str(e).splitlines()[0] + (" | erreurs de page : " + " | ".join(pe[avant:]) if pe[avant:] else ""))
    bruts = page.evaluate("() => fetch('../entreprise/etat.json').then((r) => r.json()).then((e) => e.agents.filter((a) => /^claude-/.test(a.modele)).map((a) => a.id))")
    sc("modèles écrits en clair (« Opus 5.5 », pas « claude-… »)", not bruts, ", ".join(bruts))


def verifier_conv_sam(page, res, pe):
    """Parcours réel : Messages → Sam (sa conversation, avec ses vrais messages) → bouton Profil.
    Note l'étape exacte qui casse et les erreurs de page survenues pendant le parcours."""
    avant, etape = len(pe), "début"
    try:
        page.evaluate("() => document.querySelector('[data-act=\"fermer\"]')?.click()")  # on repart d'un écran sans panneau
        etape = "onglet Messages"
        cliquer(page, page.get_by_role("button", name="Messages"))
        etape = "ligne « Sam » dans la liste"
        cliquer(page, page.locator('[data-act="msg"][data-id="sam"]'))
        etape = "conversation de Sam affichée"
        page.wait_for_selector("#panneau #fil", state="attached", timeout=8000)
        etape = "bouton Profil de la conversation"
        cliquer(page, page.locator('#panneau [data-act="profil"][data-id="sam"]'))
        etape = "profil affiché"
        page.wait_for_function(PROFIL_OUVERT, timeout=8000)
        etape = "fin"
    except Exception as e:  # noqa: BLE001
        res.append({"scenario": "Messages → Sam → Profil", "ok": False, "detail": f"bloqué à l'étape « {etape} » : {str(e).splitlines()[0]}"
                    + (" | erreurs de page : " + " | ".join(pe[avant:]) if pe[avant:] else "")})
        return
    res.append({"scenario": "Messages → Sam → Profil", "ok": not pe[avant:], "detail": "erreurs de page : " + " | ".join(pe[avant:])})


# Coches sous les messages de Lucas (« le double V est beugé », Lucas, 2026-12-04). Lignes de test ajoutées à la COPIE de l'état,
# datées en 2099 (après tout le vrai journal) : texte repère → (destinataire, champs, état attendu).
T = "2099-01-01T10:{:02d}:00+01:00"
COCHES_TEST = [
    ("TEST-COCHE-ancien-repondu", "sam", {"date": T.format(0)}, "Vu"),  # ancien message, sans « vu » : Sam a répondu après
    ("TEST-COCHE-vu-repondu", "sam", {"date": T.format(2), "vu": T.format(3)}, "Vu"),
    ("TEST-COCHE-vu-sans-reponse", "sam", {"date": T.format(10), "vu": T.format(11)}, "Transmis"),
    ("TEST-COCHE-ancien-sans-reponse", "sam", {"date": T.format(12)}, "Transmis"),
    ("TEST-COCHE-pas-lu", "sam", {"date": T.format(14), "a_traiter": True}, "Envoyé"),
    ("TEST-COCHE-max-lu", "max", {"date": T.format(20), "vu": T.format(21)}, "Vu"),
    ("TEST-COCHE-max-ancien", "max", {"date": T.format(22)}, "Vu"),
    ("TEST-COCHE-max-pas-lu", "max", {"date": T.format(24), "a_traiter": True}, "Envoyé"),
]
REPONSE_TEST = {"date": T.format(5), "type": "message", "de": "sam", "a": "lucas", "texte": "TEST-COCHE-reponse-de-sam"}


def lignes_coches():
    return [{"type": "message", "de": "lucas", "a": a, "texte": t, **champs} for t, a, champs, _ in COCHES_TEST] + [REPONSE_TEST]


def verifier_coches(page, res, pe, nom):
    """Ouvre les conversations de Sam et de Max et lit la coche sous chaque message de test (mot + classe + nombre de coches)."""
    avant, faux = len(pe), []
    for qui in ("sam", "max"):
        try:
            page.evaluate("() => document.querySelector('[data-act=\"fermer\"]')?.click()")
            cliquer(page, page.get_by_role("button", name="Messages"))
            cliquer(page, page.locator(f'[data-act="msg"][data-id="{qui}"]'))
            page.wait_for_selector("#panneau #fil", state="attached", timeout=8000)
        except Exception as e:  # noqa: BLE001
            faux.append(f"conversation {qui} : {str(e).splitlines()[0]}")
            continue
        lus = page.evaluate("""() => Object.fromEntries([...document.querySelectorAll('#panneau .msg.moi')].map((m) => {
            const t = m.nextElementSibling?.matches('time.accuse') ? m.nextElementSibling : null; return [m.querySelector('p')?.textContent || '',
            t ? { mot: t.dataset.mot, cls: t.className, n: t.querySelectorAll('path').length,
                  couleur: getComputedStyle(t).color } : null]; }))""")
        for texte, a, _, attendu in COCHES_TEST:
            if a != qui:
                continue
            v = lus.get(texte)
            classe = {"Envoyé": "env", "Transmis": "tr", "Vu": "vu"}[attendu]
            if not v or v["mot"] != attendu or classe not in v["cls"].split() or v["n"] != (1 if attendu == "Envoyé" else 2):
                faux.append(f"{texte} : attendu « {attendu} », lu {v}")
        page.screenshot(path=str(SORTIE / f"{nom}-coches-{qui}.png"))
    res.append({"scenario": "coches Envoyé / Transmis / Vu (Sam et Max)", "ok": not faux and not pe[avant:],
                "detail": " | ".join(faux + pe[avant:])})


def verifier_version_servie():
    """Le QG local du Mac (s'il tourne) : quelle version sert-il vraiment à Lucas (copie entreprise/.qg-servi), et l'icône de nouvelle
    version est-elle proposée (`prete`) ? Le test du navigateur, lui, porte sur qg/ : sans ce contrôle, un code juste peut rester
    invisible pour Lucas (2026-12-04). Information seulement : un agent Technique au travail bloque l'icône normalement."""
    import urllib.request
    sys.path.insert(0, str(RACINE / "outils"))
    import qg as journal_qg
    try:
        with urllib.request.urlopen("http://127.0.0.1:4400/api/etat", timeout=3) as r:
            etat = json.load(r).get("qg") or {}
    except Exception:  # noqa: BLE001
        return {"local": False, "message": "QG local éteint : rien à vérifier"}
    servie, prete = etat.get("servie"), bool(etat.get("prete"))
    vraie, copie = journal_qg.version_qg(RACINE / "qg"), journal_qg.version_qg(RACINE / "entreprise" / ".qg-servi")
    if servie != copie:
        msg = "ATTENTION : /api/etat annonce une version différente de la copie servie (le QG local tourne-t-il depuis un autre dossier ?)"
    elif servie == vraie:
        msg = "OK : Lucas voit la dernière version"
    elif prete:
        msg = "OK : nouvelle version prête, l'icône de flèches s'affiche chez Lucas (il clique)"
    else:
        msg = ("ATTENTION : Lucas voit une ancienne version et l'icône n'est pas proposée (fichiers modifiés il y a moins de 30 s, "
               "ou un agent Technique travaille encore : normal pendant une tâche, à revérifier après l'avoir fermée)")
    return {"local": True, "servie": servie, "copie_servie": copie, "qg": vraie, "prete": prete, "message": msg}


def main():
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        # Sur le Mac de Lucas, Playwright vit dans un environnement à part (pip système bloqué par Homebrew) : on s'y relance.
        # on compare l'environnement (sys.prefix), pas le chemin réel du programme : le python d'un venv est un lien vers celui de
        # Homebrew, même chemin réel, et l'ancien test ne se relançait donc jamais (2026-12-04)
        if Path(sys.prefix).resolve() != PY_TESTS.parent.parent.resolve() and os.access(PY_TESTS, os.X_OK) and not os.environ.get("ADSMOVE_TEST_RELANCE"):
            os.environ["ADSMOVE_TEST_RELANCE"] = "1"  # évite toute boucle
            os.execv(PY_TESTS, [str(PY_TESTS), *sys.argv])
        sys.exit("Playwright est introuvable (ni ici, ni dans " + str(PY_TESTS) + "). Rien n'est téléchargé. "
                 "Dis-le à Max : Lucas doit créer l'environnement de test (python3 -m venv ~/.adsmove-tests, puis son pip install playwright).")
    copie = Path(tempfile.mkdtemp(prefix="qg-test-"))
    shutil.copytree(RACINE / "qg", copie / "qg")
    for sous in ("fonts", "img", "application/img"):  # le QG charge polices, logo et photos des panneaux de la ville : sans eux, 404
        if (RACINE / "site" / sous).is_dir():
            shutil.copytree(RACINE / "site" / sous, copie / "site" / sous)
    (copie / "entreprise").mkdir()
    etat = json.loads((RACINE / "entreprise" / "etat.json").read_text(encoding="utf-8"))
    etat["journal"] = etat.get("journal", []) + lignes_coches()  # lignes de test des coches (copie seulement)
    (copie / "entreprise" / "etat.json").write_text(json.dumps(etat, ensure_ascii=False), encoding="utf-8")
    SORTIE.mkdir(parents=True, exist_ok=True)

    class Serveur(http.server.ThreadingHTTPServer):  # plusieurs connexions à la fois (Chrome en ouvre plusieurs : sinon RESET)
        daemon_threads = True
        allow_reuse_address = True
        request_queue_size = 64

    serveur = Serveur(("127.0.0.1", 0), functools.partial(Silencieux, directory=str(copie)))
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
                # « GL Driver Message » : bruit du moteur 3D logiciel (SwiftShader) pendant les captures, pas une erreur du QG
                # « Failed to load resource » ne dit pas quel fichier : on le relève plutôt par la réponse (adresse + code)
                page.on("console", lambda m, e=erreurs: e.append(f"[{m.type}] {m.text}") if m.type in ("error", "warning") and not m.text.startswith("Failed to load resource") and "GL Driver Message" not in m.text else None)
                # /api/etat répond 404 hors mode local : c'est le test normal du QG pour savoir s'il tourne sur le Mac, pas une erreur
                page.on("response", lambda r, e=erreurs: e.append(f"[{r.status}] {r.url}") if r.status >= 400 and not r.url.endswith("/api/etat") else None)
                pe = []  # erreurs de page seules, pour les rattacher à l'étape d'un scénario
                page.on("pageerror", lambda x, e=erreurs, q=pe: (e.append(f"[pageerror] {x}"), q.append(str(x))))
                page.on("requestfailed", lambda r, f=echecs: f.append(f"{r.url} : {r.failure}"))
                page.goto(f"http://127.0.0.1:{port}/qg/index.html", wait_until="load")
                # la 3D se charge mais on ne l'attend pas (règle de Lucas, 2026-12-04 : on ne teste que ce qui est par-dessus)
                page.wait_for_selector("canvas", state="attached", timeout=15000)
                if not page.evaluate("() => !!document.createElement('canvas').getContext('webgl2')"):
                    erreurs.append("[test] WebGL indisponible dans le navigateur de test : le QG ne peut pas démarrer, les clics qui suivent échoueront (cause = le navigateur de test, pas le QG)")
                page.wait_for_timeout(1500)  # notifications du chargement (1,2 s)
                # puis on fige la 3D (plus aucune image calculée) : sans carte graphique, chaque image coûte cher et ralentit chaque clic
                page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
                for fichier, bouton in ONGLETS:
                    if bouton:
                        try:
                            cliquer(page, page.get_by_role("button", name=bouton))
                            page.wait_for_selector("#panneau:not([hidden])", state="visible", timeout=8000)
                        except Exception as e:
                            erreurs.append(f"[test] clic « {bouton} » impossible : {str(e).splitlines()[0]}")
                            continue
                    page.screenshot(path=str(SORTIE / f"{nom}-{fichier}.png"))
                # menu « Ville »
                try:
                    cliquer(page, page.get_by_role("button", name="Ville"))
                    page.wait_for_selector("#ville-menu:not([hidden])", state="visible", timeout=8000)
                    page.screenshot(path=str(SORTIE / f"{nom}-menu-ville.png"))
                except Exception as e:
                    erreurs.append(f"[test] menu Ville : {str(e).splitlines()[0]}")
                res = []
                verifier_profil(page, res, pe)
                page.screenshot(path=str(SORTIE / f"{nom}-profil.png"))
                verifier_conv_sam(page, res, pe)
                page.screenshot(path=str(SORTIE / f"{nom}-conv-sam-profil.png"))
                verifier_coches(page, res, pe, nom)
                rapport[nom] = {"erreurs_console": erreurs, "requetes_en_echec": echecs, "scenarios": res,
                                "toast": page.locator("#toast").count(), "canvas": page.locator("canvas").count()}
                ctx.close()
            nav.close()
    finally:
        garde.cancel()
        serveur.shutdown()
        serveur.server_close()
        shutil.rmtree(copie, ignore_errors=True)
    version = verifier_version_servie()
    (SORTIE / "rapport.json").write_text(json.dumps({**rapport, "version_servie": version}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(rapport, ensure_ascii=False, indent=2))
    print(f"Captures : {SORTIE}")
    print("Version servie à Lucas :", version["message"], "" if not version["local"] else
          f"(servie {version['servie']}, qg/ {version['qg']}, prête {version['prete']})")
    for nom, v in rapport.items():
        for s in v.get("scenarios", []):
            print(("OK   " if s["ok"] else "ECHEC"), nom, "-", s["scenario"], s["detail"] if not s["ok"] else "")
    sys.exit(1 if any(v["erreurs_console"] or not all(s["ok"] for s in v.get("scenarios", [])) for v in rapport.values()) else 0)


if __name__ == "__main__":
    main()
