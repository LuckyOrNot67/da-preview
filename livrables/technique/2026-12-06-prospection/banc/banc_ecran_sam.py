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
    """Une fiche au format de la refonte (2026-12-06) : personnes (adresse publiée ou au format de l'entreprise), adresse générale, choix."""
    ver = lambda a, **v: {"page": v.get("page", "https://www.exemple.be/contact"), "le": H, "extrait": v.get("extrait", "… Contactez-nous : " + a + " …"), "raison": v.get("raison"), **{k: v[k] for k in ("exemple", "modele") if k in v}}  # noqa: E731
    gen = {"adresse": adresse, "niveau": niveau, "verification": ver(adresse, raison=kw.get("raison")), "accord": None} if adresse else None
    P = kw.get("personnes", [])
    choix = kw.get("choix", "general" if gen and niveau == "generique_verifie" else None)
    em = gen if choix == "general" or (choix is None and gen) else (P[choix]["email"] if isinstance(choix, int) else None)
    f = {"id": f"a-{i:016x}", "rev": 1, "cible": kw.get("cible", "annonceur"),
         "entreprise": {"nom": nom, "domaine": "exemple.be", "site": "https://www.exemple.be/", "secteur": kw.get("secteur", "Boulangerie"), "ville": kw.get("ville", "Namur"),
                        "forme": "SRL", "bce": "0123.456.789", "telephone": {"numero": "+32 2 000 00 00", "page": "https://www.exemple.be/contact"}},
         "pourquoi": kw.get("pourquoi", "Grande enseigne régionale, plusieurs magasins, fait déjà de l'affichage."),
         "signal": kw.get("signal"), "angle": kw.get("angle", ""), "personnes": P,
         "contact": {"email": em, "general": gen if niveau == "generique_verifie" else None, "choix": choix, "decideur": None},
         "statut": statut, "oppose": statut == "oppose", "lot": "l-20261206-a1b2c3", "email_id": kw.get("email_id"), "notes": "",
         "historique": [{"le": H, "par": "recherche", "quoi": "créée"}], "cree_le": H, "modifie_le": kw.get("le", H)}
    return f

PERS = [{"nom": "Prénom Inventé", "fonction": "Responsable marketing", "role": "marketing", "page": "https://www.exemple.be/equipe",
         "email": {"adresse": "prenom.invente@exemple.be", "niveau": "nominatif_publie", "verification": {"page": "https://www.exemple.be/presse", "le": H, "extrait": "Contact : prenom.invente@exemple.be", "raison": None}, "accord": None}},
        {"nom": "Autre Personne", "fonction": "Brand manager", "role": "marketing", "page": "https://journal.exemple.be/article",
         "email": {"adresse": "autre.personne@exemple.be", "niveau": "format_deduit", "verification": {"page": "https://www.exemple.be/presse", "le": H, "extrait": "x.y@exemple.be", "raison": None, "exemple": "x.y@exemple.be", "modele": "prenom.nom"}, "accord": None}},
        {"nom": "Sans Adresse", "fonction": "Directrice", "role": "decideur", "page": "https://www.exemple.be/equipe", "email": None}]
A = [annonceur(1, "Boulangerie Exemple SRL", "a_trier", "generique_verifie", "info@exemple.be", personnes=PERS, choix=0,
               signal={"texte": "Campagne d'affichage en gare de Namur en novembre 2026.", "url": "https://journal.exemple.be/article"}, angle="Prolonger sa campagne dans les quartiers de ses magasins."),
     annonceur(2, "Garage Fictif SA", "retenu", "devine_ne_pas_envoyer", "contact@exemple.be", secteur="Garage", ville="Liège", raison="pas sur la page", le="2026-12-06T08:00:00+01:00", choix=None),
     annonceur(3, "Traiteur Imaginaire SRL", "retenu", "generique_verifie", "bonjour@exemple.be", secteur="Traiteur", ville="Mons", le="2026-12-06T07:00:00+01:00"),
     annonceur(4, "Taxis Test SRL", "a_trier", "generique_verifie", "info@taxis.test", cible="flotte", secteur="Taxi", ville="Bruxelles", le="2026-12-05T10:00:00+01:00"),
     annonceur(5, "Piège <img src=x onerror=alert(1)> SRL", "a_trier", None, None, pourquoi="<script>alert('x')</script> texte du web", ville="Gand", le="2026-12-05T09:00:00+01:00"),
     annonceur(6, "Fleuriste Essai SRL", "ecarte", "generique_verifie", "info@essai.test", le="2026-12-04T09:00:00+01:00")]
