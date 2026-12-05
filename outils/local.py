#!/usr/bin/env python3
"""QG en local sur le Mac de Lucas : réponse de Max en quelques secondes.

Lancer depuis le dossier da-preview :  python3 outils/local.py
Puis ouvrir http://localhost:4400/qg/

- Sert le site et le QG (comme GitHub Pages, mais sans cache).
- Le QG y dépose les messages de Lucas directement dans entreprise/boite/ (pas besoin de clé GitHub).
- Dès qu'un message arrive, il est versé dans le journal (il ne peut plus disparaître) et Claude Code est lancé
  (`claude -p`, abonnement Claude Max de Lucas) avec outils/consigne-max.md. Max ne fait que décider et confier (`qg.py confier`) :
  il est libre dès qu'il a confié. Un seul Max à la fois : ce que Lucas écrit pendant ce temps est lu dès qu'il revient.
- Le travail lui-même : chaque agent a sa pile de tâches « en attente » et les fait UNE PAR UNE (`claude -p --agent <nom>`) ;
  des agents différents travaillent en même temps seulement sur des chantiers différents (zone). À chaque fin de tâche, Max est réveillé pour la suite éventuelle.
- Le code du QG (qg/) est servi depuis une copie : ce qu'un agent modifie n'arrive chez Lucas que lorsqu'il clique sur l'icône
  « nouvelle version » (tout d'un coup, une fois le travail fini). Si la nouvelle version ne démarre pas, retour à l'ancienne.
- GitHub (règle de Lucas, 2026-12-04) : lancer.sh prend la version de GitHub au lancement ; ensuite rien ne part tout seul,
  seulement au clic de Lucas sur le voyant « GitHub » (outils/publier.sh, la version du Mac gagne). Plus de sauvegarde automatique.
"""
import datetime, hashlib, json, os, re, shutil, subprocess, sys, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import courriers  # e-mails à valider ; l'envoi n'a lieu qu'ici, sur le Mac de Lucas
import qg as journal_qg  # le journal (verser, réserver, traiter) : mêmes fonctions que `python3 outils/qg.py`

RACINE = Path(__file__).resolve().parent.parent
FICHIER = Path(__file__).resolve()


def hacher(f):
    try:
        return hashlib.sha1(Path(f).read_bytes()).hexdigest()
    except OSError:
        return None


# Empreinte du code chargé en mémoire (ce fichier + les modules d'outils/ importés : qg.py, courriers.py…).
# Piège du 2026-12-04 : la sauvegarde de démarrage avait changé ce fichier APRÈS son lancement ; le processus gardait l'ancien code
# (sans les piles) et les tâches « en attente » ne partaient jamais. Voir relancer_si_besoin().
EMPREINTE = {str(f): hacher(f) for f in sorted({FICHIER} | {Path(m.__file__).resolve() for m in list(sys.modules.values())
                                                             if getattr(m, "__file__", None) and Path(m.__file__).resolve().parent == FICHIER.parent})}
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
SANS_SAUVEGARDE = bool(os.environ.get("QG_SANS_SAUVEGARDE"))  # tests seulement : jamais de publier.sh
sauvegarde_finie = threading.Event()  # levé quand la sauvegarde de démarrage est terminée (réussie ou non)


def sauver(force=False):
    """Sauvegarde sur GitHub si la dernière date de plus d'une heure (ou si Lucas clique). Ne bloque jamais le QG."""
    if sauvegarde["en_cours"] or SANS_SAUVEGARDE:
        if SANS_SAUVEGARDE:
            sauvegarde_finie.set()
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
                sauvegarde.update(derniere=time.time(), erreur=None, a_envoyer=False)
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


def ouvrir_apercu(nom, port=None):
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

    port = port or 4401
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


def a_envoyer():
    """Le Mac a-t-il du VRAI travail que GitHub n'a pas ? On compare le contenu des fichiers avec GitHub, sans compter
    entreprise/etat.json (refabriqué à chaque lancement : il diffère toujours, ce n'est pas du travail)."""
    try:
        g = lambda *x: subprocess.run(["git", *x], cwd=RACINE, capture_output=True, text=True, timeout=20)
        if g("rev-parse", "--verify", "-q", "origin/main").returncode != 0:
            return False
        differe = g("diff", "--quiet", "origin/main", "--", ".", ":(exclude)entreprise/etat.json").returncode == 1
        nouveaux = any(l.startswith("??") and "entreprise/boite/" not in l for l in g("status", "--porcelain", "--untracked-files=normal").stdout.splitlines())
        return differe or nouveaux
    except Exception:  # noqa: BLE001
        return False


