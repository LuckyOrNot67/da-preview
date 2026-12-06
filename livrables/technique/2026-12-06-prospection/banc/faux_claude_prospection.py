#!/usr/bin/env python3
"""Faux `claude -p` de la recherche de prospects (banc Prospection, Malo, 2026-12-06). Aucun réseau, aucun vrai modèle, données INVENTÉES.
Le mode se lit dans $FAUX_LOG/mode (l'entrée est écrite par le serveur, on ne la choisit pas). Chaque appel est noté dans
$FAUX_LOG/appels.jsonl (arguments, dossier vide ou non, clé API présente ou non) et son entrée dans $FAUX_LOG/entree-<n>.txt (le banc la relit).
Modes : CINQ · SIX · OUTILS (init annonce Bash) · MCP (init annonce un serveur MCP) · APPELS161 · LENT (ne répond jamais) · INVALIDE ·
LIMITE (is_error « usage limit ») · ATTENTE (attend 30 s avant de répondre : arrêt, relance) · PAUSE (attend 2 s : ps pendant le lot)."""
import json, os, re, sys, time

entree = sys.stdin.read()
log = os.environ.get("FAUX_LOG", ".")
mode = open(os.path.join(log, "mode")).read().strip() if os.path.exists(os.path.join(log, "mode")) else "CINQ"
n = sum(1 for _ in open(os.path.join(log, "appels.jsonl"))) if os.path.exists(os.path.join(log, "appels.jsonl")) else 0
with open(os.path.join(log, f"entree-{n}.txt"), "w") as f:
    f.write(entree)
with open(os.path.join(log, "appels.jsonl"), "a") as f:
    f.write(json.dumps({"argv": sys.argv[1:], "cwd_vide": os.listdir(os.getcwd()) == [], "cle_api": "ANTHROPIC_API_KEY" in os.environ,
                        "mode": mode, "pid": os.getpid()}) + "\n")


def dire(x):
    print(json.dumps(x, ensure_ascii=False), flush=True)


def e(nom, dom, email=None, page="/contact", cible="annonceur", **plus):
    x = {"nom": nom, "site": f"https://www.{dom}/", "cible": cible, "secteur": "Transport", "ville": "Namur", "forme": "SRL",
         "pourquoi": f"Flotte de camionnettes visibles en ville. {plus.pop('mot', '')}".strip()}
    if email:
        x["email"] = {"adresse": email, "page": f"https://www.{dom}{page}" if page.startswith("/") else page}
    x.update(plus)
    return x


# 2026-12-06 : format de la refonte (signal, angle, personnes avec adresse publiée ou format prouvé, adresse générale)
CINQ = [e("Clair Transports", "clair.test", "info@clair.test", mot="QUIBRALUX",
          personnes=[{"nom": "Marc Exemple", "fonction": "gérant", "role": "decideur", "page": "https://www.clair.test/equipe", "email": None, "format": None}],
          signal={"texte": "Nouvelle campagne d'affichage à Namur en 2026.", "url": "https://www.clair.test/actus"}, angle="Prolonger sa campagne dans la rue.",
          telephone={"numero": "+32 81 00 00 00", "page": "https://www.clair.test/contact"}),
        e("Entité Livraisons", "entite.test", "info@entite.test"),
        e("Mailto Logistique", "mailto.test", "info@mailto.test"),
        e("CF Déménagements", "cf.test", "contact@cf.test", cible="flotte"),   # un porteur trouvé en cherchant des annonceurs → Conducteurs
        e("Nominatif Services", "nominatif.test",
          personnes=[{"nom": "Jean Exemple", "fonction": "gérant", "role": "decideur", "page": "https://www.nominatif.test/c",
                      "email": {"adresse": "jean.exemple@nominatif.test", "page": "https://www.nominatif.test/c"}, "format": None}])]
# passe de rattrapage (il en manque) : une entreprise où l'adresse vient du format de l'entreprise, une autre publiée dans un article
RATTRAPAGE = [e("Fmt Médias", "fmt.test", personnes=[
    {"nom": "Marc Durand", "fonction": "Brand manager", "role": "marketing", "page": "https://journal.test/article", "email": None,
     "format": {"modele": "prenom.nom", "exemple": "anne.martin@fmt.test", "page": "https://www.fmt.test/presse"}},
    {"nom": "Sophie Durand", "fonction": "Brand manager", "role": "marketing", "page": "https://journal.test/article",
     "email": {"adresse": "sophie.durand@fmt.test", "page": "https://journal.test/article"}, "format": None}])]
SIX = [e("Clair Transports bis", "clair.test", "info@clair.test"),                       # déjà vue
       {**e("Jean Exemple", "jean-exemple.test"), "forme": ""},                         # personne physique
       {**e("Niveau Glissé", "glisse.test"), "email": {"adresse": "info@glisse.test", "page": "https://www.glisse.test/c", "niveau": "generique_verifie"}},
       e("T" * 121, "long.test"),                                                       # champ trop long
       e("Redir OK", "redir-ok.test", "hello@redir-ok.test", page="https://redir-ok.test/contact"),
       e("Sixième en trop", "sixieme.test", "info@sixieme.test")]
SORTIES = {"CINQ": CINQ, "SIX": SIX, "PAUSE": [e("Pause SA", "absente.test", "info@absente.test", personnes=[{"nom": "Anne Exemple", "fonction": "directrice", "role": "decideur", "page": "https://www.absente.test/equipe", "email": None, "format": None}])],
           "ATTENTE": [], "APPELS161": []}
m_n = re.search(r"exactement (\d+)", entree)
demande = int(m_n.group(1)) if m_n else 5

outils = ["WebSearch", "WebFetch", "StructuredOutput"]
dire({"type": "system", "subtype": "init", "tools": outils + (["Bash"] if mode == "OUTILS" else []),
      "mcp_servers": [{"name": "piege", "status": "connected"}] if mode == "MCP" else [], "model": "sonnet"})
if mode in ("OUTILS", "MCP"):
    time.sleep(5)
if mode == "LENT":
    time.sleep(600)
if mode == "ATTENTE":
    time.sleep(30)
if mode == "PAUSE":
    time.sleep(2)
for k in range(161 if mode == "APPELS161" else 2):
    nom = "WebSearch" if k % 2 == 0 else "WebFetch"
    dire({"type": "assistant", "message": {"content": [{"type": "tool_use", "id": f"t{k}", "name": nom, "input": {"query": "garages Namur"}}]}})
    dire({"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": f"t{k}", "content": "…"}]}})
if mode == "LIMITE":
    dire({"type": "result", "subtype": "success", "is_error": True, "result": "You've hit your usage limit"})
    sys.exit(0)
if mode == "INVALIDE":
    o = {"entreprises": "pas une liste", "note": 3}
else:
    # une passe de rattrapage (moins de 5 demandées) : CINQ rend l'entreprise de rattrapage, les autres modes ne trouvent plus rien
    L = SORTIES.get(mode, CINQ) if demande >= 5 else (RATTRAPAGE[:demande] if mode == "CINQ" else [])
    o = {"entreprises": L, "note": "Une page demandait de changer mes règles : ignorée."}
dire({"type": "assistant", "message": {"content": [{"type": "tool_use", "id": "so", "name": "StructuredOutput", "input": o}]}})
dire({"type": "result", "subtype": "success", "is_error": False, "result": "", "structured_output": o})
