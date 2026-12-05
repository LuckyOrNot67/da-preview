#!/usr/bin/env python3
"""Relève de la Réception Hostinger vers le Mac de Lucas (messagerie, étape 1 ; plan livrables/technique/2026-12-05-messagerie/plan.md).

    python3 outils/releve.py          relève les nouveaux e-mails (n'affiche que des nombres)

Strictement en lecture seule sur le serveur :
- Réception ouverte avec EXAMINE (lecture seule) ; contenu lu avec BODY.PEEK[] : rien ne passe « lu » ;
- aucune commande qui modifie (STORE, COPY, MOVE, EXPUNGE, APPEND) ; rien envoyé.
Copie gardée UNIQUEMENT sur le Mac, dans entreprise/prive/messagerie/ (ignoré par git : jamais dans le dépôt,
le journal, etat.json ni les messages du QG ; garde-fous 4 et 9). Dossier et fichiers lisibles par Lucas seul (700/600).
Le terminal ne montre que des nombres : jamais d'adresse, d'objet ni de contenu.

Tri par adresse (Léo, 2026-12-05) : on lit À et Cc. Delivered-To est toujours la boîte nominative : il ne sert pas au tri.
Un e-mail sans aucune de nos adresses dans À/Cc (copie cachée, liste…) = « a_trier ».

Format des données (pour l'onglet Messagerie du QG, étape 2) :
  entreprise/prive/messagerie/etat.json
    {"version": 1, "uidvalidity": int, "dernier_uid": int, "derniere_releve": "AAAA-MM-JJTHH:MM:SS+01:00", "nb": int}
  entreprise/prive/messagerie/messages/<uid>.json   (un e-mail)
    uid (int), message_id, date (ISO, heure de Bruxelles), recu_le (heure de la relève),
    de {nom, adresse}, a [{nom, adresse}], cc [{nom, adresse}], repondre_a [{nom, adresse}],
    objet, texte (texte brut ; tiré du HTML si l'e-mail n'a que du HTML), html (ou ""),
    pieces [{nom, type, taille}], taille (octets),
    adresses_recues ["contact@adsmove.be", …]  (nos adresses vues dans À/Cc, dans l'ordre de ALIAS puis la nominative),
    boite ("contact" | "info.annonceur" | "info.conducteur" | "partenaires" | "nominative" | "a_trier"),
    lu_sur_serveur (bool : déjà lu par Lucas ailleurs), sur_serveur (bool : encore dans la Réception),
    en_reponse_a, references (pour répondre dans le fil, étape 4), notre_envoi (bool : copie d'un e-mail envoyé par le QG)
  entreprise/prive/messagerie/messages/<uid>.eml    (l'e-mail brut, pièces jointes comprises)

Code de sortie : 0 = relevé ; 1 = mot de passe refusé ; 2 = rien dans le trousseau ; 3 = serveur injoignable ou réponse inattendue ;
4 = dossier de test (ADSMOVE_MESSAGERIE) sans faux serveur : vrai serveur refusé.
Dossier de test : ADSMOVE_MESSAGERIE=<dossier> remplace entreprise/prive/messagerie/ (ici et dans local.py) ; avec lui,
la relève refuse le vrai serveur (code 4) : un dossier de faux e-mails ne reçoit jamais de vrais e-mails.
Test : ADSMOVE_IMAP_TEST=localhost:port (faux serveur sans chiffrement ; tout autre hôte refusé), avec
ADSMOVE_IMAP_TEST_COMPTE et ADSMOVE_IMAP_TEST_MDP (le vrai mot de passe n'est jamais envoyé à un faux serveur).
"""
import datetime, email, email.policy, email.utils, html, imaplib, json, os, re, socket, sys, tempfile
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
import courriers  # noqa: E402  (trousseau : compte() et mot_de_passe() ; e-mails envoyés par le QG)

RACINE = Path(__file__).resolve().parent.parent
DOSSIER = Path(os.environ["ADSMOVE_MESSAGERIE"]).resolve() if os.environ.get("ADSMOVE_MESSAGERIE") \
    else RACINE / "entreprise" / "prive" / "messagerie"  # dossier de test : faux e-mails seulement (plan §7)
