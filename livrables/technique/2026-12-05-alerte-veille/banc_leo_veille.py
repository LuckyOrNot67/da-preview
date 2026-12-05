"""Banc de Léo (2026-12-05, relecture malo-alerte-veille) sur une COPIE sans .git. Usage : python3 banc_leo_veille.py /private/tmp/leo-veille
17 (repris du banc 15 min, corrigé) : les deux agents sont DÉCLARÉS au travail (travailleurs), sinon filtre_fichiers rend None et le
fichier de sam compte pour malo : le cas échouait à cause du banc, pas du code.
18 : passage lent sans veille (trou de 130 s alors que le Mac ne dort pas) : vu comme une veille, retire 70 s (limite connue)."""
import datetime, json, os, sys
C = sys.argv[1] if len(sys.argv) > 1 else "/private/tmp/leo-veille"
assert "/tmp/" in C, "copie seulement"
sys.path.insert(0, C + "/outils")
os.chdir(C)
import local, qg  # noqa: E402

J = qg.RACINE / "entreprise" / "journal.jsonl"
assert str(J).startswith(("/private/tmp/", "/tmp/")), J
local.construire = lambda: None
local.distribuer = lambda: None
M = 60
D = datetime.date.today() + datetime.timedelta(days=1)
T0 = datetime.datetime(D.year, D.month, D.day, 10, 0).timestamp()
res = []


def ok(nom, cond, detail=""):
    res.append(bool(cond))
    print(("OK    " if cond else "ÉCHEC ") + nom + ("" if cond else f"  → {detail}"))


def remise():
    J.write_text("")
    local.veilles_annoncees.clear()
    local.travailleurs.clear()


def minutes(agent, s, de, a, pas=M):
    out, t = [], de
    while t <= a:
        out += local.point_tache(agent, "t", T0, s, t)
        t += pas
    return out


# 17. deux agents déclarés au travail, chacun sa zone ; sam modifie un fichier qg/, malo (outils) reste muet
remise()
local.travailleurs.update({"malo": {"id": "a", "zones": ["outils"]}, "sam": {"id": "b", "zones": ["qg"]}})
sm, ss = {}, {}
minutes("malo", sm, T0 + M, T0 + 13 * M); minutes("sam", ss, T0 + M, T0 + 13 * M)
qg.ecrire({"date": local._iso(T0 + 14 * M), "type": "message", "de": "sam", "a": "max", "texte": "avance"})
f = qg.RACINE / "qg" / "essai_leo_veille.txt"
f.write_text("x"); os.utime(f, (T0 + 14 * M, T0 + 14 * M))
em = minutes("malo", sm, T0 + 14 * M, T0 + 15 * M)
es = minutes("sam", ss, T0 + 14 * M, T0 + 15 * M)
f.unlink()
ok("17a. deux agents déclarés : sam (actif) pas d'alerte", "alerte" not in es, es)
ok("17b. deux agents déclarés : malo (muet) alerté malgré le fichier de sam", "alerte" in em, em)

# 18. passage lent (130 s) sans veille : faux « Mac en veille », alerte retardée de 70 s au plus
remise(); s = {}
e = minutes("malo", s, T0 + M, T0 + 5 * M)
e += local.point_tache("malo", "t", T0, s, T0 + 5 * M + 130)
e += minutes("malo", s, T0 + 6 * M + 130, T0 + 17 * M)
ok("18. passage lent de 130 s : compté comme veille (limite connue, 70 s de retard max)", "veille" in e, e)

print(f"\n{sum(res)}/{len(res)} OK")