def relance():
    """Toutes les minutes : regarde s'il y a du travail du Mac pas encore envoyé sur GitHub (pour le voyant) et ferme les aperçus oubliés.
    Rien n'est envoyé tout seul : c'est le clic de Lucas sur le voyant qui envoie."""
    while True:
        if not sauvegarde["en_cours"]:
            sauvegarde["a_envoyer"] = a_envoyer()
        time.sleep(60)
        fermer_apercus_oublies()


def trouver_claude():
    for c in (shutil.which("claude"), Path.home() / ".local/bin/claude", Path.home() / ".claude/local/claude", "/opt/homebrew/bin/claude", "/usr/local/bin/claude"):
        if c and Path(c).exists():
            return str(c)
    sys.exit("Claude Code introuvable. Installe-le : curl -fsSL https://claude.ai/install.sh | bash")


CLAUDE = trouver_claude()


def journal(t):
    print(f"[{datetime.datetime.now():%H:%M:%S}] {t}", flush=True)


MAX_EN_MEME_TEMPS = 1  # un seul Max (Lucas, 2026-12-04) : court, il confie ; ce qui arrive pendant qu'il parle au duo, il le lit en revenant
STATUT_MAX = RACINE / "entreprise" / ".statut-max"  # écrit par `qg.py statut "parle avec le pôle X"`
maxs = {}  # identifiant → {"depuis", "pour"} : les Max (Claude) qui tournent en ce moment
verrou_maxs = threading.Lock()
panne = {"oui": False}  # un Max a échoué : on ne relance pas en boucle, on réessaie au prochain message de Lucas


def construire():
    subprocess.run(["python3", "outils/qg.py", "construire"], cwd=RACINE, capture_output=True)


def maj_etat():
    etat.update(occupe=bool(maxs), depuis=min((m["depuis"] for m in maxs.values()), default=None),
                pour=sorted({a for m in maxs.values() for a in m["pour"]}))


def distribuer():
    """S'il y a du nouveau de Lucas que personne n'a pris et une place libre : un Max de plus s'en occupe."""
    with verrou_maxs:
        if len(maxs) >= MAX_EN_MEME_TEMPS or panne["oui"]:
            return
        prise = f"{time.time_ns():x}"
        pris = journal_qg.prendre(prise)
        if not pris:
            return
        maxs[prise] = {"depuis": time.time(), "pour": sorted({x["a"] for x in pris if isinstance(x.get("a"), str) and x["a"]})}
        maj_etat()
    threading.Thread(target=un_max, args=(prise,), daemon=True).start()


def un_max(prise):
    """Un Max (Claude) s'occupe des messages réservés sous `prise`, puis laisse la place."""
    journal("Message reçu : Max se met au travail…")
    STATUT_MAX.unlink(missing_ok=True)
    ok = False
    env = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_API_KEY",)}  # jamais de clé API : l'abonnement seulement
    env["GIT_TERMINAL_PROMPT"] = "0"  # git ne doit jamais bloquer en demandant un mot de passe
    env["QG_PRISE"] = prise  # `qg.py boite` et `qg.py traite` ne touchent que les messages de ce Max
    try:
        r = subprocess.run([CLAUDE, "-p", CONSIGNE.read_text(encoding="utf8").replace("{declencheur}", "QG local"),
                            "--model", "sonnet", "--output-format", "text", "--permission-mode", "acceptEdits",
                            "--allowedTools", OUTILS, "--disallowedTools", INTERDIT],
                           cwd=RACINE, env=env, capture_output=True, text=True, timeout=3600)
        ok = r.returncode == 0
        journal("Max a fini." if ok else f"Max a eu un problème : {r.stderr.strip()[-400:]}")
        if r.stdout.strip():
            print(r.stdout.strip()[-1500:], flush=True)
    except Exception as e:  # noqa: BLE001
        journal(f"Impossible de lancer Claude : {e}")
    try:
        if ok:
            journal_qg.traite(prise, reconstruire=False)  # au cas où Max aurait oublié `qg.py traite`
        else:
            journal_qg.liberer(prise)  # les messages restent « Envoyé » : repris au prochain message de Lucas ou au prochain lancement
            panne["oui"] = True
        construire()
    except Exception as e:  # noqa: BLE001
        journal(f"Journal : {type(e).__name__} {e}")
    STATUT_MAX.unlink(missing_ok=True)
    with verrou_maxs:
        maxs.pop(prise, None)
        maj_etat()
        etat["dernier"] = time.time()
    distribuer()  # ce qui est arrivé pendant que toutes les places étaient prises


