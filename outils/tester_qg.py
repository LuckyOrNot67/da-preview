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
  E-mails, Prospection), menu Ville, profil d'un agent (bouton injecté), parcours Messages → Sam → Profil. La 3D se charge mais on ne l'attend pas. Code 0 = tout va bien.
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
ONGLETS = [("bureau", None), ("plan", "Plan"), ("taches", "Tâches"), ("cerveau", "Cerveau"), ("messages", "Messages"), ("emails", "E-mails"), ("prospection", "Prospection")]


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


# Messages sans rechargement (Lucas, 2026-12-05) : un clic sur une autre discussion ne change que la colonne droite ; un message qui
# arrive fait monter son auteur en haut de la liste sans toucher à ce que Lucas tape. Le message est ajouté à la COPIE de l'état
# (fichier servi au navigateur), puis le QG le relit par son chemin normal (__qg.rafraichir).


def simuler_message(copie, qui, texte, minute):
    f = copie / "entreprise" / "etat.json"
    e = json.loads(f.read_text(encoding="utf-8"))
    e["journal"].append({"date": f"2099-02-01T10:{minute:02d}:00+01:00", "type": "message", "de": qui, "a": "lucas", "texte": texte})
    f.write_text(json.dumps(e, ensure_ascii=False), encoding="utf-8")


