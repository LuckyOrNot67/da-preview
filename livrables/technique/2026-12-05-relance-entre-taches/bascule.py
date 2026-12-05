"""Bascule unique du QG local de Lucas sur le nouveau code (Malo, 2026-12-05). Usage :
    python3 -I bascule.py --racine <dépôt> --port 4400 --taches leo:leo-verifie-messagerie,malo:malo-messagerie-envoi,... [--attente 2700]

Pourquoi : le serveur lancé à 6 h 03 (ancien code) ne se relance que si PERSONNE ne travaille ; les tâches en attente partent
pendant que Max tourne, donc ce moment n'arrive jamais. Son code ne peut pas être changé de l'extérieur.
Ce que fait ce script, détaché de l'agent qui le lance :
  1. met en pause les tâches en attente données (ligne « en pause » au journal, l'original est gardé en mémoire) ;
  2. attend que le serveur soit reparti sur le nouveau code (/api/etat contient « code ») ;
  3. remet les tâches « en attente » telles quelles (même consigne, même zone, même modèle, même rang) ;
  4. vérifie la messagerie comme la page du QG (jeton puis liste) : seulement le NOMBRE d'e-mails, aucun contenu ;
  5. réussite → le message de Malo à Lucas + un rapport à Axel ; échec ou délai dépassé → tâches remises quand même,
     rapport « à traiter » à Max et Axel, rien à Lucas.
"""
import argparse
import http.client
import json
import sys
import time
from pathlib import Path

a = argparse.ArgumentParser()
a.add_argument("--racine", required=True)
a.add_argument("--port", type=int, default=4400)
a.add_argument("--taches", default="")
a.add_argument("--attente", type=int, default=2700)
a.add_argument("--message", help="fichier du texte pour Lucas ({nb} = nombre d'e-mails)")
o = a.parse_args()
sys.path.insert(0, str(Path(o.racine) / "outils"))
import qg  # noqa: E402  (le journal du dépôt donné)

HOTE = f"localhost:{o.port}"


def log(t):
    print(f"[{time.strftime('%H:%M:%S')}] {t}", flush=True)


def demander(chemin, entetes=None):
    c = http.client.HTTPConnection("127.0.0.1", o.port, timeout=10)
    try:
        c.request("GET", chemin, headers={"Host": HOTE, "Origin": f"http://{HOTE}", **(entetes or {})})
        r = c.getresponse()
        return r.status, r.read()
    finally:
        c.close()


# 1. mise en pause
piles = qg.file_attente()
gardees = []
for paire in filter(None, o.taches.split(",")):
    agent, ident = paire.split(":", 1)
    x = next((t for t in piles.get(agent, []) if t["id"] == ident), None)
    if not x:
        log(f"{agent}:{ident} pas en attente : je n'y touche pas")
        continue
    gardees.append({k: v for k, v in x.items() if k != "debut"})
    qg.ecrire({"date": qg.maintenant(), "type": "tache", "de": agent, "id": ident, "etat": "en pause", "texte": x.get("texte", ""),
               "pourquoi": "mise à jour du QG local : repart toute seule juste après", "par": "malo"})
    log(f"{agent}:{ident} en pause")


def remettre():
    for x in gardees:
        qg.ecrire({**x, "date": qg.maintenant(), "etat": "en attente", "remis_par": "malo"})
        log(f"{x['de']}:{x['id']} remise en attente")
    gardees.clear()


def code_neuf():
    try:
        s, b = demander("/api/etat")
        return s == 200 and "code" in json.loads(b)
    except Exception:  # noqa: BLE001 — serveur en train de redémarrer
        return False


# 2. attente du nouveau serveur
fin = time.time() + o.attente
while time.time() < fin and not code_neuf():
    time.sleep(3)
neuf = code_neuf()
log(f"serveur sur le nouveau code : {neuf}")
time.sleep(5)  # le temps que le serveur relancé finisse son démarrage
remettre()  # 3. dans tous les cas : aucune tâche ne reste en pause

# 4. vérification de la messagerie (comme la page : jeton, puis liste)
nb, souci = None, None
if neuf:
    try:
        s, b = demander("/api/messagerie/jeton")
        if s != 200:
            souci = f"jeton : réponse {s}"
        else:
            s, b = demander("/api/messagerie", {"X-Adsmove-Jeton": json.loads(b)["jeton"]})
            L = json.loads(b) if s == 200 else {}
            if s != 200 or not isinstance(L.get("messages"), list):
                souci = f"liste : réponse {s}"
            else:
                nb = len(L["messages"])
    except Exception as e:  # noqa: BLE001
        souci = f"{type(e).__name__}"
else:
    souci = f"serveur toujours sur l'ancien code après {o.attente // 60} min"
log(f"messagerie : {nb} e-mails" if souci is None else f"messagerie : ÉCHEC ({souci})")

# 5. compte rendu
if souci is None:
    if o.message:
        texte = Path(o.message).read_text(encoding="utf8").strip().replace("{nb}", str(nb))
        qg.ecrire({"date": qg.maintenant(), "type": "message", "de": "malo", "a": "lucas", "texte": texte})
    qg.ecrire({"date": qg.maintenant(), "type": "rapport", "de": "malo", "a": "axel", "cc": ["leo", "max"],
               "texte": f"Bascule faite : serveur local sur le nouveau code, messagerie vérifiée (jeton + liste : {nb} e-mails). "
                        f"Tâches remises en attente : {', '.join(p for p in o.taches.split(',') if p)}."})
else:
    qg.ecrire({"date": qg.maintenant(), "type": "rapport", "de": "malo", "a": "max", "cc": ["axel", "leo"], "a_traiter": True,
               "texte": f"Bascule du QG local ratée ({souci}). Tâches remises en attente, rien dit à Lucas. "
                        "À reprendre par la Technique (malo-messagerie-visible)."})
subprocess_ok = True
try:
    import subprocess
    subprocess.run(["python3", "outils/qg.py", "construire"], cwd=o.racine, capture_output=True, timeout=120)
except Exception:  # noqa: BLE001
    subprocess_ok = False
log("fini")
