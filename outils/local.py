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
import datetime, hashlib, hmac, json, os, re, secrets, shutil, subprocess, sys, tempfile, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import courriers  # e-mails à valider ; l'envoi n'a lieu qu'ici, sur le Mac de Lucas
import releve  # messagerie : relève de la Réception en lecture seule, copie sur le Mac seulement (plan messagerie §7)
import envoi  # messagerie étape 4 : brouillons, envoi au clic de Lucas, copie dans Envoyés (aucune limite par jour)
import redaction  # refonte E-mails (contrat v2) : préparation par un agent sans outil, discussion, versions, envoi depuis l'adresse imposée
import prospection  # onglet Prospection (contrat 2026-12-06) : fiches privées, recherche web contrôlée, « Préparer l'e-mail »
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


def hote_refuse(h):
    """Contrôle d'hôte, en tout début de GET, HEAD et POST (QG et aperçus) : contre le « rebinding » (un nom de domaine piégé
    qui pointe vers le Mac, puis lit nos pages). Seuls localhost:<port> et 127.0.0.1:<port> passent, avec le port réellement
    utilisé. Sinon : 403 sans contenu, et on répond True (relecture de Léo, 2026-12-05)."""
    port = h.server.server_address[1]
    if h.headers.get("Host", "") in (f"localhost:{port}", f"127.0.0.1:{port}"):
        return False
    h.close_connection = True  # le corps d'un POST refusé n'est pas lu : on ferme la connexion
    h.send_response(403)
    h.send_header("Content-Length", "0")
    h.end_headers()
    return True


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

        def do_GET(self):
            return None if hote_refuse(self) else super().do_GET()

        def do_HEAD(self):
            return None if hote_refuse(self) else super().do_HEAD()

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


# ---------- Mac éveillé pendant le travail (oui de Lucas à q-mac-eveille, 2026-12-05) ----------
# Un seul garde partagé : de 0 à 1 travail (Max, agent, reprise) on lance `caffeinate -i -w <PID du QG>`, retour à 0 on l'arrête.
# -i = pas de veille par inactivité ; JAMAIS -d (écran) ni -s (secteur) : l'écran s'éteint et la batterie reste gérée comme d'habitude.
# -w : si le QG s'arrête (Ctrl+C, VS Code fermé, plantage), caffeinate s'arrête tout seul. Capot fermé : le Mac dort quand même.
# Rien sans caffeinate (cloud, Linux) ni avec QG_ESSAI.
CAFFEINATE = shutil.which("caffeinate") or ("/usr/bin/caffeinate" if Path("/usr/bin/caffeinate").exists() else None)
eveil = {"n": 0, "proc": None}
verrou_eveil = threading.Lock()


def _arreter_caffeinate():  # à appeler sous verrou_eveil
    p, eveil["proc"] = eveil["proc"], None
    if p and p.poll() is None:
        p.terminate()
        try:
            p.wait(timeout=5)
        except subprocess.TimeoutExpired:
            p.kill()


class Eveille:
    """`with Eveille():` autour de chaque lancement de claude -p. Sortie garantie (with = try/finally), même si la tâche plante."""

    def __enter__(self):
        with verrou_eveil:
            eveil["n"] += 1
            if CAFFEINATE and not os.environ.get("QG_ESSAI") and (eveil["proc"] is None or eveil["proc"].poll() is not None):
                try:  # 0 → 1, ou caffeinate tué de l'extérieur pendant le travail : on le (re)lance
                    eveil["proc"] = subprocess.Popen([CAFFEINATE, "-i", "-w", str(os.getpid())], stdin=subprocess.DEVNULL,
                                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                except OSError as e:
                    eveil["proc"] = None
                    print(f"Mac éveillé : caffeinate impossible ({e}), on continue sans.", flush=True)

    def __exit__(self, *a):
        with verrou_eveil:
            eveil["n"] = max(0, eveil["n"] - 1)
            if eveil["n"] == 0:
                _arreter_caffeinate()


def journal(t):
    print(f"[{datetime.datetime.now():%H:%M:%S}] {t}", flush=True)


# ---------- Limite de l'abonnement Claude (Lucas, 2026-12-05 : « quand plus de token, avertissement de quand ça revient ») ----------
# Textes réels relevés sur le Mac (sessions de ~/.claude/projects, champ error = rate_limit), jamais devinés :
#   « You've hit your 5-hour limit · resets 11:40am (Europe/Brussels) · out of usage credits »
#   « You've hit your session limit · resets 9:30pm (Europe/Brussels) »   « … · resets 11am (Europe/Brussels) »
#   « You've hit your weekly limit · resets Nov 10 at 10am (Europe/Brussels) »
# Autre format reconnu comme limite mais sans heure lisible → heure inconnue : on réessaie toutes les 30 min (SANS_HEURE).
# Pas une limite de l'abonnement (seul le modèle demandé est touché, les autres marchent) : « Fable 5 requires usage credits… »,
# « You're out of usage credits. Switch to another model… » → la tâche est bloquée avec la raison, rien n'est mis en pause.
# Prévenir AVANT la limite : non. Aucun moyen documenté de lire l'usage restant depuis `claude -p` (seulement /usage, à l'écran) ;
# pas de clé API ni de point d'accès non documenté (règle de Lucas) → on ne le fait pas.
LIMITE = RACINE / "entreprise" / ".limite.json"  # gardée sur le Mac (non versionnée) : survit à une relance du QG
SANS_HEURE = 30 * 60
MARGE = 60  # on repart une minute après l'heure annoncée
DEJA_PASSEE = 3600  # heure sans date déjà passée depuis moins de ça : pas « demain », juste un peu de retard
REESSAI = 5 * 60  # … alors on réessaie quelques minutes plus tard
RE_LIMITE = re.compile(r"You['’]ve hit your [\w -]{0,20}?limit")
RE_MODELE = re.compile(r"requires usage credits|You['’]re out of usage credits\. Switch to another model")
RE_RETOUR = re.compile(r"resets (?:(?P<mois>[A-Z][a-z]{2}) (?P<jour>\d{1,2}) at )?(?P<h>\d{1,2})(?::(?P<m>\d{2}))?\s?(?P<ap>am|pm)"
                       r"(?: \((?P<tz>[A-Za-z_]+(?:/[A-Za-z_+-]+)+)\))?", re.I)
MOIS = {m: i for i, m in enumerate(("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"), 1)}
limite = {"jusqua": None, "vu": None, "annonce": None, "fin": None}  # heures (secondes) ; vu = None : pas de limite en ce moment
verrou_limite = threading.Lock()


def heure_retour(texte, vu):
    """Heure de retour (secondes) lue dans le message de limite, ou None si absente ou illisible (jamais devinée)."""
    m = RE_RETOUR.search(texte or "")
    if not m:
        return None
    try:
        from zoneinfo import ZoneInfo
        tz = ZoneInfo(m["tz"]) if m["tz"] else datetime.datetime.now().astimezone().tzinfo
        ici = datetime.datetime.fromtimestamp(vu, tz)
        h, mi = int(m["h"]) % 12 + (12 if m["ap"].lower() == "pm" else 0), int(m["m"] or 0)
        if m["mois"]:
            mois = MOIS[m["mois"].lower()]
            d = datetime.datetime(ici.year, mois, int(m["jour"]), h, mi, tzinfo=tz)
            if d < ici - datetime.timedelta(days=1):  # « Jan 2 » vu fin décembre : l'année suivante
                d = d.replace(year=ici.year + 1)
            elif ici - d >= datetime.timedelta(seconds=DEJA_PASSEE):  # date passée depuis plus d'1 h : illisible, on ne devine pas
                return None
        else:
            d = ici.replace(hour=h, minute=mi, second=0, microsecond=0)
            if d - ici > datetime.timedelta(seconds=86400 - DEJA_PASSEE):  # « resets 11:50pm » lu à 00:10 : c'était hier soir, passée de peu
                d -= datetime.timedelta(days=1)
            elif ici - d >= datetime.timedelta(seconds=DEJA_PASSEE):  # passée depuis 1 h ou plus : c'est demain
                d += datetime.timedelta(days=1)
            # passée depuis moins d'1 h (« resets 12:40pm » lu à 12:40:20, heure arrondie à la minute) : on la rend telle quelle,
            # noter_limite en fait un nouvel essai dans REESSAI, sans réannoncer (Léo, relecture 12-05 ; Axel a tranché)
        return d.timestamp()
    except Exception:  # noqa: BLE001 (fuseau inconnu, date impossible…)
        return None


def lire_sortie(*textes):
    """Ce que dit la FIN de la sortie normale et de la sortie d'erreur d'un lancement qui a échoué :
    ("limite", heure ou None) | ("modele", texte) | (None, None). Seule la fin compte : un agent peut citer ces phrases dans son travail."""
    for x in textes:
        fin = (x or "")[-600:]
        m = RE_LIMITE.search(fin)
        if m:
            return "limite", fin[m.start():].strip().splitlines()[0][:200]
    for x in textes:
        fin = (x or "")[-600:]
        if RE_MODELE.search(fin):
            return "modele", fin.strip().splitlines()[-1][:200]
    return None, None


def charger_limite():
    try:
        x = json.loads(LIMITE.read_text(encoding="utf8"))
        limite.update(jusqua=x.get("jusqua"), vu=x.get("vu"), annonce=x.get("annonce"))
    except (OSError, ValueError, AttributeError):
        pass


def limite_active(t=None):
    t = t or time.time()
    return bool(limite["vu"]) and t < (limite["jusqua"] or limite["vu"] + SANS_HEURE) + MARGE


def noter_limite(message, qui):
    """Un lancement (Max, agent, reprise) a buté sur la limite : on ne lance plus rien jusqu'au retour, et Lucas le voit UNE fois
    par limite (pas à chaque essai, ni à chaque nouvel essai de 30 min quand l'heure est inconnue)."""
    vu = time.time()
    jusqua = heure_retour(message, vu)
    reessai = bool(jusqua) and jusqua <= vu  # heure annoncée déjà passée de peu : nouvel essai bientôt, rien de neuf à dire à Lucas
    with verrou_limite:
        if limite_active(vu) and (jusqua is None or reessai or (limite["jusqua"] and jusqua <= limite["jusqua"])):
            return False  # déjà notée (un 2e agent bute sur la même)
        if reessai:
            passee, jusqua = jusqua, vu + REESSAI
        nouvelle = not reessai and not (limite["annonce"] and (limite["jusqua"] or 0) == (jusqua or 0) and limite["fin"] and vu - limite["fin"] < 15 * 60)
        limite.update(jusqua=jusqua, vu=vu, fin=None)
        if nouvelle:
            limite["annonce"] = vu
        tmp = LIMITE.with_suffix(".tmp")
        tmp.write_text(json.dumps({"jusqua": jusqua, "vu": vu, "annonce": limite["annonce"]}), encoding="utf8")
        tmp.replace(LIMITE)
    if reessai:
        retour = f"heure annoncée ({_hm(passee)}) déjà passée, nouvel essai vers {_hm(jusqua)}"
    else:
        retour = f"retour vers {_hm(jusqua)}" + (f" le {datetime.datetime.fromtimestamp(jusqua):%d/%m}" if jusqua - vu > 20 * 3600 else "") \
            if jusqua else "heure de retour inconnue, nouvel essai toutes les 30 min"
    journal(f"LIMITE : plus de crédits Claude ({qui}) · {retour}. Rien ne sera lancé avant ; tout reprend tout seul.")
    if nouvelle:
        texte = ("Plus de crédits Claude pour le moment : " + (f"ça revient vers {_hm(jusqua)}" + (f" le {datetime.datetime.fromtimestamp(jusqua):%d/%m}" if jusqua - vu > 20 * 3600 else "")
                 if jusqua else "l'heure de retour n'est pas connue, le QG réessaie toutes les 30 min")
                 + ". Rien n'est perdu : les tâches et tes messages attendent et repartent tout seuls à ce moment-là.")
        journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "message", "de": "qg", "a": "lucas", "auto": True,
                           "pourquoi": f"plus de crédits, {retour}", "limite": {"jusqua": _iso(jusqua) if jusqua else None, "vu": _iso(vu)},
                           "texte": texte})
        construire()
    return True


