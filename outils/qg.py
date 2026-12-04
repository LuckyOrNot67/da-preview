#!/usr/bin/env python3
"""QG adsmove : le journal des agents et le fichier que lit la page du QG.

  Noter une étape (puis le QG est reconstruit) :
    python3 outils/qg.py ajouter --type tache   --de iris --id audit-identite --etat "en cours" --texte "Audit de l'identité"
    python3 outils/qg.py ajouter --type message --de iris --a lucas --texte "J'ai besoin de…" [--fichier livrables/…]
    python3 outils/qg.py ajouter --type demande --de iris --a lucas --id logo-source --etat ouverte --texte "Logo en SVG" --pourquoi "…"
    python3 outils/qg.py ajouter --type rapport --de lea --a max --texte "Lucas m'a demandé… J'ai fait…"
    python3 outils/qg.py ajouter --type question --de max --a lucas --id q-email --etat ouverte --texte "Quelle est ton adresse pro exacte ?" [--pourquoi "…"]
  Cocher une étape du plan (entreprise/plan.json) :   python3 outils/qg.py cocher identite/kit-logo --par iris   (--non pour décocher)
  Ce que Lucas a écrit dans le QG (boîte de réception) : python3 outils/qg.py boite      puis, une fois traité : python3 outils/qg.py traite
  Répondre à un message précis de Lucas :  … ajouter --type message … --reponse_a <date du message de Lucas>
  Déposer un e-mail à faire valider (rien ne part sans le clic de Lucas dans le QG) :
    python3 outils/qg.py courrier --de info@adsmove.be --a destinataire@entreprise.be --objet "…" --corps "…" --agent ines
  Reconstruire seulement :  python3 outils/qg.py construire

Types : tache (etat : en cours | fait | bloqué | annulé), message, demande (etat : ouverte | reçue | annulée | plus tard),
question (etat : ouverte | répondue | annulée), rapport, coche (posé par `cocher` ou par Lucas), reponse et fichier (posés par Lucas depuis le QG).
Pour une tâche, une demande ou une question, la dernière ligne avec le même id donne l'état actuel.
Le QG écrit chaque action de Lucas dans entreprise/boite/ (un fichier par action) ; `boite` les verse dans le journal.
"""
import argparse, datetime, json, re, sys
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
import courriers  # e-mails à valider (entreprise/courriers/)
import index_cerveau  # sommaire du cerveau (cerveau/index.md), refait à chaque construction

RACINE = Path(__file__).resolve().parent.parent
JOURNAL = RACINE / "entreprise" / "journal.jsonl"
SORTIE = RACINE / "entreprise" / "etat.json"
BOITE = RACINE / "entreprise" / "boite"
PLAN = RACINE / "entreprise" / "plan.json"
TYPES = {"tache", "message", "demande", "rapport", "question", "coche"}
# Employés (pas managers ni bras droits) : ils ne posent de question à Lucas que s'il leur a parlé directement (option --direct).
EMPLOYES = {"tom", "zoe", "nino", "lea", "ines", "lina", "sam", "malo"}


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


# Sections de la fiche agent (gabarit : cerveau/regles/fiche-agent.md). Clé -> débuts de titres reconnus (nouveaux, puis anciens).
SECTIONS = {
    "fais": ("ce que je fais",),
    "outils": ("mes outils",),
    "forts": ("mes points forts", "spécialités", "specialites"),
    "organisation": ("mon organisation",),
    "preferees": ("mes notes préférées", "mes notes preferees"),
    "appris": ("ce que j'ai appris", "savoir-faire appris"),
    "erreurs": ("mes erreurs", "erreurs à ne plus refaire", "ce qu'il fait moins bien", "ce qu'elle fait moins bien"),
    "taches": ("mes 3 dernières tâches", "mes 3 dernieres taches"),
}
MAX_POINTS, MAX_CAR = 10, 280