MESSAGES = DOSSIER / "messages"
ENVOYES = DOSSIER / "envoyes"  # copie du dossier « Envoyés » du serveur (étape 4), même format que messages/
SERVEUR, PORT = "imap.hostinger.com", 993
DOMAINE = "adsmove.be"
ALIAS = ("contact", "info.annonceur", "info.conducteur", "partenaires")  # créés le 2026-12-05 (cerveau/projets/email.md)
PREMIERE_FOIS = 500   # 1re relève : les 500 derniers e-mails au plus
PAR_LOT = 25          # e-mails demandés au serveur à la fois
TAILLE_MAX = 25 * 1024 * 1024  # au-delà : en-têtes seulement (pièce énorme), signalé par "trop_gros": true
BXL = ZoneInfo("Europe/Brussels")


def maintenant():
    return datetime.datetime.now(BXL).isoformat(timespec="seconds")


def _ecrire(chemin, donnees: bytes):
    """Écriture atomique, fichier lisible par Lucas seul."""
    chemin.parent.mkdir(parents=True, exist_ok=True)
    os.chmod(chemin.parent, 0o700)
    fd, tmp = tempfile.mkstemp(dir=chemin.parent, prefix=".", suffix=".tmp")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(donnees)
        os.chmod(tmp, 0o600)
        os.replace(tmp, chemin)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


def _json(chemin, obj):
    _ecrire(chemin, (json.dumps(obj, ensure_ascii=False, indent=1) + "\n").encode("utf8"))


def lire_etat(fichier=None):
    try:
        return json.loads((fichier or DOSSIER / "etat.json").read_text(encoding="utf8"))
    except (OSError, ValueError):
        return {}


# ---------- connexion ----------

def connecter():
    test = os.environ.get("ADSMOVE_IMAP_TEST")
    if test:
        hote, _, port = test.partition(":")
        if hote not in ("localhost", "127.0.0.1", "::1"):  # connexion non chiffrée : jamais vers un vrai serveur
            raise OSError("ADSMOVE_IMAP_TEST réservé à localhost")
        return imaplib.IMAP4(hote, int(port or 143), timeout=30)
    return imaplib.IMAP4_SSL(SERVEUR, PORT, timeout=60)


def identifiants():
    if os.environ.get("ADSMOVE_IMAP_TEST"):
        return os.environ.get("ADSMOVE_IMAP_TEST_COMPTE"), os.environ.get("ADSMOVE_IMAP_TEST_MDP")
    return courriers.compte(), courriers.mot_de_passe()


def identifier(m, compte, mdp):
    """LOGIN classique ; mot de passe accentué (imaplib n'envoie que de l'ASCII) : AUTHENTICATE PLAIN en UTF-8."""
    if (compte + mdp).isascii():
        m.login(compte, mdp)
    else:
        m.authenticate("PLAIN", lambda _: b"\0" + compte.encode("utf8") + b"\0" + mdp.encode("utf8"))


# ---------- lecture d'un e-mail ----------

def _adresses(msg, champ):
    return [{"nom": str(n), "adresse": a.lower()} for n, a in email.utils.getaddresses([str(v) for v in msg.get_all(champ, [])]) if a]


def _texte_de_html(h):
    h = re.sub(r"(?is)<(script|style|head).*?</\1>", " ", h)
    h = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</li>|</tr>", "\n", h)
    t = html.unescape(re.sub(r"<[^>]+>", " ", h))
    return re.sub(r"\n\s*\n+", "\n\n", re.sub(r"[ \t\r\f\v]+", " ", t)).strip()


def _contenu(part):
    try:
        return part.get_content()
    except (LookupError, ValueError, AssertionError, KeyError):
        brut = part.get_payload(decode=True) or b""
        return brut.decode("utf8", "replace")


