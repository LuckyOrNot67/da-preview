"""Banc du garde « Mac éveillé » (Eveille, outils/local.py) : python3 banc_garde.py <dossier_copie_du_depot>
Importe local.py DE LA COPIE (jamais le QG du port 4400), sans lancer le serveur. Preuve par `pmset -g assertions` + `ps`."""
import os, subprocess, sys, threading, time
from pathlib import Path

copie = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(copie / "outils"))
os.environ.pop("QG_ESSAI", None)
import local  # noqa: E402

PID = os.getpid()
ok = ko = 0


def caf():
    """caffeinate qui surveillent CE processus (-w PID), et ceux vus par pmset comme bloquant la veille d'inactivité."""
    ps = subprocess.run(["ps", "-axo", "pid=,command="], capture_output=True, text=True).stdout
    mes = {int(l.split()[0]) for l in ps.splitlines() if "caffeinate -i -w " + str(PID) in l and l.split()[1].endswith("caffeinate")}
    pm = subprocess.run(["pmset", "-g", "assertions"], capture_output=True, text=True).stdout
    vus = {p for p in mes if f"pid {p}(caffeinate)" in pm and "PreventUserIdleSystemSleep" in pm.split(f"pid {p}(caffeinate)")[1].splitlines()[0]}
    return mes, vus


def verifie(nom, attendu):
    global ok, ko
    time.sleep(0.4)  # pmset met un instant à voir la nouvelle assertion
    mes, vus = caf()
    bon = len(mes) == attendu and len(vus) == attendu
    ok, ko = ok + bon, ko + (not bon)
    print(f"{'OK ' if bon else 'ÉCHEC'} {nom} : attendu {attendu}, caffeinate={len(mes)} vus par pmset={len(vus)} n={local.eveil['n']}")
    return mes


print(f"caffeinate trouvé : {local.CAFFEINATE}")
verifie("G1 au repos", 0)
with local.Eveille():
    m1 = verifie("G2 un travail", 1)
    with local.Eveille():
        m2 = verifie("G3 deux travaux en même temps", 1)
        print(("OK " if m1 == m2 else "ÉCHEC") + " G3b même caffeinate (pas relancé)"); ok += m1 == m2; ko += m1 != m2
    verifie("G4 un des deux fini, l'autre continue", 1)
verifie("G5 tout fini", 0)

try:
    with local.Eveille():
        verifie("G6 tâche qui va planter", 1)
        raise RuntimeError("plantage")
except RuntimeError:
    pass
verifie("G7 après le plantage : garde relâché", 0)

# 4 fils en même temps qui entrent/sortent dans le désordre : jamais plus d'un caffeinate, 0 à la fin
maxi = []
def fil(d):
    with local.Eveille():
        maxi.append(len(caf()[0]))
        time.sleep(d)
fs = [threading.Thread(target=fil, args=(d,)) for d in (1.0, 0.3, 1.6, 0.7)]
[f.start() for f in fs]; [f.join() for f in fs]
b = max(maxi) == 1
print(f"{'OK ' if b else 'ÉCHEC'} G8 4 fils en même temps : au plus {max(maxi)} caffeinate"); ok += b; ko += not b
verifie("G9 après les 4 fils", 0)

# caffeinate tué de l'extérieur pendant un travail : le travail suivant le relance
with local.Eveille():
    m = verifie("G10 travail", 1)
    for p in m:
        os.kill(p, 15)
    time.sleep(0.5)
    with local.Eveille():
        verifie("G11 caffeinate tué puis nouveau travail : relancé", 1)
verifie("G12 fin", 0)

os.environ["QG_ESSAI"] = "1"
with local.Eveille():
    verifie("G13 mode QG_ESSAI : rien", 0)
os.environ.pop("QG_ESSAI")
local.CAFFEINATE = None
with local.Eveille():
    verifie("G14 sans caffeinate (cloud) : rien, pas d'erreur", 0)
print(f"\n{ok} OK, {ko} ÉCHEC")
sys.exit(1 if ko else 0)