def fiche(nom):
    """Lit cerveau/agents/<nom>.md : renvoie (memoire, notes préférées). Sections absentes = listes vides."""
    f = RACINE / "cerveau" / "agents" / f"{nom}.md"
    brut = {k: [] for k in SECTIONS}
    if f.exists():
        cle = None
        for l in entete(f.read_text(encoding="utf8"))[1].splitlines():
            if l.startswith("## "):
                titre = l[3:].strip().lower()
                cle = next((k for k, ts in SECTIONS.items() if any(titre.startswith(t) for t in ts)), None)
            elif cle and l.startswith("- ") and l[2:].strip() not in ("", "X") and not l[2:].startswith("X ("):
                brut[cle].append(l[2:].strip())
            elif cle and l.startswith((" ", "\t")) and l.strip() and brut[cle]:
                brut[cle][-1] += " " + l.strip()  # suite d'un point sur la ligne suivante
    prefere = []
    for p in brut.pop("preferees"):
        for m in dict.fromkeys(re.findall(r"\[\[([^\]|#]+)", p)):
            if next((RACINE / "cerveau").rglob(m + ".md"), None):  # seulement les notes qui existent
                prefere.append(m + ".md")
    nettoie = lambda s: re.sub(r"\s+", " ", re.sub(r"\[\[([^\]|#]+)[^\]]*\]\]", r"\1", s.replace("**", "").replace("`", ""))).strip()
    memoire = {}
    for k, v in brut.items():
        v = [nettoie(x) for x in v]
        v = [x if len(x) <= MAX_CAR else x[:MAX_CAR - 1].rstrip() + "…" for x in v]
        memoire[k] = v[-MAX_POINTS:] if k in ("appris", "erreurs") else v[:MAX_POINTS]
    return memoire, list(dict.fromkeys(prefere))


def taches_de(journal, agent):
    """(3 dernières tâches, occupé ?) d'un agent, depuis le journal (source unique). Une tâche = son id ; état = dernière ligne."""
    vues = {}
    for x in journal:
        if x.get("type") == "tache" and x.get("de") == agent:
            vues[x.get("id") or x.get("texte", "")] = x  # la dernière ligne d'un id fait foi
    liste = sorted(vues.values(), key=lambda x: x.get("date", ""))
    recentes = [{"id": x.get("id", ""), "texte": x.get("texte", ""), "date": x.get("date", ""), "etat": x.get("etat", "")}
                for x in liste[-3:][::-1]]
    en_cours = [x for x in liste if x.get("etat") == "en cours"]
    occupe = {"oui": bool(en_cours), "texte": en_cours[-1].get("texte", "") if en_cours else ""}
    return recentes, occupe


def agents(ids_poles, journal=()):
    sortie, erreurs = [], []
    for f in [RACINE / "entreprise" / "max.md", *sorted((RACINE / ".claude" / "agents").glob("*.md"))]:
        meta, corps = entete(f.read_text(encoding="utf8"))
        manque = [k for k in ("name", "nom", "pole", "titre", "role") if not meta.get(k)]
        if manque:
            erreurs.append(f"{f.name} : il manque {', '.join(manque)}")
            continue
        if meta["pole"] not in ids_poles:
            erreurs.append(f"{f.name} : pôle inconnu « {meta['pole']} »")
        memoire, prefere = fiche(meta["name"])
        recentes, occupe = taches_de(journal, meta["name"])
        sortie.append({
            "memoire": memoire, "prefere": prefere, "tachesRecentes": recentes, "occupe": occupe,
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
                       "tags": index_cerveau.tags_de(index_cerveau.entete(t)[0]),
                       "liens": sorted({l + ".md" for l in re.findall(r"\[\[([^\]|#]+)", t)}), "t": t})
    noms = {n["f"] for n in sortie}
    for n in sortie:
        n["liens"] = [l for l in n["liens"] if l in noms and l != n["f"]]
    return sortie


