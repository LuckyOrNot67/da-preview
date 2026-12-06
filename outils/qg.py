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
  Ranger une parole de Lucas (« Rien ne se perd », obligatoire) :
    python3 outils/qg.py ajouter --type range --de sam --reponse_a <date du message> --notes "cerveau/decisions.md,cerveau/agents/sam/erreurs.md" --texte "décision rangée"
    (rien à ranger : --notes rien --texte "simple question")
  Répondre à un message précis de Lucas :  … ajouter --type message … --reponse_a <date du message de Lucas>
  Déposer un e-mail à faire valider (rien ne part sans le clic de Lucas dans le QG) :
    python3 outils/qg.py courrier --de info@adsmove.be --a destinataire@entreprise.be --objet "…" --corps "…" --agent ines
  Reconstruire seulement :  python3 outils/qg.py construire

  Échecs (tâches dont le dernier état est bloqué ou raté) :  python3 outils/qg.py echecs
  Ranger une info oubliée (bouton du QG) : {"type": "ranger", "id": "<id de l'élément de aRangerListe>"} dans /api/boite ; `boite` la transmet à l'agent
  Reprise après coupure (local.py, au démarrage) : `reprise-liste` / `reprise-prendre <agent> <id>`
  Relancer une tâche en échec (2 relances au maximum) :       python3 outils/qg.py relancer <id-de-la-tâche>
    (remise tout de suite dans la pile de l'agent, même consigne et même modèle ; une relance mangée par la limite ne compte pas)
    (le bouton du QG envoie à /api/boite : {"type": "relance", "id": "<id de la tâche>"} ; `boite` le verse dans le journal)
  Retirer une tâche en échec (bouton « Supprimer », passe en « annulé ») : python3 outils/qg.py retirer <id-de-la-tâche>
    (bouton « Supprimer » du QG : {"type": "retirer", "id": …} ; refusé si la tâche n'est plus bloquée ou ratée)

Types : tache (etat : en cours | fait | bloqué | raté | annulé), relance (posée par `relancer` ou par le bouton du QG), message, demande (etat : ouverte | reçue | annulée | plus tard),
question (etat : ouverte | répondue | annulée), rapport, coche (posé par `cocher` ou par Lucas), reponse et fichier (posés par Lucas depuis le QG).
Pour une tâche, une demande ou une question, la dernière ligne avec le même id donne l'état actuel.
Le QG écrit chaque action de Lucas dans entreprise/boite/ (un fichier par action) ; `boite` les verse dans le journal.
"""
import argparse, contextlib, datetime, hashlib, json, os, re, sys, time
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
import courriers  # e-mails à valider (entreprise/prive/courriers/, jamais publiés)
import index_cerveau  # sommaire du cerveau (cerveau/index.md), refait à chaque construction
import cerveaux  # cerveau personnel des agents (cerveau/agents/<nom>/), cahier : cerveau/projets/cerveau-agents.md

RACINE = Path(__file__).resolve().parent.parent
JOURNAL = Path(os.environ.get("QG_JOURNAL_TEST") or RACINE / "entreprise" / "journal.jsonl")  # la variable ne sert qu'aux tests
SORTIE = RACINE / "entreprise" / "etat.json"
BOITE = RACINE / "entreprise" / "boite"
PLAN = RACINE / "entreprise" / "plan.json"
TYPES = {"tache", "message", "demande", "rapport", "question", "coche", "range"}
# « Rien ne se perd » (cahier §8) : à partir de cette date, chaque parole de Lucas doit avoir une ligne `range` (l'avant est couvert par l'audit du 2026-12-04).
DEPART_RANGE = "2026-12-05T00:00:00+01:00"
DELAI_RANGE_MIN = 60
RIEN_RECU_JOURS = 14
ETATS_ECHEC = ("bloqué", "raté")
MAX_RELANCES = 2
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
    "organisation": ("mon organisation", "comment j'agis"),
    "preferees": ("mes notes préférées", "mes notes preferees"),
    "appris": ("ce que j'ai appris", "savoir-faire appris"),
    "erreurs": ("mes erreurs", "erreurs à ne plus refaire", "ce qu'il fait moins bien", "ce qu'elle fait moins bien"),
    "taches": ("mes 3 dernières tâches", "mes 3 dernieres taches"),
}
MAX_POINTS, MAX_CAR = 10, 280


def fiche(nom):
    """Lit le cerveau de l'agent : le dossier cerveau/agents/<nom>/ (6 notes) s'il existe, sinon l'ancienne fiche <nom>.md.
    Renvoie (memoire, notes préférées). Sections absentes = listes vides."""
    d = RACINE / "cerveau" / "agents" / nom
    fichiers = [d / f"{n}.md" for n in cerveaux.NOTES] if cerveaux.a_un_dossier(nom) else [RACINE / "cerveau" / "agents" / f"{nom}.md"]
    brut = {k: [] for k in SECTIONS}
    for f in fichiers:
        cle = None
        for l in (entete(f.read_text(encoding="utf8"))[1].splitlines() if f.exists() else []):
            if l.startswith("## "):
                titre = l[3:].strip().lower().replace("’", "'")
                cle = next((k for k, ts in SECTIONS.items() if any(titre.startswith(t) for t in ts)), None)
            elif cle and l.startswith("- ") and l[2:].strip() not in ("", "X") and not l[2:].startswith("X ("):
                brut[cle].append(l[2:].strip())
            elif cle and l.startswith((" ", "\t")) and l.strip() and brut[cle]:
                brut[cle][-1] += " " + l.strip()  # suite d'un point sur la ligne suivante
    prefere, globales = [], cerveaux.notes_globales()
    for p in brut.pop("preferees"):
        for m in dict.fromkeys(re.findall(r"\[\[([^\]|#]+)", p)):
            if m in globales:  # seulement les notes globales qui existent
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


SEUIL_SUSPECTE_MIN = 20  # une tâche « en cours » sans nouvelle de son agent depuis 20 min est suspecte
INACTIFS = {"lucas"}


def _minutes_depuis(date_iso, ici):
    try:
        d = datetime.datetime.fromisoformat(date_iso)
    except (ValueError, TypeError):
        return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=ici.tzinfo)
    return max(0, int((ici - d).total_seconds() // 60))


def taches_suspectes(journal, seuil=SEUIL_SUSPECTE_MIN):
    """Tâches « en cours » dont l'agent n'a plus donné signe de vie (ni ligne de journal de sa part, ni fichier modifié vu par
    les lignes auto du QG local) depuis `seuil` min. Même règle que silence() de qg/qg.js.
    Un agent repousse l'alerte en renvoyant une ligne tache « en cours » (ou n'importe quelle ligne de journal de sa part)."""
    ici = datetime.datetime.now(ZoneInfo("Europe/Brussels"))
    derniere, vues = {}, {}
    plus_tard = lambda a, b: b if a is None or (_minutes_depuis(b, ici) or 0) < (_minutes_depuis(a, ici) or 0) else a  # noqa: E731
    for x in journal:
        de = x.get("de")
        if x.get("auto"):  # ligne automatique du QG local : jamais une nouvelle de l'agent, mais elle dit quand il a touché un fichier
            if x.get("pour") and x.get("derniere_activite"):
                derniere[x["pour"]] = plus_tard(derniere.get(x["pour"]), x["derniere_activite"])
            continue
        if de and de not in INACTIFS and x.get("date"):
            derniere[de] = plus_tard(derniere.get(de), x["date"])
        if x.get("type") == "tache" and de:
            vues[(de, x.get("id") or x.get("texte", ""))] = x
    res = []
    for (de, tid), x in vues.items():
        if x.get("etat") != "en cours" or de == "max":
            continue
        m = _minutes_depuis(derniere.get(de), ici)
        if m is not None and m >= seuil:
            res.append({"de": de, "id": tid, "texte": x.get("texte", ""), "depuis": x.get("date", ""), "sans_nouvelle_min": m,
                        "derniere_activite": derniere.get(de)})
    return sorted(res, key=lambda s: -s["sans_nouvelle_min"])


def afficher_suspectes(journal):
    sus = taches_suspectes(journal)
    for s in sus:
        print(f"! SANS NOUVELLE depuis {s['sans_nouvelle_min']} min (dernière activité {str(s.get('derniere_activite') or '')[11:16]}) · {s['de']} · {s['id']} : {s['texte']} → Max prévient le duo du pôle")
    return sus


def nom_modele(brut):
    """Nom lisible du modèle pour le QG : « claude-opus-5-5 » → « Opus 5.5 », « sonnet » → « Sonnet »."""
    m = re.fullmatch(r"(?:claude-)?([a-z]+)(?:-(\d+)(?:-(\d+))?)?", (brut or "").strip().lower())
    if not m or m.group(1) == "session":
        return brut
    version = ".".join(x for x in m.groups()[1:] if x)
    return f"{m.group(1).capitalize()} {version}".strip()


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
        fiche_md = RACINE / "cerveau" / "agents" / (f"{meta['name']}/moi.md" if cerveaux.a_un_dossier(meta["name"]) else f"{meta['name']}.md")
        resume = entete(fiche_md.read_text(encoding="utf8"))[0].get("resume", "") if fiche_md.exists() else ""
        sortie.append({
            "resume": resume,
            "memoire": memoire, "prefere": prefere, "tachesRecentes": recentes, "occupe": occupe,
            "id": meta["name"], "nom": meta["nom"], "pole": meta["pole"], "titre": meta["titre"], "role": meta["role"],
            "manager": meta.get("manager") == "oui", "modele": nom_modele(meta.get("model", "session")),
            "outils": [x.strip() for x in meta.get("affiche_outils", "").split(",") if x.strip()],
            "lit": [x.strip() for x in meta.get("lit", "").split(",") if x.strip()],
            "declencheur": meta.get("declencheur", ""),
        })
    return sortie, erreurs


def notes():
    sortie = []
    for f in sorted((RACINE / "cerveau").rglob("*.md")):
        rel = f.relative_to(RACINE / "cerveau")
        if cerveaux.est_perso(rel):  # les notes perso (cerveau/agents/<nom>/*.md) n'existent que dans etat.json > cerveaux
            continue
        t = f.read_text(encoding="utf8")
        sortie.append({"f": f.name, "chemin": f"cerveau/{rel.as_posix()}", "cat": rel.parts[0] if len(rel.parts) > 1 else "racine",
                       "tags": index_cerveau.tags_de(index_cerveau.entete(t)[0]),
                       "liens": sorted({l + ".md" for l in re.findall(r"\[\[([^\]|#]+)", t)}), "t": t})
    noms = {n["f"] for n in sortie}
    for n in sortie:
        n["liens"] = [l for l in n["liens"] if l in noms and l != n["f"]]
    return sortie


_PROSP_A = ("a_trier", "retenu", "email_pret", "contacte", "repondu", "interesse", "pas_interesse", "ecarte", "oppose")
PROSP_ST = {"annonceurs": _PROSP_A, "flottes": _PROSP_A,  # flottes (taxis, sociétés) : comptées à part, onglet Conducteurs
            "conducteurs": ("inscrit", "a_appeler", "appele", "valide", "compte_a_creer", "refuse", "en_pause")}


def compteurs_prospection():
    """Compteurs publics de l'onglet Prospection (contrat 2026-12-06 §11) : entreprise/prospection-compteurs.json, écrit par le QG du Mac.
    Seulement des nombres connus (statuts du contrat) et deux dates : tout le reste est ignoré, jamais un nom. Absent ou abîmé : None."""
    try:
        c = json.loads((RACINE / "entreprise" / "prospection-compteurs.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(c, dict):
        return None
    nb = lambda v: v if isinstance(v, int) and not isinstance(v, bool) and 0 <= v < 10**6 else 0  # noqa: E731
    date = lambda v, n: v if isinstance(v, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}" + (r"T[0-9:.+\-Z]{5,30}" if n else ""), v) else None  # noqa: E731
    r = c.get("recherche") if isinstance(c.get("recherche"), dict) else {}
    out = {"version": 1, "maj": date(c.get("maj"), True)}
    for k, sts in PROSP_ST.items():
        d = c.get(k) if isinstance(c.get(k), dict) else {}
        out[k] = {s: nb(d.get(s)) for s in sts}
    out["recherche"] = {"active": r.get("active") is True, "dernier_lot": date(r.get("dernier_lot"), False), "lots_semaine": nb(r.get("lots_semaine"))}
    return out


def version_qg(dossier=None):
    """Empreinte courte du contenu de qg/*.js, *.css, *.html (seulement le QG : le QG compare avec celle qu'il avait au chargement).
    `dossier` : une copie du QG (celle que le mode local sert à Lucas) au lieu du vrai dossier."""
    h, d = hashlib.sha1(), Path(dossier or RACINE / "qg")
    for f in sorted([*d.glob("*.js"), *d.glob("*.css"), *d.glob("*.html")]):
        h.update(f.name.encode() + b"\0" + f.read_bytes() + b"\0")
    return h.hexdigest()[:10]


def nb_relances(journal, tache_id):
    """Relances de Lucas comptées dans les 2 : ni les reprises automatiques, ni celles mangées par la limite de l'abonnement (perdue)."""
    return sum(1 for x in journal if x.get("type") == "relance" and x.get("id") == tache_id and not x.get("reprise") and not x.get("perdue"))


def relance_perdue(rid):
    """La tâche relancée par Lucas a buté sur la limite de l'abonnement : cette relance ne compte pas (elle repart au retour des crédits)."""
    with verrou_journal():
        journal, _ = lire_journal()
        n = 0
        for x in journal:
            if x.get("type") == "relance" and x.get("rid") == rid and not x.get("perdue"):
                x["perdue"] = "limite"
                n += 1
        if n:
            _recrire(journal)
    return n


def cycle_de(agent, tache_id, journal=None):
    """La tâche (agent, id) telle que la voient les piles : ses lignes fusionnées (consigne, modèle, chantier gardés), ou {}."""
    journal = lire_journal()[0] if journal is None else journal
    c = {}
    for x in sorted(journal, key=lambda x: x.get("date", "")):
        if x.get("type") == "tache" and x.get("de") == agent and x.get("id") == tache_id:
            c = cycle_tache(c, x)
    return c


def echecs(journal, ags=()):
    """Tâches dont le DERNIER état est bloqué ou raté (une tâche = son id, la dernière ligne fait foi)."""
    pole = {a["id"]: a["pole"] for a in ags}
    vues = {}
    for x in journal:
        if x.get("type") == "tache" and x.get("id"):
            vues[(x.get("de"), x["id"])] = x
    res = [{"id": x["id"], "agent": x.get("de", ""), "pole": pole.get(x.get("de"), ""), "texte": x.get("texte", ""),
            "date": x.get("date", ""), "etat": x.get("etat", ""), "relances": nb_relances(journal, x["id"])}
           for x in vues.values() if x.get("etat") in ETATS_ECHEC]
    return sorted(res, key=lambda e: e["date"], reverse=True)


def _ags(journal):
    poles = json.loads((RACINE / "entreprise" / "poles.json").read_text(encoding="utf8"))
    return agents({p["id"] for p in poles}, journal)[0]


def relancer(tache_id, texte=""):
    """Lucas relance une tâche en échec (max 2 par tâche). Renvoie (ok, message).
    2026-12-05 (Lucas : « la tâche bloquée ne se relance jamais ») : si la tâche a une consigne (confiée par `confier`), elle retourne
    TOUT DE SUITE dans la pile de l'agent, même consigne, même modèle, même chantier, sans passer par Max. Sinon (tâche ouverte à la main,
    sans consigne), Max est réveillé comme avant pour la reconfier."""
    journal, _ = lire_journal()
    t = next((e for e in echecs(journal, _ags(journal)) if e["id"] == tache_id), None)
    if not t:
        return False, f"« {tache_id} » n'est pas une tâche bloquée ou ratée."
    if t["relances"] >= MAX_RELANCES:
        return False, (f"« {tache_id} » a déjà été relancée {MAX_RELANCES} fois : on ne relance pas une 3e fois. "
                       "Max et le duo du pôle doivent en parler avec Lucas.")
    n = t["relances"] + 1
    c = cycle_de(t["agent"], tache_id, journal)
    rid = f"{time.time_ns():x}"
    ligne = {"date": maintenant(), "type": "relance", "de": "lucas", "a": "max", "id": tache_id, "agent": t["agent"],
             "pole": t["pole"], "relances": n, "rid": rid,
             "texte": texte or f"Relance {n}/{MAX_RELANCES} de la tâche « {t['texte']} » ({t['agent']}, {t['etat']})"}
    if not c.get("consigne"):
        ecrire({**ligne, "a_traiter": True})
        return True, f"Relance {n}/{MAX_RELANCES} enregistrée pour {tache_id} ({t['agent']}) : Max la reconfie (pas de consigne gardée)."
    ecrire({**ligne, "a_traiter": True, "directe": True})  # Max est prévenu (cause à chercher avec le duo) mais ne relance rien lui-même
    attente = {"date": maintenant(), "type": "tache", "de": t["agent"], "id": tache_id, "etat": "en attente", "texte": c.get("texte") or t["texte"],
               "consigne": c["consigne"], "confie_par": "lucas", "rid": rid, "reprendre": True, "limite": False,
               "pourquoi": f"relancée par Lucas ({n}/{MAX_RELANCES})"}
    for k in ("modele", "zone"):
        if c.get(k):
            attente[k] = c[k]
    ecrire(attente)
    return True, f"Relance {n}/{MAX_RELANCES} : « {tache_id} » est remise dans la pile de {t['agent']} (même consigne, même modèle)."


def retirer(tache_id):
    """2026-12-06 (Lucas : « une tâche en échec reste en échec pour toujours ») : bouton « Supprimer » du bloc Échecs.
    Le journal ne s'efface jamais : une ligne passe la tâche en « annulé » (retiree: True). Refusé si le DERNIER état n'est plus
    bloqué/raté (relancée entre-temps, finie…). Une tâche retirée ne revient ni dans les piles, ni en reprise, ni en relance,
    et ne réclame plus de trace dans le cerveau (décision d'Axel). Renvoie (ok, message)."""
    journal, _ = lire_journal()
    t = next((e for e in echecs(journal, _ags(journal)) if e["id"] == tache_id), None)
    if not t:
        return False, f"« {tache_id} » n'est pas (ou plus) une tâche bloquée ou ratée : rien retiré."
    ecrire({"date": maintenant(), "type": "tache", "de": t["agent"], "id": tache_id, "etat": "annulé", "texte": t["texte"],
            "confie_par": "lucas", "retiree": True, "pourquoi": "retirée par Lucas"})
    return True, f"« {tache_id} » ({t['agent']}) est retirée des échecs."


def _retirees(journal):
    """(id, agent) dont la dernière ligne `tache` est un retrait de Lucas."""
    der = {}
    for x in journal:
        if x.get("type") == "tache" and x.get("id"):
            der[(x["id"], x.get("de"))] = x
    return {k for k, x in der.items() if x.get("retiree")}


def _dt(date_iso):
    """Date ISO du journal (avec Z, avec fuseau ou sans) -> datetime avec fuseau Bruxelles ; None si illisible."""
    try:
        d = datetime.datetime.fromisoformat(str(date_iso).replace("Z", "+00:00"))
    except ValueError:
        return None
    return (d.replace(tzinfo=ZoneInfo("Europe/Brussels")) if d.tzinfo is None else d).astimezone(ZoneInfo("Europe/Brussels"))


def _depuis_min(date_iso, ici):
    d = _dt(date_iso)
    return None if d is None else max(0, int((ici - d).total_seconds() // 60))


def _apres_depart(date_iso):
    d, dep = _dt(date_iso), _dt(DEPART_RANGE)
    return d is not None and d >= dep


def controle_range(journal, ici=None):
    """« Rien ne se perd » (cahier §8). Renvoie (nonRanges, rangesSansTrace) :
    - nonRanges : paroles de Lucas (message, reponse, fichier) postérieures à DEPART_RANGE sans ligne `range` après DELAI_RANGE_MIN min ;
    - rangesSansTrace : ligne `range` dont une note citée n'existe pas ou n'a aucune ligne datée du jour du message ou après."""
    ici = ici or datetime.datetime.now(ZoneInfo("Europe/Brussels"))
    ranges = [x for x in journal if x.get("type") == "range"]
    couverts = {x.get("reponse_a") for x in ranges}
    non = []
    for x in journal:
        if x.get("de") == "lucas" and x.get("type") in ("message", "reponse", "fichier") and _apres_depart(x.get("date")) \
                and x.get("date") not in couverts:
            m = _depuis_min(x["date"], ici)
            if m is not None and m >= DELAI_RANGE_MIN:
                non.append({"date": x["date"], "a": x.get("a") or x.get("id") or "", "texte": (x.get("texte") or "")[:80], "depuis_min": m})
    sans = []
    for r in ranges:
        dm = _dt(r.get("reponse_a"))
        jour = dm.date().isoformat() if dm else str(r.get("reponse_a", ""))[:10]
        notes = r.get("notes") or []
        reelles = [c for c in notes if (RACINE / c).resolve() != cerveaux.SAVOIR.resolve()]
        if notes and not reelles:  # seule la note générée est citée : aucune vraie trace (cahier §11 B)
            sans.append({"date": r.get("date", ""), "reponse_a": r.get("reponse_a", ""), "note": notes[0],
                         "raison": "note générée seule : cite la note d'origine"})
        for chemin in reelles:  # la note générée, citée en plus d'une vraie note, est simplement ignorée
            f = RACINE / chemin
            dates = cerveaux.DATE.findall(f.read_text(encoding="utf8")) if f.is_file() else []
            if not f.is_file():
                sans.append({"date": r.get("date", ""), "reponse_a": r.get("reponse_a", ""), "note": chemin, "raison": "note introuvable"})
            elif not any(d >= jour for d in dates):
                sans.append({"date": r.get("date", ""), "reponse_a": r.get("reponse_a", ""), "note": chemin, "raison": f"aucune ligne datée du {jour} ou après"})
    return sorted(non, key=lambda n: n["date"]), sans


def _a_trace(agent, tache_id):
    """Une ligne `- … [id] …` dans erreurs.md ou recus.md de l'agent (ou, sans dossier encore, dans son ancienne fiche)."""
    d = RACINE / "cerveau" / "agents"
    fichiers = [d / agent / "erreurs.md", d / agent / "recus.md"] if cerveaux.a_un_dossier(agent) else [d / f"{agent}.md"]
    return any(l.lstrip().startswith("- ") and f"[{tache_id}]" in l for f in fichiers if f.is_file() for l in f.read_text(encoding="utf8").splitlines())


def erreurs_sans_trace(journal, ags, ici=None):
    """Chaque échec (tâche bloquée ou ratée) et chaque relance, depuis DEPART_RANGE, exige dans les DELAI_RANGE_MIN min une trace
    `- AAAA-MM-JJ [id-tâche] : …` dans le cerveau de l'agent (erreurs.md ou recus.md)."""
    ici = ici or datetime.datetime.now(ZoneInfo("Europe/Brussels"))
    vus = {}
    for e in echecs(journal, ags):
        vus[(e["id"], e["agent"])] = e["date"]
    for x in journal:
        if x.get("type") == "relance" and x.get("id") and x.get("agent") and not x.get("perdue"):
            k = (x["id"], x["agent"])
            if k not in vus or (x.get("date", "") > vus[k]):
                vus[k] = x.get("date", "")
    res = []
    retirees = _retirees(journal)  # échec retiré par Lucas : plus de trace réclamée (Axel, 2026-12-06)
    for (tid, ag), date in vus.items():
        if (tid, ag) in retirees:
            continue
        m = _depuis_min(date, ici)
        if _apres_depart(date) and m is not None and m >= DELAI_RANGE_MIN and not _a_trace(ag, tid):
            res.append({"id": tid, "agent": ag, "depuis_min": m})
    return sorted(res, key=lambda r: -r["depuis_min"])


def tous_les_cerveaux(ags, themes=None):
    """etat.json > cerveaux : un résumé léger par agent ayant un dossier (le texte complet se charge à la demande dans le QG)."""
    eq = cerveaux.equipe()
    globales = cerveaux.notes_globales()
    themes = cerveaux.themes_index() if themes is None else themes
    ids = {a["id"] for a in ags}
    res = {}
    for a in ags:
        c = cerveaux.cerveau(a["id"], eq, globales, ids, themes)
        if c:
            if a["id"] != "max":
                al = cerveaux.alerte_rien_recu(c, RIEN_RECU_JOURS, DEPART_RANGE[:10])
                if al:
                    c["alertes"].append(al)
            res[a["id"]] = c
    return res


def _en_cours(journal):
    """Dernière ligne `tache` de chaque (agent, id) dont l'état est « en cours » (hors Max et Lucas)."""
    vues = {}
    for x in journal:
        if x.get("type") == "tache" and x.get("de") and x.get("id"):
            vues[(x["de"], x["id"])] = x
    return [x for (de, _), x in vues.items() if x.get("etat") == "en cours" and de not in ("max", "lucas")]


def a_ranger_liste(journal, ags, non, sans, erreurs):
    """Contrat §10 : liste détaillée « à ranger » (aRangerListe). `oubliee` = rien ni personne en cours ET l'élément n'est pas rangé."""
    oubliee = not _en_cours(journal)
    action = "ranger" if oubliee else None
    texte_tache = {e["id"]: e["texte"] for e in echecs(journal, ags)}
    for x in journal:
        if x.get("type") == "relance" and x.get("id") and x["id"] not in texte_tache:
            texte_tache[x["id"]] = x.get("texte", "")
    res = []
    for n in non:
        res.append({"id": n["date"], "type": "message", "agent": n["a"], "texte": n["texte"][:80], "depuis_min": n["depuis_min"],
                    "oubliee": oubliee, "action": action})
    for e in erreurs:
        res.append({"id": e["id"], "type": "echec", "agent": e["agent"], "texte": (texte_tache.get(e["id"]) or e["id"])[:80],
                    "depuis_min": e["depuis_min"], "oubliee": oubliee, "action": action})
    ici = datetime.datetime.now(ZoneInfo("Europe/Brussels"))
    for r in sans:
        ligne = next((x for x in journal if x.get("type") == "range" and x.get("reponse_a") == r["reponse_a"]), {})
        res.append({"id": r["reponse_a"], "type": "range_sans_trace", "agent": ligne.get("de", ""), "texte": f"{r['note']} : {r['raison']}"[:80],
                    "depuis_min": _depuis_min(r.get("date"), ici) or 0, "oubliee": oubliee, "action": action})
    return res


def ranger(elem_id):
    """Bouton « Ranger maintenant » : demande à l'agent concerné de ranger. Ignoré si l'élément n'est plus à ranger. Renvoie (ok, message)."""
    journal, _ = lire_journal()
    ags = _ags(journal)
    non, sans = controle_range(journal)
    el = next((e for e in a_ranger_liste(journal, ags, non, sans, erreurs_sans_trace(journal, ags)) if e["id"] == elem_id), None)
    if not el:
        return False, f"« {elem_id} » n'est plus à ranger : ignoré."
    if not el["agent"]:
        return False, f"« {elem_id} » : agent concerné inconnu, ignoré."
    ecrire({"date": maintenant(), "type": "message", "de": "qg", "a": el["agent"], "reponse_a": elem_id, "a_traiter": True,
            "texte": f"(à ranger) {elem_id} : range cette info ou dis pourquoi rien à ranger"})
    return True, f"Demande de rangement envoyée à {el['agent']} pour {elem_id}."


# ---------- Reprise après coupure (contrat §10, option B) ----------
REPRISE_MAX_H = 24
REPRISE_MAX_TACHES = 3


def _reprise_deja(journal, tache_id):
    return any(x.get("type") == "relance" and x.get("id") == tache_id and x.get("reprise") for x in journal)


def candidates_reprise(journal=None, ici=None):
    """Tâches « en cours » reprenables : hors max/lucas, hors duo (id « duo-… » ; managers ; bras droit en avis), moins de 24 h. 3 au plus."""
    journal = lire_journal()[0] if journal is None else journal
    ici = ici or datetime.datetime.now(ZoneInfo("Europe/Brussels"))
    eq = cerveaux.equipe()
    res = []
    for x in sorted(_en_cours(journal), key=lambda t: t.get("date", "")):
        a = eq.get(x["de"], {})
        duo = (x["id"].startswith("duo-") or a.get("manager")
               or (a.get("bras_droit") and re.search(r"\bavis\b", x.get("texte", ""), re.I)))
        m = _depuis_min(x.get("date"), ici)
        if duo or m is None or m >= REPRISE_MAX_H * 60:
            continue
        res.append({"agent": x["de"], "id": x["id"], "texte": x.get("texte", ""), "depuis_min": m})
    return res[:REPRISE_MAX_TACHES]


def prendre_reprise(agent, tache_id):
    """Relit l'état juste avant la reprise. Renvoie « reprendre » (ligne `relance` reprise:true écrite), « raté » (2e coupure) ou « sauter »."""
    journal, _ = lire_journal()
    if not any(c["agent"] == agent and c["id"] == tache_id for c in candidates_reprise(journal)):
        return "sauter"
    if _reprise_deja(journal, tache_id):
        t = next(x for x in _en_cours(journal) if x["id"] == tache_id and x["de"] == agent)
        ecrire({"date": maintenant(), "type": "tache", "de": agent, "id": tache_id, "etat": "raté", "texte": t.get("texte", ""),
                "pourquoi": "coupée deux fois"})
        construire()
        return "raté"
    ecrire({"date": maintenant(), "type": "relance", "de": "local", "a": agent, "id": tache_id,
            "texte": "reprise après coupure", "reprise": True})
    construire()
    return "reprendre"


def consigne_reprise(tache_id):
    return (f"La session a été coupée. Relis `git diff`, `git status` et les fichiers de la tâche {tache_id}, continue là où c'est resté "
            "sans refaire ce qui est fait. Aucun envoi ni publication sans l'accord de Lucas. "
            "Ferme la tâche (`--etat fait`) ou, si tu ne peux pas, `--etat bloqué` avec la raison.")


def construire():
    poles = json.loads((RACINE / "entreprise" / "poles.json").read_text(encoding="utf8"))
    journal, e2 = lire_journal()
    ags, e1 = agents({p["id"] for p in poles}, journal)
    themes = cerveaux.themes_index()  # thèmes des vraies notes globales (la note générée exclue : sinon tout sujet serait « connu »)
    savoir, _ = cerveaux.savoir(themes=themes)  # avant l'index : la note générée y apparaît avec ses thèmes connus
    e3 = index_cerveau.construire_index()
    plan = json.loads(PLAN.read_text(encoding="utf8")) if PLAN.exists() else {"phases": []}
    coches = {}
    # par date et non par ordre du fichier : après une fusion avec GitHub, les lignes peuvent être mélangées (la dernière coche fait foi)
    for x in sorted(journal, key=lambda x: (_dt(x.get("date", "")) or datetime.datetime.min.replace(tzinfo=ZoneInfo("Europe/Brussels")))):
        if x.get("type") == "coche":
            coches[x["id"]] = {"fait": x.get("fait", True), "par": x["de"], "date": x["date"]}
    for ph in plan["phases"]:
        for e in ph["etapes"]:
            c = coches.get(f"{ph['id']}/{e['id']}")
            e["fait"] = bool(c and c["fait"])
            if c:
                e["par"], e["date"] = c["par"], c["date"]
    sus = taches_suspectes(journal)
    par_agent = {}
    for s in sus:
        par_agent.setdefault(s["de"], s)  # la plus ancienne en premier (tri décroissant)
    for a in ags:
        s = par_agent.get(a.get("id") or a.get("name"))
        a["occupe"]["suspect"] = bool(s)
        a["occupe"]["sans_nouvelle_min"] = s["sans_nouvelle_min"] if s else 0
        for t in a.get("tachesRecentes", []):
            ts = next((z for z in sus if z["de"] == (a.get("id") or a.get("name")) and z["id"] == t.get("id")), None)
            t["suspect"] = bool(ts)
            t["sans_nouvelle_min"] = ts["sans_nouvelle_min"] if ts else 0
    etat = {"maj": maintenant(), "poles": poles, "agents": ags, "notes": notes(), "plan": plan, "journal": journal,
            "courriers": [], "suspectes": sus,  # e-mails : jamais publiés (adresses), le QG local les sert (local.py)
            "echecs": echecs(journal, ags), "version_qg": version_qg(),
            "prospection": compteurs_prospection()}  # nombres seulement (contrat Prospection §11)
    etat["cerveaux"] = tous_les_cerveaux(ags, themes)
    etat["savoir"] = savoir
    etat["nonRanges"], etat["rangesSansTrace"] = controle_range(journal)
    etat["erreursSansTrace"] = erreurs_sans_trace(journal, ags)
    etat["aRanger"] = len(etat["nonRanges"]) + len(etat["erreursSansTrace"]) + len(etat["rangesSansTrace"])
    etat["aRangerListe"] = a_ranger_liste(journal, ags, etat["nonRanges"], etat["rangesSansTrace"], etat["erreursSansTrace"])
    e4 = [f"cerveau de {n} · {al}" for n, c in etat["cerveaux"].items() for al in c["alertes"]]
    e4 += [f"à ranger : parole de Lucas du {n['date']} (pour {n['a']}) sans ligne « range » depuis {n['depuis_min']} min" for n in etat["nonRanges"]]
    e4 += [f"à ranger : échec {r['id']} ({r['agent']}) sans trace dans son cerveau depuis {r['depuis_min']} min" for r in etat["erreursSansTrace"]]
    e4 += [f"rangé sans trace : {r['note']} ({r['raison']}) pour le message du {r['reponse_a']}" for r in etat["rangesSansTrace"]]
    ecrire_d_un_coup(SORTIE, json.dumps(etat, ensure_ascii=False, indent=1))
    for e in e1 + e2 + e3 + e4:
        print("ATTENTION :", e, file=sys.stderr)
    cons = {n: len(c.get("conseils", [])) for n, c in etat["cerveaux"].items() if c.get("conseils")}
    if cons:  # simple conseil de présentation (cahier §11), jamais une alerte, une seule ligne
        print(f"Conseil : {sum(cons.values())} note(s) avec un point de plus de {cerveaux.MAX_CAR} caractères "
              f"({', '.join(sorted(cons))}) : découper en sous-points, sans rien supprimer.")
    print(f"QG reconstruit : {len(ags)} agents, {len(etat['notes'])} notes, {len(journal)} lignes de journal.")
    return not (e1 or e2)


def ecrire_d_un_coup(chemin, texte):
    """Écrit à côté puis remplace : celui qui lit au même moment voit l'ancien fichier entier ou le nouveau entier, jamais une moitié."""
    tmp = chemin.with_name(f".{chemin.name}.{os.getpid()}.tmp")
    tmp.write_text(texte, encoding="utf8")
    os.replace(tmp, chemin)


@contextlib.contextmanager
def verrou_journal():
    """Un seul écrivain à la fois sur le journal (plusieurs Max et agents écrivent en même temps en mode local)."""
    JOURNAL.parent.mkdir(exist_ok=True)
    with open(JOURNAL.parent / ".journal.verrou", "w") as v:
        try:
            import fcntl
            fcntl.flock(v, fcntl.LOCK_EX)
        except ImportError:  # pas de verrou sur ce système : comme avant
            pass
        yield


def _recrire(journal):
    ecrire_d_un_coup(JOURNAL, "".join(json.dumps(x, ensure_ascii=False) + "\n" for x in journal))


def ecrire(ligne):
    with verrou_journal():
        with JOURNAL.open("a", encoding="utf8") as f:
            f.write(json.dumps(ligne, ensure_ascii=False) + "\n")


def verser():
    """Verse TOUT DE SUITE dans le journal ce que Lucas a fait dans le QG (fichiers de entreprise/boite/) : le message ne peut plus
    disparaître, même si Max est occupé. Chaque ligne garde « a_traiter » jusqu'à ce qu'un Max s'en soit occupé."""
    BOITE.mkdir(exist_ok=True)
    n = 0
    for f in sorted(BOITE.glob("*.json")):
        try:
            x = json.loads(f.read_text(encoding="utf8"))
        except json.JSONDecodeError:
            print("ATTENTION : boîte illisible", f.name, file=sys.stderr)
            continue
        x.pop("en_attente", None)  # marque d'affichage du QG, jamais dans le journal
        x.update({"de": "lucas", "a_traiter": True})
        x.setdefault("date", maintenant())
        n += 1
        if x.get("type") == "relance":  # bouton « Relancer » du QG : on vérifie la tâche et le plafond de 2 relances
            f.unlink()
            ok, msg = relancer(str(x.get("id", "")), str(x.get("texte", "")))
            if not ok:
                ecrire({"date": maintenant(), "type": "message", "de": "max", "a": "lucas", "texte": msg})
            print("Relance :", msg)
            continue
        if x.get("type") == "retirer":  # bouton « Supprimer » du bloc Échecs : on revérifie que la tâche est encore en échec
            f.unlink()
            ok, msg = retirer(str(x.get("id", "")))
            if not ok:
                ecrire({"date": maintenant(), "type": "message", "de": "max", "a": "lucas", "texte": msg})
            print("Retirer :", msg)
            continue
        if x.get("type") == "ranger":  # bouton « Ranger maintenant » : on transmet à l'agent, sauf si déjà rangé
            f.unlink()
            ok, msg = ranger(str(x.get("id", "")))
            print("Ranger :", msg)
            continue
        if x.get("type") == "courrier":  # clic de Lucas sur un e-mail (QG en ligne) : on applique la décision au fichier
            try:
                courriers.decider(str(x.get("id", "")), x.get("decision", ""), x.get("mot", ""))
            except (ValueError, OSError, KeyError, json.JSONDecodeError) as e:
                print("ATTENTION : décision d'e-mail ignorée :", e, file=sys.stderr)
            x.setdefault("texte", f"E-mail {x.get('id')} : {x.get('decision')}")
        ecrire(x)
        f.unlink()
    return n


CLOS = {"fait", "annulé", "fini", "finie", "faite", "terminé", "terminée"}  # mêmes équivalents que etatNorm (qg/qg.js)


def etat_clos(etat):
    return str(etat or "").strip().lower() in CLOS


def cycle_tache(avant, x):
    """Même règle que dernier() de qg/qg.js (2026-12-05, durées fausses vues par Lucas). Un cycle = de la 1re ligne jusqu'à
    « fait »/« annulé » ; un id rouvert après ça repart de zéro. entree = 1re ligne du cycle (rang de pile, départ des piles,
    alerte gelée) ; debut_cours = 1re ligne « en cours » du cycle (durée affichée ; « bloqué » puis « en cours » la garde).
    « debut » = entree, gardé tel quel pour outils/local.py (piles et alerte gelée)."""
    cycle = avant if avant and not etat_clos(avant.get("etat")) else {}
    d = x.get("date", "")
    entree = cycle.get("entree", d)
    cours = cycle.get("debut_cours") or (d if str(x.get("etat") or "").strip().lower() == "en cours" else None)
    return {**cycle, **x, "entree": entree, "debut": entree, "debut_cours": cours}


def id_ferme(journal, de, ident):
    """True si la dernière ligne de la tâche (de, ident) est close : la rouvrir mélange deux tâches (utiliser un id neuf)."""
    der = None
    for y in journal:
        if y.get("type") == "tache" and y.get("de") == de and y.get("id") == ident:
            der = y
    return bool(der and etat_clos(der.get("etat")))


def file_attente(journal=None):
    """Pile de chaque agent : ses tâches dont le dernier état est « en attente », la plus ancienne d'abord. {agent: [ligne « en attente »]}"""
    journal = lire_journal()[0] if journal is None else journal
    vues = {}
    for x in sorted(journal, key=lambda x: x.get("date", "")):  # par date : après une fusion GitHub, l'ordre du fichier n'est pas sûr
        if x.get("type") == "tache" and x.get("id"):
            k = (x.get("de"), x["id"])
            vues[k] = cycle_tache(vues.get(k), x)
    piles = {}
    for (de, _), x in sorted(vues.items(), key=lambda kv: kv[1]["entree"]):
        if x.get("etat") == "en attente":
            piles.setdefault(de, []).append(x)
    return piles


STATUT_MAX = RACINE / "entreprise" / ".statut-max"  # ce que Max est en train de faire (« parle avec le pôle X »), affiché dans le chat de Lucas


def pole_de(agent):
    """Pôle d'un agent, lu dans sa fiche .claude/agents/<agent>.md (champ pole:) ; « » si inconnu."""
    try:
        m = re.search(r"^pole:\s*(\S+)", (RACINE / ".claude" / "agents" / f"{agent}.md").read_text(encoding="utf8"), re.M)
        return m.group(1) if m else ""
    except OSError:
        return ""


HORS_QG = "hors-qg"  # marque de zone : la tâche ne touche PAS ce qui est servi à Lucas (qg/, outils/local.py, outils/qg.py = « journal_qg »)


def zone_brute(zone):
    """Valeurs du champ zone (« qg », « outils,hors-qg »…), en minuscules."""
    return {v.strip().lower() for v in str(zone or "").split(",") if v.strip()}


def touche_qg(zone):
    """Une tâche touche-t-elle ce qui est servi à Lucas ? (décision du duo Axel + Léo, 2026-12-05 : les flèches ne sont bloquées
    que par une tâche qui touche le QG). Hors QG SEULEMENT si la zone dit « hors-qg » sans « qg » ; sans zone ou zone inconnue = QG."""
    z = zone_brute(zone)
    return not (HORS_QG in z and "qg" not in z)


def zones_de(tache):
    """Chantiers touchés par une tâche (champ zone, ex. « qg », « site,application ») ; par défaut le pôle de l'agent.
    Deux tâches qui partagent un chantier ne tournent JAMAIS en même temps (règle de Lucas : pas deux agents sur les mêmes fichiers).
    « hors-qg » n'est pas un chantier (seulement la marque pour les flèches) : il ne compte pas ici."""
    z = zone_brute(tache.get("zone")) - {HORS_QG}
    return z or {pole_de(tache.get("de", "")) or "tout"}


def confier(agent, tache_id, texte, consigne, modele=None, par="max", zone=None):
    """Max confie une tâche à un agent : elle se met dans SA pile (« en attente »). Le mode local la lance dès que l'agent a fini
    la précédente (une tâche à la fois par agent). Max, lui, est libre tout de suite."""
    ligne = {"date": maintenant(), "type": "tache", "de": agent, "id": tache_id, "etat": "en attente", "texte": texte,
             "consigne": consigne, "confie_par": par}
    if modele:
        ligne["modele"] = modele
    if zone:
        ligne["zone"] = zone
    ecrire(ligne)
    return ligne


def etat_tache(agent, tache_id):
    e = None
    for x in sorted(lire_journal()[0], key=lambda x: x.get("date", "")):
        if x.get("type") == "tache" and x.get("de") == agent and x.get("id") == tache_id:
            e = x.get("etat")
    return e


def prendre(prise):
    """Mode local : réserve pour UN Max (identifiant `prise`) tout ce qui attend et qu'aucun autre Max n'a pris. Rend les lignes réservées."""
    with verrou_journal():
        journal, _ = lire_journal()
        pris = [x for x in journal if x.get("a_traiter") and not x.get("pris")]
        for x in pris:
            x["pris"] = prise
        if pris:
            _recrire(journal)
    return pris


def liberer(prise=None):
    """Rend ce qu'un Max avait réservé sans le finir (ce Max-là, ou tous au démarrage du mode local)."""
    with verrou_journal():
        journal, _ = lire_journal()
        n = 0
        for x in journal:
            if x.get("pris") and x.get("a_traiter") and (prise is None or x["pris"] == prise):
                del x["pris"]
                n += 1
        if n:
            _recrire(journal)
    return n


def boite():
    """Verse dans le journal ce que Lucas a fait dans le QG, puis liste ce qui attend une réponse de CE Max (et le marque « vu »).
    Mode local : la variable QG_PRISE dit quelles lignes sont pour ce Max (plusieurs Max peuvent tourner en même temps)."""
    verser()
    prise = os.environ.get("QG_PRISE")
    with verrou_journal():
        journal, _ = lire_journal()
        a_faire = [x for x in journal if x.get("a_traiter") and (not prise or x.get("pris") == prise)]
        nouveaux = [x for x in a_faire if not x.get("vu")]
        for x in nouveaux:
            x["vu"] = maintenant()  # le QG affiche « Vu » sous le message de Lucas
        if nouveaux:
            _recrire(journal)
    if not a_faire:
        print("Rien de nouveau de Lucas.")
    for x in a_faire:
        cible = x.get("a") or x.get("id") or ""
        print(f"- {x['date']} · {x['type']} → {cible} : {x.get('texte', '')}" + (f" [fichier : {x['fichier']}]" if x.get("fichier") else ""))
    afficher_suspectes(journal)
    construire()


def traite(prise=None, reconstruire=True):
    """Ce que ce Max a lu (« vu ») est traité. Ce qui est arrivé depuis sa lecture reste en attente pour le Max suivant : rien ne se perd."""
    prise = prise or os.environ.get("QG_PRISE")
    with verrou_journal():
        journal, _ = lire_journal()
        n = 0
        for x in journal:
            if x.get("a_traiter") and (x.get("pris") == prise if prise else x.get("vu")):
                x.pop("a_traiter", None)
                x.pop("pris", None)
                x.setdefault("vu", maintenant())
                n += 1
        if n:
            _recrire(journal)
    if reconstruire:
        construire()
    return n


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
    sp.add_parser("reprise-liste", help="tâches reprenables après coupure (JSON)")
    rp = sp.add_parser("reprise-prendre", help="relit l'état puis note la reprise (reprendre | raté | sauter)")
    rp.add_argument("agent")
    rp.add_argument("id")
    ch = sp.add_parser("chercher", help="cherche dans tout le cerveau (code 1 si rien n'est trouvé ; lecture seule)")
    ch.add_argument("mots", nargs="+")
    ch.add_argument("--agent", help="seulement le cerveau de cet agent (+ son archive)")
    ch.add_argument("--max", type=int, default=30, help="nombre de résultats affichés (texte)")
    ch.add_argument("--json", action="store_true")
    cf = sp.add_parser("confier", help="mettre une tâche dans la pile d'un agent (mode local : lancée dès qu'il est libre)")
    cf.add_argument("--a", dest="vers", required=True, help="l'agent qui fera la tâche")
    cf.add_argument("--id", required=True)
    cf.add_argument("--texte", required=True, help="titre court, visible par Lucas dans Tâches")
    cf.add_argument("--consigne", required=True, help="tout ce que l'agent doit savoir : demande de Lucas telle quelle, méthode du duo, fichiers")
    cf.add_argument("--modele", help="modèle décidé par le duo (sonnet, opus, fable…) ; sinon celui de sa fiche")
    cf.add_argument("--de", default="max")
    cf.add_argument("--zone", help="chantier(s) touché(s), séparés par des virgules (qg, site, application, outils, cerveau, crm…). "
                                   "Deux tâches du même chantier ne tournent jamais en même temps. Par défaut : le pôle de l'agent. "
                                   "Ajoute « hors-qg » si la tâche ne touche pas le QG servi à Lucas (ex. « outils,hors-qg »).")
    stt = sp.add_parser("statut", help="Max dit ce qu'il fait (affiché en petit dans le chat de Lucas pendant qu'il est occupé)")
    stt.add_argument("texte", help='ex. "parle avec le pôle Technique"')
    sp.add_parser("echecs", help="tâches bloquées ou ratées")
    rl = sp.add_parser("relancer", help="relancer une tâche en échec (2 fois au maximum)")
    rl.add_argument("id")
    rt = sp.add_parser("retirer", help="retirer une tâche en échec (passe en « annulé », le journal garde tout)")
    rt.add_argument("id")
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
    a.add_argument("--notes", help="type range : notes où tu as rangé (chemins séparés par des virgules), ou « rien » si rien à ranger")
    a.add_argument("--reponse_a", help="date (horodatage) du message auquel tu réponds : le QG affiche la citation")
    a.add_argument("--direct", action="store_true", help="question d'un employé à Lucas : seulement si Lucas lui a parlé directement")
    a.add_argument("--zone", choices=("qg", HORS_QG), help="type tache : « hors-qg » si la tâche ne touche ni qg/, ni outils/local.py, "
                   "ni outils/qg.py (les flèches du QG restent alors possibles) ; sans --zone = qg (bloque les flèches)")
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
                "texte": "Un e-mail attend ta validation dans l'onglet E-mails du QG sur ton Mac."})
        print(f"E-mail déposé : {c['id']} (à valider par Lucas)")
        sys.exit(0 if construire() else 1)
    if x.cmd == "statut":
        STATUT_MAX.write_text(x.texte.strip()[:80], encoding="utf8")
        return
    if x.cmd == "confier":
        if not (RACINE / ".claude" / "agents" / f"{x.vers}.md").exists():
            p.error(f"agent inconnu : {x.vers}")
        if etat_tache(x.vers, x.id) in ("en attente", "en cours"):
            p.error(f"{x.vers} a déjà une tâche « {x.id} » en attente ou en cours : choisis un autre --id")
        pile = len(file_attente().get(x.vers, []))
        confier(x.vers, x.id, x.texte, x.consigne, x.modele, x.de, x.zone)
        print(f"Tâche « {x.id} » dans la pile de {x.vers} ({pile} avant elle). Elle démarre toute seule dès qu'il est libre ; tu n'attends pas.")
        sys.exit(0 if construire() else 1)
    if x.cmd == "chercher":
        R = cerveaux.chercher(x.mots, x.agent)
        if x.json:
            print(json.dumps(R, ensure_ascii=False, indent=1))
        elif not R:
            print(f"Rien trouvé pour « {' '.join(x.mots)} » dans le cerveau. Demande à ton bras droit et ton manager (via Max).")
        else:
            for r in R[:max(x.max, 0)]:
                t = r["texte"] if len(r["texte"]) <= 200 else r["texte"][:199].rstrip() + "…"
                print(" · ".join([f"{r['chemin']}:{r['ligne']}", r["qui"]] + ([r["date"]] if r["date"] else []) + [t]))
            print(f"-- {len(R)} résultat{'s' if len(R) > 1 else ''} ({min(len(R), max(x.max, 0))} affiché{'s' if min(len(R), max(x.max, 0)) > 1 else ''}). "
                  "Rien d'utile ? Demande à ton bras droit et ton manager (via Max).")
        sys.exit(0 if R else 1)
    if x.cmd == "echecs":
        journal = lire_journal()[0]
        E = echecs(journal, _ags(journal))
        for e in E:
            print(f"- {e['agent']} ({e['pole']}) · {e['id']} · {e['etat']} · {e['relances']} relance(s) · {e['date']} : {e['texte']}")
        if not E:
            print("Aucun échec.")
        sys.exit(0 if E else 3)
    if x.cmd == "reprise-liste":
        print(json.dumps(candidates_reprise(), ensure_ascii=False))
        return
    if x.cmd == "reprise-prendre":
        print(prendre_reprise(x.agent, x.id))
        return
    if x.cmd == "relancer":
        ok, msg = relancer(x.id)
        print(msg)
        if ok:
            construire()
        sys.exit(0 if ok else 1)
    if x.cmd == "retirer":
        ok, msg = retirer(x.id)
        print(msg)
        if ok:
            construire()
        sys.exit(0 if ok else 1)
    if x.cmd == "boite":
        return boite()
    if x.cmd == "traite":
        return traite()
    if x.cmd == "rappels":
        L = rappels(x.genre, x.dus)
        sus = []
        if x.dus and x.genre != "lucas":  # tâches « en cours » sans nouvelle : Max prévient le duo du pôle
            sus = [f"[suspecte] {s['de']} · {s['id']} · sans nouvelle depuis {s['sans_nouvelle_min']} min : {s['texte']}"
                   for s in taches_suspectes(lire_journal()[0])]
        print("\n".join(L + sus) or "Aucun rappel.")
        sys.exit(0 if (L or sus) else 3)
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
            if x.etat == "ouverte":
                p.error(f"{x.de} ne pose pas de question à Lucas : la question passe par le manager ou le bras droit du pôle "
                        "(option --direct seulement si Lucas lui a parlé directement)")
            # Fermer (répondue, annulée…) : permis à l'employé seulement pour une question qu'il a lui-même posée.
            auteur = next((y.get("de") for y in lire_journal()[0]
                           if y.get("type") == "question" and y.get("id") == x.id and y.get("a") == "lucas"), None)
            if auteur != x.de:
                p.error(f"{x.de} ne peut fermer que ses propres questions à Lucas : « {x.id} » "
                        + (f"a été posée par {auteur}." if auteur else "n'existe pas dans le journal."))
        if x.zone and x.type != "tache":
            p.error("--zone ne sert qu'avec --type tache")
        if x.type == "range" and not (x.reponse_a and x.notes):
            p.error("range : --reponse_a <date du message de Lucas> et --notes <chemins séparés par des virgules | rien> sont obligatoires")
        if x.type == "tache" and not etat_clos(x.etat) and id_ferme(lire_journal()[0], x.de, x.id):
            print(f"ATTENTION : la tâche « {x.id} » de {x.de} était déjà fermée ; elle repart de zéro. "
                  "Une tâche nouvelle = un id neuf (ex. avec la date ou une lettre).", file=sys.stderr)
        ligne = {"date": maintenant(), "type": x.type, "de": x.de}
        for k, v in (("a", x.vers), ("id", x.id), ("etat", x.etat), ("texte", x.texte), ("fichier", x.fichier), ("pourquoi", x.pourquoi),
                     ("zone", x.zone)):
            if v:
                ligne[k] = v
        if x.reponse_a:
            cite = next((y for y in lire_journal()[0] if y.get("date") == x.reponse_a and y.get("texte")), None)
            ligne["reponse_a"] = x.reponse_a
            if cite:
                ligne["citation"] = cite["texte"][:140]
        if x.type == "range":
            ligne["notes"] = [n.strip() for n in x.notes.split(",") if n.strip() and n.strip().lower() != "rien"]  # « rien » = liste vide
        ecrire(ligne)
    sys.exit(0 if construire() else 1)


if __name__ == "__main__":
    main()
