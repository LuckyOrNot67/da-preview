#!/usr/bin/env python3
"""Test de la partie « Reçus » de l'onglet E-mails du QG (Sam, 2026-12-05 ; onglet Messagerie réuni dans E-mails le même jour). FAUX e-mails seulement, jamais la vraie boîte.

Usage : ~/.adsmove-tests/bin/python livrables/technique/2026-12-05-messagerie/banc/tester_onglet.py

- Copie du dépôt dans un dossier temporaire (sans .git ni entreprise/prive), faux `claude` en tête du PATH,
  trousseau inexistant (aucun envoi possible), ADSMOVE_MESSAGERIE = dossier de faux e-mails (la relève refuse le vrai serveur : code 4).
- local.py de la copie sur le port 4455 (le QG de Lucas sur 4400 n'est pas touché).
- Ordinateur et téléphone : onglet visible, liste, filtres, lecture, « Reçu sur », lu/non lu (qg.json), interrupteur,
  contenu piégé (<img onerror>, <script>) affiché comme du texte, retour (téléphone), aucun bouton Envoyer, 0 erreur.
- Puis le même QG servi sans local.py (comme en ligne) : l'onglet doit rester caché.
Captures : livrables/technique/2026-12-05-messagerie/banc/captures/. Code 0 = tout va bien.
"""
import functools, http.server, json, os, shutil, subprocess, sys, tempfile, threading, time, urllib.request
from pathlib import Path

