#!/usr/bin/env python3
"""Migration des fiches cerveau/agents/<nom>.md vers le dossier cerveau/agents/<nom>/ (6 notes). Cahier : cerveau/projets/cerveau-agents.md §4.

  python3 outils/migrer_cerveaux.py --essai            affiche ce qui serait fait, n'écrit RIEN
  python3 outils/migrer_cerveaux.py --essai --agent malo
  python3 outils/migrer_cerveaux.py                    vraie migration (à ne lancer qu'après relecture de Léo)

Sécurité : copie intégrale de l'ancienne fiche en bas de journal-<nom>.md AVANT toute écriture ; le texte n'est jamais modifié
(une note de plus de 40 lignes perd ses plus anciens points de l'historique, toujours présents dans la copie) ; rien n'est supprimé ;
l'ancienne fiche devient un renvoi EN DERNIER (donc une migration interrompue se relance telle quelle) ;
un agent déjà migré (renvoi présent) est ignoré : on peut relancer sans risque. --force réécrit un dossier incomplet déjà présent.
"""
import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cerveaux as C

# début de titre (minuscules) -> (note, section). Même logique de reconnaissance que SECTIONS de qg.py.
TABLE = [
    (("ce que je fais",), ("moi", "Ce que je fais")),
    (("mes points forts", "spécialités", "specialites"), ("moi", "Mes points forts")),
    (("mes outils",), ("outils", "Mes outils")),
    (("mes notes préférées", "mes notes preferees"), ("outils", "Mes notes préférées")),
    (("mon organisation",), ("facons", "Comment j'agis")),
    (("ce que j'ai appris", "savoir-faire appris", "appris"), ("facons", "Ce que j'ai appris")),
    (("mes erreurs", "erreurs à ne plus refaire", "ce qu'il fait moins bien", "ce qu'elle fait moins bien"), ("erreurs", "Mes erreurs")),
    (("mes 3 dernières tâches", "mes 3 dernieres taches"), ("journal", "TACHES")),
]
HISTORIQUE = {("facons", "Ce que j'ai appris"), ("erreurs", "Mes erreurs"), ("journal", "Journal")}


def cible(titre):
    t = titre.strip().lower()
    for debuts, dest in TABLE:
        if any(t.startswith(d) for d in debuts):
            return dest
    return None


def points(lignes):
    """Regroupe des lignes en points : une ligne `- ` + ses suites indentées ; une ligne autre est un point seule."""
    res = []
    for l in lignes:
        if not l.strip():
            continue
        if res and l.startswith((" ", "\t")) and not l.lstrip().startswith("- "):
            res[-1].append(l)
        else:
            res.append([l])
    return res


def date_de(p):
    m = re.match(r"- (\d{4}-\d{2}-\d{2})", p[0])
    return m.group(1) if m else ""


def decouper(texte):
    """Ancienne fiche -> (titre, intro [lignes], sections [(titre, lignes)])."""
    corps = C.entete(texte)[1]
    titre, intro, sections, cur = "", [], [], None
    for l in corps.splitlines():
        if l.startswith("# ") and not titre:
            titre = l[2:].strip()
        elif l.startswith("## "):
            cur = (l[3:].strip(), [])
            sections.append(cur)
        elif cur is not None:
            cur[1].append(l)
        elif l.strip() and titre:
            intro.append(l)
    return titre, intro, sections


def ranger(sections):
    """-> contenu[(note, section)] = liste de points, et nb de points « 3 dernières tâches » mis de côté."""
    contenu = {}
    taches = []
    for titre, lignes in sections:
        dest = cible(titre)
        if dest is None:  # autre titre : gardé en `- ` dans « À trier »
            contenu.setdefault(("journal", "À trier"), []).append([f"- {titre}"])
            contenu[("journal", "À trier")].extend(points([("  " + l.strip()) if not l.startswith("- ") else l for l in lignes]))
        elif dest[1] == "TACHES":
            taches += points(lignes)
        else:
            contenu.setdefault(dest, []).extend(points(lignes))
    # 3 plus récentes (par date) -> « Mes 3 dernières tâches », le reste -> Journal (plus ancien en haut)
    datees = [(date_de(p), i, p) for i, p in enumerate(taches) if date_de(p)]
    top = sorted(datees, key=lambda x: (x[0], -x[1]), reverse=True)[:3]  # même date : la ligne la plus haute est la plus récente (convention de la section)
    ids_top = {i for _, i, _ in top}
    contenu[("journal", "Mes 3 dernières tâches")] = [p for _, _, p in top]
    reste = [(date_de(p), i, p) for i, p in enumerate(taches) if i not in ids_top]
    contenu[("journal", "Journal")] = [p for _, _, p in sorted(reste, key=lambda x: (x[0], -x[1]))]
    return contenu


