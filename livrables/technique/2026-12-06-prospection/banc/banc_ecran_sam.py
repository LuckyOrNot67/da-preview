#!/usr/bin/env python3
"""Banc de l'écran Prospection (Sam, 2026-12-06). Données INVENTÉES (domaines exemple.be / .test, aucun vrai nom).
Sert le dépôt sur un port libre ; les routes /api/* sont simulées par Playwright (faux serveur du Mac, contrat §10).
Captures : livrables/technique/2026-12-06-prospection/captures/. Code 0 = tout va bien.
Usage : python3 livrables/technique/2026-12-06-prospection/banc/banc_ecran_sam.py"""
import copy, functools, http.server, json, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

RACINE = Path(__file__).resolve().parents[4]
CAPT = RACINE / "livrables" / "technique" / "2026-12-06-prospection" / "captures"
CAPT.mkdir(parents=True, exist_ok=True)
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
H = "2026-12-06T09:00:00+01:00"

def annonceur(i, nom, statut, niveau, adresse, **kw):
    f = {"id": f"a-{i:016x}", "rev": 1, "cible": kw.get("cible", "annonceur"),
         "entreprise": {"nom": nom, "domaine": "exemple.be", "site": "https://www.exemple.be/", "secteur": kw.get("secteur", "Boulangerie"), "ville": kw.get("ville", "Namur"),
                        "forme": "SRL", "bce": "0123.456.789", "telephone": {"numero": "+32 2 000 00 00", "page": "https://www.exemple.be/contact"}},
         "pourquoi": kw.get("pourquoi", "Plusieurs camionnettes de livraison visibles en ville, clientèle locale : une campagne sur véhicules colle bien."),
         "contact": {"email": None if not adresse else {"adresse": adresse, "niveau": niveau, "verification": {"page": kw.get("page", "https://www.exemple.be/contact"), "le": H,
                     "extrait": kw.get("extrait", "… Contactez-nous : " + adresse + " · du lundi au vendredi …"), "raison": kw.get("raison")}, "accord": None},
                     "decideur": kw.get("decideur")},
         "statut": statut, "oppose": statut == "oppose", "lot": "l-20261206-a1b2c3", "email_id": kw.get("email_id"), "notes": "",
         "historique": [{"le": H, "par": "recherche", "quoi": "créée"}], "cree_le": H, "modifie_le": kw.get("le", H)}
    return f

A = [annonceur(1, "Boulangerie Exemple SRL", "a_trier", "generique_verifie", "info@exemple.be", decideur={"nom": "Prénom Inventé", "fonction": "Gérant", "page": "https://www.exemple.be/equipe"}),
     annonceur(2, "Garage Fictif SA", "retenu", "devine_ne_pas_envoyer", "contact@exemple.be", secteur="Garage", ville="Liège", raison="pas sur la page", le="2026-12-06T08:00:00+01:00"),
     annonceur(3, "Traiteur Imaginaire SRL", "retenu", "generique_verifie", "bonjour@exemple.be", secteur="Traiteur", ville="Mons", le="2026-12-06T07:00:00+01:00"),
     annonceur(4, "Taxis Test SRL", "a_trier", "nominatif_sans_accord", "jean.test@exemple.be", cible="flotte", secteur="Taxi", ville="Bruxelles", le="2026-12-05T10:00:00+01:00"),
     annonceur(5, "Piège <img src=x onerror=alert(1)> SRL", "a_trier", None, None, pourquoi="<script>alert('x')</script> texte du web", ville="Gand", le="2026-12-05T09:00:00+01:00"),
     annonceur(6, "Fleuriste Essai SRL", "ecarte", "generique_verifie", "info@essai.test", le="2026-12-04T09:00:00+01:00")]
