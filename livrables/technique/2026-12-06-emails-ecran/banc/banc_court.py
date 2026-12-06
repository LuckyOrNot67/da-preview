#!/usr/bin/env python3
"""Banc COURT de l'écran E-mails (Sam, 2026-12-06, méthode Axel + Léo) : un seul parcours à 1440 x 900 puis le téléphone 390.
Faux agent normal (pas le lent). Réutilise le montage de tester_ecran.py (copie du dépôt, port 4468, faux serveurs).
Usage : ~/.adsmove-tests/bin/python -u .../banc_court.py [dossier_qg]"""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
sys.argv = sys.argv[:2]
import tester_ecran as T
from playwright.sync_api import sync_playwright


def couvert(page, sel):
    """vrai si le centre ET le bas de l'élément sont bien à l'écran et pas cachés par autre chose"""
    return page.evaluate("""(sel) => { const e = document.querySelector(sel); if (!e) return 'absent'; const r = e.getBoundingClientRect();
      for (const y of [r.top + r.height / 2, r.bottom - 2]) { const x = r.left + r.width / 2; const t = document.elementFromPoint(x, y);
        if (!t || !(t === e || e.contains(t))) return 'caché à y=' + Math.round(y) + ' par ' + (t?.className || t?.tagName); }
      return r.bottom <= innerHeight ? '' : 'sous l écran'; }""", sel)


def ordinateur(page, J):
    T.onglet_emails(page)
    T.ok("1440 : 3 colonnes", all(page.locator(s).is_visible() for s in (".ml-nav", ".ml-liste", ".ml-lecture")))
    page.wait_for_function("() => !document.querySelector('#ml-ce .ml-roue')", timeout=40000)
    T.ligne(page, "101").click(); page.wait_for_selector("#ml-rep-texte"); page.wait_for_timeout(400)
    c = couvert(page, "#ml-envoyer"); T.ok("1440 : « Valider et envoyer » entier, rien par-dessus", c == "", c)
    print("    BOITES", page.evaluate("""() => Object.fromEntries(['.ml-lecture', '.ml-l', '.ml-corps', '.ml-doc', '.ml-chat', '.ml-reponse', '.ml-rep-bas', '#ml-envoyer'].map(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), c = getComputedStyle(e);
      return [s, [Math.round(r.top), Math.round(r.bottom), e.clientHeight, e.scrollHeight, c.position, c.overflowY, c.paddingBottom]]; }))"""))
    d, ch = page.locator(".ml-doc").bounding_box(), page.locator(".ml-chat").bounding_box()
    T.ok("1440 : la discussion commence sous l'e-mail (pas de chevauchement)", ch["y"] >= d["y"] + d["height"] - 1, (d, ch))
    T.ok("1440 : l'e-mail garde la plus grande part", d["height"] >= ch["height"], (d["height"], ch["height"]))
    page.screenshot(path=T.CAP / "court-1440-1-ouvert.png")
    # discussion : l'agent réécrit, le bouton reste visible
    ta = page.locator("#ml-saisie textarea"); ta.fill("Plus court"); page.click("#ml-go")
    page.wait_for_function("() => !document.querySelector('.ml-bulle.travail') && document.querySelector('#ml-rep-outils')?.innerText.includes('Version 2')", timeout=30000)
    page.wait_for_timeout(300)
    c = couvert(page, "#ml-envoyer"); T.ok("1440 : après réécriture, bouton toujours entier et actif", c == "" and page.locator("#ml-envoyer").is_enabled(), c)
    c = couvert(page, "#ml-saisie textarea"); T.ok("1440 : case pour écrire à l'agent visible", c == "", c)
    # modifier à la main : la zone grandit, le bouton reste à l'écran
    page.click("#ml-editer"); ed = page.locator("#ml-rep-edit"); ed.press("End"); ed.type(" Tapé à la main.")
    page.wait_for_function("() => document.querySelector('#ml-sauve')?.innerText === 'Enregistré'", timeout=25000)
    c = couvert(page, "#ml-envoyer"); T.ok("1440 : en modification, bouton entier", c == "", c)
    page.screenshot(path=T.CAP / "court-1440-2-modif.png")
    page.click("#ml-editer")
    # question (102) : bulle jaune et case visibles
    T.ligne(page, "102").click(); page.wait_for_selector(".ml-bulle.question"); page.wait_for_timeout(300)
    T.ok("1440 : question de l'agent visible", couvert(page, ".ml-bulle.question") == "")
    page.screenshot(path=T.CAP / "court-1440-3-question.png")
    T.ok("1440 : rien ne déborde à droite", page.evaluate("() => document.querySelector('#ml').scrollWidth <= document.querySelector('#ml').clientWidth + 1"))


