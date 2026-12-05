#!/usr/bin/env python3
"""Banc de l'envoi de la messagerie (étape 4, côté serveur). Malo, 2026-12-05. FAUX serveurs seulement : rien ne part vers l'extérieur.

Usage : python3 livrables/technique/2026-12-05-messagerie/banc/tester_envoi.py      (code 0 = tout va bien)

Copie du dépôt sans .git ni prive, faux `claude`, trousseau inexistant, faux IMAP + faux SMTP (faux_serveurs.py),
local.py de la copie sur le port 4466 (le QG de Lucas sur 4400 n'est pas touché).
"""
import json, os, shutil, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request
from pathlib import Path

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[3]
PORT, PI, PS = 4466, 4163, 4165
res = []


def ok(nom, cond, detail=""):
    res.append((nom, bool(cond), str(detail)[:300]))
    print(("OK   " if cond else "ÉCHEC ") + nom + ("" if cond else f"  → {detail}"), flush=True)


def appel(chemin, corps=None, jeton=None, hote=f"localhost:{PORT}", origine=None):
    h = {"Host": hote, "Content-Type": "application/json"}
    if jeton:
        h["X-Adsmove-Jeton"] = jeton
    if origine:
        h["Origin"] = origine
    r = urllib.request.Request(f"http://127.0.0.1:{PORT}{chemin}", data=None if corps is None else json.dumps(corps).encode(), headers=h,
                               method="GET" if corps is None else "POST")
    try:
        with urllib.request.urlopen(r, timeout=60) as x:
            b = x.read()
            return x.status, json.loads(b) if b else None
    except urllib.error.HTTPError as e:
        b = e.read()
        try:
            return e.code, json.loads(b) if b else None
        except ValueError:
            return e.code, None


