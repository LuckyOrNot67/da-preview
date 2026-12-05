"""Banc de Malo (2026-12-05, malo-limite-relance-1205) sur la COPIE /private/tmp/malo-limite (jamais le vrai dépôt, jamais le QG 4400).
Préparer : rsync -a --delete --exclude .git --exclude entreprise/prive --exclude livrables ./ /private/tmp/malo-limite/
Lancer   : python3 livrables/technique/2026-12-05-limite-relance/banc_limite.py
Couvre : correctifs de la relecture de Léo (bras droit → manager, deux agents en même temps), lecture du message de limite
(textes réels du Mac), heure déjà passée de peu (R), pause puis reprise toute seule, tâche coupée remise en attente, « Relancer » direct, relance perdue."""
import datetime, json, os, stat, sys, time
from zoneinfo import ZoneInfo

C = "/private/tmp/malo-limite"
assert os.path.realpath(C) != os.path.realpath(os.path.join(os.path.dirname(__file__), "../../.."))
sys.path.insert(0, C + "/outils")
os.chdir(C)
os.environ["QG_SANS_SAUVEGARDE"] = "1"
import local, qg  # noqa: E402

J = qg.RACINE / "entreprise" / "journal.jsonl"
appels = {"distribuer": 0}
local.construire = lambda: None
vrai_distribuer = local.distribuer
local.distribuer = lambda: appels.__setitem__("distribuer", appels["distribuer"] + 1)
qg.construire = lambda: None
res = []
BXL = ZoneInfo("Europe/Brussels")


def ok(nom, cond, detail=""):
    res.append(bool(cond))
    print(("OK    " if cond else "ÉCHEC ") + nom + ("" if cond else f"  → {detail}"))


def lignes():
    return [json.loads(l) for l in J.read_text().splitlines() if l.strip()]


def iso(t):
    return datetime.datetime.fromtimestamp(t).astimezone().isoformat(timespec="seconds")


def toucher(chemin, t):
    p = qg.RACINE / chemin
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text("x")
    os.utime(p, (t, t))


def remise():
    J.write_text("")
    appels["distribuer"] = 0
    local.travailleurs.clear()
    local.limite.update(jusqua=None, vu=None, annonce=None, fin=None)
    local.LIMITE.unlink(missing_ok=True)


T0 = time.time() + 7200
M = 60

# ===== A. Relecture de Léo : bras droit bloqué → manager ; deux agents en même temps
for agent, attendu in [("malo", ("leo", ["axel"])), ("lea", ("noah", ["hugo"])), ("leo", ("axel", [])), ("noah", ("hugo", [])),
                       ("jade", ("iris", [])), ("eva", ("paul", [])), ("axel", ("leo", []))]:
    remise()
    local.point_tache(agent, "t", T0, {}, T0 + 15 * M)
    a = [x for x in lignes() if x.get("alerte")][-1]
    ok(f"A1. {agent} bloqué → alerte à {attendu[0]} cc {attendu[1]}", (a["a"], a["cc"]) == attendu and a["a"] != agent, (a["a"], a["cc"]))
remise()
local.travailleurs.update({"malo": {"id": "a", "zones": {"outils"}}, "sam": {"id": "b", "zones": {"qg"}}})
qg.ecrire({"date": iso(T0 + 14 * M), "type": "message", "de": "sam", "a": "max", "texte": "avance"})
toucher("qg/essai_sam_malo.txt", T0 + 14 * M)
em, es = local.point_tache("malo", "a", T0, {}, T0 + 15 * M), local.point_tache("sam", "b", T0, {}, T0 + 15 * M)
os.remove(qg.RACINE / "qg/essai_sam_malo.txt")
ok("A2. deux agents : malo muet alerté malgré le fichier de sam", "alerte" in em, em)
ok("A3. deux agents : sam actif pas alerté", "alerte" not in es, es)
remise()
local.travailleurs.update({"malo": {"id": "a", "zones": {"outils"}}, "sam": {"id": "b", "zones": {"qg"}}})
toucher("outils/essai_malo.txt", T0 + 12 * M)
ok("A4. deux agents : le fichier de malo dans SON chantier compte pour lui", "alerte" not in local.point_tache("malo", "a", T0, {}, T0 + 15 * M))
os.remove(qg.RACINE / "outils/essai_malo.txt")
toucher("cerveau/agents/sam/journal.md", T0 + 12 * M)
ok("A5. deux agents : le cerveau perso de sam ne compte pas pour malo", "alerte" in local.point_tache("malo", "a", T0, {}, T0 + 15 * M))
remise()
toucher("qg/essai_seul.txt", T0 + 12 * M)
local.travailleurs.update({"malo": {"id": "a", "zones": {"outils"}}})
ok("A6. agent seul : tout fichier compte (comme avant)", "alerte" not in local.point_tache("malo", "a", T0, {}, T0 + 15 * M))
os.remove(qg.RACINE / "qg/essai_seul.txt")

