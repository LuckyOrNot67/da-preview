#!/usr/bin/env python3
"""QG en local sur le Mac de Lucas : réponse de Max en quelques secondes.

Lancer depuis le dossier da-preview :  python3 outils/local.py
Puis ouvrir http://localhost:4400/qg/

- Sert le site et le QG (comme GitHub Pages, mais sans cache).
- Le QG y dépose les messages de Lucas directement dans entreprise/boite/ (pas besoin de clé GitHub).
- Dès qu'un message arrive, lance Claude Code (`claude -p`, abonnement Claude Max de Lucas) avec outils/consigne-max.md.
  Un seul Max à la fois ; ce qui arrive pendant qu'il travaille est traité juste après.
- Max sauvegarde ensuite sur GitHub (outils/publier.sh).
"""
import datetime, json, os, re, shutil, subprocess, sys, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import courriers  # e-mails à valider ; l'envoi n'a lieu qu'ici, sur le Mac de Lucas

RACINE = Path(__file__).resolve().parent.parent
BOITE, RECUS = RACINE / "entreprise" / "boite", RACINE / "entreprise" / "recus"
CONSIGNE = RACINE / "outils" / "consigne-max.md"
PORT = int(os.environ.get("PORT", "4400"))
# Accès large des agents (décision de Lucas, 2026-12-04) : tout est permis SAUF les garde-fous ci-dessous.
# Même liste dans .claude/settings.json. Jamais bypassPermissions. Le push GitHub, c'est publier.sh, lancé par ce script seulement.
OUTILS = ("Read,Write,Edit,Glob,Grep,Task,Agent,Bash,WebFetch")
INTERDIT = ("Bash(rm -rf:*),Bash(rm -fr:*),Bash(rm -r:*),Bash(rm -R:*),Bash(sudo:*),Bash(brew:*),"
            "Bash(git push:*),Bash(git -C:*),Bash(git reset --hard:*),Bash(git clean:*),"
            "Bash(pip:*),Bash(pip3:*),Bash(python3 -m pip:*),Bash(python -m pip:*),"
            "Read(./.env*),Read(~/.ssh/**),Edit(.github/workflows/**)")

TRACE = RACINE / "entreprise" / ".sauvegarde"  # heure de la dernière sauvegarde GitHub (non versionné)
INTERVALLE = 3600  # sauvegarde complète sur GitHub toutes les heures tant que le QG tourne (et au démarrage, et au clic)
sauvegarde = {"en_cours": False, "derniere": float(TRACE.read_text()) if TRACE.exists() else None, "erreur": None}
verrou = threading.Lock()
reveil = threading.Event()
sauvegarde_finie = threading.Event()  # levé quand la sauvegarde de démarrage est terminée (réussie ou non)


def sauver(force=False):
    """Sauvegarde sur GitHub si la dernière date de plus d'une heure (ou si Lucas clique). Ne bloque jamais le QG."""
    if sauvegarde["en_cours"]:
        return
    if not force and sauvegarde.get("erreur"):  # échec : on réessaie toutes les 5 minutes, sans attendre l'heure
        if time.time() - sauvegarde.get("essai", 0) < 300:
            return
    elif not force and sauvegarde["derniere"] and time.time() - sauvegarde["derniere"] < INTERVALLE:
        return
    sauvegarde["essai"] = time.time()

    def tache():
        with verrou:
            sauvegarde["en_cours"] = True
            journal("Sauvegarde sur GitHub…")
            r = subprocess.run(["bash", "outils/publier.sh", "Sauvegarde du QG (Mac)"], cwd=RACINE, capture_output=True, text=True,
                               env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})
            if r.returncode == 0:
                sauvegarde.update(derniere=time.time(), erreur=None)
                TRACE.write_text(str(sauvegarde["derniere"]))
                journal("Sauvegarde GitHub OK.")
            else:
                sauvegarde["erreur"] = (r.stdout + r.stderr).strip()[-300:] or "échec"
                journal(f"Sauvegarde GitHub impossible : {sauvegarde['erreur']}")
            sauvegarde["en_cours"] = False
            sauvegarde_finie.set()
    threading.Thread(target=tache, daemon=True).start()
