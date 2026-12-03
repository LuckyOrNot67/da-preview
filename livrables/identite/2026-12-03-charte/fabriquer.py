#!/usr/bin/env python3
"""Insère les tracés du logo (kit) dans la charte : modele.html -> index.html. Usage : python3 livrables/identite/2026-12-03-charte/fabriquer.py"""
import re
from pathlib import Path
ICI = Path(__file__).resolve().parent
SVG = ICI.parent / "2026-12-03-kit-logo" / "svg"
symb, vb_empile = [], ""
for forme in ("horizontal", "empile", "picto", "mot"):
    s = (SVG / f"adsmove-{forme}-noir.svg").read_text(encoding="utf8")
    vb = re.search(r'viewBox="([^"]+)"', s).group(1)
    corps = re.search(r'<g fill="[^"]+">(.*)</g></svg>', s, re.S).group(1)
    symb.append(f'<symbol id="{forme}" viewBox="{vb}"><g fill="currentColor">{corps}</g></symbol>')
    if forme == "empile":
        vb_empile = vb
html = (ICI / "modele.html").read_text(encoding="utf8")
html = html.replace("__SYMBOLES__", '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + "".join(symb) + "</svg>")
html = html.replace("__VB_EMPILE__", vb_empile)
(ICI / "index.html").write_text(html, encoding="utf8")
print("charte : index.html")
