#!/usr/bin/env python3
"""Relecture Léo (2026-12-05) : passer d'un brouillon à l'autre ne doit jamais montrer une ancienne version.
Cas : brouillons A et B ; on ouvre A, on tape, on attend l'enregistrement, on ouvre B puis A tout de suite (< 10 s).
A doit montrer ce qu'on a tapé. FAUX serveurs seulement (faux_serveurs.py), rien ne part.
Usage : ~/.adsmove-tests/bin/python livrables/technique/2026-12-05-messagerie/banc/tester_brouillons_leo.py
"""
import os, shutil, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[3]
PORT, PI, PS = 4478, 4183, 4185
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
VUES = {"ordinateur": dict(viewport={"width": 1440, "height": 900}),
        "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}
res = []


def ok(t, c, d=""):
    res.append(bool(c)); print(("OK   " if c else "ÉCHEC ") + t + ("" if c else f"  → {d}"), flush=True)


def main():
    from playwright.sync_api import sync_playwright
    tmp = Path(tempfile.mkdtemp(prefix="mx-leo-"))
    copie, mails, log, faux = tmp / "depot", tmp / "mails", tmp / "log", tmp / "bin"
    shutil.copytree(RACINE, copie, ignore=shutil.ignore_patterns(".git", "prive", "node_modules", "captures", ".qg-servi*"))
    faux.mkdir(); (faux / "claude").write_text("#!/bin/sh\nexit 0\n"); os.chmod(faux / "claude", 0o755)
    fs = subprocess.Popen([sys.executable, str(ICI / "faux_serveurs.py"), str(PI), str(PS), str(log)])
    env = {**os.environ, "PATH": f"{faux}:{os.environ['PATH']}", "PORT": str(PORT), "QG_SANS_SAUVEGARDE": "1",
           "ADSMOVE_TROUSSEAU": "adsmove-inexistant", "ADSMOVE_MESSAGERIE": str(mails),
           "ADSMOVE_IMAP_TEST": f"localhost:{PI}", "ADSMOVE_IMAP_TEST_COMPTE": "lucas@adsmove.be", "ADSMOVE_IMAP_TEST_MDP": "bon",
           "ADSMOVE_SMTP_TEST": f"localhost:{PS}"}
    srv = subprocess.Popen([sys.executable, str(copie / "outils" / "local.py")], cwd=copie, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(100):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/etat", timeout=1); break
            except Exception:  # noqa: BLE001
                time.sleep(0.3)
        with sync_playwright() as p:
            nav = p.chromium.launch(headless=True, args=ARGS)
            for nom, opts in VUES.items():
                ctx = nav.new_context(**opts); page = ctx.new_page(); err = []
                page.on("pageerror", lambda x, e=err: e.append(str(x)))
                page.goto(f"http://localhost:{PORT}/qg/", wait_until="load")
                page.wait_for_selector('.onglets button[data-vue="emails"]', timeout=20000)
                page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
                clic = lambda sel: page.locator(sel).first.evaluate("el => el.click()")
                page.wait_for_function("() => document.querySelector('#nb-mail') && !document.querySelector('#nb-mail').hidden", timeout=20000)
                clic('.onglets button[data-vue="emails"]')
                try:
                    page.wait_for_selector(".em-ecrire:not([hidden])", timeout=30000)
                except Exception:  # noqa: BLE001
                    print("erreurs :", err, page.evaluate("() => document.querySelector('#em-zone')?.innerText"), flush=True); raise
                # deux brouillons A et B
                for t in ("A", "B"):
                    clic(".em-ecrire"); page.wait_for_selector("#em-form", timeout=8000); page.wait_for_timeout(300)
                    page.locator('#em-form input[name="objet"]').fill(f"Obj {t} {nom}"); page.wait_for_timeout(1500)
                page.wait_for_timeout(11000)  # la liste se remet à jour au tour suivant (10 s)
                ids = page.evaluate("() => [...document.querySelectorAll('#mx-liste [data-mx=br]')].map(b => [b.dataset.id, b.innerText])")
                ida = next(i for i, x in ids if f"Obj A {nom}" in x); idb = next(i for i, x in ids if f"Obj B {nom}" in x)
                # ouvrir A, taper, attendre l'enregistrement, puis B, puis A tout de suite
                clic(f'[data-mx=br][data-id="{ida}"]'); page.wait_for_timeout(400)
                page.locator('#em-form textarea[name="texte"]').fill(f"texte tapé {nom}"); page.wait_for_timeout(1500)
                clic(f'[data-mx=br][data-id="{idb}"]'); page.wait_for_timeout(400)
                clic(f'[data-mx=br][data-id="{ida}"]'); page.wait_for_timeout(400)
                v = page.locator('#em-form textarea[name="texte"]').input_value()
                ok(f"{nom} : A rouvert montre le texte tapé", v == f"texte tapé {nom}", repr(v))
                ok(f"{nom} : 0 erreur", not err, err)
                # ménage : supprimer A et B
                for i in (ida, idb):
                    clic(f'[data-mx=br][data-id="{i}"]'); page.wait_for_timeout(300)
                    clic("[data-mx=supprimer]"); clic("[data-mx=supprimer]"); page.wait_for_timeout(600)
                ctx.close()
            nav.close()
    finally:
        srv.terminate(); fs.terminate(); shutil.rmtree(tmp, ignore_errors=True)
    print(f"\n{sum(res)}/{len(res)} OK")
    return 0 if all(res) else 1


if __name__ == "__main__":
    sys.exit(main())