def construire():
    poles = json.loads((RACINE / "entreprise" / "poles.json").read_text(encoding="utf8"))
    journal, e2 = lire_journal()
    ags, e1 = agents({p["id"] for p in poles}, journal)
    e3 = index_cerveau.construire_index()
    plan = json.loads(PLAN.read_text(encoding="utf8")) if PLAN.exists() else {"phases": []}
    coches = {}
    for x in journal:
        if x.get("type") == "coche":
            coches[x["id"]] = {"fait": x.get("fait", True), "par": x["de"], "date": x["date"]}
    for ph in plan["phases"]:
        for e in ph["etapes"]:
            c = coches.get(f"{ph['id']}/{e['id']}")
            e["fait"] = bool(c and c["fait"])
            if c:
                e["par"], e["date"] = c["par"], c["date"]
    etat = {"maj": maintenant(), "poles": poles, "agents": ags, "notes": notes(), "plan": plan, "journal": journal,
            "courriers": courriers.tous()}
    SORTIE.write_text(json.dumps(etat, ensure_ascii=False, indent=1), encoding="utf8")
    for e in e1 + e2 + e3:
        print("ATTENTION :", e, file=sys.stderr)
    print(f"QG reconstruit : {len(ags)} agents, {len(etat['notes'])} notes, {len(journal)} lignes de journal.")
    return not (e1 or e2)


def ecrire(ligne):
    JOURNAL.parent.mkdir(exist_ok=True)
    with JOURNAL.open("a", encoding="utf8") as f:
        f.write(json.dumps(ligne, ensure_ascii=False) + "\n")


def boite():
    """Verse dans le journal ce que Lucas a fait dans le QG, puis liste tout ce qui attend une réponse de Max."""
    BOITE.mkdir(exist_ok=True)
    for f in sorted(BOITE.glob("*.json")):
        try:
            x = json.loads(f.read_text(encoding="utf8"))
        except json.JSONDecodeError:
            print("ATTENTION : boîte illisible", f.name, file=sys.stderr)
            continue
        x.update({"de": "lucas", "a_traiter": True})
        x.setdefault("date", maintenant())
        if x.get("type") == "courrier":  # clic de Lucas sur un e-mail (QG en ligne) : on applique la décision au fichier
            try:
                courriers.decider(str(x.get("id", "")), x.get("decision", ""), x.get("mot", ""))
            except (ValueError, OSError, KeyError, json.JSONDecodeError) as e:
                print("ATTENTION : décision d'e-mail ignorée :", e, file=sys.stderr)
            x.setdefault("texte", f"E-mail {x.get('id')} : {x.get('decision')}")
        ecrire(x)
        f.unlink()
    journal, _ = lire_journal()
    a_faire = [x for x in journal if x.get("a_traiter")]
    if not a_faire:
        print("Rien de nouveau de Lucas.")
    for x in a_faire:
        cible = x.get("a") or x.get("id") or ""
        print(f"- {x['date']} · {x['type']} → {cible} : {x.get('texte', '')}" + (f" [fichier : {x['fichier']}]" if x.get("fichier") else ""))
    construire()


def traite():
    journal, _ = lire_journal()
    for x in journal:
        x.pop("a_traiter", None)
    JOURNAL.write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in journal), encoding="utf8")
    construire()


def maintenant():
    return datetime.datetime.now(ZoneInfo("Europe/Brussels")).isoformat(timespec="seconds")


RAPPELS = RACINE / "cerveau" / "rappels.md"
LIGNE_RAPPEL = re.compile(r"^- \[(lucas|auto)\] (\d{4}-\d{2}-\d{2})(?: (\d{1,2}:\d{2}))? · ([^·]+) · (.+)$")