def prenom(nom, eq):
    return eq.get(nom, {}).get("nom") or nom.capitalize()


def ligne_equipe(nom, eq):
    a = eq.get(nom, {})
    man, bd = C.chef_de_pole(eq, a.get("pole", ""))
    if nom == "max":
        return "Équipe : [[organisation]]"
    debut = "rend compte à [[max]]" if a.get("manager") else f"manager [[{man}]]"
    fin = "bras droit (moi)" if a.get("bras_droit") else f"bras droit [[{bd}]]"
    return f"Équipe : {debut} · {fin} · pôle {a.get('pole', '')}"


def ligne_cerveau(nom):
    return ("Mon cerveau : " + " · ".join(f"[[{nom}/{n}|{lib}]]" for n, lib in
            zip(C.NOTES, ("moi", "façons", "erreurs", "outils", "reçus", "journal"))))


def construire_notes(nom, texte, eq, archive):
    """-> {note: texte}, alertes. `archive` = nom du fichier d'archive (journal-<nom>)."""
    titre, intro, sections = decouper(texte)
    contenu = ranger(sections)
    contenu[("moi", "Qui je suis")] = [[l] if l.startswith("- ") else [f"- {l.strip()}"] for l in intro]
    p, infos = prenom(nom, eq), []
    notes = {}
    for n in C.NOTES:
        entete = ["---", f"tags: agents, {nom}, {n}", f"resume: {C.RESUME_NOTE[n].format(p=p)}", "---",
                  f"# {p} · {C.TITRE_NOTE[n]}", ligne_equipe(nom, eq), ligne_cerveau(nom)]
        blocs = {s: list(contenu.get((n, s), [])) for s in C.SECTIONS_NOTE[n]}
        coupees = []  # sections d'historique dont on a retiré les plus anciens points (ils restent dans la copie de l'archive)

        def total():
            return len(entete) + sum(1 + sum(len(x) for x in b) for b in blocs.values()) + len(coupees)

        while total() > C.MAX_LIGNES:
            cands = [(date_de(x) or "0000", s, i) for s, b in blocs.items() if (n, s) in HISTORIQUE for i, x in enumerate(b)]
            if not cands:
                infos.append(f"{n}.md : {total()} lignes, rien de coupable (à raccourcir par l'agent)")
                break
            _, s, i = min(cands, key=lambda c: (c[0], c[2]))
            blocs[s].pop(i)
            if s not in coupees:
                coupees.append(s)
        sortie = list(entete)
        for s, b in blocs.items():
            sortie.append(f"## {s}")
            for y in b:
                sortie += y
            if s in coupees:
                sortie.append(f"- Plus ancien : [[{archive}]]")
        if coupees:
            infos.append(f"{n}.md : points les plus anciens retirés de « {', '.join(coupees)} » (gardés dans {archive})")
        longs = [y for y in sortie if y.startswith("- ") and len(y) - 2 > C.MAX_CAR]
        if longs:
            infos.append(f"{n}.md : {len(longs)} point(s) de plus de {C.MAX_CAR} caractères (texte gardé tel quel ; l'agent les raccourcira)")
        notes[n] = "\n".join(sortie) + "\n"
    return notes, infos