A[4]["entreprise"]["site"] = "javascript:alert(1)"
C = [{"id": "c-00000000000000a1", "rev": 2, "prenom": "Conducteur", "nom": "Inventé", "telephone": "+32 470 00 00 00", "email": "", "commune": "Wavre",
      "vehicule": {"type": "particulier", "marque": "Marque", "modele": "Modèle", "annee": 2021, "leasing": "non", "accord_loueur": "inconnu"}, "source": "inscription_site",
      "consentement": {"le": "2026-12-01", "comment": "Il s'est inscrit sur le site."}, "statut": "valide", "notes": "",
      "historique": [{"le": H, "par": "lucas", "quoi": "statut a_appeler"}, {"le": H, "par": "lucas", "quoi": "statut appele"}, {"le": H, "par": "lucas", "quoi": "statut valide"}], "cree_le": H, "modifie_le": H},
     {"id": "c-00000000000000a2", "rev": 1, "prenom": "Autre", "nom": "", "telephone": "", "email": "autre@exemple.test", "commune": "Namur",
      "vehicule": {"type": "utilitaire"}, "source": "contact_lucas", "consentement": {"le": "2026-12-02", "comment": "Oui au téléphone."}, "statut": "inscrit", "notes": "", "historique": [], "cree_le": H, "modifie_le": H}]

class Faux:
    def __init__(self):
        self.A = {f["id"]: copy.deepcopy(f) for f in A}; self.C = {f["id"]: copy.deepcopy(f) for f in C}
        self.lot = None; self.posts = []; self.modele = True
    def compteurs(self):
        ca, cc = {}, {}
        for f in self.A.values(): ca[f["statut"]] = ca.get(f["statut"], 0) + 1
        for f in self.C.values(): cc[f["statut"]] = cc.get(f["statut"], 0) + 1
        return {"annonceurs": ca, "conducteurs": cc, "niveaux": {}}
    def etat(self):
        return {"recherche": {"active": True, "raison": None, "hebdo": True, "lot_en_cours": self.lot, "dernier": {"id": "l-20261205-aaaaaa", "etat": "fini", "demande": 5, "fin": "2026-12-05T11:00:00+01:00", "resultat": {"recues": 5, "creees": 4}},
                "prochain_hebdo": None, "semaine": {"lances": 1, "plafond": 4}}, "compteurs": self.compteurs(), "opposition": 0, "modele": self.modele, "consigne": True, "envoyes_aujourdhui": 0}
    def gerer(self, route):
        req = route.request; u = req.url.split("://", 1)[1].split("/", 1)[1]; u = "/" + u; chemin = u.split("?")[0]
        corps = json.loads(req.post_data or "{}") if req.method == "POST" else None
        if req.method == "POST": self.posts.append((chemin, corps))
        def rep(o, st=200): route.fulfill(status=st, content_type="application/json", body=json.dumps(o))
        if chemin == "/api/etat": return rep({"maj_locale": 1796547600})
        if chemin == "/api/messagerie/jeton": return rep({"jeton": "jeton-essai"})
        if req.headers.get("x-adsmove-jeton") != "jeton-essai" and chemin.startswith("/api/prospection"): return rep({"erreur": "jeton"}, 403)
        if chemin.startswith("/api/messagerie/liste"): return rep({"messages": [], "preparation": {"active": True}, "en_ce_moment": {}, "nb_atraiter": 0})
        if chemin == "/api/messagerie/n-0123abcd": return rep({"email": {"id": "n-0123abcd", "recu_sur": "info.annonceur@adsmove.be", "adr": "bonjour@exemple.be", "objet": "Votre flotte, notre pub"}, "versions": [{"n": 1, "texte": "Bonjour,\n\nTexte d'essai du modèle.", "quand": H}], "etat": "brouillon"})
        if chemin.startswith("/api/messagerie"): return rep({})
        if chemin == "/api/prospection": return rep(self.etat())
        m = re.fullmatch(r"/api/prospection/(annonceurs|conducteurs)", chemin)
        if m:
            D = self.A if m[1] == "annonceurs" else self.C
            if m[1] == "annonceurs": return rep({"fiches": [{"id": f["id"], "rev": f["rev"], "nom": f["entreprise"]["nom"], "ville": f["entreprise"]["ville"], "secteur": f["entreprise"]["secteur"], "cible": f["cible"],
                                                          "statut": f["statut"], "niveau": (f["contact"]["email"] or {}).get("niveau"), "oppose": f["oppose"], "modifie_le": f["modifie_le"]} for f in D.values()]})
            return rep({"fiches": [{"id": f["id"], "rev": f["rev"], "prenom": f["prenom"], "commune": f["commune"], "statut": f["statut"], "modifie_le": f["modifie_le"]} for f in D.values()]})
        m = re.fullmatch(r"/api/prospection/(annonceurs|conducteurs)/([ac]-[0-9a-f]{16})(?:/(\w+))?", chemin)
        if m:
            D = self.A if m[1] == "annonceurs" else self.C; f = D.get(m[2])
            if not f: return rep({"erreur": "inconnu"}, 404)
            if not m[3]: return rep(f)
            if corps.get("rev") != f["rev"]: return rep({"erreur": "version", "rev": f["rev"]}, 409)
            if m[3] == "statut":
                if corps["statut"] == "compte_a_creer": return rep({"erreur": "pas_de_serveur_de_comptes"}, 409)
                f["statut"] = corps["statut"]; f["rev"] += 1; f["historique"].append({"le": H, "par": "lucas", "quoi": "statut " + corps["statut"]}); return rep(f)
            if m[3] == "preparer":
                if (f["contact"]["email"] or {}).get("niveau") not in ("generique_verifie", "nominatif_accord"): return rep({"erreur": "adresse_non_envoyable"}, 422)
                f["statut"] = "email_pret"; f["email_id"] = "n-0123abcd"; f["rev"] += 1; return rep({"email_id": "n-0123abcd"}, 201)
        if chemin == "/api/prospection/recherche":
            self.lot = {"id": "l-20261206-bbbbbb", "etat": "en_cours", "lance_par": "lucas", "debut": "2026-12-06T09:58:00+01:00", "demande": 5, "resultat": None}
            return rep({"lot": self.lot}, 202)
        return rep({"erreur": "inconnu"}, 404)