def fin_limite_si_passee():
    """Toutes les 3 s (veille_piles) : l'heure de retour est passée → on efface la limite et on relance tout (Max puis piles)."""
    with verrou_limite:
        if not limite["vu"] or limite_active():
            return False
        limite.update(vu=None, jusqua=None, fin=time.time())
        LIMITE.unlink(missing_ok=True)
    journal("Fin de la limite Claude : Max et les tâches en attente repartent.")
    reprise_fin["heure"] = time.time()  # l'attente des tâches (alerte « piles gelées ») se compte à partir d'ici
    panne["oui"] = False
    construire()  # l'écran du QG voit tout de suite que la limite est finie (heure inconnue : rien d'autre ne le lui dirait)
    distribuer()
    return True


def limite_pour_etat():
    """Contrat Malo/Sam (tranché par Axel, 12-05) : limite = {jusqua: ISO ou null, vu: ISO} pendant une limite, sinon None."""
    if not limite_active():
        return None
    return {"jusqua": _iso(limite["jusqua"]) if limite["jusqua"] else None, "vu": _iso(limite["vu"])}


MAX_EN_MEME_TEMPS = 1  # un seul Max (Lucas, 2026-12-04) : court, il confie ; ce qui arrive pendant qu'il parle au duo, il le lit en revenant
STATUT_MAX = RACINE / "entreprise" / ".statut-max"  # écrit par `qg.py statut "parle avec le pôle X"`
maxs = {}  # identifiant → {"depuis", "pour"} : les Max (Claude) qui tournent en ce moment
verrou_maxs = threading.Lock()
panne = {"oui": False}  # un Max a échoué : on ne relance pas en boucle, on réessaie au prochain message de Lucas


def construire():
    subprocess.run(["python3", "outils/qg.py", "construire"], cwd=RACINE, capture_output=True)


_construire_prevu = threading.Event()


def construire_bientot():
    """Reconstruit etat.json une fois, ~2 s après le dernier changement (la prospection en fait plusieurs d'affilée)."""
    if _construire_prevu.is_set():
        return
    _construire_prevu.set()

    def plus_tard():
        time.sleep(2)
        _construire_prevu.clear()
        construire()
    threading.Thread(target=plus_tard, daemon=True).start()


def maj_etat():
    etat.update(occupe=bool(maxs), depuis=min((m["depuis"] for m in maxs.values()), default=None),
                pour=sorted({a for m in maxs.values() for a in m["pour"]}))


def distribuer():
    """S'il y a du nouveau de Lucas que personne n'a pris et une place libre : un Max de plus s'en occupe."""
    with verrou_maxs:
        if len(maxs) >= MAX_EN_MEME_TEMPS or panne["oui"] or limite_active():  # limite : tout attend le retour (fin_limite_si_passee)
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
    ok = limite_vue = False
    env = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_API_KEY",)}  # jamais de clé API : l'abonnement seulement
    env["GIT_TERMINAL_PROMPT"] = "0"  # git ne doit jamais bloquer en demandant un mot de passe
    env["QG_PRISE"] = prise  # `qg.py boite` et `qg.py traite` ne touchent que les messages de ce Max
    try:
        with Eveille():  # le Mac ne s'endort pas pendant que Max travaille
            r = subprocess.run([CLAUDE, "-p", CONSIGNE.read_text(encoding="utf8").replace("{declencheur}", "QG local"),
                                "--model", "sonnet", "--output-format", "text", "--permission-mode", "acceptEdits",
                                "--allowedTools", OUTILS, "--disallowedTools", INTERDIT],
                               cwd=RACINE, env=env, capture_output=True, text=True, timeout=3600)
        ok = r.returncode == 0
        if not ok and lire_sortie(r.stdout, r.stderr)[0] == "limite":
            limite_vue = noter_limite(lire_sortie(r.stdout, r.stderr)[1], "Max") or True
        journal("Max a fini." if ok else f"Max a eu un problème : {(r.stderr.strip() or r.stdout.strip())[-400:]}")
        if r.stdout.strip():
            print(r.stdout.strip()[-1500:], flush=True)
    except Exception as e:  # noqa: BLE001
        journal(f"Impossible de lancer Claude : {e}")
    try:
        if ok:
            journal_qg.traite(prise, reconstruire=False)  # au cas où Max aurait oublié `qg.py traite`
        else:
            journal_qg.liberer(prise)  # les messages restent « Envoyé » : repris au prochain message de Lucas ou au prochain lancement
            panne["oui"] = not limite_vue  # limite : pas une panne, Max repart tout seul au retour des crédits
        construire()
    except Exception as e:  # noqa: BLE001
        journal(f"Journal : {type(e).__name__} {e}")
    STATUT_MAX.unlink(missing_ok=True)
    with verrou_maxs:
        maxs.pop(prise, None)
        maj_etat()
        etat["dernier"] = time.time()
    if nouveau_code["depuis"]:  # le trou entre deux Max est court : on y glisse la relance (les messages attendent, rien n'est perdu)
        try:
            relancer_si_besoin()
        except Exception as e:  # noqa: BLE001
            journal(f"Relance : {type(e).__name__} {e}")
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
    if not reprise_finie.is_set() or nouveau_code["depuis"] or limite_active():  # nouveau code : on relance d'abord ; limite : on attend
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
                        + ("Cette tâche a déjà été commencée puis coupée (limite de l'abonnement ou relance de Lucas) : relis d'abord `git status`, "
                           "`git diff` et ton journal, et continue là où c'est resté sans refaire ce qui est fait.\n\n" if t.get("reprendre") else "") +
                        "Relis ton cerveau avant, enrichis-le après. À la fin : UN seul message à Lucas avec le résultat "
                        f"(`python3 outils/qg.py ajouter --type message --de {agent} --a lucas --texte …`), puis ferme la tâche "
                        f"(`python3 outils/qg.py ajouter --type tache --de {agent} --id {ident} --etat fait --texte …`), ou `--etat bloqué --pourquoi …` si tu ne peux pas. "
                        "Besoin d'un autre agent, d'une relecture ou d'un modèle plus fort : écris-le à Max (`--a max`) et ferme ta tâche, Max fera suivre. "
                        "Ne lance pas outils/publier.sh. Aucun envoi ni publication sans l'accord de Lucas.")
            code, sortie = None, ("", "")
            fini = threading.Event()  # le point automatique (toutes les 10 min, alerte à 15 min) s'arrête avec la tâche
            threading.Thread(target=suivre_tache, args=(agent, ident, time.time(), fini), daemon=True).start()
            try:
                with Eveille():  # le Mac ne s'endort pas pendant que l'agent travaille
                    r = subprocess.run([CLAUDE, "-p", consigne, "--agent", agent, "--model", t.get("modele") or modele_agent(agent), "--output-format", "text",
                                        "--permission-mode", "acceptEdits", "--allowedTools", OUTILS, "--disallowedTools", INTERDIT],
                                       cwd=RACINE, env=env, capture_output=True, text=True, timeout=3600)
                code, sortie = r.returncode, (r.stdout, r.stderr)
                journal(f"{agent} a fini « {ident} »." if code == 0 else f"{agent} · « {ident} » : problème {(r.stderr.strip() or r.stdout.strip())[-300:]}")
            except Exception as e:  # noqa: BLE001
                journal(f"{agent} · « {ident} » impossible à lancer : {e}")
            finally:
                fini.set()
            fin = journal_qg.etat_tache(agent, ident)
            genre, message = lire_sortie(*sortie) if code not in (0, None) else (None, None)
            if genre == "limite" and fin == "en cours" and nb_limites(agent, ident) < MAX_LIMITES:
                # Limite de l'abonnement : la tâche n'a pas échoué, elle attend le retour des crédits (même consigne, même modèle).
                noter_limite(message, agent)
                remettre_en_attente(agent, t, "coupée par la limite de l'abonnement : repart toute seule au retour des crédits")
                if t.get("rid"):
                    journal_qg.relance_perdue(t["rid"])  # une relance de Lucas mangée par la limite ne compte pas dans les 2
                construire()
                return
            if genre == "limite":
                noter_limite(message, agent)
            if fin == "en cours":  # l'agent n'a pas fermé sa tâche lui-même
                fin = "fait" if code == 0 else "bloqué"
                ligne = {"date": journal_qg.maintenant(), "type": "tache", "de": agent, "id": ident, "etat": fin, "texte": titre}
                if fin == "bloqué":
                    ligne["pourquoi"] = (f"limite de l'abonnement {MAX_LIMITES} fois de suite sur cette tâche" if genre == "limite"
                                         else f"le modèle demandé n'est pas disponible : {message}" if genre == "modele"
                                         else "la session de l'agent s'est arrêtée avant la fin")
                journal_qg.ecrire(ligne)
            journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "message", "de": "qg", "a": "max", "a_traiter": True,
                               "texte": f"Fin de tâche : {agent} · « {ident} » · état : {fin}. Regarde s'il faut une suite (relecture, autre agent, "
                                        "montée de modèle demandée, blocage à remonter au duo). Sinon ne fais rien et n'écris pas à Lucas."})
            construire()
            panne["oui"] = False
            distribuer()
            if code != 0 and genre != "limite":  # coupure : on laisse 10 min avant de prendre la suivante (limite : elle gère l'attente)
                repos[agent] = time.time() + 600
    except Exception as e:  # noqa: BLE001
        journal(f"Pile de {agent} : {type(e).__name__} {e}")
        repos[agent] = time.time() + 600
    finally:
        with verrou_maxs:
            travailleurs.pop(agent, None)