# ---------- Piles de tâches : chaque agent fait SES tâches une par une ; des agents différents travaillent en même temps ----------
AGENTS_EN_MEME_TEMPS = 4
travailleurs = {}  # agent → id de la tâche qu'il fait en ce moment
repos = {}  # agent → heure avant laquelle on ne le relance pas (après un échec de lancement : pas de boucle)
reprise_finie = threading.Event()
reprise_en_cours = threading.Event()  # la reprise du démarrage tourne : les piles attendent, c'est normal (pas d'alerte)
reprise_fin = {"heure": 0.0}  # quand le départ des piles a été donné : l'attente d'une tâche ne compte qu'à partir de là


def parcourir_piles(maintenant=None):
    """LA règle de départ, partagée par servir_piles et alerte_pile_gelee (à appeler sous verrou_maxs) : les tâches en attente, plus
    anciennes d'abord, avec (tache, agent, zones, libre, valide). libre = son tour est venu (agent libre, tête de sa pile, chantier
    pas pris ni réservé par une tâche plus ancienne, place libre, pas au repos) ; valide = l'agent existe. Une tâche qui attend
    garde son chantier réservé. L'appelant peut remplir `travailleurs` entre deux tâches : la suite en tient compte."""
    t0 = maintenant or time.time()
    piles = journal_qg.file_attente()
    premieres = {a: L[0]["id"] for a, L in piles.items()}
    prises = {z for x in travailleurs.values() for z in x["zones"]}
    for t in sorted((t for L in piles.values() for t in L), key=lambda t: t["debut"]):
        agent, zones = t["de"], journal_qg.zones_de(t)
        libre = (agent not in travailleurs and premieres.get(agent) == t["id"] and not (zones & prises)
                 and len(travailleurs) < AGENTS_EN_MEME_TEMPS and t0 >= repos.get(agent, 0))
        valide = bool(re.fullmatch(r"[a-z0-9_-]+", agent or "")) and (RACINE / ".claude" / "agents" / f"{agent}.md").exists()
        prises |= zones  # lancée ou en attente : personne d'autre ne passe devant sur ce chantier
        yield t, agent, zones, libre, valide


def servir_piles():
    """Lance les tâches « en attente » qui peuvent partir : l'agent est libre ET personne ne travaille sur le même chantier (zone).
    Les plus anciennes d'abord ; une tâche qui attend garde son chantier réservé : l'un passe, puis l'autre."""
    if not reprise_finie.is_set():
        return
    with verrou_maxs:
        for t, agent, zones, libre, valide in parcourir_piles():
            if libre and valide:
                travailleurs[agent] = {"id": t["id"], "zones": zones}
                threading.Thread(target=un_agent, args=(agent, t), daemon=True).start()