def main():
    class S(http.server.ThreadingHTTPServer): daemon_threads = True
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = S(("127.0.0.1", 0), functools.partial(Q, directory=str(RACINE))); port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    res = []
    def ok(nom, c, d=""): res.append((nom, bool(c), d)); print(("OK   " if c else "ECHEC"), nom, "" if c else d)
    try:
        with sync_playwright() as p:
            nav = p.chromium.launch(headless=True, args=ARGS)
            for vue, opts in {"ordinateur": dict(viewport={"width": 1300, "height": 820}), "telephone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}.items():
                F = Faux(); ctx = nav.new_context(**opts); page = ctx.new_page(); err = []
                page.on("pageerror", lambda x: err.append(str(x)))
                page.on("console", lambda m: err.append(m.text) if m.type == "error" and "GL Driver" not in m.text and "Failed to load resource" not in m.text else None)
                page.on("dialog", lambda d: (err.append("dialog " + d.message), d.dismiss()))
                ctx.route(re.compile(r".*/api/.*"), F.gerer)
                # localhost = mode Mac (LOCAL)
                page.goto(f"http://localhost:{port}/qg/index.html", wait_until="load")
                page.wait_for_function("() => window.__qgPret === true", timeout=30000)
                page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
                page.evaluate("() => document.querySelector('[data-vue=prospection]').click()")
                page.wait_for_selector("#pr-lignes .pr-ligne", timeout=10000)
                ok(f"{vue} : onglet ouvert, liste à traiter", page.locator("#pr-lignes .pr-ligne").count() == 3, page.locator("#pr-lignes").inner_text())
                ok(f"{vue} : pastille de l'onglet", page.locator("#nb-prosp").inner_text() == "4", page.locator("#nb-prosp").inner_text())
                tel = vue == "telephone"
                # filtre « Tout » puis fiche « piège » : tout en texte, lien javascript: pas cliquable
                page.evaluate("() => [...document.querySelectorAll('#pr-filtres [data-pa=filtre]')].find((b) => b.dataset.v === 'tout').click()")
                page.wait_for_timeout(300)
                ok(f"{vue} : filtre Tout", page.locator("#pr-lignes .pr-ligne").count() == 6)
                if not tel: page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())"); page.screenshot(path=str(CAPT / f"{vue}-liste-tout.png"))
                page.evaluate("() => document.querySelector('[data-pa=ouvrir][data-id=\"a-0000000000000005\"]').click()")
                page.wait_for_selector("#pr-actions .pr-boutons", timeout=8000)
                ok(f"{vue} : piège en texte (aucune image, aucun script)", page.locator("#pr-l img, #pr-l script").count() == 0 and "<img" in page.locator("#pr-l .ml-haut").inner_text())
                ok(f"{vue} : lien javascript: non cliquable", page.locator("#pr-l a[href^='javascript']").count() == 0)
                ok(f"{vue} : liens sources en noopener noreferrer", page.evaluate("() => [...document.querySelectorAll('#pr-l a')].every((a) => a.rel === 'noopener noreferrer' && /^https?:/.test(a.href))"))
                # fiche à trier vérifiée
                page.evaluate("() => document.querySelector('[data-pa=retour]')?.click()")
                page.evaluate("() => document.querySelector('[data-pa=ouvrir][data-id=\"a-0000000000000001\"]').click()")
                page.wait_for_selector("#pr-l .pr-contact", timeout=8000)
                ok(f"{vue} : badge Vérifiée", "Vérifiée" in page.locator("#pr-l .pr-contact").inner_text())
                prep = page.locator("#pr-actions [data-pa=preparer]")
                ok(f"{vue} : à trier = Préparer grisé + raison", prep.is_disabled() and "Garde d'abord" in page.locator("#pr-actions").inner_text())
                bas = page.evaluate("() => { const r = document.querySelector('#pr-actions').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top > 0; }")
                ok(f"{vue} : boutons d'action visibles sans défiler", bas)
                page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())"); page.screenshot(path=str(CAPT / f"{vue}-fiche-a-trier.png"))
                # retenue mais devinée : grisé au dessin
                page.evaluate("() => document.querySelector('[data-pa=retour]')?.click()")
                page.evaluate("() => [...document.querySelectorAll('#pr-filtres [data-pa=filtre]')].find((b) => b.dataset.v === 'retenu').click()")
                page.wait_for_timeout(200)
                page.evaluate("() => document.querySelector('[data-pa=ouvrir][data-id=\"a-0000000000000002\"]').click()")
                page.wait_for_selector("#pr-l .pr-contact", timeout=8000)
                ok(f"{vue} : devinée = Préparer grisé + raison", page.locator("#pr-actions [data-pa=preparer]").is_disabled() and "pas retrouvée" in page.locator("#pr-actions").inner_text())
                if not tel: page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())"); page.screenshot(path=str(CAPT / f"{vue}-fiche-devinee.png"))
                # retenue vérifiée : Préparer → E-mails, brouillon ouvert
                page.evaluate("() => document.querySelector('[data-pa=retour]')?.click()")
                page.evaluate("() => document.querySelector('[data-pa=ouvrir][data-id=\"a-0000000000000003\"]').click()")
                page.wait_for_selector("#pr-actions [data-pa=preparer]:not([disabled])", timeout=8000)
                page.evaluate("() => document.querySelector('#pr-actions [data-pa=preparer]').click()")
                page.wait_for_selector("#ml", timeout=8000)
                page.wait_for_timeout(1200)
                ok(f"{vue} : Préparer ouvre l'e-mail dans E-mails", page.evaluate("() => document.querySelector('.onglets .on')?.dataset.vue") == "emails" and any(c[0].endswith("/preparer") for c in F.posts), str(F.posts))
                page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())"); page.screenshot(path=str(CAPT / f"{vue}-email-ouvert.png"))
                # retour Prospection, accord tapé gardé pendant la relecture (fiche qui change de version)
                page.evaluate("() => document.querySelector('[data-vue=prospection]').click()")
                page.wait_for_selector("#pr", timeout=8000)
                page.evaluate("() => document.querySelector('[data-pa=retour]')?.click()")
                page.evaluate("() => [...document.querySelectorAll('#pr-filtres [data-pa=filtre]')].find((b) => b.dataset.v === 'tout').click()")
                page.evaluate("() => document.querySelector('[data-pa=ouvrir][data-id=\"a-0000000000000004\"]').click()")
                page.wait_for_selector("#pr-l .pr-accord", timeout=8000)
                page.evaluate("() => { const d = document.querySelector('.pr-accord'); d.open = true; }")
                page.locator(".pr-accord textarea").fill("Au salon, elle a dit oui")
                page.locator(".pr-accord textarea").focus()
                F.A["a-0000000000000004"]["rev"] += 1; F.A["a-0000000000000004"]["notes"] = "note changée ailleurs"
                page.wait_for_timeout(11500)
                ok(f"{vue} : saisie gardée pendant la relecture de 10 s", page.locator(".pr-accord textarea").input_value() == "Au salon, elle a dit oui" and "note changée ailleurs" in page.locator("#pr-l").inner_text())
                # lancer un lot : avancement
                page.evaluate("() => document.querySelector('[data-pa=retour]')?.click()")
                page.evaluate("() => document.querySelector('[data-pa=trouver]').click()")
                page.wait_for_selector(".pr-lot-encours >> visible=true", timeout=12000)
                ok(f"{vue} : lot lancé, avancement affiché", page.locator(".pr-lot-encours >> visible=true").count() == 1 and page.locator("[data-pa=trouver]").first.is_disabled())
                page.evaluate("() => document.querySelector('[data-pa=retour]')?.click()")
                page.wait_for_timeout(200)
                page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())"); page.screenshot(path=str(CAPT / f"{vue}-lot-en-cours.png"))
                # conducteurs : compte à créer grisé et expliqué
                page.evaluate("() => document.querySelector('[data-pa=sous][data-v=conducteurs]:not([hidden])') && [...document.querySelectorAll('[data-pa=sous][data-v=conducteurs]')].find((b) => b.offsetParent).click()")
                page.wait_for_selector("#pr-lignes .pr-ligne", timeout=8000)
                page.evaluate("() => [...document.querySelectorAll('#pr-filtres [data-pa=filtre]')].find((b) => b.dataset.v === 'tout').click()")
                page.evaluate("() => document.querySelector('[data-pa=ouvrir][data-id=\"c-00000000000000a1\"]').click()")
                page.wait_for_selector("#pr-actions .pr-boutons", timeout=8000)
                cc = page.locator("#pr-actions [data-pa=statut][data-v=compte_a_creer]")
                ok(f"{vue} : compte à créer grisé et expliqué", cc.is_disabled() and "serveur de comptes" in page.locator("#pr-actions").inner_text())
                page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())"); page.screenshot(path=str(CAPT / f"{vue}-conducteur.png"))
                ok(f"{vue} : aucune erreur de page", not err, " | ".join(err))
                ctx.close()
            # en ligne (pas de serveur du Mac) : les compteurs seulement
            ctx = nav.new_context(viewport={"width": 1300, "height": 820}); page = ctx.new_page(); err = []
            page.on("pageerror", lambda x: err.append(str(x)))
            etat = json.loads((RACINE / "entreprise" / "etat.json").read_text(encoding="utf-8"))
            etat["prospection"] = {"version": 1, "maj": "2026-12-06T10:00:00+01:00", "annonceurs": {"a_trier": 3, "retenu": 1, "ecarte": 1}, "conducteurs": {"a_appeler": 2}, "recherche": {"active": False, "dernier_lot": "2026-12-06", "lots_semaine": 1}}
            ctx.route(re.compile(r".*/entreprise/etat\.json.*"), lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(etat)))
            page.goto(f"http://127.0.0.1:{port}/qg/index.html", wait_until="load")
            page.wait_for_function("() => window.__qgPret === true", timeout=30000)
            page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
            page.evaluate("() => document.querySelector('[data-vue=prospection]').click()")
            page.wait_for_selector(".pr-compte", timeout=8000)
            t = page.locator("#pr").inner_text()
            ok("en ligne : compteurs + « sur ton Mac », aucun nom", "sur ton Mac" in t and "Exemple" not in t and page.locator("#nb-prosp").inner_text() == "5", t[:200])
            page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())"); page.screenshot(path=str(CAPT / "en-ligne-compteurs.png"))
            ok("en ligne : aucune erreur de page", not err, " | ".join(err))
            nav.close()
    finally:
        srv.shutdown()
    rate = [r for r in res if not r[1]]
    print(f"{len(res) - len(rate)}/{len(res)} OK · captures : {CAPT}")
    sys.exit(1 if rate else 0)

if __name__ == "__main__":
    main()