RACINE = Path(__file__).resolve().parents[4]
SORTIE = Path(__file__).resolve().parent / "captures"
PORT = 4455
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
VUES = {"ordinateur": dict(viewport={"width": 1440, "height": 900}),
        "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}
PIEGE = '<img src=x onerror="window.__piege=1"><script>window.__piege=2</script>'


def faux_mails(d):
    """Faux e-mails au format de releve.md (version 1). Adresses d'exemple, aucune vraie personne."""
    m = d / "messages"
    m.mkdir(parents=True)
    os.chmod(d, 0o700)
    L = [
        dict(uid=1, date="2026-12-01T09:10:00+01:00", de={"nom": "Garage Exemple", "adresse": "info@garage-exemple.test"},
             a=[{"nom": "", "adresse": "contact@adsmove.be"}], objet="Demande de devis pour 3 camionnettes",
             texte="Bonjour,\n\nNous avons 3 camionnettes et voudrions un devis.\n\nBonne journée,\nLe garage", boite="contact",
             adresses_recues=["contact@adsmove.be"], pieces=[{"nom": "flotte.pdf", "type": "application/pdf", "taille": 245000}], lu_sur_serveur=True),
        dict(uid=2, date="2026-12-03T14:02:00+01:00", de={"nom": "Boulangerie Test", "adresse": "pain@boulangerie.test"},
             a=[{"nom": "", "adresse": "info.annonceur@adsmove.be"}], cc=[{"nom": "", "adresse": "contact@adsmove.be"}],
             objet="Question sur les tarifs " + PIEGE, texte="Texte piégé : " + PIEGE + "\n" + ("Une longue ligne. " * 80),
             boite="contact", adresses_recues=["contact@adsmove.be", "info.annonceur@adsmove.be"]),
        dict(uid=3, date="2026-12-04T18:30:00+01:00", de={"nom": "", "adresse": "chauffeur@exemple.test"},
             a=[{"nom": "", "adresse": "info.conducteur@adsmove.be"}], objet="Je veux devenir conducteur",
             texte="Bonjour, j'ai une voiture et je roule beaucoup.", boite="info.conducteur", adresses_recues=["info.conducteur@adsmove.be"]),
        dict(uid=4, date="2026-12-05T07:40:00+01:00", de={"nom": "Lettre d'infos", "adresse": "news@exemple.test"},
             a=[], objet="", texte="", boite="a_trier", adresses_recues=[], sur_serveur=False),
        dict(uid=5, date="", de={"nom": "Partenaire Test", "adresse": "hello@partenaire.test"}, a=[{"nom": "", "adresse": "partenaires@adsmove.be"}],
             objet="Très gros fichier", texte="", boite="partenaires", adresses_recues=["partenaires@adsmove.be"], trop_gros=True),
    ]
    for x in L:
        x.setdefault("cc", []); x.setdefault("repondre_a", []); x.setdefault("pieces", []); x.setdefault("html", "<b>jamais affiché</b>")
        x.update(message_id=f"<{x['uid']}@test>", en_reponse_a="", references="", recu_le="2026-12-05T07:50:00+01:00", taille=1000,
                 sur_serveur=x.get("sur_serveur", True), lu_sur_serveur=x.get("lu_sur_serveur", False), notre_envoi=False)
        (m / f"{x['uid']}.json").write_text(json.dumps(x, ensure_ascii=False))
    (d / "etat.json").write_text(json.dumps({"version": 1, "uidvalidity": 77, "dernier_uid": 5, "derniere_releve": "2026-12-05T07:50:00+01:00", "nb": 5}))


def main():
    from playwright.sync_api import sync_playwright
    tmp = Path(tempfile.mkdtemp(prefix="mx-onglet-"))
    copie, mails, faux = tmp / "depot", tmp / "faux-mails", tmp / "bin"
    shutil.copytree(RACINE, copie, ignore=shutil.ignore_patterns(".git", "prive", "node_modules", "captures"))
    faux_mails(mails)
    faux.mkdir()
    (faux / "claude").write_text("#!/bin/sh\nexit 0\n"); os.chmod(faux / "claude", 0o755)
    env = {**os.environ, "PATH": f"{faux}:{os.environ['PATH']}", "PORT": str(PORT), "QG_SANS_SAUVEGARDE": "1",
           "ADSMOVE_TROUSSEAU": "adsmove-inexistant", "ADSMOVE_MESSAGERIE": str(mails)}
    env.pop("ADSMOVE_IMAP_TEST", None)
    srv = subprocess.Popen([sys.executable, str(copie / "outils" / "local.py")], cwd=copie, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    res = []
    SORTIE.mkdir(exist_ok=True)
    ok = lambda t, c, d="": res.append({"scenario": t, "ok": bool(c), "detail": str(d)})
    try:
        for _ in range(60):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/etat", timeout=1); break
            except Exception:  # noqa: BLE001
                time.sleep(0.5)
        with sync_playwright() as p:
            nav = p.chromium.launch(headless=True, args=ARGS)
            for nom, opts in VUES.items():
                (mails / "qg.json").unlink(missing_ok=True)
                ctx = nav.new_context(**opts); page = ctx.new_page(); err = []
                page.on("console", lambda m, e=err: e.append(f"[{m.type}] {m.text}") if m.type == "error" and "GL Driver" not in m.text else None)
                page.on("pageerror", lambda x, e=err: e.append(f"[pageerror] {x}"))
                page.on("response", lambda r, e=err: e.append(f"[{r.status}] {r.url}") if r.status >= 400 else None)
                page.goto(f"http://localhost:{PORT}/qg/", wait_until="load")
                page.wait_for_function("() => !document.querySelector('#nb-mail').hidden", timeout=20000)
                page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
                badge = page.locator("#nb-mail").inner_text()
                ok(f"{nom} : onglet E-mails + pastille non lus", badge == "5", badge)
                page.locator('.onglets button[data-vue="emails"]').evaluate("el => el.click()"); page.wait_for_selector("#em-sous button", timeout=8000); page.locator('#em-sous button[data-o="recus"]').evaluate("el => el.click()")
                page.wait_for_selector(".mx-l", timeout=8000); page.wait_for_timeout(600)
                ok(f"{nom} : 5 e-mails listés", page.locator(".mx-l").count() == 5)
                ok(f"{nom} : pas de bouton Envoyer en lecture (seulement dans Écrire / Répondre)", page.locator("#panneau").get_by_role("button", name="Envoyer", exact=True).count() == 0)
                page.screenshot(path=str(SORTIE / f"{nom}-1-liste.png"))
                # filtre « contact@ » puis « À trier »
                page.locator("#mx-filtres button", has_text="contact@").evaluate("el => el.click()")
                ok(f"{nom} : filtre contact@ = 2", page.locator(".mx-l").count() == 2)
                page.locator("#mx-filtres button", has_text="À trier").evaluate("el => el.click()")
                ok(f"{nom} : à trier = 1", page.locator(".mx-l").count() == 1)
                page.locator("#mx-filtres button", has_text="Toutes").evaluate("el => el.click()")
                # ouvrir l'e-mail piégé
                page.locator('.mx-l[data-uid="2"]').evaluate("el => el.click()")
                page.wait_for_selector(".mx-corps", timeout=8000); page.wait_for_timeout(700)
                txt = page.locator("#mx-lecture").inner_text()
                ok(f"{nom} : « Reçu sur » affiché", "Reçu sur" in txt and "info.annonceur@adsmove.be" in txt, txt[:200])
                ok(f"{nom} : piège affiché en texte, rien exécuté", page.evaluate("() => !window.__piege && !document.querySelector('#panneau img, #panneau script')") and "<img src=x" in txt)
                ok(f"{nom} : HTML de l'e-mail jamais affiché", "jamais affiché" not in txt)
                q = json.loads((mails / "qg.json").read_text()) if (mails / "qg.json").exists() else {}
                ok(f"{nom} : ouvert = lu (qg.json)", q.get("lus") == [2], q)
                page.wait_for_timeout(300)
                ok(f"{nom} : pastille 4", page.locator("#nb-mail").inner_text() == "4")
                page.screenshot(path=str(SORTIE / f"{nom}-2-lecture.png"))
                page.locator('#mx-lecture [data-mx="lu"]').evaluate("el => el.click()"); page.wait_for_timeout(500)
                q = json.loads((mails / "qg.json").read_text())
                ok(f"{nom} : marquer non lu", q.get("lus") == [] and page.locator("#nb-mail").inner_text() == "5", q)
                # pièce jointe + déjà lu ailleurs
                page.locator('.mx-l[data-uid="1"]').evaluate("el => el.click()"); page.wait_for_timeout(700)
                t1 = page.locator("#mx-lecture").inner_text()
                ok(f"{nom} : pièce jointe nom + taille, sans lien", "flotte.pdf" in t1 and page.locator("#mx-lecture a").count() == 0, t1[-160:])
                if nom == "telephone":
                    ok("telephone : liste cachée pendant la lecture", not page.locator("#mx-liste").is_visible())
                    page.locator('#mx-lecture [data-mx="retour"]').evaluate("el => el.click()"); page.wait_for_timeout(300)
                    ok("telephone : retour à la liste", page.locator("#mx-liste").is_visible())
                # interrupteur
                page.locator('#mx-etat [data-mx="releve"]').evaluate("el => el.click()"); page.wait_for_timeout(900)
                r = json.loads((mails / "reglages.json").read_text())
                ok(f"{nom} : couper la relève", r.get("releve") is False and "coupée" in page.locator("#mx-etat").inner_text(), r)
                page.screenshot(path=str(SORTIE / f"{nom}-3-coupee.png"))
                page.locator('#mx-etat [data-mx="releve"]').evaluate("el => el.click()"); page.wait_for_timeout(900)
                ok(f"{nom} : rallumer la relève", json.loads((mails / "reglages.json").read_text()).get("releve") is True)
                ok(f"{nom} : 0 erreur", not err, err)
                ctx.close()
            # QG servi sans local.py (comme en ligne) : pas d'onglet
            copie_qg = tmp / "statique"
            shutil.copytree(copie / "qg", copie_qg / "qg"); shutil.copytree(copie / "site", copie_qg / "site"); (copie_qg / "entreprise").mkdir()
            shutil.copy(copie / "entreprise" / "etat.json", copie_qg / "entreprise" / "etat.json")
            h = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(type("S", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None}), directory=str(copie_qg)))
            threading.Thread(target=h.serve_forever, daemon=True).start()
            ctx = nav.new_context(**VUES["ordinateur"]); page = ctx.new_page()
            page.goto(f"http://127.0.0.1:{h.server_address[1]}/qg/", wait_until="load"); page.wait_for_timeout(3000)
            for _ in range(20):
                page.locator('.onglets button[data-vue="emails"]').evaluate("el => el.click()"); page.wait_for_timeout(500)
                if page.locator("#em-sous button").count(): break
            ok("en ligne (sans local.py) : seulement « À valider »", page.locator("#em-sous button").count() == 1 and page.locator("#mx-liste").count() == 0, (page.locator("#em-sous button").all_inner_texts(), page.locator("#mx-liste").count()))
            ctx.close(); h.shutdown(); nav.close()
    finally:
        srv.terminate(); srv.wait(10)
        shutil.rmtree(tmp, ignore_errors=True)
    for r in res:
        print(("OK  " if r["ok"] else "KO  ") + r["scenario"] + ("" if r["ok"] else "  " + r["detail"]))
    sys.exit(0 if all(r["ok"] for r in res) else 1)


if __name__ == "__main__":
    main()