A[4]["entreprise"]["site"] = "javascript:alert(1)"
C = [{"id": "c-00000000000000a1", "rev": 2, "prenom": "Conducteur", "nom": "Inventé", "telephone": "+32 470 00 00 00", "email": "", "commune": "Wavre",
      "vehicule": {"type": "particulier", "marque": "Marque", "modele": "Modèle", "annee": 2021, "leasing": "non", "accord_loueur": "inconnu"}, "source": "inscription_site",
      "consentement": {"le": "2026-12-01", "comment": "Il s'est inscrit sur le site."}, "statut": "valide", "notes": "",
      "historique": [{"le": H, "par": "lucas", "quoi": "statut a_appeler"}, {"le": H, "par": "lucas", "quoi": "statut appele"}, {"le": H, "par": "lucas", "quoi": "statut valide"}], "cree_le": H, "modifie_le": H},
     {"id": "c-00000000000000a2", "rev": 1, "prenom": "Autre", "nom": "", "telephone": "", "email": "autre@exemple.test", "commune": "Namur",
      "vehicule": {"type": "utilitaire"}, "source": "contact_lucas", "consentement": {"le": "2026-12-02", "comment": "Oui au téléphone."}, "statut": "inscrit", "notes": "", "historique": [], "cree_le": H, "modifie_le": H}]
PERMIS = ("nominatif_publie", "format_deduit", "generique_verifie", "nominatif_accord")

