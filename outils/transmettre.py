#!/usr/bin/env python3
"""Transmettre une astuce, une remarque ou une décision de modèle dans le cerveau d'un agent (cahier cerveau-agents §5).

  python3 outils/transmettre.py --de leo --a sam --genre astuce  --texte "Simuler le mode local avec page.route sur **/api/etat."
  python3 outils/transmettre.py --de axel --a malo --genre remarque --texte "Tâche relancée ; faute = pas de test ; tester avant d'annoncer."
  python3 outils/transmettre.py --de leo --a malo --genre modele   --texte "Opus refusé pour le lot 2 (tâche courte)."
  Ajouter --essai pour voir sans écrire.

Écrit `- AAAA-MM-JJ · de [[<de>]] : <texte>` en bas de la bonne section de cerveau/agents/<a>/recus.md.
Seuls le manager et le bras droit du pôle de `--a` peuvent transmettre (Max : seulement `remarque`).
Refusé aussi : texte avec une personne ou un secret (dépôt public), texte trop long, note déjà à 40 lignes (archiver d'abord).
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cerveaux as C

SECTION = {"astuce": "Pistes et astuces", "remarque": "Remarques et formations", "modele": "Montées de modèle"}


def erreur(msg):
    print("Refusé :", msg, file=sys.stderr)
    sys.exit(1)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--de", required=True)
    ap.add_argument("--a", required=True)
    ap.add_argument("--genre", required=True, choices=sorted(SECTION))
    ap.add_argument("--texte", required=True)
    ap.add_argument("--essai", action="store_true")
    x = ap.parse_args()
    eq = C.equipe()
    for k in (x.de, x.a):
        if k not in eq:
            erreur(f"« {k} » n'est pas un agent connu.")
    if x.de == x.a:
        erreur("on ne s'écrit pas à soi-même : ton propre cerveau, tu l'écris directement.")
    de, a = eq[x.de], eq[x.a]
    if x.de == "max":
        if x.genre != "remarque":
            erreur("Max ne transmet que des remarques (genre remarque).")
    else:
        if not (de["manager"] or de["bras_droit"]):
            erreur(f"{x.de} n'est ni manager ni bras droit : seuls eux transmettent.")
        if de["pole"] != a["pole"]:
            erreur(f"{x.de} (pôle {de['pole']}) ne transmet pas à {x.a} (pôle {a['pole']}) : un pôle ne donne pas d'ordre à un autre ; passe par son manager.")
    texte = " ".join(x.texte.split())
    if not texte:
        erreur("texte vide.")
    if len(texte) > C.MAX_CAR - 40:
        erreur(f"texte trop long ({len(texte)} caractères, max {C.MAX_CAR - 40}) : une phrase courte.")
    r = C.rgpd(texte)
    if r:
        erreur(f"le texte contient une donnée de personne ou un secret ({', '.join(r)}) : le dépôt est public.")
    f = C.dossier(x.a) / "recus.md"
    if not f.exists():
        erreur(f"{x.a} n'a pas encore de cerveau en dossier (migration à faire) : {f.relative_to(C.RACINE)} introuvable.")
    lignes = f.read_text(encoding="utf8").split("\n")
    if lignes and lignes[-1] == "":
        lignes.pop()
    if len(lignes) + 1 > C.MAX_LIGNES:
        erreur(f"recus.md de {x.a} a déjà {len(lignes)} lignes (max {C.MAX_LIGNES}) : demande-lui d'archiver les plus anciennes dans journal-{x.a}.md d'abord.")
    titre = f"## {SECTION[x.genre]}"
    if titre not in lignes:
        erreur(f"section « {SECTION[x.genre]} » absente de recus.md de {x.a}.")
    i = lignes.index(titre) + 1
    while i < len(lignes) and not lignes[i].startswith("## "):
        i += 1
    while lignes[i - 1].strip() == "":  # insère juste après la dernière ligne non vide de la section
        i -= 1
    nouvelle = f"- {C.aujourdhui()} · de [[{x.de}]] : {texte}"
    lignes.insert(i, nouvelle)
    print(("ESSAI : " if x.essai else "") + f"{f.relative_to(C.RACINE)} ({SECTION[x.genre]}) <- {nouvelle}")
    if not x.essai:
        f.write_text("\n".join(lignes) + "\n", encoding="utf8")


if __name__ == "__main__":
    main()
