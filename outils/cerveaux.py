#!/usr/bin/env python3
"""Cerveau personnel des agents : fonctions communes (cahier des charges : cerveau/projets/cerveau-agents.md).

Un agent = un dossier cerveau/agents/<nom>/ de 6 notes (moi, facons, erreurs, outils, recus, journal).
Utilisé par migrer_cerveaux.py, transmettre.py et qg.py (construire). Aucun secret, aucune personne : le dépôt est public.
"""
import datetime
import hashlib
import re
from pathlib import Path
from zoneinfo import ZoneInfo

RACINE = Path(__file__).resolve().parent.parent
CERVEAU = RACINE / "cerveau"
AGENTS_DIR = CERVEAU / "agents"
NOTES = ("moi", "facons", "erreurs", "outils", "recus", "journal")
MAX_LIGNES = 40
MAX_CAR = 280

# Titres `##` exacts de chaque note (gabarit : cerveau/regles/fiche-agent.md)
SECTIONS_NOTE = {
    "moi": ("Qui je suis", "Ce que je fais", "Ma valeur pour adsmove", "Mes points forts", "Là où j'ai besoin d'aide", "Ce que j'aime / n'aime pas"),
    "facons": ("Comment je réfléchis", "Comment j'agis", "Comment je réagis", "Comment j'exécute", "Ce que j'ai appris"),
    "erreurs": ("Mes erreurs", "Erreurs qui reviennent"),
    "outils": ("Mes outils", "Commandes qui marchent", "Pièges des outils", "Mes notes préférées"),
    "recus": ("Pistes et astuces", "Remarques et formations", "Montées de modèle"),
    "journal": ("Mes 3 dernières tâches", "Journal", "À trier"),
}
TITRE_NOTE = {"moi": "Qui je suis", "facons": "Mes façons", "erreurs": "Mes erreurs", "outils": "Mes outils",
              "recus": "Ce qu'on m'a transmis", "journal": "Mon journal"}
RESUME_NOTE = {
    "moi": "{p} : qui je suis, ce que je fais, ma valeur et mes points forts.",
    "facons": "{p} : comment je réfléchis, j'agis, je réagis et j'exécute ; ce que j'ai appris.",
    "erreurs": "{p} : toutes mes erreurs et ce que je ne refais plus.",
    "outils": "{p} : mes outils, commandes qui marchent, pièges et notes préférées.",
    "recus": "{p} : astuces, remarques et décisions de modèle transmises par mon manager et mon bras droit.",
    "journal": "{p} : mes 3 dernières tâches et mon journal.",
}
DATE = re.compile(r"\d{4}-\d{2}-\d{2}")
LIEN = re.compile(r"\[\[([^\]|#]+)")


def aujourdhui():
    return datetime.datetime.now(ZoneInfo("Europe/Brussels")).date().isoformat()


def entete(texte):
    m = re.match(r"---\n(.*?)\n---\n?(.*)", texte, re.S)
    if not m:
        return {}, texte
    meta = {}
    for l in m.group(1).splitlines():
        if ":" in l:
            k, v = l.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta, m.group(2)


def equipe():
    """{id: {id, nom, pole, manager (bool), bras_droit (bool)}} lu dans .claude/agents/*.md + entreprise/max.md."""
    res = {}
    for f in [RACINE / "entreprise" / "max.md", *sorted((RACINE / ".claude" / "agents").glob("*.md"))]:
        if not f.exists():
            continue
        m = entete(f.read_text(encoding="utf8"))[0]
        if m.get("name"):
            res[m["name"]] = {"id": m["name"], "nom": m.get("nom", m["name"].capitalize()), "pole": m.get("pole", ""),
                              "manager": m.get("manager") == "oui", "bras_droit": m.get("bras_droit") == "oui" or m.get("titre", "").lower().startswith("bras droit"),
                              "titre": m.get("titre", "")}
    return res


def chef_de_pole(eq, pole):
    """(manager, bras droit) d'un pôle (ids ou None)."""
    man = next((a["id"] for a in eq.values() if a["pole"] == pole and a["manager"]), None)
    bd = next((a["id"] for a in eq.values() if a["pole"] == pole and a["bras_droit"]), None)
    return man, bd


