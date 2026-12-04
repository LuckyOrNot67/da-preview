#!/usr/bin/env python3
"""Cerveau personnel des agents : fonctions communes (cahier des charges : cerveau/projets/cerveau-agents.md).

Un agent = un dossier cerveau/agents/<nom>/ de 6 notes (moi, facons, erreurs, outils, recus, journal).
Utilisé par migrer_cerveaux.py, transmettre.py et qg.py (construire). Aucun secret, aucune personne : le dépôt est public.
"""
import datetime
import hashlib
import re
import subprocess
import unicodedata
from pathlib import Path
from zoneinfo import ZoneInfo

RACINE = Path(__file__).resolve().parent.parent
CERVEAU = RACINE / "cerveau"
AGENTS_DIR = CERVEAU / "agents"
NOTES = ("moi", "facons", "erreurs", "outils", "recus", "journal")
MAX_CAR = 280  # conseil de présentation seulement (cahier §11) : aucun plafond de lignes, rien n'est coupé
SAVOIR = CERVEAU / "savoir-des-agents.md"  # note générée (cahier §11 B) : lignes [global:<sujet>] des cerveaux perso
NOTES_SAVOIR = ("moi", "facons", "erreurs", "outils", "recus")  # contrôlées par « ligne datée disparue » (§11 E) ; journal à part
TAG_GLOBAL = re.compile(r"\[global:([a-z0-9][a-z0-9-]*)\]")
TAG_TACHE = re.compile(r"\[t-[^\]\s]+\]")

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


def cerveau(nom, eq, globales, ids_agents, themes=None):
    """Entrée etat.json > cerveaux > <nom> (cahier §3 et §11 D), ou None si l'agent n'a pas (encore) de dossier.
    `themes` = thèmes de l'index (pour l'alerte « sujet global inconnu ») ; None = pas de contrôle."""
    if not a_un_dossier(nom):
        return None
    textes = lire_notes(nom)
    a = eq.get(nom, {})
    man, bd = chef_de_pole(eq, a.get("pole", ""))
    alertes, conseils, citations, dates, notes_out, recu = [], [], {}, [], [], None
    tagues = lignes_taguees(nom, textes)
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
        for p in pts:  # simple conseil (pas une alerte), une fois par note
            if len(p) - 2 > MAX_CAR:
                conseils.append(f"{n}.md : un point de {len(p) - 2} caractères (découper en sous-points)")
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
            "lignes": len(lignes), "points": len(pts), "datees": len(datees),
            "globaux": sum(1 for x in tagues if x["note"] == n), "octets": len(t.encode("utf8")),
            "maj": max((DATE.match(l[2:]).group(0) for l in datees), default=""),
            "derniers": [_nettoie(l[2:]) for l in datees[-2:]], "liens": liens, "casses": casses})
    return {
        "empreinte": empreinte(textes), "maj": max(dates, default=""), "lignes": sum(len(t.splitlines()) for t in textes.values()),
        "equipe": {"manager": None if nom == "max" else ("max" if nom == man else man), "brasDroit": None if nom == "max" else bd},
        "dernierRecu": recu,
        "versGlobal": [f"{k}.md" for k, _ in sorted(citations.items(), key=lambda kv: (-kv[1], kv[0]))[:5]],
        "partages": [{"sujet": x["sujets"][0], "f": f"{x['note']}.md", "date": x["date"], "texte": _nettoie(x["texte"])}
                     for x in sorted(tagues, key=lambda x: (x["date"] or "", -x["n"]), reverse=True)[:5]],
        "partagesTotal": len(tagues),
        "conseils": conseils,
        "alertes": alertes + [f"{x['note']}.md : sujet global inconnu : {s} (prends un thème de l'index, ou ajoute-le aux tags d'une note globale)" for x in tagues for s in x["sujets"] if themes is not None and s not in themes]
                   + lignes_disparues(nom, textes),
        "notes": notes_out}


def alerte_rien_recu(cerv, jours, depart, aujourdhui_iso=None):
    """Alerte « rien reçu depuis N jours » : depuis le dernier reçu, ou depuis `depart` (mise en service) si rien n'est jamais arrivé."""
    auj = datetime.date.fromisoformat(aujourdhui_iso or aujourdhui())
    d = (cerv.get("dernierRecu") or {}).get("date") or depart
    ecart = (auj - datetime.date.fromisoformat(d)).days
    return f"recus.md : rien reçu de mon manager ni de mon bras droit depuis {ecart} jours" if ecart >= jours else None


