"""Banc serveur « retirer » (Sam, 2026-12-06) : journal de test, jamais le vrai journal."""
import json, os, sys, tempfile, shutil
from pathlib import Path
R = Path(__file__).resolve().parents[3]
tmp = Path(tempfile.mkdtemp()); j = tmp / "journal.jsonl"; shutil.copy(R / "entreprise/journal.jsonl", j)
os.environ["QG_JOURNAL_TEST"] = str(j); sys.path.insert(0, str(R / "outils"))
import qg
qg.BOITE = tmp / "boite"; qg.BOITE.mkdir()
ok_n = ko = 0
def v(titre, c):
    global ok_n, ko
    ok_n += bool(c); ko += (not c); print(("OK " if c else "KO ") + titre)
I = "test-retirer-zz"; D = "2026-12-06T08:00:00+01:00"
qg.ecrire({"date": D, "type": "tache", "de": "sam", "id": I, "etat": "en cours", "texte": "fausse tâche"})
qg.ecrire({"date": D, "type": "tache", "de": "sam", "id": I, "etat": "bloqué", "texte": "fausse tâche", "pourquoi": "test"})
for n in (1, 2): qg.ecrire({"date": D, "type": "relance", "de": "lucas", "id": I, "agent": "sam", "relances": n})
J = lambda: qg.lire_journal()[0]
e = next((x for x in qg.echecs(J(), qg._ags(J())) if x["id"] == I), None)
v("la fausse tâche est en échec, 2 relances", e and e["relances"] == 2)
v("trace réclamée avant retrait", any(r["id"] == I for r in qg.erreurs_sans_trace(J(), qg._ags(J()))))
# ordre par la boîte, comme le bouton du QG
(qg.BOITE / "a.json").write_text(json.dumps({"type": "retirer", "id": I}))
qg.verser()
der = [x for x in J() if x.get("id") == I and x.get("type") == "tache"][-1]
v("ligne ajoutée : annulé, confie_par lucas, motif", der["etat"] == "annulé" and der["confie_par"] == "lucas" and der["pourquoi"] == "retirée par Lucas" and der["de"] == "sam")
v("plus dans les échecs", not any(x["id"] == I for x in qg.echecs(J(), qg._ags(J()))))
v("relance refusée", qg.relancer(I)[0] is False)
v("2e retrait refusé", qg.retirer(I)[0] is False)
v("pas dans les piles", not any(t["id"] == I for p in qg.file_attente(J()).values() for t in p))
v("pas en reprise", not any(c["id"] == I for c in qg.candidates_reprise(J())))
v("plus de trace réclamée", not any(r["id"] == I for r in qg.erreurs_sans_trace(J(), qg._ags(J()))))
v("rien de supprimé du journal", sum(1 for x in J() if x.get("id") == I) == 5)
# tâche relancée entre-temps (en attente) : retrait refusé côté serveur, message à Lucas
I2 = "test-retirer-yy"
qg.ecrire({"date": D, "type": "tache", "de": "sam", "id": I2, "etat": "bloqué", "texte": "autre"})
qg.ecrire({"date": D, "type": "tache", "de": "sam", "id": I2, "etat": "en attente", "texte": "autre"})
(qg.BOITE / "b.json").write_text(json.dumps({"type": "retirer", "id": I2})); qg.verser()
v("tâche plus en échec : retrait refusé", [x for x in J() if x.get("id") == I2 and x.get("type") == "tache"][-1]["etat"] == "en attente")
v("refus expliqué à Lucas", any(x.get("type") == "message" and I2 in x.get("texte", "") for x in J()))
v("boîte vidée", not list(qg.BOITE.glob("*.json")))
shutil.rmtree(tmp); print(f"{ok_n}/{ok_n + ko}"); sys.exit(1 if ko else 0)