def un_agent(agent, t):
    """L'agent fait UNE tâche de sa pile et la ferme. À la fin, Max est réveillé pour la suite éventuelle ; la veille lance la tâche suivante."""
    try:
        if True:
            ident, titre = t["id"], t.get("texte", "")
            journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "tache", "de": agent, "id": ident, "etat": "en cours", "texte": titre})
            construire()
            journal(f"{agent} commence « {ident} » (chantier : {', '.join(sorted(journal_qg.zones_de(t)))}).")
            env = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_API_KEY", "QG_PRISE")}
            env["GIT_TERMINAL_PROMPT"] = "0"
            consigne = (f"Tu es lancé par le QG pour la tâche « {ident} » ({titre}). Elle est déjà ouverte « en cours » à ton nom : ne la rouvre pas.\n"
                        f"Consigne de Max :\n{t.get('consigne') or titre}\n\n"
                        "Relis ton cerveau avant, enrichis-le après. À la fin : UN seul message à Lucas avec le résultat "
                        f"(`python3 outils/qg.py ajouter --type message --de {agent} --a lucas --texte …`), puis ferme la tâche "
                        f"(`python3 outils/qg.py ajouter --type tache --de {agent} --id {ident} --etat fait --texte …`), ou `--etat bloqué --pourquoi …` si tu ne peux pas. "
                        "Besoin d'un autre agent, d'une relecture ou d'un modèle plus fort : écris-le à Max (`--a max`) et ferme ta tâche, Max fera suivre. "
                        "Ne lance pas outils/publier.sh. Aucun envoi ni publication sans l'accord de Lucas.")
            code = None
            try:
                r = subprocess.run([CLAUDE, "-p", consigne, "--agent", agent, "--model", t.get("modele") or modele_agent(agent), "--output-format", "text",
                                    "--permission-mode", "acceptEdits", "--allowedTools", OUTILS, "--disallowedTools", INTERDIT],
                                   cwd=RACINE, env=env, capture_output=True, text=True, timeout=3600)
                code = r.returncode
                journal(f"{agent} a fini « {ident} »." if code == 0 else f"{agent} · « {ident} » : problème {r.stderr.strip()[-300:]}")
            except Exception as e:  # noqa: BLE001
                journal(f"{agent} · « {ident} » impossible à lancer : {e}")
            fin = journal_qg.etat_tache(agent, ident)
            if fin == "en cours":  # l'agent n'a pas fermé sa tâche lui-même
                fin = "fait" if code == 0 else "bloqué"
                ligne = {"date": journal_qg.maintenant(), "type": "tache", "de": agent, "id": ident, "etat": fin, "texte": titre}
                if fin == "bloqué":
                    ligne["pourquoi"] = "la session de l'agent s'est arrêtée avant la fin"
                journal_qg.ecrire(ligne)
            journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "message", "de": "qg", "a": "max", "a_traiter": True,
                               "texte": f"Fin de tâche : {agent} · « {ident} » · état : {fin}. Regarde s'il faut une suite (relecture, autre agent, "
                                        "montée de modèle demandée, blocage à remonter au duo). Sinon ne fais rien et n'écris pas à Lucas."})
            construire()
            panne["oui"] = False
            distribuer()
            if code != 0:  # sans doute une limite d'usage ou une coupure : on laisse 10 min avant de prendre la suivante
                repos[agent] = time.time() + 600
    except Exception as e:  # noqa: BLE001
        journal(f"Pile de {agent} : {type(e).__name__} {e}")
        repos[agent] = time.time() + 600
    finally:
        with verrou_maxs:
            travailleurs.pop(agent, None)


requetes = {"n": 0}  # requêtes POST et envois d'e-mails en cours : jamais de relance au milieu
verrou_requetes = threading.Lock()
relance_ratee = {"empreinte": None}  # nouveau code qui ne démarre pas : on garde l'ancien et on ne réessaie pas le même


class Occupe:
    def __enter__(self):
        with verrou_requetes:
            requetes["n"] += 1

    def __exit__(self, *a):
        with verrou_requetes:
            requetes["n"] -= 1


def relancer_si_besoin():
    """Le code (ce fichier, qg.py, courriers.py…) a changé sur le disque (sauvegarde GitHub ou travail de la Technique) : le processus
    se relance lui-même (os.execve, même terminal), SEULEMENT quand personne ne travaille (aucun Max, aucun agent, aucune sauvegarde,
    aucune requête). Le nouveau code est d'abord essayé à part : s'il ne démarre pas, on garde l'ancien et la Technique est prévenue."""
    e = {f: hacher(f) for f in EMPREINTE}
    if e == EMPREINTE or e == relance_ratee["empreinte"]:
        return
    if maxs or travailleurs or not reprise_finie.is_set() or sauvegarde["en_cours"]:
        return
    essai = subprocess.run([sys.executable, str(FICHIER)], cwd=RACINE, env={**os.environ, "QG_ESSAI": "1"},
                           capture_output=True, text=True, timeout=120)
    if essai.returncode != 0:
        relance_ratee["empreinte"] = e
        journal(f"Le nouveau code du QG local ne démarre pas : on garde l'ancien. {essai.stderr.strip()[-300:]}")
        journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "message", "de": "qg", "a": "axel", "a_traiter": True,
                           "texte": "Le nouveau code du QG local (outils/) ne démarre pas : le QG continue avec l'ancien. "
                                    f"À réparer. Erreur : {essai.stderr.strip()[-300:]}"})
        construire()
        distribuer()
        return
    if not verrou.acquire(blocking=False):  # une sauvegarde démarre
        return
    try:
        with verrou_maxs, verrou_requetes:  # plus personne ne peut démarrer (Max, agent, requête) jusqu'à la relance
            if maxs or travailleurs or requetes["n"] or sauvegarde["en_cours"]:
                return
            journal("Le code a changé : le QG local se relance avec la nouvelle version (rien n'est perdu).")
            env = {**os.environ, "QG_RELANCE": "1", "QG_APERCUS": json.dumps({n: a["port"] for n, a in apercus.items()}),
                   "QG_REFUSEE": qg_refusee["version"] or ""}
            sys.stdout.flush()
            sys.stderr.flush()
            os.execve(sys.executable, [sys.executable, str(FICHIER)], env)
    finally:
        verrou.release()


