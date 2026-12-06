"""Banc de la maquette E-mails v3 (v2 + colonne de gauche remplie + ville visible) (Léo, 2026-12-06) : poste de validation. Ordinateur + téléphone, sur la copie servie par le QG local (port 4400).
Lancer : ~/.adsmove-tests/bin/python -u livrables/technique/2026-12-05-emails-refonte/banc/tester_maquette.py
Un seul banc navigateur à la fois (erreur du 05/12).
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:4400/livrables/technique/2026-12-05-emails-refonte/maquette/"
CAP = pathlib.Path(__file__).parent / "captures"
CAP.mkdir(exist_ok=True)
ok = ko = 0


def verif(nom, cond):
    global ok, ko
    if cond:
        ok += 1
    else:
        ko += 1
    print(("OK  " if cond else "ÉCHEC ") + nom, flush=True)


def ligne(page, mid):
    return page.locator(f".ligne[data-id='{mid}']")


def fin_reecriture(page, n_avant):
    """Attend la bulle de fin de l'agent (une bulle agent de plus qu'avant, sans bulle « travail »)."""
    page.wait_for_function(
        "n => document.querySelectorAll('.bulle.agent:not(.travail)').length > n && !document.querySelector('.bulle.travail')",
        arg=n_avant, timeout=15000)


def texte_net(page):
    """Le texte de la réponse sans les mots barrés (retirés)."""
    return page.evaluate("() => { const c = document.querySelector('#rep-texte').cloneNode(true); c.querySelectorAll('del').forEach(d => d.remove()); return c.innerText; }")


def changes(page):
    return page.locator("#rep-texte mark, #rep-texte del").count()


def nb_agent(page):
    return page.locator(".bulle.agent:not(.travail)").count()


def ordinateur(page):
    page.goto(URL)
    page.wait_for_selector(".ligne")
    verif("ordi : 3 colonnes visibles", all(page.locator(s).is_visible() for s in (".nav", ".liste", ".lecture")))
    verif("ordi : à gauche Nouvel e-mail, Réception, Envoyés",
          page.locator("#nouveau").is_visible() and page.locator(".nav [data-dossier]").count() == 2)
    verif("ordi : l'accueil explique qu'on valide", "tu valides" in page.inner_text(".accueil"))
    verif("ordi : 6 e-mails à traiter (pastille)", page.inner_text("#nb-total").strip() == "6")
    verif("ordi : À traiter n'a que les non traités", page.locator(".ligne").count() == 6 and ligne(page, "m-garage").count() == 0)
    # v3 : la ville visible à gauche (environ un quart)
    v = page.locator(".ville").bounding_box()
    m = page.locator("#mail").bounding_box()
    verif(f"ordi : ville visible à gauche, environ un quart (panneau à {m['x']:.0f} px)", page.locator(".ville").is_visible() and 300 <= m["x"] <= 420 and v["x"] == 0)
    # v3 : tri par état, avec les nombres
    etats = page.locator("#etats .tri-ligne").all_inner_texts()
    verif(f"ordi : tri par état avec nombres ({etats})", [e.replace("\n", " ") for e in etats] == ["Question pour toi 2", "Réponse prête 2", "En préparation 2"])
    adrs = [a.replace("\n", " ") for a in page.locator("#adresses .tri-ligne").all_inner_texts()]
    verif(f"ordi : tri par adresse qui a reçu ({adrs})", adrs == ["contact@ 1", "info.annonceur@ 2", "info.conducteur@ 2", "partenaires@ 1"])
    agents = page.inner_text("#agents")
    verif("ordi : en bas, les agents qui préparent en ce moment", "Thomas Renard" in agents and "Boulangerie Exemple" in agents
          and page.locator("#agents .agent-ligne:not(.fini)").count() == 2 and "2 au travail" in page.inner_text("#nb-agents"))
    verif("ordi : plus d'encart « Préparé tout seul »", page.locator(".auto").count() == 0)
    verif("ordi : la colonne de gauche ne déborde pas", page.evaluate("(() => { const n = document.querySelector('.nav'); return n.scrollHeight <= n.clientHeight + 1; })()"))
    page.wait_for_timeout(1100)
    verif("ordi : le temps des agents avance", page.inner_text("#agents .agent-temps >> nth=0").strip() not in ("0 s", ""))
    page.screenshot(path=CAP / "ordi-0-colonne.png")
    # trier par état, puis par adresse, puis tout voir
    page.click("#etats .tri-ligne:has-text('Question pour toi')")
    verif("ordi : tri Question pour toi → Julie et l'Atelier seuls", page.locator(".ligne").count() == 2
          and ligne(page, "m-julie").count() == 1 and ligne(page, "m-atelier").count() == 1)
    verif("ordi : le tri choisi est rappelé", "Question pour toi" in page.inner_text("#tri-actif"))
    adrs = [a.replace("\n", " ") for a in page.locator("#adresses .tri-ligne").all_inner_texts()]
    verif(f"ordi : les adresses comptent dans ce tri ({adrs})", adrs == ["contact@ 0", "info.annonceur@ 1", "info.conducteur@ 0", "partenaires@ 1"])
    page.click("#adresses .tri-ligne[data-adr='info.annonceur@adsmove.be']")
    verif("ordi : + tri info.annonceur@ → Julie seule", page.locator(".ligne").count() == 1 and ligne(page, "m-julie").count() == 1)
    page.screenshot(path=CAP / "ordi-0b-tri.png")
    page.click("#tri-actif .lien")
    verif("ordi : Tout voir → retour aux 6", page.locator(".ligne").count() == 6 and page.locator("#tri-actif").is_hidden())
    page.click("#agents .agent-ligne:has-text('Boulangerie')")
    verif("ordi : clic sur un agent → ouvre son e-mail", "camionnette de livraison" in page.inner_text(".l-haut"))
    page.click("[data-filtre='atraiter']")
    verif("ordi : états visibles", "Question pour toi" in ligne(page, "m-julie").inner_text()
          and "En préparation" in ligne(page, "m-thomas").inner_text()
          and "Réponse prête" in ligne(page, "m-sophie").inner_text())
    verif("ordi : pas encore ouvert = en gras + point", "non-lu" in ligne(page, "m-julie").get_attribute("class"))
    page.screenshot(path=CAP / "ordi-1-accueil.png")
    page.click("[data-filtre='tout']")
    verif("ordi : Tout montre aussi les traités (grisés)", "traite" in (ligne(page, "m-garage").get_attribute("class") or ""))
    page.click("[data-filtre='atraiter']")

    # Réponse prête : Sophie
    ligne(page, "m-sophie").click()
    verif("ordi : ouvert → plus en gras", "non-lu" not in ligne(page, "m-sophie").get_attribute("class"))
    verif("ordi : part de contact@ imposé, sans menu", "contact@adsmove.be" in page.inner_text(".rep-de")
          and page.locator(".reponse select").count() == 0)
    verif("ordi : bouton Valider et envoyer depuis contact@", "contact@" in page.inner_text("#envoyer") and page.locator("#envoyer").is_enabled())
    verif("ordi : messages d'avant repliés", page.locator(".replies").count() == 1)
    original = page.inner_text("#rep-texte")
    n = nb_agent(page)
    page.click(".puce:has-text('Plus court')")
    verif("ordi : envoyer grisé tout de suite pendant la réécriture", page.locator("#envoyer").is_disabled())
    verif("ordi : l'agent dit qu'il réécrit", page.locator(".bulle.travail").count() == 1)
    page.wait_for_selector("#rep-texte del", timeout=10000)
    page.screenshot(path=CAP / "ordi-2-direct.png")
    fin_reecriture(page, n)
    verif("ordi : changements montrés (retirés barrés)", page.locator("#rep-texte del").count() > 0)
    verif("ordi : texte changé (plus court)", len(texte_net(page)) < len(original))
    verif("ordi : version 2", "Version 2" in page.inner_text(".rep-outils"))
    page.screenshot(path=CAP / "ordi-3-change.png")
    page.click("#revenir")
    verif("ordi : retour à la version d'avant", page.inner_text("#rep-texte") == original and changes(page) == 0)

    # Demande libre + ce que Lucas tape pendant ce temps n'est pas perdu
    n = nb_agent(page)
    page.fill(".chat-saisie textarea", "dis-lui qu'on peut passer la voir mardi")
    page.click(".chat-saisie .bt")
    page.fill(".chat-saisie textarea", "texte que je tape pendant ce temps")
    fin_reecriture(page, n)
    verif("ordi : demande libre appliquée et surlignée", "passer la voir mardi" in page.inner_text("#rep-texte mark >> nth=0") or "mardi" in " ".join(page.locator("#rep-texte mark").all_inner_texts()))
    verif("ordi : ma saisie dans la discussion gardée", page.input_value(".chat-saisie textarea") == "texte que je tape pendant ce temps")
    page.fill(".chat-saisie textarea", "")

    # Brouillon modifié à la main pendant une réécriture : jamais écrasé
    ligne(page, "m-karim").click()
    n = nb_agent(page)
    page.click(".puce:has-text('Plus chaleureux')")
    page.click("text=Modifier à la main")
    page.locator("textarea.rep-texte").press("End")
    page.locator("textarea.rep-texte").press("Control+End")
    page.keyboard.type(" PS de Lucas.")
    fin_reecriture(page, n)
    verif("ordi : ma modification gardée (rien remplacé)", "PS de Lucas." in page.input_value("textarea.rep-texte"))
    verif("ordi : une seule version pour ma frappe (pas une par touche)", "Version 2 · modifiée par toi" in page.inner_text(".rep-outils"))
    verif("ordi : l'agent le dit et propose sa version", "rien remplacé" in page.inner_text(".chat-fil")
          and page.locator("text=Prendre sa version").count() == 1)
    page.screenshot(path=CAP / "ordi-4-main.png")
    page.click("text=Prendre sa version")
    verif("ordi : sa version prise sur demande", "Un grand merci" in page.inner_text("#rep-texte"))
    page.click("#revenir")
    verif("ordi : retour à ma version", "PS de Lucas." in page.inner_text("#rep-texte"))

    # Question pour toi : Julie
    ligne(page, "m-julie").click()
    verif("ordi : question → pas d'envoi possible", page.locator("#envoyer").is_disabled() and page.locator(".attente.jaune").count() == 1)
    verif("ordi : la question de l'agent est dans l'e-mail", page.locator(".bulle.question").count() == 1)
    page.screenshot(path=CAP / "ordi-5-question.png")
    n = nb_agent(page)
    page.fill(".chat-saisie textarea", "X € par mois et par camionnette")
    page.keyboard.press("Enter")
    fin_reecriture(page, n)
    verif("ordi : réponse rédigée avec ma réponse", "X € par mois et par camionnette" in page.inner_text("#rep-texte"))
    verif("ordi : état → Réponse prête", "Réponse prête" in ligne(page, "m-julie").inner_text())
    verif("ordi : part de info.annonceur@ (l'adresse qui a reçu)", "info.annonceur@adsmove.be" in page.inner_text(".rep-de"))
    page.click("#envoyer")
    verif("ordi : envoyé (maquette, rien n'est parti)", "rien n'est parti" in page.inner_text("#toast") and "info.annonceur@" in page.inner_text("#toast"))
    verif("ordi : sorti de À traiter", ligne(page, "m-julie").count() == 0)

    # Ne pas répondre
    ligne(page, "m-atelier").click()
    page.click("text=Ne pas répondre")
    verif("ordi : ne pas répondre → sorti de À traiter", ligne(page, "m-atelier").count() == 0)

    # Préparation automatique : Thomas passe de « En préparation » à « Question pour toi »
    page.wait_for_function("() => document.querySelector(\".ligne[data-id='m-thomas']\")?.innerText.includes('Question pour toi')", timeout=10000)
    verif("ordi : préparation automatique (Thomas)", True)
    page.wait_for_function("() => !document.querySelector(\"#agents .agent-ligne:not(.fini)\")", timeout=10000)
    verif("ordi : plus personne au travail → message clair", "Aucun agent au travail" in page.inner_text("#agents"))
    verif("ordi : le dernier fini reste visible", page.locator("#agents .agent-ligne.fini").count() == 1)

    # Envoyés
    page.click(".nav [data-dossier='envoyes']")
    verif("ordi : Envoyés contient Julie et Garage", ligne(page, "m-julie").count() == 1 and ligne(page, "m-garage").count() == 1)
    verif("ordi : Envoyés → tri par adresse de départ, pas d'états", page.locator("#tri-etat").is_hidden() and "envoyé depuis" in page.inner_text("#titre-adresses").lower())
    page.click("#adresses .tri-ligne[data-adr='contact@adsmove.be']")
    verif("ordi : envoyés depuis contact@ → Garage seul", page.locator(".ligne").count() == 1 and ligne(page, "m-garage").count() == 1)
    page.click("#adresses .tri-ligne[data-adr='contact@adsmove.be']")
    ligne(page, "m-julie").click()
    verif("ordi : e-mail envoyé lisible", "X € par mois" in page.inner_text(".l-doc"))

    # Nouvel e-mail : choix de l'adresse
    page.click("#nouveau")
    verif("ordi : nouvel e-mail, 4 adresses au choix", page.locator("#choix-de option").count() == 4)
    verif("ordi : envoyer grisé sans destinataire", page.locator("#envoyer").is_disabled())
    page.select_option("#choix-de", "info.conducteur@adsmove.be")
    page.fill("#nouveau-a", "quelquun@exemple.be")
    page.fill("#nouveau-objet", "Essai")
    page.fill(".chat-saisie textarea", "demande-lui ses disponibilités pour la pose")
    page.click(".chat-saisie .bt")
    page.wait_for_function("() => document.querySelector('#nouveau-texte').value.includes('disponibilités')", timeout=10000)
    verif("ordi : l'agent rédige le premier jet", True)
    verif("ordi : ma demande à l'agent vidée après envoi", page.input_value(".chat-saisie textarea") == "")
    verif("ordi : envoyer depuis info.conducteur@", "info.conducteur@" in page.inner_text("#envoyer") and page.locator("#envoyer").is_enabled())
    page.screenshot(path=CAP / "ordi-6-nouveau.png")
    page.click("#envoyer")
    verif("ordi : nouvel e-mail dans Envoyés", "Essai" in page.inner_text("#lignes"))

    # Arrivée d'un e-mail : préparé tout seul
    page.click(".nav [data-dossier='reception']")
    page.wait_for_selector(".ligne[data-id='m-sarah']", timeout=20000)
    verif("ordi : nouvel e-mail arrivé, en préparation", "En préparation" in ligne(page, "m-sarah").inner_text()
          or "Réponse prête" in ligne(page, "m-sarah").inner_text())
    page.wait_for_function("() => document.querySelector(\".ligne[data-id='m-sarah']\")?.innerText.includes('Réponse prête')", timeout=10000)
    verif("ordi : sa réponse est prête toute seule", True)
    verif("ordi : aucune image ni script injecté", page.locator(".lecture img, .lecture script, .liste img").count() == 0)


def telephone(page):
    page.goto(URL)
    page.wait_for_selector(".ligne")
    verif("tél : la liste d'abord", page.locator(".liste").is_visible() and not page.locator(".nav").is_visible()
          and not page.locator(".lecture").is_visible())
    verif("tél : plein écran, pas de ville", not page.locator(".ville").is_visible())
    verif("tél : agents au travail résumés en haut", page.locator("#agents-tel").is_visible() and "Thomas Renard" in page.inner_text("#agents-tel"))
    verif("tél : tri par état et adresse en puces", page.locator(".puce-etat").count() == 3 and page.locator(".puce-adr").count() == 4)
    page.click(".puce-etat[data-etat='prete']")
    verif("tél : tri Réponse prête", page.locator(".ligne").count() == 2 and ligne(page, "m-sophie").count() == 1)
    page.click("#tri-actif .lien")
    verif("tél : Réception / Envoyés et bouton +", page.locator(".segments").is_visible() and page.locator("#nouveau-tel").is_visible())
    page.screenshot(path=CAP / "tel-1-liste.png")
    ligne(page, "m-karim").click()
    verif("tél : e-mail seul à l'écran", page.locator(".lecture").is_visible() and not page.locator(".liste").is_visible())
    page.screenshot(path=CAP / "tel-2-email.png")
    n = nb_agent(page)
    page.click(".puce:has-text('Plus court')")
    fin_reecriture(page, n)
    verif("tél : réécriture montrée", changes(page) > 0)
    page.locator("#envoyer").scroll_into_view_if_needed()
    verif("tél : Valider et envoyer atteignable", page.locator("#envoyer").is_visible())
    page.locator(".chat-saisie textarea").scroll_into_view_if_needed()
    page.screenshot(path=CAP / "tel-3-discussion.png")
    verif("tél : pas de débordement horizontal", page.evaluate("document.documentElement.scrollWidth") <= 390)
    page.click(".lecture .retour")
    verif("tél : retour → liste", page.locator(".liste").is_visible())
    page.click("#nouveau-tel")
    verif("tél : nouvel e-mail avec choix de l'adresse", page.locator("#choix-de").is_visible())
    page.screenshot(path=CAP / "tel-4-nouveau.png")
    page.click(".lecture .retour")
    page.click(".seg[data-dossier='envoyes']")
    verif("tél : Envoyés", ligne(page, "m-garage").count() == 1)


with sync_playwright() as pw:
    nav = pw.chromium.launch()
    for nom, opts, fn in (("ordi", {"viewport": {"width": 1440, "height": 900}}, ordinateur),
                          ("tél", {**pw.devices["iPhone 13"]}, telephone)):
        ctx = nav.new_context(**opts)
        page = ctx.new_page()
        erreurs = []
        page.on("pageerror", lambda e: erreurs.append(str(e)))
        page.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
        try:
            fn(page)
        except Exception as e:  # noqa
            verif(f"{nom} : parcours sans plantage ({str(e)[:300]})", False)
            page.screenshot(path=CAP / f"{nom}-plantage.png")
        verif(f"{nom} : 0 erreur console ({erreurs[:3]})", not erreurs)
        ctx.close()
    nav.close()
print(f"\n{ok} OK, {ko} échec(s)")
sys.exit(1 if ko else 0)