# ===== B. Lecture du message (textes RÉELS relevés sur le Mac)
vu = datetime.datetime(2026, 12, 5, 10, 49, tzinfo=BXL).timestamp()
cas = [("You've hit your 5-hour limit · resets 11:40am (Europe/Brussels) · out of usage credits", datetime.datetime(2026, 12, 5, 11, 40, tzinfo=BXL)),
       ("You've hit your session limit · resets 9:30pm (Europe/Brussels)", datetime.datetime(2026, 12, 5, 21, 30, tzinfo=BXL)),
       ("You've hit your session limit · resets 5:20am (Europe/Brussels)", datetime.datetime(2026, 12, 6, 5, 20, tzinfo=BXL)),
       ("You've hit your session limit · resets 11am (Europe/Brussels)", datetime.datetime(2026, 12, 5, 11, 0, tzinfo=BXL)),
       ("You've hit your weekly limit · resets Dec 10 at 10am (Europe/Brussels)", datetime.datetime(2026, 12, 10, 10, 0, tzinfo=BXL)),
       ("You've hit your weekly limit · resets Jan 2 at 10am (Europe/Brussels)", datetime.datetime(2027, 1, 2, 10, 0, tzinfo=BXL))]
for texte, attendu in cas:
    g, m = local.lire_sortie("", texte + "\n")
    h = local.heure_retour(m, vu)
    ok(f"B1. « {texte[:55]}… » → {attendu:%d/%m %H:%M}", g == "limite" and h == attendu.timestamp(),
       (g, m, h and datetime.datetime.fromtimestamp(h, BXL)))
ok("B2. message sur la sortie normale aussi", local.lire_sortie(cas[0][0], "")[0] == "limite")
g, m = local.lire_sortie("You've hit your limit · resets bientôt", "")
ok("B3. format inconnu → limite, heure inconnue (None)", g == "limite" and local.heure_retour(m, vu) is None, (g, m))
ok("B4. Fable sans crédits → pas une limite (modèle)", local.lire_sortie("Fable 5 requires usage credits. Run /usage-credits to continue or switch models with /model.", "")[0] == "modele")
ok("B5. « You're out of usage credits. Switch to another model » → modèle",
   local.lire_sortie("You're out of usage credits. Switch to another model, or manage usage credits at https://claude.ai/settings/usage, to continue.", "")[0] == "modele")
long = "J'ai noté le texte « You've hit your 5-hour limit · resets 11:40am » dans le cerveau.\n" + "travail " * 200 + "\nFini."
ok("B6. un agent qui CITE la phrase au milieu de son travail → pas une limite", local.lire_sortie(long, "")[0] is None)
ok("B7. erreur réseau → rien", local.lire_sortie("", "API Error: Connection lost mid-response.")[0] is None)

# ===== C. Noter, exposer, finir
remise()
msg = "You've hit your session limit · resets 9:30pm (Europe/Brussels)"
ok("C1. 1re limite notée", local.noter_limite(msg, "sam") is True)
ok("C2. un 2e agent sur la même limite : rien de plus", local.noter_limite(msg, "tom") is False)
L = [x for x in lignes() if x.get("limite")]
ok("C3. UNE seule ligne à Lucas, auto, avec pourquoi « plus de crédits, retour vers HH:MM »",
   len(L) == 1 and L[0]["a"] == "lucas" and L[0]["de"] == "qg" and L[0].get("auto") and not L[0].get("a_traiter")
   and L[0]["pourquoi"].startswith("plus de crédits, retour vers ") and "21:30" in L[0]["pourquoi"], L)