MAX_LIMITES = 5  # garde-fou : une tâche remise en attente 5 fois de suite par la limite passe « bloqué » (jamais de boucle sans fin)


def nb_limites(agent, ident):
    """Remises en attente pour cause de limite depuis le dernier vrai état (fait, bloqué, raté…) de la tâche."""
    n = 0
    for x in sorted(journal_qg.lire_journal()[0], key=lambda x: x.get("date", "")):
        if x.get("type") == "tache" and x.get("de") == agent and x.get("id") == ident:
            if x.get("etat") == "en attente" and x.get("limite"):
                n += 1
            elif x.get("etat") not in ("en attente", "en cours"):
                n = 0
    return n


def remettre_en_attente(agent, t, pourquoi, consigne=None):
    """La tâche retourne en tête de la pile de l'agent (elle garde sa place : même cycle), même consigne, même modèle, même chantier."""
    ligne = {"date": journal_qg.maintenant(), "type": "tache", "de": agent, "id": t["id"], "etat": "en attente", "texte": t.get("texte", ""),
             "consigne": consigne or t.get("consigne") or t.get("texte", ""), "limite": True, "reprendre": True, "pourquoi": pourquoi}
    for k in ("modele", "zone", "confie_par", "rid"):
        if t.get(k):
            ligne[k] = t[k]
    journal_qg.ecrire(ligne)
    journal(f"{agent} · « {t['id']} » remise en attente ({pourquoi}).")


# ---------- Point d'avancement automatique d'une tâche qui tourne (Lucas, 2026-12-05 : « après 15 minutes on regarde où on en est ») ----------
# Rien n'est jamais coupé ici : le serveur regarde seulement. Toutes les 10 min, un point « auto » (de: "qg", jamais au nom de l'agent :
# il ne doit pas faire croire que l'agent a donné des nouvelles, ni masquer « sans nouvelle » de qg.py / du QG). À 15 min sans ligne
# de l'agent NI fichier modifié : « point à 15 min » au duo du pôle (bras droit, copie manager) ; Max est réveillé et porte, Léo juge
# d'un modèle plus fort. Une seule alerte par silence : elle se réarme si l'agent redonne signe de vie.
POINT_AUTO = 10 * 60
SANS_AVANCER = 15 * 60
VERIF_AUTO = 60  # on regarde toutes les minutes
# Veille du Mac (Axel + Léo, 2026-12-05 : veille 12:52-13:32 → fausse alerte au réveil) : si l'horloge saute de plus de 2 min entre
# deux passages, le Mac dormait ; ce temps n'est pas compté dans les 15 min et une ligne « Mac en veille de X à Y » va au journal.
TROU_VEILLE = 2 * 60
veilles_annoncees = []  # (de, à) déjà écrites au journal : plusieurs tâches suivies voient la même veille, une seule ligne
verrou_veille = threading.Lock()
NOMS = {"leo": "Léo", "lea": "Léa", "zoe": "Zoé", "ines": "Inès"}
DUOS = {"identite": ("iris", "jade"), "prospection": ("hugo", "noah"), "suivi": ("paul", "eva"), "technique": ("axel", "leo")}
# Fichiers que le serveur lui-même réécrit sans cesse (journal, état, index du cerveau) : ils ne prouvent pas que l'agent avance.
PAS_UN_SIGNE = {"entreprise", ".git", "__pycache__", "node_modules", ".venv"}
GENERES = {RACINE / "cerveau" / "index.md", RACINE / "cerveau" / "savoir-des-agents.md"}
suivies = {}  # agent → {"id", "debut", "derniere_ligne", "dernier_fichier", "fichier", "derniere_activite"} (pour /api/etat et le QG)


def dernier_fichier_modifie(depuis, racine=None, filtre=None):
    """(heure, chemin relatif) du fichier du dépôt modifié le plus récemment après `depuis` (hors fichiers du serveur), ou (0, None).
    `filtre(chemin relatif)` : ne garder que les fichiers de l'agent (plusieurs agents en même temps, voir filtre_fichiers)."""
    racine = racine or RACINE
    meilleur = (0.0, None)
    for dossier, sous, fichiers in os.walk(racine):
        sous[:] = [s for s in sous if s not in PAS_UN_SIGNE]
        for f in fichiers:
            p = os.path.join(dossier, f)
            try:
                m = os.stat(p).st_mtime
            except OSError:
                continue
            if m > depuis and m > meilleur[0] and Path(p) not in GENERES:
                rel = os.path.relpath(p, racine)
                if filtre is None or filtre(rel):
                    meilleur = (m, rel)
    return meilleur


# Chantier (zone) → dossiers où ses fichiers vivent. Sert seulement quand plusieurs agents travaillent en même temps (relecture
# de Léo, 12-05 : le fichier de l'un cachait le silence de l'autre). Zone sans dossier connu : seul le cerveau perso de l'agent compte.
DOSSIERS_ZONE = {"qg": ("qg/",), "outils": ("outils/", ".github/", "lancer.sh"), "site": ("site/",), "application": ("site/application/",),
                 "cerveau": ("cerveau/",), "crm": ("crm/",), "lancement": ("lancement/",),
                 "technique": ("outils/", "qg/", ".github/", "lancer.sh", "livrables/technique/"),
                 "identite": ("site/", "lancement/", "livrables/identite/"), "prospection": ("crm/", "livrables/prospection/"),
                 "suivi": ("crm/", "livrables/suivi/")}


def _a_lui(agent, rel):
    return rel.startswith(f"cerveau/agents/{agent}/") or rel in (f"cerveau/agents/{agent}.md", f"cerveau/agents/journal-{agent}.md")


def filtre_fichiers(agent):
    """None (tout fichier compte) si l'agent travaille seul ; sinon seulement ses chantiers et son cerveau, jamais celui d'un autre."""
    with verrou_maxs:
        autres = {a: set(w.get("zones") or ()) for a, w in travailleurs.items() if a != agent}
        zones = set((travailleurs.get(agent) or {}).get("zones") or ()) or {journal_qg.pole_de(agent) or "tout"}
    if not autres:
        return None
    a_moi = tuple(d for z in zones for d in DOSSIERS_ZONE.get(z, ()))

    def filtre(rel):
        rel = rel.replace(os.sep, "/")
        if any(_a_lui(a, rel) for a in autres):
            return False
        return _a_lui(agent, rel) or rel.startswith(a_moi) if a_moi else _a_lui(agent, rel)
    return filtre


def derniere_ligne_de(agent, depuis):
    """Heure de la dernière ligne du journal écrite PAR l'agent (de == agent ; les lignes du serveur sont « de: qg »)."""
    return max((q for x in journal_qg.lire_journal()[0] if x.get("de") == agent and not x.get("auto")
                for q in [_quand(x)] if q), default=0) or depuis


def _iso(t):
    return datetime.datetime.fromtimestamp(t).astimezone().isoformat(timespec="seconds")


def _hm(t):
    return datetime.datetime.fromtimestamp(t).strftime("%H:%M") if t else "—"


def noter_veille(de, a):
    """Une seule ligne au journal par veille, même si plusieurs tâches suivies la voient. Rend True si la ligne a été écrite."""
    with verrou_veille:
        # même veille vue par une autre tâche suivie : ses passages sont à moins d'une minute des nôtres. Deux veilles de suite
        # (réveils brefs du Mac, ex. 13:07 et 13:23 le 12-05) ont des fins différentes : chacune a sa ligne.
        if any(abs(de - deb) <= TROU_VEILLE and abs(a - fin) <= TROU_VEILLE for deb, fin in veilles_annoncees):
            return False
        veilles_annoncees.append((de, a))
        del veilles_annoncees[:-20]
    texte = f"Mac en veille de {_hm(de)} à {_hm(a)} : ce temps n'est pas compté dans l'alerte des 15 min."
    journal(texte)
    journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "rapport", "de": "qg", "a": "max", "auto": True,
                       "veille": {"de": _iso(de), "a": _iso(a)}, "texte": texte})
    return True


