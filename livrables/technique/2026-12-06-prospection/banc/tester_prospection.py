#!/usr/bin/env python3
"""Banc de l'onglet Prospection, côté serveur (contrat livrables/technique/2026-12-06-prospection/contrat.md §13). Malo, 2026-12-06.
FAUX claude, FAUX serveur de pages, FAUX IMAP/SMTP : rien ne sort, données INVENTÉES (domaines .test, aucun vrai nom).

Usage : python3 livrables/technique/2026-12-06-prospection/banc/tester_prospection.py      (code 0 = tout va bien)

1. tester_unites.py : pages et niveaux (§6.3, §6.4), domaines, modèle d'e-mail, personne physique (sans serveur).
2. Copie du dépôt sans .git ni prive ; local.py de la copie sur le port 4468 (le QG de Lucas sur 4400 n'est pas touché) avec
   ADSMOVE_PROSPECTION + ADSMOVE_MESSAGERIE sur des dossiers de test ; lots (faux claude), Préparer → Envoyer (faux SMTP), routes, vie privée.
Tout s'éteint à la fin (finally + contrôle pgrep).
"""
import json, os, re, shutil, signal, subprocess, sys, tempfile, time, urllib.error, urllib.request
from pathlib import Path

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[3]
FAUX_SERVEURS = RACINE / "livrables" / "technique" / "2026-12-05-messagerie" / "banc" / "faux_serveurs.py"
PORT, PPAGES, PI, PS = 4468, 4192, 4176, 4177
FC_MOTIF = "faux_claude_prospection[.]py -p --tools"  # le faux agent seulement (pas un terminal qui citerait son nom)
MOT = "QUIBRALUX"  # mot unique placé dans une fiche (pourquoi + notes) : ne doit sortir nulle part
res = []


def ok(nom, cond, detail=""):
    res.append((nom, bool(cond)))
    print(("OK   " if cond else "ÉCHEC ") + nom + ("" if cond else f"  → {str(detail)[:400]}"), flush=True)


def appel(chemin, corps=None, jeton=None, hote=f"localhost:{PORT}", origine=None, brut=None, timeout=60):
    h = {"Host": hote, "Content-Type": "application/json"}
    if jeton:
        h["X-Adsmove-Jeton"] = jeton
    if origine:
        h["Origin"] = origine
    data = brut if brut is not None else (None if corps is None else json.dumps(corps).encode())
    r = urllib.request.Request(f"http://127.0.0.1:{PORT}{chemin}", data=data, headers=h, method="GET" if data is None else "POST")
    try:
        with urllib.request.urlopen(r, timeout=timeout) as x:
            b = x.read()
            return x.status, json.loads(b) if b else None
    except urllib.error.HTTPError as e:
        b = e.read()
        try:
            return e.code, json.loads(b) if b else None
        except ValueError:
            return e.code, None


def attendre(cond, t=30, pas=0.2):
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