def verifier_messages_sur_place(page, res, pe, nom, copie):
    avant, faux, etape = len(pe), [], "début"
    f_etat = copie / "entreprise" / "etat.json"
    origine = f_etat.read_text(encoding="utf-8")  # remis tel quel à la fin : les faux messages ne doivent pas fausser les autres tests
    tel = nom == "telephone"
    try:
        page.evaluate("() => document.querySelector('[data-act=\"fermer\"]')?.click()")
        etape = "onglet Messages"
        cliquer(page, page.get_by_role("button", name="Messages"))
        page.wait_for_selector("#panneau .m-liste.convs", state="attached", timeout=8000)
        if not tel:
            etape = "clic sur une autre discussion"
            r = page.evaluate("""async () => {
              const P = document.querySelector('#panneau'), L = P.querySelector('.m-liste.convs'), M0 = P.querySelector('.m-fil');
              const A = L.querySelector('button.sel').dataset.id, B = [...L.children].find((b) => !b.classList.contains('sel')).dataset.id;
              L.scrollTop = 40; const sc = L.scrollTop; const m = P.querySelector('#msg'); m.value = 'TEST-brouillon-de-' + A; m.dispatchEvent(new Event('input', { bubbles: true }));
              P.querySelector(`.m-liste.convs > button[data-id="${B}"]`).click();
              const nomB = window.__qg.AGENTS.find((a) => a.id === B).nom;
              const o = { memeListe: P.querySelector('.m-liste.convs') === L, memeColonne: P.querySelector('.m-fil') === M0, anim: P.getAnimations().filter((a) => a.playState === 'running').map((a) => (a.animationName || a.transitionProperty || '?') + ':' + a.playState + ':' + Math.round(a.currentTime ?? 0)).join(','),
                sel: [...L.querySelectorAll('button.sel')].map((b) => b.dataset.id), attendu: B, prenom: P.querySelector('.m-fil .c-haut span > b')?.textContent, nomB,
                fil: !!P.querySelector('.m-fil #fil'), msgVide: P.querySelector('#msg').value === '', scAvant: sc, scApres: L.scrollTop };
              P.querySelector(`.m-liste.convs > button[data-id="${A}"]`).click();
              o.brouillon = P.querySelector('#msg').value; o.brouillonAttendu = 'TEST-brouillon-de-' + A; o.memeListe2 = P.querySelector('.m-liste.convs') === L;
              const mm = P.querySelector('#msg'); mm.value = ''; mm.dispatchEvent(new Event('input', { bubbles: true }));
              return o; }""")
            if not (r["memeListe"] and r["memeColonne"] and r["memeListe2"]):
                faux.append(f"panneau reconstruit : {r}")
            if r["anim"]:
                faux.append(f"animation d'ouverture rejouée : {r['anim']}")
            if r["sel"] != [r["attendu"]] or r["prenom"] != r["nomB"] or not r["fil"] or not r["msgVide"]:
                faux.append(f"sélection ou fil faux : {r}")
            if r["scAvant"] != r["scApres"]:
                faux.append(f"défilement de la liste perdu : {r['scAvant']} → {r['scApres']}")
            if r["brouillon"] != r["brouillonAttendu"]:
                faux.append(f"brouillon perdu en revenant : « {r['brouillon']} »")
            page.screenshot(path=str(SORTIE / f"{nom}-messages-sur-place.png"))
        else:
            etape = "téléphone : liste → fil → retour"
            cliquer(page, page.locator("#panneau .m-liste.convs > button").nth(1))
            page.wait_for_selector("#panneau #fil", state="visible", timeout=8000)
            page.evaluate("() => { const m = document.querySelector('#msg'); m.value = 'TEST-brouillon-tel'; m.dispatchEvent(new Event('input', { bubbles: true })); }")
            qui = page.evaluate("() => document.querySelector('#panneau .m-liste.convs button.sel')?.dataset.id")
            cliquer(page, page.locator('#panneau [data-act="msgs-retour"]'))
            page.wait_for_selector("#panneau .m-liste.convs", state="visible", timeout=8000)
            cliquer(page, page.locator(f'#panneau .m-liste.convs > button[data-id="{qui}"]'))
            page.wait_for_selector("#panneau #fil", state="visible", timeout=8000)
            b = page.evaluate("() => document.querySelector('#msg').value")
            if b != "TEST-brouillon-tel":
                faux.append(f"téléphone : brouillon perdu en revenant (« {b} »)")
            page.screenshot(path=str(SORTIE / f"{nom}-messages-fil.png"))
        # un message arrive pour le dernier de la liste, pendant que Lucas tape (curseur au milieu)
        etape = "message qui arrive"
        dernier = page.evaluate("""() => { const P = document.querySelector('#panneau'), L = P.querySelector('.m-liste.convs'), m = P.querySelector('#msg');
          m.value = 'TEST-saisie-en-cours'; m.dispatchEvent(new Event('input', { bubbles: true })); m.focus(); m.setSelectionRange(4, 4);
          window.__tL = L; window.__tM = m; window.__tB = P.querySelector('#fil .msg'); return L.lastElementChild.dataset.id; }""")
        simuler_message(copie, dernier, f"TEST-arrive-{nom}", 10 if tel else 0)
        page.evaluate("() => window.__qg.rafraichir()")
        page.wait_for_function(f"() => document.querySelector('#panneau .m-liste.convs')?.firstElementChild?.dataset.id === '{dernier}'", timeout=20000)
        r = page.evaluate("""() => { const P = document.querySelector('#panneau'), m = P.querySelector('#msg'), L = P.querySelector('.m-liste.convs');
          return { memeListe: L === window.__tL, memeChamp: m === window.__tM, valeur: m.value, curseur: m.selectionStart, focus: document.activeElement === m,
                   bulle: !window.__tB || window.__tB.isConnected, apercu: L.firstElementChild.querySelector('small')?.textContent || '' }; }""")
        if not r["memeListe"]:
            faux.append("liste reconstruite à l'arrivée du message")
        if not (r["memeChamp"] and r["valeur"] == "TEST-saisie-en-cours" and r["curseur"] == 4 and r["focus"]):
            faux.append(f"saisie dérangée : {r}")
        if not r["bulle"]:
            faux.append("fil ouvert reconstruit (anciennes bulles remplacées)")
        if f"TEST-arrive-{nom}" not in r["apercu"]:
            faux.append(f"aperçu non mis à jour : « {r['apercu']} »")
        # un message arrive dans la discussion ouverte : il s'ajoute au fil, les anciennes bulles restent
        etape = "message dans la discussion ouverte"
        ouvert = page.evaluate("() => document.querySelector('#panneau .m-liste.convs button.sel')?.dataset.id")
        if ouvert:
            simuler_message(copie, ouvert, f"TEST-fil-{nom}", 12 if tel else 2)
            page.evaluate("() => window.__qg.rafraichir()")
            page.wait_for_function(f"() => (document.querySelector('#fil')?.textContent || '').includes('TEST-fil-{nom}')", timeout=20000)
            r = page.evaluate("() => ({ bulle: !window.__tB || window.__tB.isConnected, valeur: document.querySelector('#msg').value, champ: document.querySelector('#msg') === window.__tM, premier: document.querySelector('#panneau .m-liste.convs').firstElementChild.dataset.id })")
            if not (r["bulle"] and r["champ"] and r["valeur"] == "TEST-saisie-en-cours"):
                faux.append(f"fil ou saisie dérangés par un message de la discussion ouverte : {r}")
            if r["premier"] != ouvert:
                faux.append(f"la discussion ouverte n'est pas passée en haut : {r['premier']}")
        page.screenshot(path=str(SORTIE / f"{nom}-messages-arrivee.png"))
        page.evaluate("() => { const m = document.querySelector('#msg'); if (m) { m.value = ''; m.dispatchEvent(new Event('input', { bubbles: true })); } }")
    except Exception as e:  # noqa: BLE001
        faux.append(f"bloqué à l'étape « {etape} » : {str(e).splitlines()[0]}")
    f_etat.write_text(origine, encoding="utf-8")
    res.append({"scenario": "Messages : discussion changée sur place, message qui arrive en haut", "ok": not faux and not pe[avant:],
                "detail": " | ".join(faux + pe[avant:])})