def main():
    tmp = Path(tempfile.mkdtemp(prefix="mx-envoi-"))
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
    app = lambda: [json.loads(l) for l in (log / "append.jsonl").read_text().splitlines()] if (log / "append.jsonl").exists() else []
    mode = lambda m: (log / "mode").write_text(m)
    try:
        for _ in range(100):
            try:
                s, j = appel("/api/messagerie/jeton")
                if s == 200:
                    break
            except OSError:
                pass
            time.sleep(0.3)
        J = j["jeton"]
        for _ in range(60):
            s, l = appel("/api/messagerie", jeton=J)
            if l and l.get("nb") == 2:
                break
            time.sleep(0.5)
        ok("relève de la Réception (2 faux e-mails)", l.get("nb") == 2, l)
        s, e = appel("/api/messagerie/envoyes", jeton=J)
        ok("relève de « Envoyés » (1 envoyé d'ailleurs)", s == 200 and len(e["envoyes"]) == 1 and e["envoyes"][0]["source"] == "serveur", e)

        s, a = appel("/api/messagerie/adresses", jeton=J)
        ok("adresses « De » : 4 alias + nominative", s == 200 and [x["boite"] for x in a["de"]] == ["contact", "info.annonceur", "info.conducteur", "partenaires", "nominative"]
           and a["plafond_jour"] == 20 and a["envoyes_aujourdhui"] == 0, a)

        # protections
        for nom, kw in (("sans jeton", {}), ("mauvais jeton", {"jeton": "x"}), ("hôte piégé", {"jeton": J, "hote": f"piege.example:{PORT}"}),
                        ("origine étrangère", {"jeton": J, "origine": "https://piege.example"})):
            s, _ = appel("/api/messagerie/brouillon", {"objet": "x"}, **kw)
            s2, _ = appel("/api/messagerie/envoyer", {"id": "b-0000000000000000"}, **kw)
            ok(f"refus {nom} (brouillon + envoyer)", s == 403 and s2 == 403, (s, s2))

        # répondre dans le fil
        s, b = appel("/api/messagerie/brouillon", {"reponse_a": 1}, jeton=J)
        ok("réponse pré-remplie (De = adresse qui a reçu, À = expéditeur, Re:, fil)", s == 200 and b["de"] == "contact@adsmove.be"
           and b["a"] == "client1@exemple.test" and b["objet"] == "Re: Faux 1 contact" and b["en_reponse_a"] == "<m1@exemple.test>"
           and b["references"] == "<m1@exemple.test>" and b["etat"] == "brouillon", b)
        s, b2 = appel("/api/messagerie/brouillon", {"id": b["id"], "texte": "Merci pour votre message é"}, jeton=J)
        ok("brouillon enregistré (ce que Lucas tape)", s == 200 and b2["texte"] == "Merci pour votre message é", b2)
        s, lb = appel("/api/messagerie/brouillons", jeton=J)
        ok("liste des brouillons", s == 200 and [x["id"] for x in lb["brouillons"]] == [b["id"]], lb)
        f = mails / "brouillons" / f"{b['id']}.json"
        ok("brouillon privé (600, dossier 700)", oct(f.stat().st_mode)[-3:] == "600" and oct(f.parent.stat().st_mode)[-3:] == "700", oct(f.stat().st_mode))

        # double clic simultané : un seul envoi
        sorties = []
        th = [threading.Thread(target=lambda: sorties.append(appel("/api/messagerie/envoyer", {"id": b["id"], "texte": "Merci pour votre message é"}, jeton=J)))
              for _ in range(2)]
        [t.start() for t in th]; [t.join() for t in th]
        codes = sorted(x[0] for x in sorties)
        ok("double clic : un envoi, l'autre refusé (409)", codes == [200, 409] and len(smtp()) == 1, (codes, len(smtp())))
        e1 = smtp()[0]
        ok("enveloppe = boîte nominative, destinataire seul", e1["de"] == "lucas@adsmove.be" and e1["a"] == ["client1@exemple.test"], e1)
        brut = e1["brut"]
        ok("en-têtes : From contact@, In-Reply-To, References, Re:", "From: contact@adsmove.be" in brut and "In-Reply-To: <m1@exemple.test>" in brut
           and "References: <m1@exemple.test>" in brut and "Subject: Re: Faux 1 contact" in brut, brut[:600])
        env_ = [x[1] for x in sorties if x[0] == 200][0]
        ok("brouillon passé « envoye », copie dans Envoyés", env_["etat"] == "envoye" and env_["copie_envoyes"] is True and not env_.get("erreur"), env_)
        ap = app()
        ok("copie posée dans INBOX.Sent, marquée lue, même Message-ID", len(ap) == 1 and ap[0]["dossier"] == "INBOX.Sent" and ap[0]["lu"]
           and env_["message_id"] in ap[0]["brut"], ap)
        s, _ = appel("/api/messagerie/envoyer", {"id": b["id"]}, jeton=J)
        ok("3e clic sur un envoyé : 409, rien renvoyé", s == 409 and len(smtp()) == 1, s)
        s, _ = appel("/api/messagerie/brouillon", {"id": b["id"], "texte": "changé"}, jeton=J)
        s2, _ = appel("/api/messagerie/brouillon/supprimer", {"id": b["id"]}, jeton=J)
        ok("un envoyé ne se modifie ni ne se supprime", s == 409 and s2 == 409, (s, s2))
        s, l = appel("/api/messagerie", jeton=J)
        ok("Réception : e-mail 1 marqué « répondu »", [m["repondu"] for m in l["messages"] if m["uid"] == 1] == [True]
           and l["envoyes_aujourdhui"] == 1, l["messages"])
        s, e = appel("/api/messagerie/envoyes", jeton=J)
        ok("Envoyés avant relève : envoi du QG en attente de copie (source qg)", [x["source"] for x in e["envoyes"]].count("qg") == 1, e)

        # écrire un nouvel e-mail, depuis une autre adresse, avec Cc
        s, n = appel("/api/messagerie/brouillon", {"de": "info.annonceur@adsmove.be", "a": "Jean <jean@exemple.test>; marie@exemple.test",
                                                   "cc": "jean@exemple.test, paul@exemple.test", "objet": "Sujet-Zebre-42", "texte": "Bonjour"}, jeton=J)
        s, r = appel("/api/messagerie/envoyer", {"id": n["id"]}, jeton=J)
        e2 = smtp()[-1]
        ok("nouvel e-mail : De choisi, À ×2, Cc sans doublon", s == 200 and "From: info.annonceur@adsmove.be" in e2["brut"]
           and e2["a"] == ["jean@exemple.test", "marie@exemple.test", "paul@exemple.test"] and "In-Reply-To" not in e2["brut"], e2)

        # erreurs de saisie (rien envoyé, erreur gardée sur le brouillon)
        avant = len(smtp())
        for nom, champs, attendu in (("adresse mal écrite", {"a": "pas-une-adresse"}, "adresse mal écrite"),
                                     ("De étranger", {"de": "pirate@exemple.test", "a": "x@exemple.test"}, "« De »"),
                                     ("objet vide", {"a": "x@exemple.test", "objet": "  "}, "objet"),
                                     ("message vide", {"a": "x@exemple.test", "texte": " "}, "vide"),
                                     ("11 destinataires", {"a": ",".join(f"p{i}@exemple.test" for i in range(11))}, "destinataires")):
            s, d = appel("/api/messagerie/brouillon", {"de": "contact@adsmove.be", "objet": "o", "texte": "t", **champs}, jeton=J)
            s, r = appel("/api/messagerie/envoyer", {"id": d["id"]}, jeton=J)
            s3, g = appel(f"/api/messagerie/brouillons/{d['id']}", jeton=J)
            ok(f"refus {nom} (422, erreur sur le brouillon)", s == 422 and attendu in r["erreur"] and g["etat"] == "brouillon" and g["erreur"] == r["erreur"], (s, r, g))
        ok("aucun envoi pour les erreurs de saisie", len(smtp()) == avant, len(smtp()))

        # échecs du serveur
        s, d = appel("/api/messagerie/brouillon", {"a": "x@exemple.test", "objet": "o", "texte": "t"}, jeton=J)
        mode("refuse_de")
        s, r = appel("/api/messagerie/envoyer", {"id": d["id"]}, jeton=J)
        s2, a = appel("/api/messagerie/adresses", jeton=J)
        ok("Hostinger refuse l'alias : 502, brouillon gardé, place rendue", s == 502 and r["etat"] == "brouillon" and "refuse d'envoyer depuis" in r["erreur"]
           and a["envoyes_aujourdhui"] == 2, (s, r, a))
        jl = [json.loads(x) for x in (copie / "entreprise" / "journal.jsonl").read_text().splitlines() if x.strip()]
        al = [x for x in jl if x.get("de") == "qg" and x.get("a") == "malo"]
        ok("alerte à Malo, à traiter, sans contenu", al and al[-1].get("a_traiter") is True and "x@exemple.test" not in al[-1]["texte"], al[-1:])
        mode("refuse_a")
        s, r = appel("/api/messagerie/envoyer", {"id": d["id"]}, jeton=J)
        ok("destinataire refusé : 502, message clair", s == 502 and "destinataire" in r["erreur"], r)
        mode("coupure")
        s, r = appel("/api/messagerie/envoyer", {"id": d["id"]}, jeton=J)
        s2, a = appel("/api/messagerie/adresses", jeton=J)
        ok("coupure après l'envoi : « pas confirmé », place comptée", s == 502 and "pas confirmé" in r["erreur"] and a["envoyes_aujourdhui"] == 3, (r, a))
        mode("ok")

        # interrupteur et plafond
        s, _ = appel("/api/messagerie/reglages", {"envoi": False}, jeton=J)
        s2, r = appel("/api/messagerie/envoyer", {"id": d["id"]}, jeton=J)
        ok("interrupteur « envoi » coupé : 423", s == 200 and s2 == 423, (s, s2, r))
        appel("/api/messagerie/reglages", {"envoi": True}, jeton=J)
        rg = json.loads((mails / "reglages.json").read_text()); rg["plafond_jour"] = 4
        (mails / "reglages.json").write_text(json.dumps(rg))
        avant = len(smtp())
        s, r = appel("/api/messagerie/envoyer", {"id": d["id"]}, jeton=J)
        s2, d2 = appel("/api/messagerie/brouillon", {"a": "y@exemple.test", "objet": "o", "texte": "t"}, jeton=J)
        s2, r2 = appel("/api/messagerie/envoyer", {"id": d2["id"]}, jeton=J)
        ok("plafond (4) : le 4e part, le 5e refusé (429) sans contacter le serveur", s == 200 and s2 == 429 and "plafond" in r2["erreur"]
           and len(smtp()) == avant + 1, (s, s2, r2))

        # relève suivante : les copies du QG apparaissent dans Envoyés, sans doublon
        appel("/api/messagerie/reglages", {"releve": True}, jeton=J)
        for _ in range(40):
            s, e = appel("/api/messagerie/envoyes", jeton=J)
            if len([x for x in e["envoyes"] if x["source"] == "serveur"]) == 4:
                break
            time.sleep(0.5)
        srcs = [x["source"] for x in e["envoyes"]]
        ok("Envoyés après relève : 1 d'ailleurs + 3 du QG, sans doublon", srcs.count("serveur") == 4 and srcs.count("qg") == 0
           and sum(x["notre_envoi"] for x in e["envoyes"]) == 3, e)
        uid = [x["uid"] for x in e["envoyes"] if x["notre_envoi"]][0]
        s, fe = appel(f"/api/messagerie/envoyes/{uid}", jeton=J)
        ok("fiche d'un envoyé (sans HTML)", s == 200 and "html" not in fe and fe["depuis"].endswith("@adsmove.be"), fe)

        # rien du contenu dans ce qui est publié ou affiché
        pub = (copie / "entreprise" / "journal.jsonl").read_text() + (copie / "entreprise" / "etat.json").read_text()
        fuites = [m for m in ("exemple.test", "Faux 1 contact", "Merci pour votre message", "Sujet-Zebre-42") if m in pub]
        ok("aucune adresse, objet ni texte dans le journal ni etat.json", not fuites, fuites)

        # dossier de test sans faux SMTP : envoi réel refusé
        r = subprocess.run([sys.executable, "-c", "import sys; sys.path.insert(0,'outils'); import envoi\n"
                            "try:\n  envoi.envoyer('b-0000000000000000', {})\nexcept envoi.Refus as r: print(r.code)"],
                           cwd=copie, env={k: v for k, v in env.items() if k != "ADSMOVE_SMTP_TEST"}, capture_output=True, text=True)
        ok("dossier de test sans faux serveur : envoi réel refusé (423)", r.stdout.strip() == "423", r.stdout + r.stderr)

        # envoi interrompu (QG arrêté pendant l'envoi) : jamais renvoyé tout seul
        x = json.loads((mails / "brouillons" / f"{d2['id']}.json").read_text()); x["etat"] = "envoi"
        (mails / "brouillons" / f"{d2['id']}.json").write_text(json.dumps(x))
        s, g = appel(f"/api/messagerie/brouillons/{d2['id']}", jeton=J)
        ok("envoi interrompu → brouillon + « regarde dans Envoyés »", g["etat"] == "brouillon" and "interrompu" in g["erreur"], g)

        # courriers.py partage le plafond et garde le Message-ID
        r = subprocess.run([sys.executable, "-c", "import sys, json; sys.path.insert(0,'outils'); import courriers\n"
                            "c = courriers.deposer('contact@adsmove.be', 'z@exemple.test', 'o', 't', 'ines'); courriers.decider(c['id'], 'valide')\n"
                            "courriers.envoyer(c['id']); print(json.dumps(courriers.lire(c['id'])))"],
                           cwd=copie, env=env, capture_output=True, text=True)
        c = json.loads(r.stdout or "{}")
        ok("courriers.py : plafond partagé (atteint → attend demain)", c.get("etat") == "valide" and "plafond" in c.get("erreur", ""), r.stdout + r.stderr)

        # serveur d'envoi éteint (en dernier : le faux serveur garde tout en mémoire)
        rg = json.loads((mails / "reglages.json").read_text()); rg["plafond_jour"] = 50
        (mails / "reglages.json").write_text(json.dumps(rg))
        fs.terminate(); fs.wait()
        s, r = appel("/api/messagerie/envoyer", {"id": d2["id"]}, jeton=J)
        s2, a = appel("/api/messagerie/adresses", jeton=J)
        ok("serveur d'envoi éteint : « injoignable », brouillon gardé, place rendue", s == 502 and "injoignable" in r["erreur"] and r["etat"] == "brouillon"
           and a["envoyes_aujourdhui"] == 4, (r, a))
        err = b""
    finally:
        srv.terminate(); fs.terminate()
        try:
            err = srv.communicate(timeout=10)[1]
        except Exception:  # noqa: BLE001
            err = b""
        fuites = [m for m in (b"exemple.test", b"Faux 1", b"Merci pour") if m in err]
        ok("terminal du QG : aucune adresse ni contenu", not fuites, fuites)
        shutil.rmtree(tmp, ignore_errors=True)
    n = sum(1 for _, c, _ in res if c)
    print(f"\n{n}/{len(res)} OK")
    return 0 if n == len(res) else 1


if __name__ == "__main__":
    sys.exit(main())
