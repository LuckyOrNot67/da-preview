#!/usr/bin/env python3
"""Messagerie du QG, étape 4 : écrire, répondre dans le fil, envoyer au clic de Lucas, copie dans « Envoyés ».
Plan : livrables/technique/2026-12-05-messagerie/plan.md (garde-fous 1, 6, 8, 9, 10, 11). Note : livrables/technique/2026-12-05-messagerie/envoi.md.

Utilisé seulement par outils/local.py (routes /api/messagerie/…, protégées par Host + Origin + jeton) : rien ne part sans
le clic de Lucas sur « Envoyer » dans le QG du Mac.

Brouillons : releve.DOSSIER / "brouillons" / <id>.json (dossier privé ignoré par git, 600). Un brouillon :
  id ("b-" + 16 hex), etat ("brouillon" | "envoi" | "envoye"), de, a, cc (tels que tapés), objet, texte,
  reponse_a (uid de l'e-mail reçu auquel on répond, ou null), en_reponse_a, references (fil, fixés par le serveur),
  auteur ("lucas", ou un agent à l'étape 3), cree_le, modifie_le, erreur (phrase courte, ou absent),
  message_id, date_envoi, copie_envoyes (bool : copie posée dans « Envoyés » du serveur).
Envoi :
- « De » = une de nos adresses (4 alias + la boîte nominative du trousseau). Connexion d'envoi = la boîte nominative (comme courriers.py,
  prouvé le 2026-12-05 avec contact@) ; l'en-tête From = l'adresse choisie.
- Un seul envoi par brouillon : l'état passe à « envoi » avant de parler au serveur ; un 2e clic reçoit « déjà en cours / déjà envoyé ».
- Aucune limite par jour (décision de Lucas, 2026-12-05 : l'ancien plafond de 20 est retiré). Chaque e-mail part seulement au clic de Lucas.
  « envoyes_aujourdhui » = simple compte affiché (brouillons envoyés + e-mails de courriers.py partis aujourd'hui), jamais un frein.
- Interrupteur (garde-fou 8) : reglages.json "envoi": false = plus aucun envoi.
- Après l'envoi : copie dans « Envoyés » du serveur (IMAP APPEND, marquée lue) ; la porte d'envoi ne la fait pas elle-même.
- Échec : le brouillon reste (rien n'est perdu), avec « erreur » à afficher en rouge. Jamais de contenu dans le journal ni le terminal.
Tests : ADSMOVE_SMTP_TEST=localhost:port (faux serveur, sans chiffrement ni mot de passe) + ADSMOVE_IMAP_TEST (copie dans Envoyés).
Avec un dossier de test (ADSMOVE_MESSAGERIE) sans ADSMOVE_SMTP_TEST : envoi réel refusé.
"""
import datetime, email.policy, email.utils, imaplib, json, os, re, secrets, smtplib, socket, sys, threading, time
from email.message import EmailMessage
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import courriers  # noqa: E402  (trousseau, adresse valide)
import releve  # noqa: E402  (dossier privé, écriture 600, connexion IMAP)

BROUILLONS = releve.DOSSIER / "brouillons"
REGLAGES = releve.DOSSIER / "reglages.json"
MAX_DESTINATAIRES = 10
MAX_TEXTE = 100_000
MAX_OBJET = 300
_ID = re.compile(r"^b-[0-9a-f]{16}$")
_fichiers = threading.RLock()  # lecture/écriture des brouillons
_envoi = threading.Lock()      # un seul envoi à la fois
_en_cours = set()              # brouillons en train de partir (en mémoire : après un arrêt du QG, « envoi » = interrompu)


SIGNER = None  # redaction.py y met signer(texte, de) → (texte signé, HTML avec la signature fixe, images) ou None
LIST_UNSUBSCRIBE = f"<mailto:contact@{releve.DOMAINE}?subject=desinscription>"  # prospection (contrat 2026-12-06 §7)
NOM_EXPEDITEUR = "adsmove"  # le nom affiché dans la boîte de la personne (comme « SHEIN », « Zalando »), décision de Lucas


class Refus(Exception):
    """Refus à montrer à Lucas : code HTTP + phrase courte (sans contenu d'e-mail)."""
    def __init__(self, code, texte):
        super().__init__(texte)
        self.code, self.texte = code, texte


def maintenant():
    return releve.maintenant()


def _lire_json(chemin):
    try:
        x = json.loads(chemin.read_text(encoding="utf8"))
        return x if isinstance(x, dict) else {}
    except (OSError, ValueError):
        return {}


def reglages():
    return _lire_json(REGLAGES)