GELEE = 5 * 60  # une tâche en attente depuis 5 min alors que son agent et son chantier sont libres : les piles sont sans doute gelées
gelees_signalees = set()  # (agent, id) déjà signalés : une seule alerte par tâche


def alerte_pile_gelee(maintenant=None):
    """Garde-fou (2026-12-05 : après une relance, les piles ne partaient plus et Lucas a cru que les agents ne travaillaient pas) :
    une tâche dont le tour est venu (même règle que servir_piles : parcourir_piles) mais qui attend depuis plus de 5 min
    → une ligne dans le terminal + un message à Axel (une seule fois par tâche). Muette pendant la reprise du démarrage
    (attente normale) ; l'attente se compte depuis le départ des piles. Rend la liste des tâches signalées."""
    t = maintenant or time.time()
    if reprise_en_cours.is_set() and not reprise_finie.is_set():
        return []
    with verrou_maxs:
        a_voir = [(x, agent, valide) for x, agent, _z, libre, valide in parcourir_piles(t) if libre]
    signalees = []
    for tache, agent, valide in a_voir:
        cle = (agent, tache["id"])
        if cle in gelees_signalees:
            continue
        try:
            debut = datetime.datetime.fromisoformat(tache.get("debut", "")).timestamp()
        except (TypeError, ValueError):
            continue
        if t - max(debut, reprise_fin["heure"]) < GELEE:
            continue
        gelees_signalees.add(cle)
        signalees.append(cle)
        pourquoi = ("départ des tâches jamais donné : reprise non finie" if not reprise_finie.is_set()
                    else f"agent « {agent} » inconnu (pas de fiche)" if not valide else "raison inconnue")
        journal(f"ATTENTION : « {tache['id']} » ({agent}) attend depuis plus de 5 min alors que tout est libre ({pourquoi}).")
        journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "message", "de": "qg", "a": "axel", "a_traiter": True,
                           "texte": f"La tâche « {tache['id']} » de {agent} attend depuis plus de 5 min alors que l'agent et son chantier "
                                    f"sont libres : les piles du QG local semblent gelées ({pourquoi}). À vérifier."})
    if signalees:
        construire()
    return signalees


def veille_piles():
    """Toutes les 3 s : le code a-t-il changé (relance si tout le monde est libre) ? Y a-t-il une tâche en attente pour un agent libre ?"""
    while True:
        time.sleep(3)
        try:
            relancer_si_besoin()
        except Exception as e:  # noqa: BLE001
            journal(f"Relance : {type(e).__name__} {e}")
        try:
            servir_piles()
        except Exception as e:  # noqa: BLE001
            journal(f"Piles : {type(e).__name__} {e}")
        try:
            alerte_pile_gelee()
        except Exception as e:  # noqa: BLE001
            journal(f"Alerte piles : {type(e).__name__} {e}")


# ---------- Le code du QG servi à Lucas : une copie, remplacée seulement quand il clique (tout d'un coup, travail fini) ----------
QG_VRAI, QG_SERVI, QG_AVANT = RACINE / "qg", RACINE / "entreprise" / ".qg-servi", RACINE / "entreprise" / ".qg-avant"
CALME = 30  # secondes sans modification de qg/ avant de proposer la nouvelle version
TECHNIQUE = {"axel", "leo", "sam", "malo"}  # ceux qui modifient le QG
qg_refusee = {"version": None}  # version qui n'a pas démarré chez Lucas (écran noir) : on ne la repropose pas