def main():
    tmp = Path(tempfile.mkdtemp(prefix="mx-prosp-"))
    copie, prive, mails = tmp / "depot", tmp / "prospection", tmp / "mails"
    log_c, log_m, log_p, faux = tmp / "log-claude", tmp / "log-mail", tmp / "log-pages", tmp / "bin"
    for d in (log_c, log_m, log_p, faux):
        d.mkdir()
    shutil.copytree(RACINE, copie, ignore=shutil.ignore_patterns(".git", "prive", "node_modules", "captures", ".qg-servi*", ".qg-avant"))
    (faux / "claude").write_text("#!/bin/sh\nexit 0\n")  # Max (pas utilisé ici)
    os.chmod(faux / "claude", 0o755)
    fc = faux / "claude-prospection"
    fc.write_text(f"#!/bin/sh\nexec {sys.executable} {ICI / 'faux_claude_prospection.py'} \"$@\"\n")
    os.chmod(fc, 0o755)
    consigne, modele = tmp / "consigne-prospection.md", tmp / "modele-prospection.md"
    procs = []
    env = {**os.environ, "PATH": f"{faux}:{os.environ['PATH']}", "PORT": str(PORT), "QG_SANS_SAUVEGARDE": "1", "QG_ESSAI_PAS": "",
           "ADSMOVE_TROUSSEAU": "adsmove-inexistant", "ADSMOVE_MESSAGERIE": str(mails), "ADSMOVE_PROSPECTION": str(prive),
           "ADSMOVE_IMAP_TEST": f"localhost:{PI}", "ADSMOVE_IMAP_TEST_COMPTE": "lucas@adsmove.be", "ADSMOVE_IMAP_TEST_MDP": "bon",
           "ADSMOVE_SMTP_TEST": f"localhost:{PS}", "ADSMOVE_CLAUDE_PROSPECTION": str(fc), "ADSMOVE_CONSIGNE_PROSPECTION": str(consigne),
           "ADSMOVE_MODELE_PROSPECTION": str(modele), "ADSMOVE_PAGES_TEST": f"127.0.0.1:{PPAGES}", "ADSMOVE_PROSPECTION_DELAI": "4",
           "ADSMOVE_PROSPECTION_PAUSE": "0.05", "ADSMOVE_PAGE_DELAI": "3", "FAUX_LOG": str(log_c), "ANTHROPIC_API_KEY": "fausse-cle-du-banc"}
    env.pop("QG_ESSAI_PAS")
    sortie = tmp / "serveur.log"
    try:
        procs.append(subprocess.Popen([sys.executable, str(ICI / "faux_pages.py"), str(PPAGES), str(log_p)]))
        procs.append(subprocess.Popen([sys.executable, str(FAUX_SERVEURS), str(PI), str(PS), str(log_m)]))
        time.sleep(1)

        # --- 1. sans serveur
        u = subprocess.run([sys.executable, "-u", str(ICI / "tester_unites.py"), str(copie / "outils"), str(log_p)], env={**env, "ADSMOVE_MODELE_PROSPECTION": str(tmp / "m-unites.md")},
                           capture_output=True, text=True, timeout=300)
        print(u.stdout, end="", flush=True)
        m = re.search(r"(\d+)/(\d+) OK", u.stdout)
        ok(f"partie sans serveur : {m.group(0) if m else '?'}", u.returncode == 0 and m and m.group(1) == m.group(2), u.stderr[-400:])

        # --- 2. serveur
        def lancer():
            p = subprocess.Popen([sys.executable, str(copie / "outils" / "local.py")], cwd=copie, env=env, stdout=open(sortie, "a"), stderr=subprocess.STDOUT)
            procs.append(p)
            attendre(lambda: appel("/api/messagerie/jeton")[0] == 200, 30)
            return p, appel("/api/messagerie/jeton")[1]["jeton"]
        srv, J = lancer()
        G = lambda c: appel(c, jeton=J)  # noqa: E731
        P = lambda c, corps=None: appel(c, corps if corps is not None else {}, jeton=J)  # noqa: E731
        appels = lambda: [json.loads(l) for l in (log_c / "appels.jsonl").read_text().splitlines()] if (log_c / "appels.jsonl").exists() else []  # noqa: E731
        mode = lambda m: (log_c / "mode").write_text(m)  # noqa: E731
        smtp = lambda: [json.loads(l) for l in (log_m / "smtp.jsonl").read_text().splitlines()] if (log_m / "smtp.jsonl").exists() else []  # noqa: E731
        raz_semaine = lambda: (prive / "lancements.json").write_text('{"version":1,"lots":[]}')  # noqa: E731
        # la semaine pleine (10 recherches) sans lancer 10 agents
        plein = lambda: (prive / "lancements.json").write_text(json.dumps({"version": 1, "lots": [{"le": time.strftime("%Y-%m-%dT%H:%M:%S+01:00"), "lot": f"l-x{i}", "par": "lucas"} for i in range(10)]}))  # noqa: E731

        def lot_fini(lid, t=30):
            return attendre(lambda: (lambda x: x if x["etat"] in ("fini", "echec", "arrete") else None)(G(f"/api/prospection/lots/{lid}")[1]), t)

        # interrupteur ALLUMÉ par défaut (Lucas clique « Trouver » quand il veut), hebdo éteint ; consigne absente
        s, v = G("/api/prospection")
        ok("GET /api/prospection : interrupteur allumé, hebdo éteint, consigne absente, rien de lancé", s == 200 and v["recherche"]["active"] is False
           and v["recherche"]["interrupteur"] is True and v["recherche"]["hebdo"] is False and "consigne" in v["recherche"]["raison"]
           and v["recherche"]["lot_en_cours"] is None and v["consigne"] is False and v["modele"] is False, v)
        P("/api/prospection/reglages", {"recherche": False})
        s, r = P("/api/prospection/recherche")
        ok("recherche coupée → 423, aucun claude lancé", s == 423 and appels() == [], (s, r))
        s, r = P("/api/prospection/reglages", {"recherche": True, "hebdo": False})
        s2, r2 = P("/api/prospection/recherche")
        ok("consigne absente → 503 « consigne absente »", s == 200 and s2 == 503 and "consigne" in r2["erreur"] and appels() == [], (s, r, s2, r2))
        ok("réglages : pas un booléen → 400", P("/api/prospection/reglages", {"recherche": "oui"})[0] == 400)
        consigne.write_text("Consigne d'essai du banc : entreprises avec flotte en Wallonie (critères inventés).\n")

        # lot 1 : 5 entreprises correctes
        mode("CINQ")
        s, r = P("/api/prospection/recherche")
        lid = r["lot"]["id"] if s == 202 else None
        ok("Chercher 5 de plus → 202 + lot « en_file »", s == 202 and re.fullmatch(r"l-\d{8}-[0-9a-f]{6}", lid or "") and r["lot"]["lance_par"] == "lucas", (s, r))
        s2, r2 = P("/api/prospection/recherche")
        ok("2e demande pendant un lot → 409", s2 == 409, (s2, r2))
        x = lot_fini(lid)
        ok("lot 1 fini en 2 passes : le taxi part sous Conducteurs sans compter, la 2e passe en trouve 1 de plus → 5 annonceurs",
           x and x["etat"] == "fini" and x["resultat"]["creees"] == 5 and x["resultat"]["ailleurs"] == 1 and x["passes"] == 2
           and x["resultat"]["recues"] == 6 and x["resultat"]["niveaux"]["generique_verifie"] == 4 and x["resultat"]["niveaux"]["nominatif_publie"] == 2, x)
        a = appels()[-1]
        ok("lancement : WebSearch + WebFetch seulement, sonnet, effort high, --json-schema, jamais --bare, sans clé API, dossier vide",
           a["argv"][a["argv"].index("--tools") + 1] == "WebSearch,WebFetch" and "--strict-mcp-config" in a["argv"] and "--bare" not in a["argv"]
           and a["argv"][a["argv"].index("--model") + 1] == "sonnet" and a["argv"][a["argv"].index("--effort") + 1] == "high"
           and "--json-schema" in a["argv"] and a["argv"][a["argv"].index("--permission-prompts") + 1] == "none" and not a["cle_api"] and a["cwd_vide"], a)
        e0 = (log_c / "entree-0.txt").read_text()
        ok("entrée (stdin) : 5 demandées, cible annonceur, domaines à exclure, ni adresse, ni nom, ni opposition", "<exclure>" in e0 and "@" not in e0
           and "Exemple" not in e0 and "exactement 5 " in e0 and "cible = annonceur" in e0, e0[:300])
        e1 = (log_c / "entree-1.txt").read_text()
        ok("2e passe : seulement ce qui manque (1), en excluant ce qui est déjà trouvé", "exactement 1 " in e1 and "clair.test" in e1 and "cf.test" in e1, e1[:300])
        s, l = G("/api/prospection/annonceurs")
        fiches = {f["nom"]: f for f in l["fiches"]}
        ok("liste : 6 fiches a_trier (5 annonceurs + 1 flotte), champs du contrat + la personne choisie", s == 200 and len(l["fiches"]) == 6
           and all(set(f) == {"id", "rev", "nom", "ville", "secteur", "cible", "statut", "niveau", "oppose", "modifie_le", "qui", "general", "personnes"} for f in l["fiches"])
           and all(f["statut"] == "a_trier" for f in l["fiches"]) and fiches["CF Déménagements"]["cible"] == "flotte"
           and fiches["Nominatif Services"]["qui"] == {"nom": "Jean Exemple", "fonction": "gérant"} and fiches["Clair Transports"]["general"] is True, l)
        clair = G(f"/api/prospection/annonceurs/{fiches['Clair Transports']['id']}")[1]
        ok("fiche entière : signal, angle, personne sans adresse gardée, adresse générale vérifiée par le serveur et choisie, extrait ≤ 300",
           clair["entreprise"]["domaine"] == "clair.test" and clair["contact"]["email"]["niveau"] == "generique_verifie" and clair["contact"]["choix"] == "general"
           and len(clair["contact"]["email"]["verification"]["extrait"]) <= 300 and clair["personnes"][0]["nom"] == "Marc Exemple" and clair["personnes"][0]["email"] is None
           and clair["signal"]["url"] == "https://www.clair.test/actus" and clair["angle"] and clair["historique"][0]["par"] == "recherche", clair)
        nomi = G(f"/api/prospection/annonceurs/{fiches['Nominatif Services']['id']}")[1]
        ok("adresse d'une personne lue sur une page → « nominatif_publie », choisie d'office", nomi["contact"]["choix"] == 0
           and nomi["contact"]["email"]["adresse"] == "jean.exemple@nominatif.test" and nomi["contact"]["email"]["niveau"] == "nominatif_publie", nomi["contact"])
        fmt = G(f"/api/prospection/annonceurs/{fiches['Fmt Médias']['id']}")[1]
        p0, p1 = fmt["personnes"]
        ok("format de l'entreprise prouvé (anne.martin@ lue) → marc.durand@ « format_deduit » ; l'adresse publiée (Sophie) passe avant",
           p0["email"]["adresse"] == "marc.durand@fmt.test" and p0["email"]["niveau"] == "format_deduit" and p0["email"]["verification"]["exemple"] == "anne.martin@fmt.test"
           and p1["email"]["niveau"] == "nominatif_publie" and fmt["contact"]["choix"] == 1 and fmt["contact"]["email"]["adresse"] == "sophie.durand@fmt.test", fmt)
        s, r = P(f"/api/prospection/annonceurs/{fmt['id']}/choisir", {"rev": fmt["rev"], "choix": 0})
        ok("Choisir une autre personne → l'e-mail ira à elle (historique)", s == 200 and r["contact"]["choix"] == 0 and r["contact"]["email"]["adresse"] == "marc.durand@fmt.test"
           and r["historique"][-1]["quoi"] == "destinataire : Brand manager", (s, r.get("contact") if isinstance(r, dict) else r))
        s1, _ = P(f"/api/prospection/annonceurs/{fmt['id']}/choisir", {"rev": r["rev"], "choix": "general"})
        s2, _ = P(f"/api/prospection/annonceurs/{fmt['id']}/choisir", {"rev": r["rev"], "choix": 2})
        s3, _ = P(f"/api/prospection/annonceurs/{fmt['id']}/choisir", {"rev": r["rev"], "choix": "x"})
        s4, _ = P(f"/api/prospection/annonceurs/{clair['id']}/choisir", {"rev": clair["rev"], "choix": 0})
        ok("Choisir : pas d'adresse générale → 422 ; personne absente → 422 ; choix illisible → 400 ; personne sans adresse → 422", (s1, s2, s3, s4) == (422, 422, 400, 422), (s1, s2, s3, s4))
        ok("filtres : statut, cible ; filtre inconnu → 400", len(G("/api/prospection/annonceurs?cible=flotte")[1]["fiches"]) == 1
           and len(G("/api/prospection/annonceurs?cible=annonceur")[1]["fiches"]) == 5
           and len(G("/api/prospection/annonceurs?statut=retenu")[1]["fiches"]) == 0 and G("/api/prospection/annonceurs?statut=x")[0] == 400
           and G("/api/prospection/annonceurs?tri=nom")[0] == 400)

        # lot 2 : 6 entreprises (déjà vue, personne physique, niveau glissé, trop long, redirection, une en trop) + ps pendant le lot
        mode("SIX")
        s, r = P("/api/prospection/recherche")
        x = lot_fini(r["lot"]["id"])
        rs = sorted(y["raison"] for y in x["rejets"])
        ok("lot 2 : 6 reçues → 5 traitées, 1 déjà vue, rejets (personne physique, forme invalide, champ trop long, en trop), 1 créée ; 3 passes",
           x["resultat"]["recues"] == 6 and x["passes"] == 3 and x["resultat"]["deja_vues"] == 1 and x["resultat"]["creees"] == 1
           and rs == ["champ trop long", "en trop", "forme invalide", "personne physique"], (x["resultat"], x["rejets"]))
        ok("rejets : des raisons seulement, jamais un nom ni un domaine", all(set(y) == {"raison"} for y in x["rejets"]) and ".test" not in json.dumps(x["rejets"]))
        ok("niveau glissé par l'agent : jamais appliqué (aucune fiche « glisse »)", not any("glisse" in (f["nom"] or "").lower() for f in G("/api/prospection/annonceurs")[1]["fiches"]))
        mode("PAUSE")
        s, r = P("/api/prospection/recherche")
        ok("plafond de la semaine (10 recherches) pas encore atteint au 3e lot", s == 202, (s, r))
        time.sleep(1)
        ps = subprocess.run(["ps", "-eo", "args"], capture_output=True, text=True).stdout
        lignes = [l for l in ps.splitlines() if "faux_claude_prospection" in l]
        ok("ps pendant le lot : l'agent tourne, aucune donnée en argument (ni domaine, ni adresse, ni mot unique)",
           lignes and not any(re.search(r"clair\.test|[\w.]+@[\w-]+\.test|" + MOT + "|Marc Exemple", l) for l in lignes), lignes[:1])
        x = lot_fini(r["lot"]["id"])
        e = (log_c / f"entree-{len(appels()) - 1}.txt").read_text()
        ok("lot 3 : l'entrée exclut les domaines déjà vus (clair.test, redir-ok.test)", "clair.test" in e and "redir-ok.test" in e and x["etat"] == "fini", (e[:300], x))
        mode("CINQ")
        plein()
        s, r = P("/api/prospection/recherche")
        ok("11e demande de la semaine → 429 « plafond de la semaine »", s == 429 and "plafond" in r["erreur"], (s, r))
        ok("GET : semaine 10/10", G("/api/prospection")[1]["recherche"]["semaine"] == {"lances": 10, "plafond": 10})

        # lots en échec : outils en trop, MCP, 41 appels, silence, JSON invalide, limite de l'abonnement
        for m_, attendu in (("OUTILS", "outils en trop"), ("MCP", "outils en trop"), ("APPELS81", "trop d'appels"), ("LENT", "trop long"),
                            ("INVALIDE", "réponse illisible"), ("LIMITE", "limite de l'abonnement")):
            raz_semaine()
            mode(m_)
            n_avant = len(G("/api/prospection/annonceurs")[1]["fiches"])
            t = time.time()
            s, r = P("/api/prospection/recherche")
            x = lot_fini(r["lot"]["id"]) if s == 202 else None
            ok(f"agent {m_} → échec « {attendu} », rien de créé" + (" (coupé avant 5 s)" if m_ in ("OUTILS", "MCP") else ""),
               x and x["etat"] == "echec" and attendu in (x["erreur"] or "") and len(G("/api/prospection/annonceurs")[1]["fiches"]) == n_avant
               and (m_ not in ("OUTILS", "MCP") or time.time() - t < 4.5), (s, x))
        ok("aucun processus d'agent laissé derrière après les échecs", not subprocess.run(["pgrep", "-f", FC_MOTIF], capture_output=True).stdout)

        # arrêter
        raz_semaine()
        mode("ATTENTE")
        s, r = P("/api/prospection/recherche")
        attendre(lambda: G(f"/api/prospection/lots/{r['lot']['id']}")[1]["etat"] == "en_cours", 10)
        time.sleep(0.5)
        s2, x = P("/api/prospection/recherche/arreter")
        ok("Arrêter → lot « arrete », agent coupé", s2 == 200 and x["etat"] == "arrete" and x["erreur"] is None
           and attendre(lambda: not subprocess.run(["pgrep", "-f", FC_MOTIF], capture_output=True).stdout, 5), (s2, x))
        ok("Arrêter sans lot → 409", P("/api/prospection/recherche/arreter")[0] == 409)

        # relance (coupure) du QG pendant un lot
        raz_semaine()
        s, r = P("/api/prospection/recherche")
        lid = r["lot"]["id"]
        attendre(lambda: G(f"/api/prospection/lots/{lid}")[1].get("pid"), 10)
        srv.send_signal(signal.SIGKILL)
        srv.wait(10)
        orphelin = subprocess.run(["pgrep", "-f", FC_MOTIF], capture_output=True, text=True).stdout.split()
        srv, J = lancer()
        G = lambda c: appel(c, jeton=J)  # noqa: E731
        P = lambda c, corps=None: appel(c, corps if corps is not None else {}, jeton=J)  # noqa: E731
        x = attendre(lambda: (lambda y: y if y["etat"] == "echec" else None)(G(f"/api/prospection/lots/{lid}")[1]), 10)
        ok("QG coupé pendant un lot → « interrompu », agent orphelin tué", orphelin and x and "interrompu" in x["erreur"]
           and attendre(lambda: not subprocess.run(["pgrep", "-f", FC_MOTIF], capture_output=True).stdout, 5), (orphelin, x))

        # hebdo : un seul lot automatique par semaine, seulement si « recherche » et « hebdo »
        raz_semaine()
        mode("CINQ")
        n_app = len(appels())
        P("/api/prospection/reglages", {"hebdo": True})
        h = attendre(lambda: next((y for y in G("/api/prospection/lots")[1]["lots"] if y["lance_par"] == "hebdo" and y["etat"] == "fini"), None), 30)
        time.sleep(1.5)
        P("/api/prospection/reglages", {"hebdo": True})
        time.sleep(1.5)
        ok("hebdo : un lot lancé tout seul, puis plus rien cette semaine", h and len(appels()) == n_app + h["passes"]
           and sum(1 for y in G("/api/prospection/lots")[1]["lots"] if y["lance_par"] == "hebdo") == 1, (h, len(appels()), n_app))
        P("/api/prospection/reglages", {"recherche": False})

        # --- statuts, rev, accord, modifier
        F = lambda nom: next(f for f in G("/api/prospection/annonceurs")[1]["fiches"] if f["nom"] == nom)  # noqa: E731
        c = F("Clair Transports")
        s, r = P(f"/api/prospection/annonceurs/{c['id']}/statut", {"statut": "retenu", "rev": c["rev"] - 1})
        ok("rev périmé → 409 « version » + rev actuel", s == 409 and r["erreur"] == "version" and r["rev"] == c["rev"], (s, r))
        s, r = P(f"/api/prospection/annonceurs/{c['id']}/statut", {"statut": "contacte", "rev": c["rev"]})
        ok("a_trier → contacte → 409 « statut »", s == 409 and r["erreur"] == "statut", (s, r))
        s, r = P(f"/api/prospection/annonceurs/{c['id']}/statut", {"statut": "email_pret", "rev": c["rev"]})
        ok("email_pret posé par Lucas → 409 (le serveur seul)", s == 409, (s, r))
        s, r = P(f"/api/prospection/annonceurs/{c['id']}/statut", {"statut": "ecarte", "rev": c["rev"]})
        s2, r2 = P(f"/api/prospection/annonceurs/{c['id']}/statut", {"statut": "a_trier", "rev": r["rev"]})
        s3, r3 = P(f"/api/prospection/annonceurs/{c['id']}/statut", {"statut": "retenu", "rev": r2["rev"]})
        ok("a_trier → ecarte → a_trier (30 j) → retenu ; historique daté", s == s2 == s3 == 200 and r3["statut"] == "retenu"
           and [h["quoi"] for h in r3["historique"]][-3:] == ["statut ecarte", "statut a_trier", "statut retenu"], (s, s2, s3, r3.get("historique")))
        s, r = P(f"/api/prospection/annonceurs/{c['id']}/modifier", {"rev": r3["rev"], "notes": f"Note de Lucas {MOT}"})
        ok("modifier : notes (2000 max) ; 2001 → 413", s == 200 and MOT in r["notes"]
           and P(f"/api/prospection/annonceurs/{c['id']}/modifier", {"rev": r["rev"], "notes": "x" * 2001})[0] == 413, (s, r))
        n = F("Nominatif Services")
        nf = G(f"/api/prospection/annonceurs/{n['id']}")[1]
        s, r = P(f"/api/prospection/annonceurs/{n['id']}/accord", {"rev": nf["rev"], "le": "2099-01-01", "preuve": "x"})
        s2, r2 = P(f"/api/prospection/annonceurs/{n['id']}/accord", {"rev": nf["rev"], "le": "2026-12-01", "preuve": "  "})
        s3, r3 = P(f"/api/prospection/annonceurs/{n['id']}/accord", {"rev": nf["rev"], "le": "2026-12-01", "preuve": "Il a dit oui."})
        ok("accord : date future → 422, preuve vide → 422 ; adresse déjà publiée → 422 (pas besoin d'accord)", s == 422 and s2 == 422 and s3 == 422, (s, r, s2, r2, s3, r3))
        e_ = F("Entité Livraisons")
        s, r = P(f"/api/prospection/annonceurs/{e_['id']}/accord", {"rev": e_["rev"], "le": "2026-12-01", "preuve": "Il a dit oui au salon."})
        ok("accord sur une adresse générique → 422", s == 422, (s, r))
        s, r = P(f"/api/prospection/annonceurs/{e_['id']}/modifier", {"rev": e_["rev"], "email": {"adresse": "info@entite.test"}})
        ok("adresse tapée sans page → devine_ne_pas_envoyer", s == 200 and r["contact"]["email"]["niveau"] == "devine_ne_pas_envoyer", (s, r))
        s, r = P(f"/api/prospection/annonceurs/{e_['id']}/modifier", {"rev": r["rev"], "email": {"adresse": "info@entite.test", "page": "https://www.entite.test/contact"}})
        ok("adresse tapée avec sa page → revérifiée par le serveur → générique", s == 200 and r["contact"]["email"]["niveau"] == "generique_verifie", (s, r))
        s, r = P(f"/api/prospection/annonceurs/{e_['id']}/modifier", {"rev": r["rev"], "email": {"adresse": "pas une adresse", "page": "x"}})
        ok("adresse mal écrite → 422", s == 422, (s, r))
        s, r = P(f"/api/prospection/annonceurs/{e_['id']}/reverifier", {"rev": G(f"/api/prospection/annonceurs/{e_['id']}")[1]["rev"]})
        ok("Revérifier → 200, niveau gardé", s == 200 and r["contact"]["email"]["niveau"] == "generique_verifie", (s, r))

        # --- Préparer l'e-mail → Envoyer (faux SMTP)
        c = G(f"/api/prospection/annonceurs/{c['id']}")[1]
        s, r = P(f"/api/prospection/annonceurs/{c['id']}/preparer", {"rev": c["rev"]})
        ok("Préparer sans modèle → 503 « modèle absent »", s == 503 and "modèle" in r["erreur"], (s, r))
        modele.write_text("---\ntags: essai\nresume: modèle d'essai du banc\n---\n## annonceur\nObjet : Votre flotte à {ville}\n"
                          "Bonjour {entreprise},\n\nTexte d'essai du banc pour le secteur {secteur}.\n\n## flotte\nObjet : Vos véhicules\nBonjour,\n\nTexte flotte.\n\n"
                          "## désinscription\nPour ne plus recevoir nos e-mails, répondez « désinscription ».\n")
        PHRASE = "Pour ne plus recevoir nos e-mails, répondez « désinscription »."
        ok("GET : modele vrai, consigne vraie", G("/api/prospection")[1]["modele"] is True and G("/api/prospection")[1]["consigne"] is True)
        P("/api/messagerie/reglages", {"envoi": False})
        s, r = P(f"/api/prospection/annonceurs/{c['id']}/preparer", {"rev": c["rev"]})
        ok("Préparer avec l'envoi coupé (interrupteur de la messagerie) → 423", s == 423, (s, r))
        P("/api/messagerie/reglages", {"envoi": True})
        s, r = P(f"/api/prospection/annonceurs/{c['id']}/preparer", {"rev": c["rev"]})
        eid = r.get("email_id") if s == 201 else None
        c = G(f"/api/prospection/annonceurs/{c['id']}")[1]
        ok("Préparer → 201 {email_id}, fiche email_pret", s == 201 and re.fullmatch(r"n-[0-9a-f]{16}", eid or "") and c["statut"] == "email_pret"
           and c["email_id"] == eid, (s, r, c.get("statut")))
        s2, r2 = P(f"/api/prospection/annonceurs/{c['id']}/preparer", {"rev": c["rev"]})
        ok("Préparer 2 fois → 409 « deja_prepare »", s2 == 409 and r2["erreur"] == "deja_prepare", (s2, r2))
        calme = lambda i: attendre(lambda: not G(f"/api/messagerie/{i}")[1].get("travail"), 120, 0.5)  # noqa: E731  (personnalisation finie)
        ok("après « Préparer » : l'agent de rédaction est lancé pour personnaliser, puis s'arrête", calme(eid))
        m_ = G(f"/api/messagerie/{eid}")[1]
        ok("nouvel e-mail de la rédaction : De info.annonceur@, À l'adresse vérifiée seule, objet et texte du modèle remplis, sans décideur ni désinscription",
           m_["email"]["recu_sur"] == "info.annonceur@adsmove.be" and m_["email"]["adr"] == "info@clair.test" and m_["email"]["objet"] == "Votre flotte à Namur"
           and "Clair Transports" in m_["versions"][-1]["texte"] and "Marc" not in m_["versions"][-1]["texte"] and PHRASE not in m_["versions"][-1]["texte"], m_)
        s, r = P(f"/api/messagerie/{eid}/envoyer", {"n": m_["versions"][-1]["n"], "de": "info.annonceur@adsmove.be"})
        env1 = smtp()
        brut = env1[-1]["brut"] if env1 else ""
        texte = brut.split("Content-Type: text/html")[0]
        c = G(f"/api/prospection/annonceurs/{c['id']}")[1]
        ok("Envoyer → parti : From info.annonceur@, un seul destinataire, List-Unsubscribe", s == 200 and len(env1) == 1 and env1[-1]["a"] == ["info@clair.test"]
           and re.search(r"(?m)^From: adsmove <info\.annonceur@adsmove\.be>", brut)
           and re.search(r"(?m)^List-Unsubscribe: <mailto:contact@adsmove\.be\?subject=desinscription>", brut), (s, r, env1[-1:] and env1[-1].get("a")))
        import email as em
        import email.policy  # noqa: F401
        msg = em.message_from_bytes(brut.encode("utf8"), policy=em.policy.default)
        plain = msg.get_body(("plain",)).get_content()
        ok("phrase de désinscription une fois, après le texte, avant la signature", plain.count(PHRASE) == 1
           and plain.index("Texte d'essai") < plain.index(PHRASE) < plain.index("Service annonceurs"), plain)
        html_ = msg.get_body(("html",)).get_content()
        ok("version HTML : la phrase aussi, une fois", html_.count("Pour ne plus recevoir nos e-mails") == 1, html_[:300])
        ok("après l'envoi : fiche « contacte », compte du jour", c["statut"] == "contacte" and G("/api/prospection")[1]["envoyes_aujourdhui"] == 1, c["statut"])

        # nominative : refus, puis accord → permis ; Lucas modifie le texte (et colle la phrase) → phrase une seule fois
        nf = G(f"/api/prospection/annonceurs/{n['id']}")[1]
        r = P(f"/api/prospection/annonceurs/{n['id']}/statut", {"statut": "retenu", "rev": nf["rev"]})[1]
        s, r = P(f"/api/prospection/annonceurs/{n['id']}/preparer", {"rev": r["rev"]})
        ok("adresse d'une personne publiée → Préparer permis (décision de Lucas, 2026-12-06)", s == 201, (s, r))
        eid2 = r["email_id"]
        calme(eid2)
        m_ = G(f"/api/messagerie/{eid2}")[1]
        P(f"/api/messagerie/{eid2}/brouillon", {"texte": f"Bonjour, texte réécrit par Lucas.\n\n{PHRASE}\n\nCordialement,", "base": m_["versions"][-1]["n"]})
        m_ = G(f"/api/messagerie/{eid2}")[1]
        (log_m / "mode").write_text("refuse_a")
        s, r = P(f"/api/messagerie/{eid2}/envoyer", {"n": m_["versions"][-1]["n"], "de": "info.annonceur@adsmove.be"})
        nf = G(f"/api/prospection/annonceurs/{n['id']}")[1]
        ok("échec d'envoi (serveur refuse) → la fiche reste email_pret", s == 502 and nf["statut"] == "email_pret", (s, r, nf["statut"]))
        bid = next(b["id"] for b in G("/api/messagerie/brouillons")[1]["brouillons"]) if G("/api/messagerie/brouillons")[0] == 200 else None
        if bid is None:
            bid = json.loads(next(p for p in (mails / "brouillons").glob("b-*.json")).read_text())["id"]
        s1, _ = P("/api/messagerie/envoyer", {"id": bid, "a": "autre@exemple.test"})
        s2, _ = P("/api/messagerie/brouillon", {"id": bid, "a": "autre@exemple.test"})
        ok("ancienne route d'envoi / de brouillon sur un e-mail de prospection → 409 (pas de contournement du contrôle)", s1 == 409 and s2 == 409, (s1, s2))
        (log_m / "mode").write_text("ok")
        n_env = len(smtp())
        s, r = P(f"/api/messagerie/{eid2}/envoyer", {"n": m_["versions"][-1]["n"], "de": "info.annonceur@adsmove.be"})
        plain = em.message_from_bytes(smtp()[-1]["brut"].encode("utf8"), policy=em.policy.default).get_body(("plain",)).get_content() if len(smtp()) > n_env else ""
        ok("texte modifié par Lucas (phrase collée) → phrase toujours là, une seule fois, avant la signature", s == 200 and plain.count(PHRASE) == 1
           and plain.index("réécrit") < plain.index(PHRASE) < plain.index("Service annonceurs"), (s, r, plain))

        # opposition entre préparation et envoi ; « À » changé à la main
        mf = F("Mailto Logistique")
        r = P(f"/api/prospection/annonceurs/{mf['id']}/statut", {"statut": "retenu", "rev": mf["rev"]})[1]
        eid3 = P(f"/api/prospection/annonceurs/{mf['id']}/preparer", {"rev": r["rev"]})[1]["email_id"]
        calme(eid3)
        m3 = G(f"/api/messagerie/{eid3}")[1]
        P("/api/messagerie/nouveau", {"id": eid3, "de": "info.annonceur@adsmove.be", "a": "info@mailto.test, autre@exemple.test", "objet": "x", "texte": "y"})
        n_env = len(smtp())
        s, r = P(f"/api/messagerie/{eid3}/envoyer", {"n": G(f"/api/messagerie/{eid3}")[1]["versions"][-1]["n"], "de": "info.annonceur@adsmove.be"})
        ok("« À » changé à la main dans E-mails → 422, rien de parti", s == 422 and len(smtp()) == n_env, (s, r))
        # Préparer directement depuis « Nouveau » (sans « garder » d'abord)
        ef = F("Entité Livraisons")
        s, r = P(f"/api/prospection/annonceurs/{ef['id']}/preparer", {"rev": G(f"/api/prospection/annonceurs/{ef['id']}")[1]["rev"]})
        ok("Préparer depuis « Nouveau » → 201", s == 201 and G(f"/api/prospection/annonceurs/{ef['id']}")[1]["statut"] == "email_pret", (s, r))
        P("/api/messagerie/nouveau", {"id": eid3, "de": "info.annonceur@adsmove.be", "a": "info@mailto.test", "objet": m3["email"]["objet"], "texte": "y"})
        s, r = P("/api/prospection/opposition", {"adresse": "INFO@mailto.test"})
        ok("opposition (adresse collée) → 200, 1 fiche touchée", s == 200 and r["fiches_touchees"] == 1 and r["opposition"] == 1, (s, r))
        s, r = P(f"/api/messagerie/{eid3}/envoyer", {"n": G(f"/api/messagerie/{eid3}")[1]["versions"][-1]["n"], "de": "info.annonceur@adsmove.be"})
        mf = G(f"/api/prospection/annonceurs/{mf['id']}")[1]
        ok("adresse mise en opposition entre préparation et envoi → 422, rien de parti ; fiche « oppose »", s == 422 and len(smtp()) == n_env
           and mf["statut"] == "oppose" and mf["oppose"] is True, (s, r, mf["statut"]))
        s, r = P(f"/api/prospection/annonceurs/{mf['id']}/statut", {"statut": "a_trier", "rev": mf["rev"]})
        ok("oppose → autre statut → 409 (aucune sortie)", s == 409, (s, r))
        ok("opposition : adresse invalide → 422 ; GET liste (adresse + date, sans nom)", P("/api/prospection/opposition", {"adresse": "x"})[0] == 422
           and G("/api/prospection/opposition")[1] == {"adresses": [{"adresse": "info@mailto.test", "depuis": G("/api/prospection/opposition")[1]["adresses"][0]["depuis"]}]})
        # devine → 422 ; e-mail supprimé → retenu
        ab = F("Pause SA")  # lot PAUSE : info@absente.test pas sur la page → pas gardée ; personne sans adresse
        s, r2 = P(f"/api/prospection/annonceurs/{ab['id']}/preparer", {"rev": ab["rev"]})
        ok("aucune adresse prouvée → 422 à « Préparer »", s == 422 and r2["erreur"] == "adresse_non_envoyable" and ab["general"] is False and ab["qui"] is None, (s, r2, ab))
        cf = F("CF Déménagements")
        r = P(f"/api/prospection/annonceurs/{cf['id']}/statut", {"statut": "retenu", "rev": cf["rev"]})[1]
        s, r = P(f"/api/prospection/annonceurs/{cf['id']}/preparer", {"rev": r["rev"]})
        ok("cible flotte → De info.conducteur@", s == 201 and G(f"/api/messagerie/{r['email_id']}")[1]["email"]["recu_sur"] == "info.conducteur@adsmove.be", (s, r))
        # l'agent de rédaction personnalise l'e-mail juste après « Préparer » : on attend qu'il ait fini (sinon 409 « un travail tourne »)
        attendre(lambda: P(f"/api/messagerie/{r['email_id']}/sans-reponse", {})[0] == 200, 30, 0.5)
        cf = G(f"/api/prospection/annonceurs/{cf['id']}")[1]
        ok("e-mail préparé supprimé (sans réponse) → fiche « retenu », email_id null", cf["statut"] == "retenu" and cf["email_id"] is None, cf["statut"])
        ok("pas de demande de désinscription reçue → rien d'affiché", cf["desinscription_recue"] is False)
        (mails / "messages").mkdir(parents=True, exist_ok=True)
        (mails / "messages" / "900.json").write_text(json.dumps({"uid": 900, "de": {"nom": "", "adresse": "contact@cf.test"}, "objet": "Désinscription",
                                                                  "texte": "Merci de ne plus nous écrire.", "date": "2026-12-06T10:00:00+01:00"}))
        cf = G(f"/api/prospection/annonceurs/{cf['id']}")[1]
        ok("e-mail « Désinscription » reçu de l'adresse de la fiche → la fiche le signale (Lucas décide, rien d'automatique)",
           cf["desinscription_recue"] is True and cf["oppose"] is False and cf["statut"] == "retenu", cf)

        # --- conducteurs : jamais de recherche ni d'agent
        n_app = len(appels())
        s, r = P("/api/prospection/conducteurs/nouveau", {"prenom": "Zed", "source": "contact_lucas", "consentement": {"le": "2026-12-01", "comment": "oui à Lucas"}})
        s2, r2 = P("/api/prospection/conducteurs/nouveau", {"prenom": "Zed", "telephone": "+32 470 00 00 00", "source": "contact_lucas", "consentement": {"le": "2026-12-01", "comment": " "}})
        ok("conducteur : ni téléphone ni e-mail → 422 ; consentement vide → 422", s == 422 and s2 == 422, (s, r, s2, r2))
        s, c1 = P("/api/prospection/conducteurs/nouveau", {"prenom": "Zed", "nom": "Essai", "telephone": "+32 470 00 00 00", "commune": "Namur",
                                                            "vehicule": {"type": "taxi", "marque": "X", "modele": "Y", "annee": 2021, "leasing": "oui", "accord_loueur": "inconnu"},
                                                            "source": "inscription_site", "consentement": {"le": "2026-12-01", "comment": "inscrit sur le site"}})
        ok("conducteur créé (201, inscrit, id c-…)", s == 201 and c1["statut"] == "inscrit" and re.fullmatch(r"c-[0-9a-f]{16}", c1["id"]), (s, c1))
        rev = c1["rev"]
        chaine = []
        for st in ("a_appeler", "appele", "en_pause", "appele", "valide"):
            s, c1 = P(f"/api/prospection/conducteurs/{c1['id']}/statut", {"statut": st, "rev": rev})
            chaine.append(s)
            rev = c1.get("rev", rev)
        ok("conducteur : inscrit → a_appeler → appele → en_pause → appele (statut d'avant) → valide", chaine == [200] * 5 and c1["statut"] == "valide", (chaine, c1))
        s, r = P(f"/api/prospection/conducteurs/{c1['id']}/statut", {"statut": "compte_a_creer", "rev": rev})
        ok("compte_a_creer → 409 pas_de_serveur_de_comptes", s == 409 and r["erreur"] == "pas_de_serveur_de_comptes", (s, r))
        s, r = P(f"/api/prospection/conducteurs/{c1['id']}/statut", {"statut": "inscrit", "rev": rev})
        ok("conducteur : valide → inscrit → 409 statut", s == 409 and r["erreur"] == "statut", (s, r))
        s, r = P(f"/api/prospection/conducteurs/{c1['id']}/modifier", {"rev": rev, "commune": "Liège", "notes": "rappeler lundi"})
        ok("conducteur modifié ; liste sans téléphone ni nom ; aucun claude lancé", s == 200 and r["commune"] == "Liège" and len(appels()) == n_app
           and set(G("/api/prospection/conducteurs")[1]["fiches"][0]) == {"id", "rev", "prenom", "commune", "statut", "modifie_le"}, (s, r))

        # --- verrou sur CHAQUE route ; 413 ; 400 ; 404
        aid = c["id"]
        routes_get = ["/api/prospection", "/api/prospection/annonceurs", f"/api/prospection/annonceurs/{aid}", "/api/prospection/lots",
                      f"/api/prospection/lots/{lid}", "/api/prospection/conducteurs", f"/api/prospection/conducteurs/{c1['id']}", "/api/prospection/opposition"]
        routes_post = [f"/api/prospection/annonceurs/{aid}/{a_}" for a_ in ("statut", "modifier", "accord", "reverifier", "preparer", "choisir")] + \
                      ["/api/prospection/recherche", "/api/prospection/recherche/arreter", "/api/prospection/reglages", "/api/prospection/conducteurs/nouveau",
                       f"/api/prospection/conducteurs/{c1['id']}/modifier", f"/api/prospection/conducteurs/{c1['id']}/statut", "/api/prospection/opposition"]
        for nom, kw in (("sans jeton", {}), ("hôte piégé", {"jeton": J, "hote": f"piege.example:{PORT}"}),
                        ("origine étrangère", {"jeton": J, "origine": "https://piege.example"}), ("mauvais jeton", {"jeton": "faux"})):
            codes = [appel(r_, **kw)[0] for r_ in routes_get] + [appel(r_, {"rev": 1}, **kw)[0] for r_ in routes_post]
            ok(f"verrou : {nom} → 403 sur les {len(codes)} routes", codes == [403] * len(codes), codes)
        ok("corps > 64 Ko → 413", appel("/api/prospection/opposition", brut=b'{"adresse":"' + b"a" * 70_000 + b'"}', jeton=J)[0] == 413)
        ok("corps illisible → 400 ; id mal formé → 404 ; route inconnue → 404", appel("/api/prospection/opposition", brut=b"{pas du json", jeton=J)[0] == 400
           and G("/api/prospection/annonceurs/a-123")[0] == 404 and G("/api/prospection/lots/l-1")[0] == 404 and P("/api/prospection/rien")[0] == 404)

        # --- vie privée
        def droits(p):
            return oct(p.stat().st_mode)[-3:]
        fichiers = [p for p in prive.rglob("*") if p.is_file()]
        dossiers = [prive] + [p for p in prive.rglob("*") if p.is_dir()]
        ok("dossier privé : dossiers 700, fichiers 600", fichiers and all(droits(p) == "600" for p in fichiers) and all(droits(p) == "700" for p in dossiers),
           [(str(p.relative_to(prive)), droits(p)) for p in fichiers + dossiers if droits(p) not in ("600", "700")][:5])
        ig = subprocess.run(["git", "-C", str(RACINE), "check-ignore", "-q", "entreprise/prive/prospection/annonceurs/a-0000000000000000.json"])
        ok("git check-ignore : entreprise/prive/prospection/ ignoré par git", ig.returncode == 0, ig.returncode)
        time.sleep(3)  # etat.json reconstruit ~2 s après le dernier changement
        cp = json.loads((copie / "entreprise" / "prospection-compteurs.json").read_text())
        ok("compteurs publics : seulement les clés du contrat (§11), des nombres ; les flottes à part", set(cp) == {"version", "maj", "annonceurs", "flottes", "conducteurs", "recherche"}
           and all(isinstance(v, int) for v in list(cp["annonceurs"].values()) + list(cp["flottes"].values()) + list(cp["conducteurs"].values()))
           and sum(cp["flottes"].values()) == 1
           and set(cp["recherche"]) == {"active", "dernier_lot", "lots_semaine"} and cp["annonceurs"]["contacte"] == 2 and cp["conducteurs"]["valide"] == 1, cp)
        etat = json.loads((copie / "entreprise" / "etat.json").read_text())
        ok("etat.json reprend les compteurs (qg.py construire)", etat.get("prospection", {}).get("annonceurs") == cp["annonceurs"]
           and etat["prospection"].get("flottes") == cp["flottes"], etat.get("prospection"))
        fuites = subprocess.run(["grep", "-rlE", f"{MOT}|clair\\.test|Marc Exemple|Marc Durand|info@mailto|anne\\.martin", str(copie)], capture_output=True, text=True).stdout.split()
        fuites = [f for f in fuites if "/banc/" not in f]
        ok("mot unique, domaine, décideur, adresse : absents de la copie du dépôt (etat.json, compteurs, journal…)", not fuites, fuites)
        t = sortie.read_text()
        ok("terminal du QG : ni mot unique, ni domaine, ni adresse ; seulement des phrases courtes", not re.search(f"{MOT}|\\.test|@|Exemple", t)
           and "Recherche : lot terminé, 5 retenues sur 6" in t, t[-600:])
        ok("aucun dossier vide d'agent laissé derrière", not list(Path(tempfile.gettempdir()).glob("prospection-*")))
        ok("aucun e-mail réel : seulement le faux SMTP (localhost)", all(x.get("a") for x in smtp()))
    finally:
        for p in procs:
            if p.poll() is None:
                p.kill()
        for p in procs:
            try:
                p.wait(5)
            except subprocess.TimeoutExpired:
                pass
        subprocess.run(["pkill", "-f", FC_MOTIF], capture_output=True)
        reste = subprocess.run(["pgrep", "-fl", str(tmp)], capture_output=True, text=True).stdout
        shutil.rmtree(tmp, ignore_errors=True)
    ok("tout est éteint à la fin (pgrep sur la copie)", not reste, reste)
    n_ok = sum(1 for _, c in res if c)
    print(f"\n{n_ok}/{len(res)} OK", flush=True)
    return 0 if n_ok == len(res) else 1


if __name__ == "__main__":
    sys.exit(main())
