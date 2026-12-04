#!/usr/bin/env python3
"""Crochet « UserPromptSubmit » : journalise chaque message de Lucas écrit dans le chat cloud (cahier cerveau-agents §8). NON INSTALLÉ.

Il remplace la règle « Max journalise lui-même » par un réflexe automatique : le message est écrit dans le journal AVANT que Max réponde.
- Seulement dans le cloud (variable CLAUDE_CODE_REMOTE=true). En mode local, outils/local.py journalise déjà : le crochet ne fait rien.
- Lit le JSON du crochet sur l'entrée standard ({"prompt": "…", …}), écrit une ligne `message` de lucas vers max, préfixée « (chat cloud) ».
- Un message qui contient une adresse de personne, un numéro de téléphone ou un secret n'est PAS écrit en clair (dépôt public) :
  une ligne le signale, sans le contenu. Ne plante jamais (code 0 toujours) : un crochet cassé ne doit pas bloquer Lucas.
- Essai : echo '{"prompt":"bonjour"}' | QG_JOURNAL_TEST=/chemin/copie.jsonl CLAUDE_CODE_REMOTE=true python3 outils/crochet_message_lucas.py

Pour l'installer (seulement avec l'accord de Lucas) : ajouter dans .claude/settings.json
  "hooks": {"UserPromptSubmit": [{"hooks": [{"type": "command", "command": "python3 \\"$CLAUDE_PROJECT_DIR/outils/crochet_message_lucas.py\\""}]}]}
Une fois installé, Max ne journalise plus à la main (sinon doublon) : mettre à jour CLAUDE.md et consigne-max.md.
"""
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))


def main():
    try:
        if os.environ.get("CLAUDE_CODE_REMOTE") != "true" and "--force" not in sys.argv:
            return
        brut = sys.stdin.read()
        try:
            texte = (json.loads(brut).get("prompt") or "").strip()
        except json.JSONDecodeError:
            texte = ""
        if not texte:
            return
        import cerveaux
        import qg
        if cerveaux.rgpd(texte):
            texte = "(message non recopié : il contient une adresse, un numéro ou un secret ; le dépôt est public)"
        texte = " ".join(texte.split())
        if len(texte) > 1500:
            texte = texte[:1499] + "…"
        qg.ecrire({"date": qg.maintenant(), "type": "message", "de": "lucas", "a": "max", "texte": f"(chat cloud) {texte}"})
    except Exception as e:  # jamais bloquant
        print(f"crochet_message_lucas : {e}", file=sys.stderr)


if __name__ == "__main__":
    main()
    sys.exit(0)