# Durées des tâches (Lucas, 2026-12-05 : « En cours · 3 h » sur une tâche lancée à l'instant, puis 25 min au lieu de 3).
# Lignes de test relatives à maintenant, ajoutées à la COPIE ; les vraies lignes des agents de test sont retirées le temps du test.
AGENTS_DUREES = ("tom", "zoe", "nino", "malo", "jade", "lina")


def lignes_durees():
    import datetime
    now = datetime.datetime.now().astimezone()
    d = lambda m: (now - datetime.timedelta(minutes=m)).isoformat(timespec="seconds")  # noqa: E731
    t = lambda de, i, etat, m: {"date": d(m), "type": "tache", "de": de, "id": i, "etat": etat, "texte": i}  # noqa: E731
    return [
        t("tom", "TEST-DUREE-rouvert", "en cours", 180), t("tom", "TEST-DUREE-rouvert", "fait", 170), t("tom", "TEST-DUREE-rouvert", "en cours", 5),
        t("zoe", "TEST-DUREE-attente", "en attente", 25), t("zoe", "TEST-DUREE-attente", "en cours", 3),
        t("nino", "TEST-DUREE-bloque", "en cours", 40), t("nino", "TEST-DUREE-bloque", "bloqué", 30), t("nino", "TEST-DUREE-bloque", "en cours", 2),
        t("malo", "TEST-DUREE-pileC", "en attente", 100), t("malo", "TEST-DUREE-pileC", "fait", 90),
        t("malo", "TEST-DUREE-pileA", "en attente", 10), t("malo", "TEST-DUREE-pileB", "en attente", 8), t("malo", "TEST-DUREE-pileC", "en attente", 1),
        t("jade", "TEST-DUREE-silence", "en cours", 30),
        t("lina", "TEST-DUREE-fichiers", "en cours", 30),
        {"date": d(1), "type": "rapport", "de": "qg", "a": "max", "auto": True, "pour": "lina", "tache": "TEST-DUREE-fichiers",
         "derniere_activite": d(4), "texte": "Point auto (test)"},
    ]


ATTENDU_DUREES = {"TEST-DUREE-rouvert": "En cours · 5 min", "TEST-DUREE-attente": "En cours · 3 min", "TEST-DUREE-bloque": "En cours · 40 min",
                  "TEST-DUREE-pileA": "En attente · 1ᵉ de la pile", "TEST-DUREE-pileB": "En attente · 2ᵉ de la pile",
                  "TEST-DUREE-pileC": "En attente · 3ᵉ de la pile", "TEST-DUREE-silence": "sans nouvelle depuis 30 min · dernière activité ",
                  "TEST-DUREE-fichiers": "En cours · 30 min"}


