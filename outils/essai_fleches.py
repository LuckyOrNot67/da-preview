#!/usr/bin/env python3
"""Essai de la règle des flèches du QG (outils/local.py, etat_qg) : elles ne s'allument QUE quand tout est fini et vérifié.

Usage : python3 outils/essai_fleches.py   (code 0 = tout bon)

Règle de Lucas (2026-12-05) : « les flèches, je dois pouvoir cliquer dessus quand tout est bon ». Travaille sur un journal et des
dossiers temporaires : le vrai journal, qg/ et la copie servie à Lucas ne sont jamais touchés. Aucun serveur lancé.
"""
import datetime, json, os, sys, tempfile, time
from pathlib import Path
from zoneinfo import ZoneInfo

TMP = Path(tempfile.mkdtemp(prefix="essai-fleches-"))
os.environ["QG_JOURNAL_TEST"] = str(TMP / "journal.jsonl")  # avant l'import : qg.py lit cette variable au chargement
sys.path.insert(0, str(Path(__file__).resolve().parent))
import local  # noqa: E402
import qg as journal_qg  # noqa: E402

local.construire = lambda *a, **k: None  # pas de reconstruction d'etat.json pendant l'essai
local.journal = lambda *a, **k: None
local.distribuer = lambda *a, **k: None  # jamais de vrai Max lancé pendant l'essai
VRAI, SERVI = TMP / "qg", TMP / "servi"
local.QG_VRAI, local.QG_SERVI, local.QG_VALIDE = VRAI, SERVI, TMP / ".qg-valide"
for d, txt in ((VRAI, "nouveau"), (SERVI, "ancien")):
    d.mkdir()
    (d / "qg.js").write_text(txt)
vieux = time.time() - 4000  # qg/ modifié AVANT les tâches QG des cas ci-dessous (sinon « qg/ a changé sans tâche QG »)
os.utime(VRAI / "qg.js", (vieux, vieux))
NOUVELLE = journal_qg.version_qg(VRAI)
T = time.time()


def date(il_y_a_s):
    return datetime.datetime.fromtimestamp(T - il_y_a_s, ZoneInfo("Europe/Brussels")).isoformat(timespec="seconds")


def journal_de(*lignes):
    Path(os.environ["QG_JOURNAL_TEST"]).write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in lignes))


def valider(version=NOUVELLE):
    local.QG_VALIDE.write_text(json.dumps({"version": version}))


resultats = []


def cas(titre, attendu):
    e = local.etat_qg(T)
    ok = e["prete"] == attendu
    resultats.append(ok)
    print(("OK   " if ok else "ECHEC"), titre, "→", "flèches" if e["prete"] else f"pas de flèches ({e['pourquoi']})")


fini = {"date": date(600), "type": "tache", "de": "sam", "id": "t1", "etat": "fait"}

valider()
journal_de(fini)
cas("travail fini depuis 10 min, version validée", True)

journal_de({"date": date(600), "type": "tache", "de": "sam", "id": "t1", "etat": "en cours"})
cas("tâche Technique ouverte SANS agent qui tourne (l'ancien contournement)", False)

journal_de({"date": date(600), "type": "tache", "de": "leo", "id": "relire", "etat": "en attente"})
cas("relecture confiée en attente", False)

journal_de({"date": date(3600), "type": "tache", "de": "sam", "id": "t1", "etat": "en cours"})
cas("tâche oubliée (rien depuis 1 h)", True)

journal_de({"date": date(60), "type": "tache", "de": "sam", "id": "t1", "etat": "fait"})
cas("tâche finie il y a 1 min (trou avant la relecture)", False)

journal_de(fini)
local.travailleurs["malo"] = {"id": "x", "zones": set()}
cas("un agent Technique tourne", False)
local.travailleurs.clear()

local.maxs["p"] = {"depuis": T, "pour": ["leo"]}
cas("Max prépare du travail pour Léo", False)
local.maxs.clear()

local.travailleurs["lea"] = {"id": "x", "zones": set()}
cas("seule la Prospection travaille", True)
local.travailleurs.clear()

valider("autre")
cas("version pas validée par tester_qg.py", False)
valider()

os.utime(VRAI / "qg.js", (T - 5, T - 5))
cas("qg/ modifié il y a 5 s", False)
os.utime(VRAI / "qg.js", (vieux, vieux))

cle = next(iter(local.EMPREINTE))
ancien = local.EMPREINTE[cle]
local.EMPREINTE[cle] = "pas-le-code-sur-le-disque"
cas("serveur local pas encore reparti sur son nouveau code", False)
local.EMPREINTE[cle] = ancien

local.qg_refusee["version"] = NOUVELLE
cas("version qui n'a pas démarré chez Lucas", False)
local.qg_refusee["version"] = None

# ---- Zone des tâches (décision du duo Axel + Léo, 2026-12-05) : seules les tâches qui touchent le QG bloquent les flèches ----
def tache(qui, tid, etat, il_y_a, zone=None):
    x = {"date": date(il_y_a), "type": "tache", "de": qui, "id": tid, "etat": etat}
    if zone:
        x["zone"] = zone
    return x


journal_de(fini, tache("malo", "h", "en attente", 300, "hors-qg"), tache("malo", "h", "en cours", 290))
local.travailleurs["malo"] = {"id": "h", "zones": {"technique"}}
cas("zone hors-qg : Malo tourne sur une tâche hors-qg (zone donnée à la mise en pile)", True)
journal_de(fini, tache("malo", "h", "en cours", 290, "qg"))
cas("zone qg : Malo tourne sur une tâche qg", False)
journal_de(fini, tache("malo", "h", "en cours", 290))
cas("sans zone : Malo tourne (bloque comme avant)", False)
journal_de(fini, tache("malo", "h", "en cours", 290, "outils"))
cas("zone inconnue « outils » = qg", False)
journal_de(fini, tache("malo", "h", "en cours", 290, "outils,hors-qg"))
cas("zone « outils,hors-qg » : chantier outils, hors QG", True)
journal_de(fini, tache("malo", "autre", "en cours", 290, "hors-qg"))
cas("Malo tourne sur une tâche absente du journal = qg", False)
local.travailleurs.clear()