def copier_qg():
    """Copie qg/ vers la copie servie ; l'ancienne copie est gardée pour pouvoir revenir en arrière."""
    tmp = QG_SERVI.with_name(".qg-tmp")
    shutil.rmtree(tmp, ignore_errors=True)
    shutil.copytree(QG_VRAI, tmp)
    shutil.rmtree(QG_AVANT, ignore_errors=True)
    if QG_SERVI.exists():
        QG_SERVI.rename(QG_AVANT)
    tmp.rename(QG_SERVI)


ACTIF = 30 * 60  # une tâche « en cours » sans aucune ligne de son agent au journal depuis 30 min ne bloque plus la nouvelle version


def technique_au_travail(maintenant=None):
    """Un agent Technique est-il vraiment en train de travailler ? = une tâche « en cours » (dernier état de chaque tâche) dont l'agent
    a écrit au journal depuis moins de 30 min. Les tâches « en attente » ne comptent pas (personne n'écrit dedans) ; une tâche
    « en cours » oubliée ne bloque plus l'icône de nouvelle version (2026-12-04 : Lucas restait sur l'ancienne version)."""
    dernier, vu = {}, {}
    for x in journal_qg.lire_journal()[0]:
        qui = x.get("de")
        if qui not in TECHNIQUE:
            continue
        try:
            quand = datetime.datetime.fromisoformat(x.get("date", "")).timestamp()
        except (TypeError, ValueError):
            quand = None
        if quand is not None:
            vu[qui] = max(vu.get(qui, 0), quand)
        if x.get("type") == "tache":
            dernier[(qui, x.get("id"))] = x.get("etat")
    t = maintenant or time.time()
    return any(e == "en cours" and t - vu.get(qui, 0) < ACTIF for (qui, _), e in dernier.items())


def etat_qg():
    """{servie, prete} : `prete` = une nouvelle version FINIE attend le clic de Lucas (jamais pendant qu'un agent écrit dedans)."""
    servie, vraie = journal_qg.version_qg(QG_SERVI), journal_qg.version_qg(QG_VRAI)
    prete = False
    if vraie != servie and vraie != qg_refusee["version"]:
        fichiers = [f for m in ("*.js", "*.css", "*.html") for f in QG_VRAI.glob(m)]
        calme = time.time() - max((f.stat().st_mtime for f in fichiers), default=0) > CALME
        prete = calme and (not technique_au_travail() or not (maxs or travailleurs))
    return {"servie": servie, "prete": prete}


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
    finally:
        reprise_fin["heure"] = time.time()
        reprise_finie.set()  # les piles ne démarrent qu'après : jamais deux fois le même agent en même temps
        reprise_en_cours.clear()