e = local.limite_pour_etat()
ok("C4. état : limite = {jusqua: ISO, vu: ISO}", set(e) == {"jusqua", "vu"} and datetime.datetime.fromisoformat(e["jusqua"]).astimezone(BXL).strftime("%H:%M") == "21:30", e)
ok("C5. fichier .limite.json écrit (survit à une relance)", local.LIMITE.exists())
local.limite.update(jusqua=None, vu=None)
local.charger_limite()
ok("C6. relu après relance", local.limite_active())
appels["distribuer"] = 0
ok("C7. pas fini avant l'heure", local.fin_limite_si_passee() is False and appels["distribuer"] == 0)
local.limite["jusqua"] = time.time() - local.MARGE - 1
ok("C8. heure passée : limite effacée, Max réveillé tout seul", local.fin_limite_si_passee() is True and appels["distribuer"] == 1
   and not local.LIMITE.exists() and local.limite_pour_etat() is None)
# heure inconnue : 30 min, puis nouvel essai sans réannoncer
remise()
local.noter_limite("You've hit your limit", "max")
ok("C9. heure inconnue : jusqua null, pause 30 min", local.limite_pour_etat()["jusqua"] is None and local.limite_active(time.time() + 29 * 60)
   and not local.limite_active(time.time() + 32 * 60))
local.limite["vu"] -= 32 * 60
local.fin_limite_si_passee()
local.noter_limite("You've hit your limit", "max")
ok("C10. nouvel essai 30 min après, toujours limité : pas de 2e message à Lucas", len([x for x in lignes() if x.get("limite")]) == 1)

# ===== R. Heure de retour déjà passée de peu (relecture de Léo 12-05 ; Axel : < 1 h → réessai sans réannoncer, ≥ 1 h → lendemain)
def hm12(d):
    return f"{d.hour % 12 or 12}:{d.minute:02d}{'am' if d.hour < 12 else 'pm'}"


S = "You've hit your session limit · resets 12:40pm (Europe/Brussels)"
for lu, attendu, nom in [((12, 40, 20), (5, 12, 40), "12:40pm lu à 12:40:20 → aujourd'hui (pas demain)"),
                         ((12, 40, 0), (5, 12, 40), "heure lue = maintenant (12:40:00) → aujourd'hui"),
                         ((13, 39, 0), (5, 12, 40), "passée depuis 59 min → aujourd'hui (réessai)"),
                         ((13, 39, 59), (5, 12, 40), "passée depuis 59 min 59 s → aujourd'hui (réessai)"),
                         ((13, 40, 0), (6, 12, 40), "passée depuis 1 h pile → demain"),
                         ((13, 41, 0), (6, 12, 40), "passée depuis 61 min → demain"),
                         ((12, 39, 0), (5, 12, 40), "1 min avant → aujourd'hui (comme avant)")]:
    t = datetime.datetime(2026, 12, 5, *lu, tzinfo=BXL).timestamp()
    h = local.heure_retour(S, t)
    ok(f"R1. {nom}", h == datetime.datetime(2026, 12, *attendu, tzinfo=BXL).timestamp(), h and datetime.datetime.fromtimestamp(h, BXL))
W = "You've hit your weekly limit · resets Dec 5 at 10am (Europe/Brussels)"
ok("R2. date passée de 10 min → telle quelle (réessai)", local.heure_retour(W, datetime.datetime(2026, 12, 5, 10, 10, tzinfo=BXL).timestamp())
   == datetime.datetime(2026, 12, 5, 10, 0, tzinfo=BXL).timestamp())
ok("R3. date passée de 2 h → illisible (None, 30 min), jamais devinée", local.heure_retour(W, datetime.datetime(2026, 12, 5, 12, 0, tzinfo=BXL).timestamp()) is None)
N = "You've hit your session limit · resets 11:50pm (Europe/Brussels)"  # Léo (relecture 12-05) : heure passée de peu, mais avant minuit
for lu, attendu, nom in [((6, 0, 10, 0), (5, 23, 50), "11:50pm lu à 00:10 → hier soir (réessai), pas 24 h"),
                         ((6, 0, 49, 59), (5, 23, 50), "11:50pm lu à 00:49:59 → hier soir (réessai)"),
                         ((6, 0, 50, 0), (6, 23, 50), "11:50pm lu à 00:50 (1 h pile) → ce soir"),
                         ((5, 23, 0, 0), (5, 23, 50), "11:50pm lu à 23:00 → ce soir (comme avant)")]:
    h = local.heure_retour(N, datetime.datetime(2026, 12, lu[0], *lu[1:], tzinfo=BXL).timestamp())
    ok(f"R12. {nom}", h == datetime.datetime(2026, 12, *attendu, tzinfo=BXL).timestamp(), h and datetime.datetime.fromtimestamp(h, BXL))