def envoi_actif():
    return reglages().get("envoi", True) is not False


# ---------- mode test ----------

def _test_smtp():
    t = os.environ.get("ADSMOVE_SMTP_TEST")
    if t and t.partition(":")[0] not in ("localhost", "127.0.0.1", "::1"):
        raise Refus(500, "ADSMOVE_SMTP_TEST réservé à localhost")
    return t


def identifiants():
    """(boîte nominative, mot de passe). En test : ceux du faux serveur, jamais le vrai mot de passe."""
    if _test_smtp():
        return os.environ.get("ADSMOVE_IMAP_TEST_COMPTE") or "lucas@adsmove.be", None
    return courriers.compte(), courriers.mot_de_passe()


def nominative():
    return (os.environ.get("ADSMOVE_IMAP_TEST_COMPTE") if os.environ.get("ADSMOVE_IMAP_TEST") or _test_smtp() else courriers.compte()) or None


def adresses_de():
    """Les adresses qu'on peut choisir dans « De » : les 4 alias, puis la boîte nominative si elle est dans le trousseau."""
    r = [{"adresse": f"{a}@{releve.DOMAINE}", "boite": a} for a in releve.ALIAS]
    n = nominative()
    if n:
        r.append({"adresse": n.lower(), "boite": "nominative"})
    return r


# ---------- compte du jour (affichage seulement, aucune limite) ----------

def _aujourdhui():
    return datetime.datetime.now(releve.BXL).date().isoformat()


def envoyes_aujourdhui():
    """Nombre d'e-mails partis aujourd'hui depuis le QG (messagerie + e-mails validés de courriers.py). Pour l'affichage seulement."""
    jour = _aujourdhui()
    n = sum(1 for b in tous() if b["etat"] == "envoye" and str(b.get("date_envoi") or "")[:10] == jour)
    return n + sum(1 for c in courriers.tous() if c.get("etat") == "envoye" and str(c.get("date_envoi") or "")[:10] == jour)


# ---------- brouillons ----------

def _chemin(id):
    if not _ID.match(str(id or "")):
        raise Refus(404, "brouillon inconnu")
    return BROUILLONS / f"{id}.json"


def lire(id):
    with _fichiers:
        b = _lire_json(_chemin(id))
        if b.get("id") != id:
            raise Refus(404, "brouillon inconnu")
        if b.get("etat") == "envoi" and id not in _en_cours:  # le QG s'est arrêté pendant l'envoi : on ne renvoie jamais tout seul
            b.update(etat="brouillon", erreur="envoi interrompu, peut-être parti : vérifie dans Envoyés avant de renvoyer")
            _ecrire(b)
        return b


def _ecrire(b):
    releve._json(_chemin(b["id"]), b)


def _texte(v, maxi):
    if v is None:
        return ""
    if not isinstance(v, str):
        raise Refus(400, "champ illisible")
    if len(v) > maxi:
        raise Refus(413, "texte trop long")
    return v


def _champs(x):
    """Champs modifiables par la page (tolérant : un brouillon garde ce que Lucas tape, même incomplet)."""
    r = {}
    for k, maxi in (("de", 200), ("a", 2000), ("cc", 2000), ("objet", MAX_OBJET), ("texte", MAX_TEXTE)):
        if k in x:
            r[k] = _texte(x[k], maxi)
    return r


def _une_ligne(v):
    """En-tête repris d'un e-mail reçu (objet, Message-ID, References) : retours à la ligne et tabulations → un espace.
    Un e-mail piégé peut en cacher un (codé) ; Python refuserait alors l'en-tête et l'envoi finirait en erreur 500."""
    return re.sub(r"[\r\n\t\x00\x0b\x0c\x1c-\x1e\x85  ]+", " ", str(v or "")).strip()


