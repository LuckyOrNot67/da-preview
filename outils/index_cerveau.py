#!/usr/bin/env python3
"""Fabrique cerveau/index.md (le sommaire du cerveau) à partir des thèmes de chaque note. Ne pas éditer index.md à la main.

Chaque note commence par un petit en-tête (format Obsidian) :
    ---
    tags: web, site, identite
    resume: Le site (pages, aperçu, hébergement).
    ---
- tags : les thèmes de la note, en minuscules, sans accent, séparés par des virgules (une note peut en avoir plusieurs).
- resume : une ligne pour le sommaire (facultatif : sinon le titre # de la note).

Lancé tout seul par `python3 outils/qg.py construire`, ou à la main : `python3 outils/index_cerveau.py`.
"""
import re
import sys
from collections import defaultdict
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
CERVEAU = RACINE / "cerveau"
INDEX = CERVEAU / "index.md"
ENTETE = re.compile(r"\A---\n(.*?)\n---\n", re.S)


def entete(texte):
    """Renvoie (dict des champs de l'en-tête, corps sans l'en-tête)."""
    m = ENTETE.match(texte)
    if not m:
        return {}, texte
    champs = {}
    for l in m[1].splitlines():
        if ":" in l:
            k, v = l.split(":", 1)
            champs[k.strip()] = v.strip()
    return champs, texte[m.end():]


def tags_de(champs):
    return [t.strip().lower() for t in champs.get("tags", "").strip("[]").split(",") if t.strip()]


def construire_index():
    """Réécrit cerveau/index.md. Renvoie la liste des avertissements (notes sans thème)."""
    par_theme, notes, alertes = defaultdict(list), {}, []
    for f in sorted(CERVEAU.rglob("*.md")):
        if f == INDEX:
            continue
        rel = f.relative_to(CERVEAU)
        if len(rel.parts) >= 3 and rel.parts[0] == "agents":  # notes perso des agents : hors du cerveau global (cahier cerveau-agents §2)
            continue
        champs, corps = entete(f.read_text(encoding="utf8"))
        titre = next((l[2:].strip() for l in corps.splitlines() if l.startswith("# ")), f.stem)
        resume = champs.get("resume") or titre
        tags = tags_de(champs) or ["sans-theme"]
        if tags == ["sans-theme"]:
            alertes.append(f"note sans thème (ajoute « tags: » en tête) : {f.relative_to(RACINE)}")
        notes[f.stem] = (resume, tags)
        for t in tags:
            par_theme[t].append(f.stem)

    # thèmes voisins : ceux qui partagent au moins une note, les plus proches d'abord
    voisins = {}
    for t, ns in par_theme.items():
        compte = defaultdict(int)
        for n in ns:
            for u in notes[n][1]:
                if u != t:
                    compte[u] += 1
        voisins[t] = sorted(compte, key=lambda u: (-compte[u], u))[:6]

    lien = lambda t: f"[[index#{t}|{t}]]"
    L = ["---", "tags: cerveau", "resume: Le sommaire du cerveau, par thèmes (fabriqué tout seul).", "---",
         "# Index du cerveau", "",
         "**Fabriqué tout seul** par `python3 outils/qg.py construire` à partir des thèmes (`tags:`) en tête de chaque note : ne pas l'éditer à la main.",
         "Tu cherches une info → trouve le thème ci-dessous (ex. « web »), toutes les notes qui en parlent sont listées dessous.",
         "Pas trouvé ici ni avec `grep -ri \"<mot>\" cerveau/` → demande aux agents au-dessus de toi : ton **bras droit** (l'agent le plus développé du pôle)",
         "et ton **manager**, ensemble. Lucas seulement en dernier.",
         "Nouvelle note : un sujet, courte, avec des liens [[...]], et **toujours** un en-tête `tags:` (+ `resume:`) ; l'index se refait seul.", "",
         "## Thèmes", "",
         " · ".join(f"{lien(t)} ({len(par_theme[t])})" for t in sorted(par_theme)), ""]
    for t in sorted(par_theme):
        L += [f"## {t}", ""]
        if voisins[t]:
            L += ["Thèmes voisins : " + " · ".join(lien(u) for u in voisins[t]), ""]
        L += [f"- [[{n}]] : {notes[n][0]}" for n in sorted(par_theme[t])] + [""]
    INDEX.write_text("\n".join(L), encoding="utf8")
    return alertes


if __name__ == "__main__":
    al = construire_index()
    for a in al:
        print("ATTENTION :", a, file=sys.stderr)
    print(f"Index du cerveau refait : {INDEX.relative_to(RACINE)}")