def calme_hors_veille(activite, t, veilles):
    """Secondes sans avancer entre `activite` et `t`, sans les trous de veille du Mac."""
    return max(0.0, (t - activite) - sum(max(0.0, min(b, t) - max(a, activite)) for a, b in veilles))


def point_tache(agent, ident, debut, s, maintenant=None):
    """Un passage de la surveillance (testable seul) : met à jour `s` (état de suivi) et écrit au journal si c'est l'heure.
    Rend la liste des types de lignes écrites ("point", "alerte", "veille")."""
    t = maintenant or time.time()
    ecrit = []
    precedent = s.get("passage", debut)
    s["passage"] = t
    if t - precedent > TROU_VEILLE:
        # Le Mac dormait : on ne compte pas le trou (moins la minute normale entre deux passages, pour ne jamais retarder une vraie alerte).
        s.setdefault("veilles", []).append((precedent + VERIF_AUTO, t))
        del s["veilles"][:-20]
        if noter_veille(precedent, t):
            ecrit.append("veille")
    ligne = derniere_ligne_de(agent, debut)
    quand_f, chemin = dernier_fichier_modifie(max(debut, s.get("dernier_fichier", 0)), filtre=filtre_fichiers(agent))
    if quand_f:
        s.update(dernier_fichier=quand_f, fichier=chemin)
    activite = max(ligne, s.get("dernier_fichier", 0), debut)
    s.update(id=ident, debut=debut, derniere_ligne=ligne, derniere_activite=activite)
    sans_avancer = calme_hors_veille(activite, t, s.get("veilles", ()))
    dormi = (t - activite) - sans_avancer >= 60
    duree, calme = int((t - debut) // 60), int(sans_avancer // 60)
    base = {"de": "qg", "auto": True, "pour": agent, "tache": ident, "derniere_activite": _iso(activite)}
    if t - s.get("point", debut) >= POINT_AUTO:
        s["point"] = t
        texte = (f"Point auto : {agent} · « {ident} » tourne depuis {duree} min. Dernière ligne de l'agent à {_hm(ligne)}, "
                 f"dernier fichier modifié à {_hm(s.get('dernier_fichier'))}" + (f" ({s['fichier']})" if s.get("fichier") else "") + ".")
        journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "rapport", "a": "max", **base, "texte": texte})
        ecrit.append("point")
    if sans_avancer >= SANS_AVANCER:
        if not s.get("alerte"):
            s["alerte"] = activite
            manager, bras = DUOS.get(journal_qg.pole_de(agent), ("axel", "leo"))
            # relecture de Léo (12-05) : un bras droit bloqué ne s'alerte pas lui-même → son manager ; le manager bloqué → son bras droit
            dest, cc = (manager, []) if agent == bras else (bras, [] if agent == manager else [manager])
            texte = (f"Point à 15 min : {agent} · « {ident} » n'a rien écrit au journal ni modifié de fichier depuis {calme} min"
                     + (" hors veille du Mac" if dormi else "") + f" (tâche lancée il y a {duree} min). Rien n'a été coupé. {NOMS.get(dest, dest.capitalize())} : regarde où il en est et juge s'il "
                     f"faut un modèle plus fort (règle des 15 min)" + (f" ; {NOMS.get(cc[0], cc[0].capitalize())} en copie." if cc else "."))
            journal(f"ATTENTION : {agent} · « {ident} » sans avancer depuis {calme} min : {dest} prévenu.")
            journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "message", "a": dest, "cc": cc, "a_traiter": True,
                               "alerte": "15min", **base, "texte": texte})
            ecrit.append("alerte")
    elif s.get("alerte"):
        s.pop("alerte")  # l'agent a redonné signe de vie : une nouvelle alerte est possible s'il se tait encore 15 min
    if ecrit:
        construire()
    if "alerte" in ecrit:
        distribuer()  # sinon l'alerte attendrait le prochain message de Lucas
    return ecrit


def suivre_tache(agent, ident, debut, fini):
    """Fil à part, une par tâche lancée : regarde toutes les minutes jusqu'à la fin de la tâche. Ne coupe jamais rien."""
    s = {}
    with verrou_maxs:
        suivies[agent] = s
    try:
        while not fini.wait(VERIF_AUTO):
            try:
                point_tache(agent, ident, debut, s)
            except Exception as e:  # noqa: BLE001
                journal(f"Point auto ({agent}) : {type(e).__name__} {e}")
    finally:
        with verrou_maxs:
            if suivies.get(agent) is s:
                suivies.pop(agent, None)


def taches_suivies():
    """Pour /api/etat (écran du QG, lancer.sh) : les tâches qui tournent et leur dernière activité (ligne de l'agent ou fichier)."""
    return [{"agent": a, "id": s.get("id") or travailleurs.get(a, {}).get("id"), "debut": s.get("debut"),
             "derniere_ligne": s.get("derniere_ligne"), "dernier_fichier": s.get("dernier_fichier"),
             "derniere_activite": s.get("derniere_activite"), "sans_avancer": bool(s.get("alerte"))}
            for a, s in list(suivies.items())] + [{"agent": a, "id": w["id"]} for a, w in list(travailleurs.items()) if a not in suivies]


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


nouveau_code = {"depuis": None}  # heure où un nouveau code a été vu sur le disque (None = le serveur tourne sur le dernier code)
verrou_relance = threading.Lock()  # un seul essai de relance à la fois (veille + fin de Max)


def etat_code():
    """Pour /api/etat : le serveur attend-il de repartir sur un nouveau code, et pourquoi (pour les agents et l'écran du QG)."""
    if not nouveau_code["depuis"]:
        return {"nouveau": False}
    qui = sorted(travailleurs)
    pourquoi = (f"attend la fin de la tâche en cours ({', '.join(qui)})" if qui else "attend la fin de Max" if maxs
                else "relance imminente")
    return {"nouveau": True, "depuis": nouveau_code["depuis"], "pourquoi": pourquoi}


def relancer_si_besoin():
    """Le code (ce fichier, qg.py, courriers.py…) a changé sur le disque (sauvegarde GitHub ou travail de la Technique) : le processus
    se relance lui-même (os.execve, même terminal), SEULEMENT quand personne ne travaille (aucun Max, aucun agent, aucune sauvegarde,
    aucune requête). Le nouveau code est d'abord essayé à part : s'il ne démarre pas, on garde l'ancien et la Technique est prévenue.
    Piège du 2026-12-05 : avec des agents qui s'enchaînent (une tâche part pendant que Max tourne, Max repart à chaque fin de tâche),
    ce « personne ne travaille » n'arrivait jamais : serveur de 6 h 03 encore là à 8 h 50, messagerie invisible pour Lucas.
    Donc, dès qu'un nouveau code attend, servir_piles ne lance plus de NOUVELLE tâche (celles en cours finissent normalement,
    Max continue de répondre à Lucas) : la relance se fait entre deux tâches, puis les tâches en attente partent sur le nouveau code."""
    if not verrou_relance.acquire(blocking=False):
        return
    try:
        _relancer_si_besoin()
    finally:
        verrou_relance.release()


def _relancer_si_besoin():
    e = {f: hacher(f) for f in EMPREINTE}
    if e == EMPREINTE or e == relance_ratee["empreinte"]:
        nouveau_code["depuis"] = None
        return
    if not nouveau_code["depuis"]:
        nouveau_code["depuis"] = time.time()
        journal("Nouveau code vu : plus de nouvelle tâche ; le QG local se relancera dès que les tâches en cours seront finies.")
    if maxs or travailleurs or not reprise_finie.is_set() or sauvegarde["en_cours"] or verrou_releve.locked():
        return
    essai = subprocess.run([sys.executable, str(FICHIER)], cwd=RACINE, env={**os.environ, "QG_ESSAI": "1"},
                           capture_output=True, text=True, timeout=120)
    if essai.returncode != 0:
        relance_ratee["empreinte"] = e
        nouveau_code["depuis"] = None  # on garde l'ancien : les piles repartent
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
            with verrou_eveil:  # personne ne travaille, donc déjà arrêté ; par sécurité : le nouveau code repart de 0 (même PID)
                _arreter_caffeinate()
            os.execve(sys.executable, [sys.executable, str(FICHIER)], env)
    finally:
        verrou.release()


def version_code():
    """Empreinte courte du code chargé (local.py + modules d'outils/) : la « version » citée par le contrôle après relance."""
    return hashlib.sha1("".join(f"{k}{v}" for k, v in sorted(EMPREINTE.items())).encode()).hexdigest()[:10]


def controle_apres_relance(attente=2):
    """Auto-contrôle de sécurité après une VRAIE relance (os.execve, QG_RELANCE) : jamais au premier lancement ni avec QG_ESSAI
    (décision d'Axel, suite de Léo, 2026-12-05). Fil à part, un seul passage, ne bloque jamais le démarrage. Interroge le QG lui-même :
    (1) faux en-tête Host → 403 ; (2) /entreprise/prive/ → 404 ; (3) /api/etat contient qg.pourquoi.
    UNE ligne au journal (rapport de malo à axel, copie leo) ; si un point échoue, elle commence par ÉCHEC et Max est réveillé."""
    import http.client
    time.sleep(attente)

    def demander(chemin, hote):
        c = http.client.HTTPConnection("127.0.0.1", PORT, timeout=10)
        try:
            c.putrequest("GET", chemin, skip_host=True)
            c.putheader("Host", hote)
            c.endheaders()
            r = c.getresponse()
            return r.status, r.read()
        finally:
            c.close()

    vrai = f"127.0.0.1:{PORT}"
    points = []
    for nom, essai in (
            ("hôte 403", lambda: demander("/qg/", "piege.example")[0] == 403),
            ("privé 404", lambda: demander("/entreprise/prive/", vrai)[0] == 404),
            ("pourquoi", lambda: (lambda s, b: s == 200 and "pourquoi" in (json.loads(b).get("qg") or {}))(*demander("/api/etat", vrai)))):
        try:
            points.append((nom, bool(essai())))
        except Exception:  # noqa: BLE001 — serveur muet, réponse illisible… = échec de ce point
            points.append((nom, False))
    rates = [n for n, ok in points if not ok]
    texte = (f"Après relance (version {version_code()}) : " + ", ".join(f"{n} {'ok' if ok else 'non'}" for n, ok in points))
    if rates:
        texte = f"ÉCHEC ({', '.join(rates)}) — {texte}"
    journal(texte)
    ligne = {"date": journal_qg.maintenant(), "type": "rapport", "de": "malo", "a": "axel", "cc": ["leo"], "texte": texte}
    if rates:
        ligne["a_traiter"] = True  # Max est réveillé et fait suivre à Axel
    journal_qg.ecrire(ligne)
    construire()
    if rates:
        distribuer()  # sinon la ligne « à traiter » attendrait le prochain message de Lucas (relecture de Léo, 2026-12-05)


