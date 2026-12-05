"""Relecture Léo (2026-12-05) : file_attente / cycle_tache / id_ferme / taches_suspectes de outils/qg.py sur les lignes du test des durées."""
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(RACINE / "outils"))
import qg  # noqa: E402
import tester_qg  # noqa: E402

L = tester_qg.lignes_durees()
ok = True


def voir(nom, cond):
    global ok
    ok &= bool(cond)
    print("OK  " if cond else "FAUX", nom)


piles = qg.file_attente(L)
voir("pile malo = A, B, C", [x["id"] for x in piles.get("malo", [])] == ["TEST-DUREE-pileA", "TEST-DUREE-pileB", "TEST-DUREE-pileC"])
c = piles["malo"][2]
voir("pileC rouverte : entree = debut = ligne de réouverture (1 min)", c["entree"] == c["debut"] == L[12]["date"])
r = qg.cycle_de("tom", "TEST-DUREE-rouvert", L)
voir("rouvert : debut_cours = 5 min", r["debut_cours"] == L[2]["date"])
a = qg.cycle_de("zoe", "TEST-DUREE-attente", L)
voir("attente→cours : debut_cours = 3 min, entree = 25 min", a["debut_cours"] == L[4]["date"] and a["entree"] == L[3]["date"])
b = qg.cycle_de("nino", "TEST-DUREE-bloque", L)
voir("bloqué→cours : debut_cours = 40 min", b["debut_cours"] == L[5]["date"])
voir("id_ferme : rouvert pas fermé, pileC pas fermée", not qg.id_ferme(L, "tom", "TEST-DUREE-rouvert") and not qg.id_ferme(L, "malo", "TEST-DUREE-pileC"))
voir("id_ferme : vrai après fait", qg.id_ferme(L[:2], "tom", "TEST-DUREE-rouvert"))
sus = {s["id"] for s in qg.taches_suspectes(L)}
voir("sans nouvelle : jade oui, lina (fichier il y a 4 min) non", "TEST-DUREE-silence" in sus and "TEST-DUREE-fichiers" not in sus)
print("TOUT OK" if ok else "ÉCHEC")