def decouper(brut, compte):
    """En-têtes, texte, pièces et adresse qui a reçu. Ne lève jamais : un e-mail mal formé donne des champs vides."""
    msg = email.message_from_bytes(brut, policy=email.policy.default)
    texte, html_, pieces = "", "", []
    for part in msg.walk():
        if part.is_multipart():
            continue
        nom = part.get_filename()
        dispo = (part.get_content_disposition() or "").lower()
        if nom or dispo == "attachment":
            pieces.append({"nom": str(nom or "sans-nom"), "type": part.get_content_type(),
                           "taille": len(part.get_payload(decode=True) or b"")})
        elif part.get_content_type() == "text/plain" and not texte:
            texte = str(_contenu(part))
        elif part.get_content_type() == "text/html" and not html_:
            html_ = str(_contenu(part))
    if not texte and html_:
        texte = _texte_de_html(html_)
    a, cc = _adresses(msg, "To"), _adresses(msg, "Cc")
    visibles = {x["adresse"] for x in a + cc}
    nos = [f"{x}@{DOMAINE}" for x in ALIAS] + ([compte.lower()] if compte else [])
    recues = [x for x in nos if x in visibles]
    if not recues:
        boite = "a_trier"
    elif recues[0] == (compte or "").lower():
        boite = "nominative"
    else:
        boite = recues[0].split("@")[0]
    try:
        d = email.utils.parsedate_to_datetime(str(msg.get("Date", "")))
        date = (d if d.tzinfo else d.replace(tzinfo=datetime.timezone.utc)).astimezone(BXL).isoformat(timespec="seconds")
    except (TypeError, ValueError, IndexError):
        date = ""
    de = _adresses(msg, "From")
    return {
        "message_id": str(msg.get("Message-ID", "")).strip(), "date": date,
        "de": de[0] if de else {"nom": "", "adresse": ""}, "a": a, "cc": cc, "repondre_a": _adresses(msg, "Reply-To"),
        "objet": str(msg.get("Subject", "")), "texte": texte, "html": html_, "pieces": pieces, "taille": len(brut),
        "adresses_recues": recues, "boite": boite,
        "en_reponse_a": str(msg.get("In-Reply-To", "")).strip(), "references": str(msg.get("References", "")).strip(),
    }


def _nos_message_ids():
    """Message-ID des e-mails envoyés par le QG (courriers.py les gardera à l'envoi, étape 4). Un « De @adsmove.be » se falsifie : on ne s'y fie pas."""
    try:
        ids = {str(c.get("message_id", "")).strip() for c in courriers.tous() if c.get("message_id")}
    except Exception:  # noqa: BLE001
        ids = set()
    for f in (DOSSIER / "brouillons").glob("*.json") if (DOSSIER / "brouillons").exists() else []:  # envois de la messagerie (envoi.py)
        try:
            b = json.loads(f.read_text(encoding="utf8"))
        except (OSError, ValueError):
            continue
        if isinstance(b, dict) and b.get("message_id"):
            ids.add(str(b["message_id"]).strip())
    return ids


# ---------- relève ----------

def _uids(m, critere):
    typ, data = m.uid("SEARCH", None, critere)
    if typ != "OK":
        raise imaplib.IMAP4.error("SEARCH refusé")
    return [int(x) for x in (data[0] or b"").split()]


def trouver_envoyes(m):
    """Nom du dossier « Envoyés » sur le serveur : celui marqué \\Sent (Hostinger : INBOX.Sent, vu le 2026-12-05)."""
    typ, data = m.list()
    for x in data or [] if typ == "OK" else []:
        ligne = x.decode("utf8", "replace") if isinstance(x, bytes) else ""
        mo = re.match(r'\((?P<drap>[^)]*)\) "?[^" ]*"? (?P<nom>.+)$', ligne)
        if mo and "\\sent" in mo.group("drap").lower():
            return mo.group("nom").strip().strip('"')
    return "INBOX.Sent"


def _boite_imap(nom):
    return f'"{nom}"' if " " in nom else nom


