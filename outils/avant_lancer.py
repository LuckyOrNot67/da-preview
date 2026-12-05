#!/usr/bin/env python3
"""Appelé par lancer.sh AVANT tout (rattrapage GitHub, relance du QG) : un QG tourne-t-il déjà avec une tâche d'agent en cours ?
Relancer couperait cette tâche au milieu (règle de Lucas, 2026-12-05 : on regarde où on en est, on ne coupe pas à l'aveugle).
Code de sortie : 0 = rien ne tourne, on peut lancer ; 3 = des tâches tournent (la liste est affichée) ; ne coupe jamais rien.
Le QG qui tourne est interrogé sur /api/etat ; un ancien serveur sans la liste « taches » → on lit le journal (tâches « en cours »
dont l'agent a écrit dans la dernière heure)."""
import datetime
import json
import os
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
PORT = int(os.environ.get("PORT", "4400"))


def etat_du_qg():
    """Réponse de /api/etat du QG déjà lancé, ou None s'il ne tourne pas."""
    req = urllib.request.Request(f"http://127.0.0.1:{PORT}/api/etat", headers={"Host": f"127.0.0.1:{PORT}"})
    try:
        with urllib.request.urlopen(req, timeout=3) as r:
            return json.loads(r.read())
    except Exception:  # noqa: BLE001 — pas de QG, port pris par autre chose, réponse illisible
        return None


def depuis_le_journal():
    import qg
    journal, _ = qg.lire_journal()
    ici = datetime.datetime.now(datetime.timezone.utc)
    derniere, etats = {}, {}
    for x in journal:
        if x.get("de") and x.get("date") and not x.get("auto"):
            derniere[x["de"]] = x["date"]
        if x.get("type") == "tache" and x.get("de") not in (None, "max"):
            etats[(x["de"], x.get("id"))] = x.get("etat")
    res = []
    for (agent, tid), e in etats.items():
        try:
            recent = (ici - datetime.datetime.fromisoformat(derniere.get(agent, ""))).total_seconds() < 3600
        except (TypeError, ValueError):
            recent = False
        if e == "en cours" and recent:
            res.append({"agent": agent, "id": tid})
    return res


def main():
    e = etat_du_qg()
    if e is None:
        return 0
    taches = e.get("taches")
    if taches is None:
        taches = depuis_le_journal()
    if not taches and not e.get("occupe"):
        return 0
    print("\n  ATTENTION : le QG tourne déjà sur ce Mac et du travail est en cours :")
    for t in taches:
        quand = ""
        if t.get("debut"):
            quand = f" (lancée à {datetime.datetime.fromtimestamp(t['debut']):%H:%M})"
        print(f"   - {t.get('agent')} : « {t.get('id')} »{quand}")
    if e.get("occupe") and not taches:
        print("   - Max est en train de répondre")
    print("  Si tu fermes l'ancien terminal ou relances maintenant, ce travail s'arrête au milieu.")
    print(f"  Le mieux : laisse l'ancien terminal ouvert, le QG est déjà là : http://localhost:{PORT}/qg/\n")
    return 3


if __name__ == "__main__":
    sys.exit(main())