# ---------- savoir partagé : lignes [global:<sujet>] (cahier §11 A et B) ----------
def sans_accent(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


def lignes_taguees(nom, textes=None):
    """Lignes `- … [global:<sujet>] …` (colonne 0) des 5 notes de savoir + journal d'un agent, avec leurs sous-points (lignes indentées qui suivent).
    -> [{agent, note, n (n° de ligne), date|None, sujets, texte (sans date ni tags), sous: [lignes telles quelles]}]"""
    textes = textes if textes is not None else lire_notes(nom)
    res = []
    for note in NOTES:
        lignes = textes.get(note, "").splitlines()
        for i, l in enumerate(lignes):
            if not l.startswith("- ") or not TAG_GLOBAL.search(l):
                continue
            sujets = list(dict.fromkeys(TAG_GLOBAL.findall(l)))
            m = re.match(r"- (\d{4}-\d{2}-\d{2})", l)
            reste = l[2 + (len(m[1]) if m else 0):]
            reste = TAG_TACHE.sub("", TAG_GLOBAL.sub("", reste))
            reste = re.sub(r"^\s*[:·]\s*", "", reste.strip()).strip()
            sous = []
            for suite in lignes[i + 1:]:
                if suite.startswith("  ") and suite.strip():
                    sous.append(suite.rstrip())
                else:
                    break
            res.append({"agent": nom, "note": note, "n": i + 1, "date": m[1] if m else None, "sujets": sujets, "texte": reste, "sous": sous})
    return res


def agents_avec_dossier():
    return sorted(d.name for d in AGENTS_DIR.iterdir() if d.is_dir() and a_un_dossier(d.name)) if AGENTS_DIR.exists() else []


def themes_index():
    """Thèmes du cerveau global (tags des notes), sans la note générée ni l'index : ce sont les sujets [global:…] permis."""
    import index_cerveau
    th = set()
    for f in CERVEAU.rglob("*.md"):
        rel = f.relative_to(CERVEAU)
        if est_perso(rel) or f == SAVOIR or f.name == "index.md" and len(rel.parts) == 1:
            continue
        th.update(index_cerveau.tags_de(index_cerveau.entete(f.read_text(encoding="utf8"))[0]))
    return th


def savoir(noms=None, themes=None):
    """Réécrit cerveau/savoir-des-agents.md si son contenu change. -> (resume pour etat.json > savoir, change: bool).
    `themes` = thèmes des vraies notes globales : seuls ceux-là vont dans `tags:` de la note générée. Sinon un sujet inconnu
    apparaîtrait dans l'index grâce à la note générée elle-même, et l'alerte « sujet global inconnu » se contredirait
    (bug « [global:tests] », 2026-12-04). Le sujet inconnu garde sa section `## <sujet>` ; None = tous les sujets en tags."""
    tout = [x for nom in (noms if noms is not None else agents_avec_dossier()) for x in lignes_taguees(nom)]
    ordre_note = {n: i for i, n in enumerate(NOTES)}
    par_sujet = {}
    for x in tout:
        for s in x["sujets"]:
            par_sujet.setdefault(s, []).append(x)
    tags = ["savoir", "agents"] + [s for s in sorted(par_sujet) if s not in ("savoir", "agents") and (themes is None or s in themes)]
    L = ["---", "tags: " + ", ".join(tags),
         "resume: Savoir des agents utile à tous (lignes [global:…] de leurs cerveaux), par sujet. Note générée, ne pas éditer.", "---",
         "# Savoir des agents",
         "Note générée par `python3 outils/qg.py construire` à partir des lignes `[global:<sujet>]` des cerveaux perso. Corriger la ligne d'origine, jamais ici.",
         "Chercher partout : `python3 outils/qg.py chercher <mots>`.", ""]
    if not tout:
        L += ["Aucune ligne [global:…] pour l'instant.", ""]
    for s in sorted(par_sujet):
        L += [f"## {s}"]
        datees = sorted((x for x in par_sujet[s] if x["date"]), key=lambda x: (x["agent"], ordre_note[x["note"]], x["n"]))
        datees = sorted(datees, key=lambda x: x["date"], reverse=True)  # tri stable : date décroissante, puis agent, puis ordre
        sans = sorted((x for x in par_sujet[s] if not x["date"]), key=lambda x: (x["agent"], ordre_note[x["note"]], x["n"]))
        for x in datees + sans:
            L.append(f"- {x['date'] or '(sans date)'} · [[{x['agent']}]] · [[{x['agent']}/{x['note']}|{x['note']}]] : {x['texte']}")
            L += x["sous"]
        L.append("")
    contenu = "\n".join(L)
    change = not SAVOIR.exists() or SAVOIR.read_text(encoding="utf8") != contenu
    if change:
        SAVOIR.write_text(contenu, encoding="utf8")
    sujets = [{"sujet": s, "n": len(v), "agents": sorted({x["agent"] for x in v})} for s, v in par_sujet.items()]
    return {"chemin": "cerveau/savoir-des-agents.md", "total": len(tout),
            "sujets": sorted(sujets, key=lambda d: (-d["n"], d["sujet"]))}, change


# ---------- « ligne datée disparue » par rapport au dernier commit (cahier §11 E) ----------
_MOT = re.compile(r"[a-z0-9]{4,}")


def versions_commit(chemins):
    """{chemin relatif à RACINE: texte au dernier commit | None}. Pas de git, pas de commit ou fichier nouveau -> None (aucun contrôle)."""
    res = {c: None for c in chemins}
    try:
        entree = "".join(f"HEAD:{c}\n" for c in chemins).encode("utf8")
        out = subprocess.run(["git", "cat-file", "--batch"], cwd=RACINE, input=entree, capture_output=True, timeout=20).stdout
    except (OSError, subprocess.SubprocessError):
        return res
    i = 0
    for c in chemins:
        j = out.find(b"\n", i)
        if j < 0:
            break
        tete = out[i:j].split()
        if len(tete) == 3 and tete[1] == b"blob":
            taille = int(tete[2])
            res[c] = out[j + 1:j + 1 + taille].decode("utf8", "replace")
            i = j + 1 + taille + 1
        else:
            i = j + 1  # « missing » ou autre : pas de version au dernier commit
    return res


def _blocs(texte):
    """Blocs = une ligne `- …` en colonne 0 + ses lignes indentées qui suivent."""
    blocs, cur = [], None
    for l in texte.splitlines():
        if l.startswith("- "):
            cur = [l]
            blocs.append(cur)
        elif cur is not None and l.startswith((" ", "\t")) and l.strip():
            cur.append(l)
        else:
            cur = None
    return ["\n".join(b) for b in blocs]


def disparues(ancien, nouveau):
    """Lignes datées (colonne 0) de `ancien` absentes de `nouveau` : la date n'est plus dans aucun bloc, ou moins de 80 % de ses mots
    de 4 lettres ou plus (minuscules, sans accent) se retrouvent dans les blocs qui portent encore cette date."""
    blocs = [sans_accent(b) for b in _blocs(nouveau)]
    res = []
    for l in lignes_datees(ancien):
        d = l[2:12]
        avec = [b for b in blocs if d in b]
        if not avec:
            res.append(l)
            continue
        mots = set(_MOT.findall(sans_accent(l[12:])))
        if mots:
            pres = set(_MOT.findall(" ".join(avec)))
            if len(mots & pres) / len(mots) < 0.8:
                res.append(l)
    return res


def lignes_disparues(nom, textes):
    """Alertes « <note> : ligne datée disparue (<date> « <40 car.>… ») » pour les notes de savoir et le journal (+ son archive)."""
    archive = AGENTS_DIR / f"journal-{nom}.md"
    chemins = [f"cerveau/agents/{nom}/{n}.md" for n in NOTES]
    anciens = versions_commit(chemins)
    res = []
    for n, c in zip(NOTES, chemins):
        if anciens.get(c) is None:
            continue
        nouveau = textes.get(n, "")
        if n == "journal" and archive.exists():
            nouveau += "\n" + archive.read_text(encoding="utf8")
        for l in disparues(anciens[c], nouveau):
            debut = _nettoie(re.sub(r"^\s*[:·]\s*", "", l[12:].strip()), 200)
            res.append(f"{n}.md : ligne datée disparue ({l[2:12]} « {debut[:40].rstrip()}… »)")
    return res


# ---------- recherche dans tout le cerveau (cahier §11 C) ----------
def chercher(mots, agent=None):
    """Lignes de cerveau/ contenant tous les mots (minuscules, accents ignorés, mots de 2 lettres ou plus). Lecture seule.
    -> [{chemin, ligne, qui, groupe, date, texte}] dans l'ordre : global-tag, perso, global, archive ; date décroissante (sans date après), chemin, ligne."""
    mots = [sans_accent(m) for m in mots if len(m) >= 2]
    if not mots:
        return []
    rang = {"global-tag": 0, "perso": 1, "global": 2, "archive": 3}
    res = []
    for f in sorted(CERVEAU.rglob("*.md")):
        rel = f.relative_to(CERVEAU)
        if f == SAVOIR or rel.as_posix() == "index.md":
            continue
        perso = est_perso(rel)
        archive = (rel.parts[0] == "decisions" and len(rel.parts) > 1) or (rel.parts[0] == "agents" and len(rel.parts) == 2 and f.name.startswith("journal-"))
        if agent and not ((perso and rel.parts[1] == agent) or rel.as_posix() == f"agents/journal-{agent}.md"):
            continue
        for i, l in enumerate(f.read_text(encoding="utf8").splitlines(), 1):
            if not l.strip() or l.strip() == "---":
                continue
            bas = sans_accent(l)
            if not all(m in bas for m in mots):
                continue
            if perso:
                groupe, qui = ("global-tag" if TAG_GLOBAL.search(l) else "perso"), rel.parts[1]
            else:
                groupe, qui = ("archive", "archive") if archive else ("global", "global")
            m = DATE.search(l)
            texte = l.strip()
            texte = texte[2:] if texte.startswith("- ") else texte
            if m and texte.startswith(m[0]):
                texte = texte[len(m[0]):]
            texte = re.sub(r"^\s*[:·]\s*", "", TAG_GLOBAL.sub("", texte).strip()).strip()
            texte = re.sub(r"\s+", " ", texte.replace("**", "").replace("`", ""))
            res.append({"chemin": f"cerveau/{rel.as_posix()}", "ligne": i, "qui": qui, "groupe": groupe,
                        "date": m[0] if m else None, "texte": texte})
    res.sort(key=lambda r: (r["chemin"], r["ligne"]))
    res.sort(key=lambda r: r["date"] or "", reverse=True)
    res.sort(key=lambda r: (rang[r["groupe"]], r["date"] is None))
    return res