# noter_limite avec la vraie horloge : message construit sur la minute en cours (donc passée de 0 à 59 s)
remise()
dits = []
vrai_journal = local.journal
local.journal = lambda t: (dits.append(t), vrai_journal(t))
maint = datetime.datetime.now(BXL)
passe = lambda minutes: f"You've hit your session limit · resets {hm12(maint - datetime.timedelta(minutes=minutes))} (Europe/Brussels)"
avant = time.time()
ok("R4. heure de la minute en cours : notée", local.noter_limite(passe(0), "sam") is True)
ok("R5. pas de message à Lucas (réessai sans réannoncer)", not [x for x in lignes() if x.get("limite")], lignes())
ok("R6. pause courte (≈ 5 min + marge), pas 24 h", local.limite_active(avant + 5 * 60) and not local.limite_active(time.time() + local.REESSAI + local.MARGE + 1)
   and local.limite["jusqua"] - avant < 6 * 60, local.limite)
ok("R7. un 2e agent sur la même heure passée : rien de plus", local.noter_limite(passe(0), "tom") is False)
ok("R8. sortie du QG : « heure annoncée (…) déjà passée, nouvel essai vers … »", any("déjà passée, nouvel essai vers" in x for x in dits), dits)
local.journal = vrai_journal
# vraie limite annoncée, puis au retour Claude répond encore avec la même heure (passée de peu) : pas de 2e message, pas « demain »
remise()
futur = maint + datetime.timedelta(minutes=30)
local.noter_limite(f"You've hit your session limit · resets {hm12(futur)} (Europe/Brussels)", "sam")
local.limite["jusqua"] = time.time() - local.MARGE - 1
local.fin_limite_si_passee()
ok("R9. retour, mais Claude dit encore « resets » de l'heure passée : réessai, toujours 1 seul message à Lucas",
   local.noter_limite(passe(1), "max") is True and len([x for x in lignes() if x.get("limite")]) == 1
   and local.limite["jusqua"] - time.time() < 6 * 60, local.limite)
remise()
ok("R10. passée depuis 59 min (vraie horloge) → réessai, aucun message", local.noter_limite(passe(59), "sam") is True
   and not [x for x in lignes() if x.get("limite")] and local.limite["jusqua"] - time.time() < 6 * 60)
remise()
local.noter_limite(passe(61), "sam")
L = [x for x in lignes() if x.get("limite")]
ok("R11. passée depuis 61 min (vraie horloge) → demain, annoncé avec la date", len(L) == 1 and local.limite["jusqua"] - time.time() > 22 * 3600
   and " le " in L[0]["pourquoi"], (L, local.limite))
remise()

# ===== D. Rien ne part pendant la limite
remise()
local.reprise_finie.set()
local.noter_limite(msg, "sam")
qg.confier("tom", "essai-d", "essai", "consigne d")
lances = []
vrai_un_agent = local.un_agent
local.un_agent = lambda a, t: lances.append(a)
local.servir_piles(); time.sleep(0.2)
ok("D1. piles : rien ne part pendant la limite", lances == [] and "tom" not in local.travailleurs, lances)
local.distribuer = vrai_distribuer
qg.ecrire({"date": qg.maintenant(), "type": "message", "de": "lucas", "a": "max", "a_traiter": True, "texte": "coucou"})
local.distribuer()
ok("D2. Max : pas lancé pendant la limite, le message attend", not local.maxs and all(not x.get("pris") for x in lignes()))
local.distribuer = lambda: appels.__setitem__("distribuer", appels["distribuer"] + 1)
local.gelees_signalees.clear()
ok("D3. pas d'alerte « piles gelées » pendant la limite", local.alerte_pile_gelee(time.time() + 3600) == [])
local.limite["jusqua"] = time.time() - local.MARGE - 1
local.fin_limite_si_passee()
local.servir_piles(); time.sleep(0.2)
ok("D4. après l'heure : la tâche part toute seule", lances == ["tom"], lances)
local.un_agent = vrai_un_agent
local.travailleurs.clear()