def creer(x, auteur="lucas", desinscription=None):
    """Nouveau brouillon. Avec "reponse_a": uid d'un e-mail reçu → réponse dans le même fil, champs pré-remplis.
    desinscription (prospection) : posée AVANT la première écriture, pour qu'aucune ancienne route ne voie ce brouillon sans elle (Léo)."""
    b = {"id": f"b-{secrets.token_hex(8)}", "etat": "brouillon", "de": f"contact@{releve.DOMAINE}", "a": "", "cc": "", "objet": "",
         "texte": "", "reponse_a": None, "en_reponse_a": "", "references": "", "auteur": auteur, "cree_le": maintenant()}
    uid = x.get("reponse_a")
    if uid is not None:
        if type(uid) is not int:
            raise Refus(400, "reponse_a : numéro d'e-mail")
        f = _lire_json(releve.MESSAGES / f"{uid}.json")
        if f.get("uid") != uid:
            raise Refus(404, "e-mail inconnu")
        n = (nominative() or "").lower()
        de = next((a for a in (f.get("adresses_recues") or []) if a in {d["adresse"] for d in adresses_de()}), None)
        rep = (f.get("repondre_a") or [None])[0] or f.get("de") or {}
        objet = _une_ligne(f.get("objet"))
        mid = _une_ligne(f.get("message_id"))
        b.update(reponse_a=uid, de=de or (n if f.get("boite") == "nominative" and n else b["de"]), a=str(rep.get("adresse") or ""),
                 objet=objet if re.match(r"(?i)^\s*(re|réf)\s*:", objet) else f"Re: {objet}".strip(),
                 en_reponse_a=mid, references=" ".join(x for x in (_une_ligne(f.get("references")), mid) if x)[-4000:])
    b.update(_champs(x))
    if desinscription:
        b["desinscription"] = str(desinscription)
    b["modifie_le"] = maintenant()
    with _fichiers:
        _ecrire(b)
    return b


def poser_desinscription(id, phrase):
    """Prospection (contrat 2026-12-06 §7) : le brouillon d'un e-mail de prospection porte la phrase de désinscription, ajoutée à l'envoi
    avant la signature (jamais dans le texte modifiable), avec l'en-tête List-Unsubscribe. Il ne part plus que par la rédaction (contrôle)."""
    with _fichiers:
        b = lire(id)
        if b["etat"] != "brouillon":
            raise Refus(409, "déjà envoyé" if b["etat"] == "envoye" else "envoi en cours")
        b["desinscription"] = str(phrase)
        _ecrire(b)
        return b


def modifier(id, x):
    with _fichiers:
        b = lire(id)
        if b.get("desinscription"):
            raise Refus(409, "e-mail de prospection : modifie-le dans E-mails")
        if b["etat"] != "brouillon":
            raise Refus(409, "déjà envoyé" if b["etat"] == "envoye" else "envoi en cours")
        b.update(_champs(x), modifie_le=maintenant())
        _ecrire(b)
        return b


def supprimer(id):
    with _fichiers:
        b = lire(id)
        if b["etat"] != "brouillon":  # un envoyé reste : il reconnaît nos copies (Message-ID)
            raise Refus(409, "déjà envoyé" if b["etat"] == "envoye" else "envoi en cours")
        _chemin(id).unlink(missing_ok=True)


def tous():
    with _fichiers:
        r = []
        for f in BROUILLONS.glob("b-*.json") if BROUILLONS.exists() else []:
            try:
                r.append(lire(f.stem))
            except Refus:
                pass
    return sorted(r, key=lambda b: str(b.get("modifie_le") or ""), reverse=True)


# ---------- envoi ----------

def _destinataires(v):
    """« a » ou « cc » tel que tapé → adresses. Refus si une adresse est mal écrite."""
    morceaux = [m.strip() for m in re.split(r"[,;\n]+", v or "") if m.strip()]
    r = []
    for m in morceaux:
        nom, adr = email.utils.parseaddr(m)
        adr = adr.strip().lower()
        if not courriers._MAIL.match(adr) or not adr.isascii():
            raise Refus(422, "adresse mal écrite : vérifie « À » et « Cc »")
        if adr not in r:
            r.append(adr)
    return r