def renvoi(nom, texte_ancien, notes_moi, eq):
    p = prenom(nom, eq)
    a = eq.get(nom, {})
    resume = C.entete(notes_moi)[0].get("resume", "")
    man, bd = C.chef_de_pole(eq, a.get("pole", ""))
    titre = a.get("titre") or ""
    return "\n".join([
        "---", f"tags: agents, {a.get('pole', '')}", f"resume: {resume}", f"renvoi: cerveau/agents/{nom}/", "---",
        f"# {p} · {titre}".rstrip(" ·"),
        "Mon cerveau est un dossier : " + " · ".join(f"[[{nom}/{n}|{lib}]]" for n, lib in
                                                    zip(C.NOTES, ("qui je suis", "mes façons", "mes erreurs", "mes outils", "ce qu'on m'a transmis", "mon journal"))),
        ligne_equipe(nom, eq) + f" · archive : [[journal-{nom}]]", ""])


def sauvegarde(nom, texte, aujourdhui):
    """Texte de journal-<nom>.md avec la copie intégrale ajoutée (None si déjà présente)."""
    f = C.AGENTS_DIR / f"journal-{nom}.md"
    existant = f.read_text(encoding="utf8") if f.exists() else (
        f"---\ntags: agents, {nom}, journal\nresume: Archive de {nom} : ancien journal et copie de l'ancienne fiche.\n---\n# Archive de {nom}\n")
    if "~~~~markdown\n" + texte.rstrip("\n") + "\n~~~~" in existant:
        return None, f
    if "~~~~" in texte:
        raise ValueError(f"{nom} : la fiche contient « ~~~~ », copie impossible sans la modifier")
    bloc = f"\n## Ancienne fiche (copie du {aujourdhui})\n~~~~markdown\n{texte.rstrip(chr(10))}\n~~~~\n"
    return existant.rstrip("\n") + "\n" + bloc, f


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--essai", action="store_true", help="n'écrit rien, affiche seulement")
    ap.add_argument("--agent", help="un seul agent")
    ap.add_argument("--force", action="store_true", help="réécrit un dossier déjà présent mais sans renvoi")
    x = ap.parse_args()
    eq = C.equipe()
    cibles = [x.agent] if x.agent else sorted(eq)
    auj = C.aujourdhui()
    code = 0
    print(("ESSAI (rien n'est écrit)" if x.essai else "MIGRATION") + f" · {len(cibles)} agent(s) · {auj}")
    print(f"{'agent':7} {'avant':>6} {'après (lignes par note)':<44} archive")
    for nom in cibles:
        f = C.AGENTS_DIR / f"{nom}.md"
        if nom not in eq or not f.exists():
            print(f"{nom:7} ignoré : pas de fiche ou agent inconnu")
            code = 1
            continue
        texte = f.read_text(encoding="utf8")
        if C.entete(texte)[0].get("renvoi"):
            print(f"{nom:7} déjà migré (renvoi présent) : rien à faire")
            continue
        d = C.dossier(nom)
        if d.exists() and any(d.iterdir()) and not x.force:
            print(f"{nom:7} dossier déjà présent sans renvoi : non écrasé (--force pour réécrire)")
            code = 1
            continue
        archive = f"journal-{nom}"
        try:
            notes, infos = construire_notes(nom, texte, eq, archive)
            nouveau, fa = sauvegarde(nom, texte, auj)
        except ValueError as e:
            print(f"{nom:7} ERREUR : {e}")
            code = 1
            continue
        avant = len(texte.splitlines())
        apres = " ".join(f"{n}:{len(t.splitlines())}" for n, t in notes.items())
        ajout = (len(nouveau.splitlines()) - (len(fa.read_text(encoding='utf8').splitlines()) if fa.exists() else 0)) if nouveau else 0
        print(f"{nom:7} {avant:>6} {apres:<44} +{ajout} lignes dans {archive}.md")
        for i in infos:
            print(f"        ! {i}")
        r = C.rgpd(texte)
        if r:
            print(f"        ! RGPD/secret dans l'ancienne fiche : {', '.join(r)} (à régler avec l'agent)")
        if x.essai:
            continue
        if nouveau:  # 1) copie intégrale d'abord
            fa.write_text(nouveau, encoding="utf8")
        d.mkdir(parents=True, exist_ok=True)  # 2) les 6 notes
        for n, t in notes.items():
            (d / f"{n}.md").write_text(t, encoding="utf8")
        f.write_text(renvoi(nom, texte, notes["moi"], eq), encoding="utf8")  # 3) renvoi en dernier
    sys.exit(code)


if __name__ == "__main__":
    main()