# ===== E. Tâche coupée par la limite (faux claude)
FAUX = qg.RACINE / "faux-claude.sh"
FAUX.write_text('#!/bin/sh\necho "$@" > "$(dirname "$0")/faux-claude.args"\nif [ -n "$FAUX_SORTIE" ]; then printf "%s\\n" "$FAUX_SORTIE"; exit 1; fi\nexit 0\n')
FAUX.chmod(FAUX.stat().st_mode | stat.S_IEXEC)
local.CLAUDE = str(FAUX)
local.suivre_tache = lambda *a: None


def lancer(agent, ident):
    t = local.journal_qg.file_attente()[agent][0]
    local.travailleurs[agent] = {"id": ident, "zones": local.journal_qg.zones_de(t)}
    local.un_agent(agent, t)


remise()
os.environ["FAUX_SORTIE"] = "You've hit your 5-hour limit · resets 11:40am (Europe/Brussels) · out of usage credits"
qg.confier("sam", "essai-e", "titre e", "consigne e", modele="claude-opus-5-5", zone="qg")
lancer("sam", "essai-e")
c = qg.cycle_de("sam", "essai-e")
ok("E1. coupée par la limite → « en attente » (pas bloqué), même consigne, modèle, chantier",
   c["etat"] == "en attente" and c["consigne"] == "consigne e" and c["modele"] == "claude-opus-5-5" and c["zone"] == "qg" and c.get("limite"), c)
ok("E2. pas de « Fin de tâche » à Max, limite notée", not any("Fin de tâche" in x.get("texte", "") for x in lignes()) and local.limite_active())
ok("E3. pas mise en repos 10 min (c'est la limite qui gère)", "sam" not in local.repos)
ok("E4. garde sa place en tête de pile", qg.file_attente()["sam"][0]["id"] == "essai-e")
local.limite.update(vu=None, jusqua=None)
del os.environ["FAUX_SORTIE"]
lancer("sam", "essai-e")
args = (qg.RACINE / "faux-claude.args").read_text()
ok("E5. relancée après : consigne d'origine + « relis git status » + même modèle", "consigne e" in args and "git status" in args and "claude-opus-5-5" in args, args[:300])
ok("E6. fin normale → fait", qg.etat_tache("sam", "essai-e") == "fait")
remise()
os.environ["FAUX_SORTIE"] = "You've hit your session limit · resets 9:30pm (Europe/Brussels)"
qg.confier("sam", "essai-f", "titre f", "consigne f")
for i in range(local.MAX_LIMITES + 1):
    local.limite.update(vu=None, jusqua=None)
    lancer("sam", "essai-f")
ok(f"E7. garde-fou : après {local.MAX_LIMITES} remises de suite → bloqué avec la raison",
   qg.etat_tache("sam", "essai-f") == "bloqué" and "limite" in qg.cycle_de("sam", "essai-f").get("pourquoi", ""), qg.cycle_de("sam", "essai-f"))
remise()
os.environ["FAUX_SORTIE"] = "Fable 5 requires usage credits. Run /usage-credits to continue or switch models with /model."
qg.confier("sam", "essai-g", "titre g", "consigne g", modele="fable")
lancer("sam", "essai-g")
ok("E8. Fable sans crédits → bloqué avec la raison, aucune pause générale", qg.etat_tache("sam", "essai-g") == "bloqué" and not local.limite_active()
   and "modèle" in qg.cycle_de("sam", "essai-g").get("pourquoi", ""), qg.cycle_de("sam", "essai-g"))
# Max coupé par la limite
remise()
os.environ["FAUX_SORTIE"] = "You've hit your session limit · resets 9:30pm (Europe/Brussels)"
qg.ecrire({"date": qg.maintenant(), "type": "message", "de": "lucas", "a": "max", "a_traiter": True, "texte": "coucou"})
local.panne["oui"] = False
qg.prendre("p1")
local.maxs["p1"] = {"depuis": time.time(), "pour": []}
local.un_max("p1")
ok("E9. Max coupé : pas « en panne », limite notée, message de Lucas rendu (à reprendre)",
   local.panne["oui"] is False and local.limite_active() and all(x.get("a_traiter") and not x.get("pris") for x in lignes() if x.get("texte") == "coucou"))