etat = {"occupe": False, "depuis": None, "dernier": None, "pour": []}


# ---------- Aperçus (site, application…) lancés à la demande d'un agent, fermés après 3 h sans utilisation ----------
APERCUS = {"site": "site", "application": "site/application", "lancement": "lancement"}  # nom → dossier servi
OUBLI = 3 * 3600
apercus = {}  # nom → {"port", "serveur", "vu"}


def ouvrir_apercu(nom):
    if nom not in APERCUS:
        raise KeyError(nom)
    if nom in apercus:
        apercus[nom]["vu"] = time.time()
        return apercus[nom]["port"]
    dossier = str(RACINE / APERCUS[nom])
    suivi = {"vu": time.time()}

    class Apercu(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=dossier, **k)

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def log_message(self, *a):
            suivi["vu"] = time.time()  # quelqu'un regarde l'aperçu : il reste ouvert

    port = 4401
    while any(x["port"] == port for x in apercus.values()):
        port += 1
    while True:
        try:
            srv = ThreadingHTTPServer(("127.0.0.1", port), Apercu)
            break
        except OSError:
            port += 1
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    apercus[nom] = {"port": port, "serveur": srv, "suivi": suivi}
    apercus[nom]["vu"] = time.time()
    journal(f"Aperçu « {nom} » ouvert : http://localhost:{port}/")
    return port


def fermer_apercus_oublies():
    for nom, a in list(apercus.items()):
        if time.time() - max(a["vu"], a["suivi"]["vu"]) > OUBLI:
            a["serveur"].shutdown()
            del apercus[nom]
            journal(f"Aperçu « {nom} » fermé (pas utilisé depuis 3 h).")


def relance():
    """Toutes les minutes : sauvegarde si la dernière date d'une heure (ou réessaie toutes les 5 min après un échec). Ferme les aperçus oubliés."""
    while True:
        time.sleep(60)
        sauver()
        fermer_apercus_oublies()


def destinataires():
    """À qui Lucas a écrit (champ « a » des messages en attente dans la boîte), pour n'afficher « Max travaille » que dans ces conversations."""
    pour = []
    for f in BOITE.glob("*.json"):
        try:
            a = json.loads(f.read_text(encoding="utf8")).get("a")
        except Exception:  # noqa: BLE001
            continue
        if isinstance(a, str) and a and a not in pour:
            pour.append(a)
    return pour


def trouver_claude():
    for c in (shutil.which("claude"), Path.home() / ".local/bin/claude", Path.home() / ".claude/local/claude", "/opt/homebrew/bin/claude", "/usr/local/bin/claude"):
        if c and Path(c).exists():
            return str(c)
    sys.exit("Claude Code introuvable. Installe-le : curl -fsSL https://claude.ai/install.sh | bash")


CLAUDE = trouver_claude()


def journal(t):
    print(f"[{datetime.datetime.now():%H:%M:%S}] {t}", flush=True)


def max_travaille():
    """Boucle : dès qu'il y a quelque chose dans la boîte, Max (Claude) s'en occupe."""
    while True:
        reveil.wait()
        reveil.clear()
        while list(BOITE.glob("*.json")):
            etat.update(occupe=True, depuis=time.time(), pour=destinataires())
            journal("Message reçu : Max se met au travail…")
            r = None
            env = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_API_KEY",)}  # jamais de clé API : l'abonnement seulement
            env["GIT_TERMINAL_PROMPT"] = "0"  # git ne doit jamais bloquer en demandant un mot de passe
            try:
                r = subprocess.run([CLAUDE, "-p", CONSIGNE.read_text(encoding="utf8").replace("{declencheur}", "QG local"),
                                    "--model", "sonnet", "--output-format", "text", "--permission-mode", "acceptEdits",
                                    "--allowedTools", OUTILS, "--disallowedTools", INTERDIT],
                                   cwd=RACINE, env=env, capture_output=True, text=True, timeout=3600)
                journal("Max a fini." if r.returncode == 0 else f"Max a eu un problème : {r.stderr.strip()[-400:]}")
                if r.stdout.strip():
                    print(r.stdout.strip()[-1500:], flush=True)
            except Exception as e:  # noqa: BLE001
                journal(f"Impossible de lancer Claude : {e}")
                time.sleep(10)
            subprocess.run(["python3", "outils/qg.py", "construire"], cwd=RACINE, capture_output=True)
            etat.update(occupe=False, dernier=time.time(), pour=[])
            sauver()
            if list(BOITE.glob("*.json")) and (r is None or r.returncode != 0):
                break  # évite une boucle infinie si Claude échoue : on réessaiera au prochain message