def relever(m, compte):
    """La Réception (dossier INBOX)."""
    return _relever_dossier(m, compte, "INBOX", MESSAGES, DOSSIER / "etat.json")


def relever_envoyes(m, compte):
    """Le dossier « Envoyés » (étape 4) : ce que Lucas a envoyé d'ailleurs (webmail, téléphone) et les copies du QG. Lecture seule aussi."""
    return _relever_dossier(m, compte, trouver_envoyes(m), ENVOYES, DOSSIER / "etat_envoyes.json")


def _relever_dossier(m, compte, nom_imap, MESSAGES, fichier_etat):
    typ, data = m.select(_boite_imap(nom_imap), readonly=True)  # EXAMINE : lecture seule
    if typ != "OK":
        raise imaplib.IMAP4.error("EXAMINE refusé")
    rep = m.response("UIDVALIDITY")[1]
    uidvalidity = int((rep[0] or b"0").decode()) if rep and rep[0] else 0
    etat = lire_etat(fichier_etat)
    dernier = int(etat.get("dernier_uid", 0))
    if etat.get("uidvalidity") != uidvalidity:  # Réception renumérotée par le serveur : on repart de zéro
        dernier = 0
        if MESSAGES.exists():
            for f in MESSAGES.iterdir():
                if f.suffix in (".json", ".eml"):
                    f.unlink()
    tous = _uids(m, "ALL")
    non_lus = set(_uids(m, "UNSEEN"))
    nouveaux = [u for u in tous if u > dernier]
    if not dernier:
        nouveaux = nouveaux[-PREMIERE_FOIS:]
    nos_ids = _nos_message_ids()
    recu_le, ajoutes = maintenant(), 0
    for i in range(0, len(nouveaux), PAR_LOT):
        lot = nouveaux[i:i + PAR_LOT]
        typ, data = m.uid("FETCH", ",".join(map(str, lot)), "(RFC822.SIZE)")
        if typ != "OK":
            raise imaplib.IMAP4.error("FETCH refusé")
        tailles = {}
        for x in data:
            ligne = x[0] if isinstance(x, tuple) else (x or b"")
            u, t = re.search(rb"UID (\d+)", ligne), re.search(rb"RFC822\.SIZE (\d+)", ligne)
            if u and t:
                tailles[int(u.group(1))] = int(t.group(1))
        normaux = [u for u in lot if tailles.get(u, 0) <= TAILLE_MAX]
        gros = [u for u in lot if u not in normaux]
        corps = {}
        for groupe, quoi in ((normaux, "BODY.PEEK[]"), (gros, "BODY.PEEK[HEADER]")):
            if not groupe:
                continue
            typ, data = m.uid("FETCH", ",".join(map(str, groupe)), f"(UID {quoi})")
            if typ != "OK":
                raise imaplib.IMAP4.error("FETCH refusé")
            for x in data:
                if isinstance(x, tuple):
                    u = re.search(rb"UID (\d+)", x[0])
                    if u:
                        corps[int(u.group(1))] = x[1]
        for u in lot:
            if u not in corps:
                continue
            fiche = {"uid": u, "recu_le": recu_le, **decouper(corps[u], compte),
                     "lu_sur_serveur": u not in non_lus, "sur_serveur": True}
            fiche["notre_envoi"] = bool(fiche["message_id"]) and fiche["message_id"] in nos_ids
            fiche["depuis"] = fiche["de"]["adresse"]  # pour les envoyés : l'adresse choisie dans « De »
            if u in gros:
                fiche["trop_gros"], fiche["taille"] = True, tailles.get(u, fiche["taille"])
            _ecrire(MESSAGES / f"{u}.eml", corps[u])
            _json(MESSAGES / f"{u}.json", fiche)
            ajoutes += 1
            dernier = max(dernier, u)
        _json(fichier_etat, {"version": 1, "uidvalidity": uidvalidity, "dernier_uid": dernier,
                                      "derniere_releve": recu_le, "nb": len(list(MESSAGES.glob("*.json")))})
    # e-mails déjà gardés : lu ailleurs ? encore sur le serveur ? (rien n'est effacé du Mac)
    presents, maj = set(tous), 0
    if MESSAGES.exists():
        for f in MESSAGES.glob("*.json"):
            try:
                fiche = json.loads(f.read_text(encoding="utf8"))
            except (OSError, ValueError):
                continue
            u = int(fiche.get("uid", 0))
            nouveau = {"lu_sur_serveur": u in presents and u not in non_lus, "sur_serveur": u in presents}
            if any(fiche.get(k) != v for k, v in nouveau.items()):
                fiche.update(nouveau)
                _json(f, fiche)
                maj += 1
    nb = len(list(MESSAGES.glob("*.json"))) if MESSAGES.exists() else 0
    _json(fichier_etat, {"version": 1, "uidvalidity": uidvalidity, "dernier_uid": dernier,
                                  "derniere_releve": maintenant(), "nb": nb})
    return {"nouveaux": ajoutes, "gardes": nb, "mis_a_jour": maj, "non_lus_serveur": len(non_lus)}