def rappels(genre=None, dus=False):
    """Liste les rappels non faits de cerveau/rappels.md (seulement ceux arrivés à échéance avec dus=True)."""
    if not RAPPELS.exists():
        return []
    ici = datetime.datetime.now(ZoneInfo("Europe/Brussels")).replace(tzinfo=None)
    res = []
    for l in RAPPELS.read_text(encoding="utf8").splitlines():
        m = LIGNE_RAPPEL.match(l.strip())
        if not m or "[fait]" in l or (genre and m[1] != genre):
            continue
        quand = datetime.datetime.fromisoformat(f"{m[2]} {m[3] or '00:00'}")
        if dus and quand > ici:
            continue
        res.append(l.strip())
    return res


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    sp.add_parser("construire")
    sp.add_parser("boite")
    sp.add_parser("traite")
    r = sp.add_parser("rappels", help="rappels non faits (code 0 s'il y en a, 3 sinon)")
    r.add_argument("--dus", action="store_true", help="seulement ceux arrivés à échéance")
    r.add_argument("--genre", choices=("lucas", "auto"))
    c = sp.add_parser("cocher")
    c.add_argument("id")
    c.add_argument("--par", required=True)
    c.add_argument("--non", action="store_true")
    a = sp.add_parser("ajouter")
    a.add_argument("--type", required=True, choices=sorted(TYPES))
    a.add_argument("--de", required=True)
    a.add_argument("--a", dest="vers")
    a.add_argument("--texte", required=True)
    for k in ("id", "etat", "fichier", "pourquoi"):
        a.add_argument("--" + k)
    a.add_argument("--reponse_a", help="date (horodatage) du message auquel tu réponds : le QG affiche la citation")
    a.add_argument("--direct", action="store_true", help="question d'un employé à Lucas : seulement si Lucas lui a parlé directement")
    m = sp.add_parser("courrier", help="déposer un e-mail à faire valider par Lucas (rien ne part sans son clic)")
    for k in ("de", "a", "objet", "corps", "agent"):
        m.add_argument("--" + k, required=True)
    m.add_argument("--id")
    x = p.parse_args()
    if x.cmd == "courrier":
        try:
            c = courriers.deposer(x.de, x.a, x.objet, x.corps, x.agent, x.id)
        except ValueError as e:
            p.error(str(e))
        ecrire({"date": maintenant(), "type": "message", "de": x.agent, "a": "lucas",
                "texte": f"Un e-mail attend ta validation (onglet E-mails) : {c['objet']}"})
        print(f"E-mail déposé : {c['id']} (à valider par Lucas)")
        sys.exit(0 if construire() else 1)
    if x.cmd == "boite":
        return boite()
    if x.cmd == "traite":
        return traite()
    if x.cmd == "rappels":
        L = rappels(x.genre, x.dus)
        print("\n".join(L) or "Aucun rappel.")
        sys.exit(0 if L else 3)
    if x.cmd == "cocher":
        ph, _, et = x.id.partition("/")
        plan = json.loads(PLAN.read_text(encoding="utf8"))
        if not any(p["id"] == ph and any(e["id"] == et for e in p["etapes"]) for p in plan["phases"]):
            p.error(f"étape inconnue : {x.id}")
        ecrire({"date": maintenant(), "type": "coche", "de": x.par, "id": x.id, "fait": not x.non})
        sys.exit(0 if construire() else 1)
    if x.cmd == "ajouter":
        if x.type in ("tache", "demande", "question") and not (x.id and x.etat):
            p.error("une tâche, une demande ou une question a besoin de --id et --etat")
        if x.type == "question" and x.vers == "lucas" and x.de in EMPLOYES and not x.direct:
            p.error(f"{x.de} ne pose pas de question à Lucas : la question passe par le manager ou le bras droit du pôle "
                    "(option --direct seulement si Lucas lui a parlé directement)")
        ligne = {"date": maintenant(), "type": x.type, "de": x.de}
        for k, v in (("a", x.vers), ("id", x.id), ("etat", x.etat), ("texte", x.texte), ("fichier", x.fichier), ("pourquoi", x.pourquoi)):
            if v:
                ligne[k] = v
        if x.reponse_a:
            cite = next((y for y in lire_journal()[0] if y.get("date") == x.reponse_a and y.get("texte")), None)
            ligne["reponse_a"] = x.reponse_a
            if cite:
                ligne["citation"] = cite["texte"][:140]
        ecrire(ligne)
    sys.exit(0 if construire() else 1)


if __name__ == "__main__":
    main()
