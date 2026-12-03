#!/usr/bin/env python3
"""QG adsmove : le journal des agents et le fichier que lit la page du QG.

  Noter une étape (puis le QG est reconstruit) :
    python3 outils/qg.py ajouter --type tache   --de iris --id audit-identite --etat "en cours" --texte "Audit de l'identité"
    python3 outils/qg.py ajouter --type message --de iris --a lucas --texte "J'ai besoin de…" [--fichier livrables/…]
    python3 outils/qg.py ajouter --type demande --de iris --a lucas --id logo-source --etat ouverte --texte "Logo en SVG" --pourquoi "…"
    python3 outils/qg.py ajouter --type rapport --de lea --a max --texte "Lucas m'a demandé… J'ai fait…"
  Reconstruire seulement :  python3 outils/qg.py construire

Types : tache (etat : en cours | fait | bloqué | annulé), message, demande (etat : ouverte | reçue | annulée), rapport.
Pour une tâche ou une demande, la dernière ligne avec le même id donne l'état actuel.
"""
import argparse, datetime, json, re, sys
from pathlib import Path
from zoneinfo import ZoneInfo

RACINE = Path(__file__).resolve().parent.parent
JOURNAL = RACINE / "entreprise" / "journal.jsonl"
SORTIE = RACINE / "qg" / "etat.json"
TYPES = {"tache", "message", "demande", "rapport"}


def lire_journal():
    lignes, erreurs = [], []
    if JOURNAL.exists():
        for n, l in enumerate(JOURNAL.read_text(encoding="utf8").splitlines(), 1):
            if not l.strip():
                continue
            try:
                lignes.append(json.loads(l))
            except json.JSONDecodeError as e:
                erreurs.append(f"journal ligne {n} illisible : {e}")
    return lignes, erreurs


def entete(texte):
    """Lit l'en-tête --- clé: valeur --- d'un fichier Markdown."""
    m = re.match(r"---\n(.*?)\n---\n?(.*)", texte, re.S)
    if not m:
        return {}, texte
    meta = {}
    for l in m.group(1).splitlines():
        if ":" in l:
            k, v = l.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta, m.group(2)


def agents(ids_poles):
    sortie, erreurs = [], []
    for f in [RACINE / "entreprise" / "max.md", *sorted((RACINE / ".claude" / "agents").glob("*.md"))]:
        meta, corps = entete(f.read_text(encoding="utf8"))
        manque = [k for k in ("name", "nom", "pole", "titre", "role") if not meta.get(k)]
        if manque:
            erreurs.append(f"{f.name} : il manque {', '.join(manque)}")
            continue
        if meta["pole"] not in ids_poles:
            erreurs.append(f"{f.name} : pôle inconnu « {meta['pole']} »")
        sortie.append({
            "id": meta["name"], "nom": meta["nom"], "pole": meta["pole"], "titre": meta["titre"], "role": meta["role"],
            "manager": meta.get("manager") == "oui", "modele": meta.get("model", "session"),
            "outils": [x.strip() for x in meta.get("affiche_outils", "").split(",") if x.strip()],
            "lit": [x.strip() for x in meta.get("lit", "").split(",") if x.strip()],
            "declencheur": meta.get("declencheur", ""),
        })
    return sortie, erreurs


def notes():
    sortie = []
    for f in sorted((RACINE / "cerveau").rglob("*.md")):
        rel = f.relative_to(RACINE / "cerveau")
        t = f.read_text(encoding="utf8")
        sortie.append({"f": f.name, "chemin": f"cerveau/{rel.as_posix()}", "cat": rel.parts[0] if len(rel.parts) > 1 else "racine",
                       "liens": sorted({l + ".md" for l in re.findall(r"\[\[([^\]|#]+)", t)}), "t": t})
    noms = {n["f"] for n in sortie}
    for n in sortie:
        n["liens"] = [l for l in n["liens"] if l in noms and l != n["f"]]
    return sortie


def construire():
    poles = json.loads((RACINE / "entreprise" / "poles.json").read_text(encoding="utf8"))
    ags, e1 = agents({p["id"] for p in poles})
    journal, e2 = lire_journal()
    etat = {"maj": maintenant(), "poles": poles, "agents": ags, "notes": notes(), "journal": journal}
    SORTIE.write_text(json.dumps(etat, ensure_ascii=False, indent=1), encoding="utf8")
    for e in e1 + e2:
        print("ATTENTION :", e, file=sys.stderr)
    print(f"QG reconstruit : {len(ags)} agents, {len(etat['notes'])} notes, {len(journal)} lignes de journal.")
    return not (e1 or e2)


def maintenant():
    return datetime.datetime.now(ZoneInfo("Europe/Brussels")).isoformat(timespec="seconds")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    sp.add_parser("construire")
    a = sp.add_parser("ajouter")
    a.add_argument("--type", required=True, choices=sorted(TYPES))
    a.add_argument("--de", required=True)
    a.add_argument("--a", dest="vers")
    a.add_argument("--texte", required=True)
    for k in ("id", "etat", "fichier", "pourquoi"):
        a.add_argument("--" + k)
    x = p.parse_args()
    if x.cmd == "ajouter":
        if x.type in ("tache", "demande") and not (x.id and x.etat):
            p.error("une tâche ou une demande a besoin de --id et --etat")
        ligne = {"date": maintenant(), "type": x.type, "de": x.de}
        for k, v in (("a", x.vers), ("id", x.id), ("etat", x.etat), ("texte", x.texte), ("fichier", x.fichier), ("pourquoi", x.pourquoi)):
            if v:
                ligne[k] = v
        JOURNAL.parent.mkdir(exist_ok=True)
        with JOURNAL.open("a", encoding="utf8") as f:
            f.write(json.dumps(ligne, ensure_ascii=False) + "\n")
    sys.exit(0 if construire() else 1)


if __name__ == "__main__":
    main()