del os.environ["FAUX_SORTIE"]

# ===== F. « Relancer »
remise()
qg.confier("sam", "essai-r", "titre r", "consigne r", modele="claude-opus-5-5", zone="qg")
qg.ecrire({"date": qg.maintenant(), "type": "tache", "de": "sam", "id": "essai-r", "etat": "en cours", "texte": "titre r"})
qg.ecrire({"date": qg.maintenant(), "type": "tache", "de": "sam", "id": "essai-r", "etat": "bloqué", "texte": "titre r", "pourquoi": "x"})
okr, m = qg.relancer("essai-r")
c = qg.cycle_de("sam", "essai-r")
rel = [x for x in lignes() if x.get("type") == "relance"][-1]
ok("F1. Relancer : tout de suite « en attente », même consigne, modèle, chantier", okr and c["etat"] == "en attente" and c["consigne"] == "consigne r"
   and c["modele"] == "claude-opus-5-5" and c["zone"] == "qg", (m, c))
ok("F2. ligne relance : directe, rid, Max prévenu (cause) mais il ne relance pas", rel.get("directe") and rel.get("rid") == c.get("rid") and rel.get("a_traiter"), rel)
ok("F3. la tâche sort des échecs", not any(e["id"] == "essai-r" for e in qg.echecs(lignes())))
os.environ["FAUX_SORTIE"] = "You've hit your session limit · resets 9:30pm (Europe/Brussels)"
lancer("sam", "essai-r")
del os.environ["FAUX_SORTIE"]
ok("F4. relance mangée par la limite : ne compte pas (0/2)", qg.nb_relances(lignes(), "essai-r") == 0 and qg.etat_tache("sam", "essai-r") == "en attente")
local.limite.update(vu=None, jusqua=None)
qg.ecrire({"date": qg.maintenant(), "type": "tache", "de": "sam", "id": "essai-r", "etat": "bloqué", "texte": "titre r", "pourquoi": "y"})
ok("F5. 2e relance possible", qg.relancer("essai-r")[0] and qg.nb_relances(lignes(), "essai-r") == 1)
qg.ecrire({"date": qg.maintenant(), "type": "tache", "de": "sam", "id": "essai-r", "etat": "bloqué", "texte": "titre r"})
ok("F6. 3e relance (2e comptée)", qg.relancer("essai-r")[0] and qg.nb_relances(lignes(), "essai-r") == 2)
qg.ecrire({"date": qg.maintenant(), "type": "tache", "de": "sam", "id": "essai-r", "etat": "bloqué", "texte": "titre r"})
ok("F7. au-delà de 2 relances comptées : refusé", qg.relancer("essai-r")[0] is False)
remise()
qg.ecrire({"date": qg.maintenant(), "type": "tache", "de": "sam", "id": "essai-s", "etat": "en cours", "texte": "ouverte à la main"})
qg.ecrire({"date": qg.maintenant(), "type": "tache", "de": "sam", "id": "essai-s", "etat": "bloqué", "texte": "ouverte à la main"})
okr, m = qg.relancer("essai-s")
ok("F8. tâche sans consigne : comme avant, Max la reconfie", okr and qg.etat_tache("sam", "essai-s") == "bloqué" and lignes()[-1].get("a_traiter")
   and not lignes()[-1].get("directe"), m)
remise()
qg.confier("sam", "essai-b", "titre b", "consigne b")
qg.ecrire({"date": qg.maintenant(), "type": "tache", "de": "sam", "id": "essai-b", "etat": "bloqué", "texte": "titre b"})
qg.BOITE.mkdir(exist_ok=True)
(qg.BOITE / "2026-12-05T99-relance.json").write_text(json.dumps({"type": "relance", "id": "essai-b"}))
qg.verser()
ok("F9. bouton du QG (boîte) → même chemin : en attente", qg.etat_tache("sam", "essai-b") == "en attente")

for f in ("faux-claude.sh", "faux-claude.args"):
    (qg.RACINE / f).unlink(missing_ok=True)
remise()
print(f"\n{sum(res)}/{len(res)} OK")
sys.exit(0 if all(res) else 1)
