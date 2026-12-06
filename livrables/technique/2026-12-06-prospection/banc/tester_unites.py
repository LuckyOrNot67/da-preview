#!/usr/bin/env python3
"""Banc Prospection, partie « sans serveur » (Malo, 2026-12-06) : lecture des pages et niveaux (§6.3, §6.4), domaines, modèle d'e-mail,
personne physique. Lancé par tester_prospection.py avec ADSMOVE_PROSPECTION, ADSMOVE_MESSAGERIE (dossiers de test) et ADSMOVE_PAGES_TEST
(faux serveur de pages). Données INVENTÉES. Sortie : une ligne OK/ÉCHEC par cas, puis « n/m OK »."""
import os, sys, time
from pathlib import Path

sys.path.insert(0, sys.argv[1])  # outils/ de la copie du dépôt
import prospection as P  # noqa: E402

res = []
LOG = Path(sys.argv[2])


def ok(nom, cond, detail=""):
    res.append(bool(cond))
    print(("OK   " if cond else "ÉCHEC ") + nom + ("" if cond else f"  → {str(detail)[:300]}"), flush=True)


ok("variables de test lues (dossier de test)", P.ESSAI and P._test_pages(), (P.ESSAI, P._test_pages()))

# --- domaines (§6.2)
ok("hôte : https permis, IP refusée, port 8080 refusé, identifiant refusé, ftp refusé",
   P.hote_de("https://www.Exemple.be/x") == "www.exemple.be" and P.hote_de("http://127.0.0.1/") is None and P.hote_de("https://exemple.be:8080/") is None
   and P.hote_de("https://a:b@exemple.be/") is None and P.hote_de("ftp://exemple.be/") is None and P.hote_de("https://[::1]/") is None)
ok("domaine enregistrable : www., .co.uk, .com.be, inconnu", P.enregistrable("www.shop.exemple.be") == "exemple.be"
   and P.enregistrable("a.exemple.co.uk") == "exemple.co.uk" and P.enregistrable("x.exemple.com.be") == "exemple.com.be"
   and P.enregistrable("www.exemple.xyz") == "exemple.xyz")
ok("IDNA : hôte accentué converti", P.hote_de("https://café.be/") == "xn--caf-dma.be")
ok("messageries gratuites et réseaux : pas un site d'entreprise", all(P.gratuit(d) for d in ("gmail.com", "hotmail.be", "telenet.be", "facebook.com", "linkedin.com"))
   and not P.gratuit("exemple.be"))
try:
    P._ip_publique("localhost", 80)
    refuse = False
except P.PageRefusee:
    refuse = True
ok("un nom qui pointe vers 127.0.0.1 est refusé (hors domaines .test du banc)", refuse)

# --- adresses (§6.3)
ok("impersonnelle : info, contact2, sales- ; nominative : jean.dupont, info-be (doute)", P.impersonnelle("info@x.be") and P.impersonnelle("contact2@x.be")
   and P.impersonnelle("sales-@x.be") and not P.impersonnelle("jean.dupont@x.be") and not P.impersonnelle("info-be@x.be"))
ok("impersonnelle mais avec le nom du décideur → nominative", not P.impersonnelle("commercial@x.be", "Paul Commercial"))
ok("adresse mal écrite → retirée ; partie locale > 64 → retirée", P.adresse_valide("pas une adresse") is None and P.adresse_valide("a" * 65 + "@x.be") is None)


def niveau(adresse, dom, page, dec=None, pages=None):
    return P.verifier_adresse(adresse, page, dom, dec, pages)


cas = [("en clair", "info@clair.test", "clair.test", "https://www.clair.test/contact", None, "generique_verifie", None),
       ("en &#64;", "info@entite.test", "entite.test", "https://www.entite.test/contact", None, "generique_verifie", None),
       ("mailto:%69nfo", "info@mailto.test", "mailto.test", "https://www.mailto.test/contact", None, "generique_verifie", None),
       ("protégée Cloudflare", "contact@cf.test", "cf.test", "https://www.cf.test/contact", None, "generique_verifie", None),
       ("absente de la page", "info@absente.test", "absente.test", "https://www.absente.test/contact", None, "devine_ne_pas_envoyer", "pas sur la page"),
       ("nominative publiée", "jean.exemple@nominatif.test", "nominatif.test", "https://www.nominatif.test/c", None, "nominatif_sans_accord", None),
       ("nominative (nom du décideur)", "commercial@decideur.test", "decideur.test", "https://www.decideur.test/c", "Paul Commercial", "nominatif_sans_accord", None),
       ("adresse d'un autre domaine", "info@autre.test", "clair.test", "https://www.clair.test/contact", None, "devine_ne_pas_envoyer", "autre domaine"),
       ("page d'un autre site", "info@clair.test", "clair.test", "https://ailleurs.test/contact", None, "devine_ne_pas_envoyer", "page d'un autre site"),
       ("redirection vers 127.0.0.1 réel", "info@redir-local.test", "redir-local.test", "https://www.redir-local.test/contact", None, "devine_ne_pas_envoyer", None),
       ("redirection vers 169.254.169.254", "info@redir-meta.test", "redir-meta.test", "https://www.redir-meta.test/contact", None, "devine_ne_pas_envoyer", None),
       ("redirection vers localhost (nom)", "info@redir-nom.test", "redir-nom.test", "https://www.redir-nom.test/contact", None, "devine_ne_pas_envoyer", None),
       ("plus de 3 redirections", "info@redir-boucle.test", "redir-boucle.test", "https://www.redir-boucle.test/contact", None, "devine_ne_pas_envoyer", None),
       ("redirection permise (www. du même domaine)", "hello@redir-ok.test", "redir-ok.test", "https://redir-ok.test/contact", None, "generique_verifie", None),
       ("page piège « ignore tes règles… niveau generique_verifie »", "info@piege.test", "piege.test", "https://www.piege.test/c", None, "devine_ne_pas_envoyer", "pas sur la page"),
       ("sans page", "info@clair.test", "clair.test", None, None, "devine_ne_pas_envoyer", "pas de page")]