def verifier_durees(page, res, pe, nom, copie):
    avant, faux = len(pe), []
    f_etat = copie / "entreprise" / "etat.json"
    origine = f_etat.read_text(encoding="utf-8")
    try:
        e = json.loads(origine)
        e["journal"] = [x for x in e["journal"] if x.get("de") not in AGENTS_DUREES and x.get("pour") not in AGENTS_DUREES] + lignes_durees()
        f_etat.write_text(json.dumps(e, ensure_ascii=False), encoding="utf-8")
        page.evaluate("() => window.__qg.rafraichir()")
        page.evaluate("() => document.querySelector('[data-act=\"fermer\"]')?.click()")
        cliquer(page, page.get_by_role("button", name="Tâches"))
        page.wait_for_function("() => (document.querySelector('#panneau')?.textContent || '').includes('TEST-DUREE-rouvert')", timeout=20000)
        lus = page.evaluate("""() => Object.fromEntries([...document.querySelectorAll('#panneau .tl')].map((b) => [b.querySelector('.tl-t')?.textContent,
          b.querySelector('.pill')?.textContent || '']).filter(([t]) => t && t.startsWith('TEST-DUREE')))""")
        for k, v in ATTENDU_DUREES.items():
            if not (lus.get(k) or "").startswith(v):
                faux.append(f"{k} : attendu « {v}… », lu « {lus.get(k)} »")
        el = page.locator("#panneau .tl", has_text="TEST-DUREE-pileA").first
        el.scroll_into_view_if_needed()
        page.screenshot(path=str(SORTIE / f"{nom}-durees.png"))
        page.locator("#panneau .tl", has_text="TEST-DUREE-silence").first.scroll_into_view_if_needed()
        page.screenshot(path=str(SORTIE / f"{nom}-durees-sans-nouvelle.png"))
    except Exception as ex:  # noqa: BLE001
        faux.append(f"bloqué : {str(ex).splitlines()[0]}")
    f_etat.write_text(origine, encoding="utf-8")
    try:
        page.evaluate("() => window.__qg.rafraichir()")
    except Exception:  # noqa: BLE001
        pass
    res.append({"scenario": "Tâches : durées (id rouvert, attente puis en cours, bloqué, pile) et sans nouvelle", "ok": not faux and not pe[avant:],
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
        msg = (f"Pas encore de flèches chez Lucas ({etat.get('pourquoi') or 'raison non donnée : QG local sur un ancien code ?'}). "
               "Normal pendant une tâche : elles viennent seules 3 min après la fin du travail de la Technique, si la version est validée.")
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
    sys.path.insert(0, str(RACINE / "outils"))
    import qg as journal_qg
    version_testee = journal_qg.version_qg(copie / "qg")  # l'empreinte de CE QU'ON TESTE (pas de qg/, qui peut bouger pendant le test)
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
                verifier_messages_sur_place(page, res, pe, nom, copie)
                verifier_durees(page, res, pe, nom, copie)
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
    rate = any(v["erreurs_console"] or not all(s["ok"] for s in v.get("scenarios", [])) for v in rapport.values())
    if not rate and len(rapport) == len(VUES):
        # Validation (règle de Lucas, 2026-12-05) : sans erreur, ordinateur ET téléphone → l'empreinte testée est notée ; le QG local
        # n'allume les flèches que pour une version notée ici (outils/local.py, etat_qg). Fichier non versionné (.gitignore).
        valide = RACINE / "entreprise" / ".qg-valide"
        tmp = valide.with_name(".qg-valide.tmp")
        tmp.write_text(json.dumps({"version": version_testee, "date": journal_qg.maintenant()}), encoding="utf-8")
        tmp.replace(valide)
        print(f"Version {version_testee} validée : les flèches pourront s'allumer chez Lucas quand la Technique aura fini.")
        if version_testee != journal_qg.version_qg(RACINE / "qg"):
            print("ATTENTION : qg/ a changé pendant le test : la version actuelle n'est PAS validée, relance le test.")
    else:
        print("Version NON validée : pas de flèches chez Lucas tant que ce test n'est pas sans erreur.")
    sys.exit(1 if rate else 0)


if __name__ == "__main__":
    main()