GELEE = 5 * 60  # une tâche en attente depuis 5 min alors que son agent et son chantier sont libres : les piles sont sans doute gelées
gelees_signalees = set()  # (agent, id) déjà signalés : une seule alerte par tâche


def alerte_pile_gelee(maintenant=None):
    """Garde-fou (2026-12-05 : après une relance, les piles ne partaient plus et Lucas a cru que les agents ne travaillaient pas) :
    une tâche dont le tour est venu (même règle que servir_piles : parcourir_piles) mais qui attend depuis plus de 5 min
    → une ligne dans le terminal + un message à Axel (une seule fois par tâche). Muette pendant la reprise du démarrage
    (attente normale) ; l'attente se compte depuis le départ des piles. Rend la liste des tâches signalées."""
    t = maintenant or time.time()
    if (reprise_en_cours.is_set() and not reprise_finie.is_set()) or nouveau_code["depuis"] or limite_active(t):  # attente normale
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
            fin_limite_si_passee()
        except Exception as e:  # noqa: BLE001
            journal(f"Limite : {type(e).__name__} {e}")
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
        try:
            alerte_version_non_validee()
        except Exception as e:  # noqa: BLE001
            journal(f"Alerte version : {type(e).__name__} {e}")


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


ACTIF = 30 * 60  # une tâche Technique « en cours »/« en attente » sans aucune ligne depuis 30 min est une oubliée : elle ne bloque plus
RECENT = 3 * 60  # la Technique a écrit au journal il y a moins de 3 min : elle enchaîne peut-être (fin de tâche → relecture confiée)
QG_VALIDE = RACINE / "entreprise" / ".qg-valide"  # empreinte du QG validée par tester_qg.py sans erreur (non versionné)
version_non_validee = {"signalee": None}  # version déjà signalée à Max et Axel (non validée depuis 30 min) : une seule fois


def _quand(x):
    try:
        return datetime.datetime.fromisoformat(x.get("date", "")).timestamp()
    except (TypeError, ValueError):
        return None


def taches_technique():
    """Lit le journal pour les flèches. Rend (taches, vu, recent_qg) :
    taches[(agent, id)] = {etat, quand, zone} du cycle en cours (la dernière zone donnée gagne ; un id rouvert repart sans zone),
    vu[agent] = sa dernière ligne, recent_qg = dernière ligne de la Technique liée à une tâche qui touche le QG (lignes hors tâche :
    on regarde la dernière tâche de l'agent ; sans tâche connue = QG)."""
    taches, vu, recent_qg, derniere = {}, {}, 0, {}
    for x in journal_qg.lire_journal()[0]:
        qui, quand = x.get("de"), _quand(x)
        if qui not in TECHNIQUE:
            continue
        if x.get("type") == "tache":
            cle, avant = (qui, x.get("id")), taches.get((qui, x.get("id")))
            zone = avant["zone"] if avant and not journal_qg.etat_clos(avant["etat"]) else None
            taches[cle] = {"etat": x.get("etat"), "quand": quand or 0, "zone": x.get("zone") or zone}
            derniere[qui] = cle
        if quand is not None:
            vu[qui] = max(vu.get(qui, 0), quand)
            cle = derniere.get(qui)
            if cle is None or journal_qg.touche_qg(taches[cle]["zone"]):
                recent_qg = max(recent_qg, quand)
    return taches, vu, recent_qg


def technique_occupee(maintenant=None):
    """Pourquoi la Technique n'a peut-être pas fini (texte), ou None si elle a vraiment fini.
    Règle de Lucas (2026-12-05, « les flèches seulement quand tout est bon ») : occupée = un agent Technique tourne, OU un Max prépare
    du travail pour elle, OU une de ses tâches est « en cours » / « en attente » (oubliée = rien depuis 30 min : ne compte plus),
    OU elle a écrit au journal il y a moins de 3 min (le trou entre la fin d'une tâche et la relecture confiée).
    Décision du duo Axel + Léo (2026-12-05) : seules comptent les tâches qui touchent le QG servi à Lucas (zone « qg » ou pas de zone) ;
    une tâche marquée « hors-qg » ne bloque pas les flèches (agent qui tourne, tâche ouverte, fenêtre de 3 min). Max : inchangé."""
    t = maintenant or time.time()
    if any(TECHNIQUE & set(m["pour"]) for m in list(maxs.values())):
        return "Max prépare du travail pour la Technique"
    taches, vu, recent = taches_technique()
    for qui, w in list(travailleurs.items()):
        if qui in TECHNIQUE and journal_qg.touche_qg((taches.get((qui, w.get("id"))) or {}).get("zone")):
            return f"un agent de la Technique travaille sur le QG ({qui})"
    for (qui, tid), x in taches.items():
        e = x["etat"]
        if e in ("en cours", "en attente") and journal_qg.touche_qg(x["zone"]) and t - max(x["quand"], vu.get(qui, 0)) < ACTIF:
            return f"tâche « {tid} » de {qui} {e}"
    if t - recent < RECENT:
        return "la Technique vient d'écrire (moins de 3 min)"
    return None


def qg_change_sans_tache(modif, maintenant=None):
    """qg/ a changé (dernière modification : `modif`) alors qu'aucune tâche QG de la Technique n'était ouverte à ce moment, ni ouverte
    depuis : personne n'en répond (ex. un agent « hors-qg » a touché qg/). Pas de flèches (décision du duo, 2026-12-05). Rend le
    motif, ou None. Une tâche QG ouverte à ce moment-là, ou ouverte après (qui reprend la version), lève le blocage."""
    t = maintenant or time.time()
    taches, vu, _ = taches_technique()
    for (qui, _tid), x in taches.items():
        if not journal_qg.touche_qg(x["zone"]):
            continue
        ouverte = x["etat"] in ("en cours", "en attente") and t - max(x["quand"], vu.get(qui, 0)) < ACTIF
        if ouverte or x["quand"] + 2 >= modif:  # 2 s : les dates du journal sont à la seconde près
            return None
    return "qg/ a changé sans tâche QG de la Technique ouverte (une tâche « hors-qg » y a touché ?) : il faut une tâche QG qui reprend la version"


def derniere_activite_technique():
    return max((q for x in journal_qg.lire_journal()[0] if x.get("de") in TECHNIQUE for q in [_quand(x)] if q), default=0)


def version_validee():
    try:
        return json.loads(QG_VALIDE.read_text(encoding="utf8")).get("version")
    except (OSError, ValueError, AttributeError):
        return None


def etat_qg(maintenant=None):
    """{servie, prete, pourquoi} : `prete` = une nouvelle version FINIE et VÉRIFIÉE attend le clic de Lucas. Toutes les conditions
    (règle de Lucas, 2026-12-05 : il avait cliqué trop tôt) : 30 s sans modification de qg/, Technique pas occupée (technique_occupee),
    serveur local déjà reparti sur son nouveau code (outils/), et empreinte du QG validée par tester_qg.py (entreprise/.qg-valide).
    Aucun contournement : tant qu'une condition manque, pas de flèches. `pourquoi` = la condition qui manque (pour les agents)."""
    t = maintenant or time.time()
    servie, vraie = journal_qg.version_qg(QG_SERVI), journal_qg.version_qg(QG_VRAI)
    if vraie == servie:
        return {"servie": servie, "prete": False, "pourquoi": "Lucas a déjà la dernière version"}
    if vraie == qg_refusee["version"]:
        return {"servie": servie, "prete": False, "pourquoi": "cette version n'a pas démarré chez Lucas (refusée)"}
    fichiers = [f for m in ("*.js", "*.css", "*.html") for f in QG_VRAI.glob(m)]
    pourquoi, modif = None, max((f.stat().st_mtime for f in fichiers), default=0)
    if t - modif <= CALME:
        pourquoi = "qg/ modifié il y a moins de 30 s"
    elif {f: hacher(f) for f in EMPREINTE} != EMPREINTE:
        pourquoi = "le serveur local n'est pas encore reparti sur son nouveau code"
    elif version_validee() != vraie:
        pourquoi = "version pas encore validée par tester_qg.py"
    else:
        pourquoi = technique_occupee(t) or qg_change_sans_tache(modif, t)
    return {"servie": servie, "prete": pourquoi is None, "pourquoi": pourquoi}


