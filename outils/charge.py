#!/usr/bin/env python3
"""Charge de travail des agents adsmove, par pôle.

Usage :
  python3 outils/charge.py                 # 7 derniers jours, tous les pôles
  python3 outils/charge.py --jours 14      # autre période
  python3 outils/charge.py --pole technique

Définition d'une « tâche » (d'après entreprise/journal.jsonl) :
  Une tâche = un identifiant (`id`) distinct d'une ligne de type `tache`.
  Une même tâche a plusieurs lignes (en cours, fait...) : on ne la compte qu'une fois,
  à la date de sa PREMIÈRE ligne (la prise en charge).
  Elle est attribuée à l'agent à qui elle est adressée (`a`, si c'est un agent de
  l'équipe, ex. max -> sam) ; sinon à celui qui l'a écrite (`de`, ex. malo -> max :
  c'est la tâche de Malo). Max et Lucas n'ont pas de fiche : jamais comptés.
Les messages, questions, rapports et cases cochées ne sont pas des tâches.
Lit aussi .claude/agents/*.md (name, nom, pole, titre). Aucune dépendance externe.
"""
import argparse, json, re, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
MANAGERS = {"iris", "hugo", "paul", "axel"}
NOMS_POLES = {"identite": "Identité", "prospection": "Prospection",
              "suivi": "Suivi commercial", "technique": "Technique"}
ORDRE_POLES = list(NOMS_POLES)


def lire_agents():
    agents = {}
    for f in sorted((RACINE / ".claude" / "agents").glob("*.md")):
        m = re.match(r"---\n(.*?)\n---", f.read_text(encoding="utf-8"), re.S)
        if not m:
            continue
        fm = dict(re.findall(r"^(\w+):\s*(.+?)\s*$", m.group(1), re.M))
        cle = fm.get("name", f.stem)
        titre = fm.get("titre", "")
        role = "manager" if cle in MANAGERS else "bras droit" if titre.startswith("Bras droit") else "employé"
        agents[cle] = {"nom": fm.get("nom", cle.title()), "pole": fm.get("pole", "?"),
                       "titre": titre, "role": role}
    return agents


def lire_taches(agents, chemin):
    """{agent: {id_tache: datetime de la première ligne}}"""
    premiere = {}
    if not chemin.exists():
        return {}
    for ligne in chemin.read_text(encoding="utf-8").splitlines():
        try:
            d = json.loads(ligne)
            if d.get("type") != "tache" or not d.get("id"):
                continue
            quand = datetime.fromisoformat(d["date"])
        except (ValueError, KeyError, TypeError):
            continue  # ligne vide ou abîmée : on l'ignore
        if quand.tzinfo is None:
            quand = quand.replace(tzinfo=timezone.utc)
        dest, auteur = d.get("a"), d.get("de")
        proprio = dest if dest in agents and dest != auteur else auteur
        if proprio not in agents:
            continue
        cle = (proprio, d["id"])
        if cle not in premiere or quand < premiere[cle]:
            premiere[cle] = quand
    res = {}
    for (ag, tid), quand in premiere.items():
        res.setdefault(ag, {})[tid] = quand
    return res


def main():
    p = argparse.ArgumentParser(description="Charge de travail des agents par pôle.")
    p.add_argument("--jours", type=int, default=7, help="période en jours (défaut 7)")
    p.add_argument("--pole", help="un seul pôle : " + ", ".join(ORDRE_POLES))
    p.add_argument("--journal", default=str(RACINE / "entreprise" / "journal.jsonl"))
    a = p.parse_args()

    agents = lire_agents()
    if a.pole and a.pole.lower() not in NOMS_POLES:
        sys.exit(f"Pôle inconnu « {a.pole} ». Choix : {', '.join(ORDRE_POLES)}")
    taches = lire_taches(agents, Path(a.journal))
    limite = datetime.now(timezone.utc) - timedelta(days=a.jours)
    j = "jour" if a.jours == 1 else "jours"
    print(f"Charge des agents sur {a.jours} {j} (tâches reçues)")
    inactifs = []
    for pole in ORDRE_POLES:
        if a.pole and pole != a.pole.lower():
            continue
        membres = [k for k, v in agents.items() if v["pole"] == pole]
        membres.sort(key=lambda k: ["manager", "bras droit", "employé"].index(agents[k]["role"]))
        print(f"\n{NOMS_POLES[pole]}")
        for k in membres:
            mes = taches.get(k, {})
            n = sum(1 for q in mes.values() if q >= limite)
            der = max(mes.values()).astimezone().strftime("%d/%m/%Y") if mes else "jamais"
            marque = ""
            if n == 0:
                marque = "  <- inutilisé"
                inactifs.append(agents[k]["nom"])
            print(f"  {agents[k]['nom']:<8} {agents[k]['role']:<11} {n:>3} tâche(s)   dernière : {der}{marque}")
    print()
    if inactifs:
        print(f"Sans aucune tâche depuis {a.jours} {j} : {', '.join(inactifs)}.")
    else:
        print(f"Tout le monde a eu au moins une tâche sur {a.jours} {j}.")


if __name__ == "__main__":
    main()
