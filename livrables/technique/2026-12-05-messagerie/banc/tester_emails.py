#!/usr/bin/env python3
"""Banc de l'onglet E-mails réuni (Reçus, Envoyés, Brouillons, À valider + Écrire / Répondre). Sam, 2026-12-05.
FAUX serveurs seulement (faux_serveurs.py de Malo) : rien ne part vers l'extérieur, la vraie boîte n'est jamais touchée.

Usage : ~/.adsmove-tests/bin/python livrables/technique/2026-12-05-messagerie/banc/tester_emails.py   (code 0 = tout va bien)
Copie du dépôt (sans .git ni prive), faux `claude`, trousseau inexistant, local.py de la copie sur le port 4477.
Captures : banc/captures/emails-*.png
"""
import functools, http.server, json, os, shutil, subprocess, sys, tempfile, threading, time, urllib.request
from pathlib import Path

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[3]
SORTIE = ICI / "captures"
PORT, PI, PS = 4477, 4173, 4175
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
VUES = {"ordinateur": dict(viewport={"width": 1440, "height": 900}),
        "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}
res = []


def ok(t, c, d=""):
    res.append((t, bool(c), str(d)[:300]))
    print(("OK   " if c else "ÉCHEC ") + t + ("" if c else f"  → {d}"), flush=True)


def main():
    from playwright.sync_api import sync_playwright
    tmp = Path(tempfile.mkdtemp(prefix="mx-emails-"))
    copie, mails, log, faux = tmp / "depot", tmp / "mails", tmp / "log", tmp / "bin"
    shutil.copytree(RACINE, copie, ignore=shutil.ignore_patterns(".git", "prive", "node_modules", "captures", ".qg-servi*"))
    faux.mkdir()
    (faux / "claude").write_text("#!/bin/sh\nexit 0\n"); os.chmod(faux / "claude", 0o755)
    fs = subprocess.Popen([sys.executable, str(ICI / "faux_serveurs.py"), str(PI), str(PS), str(log)])
    env = {**os.environ, "PATH": f"{faux}:{os.environ['PATH']}", "PORT": str(PORT), "QG_SANS_SAUVEGARDE": "1",
           "ADSMOVE_TROUSSEAU": "adsmove-inexistant", "ADSMOVE_MESSAGERIE": str(mails),
           "ADSMOVE_IMAP_TEST": f"localhost:{PI}", "ADSMOVE_IMAP_TEST_COMPTE": "lucas@adsmove.be", "ADSMOVE_IMAP_TEST_MDP": "bon",
           "ADSMOVE_SMTP_TEST": f"localhost:{PS}"}
    srv = subprocess.Popen([sys.executable, str(copie / "outils" / "local.py")], cwd=copie, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    smtp = lambda: [json.loads(l) for l in (log / "smtp.jsonl").read_text().splitlines()] if (log / "smtp.jsonl").exists() else []
    brouillons = lambda: [json.loads(f.read_text()) for f in (mails / "brouillons").glob("b-*.json")] if (mails / "brouillons").exists() else []
    SORTIE.mkdir(exist_ok=True)
    try:
        for _ in range(100):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/etat", timeout=1); break
            except Exception:  # noqa: BLE001
                time.sleep(0.3)
        for _ in range(60):
            if (mails / "messages").exists() and len(list((mails / "messages").glob("*.json"))) == 2:
                break
            time.sleep(0.5)
        with sync_playwright() as p:
            nav = p.chromium.launch(headless=True, args=ARGS)
            for nom, opts in VUES.items():
                tel = nom == "telephone"
                ctx = nav.new_context(**opts); page = ctx.new_page(); err = []
                page.on("console", lambda m, e=err: e.append(f"[{m.type}] {m.text}") if m.type == "error" and "GL Driver" not in m.text and "Failed to load resource" not in m.text else None)
                page.on("pageerror", lambda x, e=err: e.append(f"[pageerror] {x}"))
                page.on("response", lambda r, e=err: e.append(f"[{r.status}] {r.url}") if r.status >= 400 and not (r.status == 422 and "/api/messagerie/envoyer" in r.url) else None)
                page.goto(f"http://localhost:{PORT}/qg/", wait_until="load")
                page.wait_for_selector('.onglets button[data-vue="emails"]', timeout=20000)
                page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
                clic = lambda sel: page.locator(sel).first.evaluate("el => el.click()")
                ok(f"{nom} : un seul onglet E-mails (plus d'onglet Messagerie)", page.locator('.onglets button[data-vue="messagerie"]').count() == 0
                   and page.locator('.onglets button', has_text="E-mails").count() == 1)
                page.wait_for_function("() => document.querySelector('#nb-mail') && !document.querySelector('#nb-mail').hidden", timeout=15000)
                b0 = page.locator("#nb-mail").inner_text()
                ok(f"{nom} : pastille E-mails = e-mails reçus non lus", b0 == ("2" if not tel else "1"), b0)
                clic('.onglets button[data-vue="emails"]')
                page.wait_for_selector("#em-sous button", timeout=8000); page.wait_for_timeout(800)
                parts = page.locator("#em-sous button").all_inner_texts()
                ok(f"{nom} : sous-parties Reçus / Envoyés / Brouillons / À valider", [x.split("\n")[0].strip().rstrip("0123456789").strip() for x in parts][:1] == ["Reçus"]
                   and any(x.startswith("Envoyés") for x in parts) and any(x.startswith("Brouillons") for x in parts) and any(x.startswith("À valider") for x in parts), parts)
                ok(f"{nom} : bouton Écrire visible", page.locator(".em-ecrire").is_visible())
                page.wait_for_selector(".mx-l", timeout=8000)
                ok(f"{nom} : Reçus = 2 faux e-mails", page.locator(".mx-l").count() == 2)
                page.screenshot(path=str(SORTIE / f"emails-{nom}-1-recus.png"))
                # ouvrir le 1er e-mail puis Répondre
                clic('.mx-l[data-uid="1"]'); page.wait_for_selector(".mx-corps", timeout=8000); page.wait_for_timeout(400)
                ok(f"{nom} : lecture + bouton Répondre", "Faux 1 contact" in page.locator("#mx-lecture").inner_text() and page.locator('[data-mx="repondre"]').is_visible())
                page.screenshot(path=str(SORTIE / f"emails-{nom}-2-lecture.png"))
                clic('[data-mx="repondre"]'); page.wait_for_selector("#em-form", timeout=8000); page.wait_for_timeout(400)
                f = page.evaluate("() => { const f = document.querySelector('#em-form'); return Object.fromEntries(['de','a','objet','texte'].map(k => [k, f.elements.namedItem(k).value])); }")
                ok(f"{nom} : réponse pré-remplie (De, À, Re:)", f["de"] == "contact@adsmove.be" and f["a"] == "client1@exemple.test" and f["objet"].startswith("Re: Faux 1 contact"), f)
                ok(f"{nom} : sous-partie Brouillons active", page.locator("#em-sous button.on").inner_text().startswith("Brouillons"))
                if tel:
                    ok("telephone : liste cachée pendant l'écriture", not page.locator("#mx-liste").is_visible())
                ta = page.locator('#em-form textarea[name="texte"]')
                ta.click(); ta.type("Ligne1", delay=5); ta.press("Enter"); ta.type("Ligne2", delay=5); page.wait_for_timeout(300)
                ok(f"{nom} : Entrée = nouvelle ligne (pas d'envoi, pas de rechargement)", ta.input_value() == "Ligne1\nLigne2" and page.locator("#em-form").count() == 1, ta.input_value())
                ok(f"{nom} : un seul micro (texte du message)", page.locator("#em-form .micro").count() == 1, page.locator("#em-form .micro").count())
                ta.fill(""); ta.type("Merci, je reviens vers vous é", delay=5)
                page.evaluate("() => { window.__ta = document.querySelector('#em-form textarea'); }")
                page.wait_for_timeout(1300)
                bs = [b for b in brouillons() if b.get("texte") == "Merci, je reviens vers vous é" and b.get("etat") == "brouillon"]
                ok(f"{nom} : brouillon enregistré pendant la frappe", len(bs) == 1, [b.get("texte") for b in brouillons()])
                # rafraîchissement automatique pendant la frappe : même champ, même texte, toujours le focus
                page.evaluate("() => window.dispatchEvent(new Event('focus'))"); page.wait_for_timeout(11500)
                meme = page.evaluate("() => { const t = document.querySelector('#em-form textarea'); return t === window.__ta && t.value === 'Merci, je reviens vers vous é' && document.activeElement === t; }")
                ok(f"{nom} : mises à jour automatiques sans toucher au texte tapé", meme)
                page.screenshot(path=str(SORTIE / f"emails-{nom}-3-reponse.png"))
                n0 = len(smtp())
                clic('#em-form [data-mx="envoyer"]'); page.wait_for_timeout(300)
                ok(f"{nom} : 1er appui = confirmation, rien d'envoyé", len(smtp()) == n0 and "Sûr" in page.locator('#em-form [data-mx="envoyer"]').inner_text())
                clic('#em-form [data-mx="envoyer"]')
                page.wait_for_function("() => document.querySelector('#em-sous button.on')?.textContent.startsWith('Envoyés')", timeout=15000); page.wait_for_timeout(800)
                s = smtp()
                ok(f"{nom} : 2e appui = un seul envoi, dans le fil", len(s) == n0 + 1 and "In-Reply-To: <m1@exemple.test>" in s[-1]["brut"] and "From: contact@adsmove.be" in s[-1]["brut"], len(s))
                ok(f"{nom} : l'envoyé apparaît dans Envoyés", "Re: Faux 1 contact" in page.locator("#mx-liste").inner_text(), page.locator("#mx-liste").inner_text()[:300])
                page.screenshot(path=str(SORTIE / f"emails-{nom}-4-envoyes.png"))
                # un envoyé venu d'ailleurs (webmail) s'ouvre
                page.locator(".mx-l", has_text="Envoye du webmail").first.evaluate("el => el.click()"); page.wait_for_timeout(900)
                ok(f"{nom} : lire un envoyé (copie de la boîte)", "vieux" in page.locator("#mx-lecture").inner_text(), page.locator("#mx-lecture").inner_text()[:200])
                if tel:
                    clic('#mx-lecture [data-mx="retour"]'); page.wait_for_timeout(300)
                # Écrire : adresse mal écrite → erreur en rouge, rien ne part ; corrigée → part
                clic(".em-ecrire"); page.wait_for_selector("#em-form", timeout=8000); page.wait_for_timeout(300)
                page.select_option('#em-form select[name="de"]', "info.annonceur@adsmove.be")
                page.fill('#em-form input[name="a"]', "pas-une-adresse"); page.fill('#em-form input[name="objet"]', f"Essai banc {nom}"); page.fill('#em-form textarea[name="texte"]', "Bonjour <b>pas du html</b>")
                n1 = len(smtp())
                clic('#em-form [data-mx="envoyer"]'); clic('#em-form [data-mx="envoyer"]'); page.wait_for_timeout(1500)
                e1 = page.locator("#em-err").inner_text()
                ok(f"{nom} : adresse mal écrite = erreur en rouge, rien envoyé", len(smtp()) == n1 and e1.startswith("Pas envoyé") and page.locator("#em-form").count() == 1, e1)
                ok(f"{nom} : le texte tapé est toujours là après l'erreur", page.locator('#em-form textarea[name="texte"]').input_value() == "Bonjour <b>pas du html</b>")
                page.screenshot(path=str(SORTIE / f"emails-{nom}-5-erreur.png"))
                page.fill('#em-form input[name="a"]', "jean@exemple.test")
                clic('#em-form [data-mx="envoyer"]'); clic('#em-form [data-mx="envoyer"]')
                page.wait_for_function("() => document.querySelector('#em-sous button.on')?.textContent.startsWith('Envoyés')", timeout=15000)
                s = smtp()
                ok(f"{nom} : nouvel e-mail parti depuis l'adresse choisie", len(s) == n1 + 1 and "From: info.annonceur@adsmove.be" in s[-1]["brut"] and s[-1]["a"] == ["jean@exemple.test"], s[-1]["a"] if s else s)
                # brouillon gardé puis supprimé
                clic(".em-ecrire"); page.wait_for_selector("#em-form", timeout=8000)
                page.fill('#em-form input[name="objet"]', f"Brouillon {nom}"); page.wait_for_timeout(1200)
                clic('#mx-lecture [data-mx="retour"]'); page.wait_for_timeout(400)
                ok(f"{nom} : brouillon gardé dans la liste", f"Brouillon {nom}" in page.locator("#mx-liste").inner_text())
                page.locator(".mx-l", has_text=f"Brouillon {nom}").first.evaluate("el => el.click()"); page.wait_for_selector("#em-form", timeout=8000)
                ok(f"{nom} : brouillon rouvert avec son objet", page.locator('#em-form input[name="objet"]').input_value() == f"Brouillon {nom}")
                clic('#em-form [data-mx="supprimer"]'); clic('#em-form [data-mx="supprimer"]'); page.wait_for_timeout(900)
                ok(f"{nom} : brouillon supprimé (2 appuis)", f"Brouillon {nom}" not in page.locator("#mx-liste").inner_text() and not any(b.get("objet") == f"Brouillon {nom}" for b in brouillons()))
                # À valider
                clic('#em-sous button[data-o="valider"]'); page.wait_for_timeout(500)
                ok(f"{nom} : À valider (e-mails des agents)", "préparés par les agents" in page.locator("#em-zone").inner_text())
                page.screenshot(path=str(SORTIE / f"emails-{nom}-6-valider.png"))
                ok(f"{nom} : aucun HTML d'e-mail injecté", page.evaluate("() => !document.querySelector('#panneau .mx-corps b, #panneau .mx-l b b')"))
                ok(f"{nom} : 0 erreur", not err, err)
                ctx.close()
            # QG servi sans local.py (comme en ligne) : seulement « À valider », pas d'Écrire
            st = tmp / "statique"
            shutil.copytree(copie / "qg", st / "qg"); shutil.copytree(copie / "site", st / "site"); (st / "entreprise").mkdir()
            shutil.copy(copie / "entreprise" / "etat.json", st / "entreprise" / "etat.json")
            h = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(type("S", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None}), directory=str(st)))
            threading.Thread(target=h.serve_forever, daemon=True).start()
            ctx = nav.new_context(**VUES["ordinateur"]); page = ctx.new_page(); err = []
            page.on("pageerror", lambda x, e=err: e.append(str(x)))
            page.goto(f"http://127.0.0.1:{h.server_address[1]}/qg/", wait_until="load"); page.wait_for_timeout(3000)
            page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
            for _ in range(20):
                page.locator('.onglets button[data-vue="emails"]').evaluate("el => el.click()"); page.wait_for_timeout(500)
                if page.locator("#em-sous button").count(): break
            parts = page.locator("#em-sous button").all_inner_texts()
            ok("en ligne : seulement « À valider », pas d'Écrire", len(parts) == 1 and parts[0].startswith("À valider") and not page.locator(".em-ecrire").is_visible(), parts)
            ok("en ligne : 0 erreur de page", not err, err)
            page.screenshot(path=str(SORTIE / "emails-en-ligne.png"))
            ctx.close(); h.shutdown(); nav.close()
    finally:
        srv.terminate(); srv.wait(10); fs.terminate(); fs.wait(10)
        shutil.rmtree(tmp, ignore_errors=True)
    ko = [r for r in res if not r[1]]
    print(f"\n{len(res) - len(ko)}/{len(res)} OK")
    sys.exit(1 if ko else 0)


if __name__ == "__main__":
    main()
