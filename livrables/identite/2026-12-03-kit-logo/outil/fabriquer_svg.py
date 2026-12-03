#!/usr/bin/env python3
"""Fabrique les SVG du kit logo adsmove à partir des tracés officiels (site/img/logo/, « o » normal).
Usage : python3 livrables/identite/2026-12-03-kit-logo/outil/fabriquer_svg.py
Puis : node livrables/identite/2026-12-03-kit-logo/outil/rendre.mjs  (PNG + PDF)"""
import re
from pathlib import Path

ICI = Path(__file__).resolve().parent
KIT = ICI.parent
RACINE = KIT.parents[2]
LOGO = RACINE / "site" / "img" / "logo"

COULEURS = {"noir": "#0B0B0D", "blanc": "#F4F4F2"}


def chemins(fichier):
    return re.findall(r'<path[^>]*\sd="([^"]+)"', (LOGO / fichier).read_text(encoding="utf8"))


picto = chemins("picto.svg")          # 1 tracé, 198.14 x 120.65
mot = chemins("typo.svg")             # 7 tracés, 575.02 x 100.47
horizontal = chemins("adsmove.svg")   # picto + mot, 822.7 x 120.65

PW, PH = 198.14, 120.65
MW, MH = 575.02, 100.47

# Empilé : picto agrandi et centré au-dessus du mot (pour les formats carrés).
ech = 1.3
gap = 44
pw2, ph2 = PW * ech, PH * ech
EW, EH = MW, ph2 + gap + MH

FORMES = {
    "horizontal": ("0 0 822.7 120.65", "".join(f'<path d="{d}"/>' for d in horizontal)),
    "picto": (f"0 0 {PW} {PH}", "".join(f'<path d="{d}"/>' for d in picto)),
    "mot": (f"0 0 {MW} {MH}", "".join(f'<path d="{d}"/>' for d in mot)),
    "empile": (f"0 0 {EW:.2f} {EH:.2f}",
               f'<g transform="translate({(EW - pw2) / 2:.2f} 0) scale({ech})">' + "".join(f'<path d="{d}"/>' for d in picto) + "</g>"
               + f'<g transform="translate(0 {ph2 + gap:.2f})">' + "".join(f'<path d="{d}"/>' for d in mot) + "</g>"),
}

(KIT / "svg").mkdir(exist_ok=True)
for forme, (vb, corps) in FORMES.items():
    for nom, hexa in COULEURS.items():
        svg = (f'<?xml version="1.0" encoding="UTF-8"?>\n'
               f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">'
               f'<title>adsmove</title><g fill="{hexa}">{corps}</g></svg>\n')
        (KIT / "svg" / f"adsmove-{forme}-{nom}.svg").write_text(svg, encoding="utf8")
print("SVG :", len(FORMES) * len(COULEURS))
