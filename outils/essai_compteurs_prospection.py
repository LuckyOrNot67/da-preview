#!/usr/bin/env python3
"""Banc d'essai des compteurs publics de la recherche (décision Axel + Léo, 2026-12-06). Lancé par Malo :
    python3 outils/essai_compteurs_prospection.py

Vérifie que « recherche active » dans entreprise/prospection-compteurs.json dit le VRAI état :
vrai seulement si l'interrupteur est allumé ET la consigne de recherche (critères) existe ET claude est trouvé.
Tout se passe dans un dossier temporaire : ni le vrai dossier de prospection, ni le vrai fichier public ne sont touchés
(le banc le vérifie à la fin). Rien n'est lancé (pas de claude, pas de réseau). Code de sortie : 0 = tout bon, 1 = échec.
"""
import hashlib, importlib, json, os, sys, tempfile
from pathlib import Path

ICI = Path(__file__).resolve().parent
VRAI_PUBLIC = ICI.parent / "entreprise" / "prospection-compteurs.json"


def empreinte(p):
    try:
        return hashlib.sha256(p.read_bytes()).hexdigest()
    except OSError:
        return None


def main():
    avant = empreinte(VRAI_PUBLIC)
    ok = ko = 0
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        consigne = tmp / "consigne.md"
        os.environ["ADSMOVE_PROSPECTION"] = str(tmp / "prospection")
        os.environ["ADSMOVE_CONSIGNE_PROSPECTION"] = str(consigne)
        os.environ.pop("ADSMOVE_CLAUDE_PROSPECTION", None)
        sys.path.insert(0, str(ICI))
        P = importlib.import_module("prospection")
        assert P.ESSAI and P.DOSSIER == (tmp / "prospection").resolve(), "pas en mode essai : arrêt"
        P.COMPTEURS = tmp / "prospection-compteurs.json"   # jamais le vrai fichier public
        P.JOURNAL = lambda *a, **k: None
        P.DOSSIER.mkdir(parents=True, exist_ok=True)

        def regler(interrupteur, texte, claude):
            (P.DOSSIER / "reglages.json").write_text(json.dumps({"recherche": interrupteur, "hebdo": True}), encoding="utf8")
            if texte is None:
                consigne.unlink(missing_ok=True)
            else:
                consigne.write_text(texte, encoding="utf8")
            P.CLAUDE = "/usr/bin/true" if claude else None

        def verifier(nom, attendu):
            nonlocal ok, ko
            v = P.compteurs_publics()["recherche"]["active"]
            if v is attendu:
                ok += 1
                print(f"  ok   {nom} → {v}")
            else:
                ko += 1
                print(f"  RATÉ {nom} → {v} (attendu {attendu})")

        print("Compteurs publics : « recherche active »")
        regler(False, "critères", True); verifier("interrupteur coupé, consigne là", False)
        regler(True, None, True);        verifier("interrupteur allumé, consigne absente (le bug)", False)
        regler(True, "  \n ", True);     verifier("interrupteur allumé, consigne vide", False)
        regler(True, "critères", False); verifier("interrupteur allumé, consigne là, claude introuvable", False)
        regler(True, "critères", True);  verifier("interrupteur allumé, consigne là, claude là", True)

        print("Fichier public réécrit quand la consigne arrive ou part")
        for nom, texte, attendu in (("consigne absente", None, False), ("consigne ajoutée", "critères", True), ("consigne retirée", None, False)):
            regler(True, texte, True)
            P._changement()
            try:
                v = json.loads(P.COMPTEURS.read_text(encoding="utf8"))["recherche"]["active"]
            except (OSError, ValueError, KeyError):
                v = "illisible"
            if v is attendu:
                ok += 1
                print(f"  ok   {nom} → fichier dit {v}")
            else:
                ko += 1
                print(f"  RATÉ {nom} → fichier dit {v} (attendu {attendu})")

        # même verdict que vue() (l'onglet du QG sur le Mac) : une seule règle
        regler(True, None, True)
        if P.vue()["recherche"]["active"] is P.compteurs_publics()["recherche"]["active"]:
            ok += 1; print("  ok   même verdict que la vue du Mac")
        else:
            ko += 1; print("  RATÉ la vue du Mac et le fichier public ne disent pas la même chose")

    if empreinte(VRAI_PUBLIC) == avant:
        ok += 1; print("  ok   vrai fichier public intact")
    else:
        ko += 1; print("  RATÉ le vrai fichier public a changé")
    print(f"{ok} ok, {ko} raté(s)")
    return 0 if ko == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