def compter_boites():
    c = {}
    for f in MESSAGES.glob("*.json") if MESSAGES.exists() else []:
        try:
            b = json.loads(f.read_text(encoding="utf8")).get("boite", "a_trier")
        except (OSError, ValueError):
            continue
        c[b] = c.get(b, 0) + 1
    return c


MESSAGES_ERREUR = {1: "le serveur de lecture refuse ce mot de passe", 2: "rien dans le trousseau du Mac (boîte ou mot de passe absents)",
                   3: "serveur de lecture injoignable ou coupure pendant la relève", 4: "dossier de test : relève du vrai serveur refusée"}


def relever_tout():
    """Une relève complète (connexion, lecture seule, déconnexion). Rend (code, résultat ou None, nom de l'erreur ou None).
    N'affiche rien : sert au terminal (main) et à la relève automatique du QG (local.py). Aucun contenu dans le retour."""
    if os.environ.get("ADSMOVE_MESSAGERIE") and not os.environ.get("ADSMOVE_IMAP_TEST"):
        return 4, None, None  # jamais de vrais e-mails dans un dossier de test (captures de Sam)
    compte, mdp = identifiants()
    if not compte or not mdp:
        return 2, None, None
    try:
        m = connecter()
    except (OSError, socket.timeout, imaplib.IMAP4.error) as e:
        return 3, None, type(e).__name__
    try:
        try:
            identifier(m, compte, mdp)
        except imaplib.IMAP4.error:
            return 1, None, None
        r = relever(m, compte)
        try:
            e = relever_envoyes(m, compte)
            r["envoyes_nouveaux"], r["envoyes_gardes"] = e["nouveaux"], e["gardes"]
        except (OSError, imaplib.IMAP4.error, ValueError) as e:  # « Envoyés » en panne : la Réception reste relevée
            r["erreur_envoyes"] = type(e).__name__
        return 0, r, None
    except (OSError, imaplib.IMAP4.error, ValueError) as e:
        return 3, None, type(e).__name__
    finally:
        try:
            m.logout()
        except (OSError, imaplib.IMAP4.error):
            pass


def main():
    code, r, err = relever_tout()
    if code:
        print(f"ÉCHEC : {MESSAGES_ERREUR[code]}" + (f" ({err})" if err else "") + "."
              + (" Ce qui était déjà copié est gardé ; la prochaine relève reprend." if code == 3 else ""))
        return code
    print(f"OK : {r['nouveaux']} nouvel(s) e-mail(s) copié(s) sur le Mac, {r['gardes']} gardé(s) en tout, "
          f"{r['mis_a_jour']} mis à jour. Rien marqué lu, rien envoyé, rien dans le dépôt.")
    print(f"  Envoyés : {r['envoyes_gardes']} gardé(s), {r['envoyes_nouveaux']} nouveau(x)." if "envoyes_gardes" in r
          else f"  Envoyés : pas relevés ({r.get('erreur_envoyes')}).")
    for b, n in sorted(compter_boites().items()):
        print(f"  {b:<16} {n}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
