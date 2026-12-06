#!/usr/bin/env python3
"""Banc de l'écran E-mails v2 (Sam, 2026-12-06) : le vrai écran du QG branché sur le vrai serveur de Malo, avec de FAUX e-mails,
de faux serveurs de messagerie et un FAUX agent de rédaction (faux_claude.py). Rien de réel, rien ne part.

Usage : ~/.adsmove-tests/bin/python -u livrables/technique/2026-12-06-emails-ecran/banc/tester_ecran.py [dossier_qg]
  dossier_qg : l'écran à tester (par défaut qg/ du dépôt ; pendant le travail : la copie /tmp/ml/qg).
Copie du dépôt sans .git ni prive ; local.py de la copie sur le port 4468 (le QG de Lucas sur 4400 n'est pas touché).
Ordinateur 1280, 1440, 1920 + téléphone 390. Captures dans captures/. Code 0 = tout va bien.
"""
import datetime, json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[3]
REFONTE = RACINE / "livrables" / "technique" / "2026-12-05-emails-refonte" / "banc"
FAUX_SERVEURS = RACINE / "livrables" / "technique" / "2026-12-05-messagerie" / "banc" / "faux_serveurs.py"
QG = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else RACINE / "qg"
PORT, PI, PS = 4468, 4183, 4185
URL = f"http://localhost:{PORT}/qg/"
CAP = ICI / "captures"
CAP.mkdir(exist_ok=True)
BXL = datetime.timezone(datetime.timedelta(hours=1))
res = []
erreurs_js = []


def ok(nom, cond, detail=""):
    res.append((nom, bool(cond)))
    print(("OK   " if cond else "ÉCHEC ") + nom + ("" if cond else f"  → {str(detail)[:300]}"), flush=True)


def maintenant():
    return datetime.datetime.now(BXL).isoformat(timespec="seconds")


def faux_mail(mails, uid, nom, objet, texte, a="contact@adsmove.be"):
    f = {"uid": uid, "message_id": f"<e{uid}@exemple.test>", "date": maintenant(), "recu_le": maintenant(),
         "de": {"nom": nom, "adresse": f"client{uid}@exemple.test"}, "a": [{"nom": "", "adresse": a}], "cc": [], "repondre_a": [],
         "objet": objet, "texte": texte, "html": "", "pieces": [], "taille": 100, "adresses_recues": [a], "boite": a.split("@")[0],
         "lu_sur_serveur": False, "sur_serveur": True, "en_reponse_a": "", "references": "", "notre_envoi": False}
    d = mails / "messages"
    d.mkdir(parents=True, exist_ok=True)
    (d / f"{uid}.json").write_text(json.dumps(f, ensure_ascii=False))