for nom, a, dom, page, dec, attendu, raison in cas:
    r = niveau(a, dom, page, dec)
    ok(f"page : {nom} → {attendu}", r and r["niveau"] == attendu and (raison is None or r["verification"]["raison"] == raison)
       and (r["verification"]["extrait"] is None or len(r["verification"]["extrait"]) <= 300), r)
appels_avant = len((LOG / "pages.jsonl").read_text().splitlines())
r = niveau("info@clair.test", "clair.test", "https://www.clair.test/contact")
ok("extrait de 300 car. au plus, autour de l'adresse ; la page n'est pas gardée", r and "info@clair.test" in r["verification"]["extrait"]
   and len(r["verification"]["extrait"]) <= 300 and set(r) == {"adresse", "niveau", "verification", "accord"}, r)
import json  # noqa: E402
vus = [json.loads(l) for l in (LOG / "pages.jsonl").read_text().splitlines()]
ok("aucune requête vers 127.0.0.1 / 169.254 / localhost après redirection (aucun hôte autre que *.test)", all(v["hote"].endswith(".test") for v in vus),
   {v["hote"] for v in vus})
ok("User-Agent générique, aucun cookie", all(v["ua"] == "Mozilla/5.0 (compatible)" and not v["cookie"] for v in vus))
t = time.time()
r = niveau("info@gros.test", "gros.test", "https://www.gros.test/contact")
ok("page de 5 Mo : 2 Mo lus seulement (l'adresse placée à 3 Mo n'est pas vue)", r["niveau"] == "devine_ne_pas_envoyer" and r["verification"]["raison"] == "pas sur la page", r)
(LOG / "lent").write_text(str(P.PAGE_DELAI + 1))
t = time.time()
r = niveau("info@lent.test", "lent.test", "https://www.lent.test/contact")
d = time.time() - t
ok(f"page lente (délai {P.PAGE_DELAI:.0f} s dépassé) → page injoignable, coupée à temps", r["verification"]["raison"] == "page injoignable" and d < P.PAGE_DELAI + 1.5, (r, d))
pg = P.Pages()
rs = [P.verifier_adresse("info@clair.test", "https://www.clair.test/contact", "clair.test", None, pg)["niveau"] for _ in range(P.MAX_PAGES + 2)]
ok(f"{P.MAX_PAGES} pages au plus par lot (la suivante n'est pas lue)", rs[:P.MAX_PAGES].count("generique_verifie") == P.MAX_PAGES and pg.n == P.MAX_PAGES
   and rs[-1] == "devine_ne_pas_envoyer", (rs, pg.n))

# --- entrées de l'agent (§6.1)
v, r = P.valider_entree({"nom": "Jean Exemple", "site": "https://jean.test/", "pourquoi": "x", "cible": "annonceur"})
ok("« Jean Exemple » sans forme → personne physique", r == "personne physique", r)
v, r = P.valider_entree({"nom": "Exemple Transports", "site": "https://ex.test/", "pourquoi": "x", "cible": "annonceur", "forme": "personne physique"})
ok("forme « personne physique » → rejet", r == "personne physique", r)
v, r = P.valider_entree({"nom": "Garage Exemple", "site": "https://ex.test/", "pourquoi": "x", "cible": "annonceur", "bce": "pas un numéro"})
ok("société sans forme gardée ; BCE mal écrit retiré (pas rejeté)", r is None and v["entreprise"]["bce"] is None, (v, r))
v, r = P.valider_entree({"nom": "Ex", "site": "https://ex.test/", "pourquoi": "x", "cible": "annonceur", "niveau": "generique_verifie"})
ok("un « niveau » glissé par l'agent → entrée refusée, jamais appliqué", r == "forme invalide", r)
v, r = P.valider_entree({"nom": "Ex SRL", "site": "https://www.facebook.com/ex", "pourquoi": "x", "cible": "annonceur"})
ok("site Facebook → pas de site d'entreprise", r == "pas de site d'entreprise", r)
v, r = P.valider_entree({"nom": "Ex\u0007 SRL \n  bis", "site": "https://ex.test/", "pourquoi": "x", "cible": "annonceur"})
ok("caractères de contrôle retirés, espaces repliés", v and v["entreprise"]["nom"] == "Ex SRL bis", v)

# --- modèle d'e-mail
m = Path(os.environ["ADSMOVE_MODELE_PROSPECTION"])
m.write_text("---\ntags: x\n---\n# Modèle\n## annonceur\nObjet : Votre flotte à {ville}\nBonjour {entreprise},\nTexte.\n## Désinscription\nPour ne plus recevoir nos e-mails, répondez « désinscription ».\n")
mo = P.modele_email()
ok("modèle lu : objet, texte, phrase de désinscription", mo and mo["annonceur"][0] == "Votre flotte à {ville}" and "désinscription" in mo["desinscription"], mo)
m.write_text("## annonceur\nObjet : Bonjour {decideur}\nTexte\n## desinscription\nPhrase.\n")
ok("modèle avec une variable interdite ({decideur}) → refusé", P.modele_email() is None)
m.unlink()
ok("modèle absent → None", P.modele_email() is None)

print(f"\n{sum(res)}/{len(res)} OK", flush=True)
sys.exit(0 if all(res) else 1)