def est_perso(rel):
    """rel = chemin relatif à cerveau/ : vrai pour cerveau/agents/<dossier>/<note>.md (note personnelle, jamais dans le cerveau global)."""
    return len(rel.parts) >= 3 and rel.parts[0] == "agents"


def notes_globales():
    """Noms (sans .md) des notes du cerveau global."""
    return {f.stem for f in CERVEAU.rglob("*.md") if not est_perso(f.relative_to(CERVEAU))}


def dossier(nom):
    return AGENTS_DIR / nom


def a_un_dossier(nom):
    return all((dossier(nom) / f"{n}.md").exists() for n in NOTES)


# ---------- contrôle RGPD et secrets (cahier §7) : renvoie des descriptions SANS jamais afficher la valeur trouvée ----------
_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_PLACEHOLDERS = {"x", "prénom.nom", "prenom.nom"}
_ENTREPRISE = ("adsmove.be",)  # adresses de l'entreprise : info approuvée, pas des données de personne
_MOTIFS = (
    ("téléphone", re.compile(r"(?<![\w.])(?:\+32|0032|0)[\s./-]?4\d{2}(?:(?:[\s./-]?\d{2}){3}|(?:[\s./-]?\d{3}){2})(?!\d)")),
    ("IBAN", re.compile(r"\bBE\d{2}[\s]?\d{4}")),
    ("jeton ghp_", re.compile(r"\bghp_\w{6,}")),
    ("jeton github_pat_", re.compile(r"\bgithub_pat_\w{6,}")),
    ("clé sk-", re.compile(r"\bsk-[A-Za-z0-9_-]{10,}")),
    ("jeton xox", re.compile(r"\bxox[abprs]-[\w-]{6,}")),
    ("suite hexadécimale", re.compile(r"\b[0-9a-fA-F]{33,}\b")),
    ("suite base64", re.compile(r"(?<![\w/.-])(?=[A-Za-z0-9+/]*\d)(?=[A-Za-z0-9+/]*[a-z])(?=[A-Za-z0-9+/]*[A-Z])[A-Za-z0-9+/]{33,}={0,2}(?![\w/-])")),
)


def rgpd(texte):
    """Liste de « ligne N : e-mail de personne » ; vide si rien de suspect. Ne montre jamais la valeur."""
    res = []
    for n, l in enumerate(texte.splitlines(), 1):
        for m in _EMAIL.finditer(l):
            local, _, dom = m.group(0).partition("@")
            if local.lower() in _PLACEHOLDERS or dom.lower() in _ENTREPRISE:
                continue
            res.append(f"ligne {n} : adresse e-mail")
        for nom, motif in _MOTIFS:
            if motif.search(l):
                res.append(f"ligne {n} : {nom}")
    return list(dict.fromkeys(res))


# ---------- lecture d'un cerveau (dossier) ----------
def _nettoie(s, n=160):
    s = re.sub(r"\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]", lambda m: m.group(1).split("/")[-1], s.replace("**", "").replace("`", ""))
    s = re.sub(r"\s+", " ", s).strip()
    return s if len(s) <= n else s[:n - 1].rstrip() + "…"


def lire_notes(nom):
    """{note: texte} des 6 notes présentes."""
    return {n: (dossier(nom) / f"{n}.md").read_text(encoding="utf8") for n in NOTES if (dossier(nom) / f"{n}.md").exists()}


def empreinte(textes):
    h = hashlib.sha1()
    for n in NOTES:
        h.update(n.encode() + b"\0" + textes.get(n, "").encode("utf8") + b"\0")
    return h.hexdigest()[:8]


def lignes_datees(texte):
    return [l for l in texte.splitlines() if re.match(r"- \d{4}-\d{2}-\d{2}", l)]


