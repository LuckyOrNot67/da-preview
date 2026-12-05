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
VRAI, SERVI = TMP / "qg", TMP / "servi"
local.QG_VRAI, local.QG_SERVI, local.QG_VALIDE = VRAI, SERVI, TMP / ".qg-valide"
for d, txt in ((VRAI, "nouveau"), (SERVI, "ancien")):
    d.mkdir()
    (d / "qg.js").write_text(txt)
vieux = time.time() - 120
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

print(f"\n{sum(resultats)}/{len(resultats)} cas bons.")
sys.exit(0 if all(resultats) else 1)
