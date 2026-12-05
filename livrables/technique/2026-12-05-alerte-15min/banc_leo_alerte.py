"""Banc de Léo (2026-12-05) : point auto + alerte 15 min de local.py, sur la COPIE /private/tmp/leo-alerte. Horloge simulée dans le futur."""
import datetime, json, os, sys, time
C = "/private/tmp/leo-alerte"
sys.path.insert(0, C + "/outils")
os.chdir(C)
import local, qg  # noqa: E402

J = qg.RACINE / "entreprise" / "journal.jsonl"
appels = {"distribuer": 0}
local.construire = lambda: None
local.distribuer = lambda: appels.__setitem__("distribuer", appels["distribuer"] + 1)
res = []


def ok(nom, cond, detail=""):
    res.append(bool(cond))
    print(("OK    " if cond else "ÉCHEC ") + nom + ("" if cond else f"  → {detail}"))


def lignes():
    return [json.loads(l) for l in J.read_text().splitlines() if l.strip()]


def iso(t):
    return datetime.datetime.fromtimestamp(t).astimezone().isoformat(timespec="seconds")


def ligne_agent(agent, t):
    qg.ecrire({"date": iso(t), "type": "message", "de": agent, "a": "max", "texte": "avance"})


def toucher(chemin, t):
    p = qg.RACINE / chemin
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text("x")
    os.utime(p, (t, t))


def remise():
    J.write_text("")
    appels["distribuer"] = 0


T0 = time.time() + 7200  # dans le futur : aucun fichier de la copie n'est plus récent
M = 60

# --- malo seul
remise(); s = {}
ok("1. 9 min : rien", local.point_tache("malo", "t", T0, s, T0 + 9 * M) == [])
e = local.point_tache("malo", "t", T0, s, T0 + 10 * M)
L = lignes()
ok("2. 10 min : point auto", e == ["point"] and L[-1]["de"] == "qg" and L[-1].get("auto") and not L[-1].get("a_traiter"), L[-1:])
ok("3. point auto : Max pas réveillé (distribuer 0, rien à prendre)", appels["distribuer"] == 0 and qg.prendre("essai") == [])
ok("4. 14 min : pas d'alerte", local.point_tache("malo", "t", T0, s, T0 + 14 * M) == [])
e = local.point_tache("malo", "t", T0, s, T0 + 15 * M); L = lignes()
al = [x for x in L if x.get("alerte")]
ok("5. 15 min : alerte à leo cc axel, à traiter, Max réveillé", e == ["alerte"] and al and al[-1]["a"] == "leo" and al[-1]["cc"] == ["axel"]
   and al[-1].get("a_traiter") and appels["distribuer"] == 1, al)
ok("6. 16 min : pas de 2e alerte", local.point_tache("malo", "t", T0, s, T0 + 16 * M) == [])
ok("7. 20 min : 2e point auto seulement", local.point_tache("malo", "t", T0, s, T0 + 20 * M) == ["point"])
ligne_agent("malo", T0 + 21 * M)
ok("8. l'agent reparle : réarmée, pas d'alerte", local.point_tache("malo", "t", T0, s, T0 + 22 * M) == [] and not s.get("alerte"))
ok("9. 15 min après sa ligne : nouvelle alerte", "alerte" in local.point_tache("malo", "t", T0, s, T0 + 36 * M))

# --- fichier modifié = activité ; fichiers générés ignorés
remise(); s = {}
toucher("outils/essai_leo.txt", T0 + 12 * M)
ok("10. fichier modifié à 12 min : pas d'alerte à 20 min", "alerte" not in local.point_tache("malo", "t", T0, s, T0 + 20 * M))
ok("11. ... alerte à 27 min", "alerte" in local.point_tache("malo", "t", T0, s, T0 + 27 * M))
os.remove(qg.RACINE / "outils/essai_leo.txt")
remise(); s = {}
toucher("cerveau/index.md", T0 + 12 * M); toucher("entreprise/etat.json", T0 + 13 * M)
ok("12. index du cerveau / entreprise ignorés : alerte à 15 min", "alerte" in local.point_tache("malo", "t", T0, s, T0 + 15 * M))

# --- lignes auto qui ne comptent pas comme nouvelles de l'agent
remise(); s = {}
qg.ecrire({"date": iso(T0 + 5 * M), "type": "rapport", "de": "malo", "a": "max", "auto": True, "texte": "x"})
ok("13. ligne auto:true au nom de l'agent : ne compte pas", local.derniere_ligne_de("malo", T0) == T0)

# --- duo par pôle
for agent, attendu in [("lea", ("noah", ["hugo"])), ("tom", ("jade", ["iris"])), ("lina", ("eva", ["paul"]))]:
    remise()
    local.point_tache(agent, "t", T0, {}, T0 + 15 * M)
    a = [x for x in lignes() if x.get("alerte")][-1]
    ok(f"14. {agent} → {attendu[0]} cc {attendu[1][0]}", (a["a"], a["cc"]) == attendu, (a["a"], a["cc"]))

# --- bras droit bloqué → manager
for agent, man in [("leo", "axel"), ("noah", "hugo"), ("jade", "iris"), ("eva", "paul")]:
    remise()
    local.point_tache(agent, "t", T0, {}, T0 + 15 * M)
    a = [x for x in lignes() if x.get("alerte")][-1]
    ok(f"15. bras droit {agent} bloqué → alerte à {man}", a["a"] == man and a["a"] != agent, (a["a"], a["cc"]))

# --- deux agents en même temps
remise(); sm, ss = {}, {}
ligne_agent("sam", T0 + 14 * M); toucher("qg/essai_sam_leo.txt", T0 + 14 * M)
em = local.point_tache("malo", "a", T0, sm, T0 + 15 * M)
es = local.point_tache("sam", "b", T0, ss, T0 + 15 * M)
os.remove(qg.RACINE / "qg/essai_sam_leo.txt")
ok("16. deux agents : sam (actif) pas d'alerte", "alerte" not in es, es)
ok("17. deux agents : malo (muet) alerté malgré le fichier de sam", "alerte" in em, f"{em} (fichier de sam compté pour malo)")
print(f"\n{sum(res)}/{len(res)} OK")