def cerveau(nom, eq, globales, ids_agents):
    """Entrée etat.json > cerveaux > <nom> (cahier §3), ou None si l'agent n'a pas (encore) de dossier."""
    if not a_un_dossier(nom):
        return None
    textes = lire_notes(nom)
    a = eq.get(nom, {})
    man, bd = chef_de_pole(eq, a.get("pole", ""))
    alertes, citations, dates, notes_out, recu = [], {}, [], [], None
    for n in NOTES:
        t = textes[n]
        meta, corps = entete(t)
        lignes = t.splitlines()
        titre = next((l[2:].strip() for l in corps.splitlines() if l.startswith("# ")), n)
        pts = [l for l in lignes if l.startswith("- ")]
        datees = lignes_datees(t)
        dates += [DATE.match(l[2:]).group(0) for l in datees]
        casses, liens = [], []
        # les 2 lignes d'en-tête (Équipe, Mon cerveau) ne comptent pas comme liens : mêmes dans les 6 notes, elles alourdiraient etat.json
        corps_liens = "\n".join(l for l in corps.splitlines() if not l.startswith(("Équipe :", "Mon cerveau :")))
        for cible in dict.fromkeys(LIEN.findall(corps_liens)):
            cible = cible.strip()
            if not re.search(r"\w", cible):  # « [[...]] » écrit comme exemple dans un texte : pas un lien
                continue
            if "/" in cible:
                ag, _, no = cible.partition("/")
                ok = (AGENTS_DIR / ag / f"{no}.md").exists()
                (liens if ok else casses).append({"vers": f"{cible}.md", "type": "perso"} if ok else cible)
            elif cible in ids_agents:
                liens.append({"vers": cible, "type": "agent"})
            elif cible in globales:
                liens.append({"vers": f"{cible}.md", "type": "note"})
                citations[cible] = citations.get(cible, 0) + sum(1 for c in LIEN.findall(corps_liens) if c.strip() == cible)
            else:
                casses.append(cible)
        if len(lignes) > MAX_LIGNES:
            alertes.append(f"{n}.md : {len(lignes)} lignes (max {MAX_LIGNES})")
        for p in pts:
            if len(p) - 2 > MAX_CAR:
                alertes.append(f"{n}.md : un point de {len(p) - 2} caractères (max {MAX_CAR})")
                break
        for c in casses:
            alertes.append(f"{n}.md : lien cassé [[{c}]]")
        if not meta.get("tags") or not meta.get("resume"):
            alertes.append(f"{n}.md : en-tête sans tags: ou resume:")
        titres = {l[3:].strip().replace("’", "'") for l in lignes if l.startswith("## ")}
        for s in SECTIONS_NOTE[n]:
            if s not in titres:
                alertes.append(f"{n}.md : section « {s} » manquante")
        for r in rgpd(t):
            alertes.append(f"{n}.md : {r} (RGPD/secret : à retirer, dépôt public)")
        if n == "recus":
            m = None
            for l in datees:
                m = re.match(r"- (\d{4}-\d{2}-\d{2}) · de \[\[(\w+)\]\] : (.+)", l) or m
            if m:
                recu = {"de": m[2], "date": m[1], "texte": _nettoie(m[3])}
        notes_out.append({
            "f": f"{n}.md", "chemin": f"cerveau/agents/{nom}/{n}.md", "titre": titre, "resume": meta.get("resume", ""),
            "tags": [x.strip() for x in meta.get("tags", "").split(",") if x.strip()],
            "lignes": len(lignes), "points": len(pts),
            "maj": max((DATE.match(l[2:]).group(0) for l in datees), default=""),
            "derniers": [_nettoie(l[2:]) for l in datees[-2:]], "liens": liens, "casses": casses})
    return {
        "empreinte": empreinte(textes), "maj": max(dates, default=""), "lignes": sum(len(t.splitlines()) for t in textes.values()),
        "equipe": {"manager": None if nom == "max" else ("max" if nom == man else man), "brasDroit": None if nom == "max" else bd},
        "dernierRecu": recu,
        "versGlobal": [f"{k}.md" for k, _ in sorted(citations.items(), key=lambda kv: (-kv[1], kv[0]))[:5]],
        "alertes": alertes, "notes": notes_out}


def alerte_rien_recu(cerv, jours, depart, aujourdhui_iso=None):
    """Alerte « rien reçu depuis N jours » : depuis le dernier reçu, ou depuis `depart` (mise en service) si rien n'est jamais arrivé."""
    auj = datetime.date.fromisoformat(aujourdhui_iso or aujourdhui())
    d = (cerv.get("dernierRecu") or {}).get("date") or depart
    ecart = (auj - datetime.date.fromisoformat(d)).days
    return f"recus.md : rien reçu de mon manager ni de mon bras droit depuis {ecart} jours" if ecart >= jours else None
