#!/usr/bin/env python3
"""Test en vrai (Léo, 2026-12-04) : chrono des tâches qui avance sans nouvelle ligne de journal ; icône « nouvelle version »
éteinte tant que la Technique travaille, allumée quand elle a fini (décision de Lucas « mise à jour en un seul coup ») ;
brouillon gardé au clic ; onglet Tâches en colonne fine ; onglet actif visible sur téléphone.

Usage : ~/.adsmove-tests/bin/python livrables/technique/2026-12-04-leo-relecture-da/test_chrono_version.py
Travaille sur une COPIE (dossier temporaire) servie par le vrai serveur de outils/local.py (sans ses tâches de fond :
aucun Max lancé, aucune sauvegarde GitHub). Le vrai dépôt n'est jamais modifié.
"""
import datetime, functools, json, shutil, sys, tempfile, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

RACINE = Path(__file__).resolve().parents[3]
SORTIE = Path(__file__).resolve().parent
sys.path.insert(0, str(RACINE / "outils"))
import local  # noqa: E402

copie = Path(tempfile.mkdtemp(prefix="qg-leo-"))
shutil.copytree(RACINE / "qg", copie / "qg")
for sous in ("fonts", "img", "application/img"):
    if (RACINE / "site" / sous).is_dir():
        shutil.copytree(RACINE / "site" / sous, copie / "site" / sous)
(copie / "entreprise").mkdir()
etat = json.loads((RACINE / "entreprise" / "etat.json").read_text(encoding="utf8"))
ici = datetime.datetime.now(datetime.timezone.utc)
iso = lambda m: (ici - datetime.timedelta(minutes=m, seconds=30)).isoformat()
# deux tâches de test : Sam depuis 2 min 30 ; Malo depuis 19 min 30 (doit passer « sans nouvelle » à 20 min, sans nouvelle ligne)
etat["journal"] += [
    {"date": iso(19), "type": "tache", "de": "malo", "id": "test-malo", "etat": "en cours", "texte": "TEST Malo silencieux"},
    {"date": iso(2), "type": "tache", "de": "sam", "id": "test-sam", "etat": "en cours", "texte": "TEST Sam chrono"},
]
# les vraies tâches « en cours » de la Technique (dont celle de Léo pendant ce test) sont fermées dans la copie
for x in list(etat["journal"]):
    if x.get("type") == "tache" and x.get("etat") == "en cours" and x.get("de") in ("axel", "leo", "sam", "malo") and not str(x.get("id", "")).startswith("test-"):
        etat["journal"].append({**x, "etat": "fait", "date": iso(30)})
etat["journal"].sort(key=lambda x: datetime.datetime.fromisoformat(x["date"].replace("Z", "+00:00")).timestamp())
ecrire = lambda: (copie / "entreprise" / "etat.json").write_text(json.dumps(etat, ensure_ascii=False), encoding="utf8")
ecrire()
local.RACINE = copie

class Serveur(local.ThreadingHTTPServer):  # plusieurs connexions à la fois (sinon Chrome reçoit des RESET)
    daemon_threads = True
    allow_reuse_address = True
    request_queue_size = 64


srv = Serveur(("127.0.0.1", 0), local.QG)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{port}/qg/"
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
res = []


def sc(t, ok, d=""):
    res.append((bool(ok), t, str(d)[:300]))
    print(("OK    " if ok else "ECHEC ") + t + (f"  [{d}]" if d else ""), flush=True)


def pills(page):
    return page.evaluate("() => [...document.querySelectorAll('#panneau .tl')].filter((b) => /TEST/.test(b.innerText)).map((b) => b.querySelector('.pill').innerText)")


