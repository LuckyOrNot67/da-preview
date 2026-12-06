#!/usr/bin/env python3
"""Faux `claude -p` pour le banc du serveur de rédaction (Malo, 2026-12-06). Aucun appel réseau, aucun vrai modèle.

Note chaque appel dans $FAUX_LOG/appels.jsonl (arguments, dossier, clé API présente ou non, longueur de l'entrée, mode).
Le comportement se choisit par un mot dans l'entrée (e-mail ou demande de Lucas) :
  MODE-QUESTION · MODE-SANSREP · MODE-PLANTE (s'arrête sans réponse) · MODE-INVALIDE (JSON hors schéma) · MODE-OUTILS (annonce Bash)
  MODE-LENT (ne répond jamais : délai dépassé) · MODE-TEXTE (pas de structured_output : JSON dans le texte)
  MODE-PAUSE (attend 2 s avant d'écrire) · MODE-STREAMLENT (écrit lentement, ~3 s)
Sinon : une réponse prête. Le texte rendu contient ZORGLUB (mot unique pour chercher une fuite dans le dépôt et le journal).
"""
import json, os, sys, time

entree = sys.stdin.read()
log = os.environ.get("FAUX_LOG")
# le mode se lit dans la demande de Lucas si elle existe, sinon dans tout le texte
zone = entree.split("<demande_de_lucas>")[-1] if "<demande_de_lucas>" in entree else entree
mode = next((m for m in ("QUESTION", "SANSREP", "PLANTE", "INVALIDE", "OUTILS", "LENT", "TEXTE", "PAUSE", "STREAMLENT") if f"MODE-{m}" in zone
             and not (m == "LENT" and "MODE-STREAMLENT" in zone)), "REPONSE")
if log:
    with open(os.path.join(log, "appels.jsonl"), "a") as f:
        f.write(json.dumps({"argv": sys.argv[1:], "cwd": os.getcwd(), "cwd_vide": os.listdir(os.getcwd()) == [],
                            "cle_api": "ANTHROPIC_API_KEY" in os.environ, "mode": mode, "revision": "<demande_de_lucas>" in entree,
                            "entree_a_email": "<email>" in entree, "t": time.time(),
                            "objet": next((l.split(":", 1)[1].strip() for l in entree.splitlines() if l.startswith("Objet :")), None)}) + "\n")


def dire(x):
    print(json.dumps(x, ensure_ascii=False), flush=True)


dire({"type": "system", "subtype": "init", "tools": ["Bash", "Read"] if mode == "OUTILS" else [], "mcp_servers": [], "model": "sonnet"})
if mode == "OUTILS":
    time.sleep(5)  # le serveur doit couper avant
if mode == "PLANTE":
    sys.exit(1)
if mode == "LENT":
    time.sleep(600)
if mode == "PAUSE":
    time.sleep(2)
n = sum(1 for _ in open(os.path.join(log, "appels.jsonl"))) if log else 0
if mode == "QUESTION":
    o = {"type": "question", "note": "Il me manque le prix.", "question": "Quel prix je donne pour 10 véhicules ?", "inconnus": ["prix"]}
elif mode == "SANSREP":
    o = {"type": "sansrep", "note": "Lettre d'info, rien à répondre."}
elif mode == "INVALIDE":
    o = {"type": "autre", "note": 3}
else:
    o = {"type": "reponse", "note": "Réponse préparée.", "texte": f"Bonjour,\n\nMerci pour votre message ZORGLUB. Réponse d'essai n°{n} « ok ».\n\nLucas"}
brut = json.dumps(o, ensure_ascii=False)
dire({"type": "stream_event", "event": {"type": "message_start"}})
if mode == "TEXTE":
    dire({"type": "stream_event", "event": {"type": "content_block_start", "content_block": {"type": "text"}}})
else:
    dire({"type": "stream_event", "event": {"type": "content_block_start", "content_block": {"type": "tool_use", "name": "StructuredOutput"}}})
pas = 0.25 if mode == "STREAMLENT" else 0.02
for i in range(0, len(brut), 12):
    morceau = brut[i:i + 12]
    d = {"type": "text_delta", "text": morceau} if mode == "TEXTE" else {"type": "input_json_delta", "partial_json": morceau}
    dire({"type": "stream_event", "event": {"type": "content_block_delta", "delta": d}})
    time.sleep(pas)
dire({"type": "stream_event", "event": {"type": "content_block_stop"}})
r = {"type": "result", "subtype": "success", "is_error": False, "result": brut if mode == "TEXTE" else ""}
if mode != "TEXTE":
    r["structured_output"] = o
dire(r)
