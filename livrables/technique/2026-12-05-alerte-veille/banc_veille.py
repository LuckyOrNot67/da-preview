"""Banc de Malo (2026-12-05) : alerte 15 min de local.py et veille du Mac. Sur une COPIE sans .git (jamais le serveur 4400).
Usage : python3 banc_veille.py /private/tmp/malo-veille
Horloge simulée demain (aucun fichier de la copie n'est plus récent) ; un passage par minute, comme suivre_tache."""
import datetime, json, os, sys
C = sys.argv[1] if len(sys.argv) > 1 else "/private/tmp/malo-veille"
assert "/tmp/" in C, "copie seulement"
sys.path.insert(0, C + "/outils")
os.chdir(C)
import local, qg  # noqa: E402

J = qg.RACINE / "entreprise" / "journal.jsonl"
assert str(J).startswith(("/private/tmp/", "/tmp/")), J
appels = {"distribuer": 0}
local.construire = lambda: None
local.distribuer = lambda: appels.__setitem__("distribuer", appels["distribuer"] + 1)
res = []
M = 60
DEMAIN = datetime.date.today() + datetime.timedelta(days=1)


def h(hm, sec=0):
    hh, mm = map(int, hm.split(":"))
    return datetime.datetime(DEMAIN.year, DEMAIN.month, DEMAIN.day, hh, mm, sec).timestamp()


def ok(nom, cond, detail=""):
    res.append(bool(cond))
    print(("OK    " if cond else "ÉCHEC ") + nom + ("" if cond else f"  → {detail}"))


def lignes():
    return [json.loads(l) for l in J.read_text().splitlines() if l.strip()]


def ligne_agent(agent, t):
    qg.ecrire({"date": local._iso(t), "type": "message", "de": agent, "a": "max", "texte": "avance"})


def remise():
    J.write_text("")
    appels["distribuer"] = 0
    local.veilles_annoncees.clear()


def passages(agent, debut, s, temps):
    """Appelle point_tache à chaque heure de `temps` ; rend [(heure, types écrits)] des passages qui ont écrit."""
    out = []
    for t in temps:
        e = local.point_tache(agent, "t", debut, s, t)
        if e:
            out.append((t, e))
    return out


def chaque_minute(de, a):
    t, l = de, []
    while t <= a:
        l.append(t)
        t += M
    return l


def quand_alerte(e):
    """Heure simulée (HH:MM:SS) des passages qui ont écrit une alerte (la ligne du journal porte l'heure réelle)."""
    return [local.datetime.datetime.fromtimestamp(t).strftime("%H:%M:%S") for t, x in e if "alerte" in x]


def alertes():
    return [x for x in lignes() if x.get("alerte")]


def veilles():
    return [x for x in lignes() if x.get("veille")]


# ---- 1. Cas réel du 12-05 : tâche lancée 12:51:03, dernière activité 12:52:00, veille ~12:52-13:32 avec réveils brefs
# 13:07, 13:23, 13:31 (pmset), réveil complet 13:32. Avant : alerte à tort à 13:23:17 (« 31 min sans avancer »).
remise(); s = {}
debut = h("12:51", 3)
ligne_agent("malo", h("12:52"))
temps = chaque_minute(debut + M, h("12:52", 30)) + [h("13:07", 10), h("13:23", 17), h("13:31", 10)] + chaque_minute(h("13:32", 30), h("13:32", 30))
ecrits = passages("malo", debut, s, temps)
ok("1a. veille du jour : aucune alerte pendant ni au réveil", not alertes(), alertes())
V = veilles()
ok("1b. veille du jour : 3 lignes « Mac en veille » (réveils brefs 13:07, 13:23, 13:31)", len(V) == 3
   and V[0]["texte"].startswith("Mac en veille de 12:52 à 13:07") and "13:23 à 13:31" in V[2]["texte"], [v["texte"] for v in V])
ok("1c. lignes de veille : de qg, auto, pas à traiter, Max pas réveillé", all(v["de"] == "qg" and v.get("auto") and not v.get("a_traiter") for v in V)
   and appels["distribuer"] == 0, V)
ok("1d. ligne de veille n'est pas une ligne de l'agent", local.derniere_ligne_de("malo", debut) == h("12:52"))
# L'agent reprend à 13:32:32 (comme le vrai rapport de malo) : toujours rien.
ligne_agent("malo", h("13:32", 32))
ok("1e. agent reprend après la veille : pas d'alerte", not passages("malo", debut, s, chaque_minute(h("13:33", 30), h("13:40", 30))) or not alertes(), alertes())
# Puis vrai silence après la reprise : alerte 15 min après 13:32:32 (13:47:32), pas avant.
e = passages("malo", debut, s, chaque_minute(h("13:41", 30), h("13:49", 30)))
A = alertes()
ok("1f. vrai silence après la reprise : alerte au passage 13:48:30 (15 min après 13:32:32), pas avant", len(A) == 1 and quand_alerte(e) == ["13:48:30"]
   and "hors veille" not in A[0]["texte"], (quand_alerte(e), [x["texte"][:110] for x in A]))