class Faux:
    def __init__(self):
        self.A = {f["id"]: copy.deepcopy(f) for f in A}; self.C = {f["id"]: copy.deepcopy(f) for f in C}
        self.lot = None; self.posts = []; self.modele = True
    def compteurs(self):
        ca, cf, cc = {}, {}, {}
        for f in self.A.values(): d = cf if f["cible"] == "flotte" else ca; d[f["statut"]] = d.get(f["statut"], 0) + 1
        for f in self.C.values(): cc[f["statut"]] = cc.get(f["statut"], 0) + 1
        return {"annonceurs": ca, "flottes": cf, "conducteurs": cc, "niveaux": {}}
    def etat(self):
        return {"recherche": {"active": True, "raison": None, "hebdo": False, "lot_en_cours": self.lot, "dernier": {"id": "l-20261205-aaaaaa", "etat": "fini", "cible": "annonceur", "demande": 5, "fin": "2026-12-05T11:00:00+01:00", "resultat": {"recues": 5, "creees": 4}},
                "prochain_hebdo": None, "semaine": {"lances": 1, "plafond": 10}}, "compteurs": self.compteurs(), "opposition": 0, "modele": self.modele, "consigne": True, "envoyes_aujourdhui": 0}
    def resume(self, f):
        ch, P = f["contact"]["choix"], f["personnes"]
        q = P[ch] if isinstance(ch, int) else None
        return {"id": f["id"], "rev": f["rev"], "nom": f["entreprise"]["nom"], "ville": f["entreprise"]["ville"], "secteur": f["entreprise"]["secteur"], "cible": f["cible"],
                "statut": f["statut"], "niveau": (f["contact"]["email"] or {}).get("niveau"), "oppose": f["oppose"], "modifie_le": f["modifie_le"],
                "qui": q and {"nom": q["nom"], "fonction": q["fonction"]}, "general": ch == "general", "personnes": len(P)}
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
            if m[1] == "annonceurs": return rep({"fiches": [self.resume(f) for f in self.A.values()]})
            return rep({"fiches": [{"id": f["id"], "rev": f["rev"], "prenom": f["prenom"], "commune": f["commune"], "statut": f["statut"], "modifie_le": f["modifie_le"]} for f in self.C.values()]})
        m = re.fullmatch(r"/api/prospection/(annonceurs|conducteurs)/([ac]-[0-9a-f]{16})(?:/(\w+))?", chemin)
        if m:
            D = self.A if m[1] == "annonceurs" else self.C; f = D.get(m[2])
            if not f: return rep({"erreur": "inconnu"}, 404)
            if not m[3]: return rep(f)
            if corps.get("rev") != f["rev"]: return rep({"erreur": "version", "rev": f["rev"]}, 409)
            if m[3] == "statut":
                if corps["statut"] == "compte_a_creer": return rep({"erreur": "pas_de_serveur_de_comptes"}, 409)
                f["statut"] = corps["statut"]; f["rev"] += 1; f["historique"].append({"le": H, "par": "lucas", "quoi": "statut " + corps["statut"]}); return rep(f)
            if m[3] == "choisir":
                ch = corps["choix"]; e = f["contact"]["general"] if ch == "general" else (f["personnes"][ch]["email"] if ch < len(f["personnes"]) else None)
                if not e: return rep({"erreur": "pas d'adresse pour ce choix"}, 422)
                f["contact"].update(choix=ch, email=e); f["rev"] += 1; return rep(f)
            if m[3] == "preparer":
                if (f["contact"]["email"] or {}).get("niveau") not in PERMIS: return rep({"erreur": "adresse_non_envoyable"}, 422)
                f["statut"] = "email_pret"; f["email_id"] = "n-0123abcd"; f["rev"] += 1; return rep({"email_id": "n-0123abcd", "rev": f["rev"], "personnalise": True}, 201)
        if chemin == "/api/prospection/recherche":
            self.lot = {"id": "l-20261206-bbbbbb", "etat": "en_cours", "lance_par": "lucas", "cible": (corps or {}).get("cible", "annonceur"), "debut": "2026-12-06T09:58:00+01:00", "demande": 5, "resultat": None}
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
                ouvrir = lambda i: page.evaluate(f"() => document.querySelector('[data-pa=ouvrir][data-id={i}]').click()")  # noqa: E731
                retour = lambda: page.evaluate("() => document.querySelector('[data-pa=retour]')?.click()")  # noqa: E731
                filtre = lambda v: page.evaluate(f"() => {{ const s = document.querySelector('#pr-filtre'); s.value = '{v}'; s.dispatchEvent(new Event('change')); }}")  # noqa: E731
                propre = lambda: page.evaluate("() => document.querySelectorAll('.notif').forEach((n) => n.remove())")  # noqa: E731
                tel = vue == "telephone"
                ok(f"{vue} : onglet Annonceurs ouvert sur « Tout » : 5 fiches, pas le taxi", page.locator("#pr-lignes .pr-ligne").count() == 5
                   and "Taxis Test" not in page.locator("#pr-lignes").inner_text(), page.locator("#pr-lignes").inner_text())
                ok(f"{vue} : pastille de l'onglet (2 nouveaux annonceurs + 1 taxi + 1 inscrit)", page.locator("#nb-prosp").inner_text() == "4", page.locator("#nb-prosp").inner_text())
                opts = page.evaluate("() => [...document.querySelectorAll('#pr-filtre option')].map((o) => o.value)")
                ok(f"{vue} : filtre = menu déroulant, « Tout » en premier, 7 choix", opts == ["tout", "nouveau", "acontacter", "contacte", "interesse", "pas_interesse", "ecarte"], opts)
                ok(f"{vue} : plus de colonne « Statut » ni « Type »", page.locator("#pr-statuts, #pr-cibles").count() == 0)
                ok(f"{vue} : ligne = la personne à qui écrire", "Prénom Inventé · Responsable marketing" in page.locator("#pr-lignes").inner_text())
                bt = page.locator("[data-pa=trouver] >> visible=true")
                ok(f"{vue} : gros bouton « Trouver 5 annonceurs », sans statistiques de lots", bt.count() == 1 and "Trouver 5 annonceurs" in bt.inner_text()
                   and "Dernier lot" not in page.locator("#pr").inner_text() and "Cette semaine" not in page.locator("#pr").inner_text())
                filtre("nouveau"); page.wait_for_timeout(200)
                ok(f"{vue} : filtre « Nouveaux » : 2 fiches", page.locator("#pr-lignes .pr-ligne").count() == 2)
                filtre("tout"); page.wait_for_timeout(200)
                if not tel: propre(); page.screenshot(path=str(CAPT / f"{vue}-liste-tout.png"))
                # fiche « piège » : tout en texte, lien javascript: pas cliquable
                ouvrir("a-0000000000000005")
                page.wait_for_selector("#pr-actions .pr-boutons", timeout=8000)
                ok(f"{vue} : piège en texte (aucune image, aucun script)", page.locator("#pr-l img, #pr-l script").count() == 0 and "<img" in page.locator("#pr-l .ml-haut").inner_text())
                ok(f"{vue} : lien javascript: non cliquable", page.locator("#pr-l a[href^='javascript']").count() == 0)
                ok(f"{vue} : liens sources en noopener noreferrer", page.evaluate("() => [...document.querySelectorAll('#pr-l a')].every((a) => a.rel === 'noopener noreferrer' && /^https?:/.test(a.href))"))
                # Écarter puis remettre en un clic
                page.evaluate("() => document.querySelector('#pr-actions [data-pa=statut][data-v=ecarte]').click()")
                page.wait_for_selector("#pr-actions [data-pa=statut][data-v=a_trier]", timeout=8000)
                ok(f"{vue} : Écarter → « Remettre dans les nouveaux » tout de suite", "Remettre dans les nouveaux" in page.locator("#pr-actions").inner_text())
                page.evaluate("() => document.querySelector('#pr-actions [data-pa=statut][data-v=a_trier]').click()")
                page.wait_for_selector("#pr-actions [data-pa=statut][data-v=ecarte]", timeout=8000)
                ok(f"{vue} : remise en « Nouveau »", F.A["a-0000000000000005"]["statut"] == "a_trier")
                # fiche avec personnes : la bonne personne, la preuve de l'adresse, le choix du destinataire
                retour(); ouvrir("a-0000000000000001")
                page.wait_for_selector("#pr-l .pr-pers", timeout=8000)
                t = page.locator("#pr-l .pr-contact").inner_text()
                ok(f"{vue} : 3 personnes + l'adresse générale ; adresse publiée et format de l'entreprise expliqués", page.locator("#pr-l .pr-pers").count() == 4
                   and "Adresse publiée" in t and "Format de l'entreprise" in t and "format prenom.nom" in t and "Adresse e-mail pas trouvée" in t, t)
                ok(f"{vue} : la personne choisie est marquée", "L'e-mail ira ici" in page.locator("#pr-l .pr-pers.on").inner_text() and "Prénom Inventé" in page.locator("#pr-l .pr-pers.on").inner_text())
                ok(f"{vue} : signal et angle affichés", "Ce qu'elle vient de faire" in page.locator("#pr-l").inner_text() and "Ce qu'on lui propose" in page.locator("#pr-l").inner_text())
                ok(f"{vue} : « Nouveau » = Préparer l'e-mail actif (plus besoin de garder)", not page.locator("#pr-actions [data-pa=preparer]").is_disabled())
                bas = page.evaluate("() => { const r = document.querySelector('#pr-actions').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top > 0; }")
                ok(f"{vue} : boutons d'action visibles sans défiler", bas)
                propre(); page.screenshot(path=str(CAPT / f"{vue}-fiche-personnes.png"))
                page.evaluate("() => [...document.querySelectorAll('#pr-l [data-pa=choisir]')].find((b) => b.dataset.v === '1').click()")
                page.wait_for_function("() => document.querySelector('#pr-l .pr-pers.on')?.textContent.includes('Autre Personne')", timeout=8000)
                ok(f"{vue} : « Lui écrire plutôt » → POST choisir et la carte change", ("/api/prospection/annonceurs/a-0000000000000001/choisir", {"rev": 1, "choix": 1}) in F.posts, str(F.posts[-2:]))
                # adresse non prouvée : grisé au dessin
                retour(); ouvrir("a-0000000000000002")
                page.wait_for_selector("#pr-l .pr-contact", timeout=8000)
                ok(f"{vue} : adresse pas prouvée = Préparer grisé + raison", page.locator("#pr-actions [data-pa=preparer]").is_disabled() and "pas prouvée" in page.locator("#pr-actions").inner_text())
                # Préparer → E-mails, brouillon ouvert
                retour(); ouvrir("a-0000000000000003")
                page.wait_for_selector("#pr-actions [data-pa=preparer]:not([disabled])", timeout=8000)
                page.evaluate("() => document.querySelector('#pr-actions [data-pa=preparer]').click()")
                page.wait_for_selector("#ml", timeout=8000)
                page.wait_for_timeout(1200)
                ok(f"{vue} : Préparer ouvre l'e-mail dans E-mails", page.evaluate("() => document.querySelector('.onglets .on')?.dataset.vue") == "emails" and any(c[0].endswith("/preparer") for c in F.posts), str(F.posts))
                propre(); page.screenshot(path=str(CAPT / f"{vue}-email-ouvert.png"))
                # Réception : le filtre en menu déroulant, « Tout » en premier
                page.evaluate("() => [...document.querySelectorAll('[data-ml=retour]')].find((b) => b.offsetParent)?.click()")
                page.wait_for_timeout(300)
                page.evaluate("() => [...document.querySelectorAll('[data-ml=dossier][data-d=reception]')].find((b) => b.offsetParent)?.click()")
                page.wait_for_timeout(500)
                o2 = page.evaluate("() => [...document.querySelectorAll('#ml-filtre option')].map((o) => o.value)")
                ok(f"{vue} : Réception : menu déroulant, « Tout » en premier", o2[:3] == ["tout", "prete", "question"], o2)
                # retour Prospection : le menu n'est pas refait pendant la relecture de 10 s (il resterait ouvert)
                page.evaluate("() => document.querySelector('[data-vue=prospection]').click()")
                page.wait_for_selector("#pr", timeout=8000)
                retour()
                page.evaluate("() => { window.__menu = document.querySelector('#pr-filtre'); }")
                page.wait_for_timeout(11000)
                ok(f"{vue} : menu du filtre pas refait pendant la relecture", page.evaluate("() => window.__menu === document.querySelector('#pr-filtre')"))
                # lancer une recherche : « l'agent cherche » + Arrêter
                page.evaluate("() => [...document.querySelectorAll('[data-pa=trouver]')].find((b) => b.offsetParent).click()")
                page.wait_for_selector(".pr-lot-encours >> visible=true", timeout=12000)
                ok(f"{vue} : recherche lancée (cible annonceur), « l'agent cherche » affiché", page.locator(".pr-lot-encours >> visible=true").count() == 1
                   and ("/api/prospection/recherche", {"cible": "annonceur"}) in F.posts and "L'agent cherche 5 annonceurs" in page.locator(".pr-lot-encours >> visible=true").inner_text())
                propre(); page.screenshot(path=str(CAPT / f"{vue}-lot-en-cours.png"))
                F.lot = None
                # Conducteurs : taxis et flottes + particuliers
                page.evaluate("() => [...document.querySelectorAll('[data-pa=sous][data-v=conducteurs]')].find((b) => b.offsetParent).click()")
                page.wait_for_selector("#pr-lignes .pr-ligne", timeout=8000)
                page.wait_for_timeout(10500)
                ok(f"{vue} : Conducteurs = le taxi + les 2 particuliers", page.locator("#pr-lignes .pr-ligne").count() == 3 and "Taxis Test" in page.locator("#pr-lignes").inner_text(), page.locator("#pr-lignes").inner_text())
                ok(f"{vue} : bouton « Trouver 5 taxis ou flottes »", "Trouver 5 taxis ou flottes" in page.locator("[data-pa=trouver] >> visible=true").inner_text())
                if not tel: propre(); page.screenshot(path=str(CAPT / f"{vue}-conducteurs.png"))
                ouvrir("a-0000000000000004")
                page.wait_for_selector("#pr-actions [data-pa=preparer]", timeout=8000)
                ok(f"{vue} : fiche taxi : Préparer l'e-mail possible", not page.locator("#pr-actions [data-pa=preparer]").is_disabled())
                retour(); ouvrir("c-00000000000000a1")
                page.wait_for_selector("#pr-actions .pr-boutons", timeout=8000)
                cc = page.locator("#pr-actions [data-pa=statut][data-v=compte_a_creer]")
                ok(f"{vue} : compte à créer grisé et expliqué", cc.is_disabled() and "serveur de comptes" in page.locator("#pr-actions").inner_text())
                propre(); page.screenshot(path=str(CAPT / f"{vue}-conducteur.png"))
                ok(f"{vue} : aucune erreur de page", not err, " | ".join(err))
                ctx.close()
            # en ligne (pas de serveur du Mac) : les compteurs seulement
            ctx = nav.new_context(viewport={"width": 1300, "height": 820}); page = ctx.new_page(); err = []
            page.on("pageerror", lambda x: err.append(str(x)))
            etat = json.loads((RACINE / "entreprise" / "etat.json").read_text(encoding="utf-8"))
            etat["prospection"] = {"version": 1, "maj": "2026-12-06T10:00:00+01:00", "annonceurs": {"a_trier": 3, "retenu": 1, "ecarte": 1}, "flottes": {"a_trier": 1}, "conducteurs": {"a_appeler": 2}, "recherche": {"active": False, "dernier_lot": "2026-12-06", "lots_semaine": 1}}
            ctx.route(re.compile(r".*/entreprise/etat\.json.*"), lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(etat)))
            page.goto(f"http://127.0.0.1:{port}/qg/index.html", wait_until="load")
            page.wait_for_function("() => window.__qgPret === true", timeout=30000)
            page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
            page.evaluate("() => document.querySelector('[data-vue=prospection]').click()")
            page.wait_for_selector(".pr-compte", timeout=8000)
            t = page.locator("#pr").inner_text()
            ok("en ligne : compteurs par groupe (taxis et flottes avec les conducteurs) + « sur ton Mac », aucun nom", "sur ton Mac" in t and "Exemple" not in t
               and "conducteurs (taxis, flottes, particuliers) · 3" in t.lower() and "annonceurs · 5" in t.lower() and page.locator("#nb-prosp").inner_text() == "6", t[:300])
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