journal_de(fini, tache("malo", "h", "en cours", 290, "hors-qg"))
cas("tâche hors-qg ouverte, personne ne tourne", True)
journal_de(fini, tache("malo", "h", "fait", 60, "hors-qg"), {"date": date(30), "type": "message", "de": "malo", "a": "max", "texte": "x"})
cas("tâche hors-qg finie il y a 1 min + message : pas de fenêtre de 3 min", True)
journal_de(fini, tache("sam", "q", "fait", 60, "qg"))
cas("tâche qg finie il y a 1 min : fenêtre de 3 min", False)
journal_de(fini, {"date": date(30), "type": "message", "de": "axel", "a": "max", "texte": "x"})
cas("message Technique sans tâche connue il y a 30 s = qg", False)
journal_de(fini, tache("malo", "h", "fait", 900, "hors-qg"), tache("malo", "h", "en cours", 290))
cas("id hors-qg fermé puis rouvert sans zone = qg", False)

local.maxs["p"] = {"depuis": T, "pour": ["malo"]}
journal_de(fini)
cas("Max prépare du travail pour Malo (inchangé)", False)
local.maxs.clear()

os.utime(VRAI / "qg.js", (T - 120, T - 120))
journal_de(fini, tache("malo", "h", "en cours", 600, "hors-qg"))
cas("qg/ modifié pendant une tâche hors-qg, aucune tâche qg ouverte", False)
journal_de(fini, tache("malo", "h", "en cours", 600, "hors-qg"), tache("sam", "q", "en attente", 60, "qg"),
           tache("sam", "q", "fait", 50))
cas("… puis une tâche qg l'a reprise (finie, 50 s) : fenêtre de 3 min", False)
os.utime(VRAI / "qg.js", (T - 700, T - 700))
journal_de(fini, tache("malo", "h", "en cours", 900, "hors-qg"), tache("malo", "h", "fait", 650),
           tache("sam", "q", "en attente", 500, "qg"), tache("sam", "q", "fait", 300))
cas("qg/ modifié à 700 s pendant hors-qg, tâche qg ouverte APRÈS et finie il y a 5 min", True)
journal_de(tache("sam", "t1", "fait", 3000), tache("malo", "h", "en cours", 900, "hors-qg"), tache("malo", "h", "fait", 650))
cas("même chose sans la tâche qg qui reprend (dernière tâche qg finie AVANT la modif)", False)
os.utime(VRAI / "qg.js", (vieux, vieux))

# rapport à Max et Axel : version non validée + 30 min sans activité Technique (une seule fois)
valider("autre")
journal_de({"date": date(3600), "type": "tache", "de": "sam", "id": "t1", "etat": "fait"})
r1, r2 = local.alerte_version_non_validee(T), local.alerte_version_non_validee(T)
lignes = [json.loads(x) for x in Path(os.environ["QG_JOURNAL_TEST"]).read_text().splitlines()]
dest = sorted(x["a"] for x in lignes if x.get("de") == "qg")
ok = r1 and not r2 and dest == ["axel", "max"]
resultats.append(ok)
print(("OK   " if ok else "ECHEC"), "version non validée 30 min : rapport à Max et Axel, une fois, pas à Lucas", dest)
local.version_non_validee["signalee"] = None
journal_de({"date": date(60), "type": "message", "de": "sam", "a": "max", "texte": "x"})
ok = not local.alerte_version_non_validee(T)
resultats.append(ok)
print(("OK   " if ok else "ECHEC"), "version non validée mais la Technique travaille : pas de rapport")

# relecture de Léo (2026-12-05) : version VALIDÉE mais bloquée (qg/ changé par une tâche hors-qg), Technique calme 30 min → rapport
local.version_non_validee["signalee"] = None
valider()
os.utime(VRAI / "qg.js", (T - 2400, T - 2400))
journal_de(tache("sam", "t1", "fait", 5000), tache("malo", "h", "en cours", 3000, "hors-qg"), tache("malo", "h", "fait", 2000))
avant = len(Path(os.environ["QG_JOURNAL_TEST"]).read_text().splitlines())
r1, r2 = local.alerte_version_non_validee(T), local.alerte_version_non_validee(T)
lignes = [json.loads(x) for x in Path(os.environ["QG_JOURNAL_TEST"]).read_text().splitlines()[avant:]]
ok = r1 and not r2 and sorted(x["a"] for x in lignes) == ["axel", "max"] and "hors-qg" in lignes[0]["texte"]
resultats.append(ok)
print(("OK   " if ok else "ECHEC"), "version validée bloquée par un changement hors-qg, 30 min calme : rapport à Max et Axel, une fois")
local.version_non_validee["signalee"] = None
journal_de(tache("malo", "h", "en cours", 3000, "hors-qg"), tache("malo", "h", "fait", 2000), tache("sam", "q", "fait", 1900, "qg"))
ok = not local.alerte_version_non_validee(T)
resultats.append(ok)
print(("OK   " if ok else "ECHEC"), "même chose mais une tâche qg l'a reprise : pas de rapport (flèches possibles)")
os.utime(VRAI / "qg.js", (vieux, vieux))

print(f"\n{sum(resultats)}/{len(resultats)} cas bons.")
sys.exit(0 if all(resultats) else 1)