def api(chemin, J, corps=None):
    r = urllib.request.Request(f"http://127.0.0.1:{PORT}{chemin}", data=None if corps is None else json.dumps(corps).encode(),
                               headers={"Host": f"localhost:{PORT}", "X-Adsmove-Jeton": J, "Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=30) as x:
        return json.loads(x.read())


def attendre(cond, t=40, pas=0.3):
    fin = time.time() + t
    while time.time() < fin:
        try:
            r = cond()
            if r:
                return r
        except Exception:  # noqa: BLE001
            pass
        time.sleep(pas)
    return None


def ligne(page, i):
    return page.locator(f".ml-ligne[data-id='{i}']")


def onglet_emails(page):
    page.goto(URL)
    page.wait_for_function("() => window.__qgPret", timeout=30000)
    page.click(".onglets button[data-vue='emails']")
    page.wait_for_selector("#ml .ml-ligne", timeout=20000)


RESEAU = []


def ordinateur(page, J, mails, smtp):
    page.on("response", lambda r: RESEAU.append((round(time.time() % 100, 1), r.request.method, r.url.split("/api/messagerie")[-1][:40], r.status)) if "/api/messagerie/1" in r.url and r.request.method == "POST" else None)
    page.on("request", lambda r: RESEAU.append((round(time.time() % 100, 1), "→", r.url.split("/api/messagerie")[-1][:40])) if "/api/messagerie/1" in r.url and r.method == "POST" else None)
    onglet_emails(page)
    ok("ordi : 3 colonnes visibles", all(page.locator(s).is_visible() for s in (".ml-nav", ".ml-liste", ".ml-lecture")))
    b = page.locator("#panneau").bounding_box()
    ok(f"ordi : la ville reste visible à gauche (panneau à {b['x']:.0f} px)", 300 <= b["x"] <= 420)
    ok("ordi : Nouvel e-mail, Réception, Envoyés", page.locator(".ml-nouveau").is_visible() and page.locator("#ml-dossiers [data-d='reception']").is_visible()
       and page.locator("#ml-dossiers [data-d='envoyes']").is_visible())
    ok("ordi : l'accueil explique qu'on valide", "tu valides" in page.inner_text(".ml-accueil"))
    page.wait_for_function("() => !document.querySelector('#ml-ce .ml-roue')", timeout=40000)  # préparations finies
    page.wait_for_timeout(500)
    etats = [e.replace("\n", " ") for e in page.locator("#ml-etats .ml-tri-ligne").all_inner_texts()]
    ok(f"ordi : tri par état avec nombres ({etats})", etats == ["Question pour toi 2", "Réponse prête 2", "En préparation 0", "Échec de préparation 1"], etats)
    adrs = [a.replace("\n", " ") for a in page.locator("#ml-adrs .ml-tri-ligne").all_inner_texts()]
    ok(f"ordi : tri par adresse ({adrs})", adrs == ["contact@ 2", "info.annonceur@ 2", "info.conducteur@ 1", "partenaires@ 0"], adrs)
    ok("ordi : pastille de l'onglet = 5 à traiter", page.inner_text("#nb-mail").strip() == "5")
    ok("ordi : À traiter = 5 lignes", page.locator(".ml-ligne").count() == 5)
    ok("ordi : « En ce moment » montre le dernier fini", page.locator("#ml-agents .ml-agent.fini").count() == 1)
    ok("ordi : la colonne de gauche ne déborde pas", page.evaluate("(() => { const n = document.querySelector('.ml-nav'); return n.scrollHeight <= n.clientHeight + 1; })()"))
    page.screenshot(path=CAP / "ordi-1440-1-liste.png")
    page.click("[data-ml='filtre'][data-v='tout']")
    ok("ordi : Tout = 8 (anciens compris, grisés)", page.locator(".ml-ligne").count() == 8 and "traite" in (ligne(page, "1").get_attribute("class") or ""))
    page.click("#ml-etats [data-v='question']")
    ok("ordi : tri Question pour toi → 2", page.locator(".ml-ligne").count() == 2 and "Question pour toi" in page.inner_text("#ml-tri-actif"))
    page.click("#ml-adrs [data-v='info.annonceur@adsmove.be']")
    ok("ordi : + info.annonceur@ → 2", page.locator(".ml-ligne").count() == 2)
    page.click("#ml-tri-actif [data-ml='tout-voir']")
    ok("ordi : Tout voir → retour aux 5 à traiter", page.locator(".ml-ligne").count() == 5 and page.locator("#ml-tri-actif").is_hidden())

    # --- réponse prête (101)
    ok("ordi : pas encore ouvert = en gras + point", "non-lu" in ligne(page, "101").get_attribute("class"))
    ligne(page, "101").click()
    page.wait_for_selector("#ml-rep-texte")
    ok("ordi : ouvert → plus en gras", "non-lu" not in ligne(page, "101").get_attribute("class"))
    ok("ordi : part de contact@ imposé, sans menu", "contact@adsmove.be" in page.inner_text(".ml-rep-de") and page.locator(".ml-reponse select").count() == 0)
    ok("ordi : Valider et envoyer depuis contact@ actif", "contact@" in page.inner_text("#ml-envoyer") and page.locator("#ml-envoyer").is_enabled())
    ok("ordi : Version 1 · préparée par l'agent", "Version 1 · préparée par l'agent" in page.inner_text("#ml-rep-outils"))
    original = page.inner_text("#ml-rep-texte")
    # ce que Lucas tape ne bouge pas pendant les mises à jour (même élément, valeur, curseur, focus)
    page.evaluate("""() => { const P = document.querySelector('#panneau'), d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidden');
        Object.defineProperty(P, 'hidden', { configurable: true, get() { return d.get.call(this); }, set(v) { if (v) window.__trace = new Error().stack; d.set.call(this, v); } });
        const o = window.__ouvrir; }""")
    ta = page.locator("#ml-saisie textarea")
    ta.click(); ta.type("Plus court s'il te plaît MODE-STREAMLENT")
    page.evaluate("() => { const t = document.querySelector('#ml-saisie textarea'); t.__marque = 1; t.setSelectionRange(4, 4); }")
    page.wait_for_timeout(11500)
    ok("ordi : la case de discussion n'est jamais reconstruite (11 s de mises à jour)", page.evaluate("""() => { const t = document.querySelector('#ml-saisie textarea');
        return t.__marque === 1 && t.value === "Plus court s'il te plaît MODE-STREAMLENT" && document.activeElement === t && t.selectionStart === 4; }"""),
       page.evaluate("() => { const t = document.querySelector('#ml-saisie textarea'); return [!!t, t && t.__marque, t && t.value, t && document.activeElement === t, t && t.selectionStart, document.querySelector('#panneau').hidden, window.__trace]; }"))
    page.keyboard.press("End")
    page.click("#ml-go")
    ok("ordi : envoyé à l'agent → case vidée, Valider grisé tout de suite", ta.input_value() == "" and page.locator("#ml-envoyer").is_disabled())
    ok("ordi : l'agent dit qu'il réécrit", page.locator(".ml-bulle.travail").count() == 1)
    page.wait_for_selector("#ml-agents .ml-agent:not(.fini) .ml-roue", timeout=25000)
    ok("ordi : « En ce moment » : un agent au travail", "1 au travail" in page.inner_text("#ml-nb-agents"))
    page.wait_for_selector("#ml-rep-texte mark", timeout=25000)
    ok("ordi : le texte se remplit en direct, changements surlignés", page.locator("#ml-rep-texte mark").count() > 0)
    page.screenshot(path=CAP / "ordi-1440-2-direct.png")
    page.wait_for_function("() => !document.querySelector('.ml-bulle.travail')", timeout=20000)
    page.wait_for_timeout(300)
    ok("ordi : version 2 par l'agent, surlignée", "Version 2" in page.inner_text("#ml-rep-outils") and "surligné" in page.inner_text("#ml-rep-outils"))
    ok("ordi : Valider redevient actif", page.locator("#ml-envoyer").is_enabled())
    page.screenshot(path=CAP / "ordi-1440-3-change.png")
    page.click("#ml-revenir")
    page.wait_for_function("() => document.querySelector('#ml-rep-outils')?.innerText.includes('Version 3')", timeout=25000)
    net = page.evaluate("() => { const c = document.querySelector('#ml-rep-texte').cloneNode(true); c.querySelectorAll('del').forEach(d => d.remove()); return c.innerText; }")
    ok("ordi : Revenir à la version d'avant → texte de la version 1", " ".join(net.split()) == " ".join(original.split()), (net, original))
    # une réécriture pendant que je modifie (nouvelle version à moi) → jamais écrasé : l'agent propose sa version
    page.locator("#ml-saisie textarea").fill("MODE-LONGUEPAUSE propose un appel")
    t0 = time.time(); page.click("#ml-go"); t1 = time.time()
    page.click("#ml-editer"); t2 = time.time()
    ed = page.locator("#ml-rep-edit")
    ed.press("End"); t3 = time.time(); ed.type(" Tapé pendant."); t4 = time.time()
    print("    TEMPS", round(t1 - t0, 1), round(t2 - t1, 1), round(t3 - t2, 1), round(t4 - t3, 1))
    try:
        page.wait_for_selector(".ml-bulle .ml-bt:has-text('Prendre sa version')", timeout=20000)
    except Exception:
        f = api("/api/messagerie/101", J)
        print("    DEBUG", [(v["n"], v["par"], v["texte"][-25:]) for v in f["versions"]], f["proposition"], f["discussion"][-3:], f["travail"])
        print("    SAUVE", page.evaluate("() => document.querySelector('#ml-sauve')?.innerText"), RESEAU[-12:])
        raise
    page.wait_for_timeout(1200)
    f = api("/api/messagerie/101", J)
    ok("ordi : modifié pendant la réécriture → rien d'écrasé, « Prendre sa version »", ed.input_value().endswith("Tapé pendant.")
       and f["versions"][-1]["texte"].endswith("Tapé pendant.") and f["versions"][-1]["par"] == "toi" and f["proposition"], [(v["n"], v["par"]) for v in f["versions"]])
    page.screenshot(path=CAP / "ordi-1440-4-proposition.png")
    page.click("#ml-editer")  # Terminer
    page.click(".ml-bulle .ml-bt:has-text('Prendre sa version')")
    page.wait_for_function("() => document.querySelector('#ml-rep-outils')?.innerText.includes('préparée par l')", timeout=25000)
    ok("ordi : sa version prise → nouvelle version de l'agent, surlignée", "préparée par l'agent" in page.inner_text("#ml-rep-outils"))
    # modifier à la main : une seule version « toi » pour toute la frappe, enregistrée seule
    n0 = len(api("/api/messagerie/101", J)["versions"])
    page.click("#ml-editer")
    ed.press("End"); ed.type(" Signé à la main.")
    page.wait_for_function("() => document.querySelector('#ml-sauve')?.innerText === 'Enregistré'", timeout=25000)
    ed.type(" Encore.")
    page.wait_for_function("() => document.querySelector('#ml-sauve')?.innerText === 'Enregistré'", timeout=25000)
    page.wait_for_timeout(300)
    f = api("/api/messagerie/101", J)
    ok("ordi : modif à la main enregistrée, une seule version « toi »", f["versions"][-1]["par"] == "toi" and f["versions"][-1]["texte"].endswith("Signé à la main. Encore.")
       and len(f["versions"]) == n0 + 1, [(v["n"], v["par"]) for v in f["versions"]])
    # même session de modification + réécriture : ce que je vois reste la dernière version (c'est elle qui partira)
    page.locator("#ml-saisie textarea").fill("MODE-PAUSE plus chaleureux")
    page.click("#ml-go")
    page.wait_for_timeout(300)
    ed.type(" Pendant 2.")
    page.wait_for_function("() => !document.querySelector('.ml-bulle.travail')", timeout=20000)
    page.wait_for_timeout(2500)
    f = api("/api/messagerie/101", J)
    ok("ordi : tapé pendant la réécriture → ma version reste la dernière, identique à l'écran", f["versions"][-1]["par"] == "toi"
       and f["versions"][-1]["texte"] == ed.input_value() and ed.input_value().endswith("Pendant 2."), (f["versions"][-1]["texte"][-30:], ed.input_value()[-30:]))
    page.click("#ml-editer")

    # --- changer d'e-mail garde ce qui est tapé (A → B → A)
    page.locator("#ml-saisie textarea").fill("brouillon pour 101")
    ligne(page, "102").click()
    page.wait_for_selector(".ml-bulle.question")
    ok("ordi : question de l'agent en jaune, pas de réponse, Valider grisé", page.locator(".ml-bulle.question").count() == 1 and page.locator("#ml-envoyer").is_disabled()
       and "attend ta réponse" in page.inner_text("#ml-rep-zone"))
    ok("ordi : autre e-mail → case vide", page.locator("#ml-saisie textarea").input_value() == "")
    ligne(page, "101").click()
    page.wait_for_selector("#ml-rep-texte")
    ok("ordi : retour sur 101 → ce que j'avais tapé est là", page.locator("#ml-saisie textarea").input_value() == "brouillon pour 101")
    page.locator("#ml-saisie textarea").fill("")
    page.locator("#ml-saisie textarea").dispatch_event("input")

    # --- question (102) : je réponds → réponse prête → j'envoie
    ligne(page, "102").click()
    page.wait_for_selector(".ml-bulle.question")
    page.screenshot(path=CAP / "ordi-1440-5-question.png")
    page.locator("#ml-saisie textarea").fill("300 € par mois.")
    page.keyboard.press("Enter")
    page.wait_for_selector("#ml-rep-texte", timeout=25000)
    page.wait_for_function("() => !document.querySelector('.ml-bulle.travail')", timeout=25000)
    ok("ordi : après ma réponse → Réponse prête", "Réponse prête" in page.inner_text(".ml-tag-zone") and page.locator("#ml-envoyer").is_enabled())
    ok("ordi : part de info.annonceur@", "info.annonceur@" in page.inner_text("#ml-envoyer"))
    avant = len(smtp())
    page.click("#ml-envoyer")
    page.wait_for_function("() => document.querySelector('.ml-tag-zone')?.innerText.includes('Envoyé')", timeout=25000)
    s = smtp()
    ok("ordi : un clic = un envoi, depuis info.annonceur@", len(s) == avant + 1 and "info.annonceur@adsmove.be" in json.dumps(s[-1]), s[-1:] if s else s)
    ok("ordi : envoyé → plus de case pour écrire", page.locator("#ml-saisie").is_hidden())

    # --- échec (103) : Réessayer
    ligne(page, "103").click()
    page.wait_for_selector(".ml-attente.rouge")
    ok("ordi : échec visible + Réessayer", "a échoué" in page.inner_text(".ml-attente") and page.locator(".ml-attente .ml-bt:has-text('Réessayer')").count() == 1)
    page.click(".ml-attente .ml-bt:has-text('Réessayer')")
    page.wait_for_selector(".ml-attente.rouge", timeout=20000)
    ok("ordi : Réessayer relance (toujours planté → échec de nouveau)", page.locator(".ml-attente.rouge").count() == 1)

    # --- sans réponse (104) : écrire moi-même
    page.click("[data-ml='filtre'][data-v='tout']")
    ligne(page, "104").click()
    page.wait_for_selector(".ml-attente")
    page.click(".ml-attente .ml-lien:has-text('Écrire moi-même')")
    page.locator("#ml-rep-edit").type("Merci, pas pour nous.")
    page.wait_for_function("() => document.querySelector('#ml-sauve')?.innerText === 'Enregistré'", timeout=25000)
    page.wait_for_timeout(300)
    ok("ordi : sans réponse → écrire moi-même → Réponse prête, envoyable", "Réponse prête" in page.inner_text(".ml-tag-zone") and page.locator("#ml-envoyer").is_enabled())
    page.click("#ml-editer")

    # --- nouvel e-mail
    page.click(".ml-nouveau")
    ok("ordi : nouvel e-mail : « De » au choix parmi nos 4 adresses", page.locator("#ml-nouv-de option").count() == 4)
    page.select_option("#ml-nouv-de", "partenaires@adsmove.be")
    page.fill("#ml-nouv-a", "pas-une-adresse")
    page.fill("#ml-nouv-objet", "Essai du banc")
    ok("ordi : adresse fausse → Valider grisé", page.locator("#ml-envoyer").is_disabled())
    page.fill("#ml-nouv-a", "garage@exemple.test")
    page.locator("#ml-saisie textarea").fill("écris une relance pour la présentation")
    page.click("#ml-go")
    page.wait_for_function("() => document.querySelector('#ml-nouv-texte').value.includes('ZORGLUB') && !document.querySelector('.ml-bulle.travail')", timeout=20000)
    ok("ordi : l'agent écrit le premier jet dans l'e-mail", "ZORGLUB" in page.input_value("#ml-nouv-texte"))
    ok("ordi : Valider et envoyer depuis partenaires@", page.locator("#ml-envoyer").is_enabled() and "partenaires@" in page.inner_text("#ml-envoyer"))
    page.screenshot(path=CAP / "ordi-1440-6-nouveau.png")
    avant = len(smtp())
    page.click("#ml-envoyer")
    page.wait_for_function("() => document.querySelector('#ml-titre-liste')?.innerText === 'Envoyés'", timeout=25000)
    s = smtp()
    ok("ordi : nouvel e-mail parti depuis partenaires@, Envoyés ouvert", len(s) == avant + 1 and "partenaires@adsmove.be" in json.dumps(s[-1]))
    page.wait_for_timeout(500)
    ok("ordi : Envoyés : « Envoyé depuis » et les lignes", page.inner_text("#ml-titre-adr").lower() == "envoyé depuis" and page.locator(".ml-ligne").count() >= 2)
    page.screenshot(path=CAP / "ordi-1440-7-envoyes.png")

    # --- rechargement : l'e-mail ouvert et ce que je tapais reviennent
    page.click("#ml-dossiers [data-d='reception']")
    ligne(page, "105").click()
    page.wait_for_selector(".ml-bulle.question")
    page.locator("#ml-saisie textarea").fill("je réponds après le rechargement")
    page.locator("#ml-saisie textarea").dispatch_event("input")
    page.wait_for_timeout(1200)
    page.reload()
    page.wait_for_selector(".ml-bulle.question", timeout=20000)
    ok("ordi : après rechargement, l'e-mail et le texte tapé reviennent", page.locator("#ml-saisie textarea").input_value() == "je réponds après le rechargement")


def bas(page, largeur):
    """Question de l'agent et case pour lui écrire visibles sans défiler (Lucas : la ville prend un quart)."""
    page.set_viewport_size({"width": largeur, "height": 800 if largeur < 1900 else 1000})
    onglet_emails(page)
    page.click("[data-ml='filtre'][data-v='tout']")
    ligne(page, "105").click()
    page.wait_for_selector(".ml-bulle.question")
    page.wait_for_timeout(400)
    h = page.viewport_size["height"]
    q, c = page.locator(".ml-bulle.question").bounding_box(), page.locator("#ml-saisie textarea").bounding_box()
    ok(f"{largeur} : question de l'agent et case visibles sans défiler", q["y"] >= 0 and q["y"] + q["height"] <= h and c["y"] + c["height"] <= h, (q, c, h))
    ok(f"{largeur} : rien ne déborde à droite", page.evaluate("() => document.querySelector('#ml').scrollWidth <= document.querySelector('#ml').clientWidth + 1"))
    page.screenshot(path=CAP / f"ordi-{largeur}-question.png")


def telephone(page):
    onglet_emails(page)
    ok("tél : la liste seule, sans colonne de gauche", page.locator(".ml-liste").is_visible() and page.locator(".ml-nav").is_hidden() and page.locator(".ml-lecture").is_hidden())
    ok("tél : Réception / Envoyés / + en haut", page.locator("#ml-segs [data-d='reception']").is_visible() and page.locator(".ml-rond").is_visible())
    ok("tél : tris en puces", page.locator(".ml-tel-puce").first.is_visible())
    ok("tél : la ligne des agents", page.locator("#ml-agents-tel").is_visible())
    page.screenshot(path=CAP / "tel-1-liste.png")
    page.click("[data-ml='filtre'][data-v='tout']")
    ligne(page, "105").click()
    page.wait_for_selector(".ml-bulle.question")
    ok("tél : l'e-mail en plein écran avec retour", page.locator(".ml-liste").is_hidden() and page.locator(".ml-retour").is_visible())
    c = page.locator("#ml-saisie textarea").bounding_box()
    ok("tél : la case pour écrire à l'agent est à l'écran", c["y"] + c["height"] <= page.viewport_size["height"])
    page.screenshot(path=CAP / "tel-2-email.png")
    page.click(".ml-retour")
    ok("tél : retour à la liste", page.locator(".ml-liste").is_visible())


def main():
    tmp = Path(tempfile.mkdtemp(prefix="ml-ecran-"))
    copie, mails, log, faux = tmp / "depot", tmp / "mails", tmp / "log", tmp / "bin"
    shutil.copytree(RACINE, copie, ignore=shutil.ignore_patterns(".git", "prive", "node_modules", "captures", ".qg-servi*", ".qg-avant"))
    shutil.rmtree(copie / "qg")
    shutil.copytree(QG, copie / "qg")
    faux.mkdir(); log.mkdir()
    (faux / "claude").write_text("#!/bin/sh\nexit 0\n"); os.chmod(faux / "claude", 0o755)
    fc = faux / "claude-redaction"
    fc.write_text(f"#!/bin/sh\nexec {sys.executable} {ICI / 'faux_claude_lent.py'} \"$@\"\n"); os.chmod(fc, 0o755)
    consigne = tmp / "consigne.md"
    consigne.write_text("Consigne d'essai du banc.\n")
    procs = []
    procs.append(subprocess.Popen([sys.executable, str(FAUX_SERVEURS), str(PI), str(PS), str(log)]))
    env = {**os.environ, "PATH": f"{faux}:{os.environ['PATH']}", "PORT": str(PORT), "QG_SANS_SAUVEGARDE": "1",
           "ADSMOVE_TROUSSEAU": "adsmove-inexistant", "ADSMOVE_MESSAGERIE": str(mails),
           "ADSMOVE_IMAP_TEST": f"localhost:{PI}", "ADSMOVE_IMAP_TEST_COMPTE": "lucas@adsmove.be", "ADSMOVE_IMAP_TEST_MDP": "bon",
           "ADSMOVE_SMTP_TEST": f"localhost:{PS}", "ADSMOVE_CLAUDE_REDACTION": str(fc), "ADSMOVE_CONSIGNE_REDACTION": str(consigne),
           "ADSMOVE_REDACTION_DELAI": "40", "ADSMOVE_REDACTION_TOUTES": "0.5", "FAUX_LOG": str(log), "ANTHROPIC_API_KEY": "fausse-cle-du-banc"}
    smtp = lambda: [json.loads(l) for l in (log / "smtp.jsonl").read_text().splitlines()] if (log / "smtp.jsonl").exists() else []
    code = 1
    try:
        procs.append(subprocess.Popen([sys.executable, str(copie / "outils" / "local.py")], cwd=copie, env=env,
                                      stdout=open(tmp / "serveur.log", "a"), stderr=subprocess.STDOUT))
        J = attendre(lambda: json.loads(urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{PORT}/api/messagerie/jeton", headers={"Host": f"localhost:{PORT}"})).read())["jeton"])
        attendre(lambda: (mails / "messages" / "2.json").exists())
        time.sleep(1.5)
        faux_mail(mails, 101, "Sophie Exemple", "Pub sur nos 12 camionnettes", "Bonjour, on a 12 camionnettes à Namur. On peut en parler ?")
        faux_mail(mails, 102, "Julie Exemple", "Prix pour 2 voitures ?", "Combien pour 2 voitures pendant 3 mois ? MODE-QUESTION", a="info.annonceur@adsmove.be")
        faux_mail(mails, 103, "Thomas Exemple", "Assurance", "Je dois prévenir mon assurance ? MODE-PLANTE", a="info.conducteur@adsmove.be")
        faux_mail(mails, 104, "Lettre Exemple", "Notre lettre d'info", "Les nouveautés du mois MODE-SANSREP", a="contact@adsmove.be")
        faux_mail(mails, 105, "Karim Exemple", "Je roule 60 km par jour", "Je peux mettre une pub ? MODE-QUESTION", a="info.annonceur@adsmove.be")
        faux_mail(mails, 106, "Garage Exemple", "Merci pour la présentation", "Merci, on en parle en équipe.", a="contact@adsmove.be")
        # (la liste, pas la fiche : ouvrir une fiche la marque « lue »)
        attendre(lambda: all(m["etat"] != "prep" for m in api("/api/messagerie/liste?dossier=reception&filtre=tout", J)["messages"] if int(m["id"]) > 100)
                 and len(api("/api/messagerie/liste?dossier=reception&filtre=tout", J)["messages"]) == 8, 60)
        with sync_playwright() as p:
            nav = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
            for nom, ctx_args, fn in (("ordinateur 1440", {"viewport": {"width": 1440, "height": 900}}, lambda pg: ordinateur(pg, J, mails, smtp)),
                                      ("1280", {"viewport": {"width": 1280, "height": 800}}, lambda pg: bas(pg, 1280)),
                                      ("1440", {"viewport": {"width": 1440, "height": 800}}, lambda pg: bas(pg, 1440)),
                                      ("1920", {"viewport": {"width": 1920, "height": 1000}}, lambda pg: bas(pg, 1920)),
                                      ("téléphone", {"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True, "device_scale_factor": 2}, telephone)):
                ctx = nav.new_context(**ctx_args)
                pg = ctx.new_page()
                pg.on("pageerror", lambda e, n=nom: erreurs_js.append(f"{n} : {e}"))
                pg.on("console", lambda m, n=nom: erreurs_js.append(f"{n} : {m.text}") if m.type == "error" and "favicon" not in m.text and "status of 409" not in m.text else None)
                print(f"--- {nom}", flush=True)
                try:
                    fn(pg)
                except Exception as e:  # noqa: BLE001
                    ok(f"{nom} : parcours sans plantage", False, repr(e)[:400])
                    try:
                        print("    trace :", pg.evaluate("() => [window.__trace, document.querySelector('#panneau').hidden, document.activeElement?.outerHTML?.slice(0, 120), document.querySelector('#ml-sauve')?.innerText, document.querySelector('#ml-rep-outils')?.innerText]"))
                        print("    réseau :", RESEAU[-8:])
                    except Exception:  # noqa: BLE001
                        pass
                    pg.screenshot(path=CAP / f"plantage-{nom.replace(' ', '-')}.png")
                ctx.close()
            nav.close()
        ok("aucune erreur JavaScript", not erreurs_js, erreurs_js[:5])
        code = 0 if all(r for _, r in res) else 1
    finally:
        for x in procs:
            x.terminate()
        time.sleep(0.5)
        shutil.rmtree(tmp, ignore_errors=True)
    n = sum(1 for _, r in res if r)
    print(f"\n{n}/{len(res)} OK", flush=True)
    sys.exit(code)


if __name__ == "__main__":
    main()