def qg(*args):
    return subprocess.run(["python3", "outils/qg.py", *args], cwd=RACINE, capture_output=True, text=True)


def modele_agent(agent):
    """Modèle de la fiche `.claude/agents/<agent>.md` (champ `model:` de l'en-tête) ; sonnet si absent ou illisible."""
    try:
        if not re.fullmatch(r"[a-z0-9_-]+", agent or ""):
            return "sonnet"
        texte = (RACINE / ".claude" / "agents" / f"{agent}.md").read_text(encoding="utf8")
        if texte.startswith("---"):
            entete = texte.split("---", 2)[1]
            m = re.search(r"^model:\s*[\"']?([A-Za-z0-9._\[\]-]+)", entete, re.M)
            if m:
                return m.group(1)
    except Exception:  # noqa: BLE001
        pass
    return "sonnet"


def reprise_apres_coupure():
    """Une fois au démarrage, APRÈS la sauvegarde GitHub (contrat « À ranger + reprise », option B) : les tâches restées « en cours »
    (3 au plus, une par une, état relu avant chacune) sont reprises UNE fois ; la 2e coupure les passe en « raté ». Ne bloque jamais le QG."""
    try:
        sauvegarde_finie.wait(timeout=600)
        liste = json.loads(qg("reprise-liste").stdout or "[]")
        for c in liste:
            etat_t = (qg("reprise-prendre", c["agent"], c["id"]).stdout.strip().splitlines() or [""])[-1]  # relit le journal juste avant
            if etat_t == "raté":
                journal(f"Tâche {c['id']} ({c['agent']}) coupée deux fois : marquée ratée.")
                continue
            if etat_t != "reprendre":
                continue
            journal(f"Reprise de la tâche {c['id']} ({c['agent']})…")
            env = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_API_KEY",)}
            env["GIT_TERMINAL_PROMPT"] = "0"
            consigne = ("La session a été coupée. Relis `git diff`, `git status` et les fichiers de la tâche " + c["id"] +
                        ", continue là où c'est resté sans refaire ce qui est fait. Aucun envoi ni publication sans l'accord de Lucas. "
                        "Ferme la tâche (`--etat fait`) ou, si tu ne peux pas, `--etat bloqué` avec la raison.")
            try:
                r = subprocess.run([CLAUDE, "-p", consigne, "--agent", c["agent"], "--model", modele_agent(c["agent"]), "--output-format", "text",
                                    "--permission-mode", "acceptEdits", "--allowedTools", OUTILS, "--disallowedTools", INTERDIT],
                                   cwd=RACINE, env=env, capture_output=True, text=True, timeout=3600)
                journal(f"Reprise de {c['id']} terminée." if r.returncode == 0 else f"Reprise de {c['id']} : problème {r.stderr.strip()[-300:]}")
            except Exception as e:  # noqa: BLE001
                journal(f"Reprise de {c['id']} impossible : {e}")
        qg("construire")
    except Exception as e:  # noqa: BLE001
        journal(f"Reprise après coupure : {type(e).__name__}")


def envoi_en_attente():
    """Toutes les 20 s : envoie les e-mails validés par Lucas qui attendent (ex. mot de passe rangé depuis, ou validé en ligne)."""
    while True:
        time.sleep(20)
        try:
            if courriers.envoyer_en_attente():
                subprocess.run(["python3", "outils/qg.py", "construire"], cwd=RACINE, capture_output=True)
        except Exception as e:  # noqa: BLE001
            journal(f"Envoi des e-mails : {type(e).__name__}")


def nom_sur(n):
    return re.sub(r"[^\w.-]+", "-", n.strip())[:120] or "fichier"