# ---- 1bis. Même veille, mais l'agent ne reprend PAS : l'alerte vient ~15 min de travail réel après 12:52, hors veille.
remise(); s = {}
ligne_agent("malo", h("12:52"))
passages("malo", debut, s, temps)
e = passages("malo", debut, s, chaque_minute(h("13:33", 30), h("13:55", 30)))
A = alertes()
# compté (horloge du code) : 12:52:00→12:53:03 (63 s), chaque réveil bref garde sa minute normale : 13:07:10→13:08:10 (60 s),
# 13:23:17→13:24:17 (60 s), 13:31:10→13:32:30 (80 s, pas un trou) = 263 s ; reste 637 s après 13:32:30 → 13:43:07 → passage 13:43:30
ok("1g. veille puis silence : alerte au passage 13:43:30 (et non 13:23:17), texte « hors veille du Mac »", len(A) == 1 and quand_alerte(e) == ["13:43:30"]
   and "depuis 15 min hors veille du Mac" in A[0]["texte"], (quand_alerte(e), [x["texte"][:120] for x in A]))

# ---- 2. Vrai silence de 15 min sans veille : alerte toujours, à la minute près, comme avant.
remise(); s = {}
d2 = h("09:00")
ligne_agent("malo", d2)
e = passages("malo", d2, s, chaque_minute(d2 + M, d2 + 20 * M))
A = alertes()
ok("2a. silence 15 min sans veille : une alerte à 15 min pile", len(A) == 1 and quand_alerte(e) == ["09:15:00"]
   and "depuis 15 min (tâche" in A[0]["texte"] and appels["distribuer"] == 1, (quand_alerte(e), [x["texte"][:110] for x in A]))
ok("2b. sans veille : aucune ligne « Mac en veille »", not veilles(), veilles())

# ---- 3. Bords du trou : 120 s = pas une veille ; 121 s = veille (on ne retire que 61 s).
remise(); s = {}
d3 = h("10:00")
ligne_agent("malo", d3)
passages("malo", d3, s, [d3 + M, d3 + 3 * M])  # trou de 120 s
ok("3a. trou de 2 min pile : pas une veille", not veilles() and not s.get("veilles"), s.get("veilles"))
passages("malo", d3, s, [d3 + 5 * M + 1])  # trou de 121 s
ok("3b. trou de 2 min 1 s : veille, 61 s retirées", len(veilles()) == 1 and s["veilles"] == [(d3 + 4 * M, d3 + 5 * M + 1)], s.get("veilles"))
e = passages("malo", d3, s, chaque_minute(d3 + 6 * M + 1, d3 + 17 * M + 1))
A = alertes()
ok("3c. alerte retardée d'une minute seulement (16:01 et non 15:01)", len(A) == 1 and quand_alerte(e) == ["10:16:01"],
   quand_alerte(e))

# ---- 4. Deux tâches suivies voient la même veille : une seule ligne ; aucune alerte pour l'une ni l'autre.
remise(); sa, sb = {}, {}
d4 = h("14:00")
ligne_agent("malo", d4); ligne_agent("leo", d4 + 20)
passages("malo", d4, sa, [d4 + M, d4 + 40 * M]); passages("leo", d4 + 20, sb, [d4 + 20 + M, d4 + 40 * M + 30])
ok("4a. deux tâches, même veille : une seule ligne", len(veilles()) == 1, [v["texte"] for v in veilles()])
ok("4b. deux tâches : aucune alerte au réveil", not alertes(), alertes())

# ---- 5. Veille au milieu d'un silence : 5 min de silence + 30 min de veille + 10 min de silence = alerte.
remise(); s = {}
d5 = h("16:00")
ligne_agent("malo", d5)
passages("malo", d5, s, chaque_minute(d5 + M, d5 + 5 * M))  # dernier passage 16:05
passages("malo", d5, s, [d5 + 35 * M])  # réveil 16:35 : on retire 16:06 → 16:35
e = passages("malo", d5, s, chaque_minute(d5 + 36 * M, d5 + 50 * M))
A = alertes()
ok("5. silence coupé par une veille : alerte à 16:44 (6 + 9 min de travail réel)", len(A) == 1 and quand_alerte(e) == ["16:44:00"],
   (quand_alerte(e), [x["texte"][:110] for x in A]))

# ---- 6. Point auto (10 min) inchangé sans veille.
remise(); s = {}
d6 = h("18:00")
ligne_agent("malo", d6 + 30)
e = passages("malo", d6, s, chaque_minute(d6 + M, d6 + 10 * M))
ok("6. point auto à 10 min, rien d'autre", e == [(d6 + 10 * M, ["point"])], e)

print(f"\n{sum(res)}/{len(res)} OK")
sys.exit(0 if all(res) else 1)