def alerte_version_non_validee(maintenant=None):
    """Une nouvelle version du QG attend, pas validée par tester_qg.py, et la Technique n'a rien écrit depuis 30 min : quelqu'un a oublié
    la validation. Rapport à Max et Axel (jamais à Lucas), une seule fois par version. Rend True si un rapport est parti.
    Relecture de Léo (2026-12-05) : même rapport si la version EST validée mais reste bloquée par qg_change_sans_tache (qg/ changé par
    une tâche « hors-qg », personne ne la reprend) ; et Max est réveillé tout de suite (distribuer), sinon la ligne dormait."""
    t = maintenant or time.time()
    servie, vraie = journal_qg.version_qg(QG_SERVI), journal_qg.version_qg(QG_VRAI)
    if vraie in (servie, qg_refusee["version"], version_non_validee["signalee"]):
        return False
    if t - derniere_activite_technique() < ACTIF:
        return False
    if version_validee() != vraie:
        texte = (f"Le QG a une nouvelle version ({vraie}) non validée depuis 30 min sans activité de la Technique : Lucas ne voit pas "
                 "les flèches. À faire : python3 outils/tester_qg.py (sans erreur, il valide la version), ou corriger ce qui casse.")
    else:
        modif = max((f.stat().st_mtime for m in ("*.js", "*.css", "*.html") for f in QG_VRAI.glob(m)), default=0)
        if not qg_change_sans_tache(modif, t):
            return False
        texte = (f"Le QG a une nouvelle version ({vraie}) validée mais bloquée depuis 30 min : qg/ a changé sans tâche QG de la "
                 "Technique (une tâche « hors-qg » y a touché ?). Lucas ne voit pas les flèches. À faire : une tâche QG (zone qg) "
                 "qui relit ce changement, puis python3 outils/tester_qg.py.")
    version_non_validee["signalee"] = vraie
    journal(f"ATTENTION : nouvelle version du QG {vraie} bloquée sans personne pour la reprendre : rapport à Max et Axel.")
    for qui in ("max", "axel"):
        journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "rapport", "de": "qg", "a": qui, "a_traiter": True, "texte": texte})
    construire()
    distribuer()  # sinon la ligne « à traiter » attendrait le prochain message de Lucas
    return True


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


def remettre_reprise(c, pourquoi):
    """Tâche de la reprise du démarrage que la limite empêche : retour dans la pile, consigne d'origine (ou celle de reprise)."""
    base = journal_qg.cycle_de(c["agent"], c["id"])
    remettre_en_attente(c["agent"], {**base, "id": c["id"], "texte": base.get("texte") or c.get("texte", "")}, pourquoi,
                        base.get("consigne") or journal_qg.consigne_reprise(c["id"]))


def reprise_apres_coupure():
    """Une fois au démarrage, APRÈS la sauvegarde GitHub (contrat « À ranger + reprise », option B) : les tâches restées « en cours »
    (3 au plus, une par une, état relu avant chacune) sont reprises UNE fois ; la 2e coupure les passe en « raté ». Ne bloque jamais le QG."""
    try:
        sauvegarde_finie.wait(timeout=600)
        liste = json.loads(qg("reprise-liste").stdout or "[]")
        for c in liste:
            if limite_active():  # plus de crédits : la tâche retourne dans la pile, elle repartira toute seule au retour
                if journal_qg.etat_tache(c["agent"], c["id"]) == "en cours":
                    remettre_reprise(c, "reprise après coupure, en attente du retour des crédits")
                continue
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
                with Eveille():  # le Mac ne s'endort pas pendant la reprise
                    r = subprocess.run([CLAUDE, "-p", consigne, "--agent", c["agent"], "--model", modele_agent(c["agent"]), "--output-format", "text",
                                        "--permission-mode", "acceptEdits", "--allowedTools", OUTILS, "--disallowedTools", INTERDIT],
                                       cwd=RACINE, env=env, capture_output=True, text=True, timeout=3600)
                journal(f"Reprise de {c['id']} terminée." if r.returncode == 0 else f"Reprise de {c['id']} : problème {(r.stderr.strip() or r.stdout.strip())[-300:]}")
                genre, message = lire_sortie(r.stdout, r.stderr) if r.returncode else (None, None)
                if genre == "limite":
                    noter_limite(message, c["agent"])
                    if journal_qg.etat_tache(c["agent"], c["id"]) == "en cours":
                        remettre_reprise(c, "reprise coupée par la limite de l'abonnement")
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


# ---------- Messagerie (plan livrables/technique/2026-12-05-messagerie/plan.md §7 ; garde-fous 4, 8, 9, 10) ----------
# Les e-mails restent sur le Mac (releve.DOSSIER, ignoré par git) : jamais dans etat.json, le journal ni le terminal.
# Lecture seule : aucune de ces routes ne touche le serveur Hostinger ; « lu » ici est propre au QG (qg.json).
JETON = secrets.token_urlsafe(32)  # tiré au démarrage, donné à la page du QG, jamais écrit sur le disque
HOTES = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}
ORIGINES = {f"http://{h}" for h in HOTES}
RELEVE_TOUTES = 5 * 60
PRIVES = {(RACINE / "entreprise" / "prive").resolve(), releve.DOSSIER.resolve(), prospection.DOSSIER.resolve()}  # jamais servis comme fichiers
verrou_releve = threading.Lock()  # une seule relève à la fois
reveil_releve = threading.Event()  # interrupteur remis : relève tout de suite
etat_releve = {"en_cours": False, "erreur": None}  # erreur = phrase courte (jamais de contenu d'e-mail)


def _ecrire_prive(chemin, obj):
    """Écriture atomique, lisible par Lucas seul (comme releve.py)."""
    chemin.parent.mkdir(parents=True, exist_ok=True)
    os.chmod(chemin.parent, 0o700)
    fd, tmp = tempfile.mkstemp(dir=chemin.parent, prefix=".", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=1)
        os.chmod(tmp, 0o600)
        os.replace(tmp, chemin)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


def _lire_json(chemin):
    try:
        x = json.loads(chemin.read_text(encoding="utf8"))
        return x if isinstance(x, dict) else {}
    except (OSError, ValueError):
        return {}


def releve_active():
    """Interrupteur (garde-fou 8) : reglages.json {"releve": false} = plus aucune connexion au serveur."""
    return _lire_json(releve.DOSSIER / "reglages.json").get("releve", True) is not False


def lus_qg():
    """Lu / non lu propre au QG. Si le serveur a renuméroté la Réception (uidvalidity), on repart de zéro."""
    uv = releve.lire_etat().get("uidvalidity")
    q = _lire_json(releve.DOSSIER / "qg.json")
    if q.get("version") != 1 or q.get("uidvalidity") != uv:
        return uv, set()
    return uv, {u for u in q.get("lus", []) if isinstance(u, int)}


verrou_lus = threading.Lock()


def marquer_lu(uid, lu):
    with verrou_lus:
        uv, lus = lus_qg()
        (lus.add if lu else lus.discard)(uid)
        _ecrire_prive(releve.DOSSIER / "qg.json", {"version": 1, "uidvalidity": uv, "lus": sorted(lus)})


def fiches():
    for f in releve.MESSAGES.glob("*.json") if releve.MESSAGES.exists() else []:
        x = _lire_json(f)
        if isinstance(x.get("uid"), int):
            yield x


def liste_messagerie():
    _, lus = lus_qg()
    repondus = envoi.repondus()
    champs = ("uid", "date", "de", "objet", "boite", "adresses_recues")
    msgs = [{**{k: x.get(k) for k in champs}, "apercu": str(x.get("texte") or "")[:140], "nb_pieces": len(x.get("pieces") or []),
             "lu": x["uid"] in lus, "lu_sur_serveur": bool(x.get("lu_sur_serveur")), "sur_serveur": bool(x.get("sur_serveur", True)),
             "notre_envoi": bool(x.get("notre_envoi")), "trop_gros": bool(x.get("trop_gros")), "repondu": x["uid"] in repondus}
            for x in fiches()]
    msgs.sort(key=lambda m: (str(m["date"] or ""), m["uid"]), reverse=True)
    return {"active": releve_active(), "derniere_releve": str(releve.lire_etat().get("derniere_releve") or ""), "nb": len(msgs),
            "erreur": etat_releve["erreur"], "en_cours": etat_releve["en_cours"], "messages": msgs,
            "envoi_actif": envoi.envoi_actif(), "envoyes_aujourdhui": envoi.envoyes_aujourdhui()}


def fiche_messagerie(uid):
    x = _lire_json(releve.MESSAGES / f"{uid}.json")
    if x.get("uid") != uid:
        return None
    x.pop("html", None)  # étape 2 : texte seulement (le HTML d'un e-mail est un contenu étranger)
    x["lu"] = uid in lus_qg()[1]
    return x


def une_releve():
    """Une relève, si l'interrupteur est sur « oui » et qu'aucune autre ne tourne. Seuls des nombres vont au terminal."""
    if not releve_active() or not verrou_releve.acquire(blocking=False):
        return
    etat_releve["en_cours"] = True
    try:
        code, r, err = releve.relever_tout()
        if code == 4:  # dossier de test sans faux serveur : on ne touche à rien, ce n'est pas une panne
            etat_releve["erreur"] = None
            return
        etat_releve["erreur"] = releve.MESSAGES_ERREUR.get(code) if code else None
        if code:
            journal(f"Relève des e-mails : échec ({releve.MESSAGES_ERREUR.get(code)}{f', {err}' if err else ''}).")
        elif r["nouveaux"]:
            journal(f"Relève des e-mails : {r['nouveaux']} nouveau(x), {r['gardes']} gardé(s) sur le Mac.")
            redaction.reveiller()  # les nouveaux entrent tout de suite dans la file de préparation
    except Exception as e:  # noqa: BLE001  (la relève ne doit jamais faire tomber le QG)
        etat_releve["erreur"] = "relève en panne"
        journal(f"Relève des e-mails : {type(e).__name__}")
    finally:
        etat_releve["en_cours"] = False
        verrou_releve.release()


def releve_auto():
    """Toutes les 5 minutes tant que le QG tourne (et tout de suite au démarrage ou quand l'interrupteur est remis)."""
    while True:
        une_releve()
        reveil_releve.wait(RELEVE_TOUTES)
        reveil_releve.clear()