def envoi_en_attente():
    """Toutes les 20 s : envoie les e-mails validés par Lucas qui attendent (ex. mot de passe rangé depuis, ou validé en ligne)."""
    while True:
        time.sleep(20)
        try:
            with Occupe():
                if courriers.envoyer_en_attente():
                    construire()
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

    def translate_path(self, path):
        """/qg/… vient de la copie servie (voir copier_qg) : le travail en cours d'un agent n'arrive jamais à moitié chez Lucas."""
        p = Path(super().translate_path(path))
        try:
            return str(QG_SERVI / p.relative_to(QG_VRAI))
        except ValueError:
            return str(p)

    def do_GET(self):
        if urlparse(self.path).path == "/entreprise/etat.json":  # + les e-mails, gardés sur le Mac (jamais dans le fichier publié)
            try:
                e = json.loads((RACINE / "entreprise" / "etat.json").read_text(encoding="utf8"))
                e["courriers"] = courriers.tous()
            except (OSError, json.JSONDecodeError):
                return super().do_GET()
            b = json.dumps(e, ensure_ascii=False).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)
            return None
        if urlparse(self.path).path == "/api/etat":
            maj = RACINE / "entreprise" / "etat.json"
            return self.repondre(200, {"local": True, **etat, "en_attente": len(list(BOITE.glob("*.json"))), "qg": etat_qg(),
                                       "statut": (STATUT_MAX.read_text(encoding="utf8").strip() if maxs and STATUT_MAX.exists() else None),
                                       "maj_locale": maj.stat().st_mtime if maj.exists() else None, "sauvegarde": sauvegarde,
                                       "apercus": {n: f"http://localhost:{a['port']}/" for n, a in apercus.items()}})
        return super().do_GET()

    def do_POST(self):
        with Occupe():
            return self.poster()

    def poster(self):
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
            journal_qg.verser()  # tout de suite dans le journal : le message survit à un rechargement, même si Max est occupé
            construire()
            panne["oui"] = False
            distribuer()
            return self.repondre(201, {"ok": True})
        if u.path == "/api/appliquer":  # clic de Lucas sur l'icône « nouvelle version » : tout le nouveau code d'un coup
            copier_qg()
            journal("Nouvelle version du QG appliquée.")
            return self.repondre(200, {"ok": True, **etat_qg()})
        if u.path == "/api/revenir":  # la nouvelle version n'a pas démarré chez Lucas : on remet l'ancienne et on prévient la Technique
            if not QG_AVANT.exists():
                return self.repondre(409, {"erreur": "pas d'ancienne version"})
            qg_refusee["version"] = journal_qg.version_qg(QG_VRAI)
            shutil.rmtree(QG_SERVI, ignore_errors=True)
            QG_AVANT.rename(QG_SERVI)
            journal("La nouvelle version du QG ne démarrait pas : retour à l'ancienne.")
            journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "message", "de": "qg", "a": "axel", "a_traiter": True,
                               "texte": "La nouvelle version du QG ne démarre pas chez Lucas (écran noir après « appliquer ») : "
                                        "retour automatique à l'ancienne. À réparer, puis il pourra l'appliquer à nouveau."})
            construire()
            distribuer()
            return self.repondre(200, {"ok": True})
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
            construire()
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
    if os.environ.get("QG_ESSAI"):  # relancer_si_besoin() vérifie que le nouveau code se charge, sans rien lancer
        sys.exit(0)
    os.chdir(RACINE)
    relancee = bool(os.environ.pop("QG_RELANCE", None))  # relance après un changement de code : Lucas a déjà le QG ouvert
    deja_a_jour = bool(os.environ.pop("QG_DEJA_A_JOUR", None))  # lancer.sh vient de faire la mise à jour avec GitHub
    if relancee:
        qg_refusee["version"] = os.environ.pop("QG_REFUSEE", "") or None
        for nom, port in json.loads(os.environ.pop("QG_APERCUS", "") or "{}").items():  # les aperçus ouverts restent au même lien
            try:
                ouvrir_apercu(nom, port)
            except Exception as e:  # noqa: BLE001
                journal(f"Aperçu « {nom} » non rouvert : {e}")
    else:
        copier_qg()  # (re)lancer le QG = partir de la dernière version du code (pas à la relance : c'est Lucas qui clique)
        shutil.rmtree(QG_AVANT, ignore_errors=True)
    journal_qg.verser()
    journal_qg.liberer()  # ce qu'un Max avait réservé avant une coupure redevient à prendre
    construire()
    sauvegarde_finie.set()  # le rattrapage de GitHub est fait par lancer.sh AVANT ce programme ; rien ne part tout seul ensuite
    threading.Thread(target=relance, daemon=True).start()
    if not relancee:
        # la sauvegarde de démarrage rattrape GitHub : une fois finie, on sert tout de suite le code du QG rattrapé (Lucas vient de lancer)
        threading.Thread(target=lambda: (sauvegarde_finie.wait(timeout=600), copier_qg()), daemon=True).start()
        reprise_en_cours.set()  # posé avant le départ du fil : la veille ne voit jamais un « trou » entre les deux
        threading.Thread(target=reprise_apres_coupure, daemon=True).start()
    else:
        # 2026-12-05 : sans ça, après une relance (os.execve) les piles ne partaient plus jamais (servir_piles attend reprise_finie).
        # Pas de reprise ici : la relance n'a lieu que quand personne ne travaille, il n'y a rien à reprendre.
        reprise_fin["heure"] = time.time()
        reprise_finie.set()
    threading.Thread(target=veille_piles, daemon=True).start()
    threading.Thread(target=envoi_en_attente, daemon=True).start()
    distribuer()
    if not relancee:
        print(f"\n  QG adsmove en local : http://localhost:{PORT}/qg/\n  Max répond ici en quelques secondes. Laisse cette fenêtre ouverte (Ctrl+C pour arrêter).\n", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), QG).serve_forever()