def construire_message(b):
    """L'e-mail prêt à partir, ou Refus(422) si un champ ne va pas."""
    de = (b.get("de") or "").strip().lower()
    if de not in {d["adresse"] for d in adresses_de()}:
        raise Refus(422, "« De » doit être une de nos adresses")
    a, cc = _destinataires(b.get("a")), _destinataires(b.get("cc"))
    cc = [x for x in cc if x not in a]
    if not a:
        raise Refus(422, "il manque le destinataire (« À »)")
    if len(a) + len(cc) > MAX_DESTINATAIRES:
        raise Refus(422, f"{MAX_DESTINATAIRES} destinataires au plus")
    objet = re.sub(r"[\r\n\t]+", " ", b.get("objet") or "").strip()
    if not objet:
        raise Refus(422, "il manque l'objet")
    if not (b.get("texte") or "").strip():
        raise Refus(422, "le message est vide")
    m = EmailMessage(policy=email.policy.SMTP)
    m["From"], m["To"] = email.utils.formataddr((NOM_EXPEDITEUR, de)), ", ".join(a)
    if cc:
        m["Cc"] = ", ".join(cc)
    m["Subject"], m["Date"] = objet, email.utils.formatdate(localtime=True)
    m["Message-ID"] = email.utils.make_msgid(domain=releve.DOMAINE)
    irt = _une_ligne(b.get("en_reponse_a"))  # aussi les brouillons gardés avant ce nettoyage
    if irt:
        m["In-Reply-To"] = irt
        m["References"] = _une_ligne(b.get("references")) or irt
    phrase = str(b.get("desinscription") or "").strip()
    texte = b["texte"]
    if phrase:  # prospection : phrase de désinscription une seule fois, juste avant la signature, + List-Unsubscribe
        texte = texte.replace(phrase, "").rstrip()
        m["List-Unsubscribe"] = LIST_UNSUBSCRIBE
    if SIGNER:  # la signature est fixe : toujours ajoutée ici, jamais dans le texte modifiable
        r = SIGNER(texte, de, phrase) if phrase else SIGNER(texte, de)
        if not r:
            raise Refus(422, "il manque ton nom pour signer depuis cette adresse (Réglages → Signature)")
        m.set_content(r[0])
        m.add_alternative(r[1], subtype="html")
        h = m.get_body(("html",))
        for cid, png in r[2]:  # logo et icônes DANS l'e-mail : nets et visibles tout de suite (pas de chargement depuis le site)
            h.add_related(png, maintype="image", subtype="png", cid=f"<{cid}>", filename=cid.split("@")[0], disposition="inline")
    else:
        m.set_content(texte + (f"\n\n{phrase}" if phrase else ""))
    return m, de, a + cc


def _smtp(m, destinataires):
    """Rend (ok, erreur, sur_pas_parti, alerte). sur_pas_parti = l'e-mail n'est sûrement pas parti (on peut le renvoyer sans doublon)."""
    test = _test_smtp()
    identifiant, mdp = identifiants()
    if not identifiant or (not test and not mdp):
        return False, "rien dans le trousseau du Mac (boîte ou mot de passe absents)", True, False
    try:
        if test:
            hote, _, port = test.partition(":")
            s = smtplib.SMTP(hote, int(port or 25), timeout=30)
        else:
            s = smtplib.SMTP_SSL(courriers.SERVEUR, courriers.PORT, timeout=30)
    except (OSError, smtplib.SMTPException):
        return False, "serveur d'envoi injoignable : réessaie dans un moment", True, False
    try:
        if not test:
            try:
                s.login(identifiant, mdp)
            except smtplib.SMTPAuthenticationError:
                return False, "le serveur d'envoi refuse le mot de passe", True, True
        try:
            s.send_message(m, from_addr=identifiant, to_addrs=destinataires)
        except smtplib.SMTPSenderRefused:
            return False, "Hostinger refuse d'envoyer depuis cette adresse : choisis-en une autre dans « De »", True, True
        except smtplib.SMTPRecipientsRefused:
            return False, "le serveur refuse l'adresse du destinataire", True, False
        except smtplib.SMTPDataError as e:
            return False, f"le serveur refuse cet e-mail (code {e.smtp_code})", True, True
        except (OSError, smtplib.SMTPException):  # coupure pendant l'envoi : on ne sait pas s'il est parti
            return False, "peut-être parti (pas confirmé par le serveur) : vérifie dans Envoyés avant de renvoyer", False, True
        return True, None, False, False
    finally:
        try:
            s.quit()
        except (OSError, smtplib.SMTPException):
            pass


def copier_dans_envoyes(brut):
    """Copie de l'e-mail parti dans « Envoyés » du serveur (marquée lue). Seule écriture faite sur la boîte. Rend True si posée."""
    if _test_smtp() and not os.environ.get("ADSMOVE_IMAP_TEST"):
        return False  # test sans faux serveur de lecture : jamais la vraie boîte
    compte, mdp = releve.identifiants()
    if not compte or not mdp:
        return False
    try:
        m = releve.connecter()
    except (OSError, imaplib.IMAP4.error):
        return False
    try:
        releve.identifier(m, compte, mdp)
        typ, _ = m.append(releve._boite_imap(releve.trouver_envoyes(m)), r"(\Seen)", imaplib.Time2Internaldate(time.time()), brut)
        return typ == "OK"
    except (OSError, imaplib.IMAP4.error, ValueError):
        return False
    finally:
        try:
            m.logout()
        except (OSError, imaplib.IMAP4.error):
            pass