def _est_prive(reel):
    """Vrai si le chemin est dans un dossier privé. Le disque du Mac ignore les majuscules (« /entreprise/Prive/… » = le même
    dossier) : on compare donc les dossiers eux-mêmes (samefile), pas les noms (Léo, 2026-12-05)."""
    for x in (reel, *reel.parents):
        for d in PRIVES:
            try:
                if os.path.samefile(x, d):
                    return True
            except OSError:  # x ou d n'existe pas : rien à comparer
                pass
    return False


def _chainer(premier, reste):
    yield premier
    yield from reste


class GardeRedaction:
    """Pendant que l'agent de rédaction écrit : pas de relance du QG (Occupe) et Mac éveillé (Eveille)."""

    def __enter__(self):
        self.o, self.e = Occupe(), Eveille()
        self.o.__enter__()
        self.e.__enter__()

    def __exit__(self, *a):
        self.e.__exit__(*a)
        self.o.__exit__(*a)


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

    def messagerie_refus(self, jeton=True):
        """Garde-fou 10 : seulement le QG local. Rend un motif de refus, ou None si c'est bon."""
        if not self.client_address[0].startswith("127.") and self.client_address[0] != "::1":
            return "local seulement"
        if self.headers.get("Host", "") not in HOTES:  # contre le « rebinding » (un nom de domaine piégé qui pointe vers le Mac)
            return "hôte refusé"
        o = self.headers.get("Origin")
        if o is not None and o not in ORIGINES:
            return "origine refusée"
        if jeton and not hmac.compare_digest(self.headers.get("X-Adsmove-Jeton", "").encode(), JETON.encode()):
            return "jeton"
        return None

    def get_messagerie(self, chemin):
        refus = self.messagerie_refus(jeton=chemin != "/api/messagerie/jeton")
        if refus:
            return self.repondre(403, {"erreur": refus})
        if chemin == "/api/messagerie/jeton":
            return self.repondre(200, {"jeton": JETON})
        if chemin == "/api/messagerie":
            return self.repondre(200, liste_messagerie())
        try:  # refonte v2 (contrat livrables/technique/2026-12-05-emails-refonte/contrat.md §5)
            if chemin == "/api/messagerie/signature":  # la signature de Lucas (gardée sur le Mac, jamais dans le dépôt)
                return self.repondre(200, redaction.etat_signature())
            if chemin == "/api/messagerie/liste":
                q = parse_qs(urlparse(self.path).query)
                dossier, filtre = q.get("dossier", ["reception"])[0], q.get("filtre", ["atraiter"])[0]
                if dossier not in ("reception", "envoyes", "brouillons") or filtre not in ("atraiter", "tout"):
                    return self.repondre(400, {"erreur": "dossier ou filtre inconnu"})
                return self.repondre(200, redaction.liste(dossier, filtre))
            m = re.fullmatch(r"/api/messagerie/([0-9]{1,10}|n-[0-9a-f]{16}|s-[0-9]{1,10}|b-[0-9a-f]{16})(/flux)?", chemin)
            if m and m.group(2):
                return self.flux_messagerie(m.group(1))
            if m and not m.group(1).isdigit():
                x = redaction.fiche(m.group(1))
                return self.repondre(200, x) if x else self.repondre(404, {"erreur": "e-mail inconnu"})
        except (redaction.Refus, envoi.Refus) as r:
            return self.repondre(r.code, {"erreur": r.texte, **getattr(r, "plus", {})})
        try:  # étape 4 : adresses « De », brouillons, envoyés
            if chemin == "/api/messagerie/adresses":
                return self.repondre(200, {"de": envoi.adresses_de(), "envoi_actif": envoi.envoi_actif(),
                                           "envoyes_aujourdhui": envoi.envoyes_aujourdhui()})
            if chemin == "/api/messagerie/brouillons":
                return self.repondre(200, {"brouillons": [b for b in envoi.tous() if b["etat"] != "envoye"]})
            if chemin.startswith("/api/messagerie/brouillons/"):
                return self.repondre(200, envoi.lire(chemin.rsplit("/", 1)[-1]))
            if chemin == "/api/messagerie/envoyes":
                return self.repondre(200, {"envoyes": envoi.envoyes()})
            if chemin.startswith("/api/messagerie/envoyes/"):
                uid = chemin.rsplit("/", 1)[-1]
                x = envoi.fiche_envoye(int(uid)) if re.fullmatch(r"[0-9]{1,10}", uid) else None
                return self.repondre(200, x) if x else self.repondre(404, {"erreur": "e-mail inconnu"})
        except envoi.Refus as r:
            return self.repondre(r.code, {"erreur": r.texte})
        uid = chemin.rsplit("/", 1)[-1]
        x = fiche_messagerie(int(uid)) if re.fullmatch(r"[0-9]{1,10}", uid) else None
        if not x:
            return self.repondre(404, {"erreur": "e-mail inconnu"})
        # Ancienne fiche (écran v1) + champs du contrat v2 (email, avant, de_impose, etat, discussion, versions, travail, erreur) :
        # aucune clé en commun, l'écran actuel continue de marcher jusqu'à l'écran v2 de Sam. Ouvrir = « lu » (propre au QG).
        x.update(redaction.fiche(uid) or {})
        if not x.get("lu"):
            marquer_lu(int(uid), True)
            x["lu"] = True
        return self.repondre(200, x)

    def flux_messagerie(self, id):
        """Réponse en morceaux : une ligne JSON par événement, jusqu'à la fin du travail (contrat §5). Connexion fermée à la fin."""
        evs = redaction.flux(id)
        try:
            premier = next(evs)
        except StopIteration:
            premier = {"fin": True}
        self.close_connection = True
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        try:
            for ev in _chainer(premier, evs):
                self.wfile.write((json.dumps(ev, ensure_ascii=False) + "\n").encode("utf8"))
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass  # l'écran a fermé : il relira GET /api/messagerie/<id>
        return None

    def post_messagerie(self, chemin, corps):
        refus = self.messagerie_refus()
        if refus:
            return self.repondre(403, {"erreur": refus})
        try:
            x = json.loads(corps or b"{}")
        except ValueError:
            x = None
        if not isinstance(x, dict):
            return self.repondre(400, {"erreur": "demande illisible"})
        if chemin == "/api/messagerie/lu":
            uid, lu = x.get("uid"), x.get("lu")
            if type(uid) is not int or type(lu) is not bool or not (releve.MESSAGES / f"{uid}.json").exists():
                return self.repondre(404 if type(uid) is int and type(lu) is bool else 400, {"erreur": "e-mail inconnu"})
            marquer_lu(uid, lu)
            return self.repondre(200, {"uid": uid, "lu": lu})
        if chemin == "/api/messagerie/reglages":  # interrupteurs de la relève, de l'envoi et de la préparation (garde-fou 8)
            cles = ("releve", "envoi", "preparation")
            if not (set(cles) & set(x)) or any(type(x[k]) is not bool for k in cles if k in x):
                return self.repondre(400, {"erreur": "releve / envoi / preparation : vrai ou faux"})
            r = {**_lire_json(releve.DOSSIER / "reglages.json"), **{k: x[k] for k in cles if k in x}}
            _ecrire_prive(releve.DOSSIER / "reglages.json", r)
            for k, nom in (("releve", "Relève"), ("envoi", "Envoi"), ("preparation", "Préparation")):
                if k in x:
                    journal(f"{nom} des e-mails : {'remis en marche' if x[k] else 'coupé'} par Lucas.")
            if x.get("releve"):
                reveil_releve.set()
            if x.get("preparation"):
                redaction.reveiller()
            return self.repondre(200, {k: r.get(k, True) is not False for k in cles})
        try:  # refonte v2 (contrat §5) : nouvel e-mail, discussion avec l'agent, versions, envoi depuis l'adresse imposée
            if chemin == "/api/messagerie/signature":
                r = redaction.ecrire_signature(x)
                journal("Signature des e-mails : enregistrée par Lucas.")
                return self.repondre(200, r)
            if chemin == "/api/messagerie/nouveau":
                return self.repondre(200, redaction.nouveau(x))
            m = re.fullmatch(r"/api/messagerie/([0-9]{1,10}|n-[0-9a-f]{16})/(discuter|brouillon|revenir|prendre|envoyer|sans-reponse|reessayer)", chemin)
            if m:
                id, action = m.groups()
                if action == "discuter":
                    return self.repondre(202, redaction.discuter(id, x))
                if action == "reessayer":
                    return self.repondre(202, redaction.reessayer(id))
                if action == "envoyer":  # le clic de Lucas sur « Valider et envoyer » : seul chemin d'envoi de la refonte
                    code, r, alerte = redaction.envoyer(id, x)
                    ok = code == 200
                    journal(f"Messagerie : un e-mail {'envoyé' if ok else 'pas envoyé'} ({envoi.envoyes_aujourdhui()} aujourd'hui)"
                            + (f", {r['erreur']}." if r.get("erreur") else "."))  # jamais d'adresse, d'objet ni de texte
                    if alerte:
                        journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "message", "de": "qg", "a": "malo", "a_traiter": not ok,
                                           "texte": f"Messagerie : envoi {'parti mais ' if ok else ''}en échec ({r.get('erreur')}). "
                                                    "Brouillon gardé sur le Mac ; voir livrables/technique/2026-12-05-messagerie/envoi.md."})
                        construire()
                        if not ok:
                            distribuer()
                    return self.repondre(code, r)
                f = {"brouillon": lambda: redaction.brouillon(id, x), "revenir": lambda: redaction.revenir(id, x),
                     "prendre": lambda: redaction.prendre(id), "sans-reponse": lambda: redaction.sans_reponse(id)}[action]
                return self.repondre(200, f())
        except (redaction.Refus, envoi.Refus) as r:
            return self.repondre(r.code, {"erreur": r.texte, **getattr(r, "plus", {})})
        try:  # étape 4 : brouillons et envoi (garde-fous 1, 6, 11 sans plafond : décision de Lucas 2026-12-05)
            if chemin == "/api/messagerie/brouillon":  # créer ({"reponse_a": uid} pour répondre dans le fil) ou enregistrer ({"id": …})
                return self.repondre(200, envoi.modifier(x["id"], x) if x.get("id") else envoi.creer(x))
            if chemin == "/api/messagerie/brouillon/supprimer":
                envoi.supprimer(x.get("id"))
                return self.repondre(200, {"ok": True})
            if chemin == "/api/messagerie/envoyer":  # le clic de Lucas sur « Envoyer » : seul chemin d'envoi de la messagerie
                b, alerte = envoi.envoyer(x.get("id"), x)
                ok = b["etat"] == "envoye"
                journal(f"Messagerie : un e-mail {'envoyé' if ok else 'pas envoyé'} ({envoi.envoyes_aujourdhui()} aujourd'hui)"
                        + (f", {b['erreur']}." if b.get("erreur") else "."))  # jamais d'adresse, d'objet ni de texte
                if alerte:  # garde-fou 6 : alerte à Malo (sans contenu) ; refus du serveur = à traiter tout de suite
                    journal_qg.ecrire({"date": journal_qg.maintenant(), "type": "message", "de": "qg", "a": "malo", "a_traiter": not ok,
                                       "texte": f"Messagerie : envoi {'parti mais ' if ok else ''}en échec ({b.get('erreur')}). "
                                                "Brouillon gardé sur le Mac ; voir livrables/technique/2026-12-05-messagerie/envoi.md."})
                    construire()
                    if not ok:
                        distribuer()
                return self.repondre(200 if ok else 502, b)
        except envoi.Refus as r:
            return self.repondre(r.code, {"erreur": r.texte})
        return self.repondre(404, {"erreur": "inconnu"})

    # ---------- Prospection (contrat livrables/technique/2026-12-06-prospection/contrat.md §10) : même verrou que la messagerie ----------
    def get_prospection(self, chemin, requete):
        refus = self.messagerie_refus()
        if refus:
            return self.repondre(403, {"erreur": refus})
        q = {k: v[0] for k, v in parse_qs(requete, keep_blank_values=False).items()}
        try:
            if chemin == "/api/prospection":
                return self.repondre(200, prospection.vue())
            if chemin == "/api/prospection/annonceurs":
                return self.repondre(200, prospection.annonceurs(q))
            if chemin == "/api/prospection/conducteurs":
                return self.repondre(200, prospection.conducteurs(q))
            if chemin == "/api/prospection/lots":
                return self.repondre(200, {"lots": prospection.lots(20)})
            if chemin == "/api/prospection/opposition":
                return self.repondre(200, {"adresses": prospection.opposition()})
            m = re.fullmatch(r"/api/prospection/(annonceurs|conducteurs|lots)/([a-z0-9-]{1,40})", chemin)
            if m:
                genre, id = m.groups()
                f = {"annonceurs": prospection.annonceur, "conducteurs": prospection.conducteur, "lots": prospection.lot}[genre]
                return self.repondre(200, f(id))
        except (prospection.Refus, redaction.Refus, envoi.Refus) as r:
            return self.repondre(r.code, {"erreur": r.texte, **getattr(r, "plus", {})})
        return self.repondre(404, {"erreur": "inconnu"})

    def post_prospection(self, chemin, corps):
        refus = self.messagerie_refus()
        if refus:
            return self.repondre(403, {"erreur": refus})
        if corps is None:
            return self.repondre(413, {"erreur": "demande trop longue (64 Ko au plus)"})
        try:
            x = json.loads(corps or b"{}")
        except ValueError:
            x = None
        if not isinstance(x, dict):
            return self.repondre(400, {"erreur": "demande illisible"})
        P = prospection
        try:
            if chemin == "/api/prospection/recherche":
                return self.repondre(202, P.lancer_recherche(x))
            if chemin == "/api/prospection/recherche/arreter":
                return self.repondre(200, P.arreter())
            if chemin == "/api/prospection/reglages":
                return self.repondre(200, P.ecrire_reglages(x))
            if chemin == "/api/prospection/opposition":
                return self.repondre(200, P.ajouter_opposition(x))
            if chemin == "/api/prospection/conducteurs/nouveau":
                return self.repondre(201, P.nouveau_conducteur(x))
            m = re.fullmatch(r"/api/prospection/annonceurs/([a-z0-9-]{1,40})/(statut|modifier|accord|reverifier|preparer|choisir)", chemin)
            if m:
                id, action = m.groups()
                if action == "preparer":
                    return self.repondre(201, P.preparer(id, x))
                f = {"statut": P.statut_annonceur, "modifier": P.modifier_annonceur, "accord": P.accord, "reverifier": P.reverifier,
                     "choisir": P.choisir}[action]
                return self.repondre(200, f(id, x))
            m = re.fullmatch(r"/api/prospection/conducteurs/([a-z0-9-]{1,40})/(statut|modifier)", chemin)
            if m:
                id, action = m.groups()
                return self.repondre(200, (P.statut_conducteur if action == "statut" else P.modifier_conducteur)(id, x))
        except (P.Refus, redaction.Refus, envoi.Refus) as r:
            return self.repondre(r.code, {"erreur": r.texte, **getattr(r, "plus", {})})
        return self.repondre(404, {"erreur": "inconnu"})

    def translate_path(self, path):
        """/qg/… vient de la copie servie (voir copier_qg) : le travail en cours d'un agent n'arrive jamais à moitié chez Lucas."""
        p = Path(super().translate_path(path))
        reel = p.resolve()
        if _est_prive(reel):  # e-mails du Mac : seulement par les routes /api/messagerie
            return str(RACINE / "entreprise" / ".introuvable")
        try:
            return str(QG_SERVI / p.relative_to(QG_VRAI))
        except ValueError:
            return str(p)

    def do_HEAD(self):
        if hote_refuse(self):
            return None
        return super().do_HEAD()

    def do_GET(self):
        if hote_refuse(self):
            return None
        chemin = urlparse(self.path).path
        if chemin == "/api/messagerie" or chemin.startswith("/api/messagerie/"):
            return self.get_messagerie(chemin)
        if chemin == "/api/prospection" or chemin.startswith("/api/prospection/"):
            return self.get_prospection(chemin, urlparse(self.path).query)
        if urlparse(self.path).path == "/entreprise/etat.json":  # + les e-mails, gardés sur le Mac (jamais dans le fichier publié)
            try:
                e = json.loads((RACINE / "entreprise" / "etat.json").read_text(encoding="utf8"))
                e["courriers"] = courriers.tous()
                e["limite"] = limite_pour_etat()  # seulement en local (le fichier publié ne la connaît pas)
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
                                       "code": etat_code(), "statut": (STATUT_MAX.read_text(encoding="utf8").strip() if maxs and STATUT_MAX.exists() else None),
                                       "maj_locale": maj.stat().st_mtime if maj.exists() else None, "sauvegarde": sauvegarde,
                                       "apercus": {n: f"http://localhost:{a['port']}/" for n, a in apercus.items()},
                                       "taches": taches_suivies(), "limite": limite_pour_etat()})
        return super().do_GET()

    def do_POST(self):
        if hote_refuse(self):
            return None
        with Occupe():
            return self.poster()

    def poster(self):
        if not self.client_address[0].startswith("127.") and self.client_address[0] != "::1":
            return self.repondre(403, {"erreur": "local seulement"})
        u = urlparse(self.path)
        if u.path.startswith("/api/prospection/"):  # corps JSON de 64 Ko au plus (contrat §10) : au-delà, 413 sans le garder
            try:
                n = int(self.headers.get("Content-Length", 0))
            except ValueError:
                n = -1
            if n < 0 or n > 10_000_000:
                self.close_connection = True
                return self.repondre(413, {"erreur": "demande trop longue (64 Ko au plus)"})
            corps = self.rfile.read(n)
            return self.post_prospection(u.path, corps if n <= prospection.MAX_CORPS else None)
        corps = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        horo = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H-%M-%S-%f")
        if u.path.startswith("/api/messagerie/"):
            return self.post_messagerie(u.path, corps)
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
            e = etat_qg()  # on revérifie TOUT au moment du clic (2026-12-05 : Lucas avait cliqué sur une version pas finie)
            if not e["prete"]:
                journal(f"Clic sur les flèches refusé : version pas prête ({e['pourquoi']}).")
                return self.repondre(409, {"erreur": "pas encore prête", **e})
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
    charger_limite()  # une limite vue avant une relance ou une coupure reste valable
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
    threading.Thread(target=releve_auto, daemon=True).start()  # aussi après une relance (même piège que reprise_finie)
    redaction.CLAUDE, redaction.GARDE = CLAUDE, GardeRedaction
    threading.Thread(target=redaction.boucle, daemon=True).start()  # file de préparation des e-mails (aussi après une relance)
    prospection.CLAUDE, prospection.GARDE, prospection.JOURNAL = CLAUDE, GardeRedaction, journal
    prospection.APRES_CHANGEMENT = construire_bientot  # compteurs publics → etat.json (nombres seulement)
    redaction.AUTRE = prospection.lot_tourne  # un seul claude -p de fond : pendant un lot, la rédaction ne prépare que pour Lucas
    threading.Thread(target=prospection.boucle, daemon=True).start()  # recherche de prospects (interrupteur éteint par défaut)
    distribuer()
    if not relancee:
        print(f"\n  QG adsmove en local : http://localhost:{PORT}/qg/\n  Max répond ici en quelques secondes. Laisse cette fenêtre ouverte (Ctrl+C pour arrêter).\n", flush=True)
    serveur = ThreadingHTTPServer(("127.0.0.1", PORT), QG)  # en écoute dès ici
    if relancee:  # seulement après une vraie relance (jamais au premier lancement par lancer.sh ; QG_ESSAI est sorti plus haut)
        threading.Thread(target=controle_apres_relance, daemon=True).start()
    serveur.serve_forever()