def telephone(page):
    T.onglet_emails(page)
    T.ok("tél : la liste seule", page.locator(".ml-liste").is_visible() and page.locator(".ml-nav").is_hidden())
    page.screenshot(path=T.CAP / "court-tel-1-liste.png")
    T.ligne(page, "101").click(); page.wait_for_selector("#ml-rep-texte"); page.wait_for_timeout(400)
    T.ok("tél : e-mail plein écran avec retour", page.locator(".ml-liste").is_hidden() and page.locator(".ml-retour").is_visible())
    c = page.locator("#ml-saisie textarea").bounding_box()
    T.ok("tél : case pour l'agent à l'écran", c["y"] + c["height"] <= page.viewport_size["height"])
    page.locator("#ml-envoyer").scroll_into_view_if_needed(); page.wait_for_timeout(200)
    c = couvert(page, "#ml-envoyer"); T.ok("tél : Valider et envoyer atteignable, rien par-dessus", c == "", c)
    page.screenshot(path=T.CAP / "court-tel-2-email.png")
    page.click(".ml-retour"); T.ok("tél : retour à la liste", page.locator(".ml-liste").is_visible())


def main():
    tmp = Path(tempfile.mkdtemp(prefix="ml-court-"))
    copie, mails, log, faux = tmp / "depot", tmp / "mails", tmp / "log", tmp / "bin"
    shutil.copytree(T.RACINE, copie, ignore=shutil.ignore_patterns(".git", "prive", "node_modules", "captures", ".qg-servi*", ".qg-avant", "livrables"))
    shutil.rmtree(copie / "qg"); shutil.copytree(T.QG, copie / "qg")
    faux.mkdir(); log.mkdir()
    (faux / "claude").write_text("#!/bin/sh\nexit 0\n"); os.chmod(faux / "claude", 0o755)
    fc = faux / "claude-redaction"
    fc.write_text(f"#!/bin/sh\nexec {sys.executable} {T.REFONTE / 'faux_claude.py'} \"$@\"\n"); os.chmod(fc, 0o755)
    consigne = tmp / "consigne.md"; consigne.write_text("Consigne d'essai du banc.\n")
    procs = [subprocess.Popen([sys.executable, str(T.FAUX_SERVEURS), str(T.PI), str(T.PS), str(log)])]
    env = {**os.environ, "PATH": f"{faux}:{os.environ['PATH']}", "PORT": str(T.PORT), "QG_SANS_SAUVEGARDE": "1",
           "ADSMOVE_TROUSSEAU": "adsmove-inexistant", "ADSMOVE_MESSAGERIE": str(mails),
           "ADSMOVE_IMAP_TEST": f"localhost:{T.PI}", "ADSMOVE_IMAP_TEST_COMPTE": "lucas@adsmove.be", "ADSMOVE_IMAP_TEST_MDP": "bon",
           "ADSMOVE_SMTP_TEST": f"localhost:{T.PS}", "ADSMOVE_CLAUDE_REDACTION": str(fc), "ADSMOVE_CONSIGNE_REDACTION": str(consigne),
           "ADSMOVE_REDACTION_DELAI": "40", "ADSMOVE_REDACTION_TOUTES": "0.5", "FAUX_LOG": str(log), "ANTHROPIC_API_KEY": "fausse-cle-du-banc"}
    try:
        procs.append(subprocess.Popen([sys.executable, str(copie / "outils" / "local.py")], cwd=copie, env=env, stdout=open(tmp / "serveur.log", "a"), stderr=subprocess.STDOUT))
        J = T.attendre(lambda: json.loads(urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{T.PORT}/api/messagerie/jeton", headers={"Host": f"localhost:{T.PORT}"})).read())["jeton"])
        T.attendre(lambda: (mails / "messages" / "2.json").exists()); time.sleep(1.5)
        T.faux_mail(mails, 101, "Sophie Exemple", "Pub sur nos 12 camionnettes", "Bonjour, on a 12 camionnettes à Namur. On peut en parler ?\n\n" + "Une ligne de plus pour allonger l'e-mail.\n" * 12)
        T.faux_mail(mails, 102, "Julie Exemple", "Prix pour 2 voitures ?", "Combien pour 2 voitures pendant 3 mois ? MODE-QUESTION", a="info.annonceur@adsmove.be")
        T.attendre(lambda: all(m["etat"] != "prep" for m in T.api("/api/messagerie/liste?dossier=reception&filtre=tout", J)["messages"] if int(m["id"]) > 100)
                   and len(T.api("/api/messagerie/liste?dossier=reception&filtre=tout", J)["messages"]) == 4, 60)
        with sync_playwright() as p:
            nav = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
            for nom, a, fn in (("1440", {"viewport": {"width": 1440, "height": 900}}, lambda pg: ordinateur(pg, J)),
                               ("téléphone", {"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True, "device_scale_factor": 2}, telephone)):
                ctx = nav.new_context(**a); pg = ctx.new_page()
                pg.on("pageerror", lambda e, n=nom: T.erreurs_js.append(f"{n} : {e}"))
                print(f"--- {nom}", flush=True)
                try: fn(pg)
                except Exception as e:  # noqa: BLE001
                    T.ok(f"{nom} : parcours sans plantage", False, repr(e)[:400]); pg.screenshot(path=T.CAP / f"court-plantage-{nom}.png")
                ctx.close()
            nav.close()
    finally:
        for pr in procs: pr.terminate()
        shutil.rmtree(tmp, ignore_errors=True)
    T.ok("aucune erreur JavaScript", not T.erreurs_js, T.erreurs_js[:5])
    n = sum(1 for _, v in T.res if v); print(f"\n{n}/{len(T.res)} OK"); sys.exit(0 if n == len(T.res) else 1)


if __name__ == "__main__":
    main()