def envoyer(id, x, controle=None):
    """Clic de Lucas sur « Envoyer » : enregistre ce qu'il voit, puis envoie UNE fois. Rend (brouillon, alerte).
    Lève Refus (409 déjà en cours/envoyé, 422 champ, 423 envoi coupé) ; un échec du serveur rend le brouillon avec « erreur ».
    controle : fonction appelée par la rédaction (prospection) ; un e-mail de prospection ne part jamais sans elle."""
    if os.environ.get("ADSMOVE_MESSAGERIE") and not os.environ.get("ADSMOVE_SMTP_TEST"):
        raise Refus(423, "dossier de test : envoi réel refusé")
    with _fichiers:
        b = lire(id)
        if b.get("desinscription") and controle is None:
            raise Refus(409, "e-mail de prospection : envoie-le depuis E-mails")
        if b["etat"] != "brouillon":
            raise Refus(409, "déjà envoyé" if b["etat"] == "envoye" else "envoi déjà en cours")
        if controle is not None:
            controle()  # prospection : relu ici, sous le verrou d'envoi, juste avant de partir (lève un refus : rien ne part)
        b.update(_champs(x), modifie_le=maintenant())
        b.pop("erreur", None)

        def refuser(r):
            b["erreur"] = r.texte
            _ecrire(b)
            raise r
        if not envoi_actif():
            refuser(Refus(423, "envoi coupé (interrupteur)"))
        try:
            m, de, dest = construire_message(b)
        except Refus as r:
            refuser(r)
        b.update(etat="envoi", message_id=m["Message-ID"], de=de)
        _ecrire(b)
        _en_cours.add(id)
    copie = False
    try:
        with _envoi:
            ok, erreur, pas_parti, alerte = _smtp(m, dest)
            if ok:
                try:  # l'e-mail est parti : une erreur ici ne touche que le rangement, jamais l'état « envoyé »
                    copie = copier_dans_envoyes(m.as_bytes())
                except Exception:  # noqa: BLE001
                    copie = False
    except Exception:  # noqa: BLE001  (jamais un brouillon bloqué en « envoi »)
        ok, erreur, copie, alerte, pas_parti = False, "peut-être parti (pas confirmé) : vérifie dans Envoyés avant de renvoyer", False, True, False
    with _fichiers:
        _en_cours.discard(id)
        if ok:
            b.update(etat="envoye", date_envoi=maintenant(), copie_envoyes=copie)
            if not copie:
                b["erreur"] = "parti, mais pas copié dans Envoyés"  # l'e-mail est parti : seul le rangement a raté
                alerte = True
        else:
            b.update(etat="brouillon", erreur=erreur)
            if pas_parti:
                b.pop("message_id", None)
        _ecrire(b)
    return b, alerte


def envoyes():
    """« Envoyés » : la copie du dossier du serveur (relève), + les envois du QG pas encore vus dans cette copie (ou pas copiés)."""
    vus, r = set(), []
    for f in releve.ENVOYES.glob("*.json") if releve.ENVOYES.exists() else []:
        x = _lire_json(f)
        if not isinstance(x.get("uid"), int):
            continue
        vus.add(str(x.get("message_id") or "").strip())
        r.append({"source": "serveur", "uid": x["uid"], "id": None, "date": x.get("date"), "de": (x.get("de") or {}).get("adresse", ""),
                  "a": [y.get("adresse") for y in x.get("a") or []], "objet": x.get("objet"), "apercu": str(x.get("texte") or "")[:140],
                  "nb_pieces": len(x.get("pieces") or []), "notre_envoi": bool(x.get("notre_envoi")), "erreur": None})
    for b in tous():
        if b["etat"] != "envoye" or str(b.get("message_id") or "").strip() in vus:
            continue
        r.append({"source": "qg", "uid": None, "id": b["id"], "date": b.get("date_envoi"), "de": b.get("de"),
                  "a": [y for y in re.split(r"[,;\n]+\s*", b.get("a") or "") if y], "objet": b.get("objet"),
                  "apercu": str(b.get("texte") or "")[:140], "nb_pieces": 0, "notre_envoi": True, "erreur": b.get("erreur")})
    r.sort(key=lambda m: str(m["date"] or ""), reverse=True)
    return r


def fiche_envoye(uid):
    x = _lire_json(releve.ENVOYES / f"{uid}.json")
    if x.get("uid") != uid:
        return None
    x.pop("html", None)  # texte seulement : le HTML d'un e-mail n'est jamais injecté dans le QG
    return x


def repondus():
    """uid des e-mails reçus auxquels on a répondu depuis le QG."""
    return {b["reponse_a"] for b in tous() if b["etat"] == "envoye" and type(b.get("reponse_a")) is int}