class QG(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(RACINE), **k)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass

    def repondre(self, code, obj):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if urlparse(self.path).path == "/api/etat":
            maj = RACINE / "entreprise" / "etat.json"
            return self.repondre(200, {"local": True, **etat, "en_attente": len(list(BOITE.glob("*.json"))),
                                       "maj_locale": maj.stat().st_mtime if maj.exists() else None, "sauvegarde": sauvegarde,
                                       "apercus": {n: f"http://localhost:{a['port']}/" for n, a in apercus.items()}})
        return super().do_GET()

    def do_POST(self):
        if not self.client_address[0].startswith("127.") and self.client_address[0] != "::1":
            return self.repondre(403, {"erreur": "local seulement"})
        u = urlparse(self.path)
        corps = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        horo = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H-%M-%S-%f")
        if u.path == "/api/apercu":  # un agent ouvre (ou garde ouvert) un aperçu : python3 outils/apercu.py site
            nom = parse_qs(u.query).get("nom", [""])[0]
            try:
                port = ouvrir_apercu(nom)
            except KeyError:
                return self.repondre(404, {"erreur": f"aperçu inconnu ({', '.join(APERCUS)})"})
            return self.repondre(200, {"lien": f"http://localhost:{port}/"})
        if u.path == "/api/sauver":  # clic de Lucas sur le voyant GitHub
            sauver(force=True)
            return self.repondre(202, {"ok": True})
        if u.path == "/api/boite":
            x = json.loads(corps)
            BOITE.mkdir(parents=True, exist_ok=True)
            (BOITE / f"{horo}.json").write_text(json.dumps(x, ensure_ascii=False, indent=1), encoding="utf8")
            journal(f"Lucas → {x.get('a', '?')} : {x.get('type')} « {str(x.get('texte', ''))[:80]} »")
            reveil.set()
            return self.repondre(201, {"ok": True})
        if u.path == "/api/courrier":  # clic de Lucas sur un e-mail : « valide » (puis envoi) ou « refuse » (avec un petit mot)
            x = json.loads(corps)
            try:
                c = courriers.decider(str(x.get("id", "")), x.get("decision", ""), x.get("mot", ""))
            except (ValueError, OSError, KeyError, json.JSONDecodeError):
                return self.repondre(404, {"erreur": "e-mail inconnu"})
            journal(f"Lucas → e-mail {c['id']} : {c['etat']}")
            if c["etat"] == "valide":
                courriers.envoyer(c["id"])  # seulement ici, après son clic
                c = courriers.lire(c["id"])
            subprocess.run(["python3", "outils/qg.py", "construire"], cwd=RACINE, capture_output=True)
            return self.repondre(200, c)
        if u.path == "/api/fichier":
            if len(corps) > 50e6:
                return self.repondre(413, {"erreur": "trop gros"})
            nom = nom_sur(parse_qs(u.query).get("nom", ["fichier"])[0])
            RECUS.mkdir(parents=True, exist_ok=True)
            chemin = RECUS / f"{datetime.date.today()}-{nom}"
            chemin.write_bytes(corps)
            return self.repondre(201, {"chemin": str(chemin.relative_to(RACINE))})
        return self.repondre(404, {"erreur": "inconnu"})


if __name__ == "__main__":
    os.chdir(RACINE)
    subprocess.run(["python3", "outils/qg.py", "construire"], cwd=RACINE, capture_output=True)
    journal("Mise à jour avec GitHub (ce qui a changé depuis la dernière fois)…")
    sauver(force=True)  # au démarrage : on rattrape tout ce qui a changé en ligne et on sauvegarde le travail du Mac
    threading.Thread(target=max_travaille, daemon=True).start()
    threading.Thread(target=relance, daemon=True).start()
    threading.Thread(target=reprise_apres_coupure, daemon=True).start()
    threading.Thread(target=envoi_en_attente, daemon=True).start()
    if list(BOITE.glob("*.json")):
        reveil.set()
    print(f"\n  QG adsmove en local : http://localhost:{PORT}/qg/\n  Max répond ici en quelques secondes. Laisse cette fenêtre ouverte (Ctrl+C pour arrêter).\n", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), QG).serve_forever()