with sync_playwright() as pw:
    nav = pw.chromium.launch(args=ARGS)
    # --- ordinateur : chrono + version + brouillon ---
    page = nav.new_page(viewport={"width": 1440, "height": 900})
    pe = []
    page.on("pageerror", lambda e: pe.append(str(e)))
    page.on("console", lambda m: pe.append("console : " + m.text) if m.type in ("warning", "error") and "QG" in m.text else None)
    page.goto(URL)
    page.wait_for_function("() => document.querySelector('#scene') && window.getComputedStyle(document.body).opacity !== '0'", timeout=20000)
    page.wait_for_timeout(2500)
    page.get_by_role("button", name="Tâches").first.evaluate("(b) => b.click()")
    page.wait_for_timeout(1200)
    largeur = page.evaluate("() => Math.round(document.querySelector('#panneau').getBoundingClientRect().width)")
    sc("Tâches en colonne fine (440 px) sur ordinateur", largeur == 440, f"{largeur} px")
    page.screenshot(path=str(SORTIE / "ordinateur-taches.png"))
    avant = pills(page)
    sc("deux tâches de test affichées", len(avant) == 2, avant)
    n0 = page.evaluate("() => document.querySelectorAll('#panneau .tl').length")
    # version : on change le code de la copie, sans « construire »
    page.locator("#m-texte").evaluate("(t) => { t.value = 'brouillon de test à garder'; t.dispatchEvent(new Event('input', { bubbles: true })); }")  # barre cachée sous le panneau : saisie par le DOM
    visible0 = page.evaluate("() => !document.querySelector('#maj-bt').hidden")
    etat["version_qg"] = "test-v2"; ecrire()  # du code a changé (« construire » refait), mais Sam travaille encore
    page.wait_for_timeout(4500)
    visible1 = page.evaluate("() => !document.querySelector('#maj-bt').hidden")
    sc("icône éteinte tant que la Technique travaille (code changé, Sam en cours)", not visible0 and not visible1, f"avant={visible0} pendant={visible1}")
    # chrono : on attend que la minute tourne deux fois, sans aucune nouvelle ligne de journal
    page.wait_for_timeout(65000)
    apres = pills(page)
    sc("le chrono avance sans nouvelle ligne de journal", avant != apres and any("3 min" in p or "4 min" in p for p in apres), f"{avant} → {apres}")
    sc("tâche silencieuse passée « sans nouvelle » toute seule à 20 min", any("sans nouvelle depuis 2" in p for p in apres), apres)
    sc("rien n'a été rechargé, saisie intacte", page.locator("#m-texte").input_value() == "brouillon de test à garder" and page.evaluate("() => document.querySelectorAll('#panneau .tl').length") == n0)
    page.screenshot(path=str(SORTIE / "ordinateur-taches-1min-apres.png"))
    etat["journal"].append({"date": datetime.datetime.now(datetime.timezone.utc).isoformat(), "type": "tache", "de": "sam", "id": "test-sam", "etat": "fait", "texte": "TEST Sam chrono"})
    etat["version_qg"] = "test-v3"; ecrire()  # Sam a fini
    page.wait_for_timeout(4500)
    print(page.evaluate("() => JSON.stringify(window.__dbg())"))
    sc("icône allumée quand la Technique a fini", page.evaluate("() => !document.querySelector('#maj-bt').hidden"))
    sc("toujours rien rechargé, saisie intacte", page.locator("#m-texte").input_value() == "brouillon de test à garder")
    page.locator("#maj-bt").evaluate("(b) => b.click()")
    page.wait_for_load_state("load")
    page.wait_for_timeout(3000)
    sc("après clic sur l'icône : brouillon à Max retrouvé", page.locator("#m-texte").input_value() == "brouillon de test à garder", page.locator("#m-texte").input_value())
    sc("après clic : icône de nouveau cachée", page.evaluate("() => document.querySelector('#maj-bt').hidden"))
    sc("ordinateur : aucune erreur de page", not pe, pe)
    page.close()
    # --- téléphone : Tâches + icône visible dans l'en-tête ---
    tel = nav.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pe2 = []
    tel.on("pageerror", lambda e: pe2.append(str(e)))
    tel.goto(URL)
    tel.wait_for_timeout(4000)
    tel.get_by_role("button", name="Tâches").first.evaluate("(b) => b.click()")
    tel.wait_for_timeout(1200)
    tel.wait_for_timeout(600)
    o = tel.evaluate("() => { const b = document.querySelector('.onglets button.on').getBoundingClientRect(), n = document.querySelector('.onglets').getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right), Math.round(n.left), Math.round(n.right)]; }")
    sc("téléphone : l'onglet ouvert (Tâches) est visible dans l'en-tête", o[0] >= o[2] - 1 and o[1] <= o[3] + 1, o)
    b = tel.evaluate("() => { const r = document.querySelector('#panneau').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)]; }")
    sc("téléphone : Tâches sur toute la largeur", b == [8, 374], b)
    tel.evaluate("() => { document.querySelector('#maj-bt').hidden = false; }")
    r = tel.evaluate("() => { const r = document.querySelector('#maj-bt').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.width)]; }")
    sc("téléphone : icône « nouvelle version » visible dans l'en-tête", r[2] > 20 and r[1] <= 390, r)
    tel.screenshot(path=str(SORTIE / "telephone-taches-icone.png"))
    sc("téléphone : aucune erreur de page", not pe2, pe2)
    nav.close()
srv.shutdown()
shutil.rmtree(copie, ignore_errors=True)
print(f"{sum(o for o, *_ in res)}/{len(res)} OK")
sys.exit(0 if all(o for o, *_ in res) else 1)
