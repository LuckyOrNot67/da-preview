#!/usr/bin/env python3
"""E-mails préparés par les agents, à valider par Lucas dans le QG, puis envoyés depuis son Mac.

Un e-mail = un fichier JSON dans entreprise/prive/courriers/ (dossier ignoré par git : jamais publié, ni dans etat.json ;
seul le QG local du Mac le montre, voir outils/local.py) :
  id, de (alias adsmove), a, objet, corps, agent, etat (a_valider | valide | envoye | refuse), dates, mot (si refusé).

Règles (voir cerveau/regles/regles.md) :
- Un agent dépose toujours un e-mail à l'état « a_valider » (python3 outils/qg.py courrier …). Il ne peut rien envoyer.
- Seul un clic de Lucas dans le QG (decider) passe l'e-mail à « valide ». On y garde une empreinte du texte validé :
  si le texte change ensuite, l'e-mail revient à « a_valider ».
- L'envoi n'a lieu que depuis le Mac de Lucas (outils/local.py), pour un e-mail « valide » dont l'empreinte est bonne.
- Le mot de passe SMTP n'est JAMAIS dans le dépôt : il est lu dans le trousseau macOS (service « adsmove-smtp »).
  L'identifiant d'envoi (la boîte nominative de Lucas) est le champ « compte » du même élément du trousseau, pas dans le dépôt.
  Les deux sont rangés par : python3 outils/essai_mail.py
- Aucune adresse dans les messages d'erreur ni dans les identifiants d'e-mail (ils passent dans le terminal et le journal).
"""
import datetime, hashlib, json, os, re, smtplib, subprocess, threading
from email.message import EmailMessage
from email.utils import formatdate, make_msgid
from pathlib import Path
from zoneinfo import ZoneInfo

RACINE = Path(__file__).resolve().parent.parent
DOSSIER = RACINE / "entreprise" / "prive" / "courriers"
SERVEUR, PORT = "smtp.hostinger.com", 465
SERVICE_TROUSSEAU = os.environ.get("ADSMOVE_TROUSSEAU", "adsmove-smtp")  # autre nom : tests seulement
ETATS = ("a_valider", "valide", "envoye", "refuse")
MOT_DE_PASSE_MANQUANT = "mot de passe pas encore configuré"
_verrou = threading.RLock()
_ID = re.compile(r"^[A-Za-z0-9][\w.-]{0,100}$")
_MAIL = re.compile(r"^[^@\s<>,;]+@[^@\s<>,;]+\.[A-Za-z]{2,}$")


def maintenant():
    return datetime.datetime.now(ZoneInfo("Europe/Brussels")).isoformat(timespec="seconds")


def empreinte(c):
    return hashlib.sha256("\n".join(str(c.get(k, "")) for k in ("de", "a", "objet", "corps")).encode("utf8")).hexdigest()


def _chemin(id):
    if not _ID.match(id or ""):
        raise ValueError(f"identifiant d'e-mail invalide : {id!r}")
    return DOSSIER / f"{id}.json"


def lire(id):
    return json.loads(_chemin(id).read_text(encoding="utf8"))


def ecrire(c):
    DOSSIER.mkdir(parents=True, exist_ok=True)
    _chemin(c["id"]).write_text(json.dumps(c, ensure_ascii=False, indent=1) + "\n", encoding="utf8")


def tous():
    sortie = []
    for f in sorted(DOSSIER.glob("*.json")) if DOSSIER.exists() else []:
        try:
            sortie.append(json.loads(f.read_text(encoding="utf8")))
        except json.JSONDecodeError:
            pass
    return sorted(sortie, key=lambda c: c.get("date", ""))


def deposer(de, a, objet, corps, agent, id=None):
    """Un agent prépare un e-mail : il reste « a_valider » tant que Lucas n'a pas cliqué."""
    if not _MAIL.match(a or ""):
        raise ValueError("adresse du destinataire invalide")
    if not _MAIL.match(de or "") or not de.lower().endswith("@adsmove.be"):
        raise ValueError("« de » doit être une adresse adsmove (ex. info@adsmove.be)")
    if not (objet or "").strip() or not (corps or "").strip():
        raise ValueError("objet et corps ne peuvent pas être vides")
    if not id:
        id = f"{datetime.datetime.now():%Y-%m-%d-%H%M%S}-{os.urandom(3).hex()}"  # sans l'adresse : l'id passe dans le journal
    if _chemin(id).exists():
        raise ValueError(f"l'e-mail {id} existe déjà")
    c = {"id": id, "de": de, "a": a, "objet": objet.strip(), "corps": corps.strip(), "agent": agent,
         "etat": "a_valider", "date": maintenant()}
    ecrire(c)
    return c


def decider(id, decision, mot=""):
    """Décision de Lucas (clic dans le QG) : « valide » ou « refuse » (avec un petit mot)."""
    with _verrou:
        c = lire(id)
        if decision == "valide" and c["etat"] == "a_valider":
            c.update(etat="valide", valide_par="lucas", empreinte=empreinte(c), date_decision=maintenant())
            c.pop("erreur", None), c.pop("mot", None)
        elif decision == "refuse" and c["etat"] in ("a_valider", "valide"):
            c.update(etat="refuse", mot=(mot or "").strip()[:500], date_decision=maintenant())
            for k in ("valide_par", "empreinte", "erreur"):
                c.pop(k, None)
        else:
            return c  # décision sans effet (déjà envoyé, déjà refusé…) : on ne touche à rien
        ecrire(c)
        return c


def compte():
    """Identifiant d'envoi = champ « compte » de l'élément du trousseau ; None s'il n'y est pas."""
    try:
        r = subprocess.run(["security", "find-generic-password", "-s", SERVICE_TROUSSEAU],
                           capture_output=True, text=True, timeout=20)
    except (OSError, subprocess.SubprocessError):
        return None
    m = re.search(r'"acct"<blob>="([^"]*)"', r.stdout) if r.returncode == 0 else None
    return m.group(1).strip() if m and _MAIL.match(m.group(1).strip()) else None


def mot_de_passe():
    """Lu dans le trousseau macOS ; None s'il n'y est pas. Jamais écrit nulle part."""
    try:
        r = subprocess.run(["security", "find-generic-password", "-s", SERVICE_TROUSSEAU, "-w"],
                           capture_output=True, text=True, timeout=20)
    except (OSError, subprocess.SubprocessError):
        return None
    mdp = r.stdout.rstrip("\r\n") if r.returncode == 0 else ""
    # security -w rend le mot de passe en hexadécimal s'il a un accent (é, ç…) : on le redécode (vu par Léo, 2026-12-05)
    if mdp and len(mdp) % 2 == 0 and re.fullmatch(r"[0-9a-fA-F]+", mdp):
        try:
            brut = bytes.fromhex(mdp).decode("utf8")
            if not brut.isascii():
                mdp = brut
        except ValueError:
            pass
    return mdp or None


def _marquer_erreur(c, texte):
    if c.get("erreur") == texte:
        return False
    c["erreur"] = texte
    ecrire(c)
    return True


def envoyer(id):
    """Envoie un e-mail validé par Lucas. Renvoie True si un fichier a changé."""
    with _verrou:
        c = lire(id)
        if c["etat"] != "valide" or c.get("valide_par") != "lucas":
            return False
        if c.get("empreinte") != empreinte(c):  # le texte a changé depuis le clic de Lucas : il doit revalider
            c.update(etat="a_valider", erreur="texte modifié après ta validation : à revalider")
            for k in ("valide_par", "empreinte"):
                c.pop(k, None)
            ecrire(c)
            return True
        test = os.environ.get("ADSMOVE_SMTP_TEST")  # « hote:port » d'un faux serveur, sans mot de passe ni chiffrement
        identifiant = None if test else compte()
        mdp = None
        if not test:
            if not identifiant:
                return _marquer_erreur(c, "adresse d'envoi pas encore rangée dans le trousseau du Mac")
            mdp = mot_de_passe()
            if not mdp:
                return _marquer_erreur(c, MOT_DE_PASSE_MANQUANT)
        import envoi  # plafond du jour partagé avec la messagerie (garde-fou 11) ; ici pour éviter une boucle d'import
        if not envoi.reserver():
            return _marquer_erreur(c, f"plafond du jour atteint ({envoi.plafond()} e-mails) : part demain tout seul")
        m = EmailMessage()
        m["From"], m["To"], m["Subject"] = c["de"], c["a"], c["objet"]
        m["Date"], m["Message-ID"] = formatdate(localtime=True), make_msgid(domain="adsmove.be")
        m.set_content(c["corps"])
        copie = identifiant or os.environ.get("ADSMOVE_COPIE_TEST", "")
        destinataires = [c["a"]] + ([copie] if copie and copie.lower() != c["a"].lower() else [])  # Bcc : pas d'en-tête
        etape = {"donnees": False}  # True dès que l'e-mail est confié au serveur : un échec après ne rend pas la place au plafond

        def confier(s, de_env):
            etape["donnees"] = True
            s.send_message(m, from_addr=de_env, to_addrs=destinataires)
        try:
            if test:
                hote, _, port = test.partition(":")
                with smtplib.SMTP(hote, int(port or 25), timeout=30) as s:
                    confier(s, identifiant or c["de"])
            else:
                with smtplib.SMTP_SSL(SERVEUR, PORT, timeout=30) as s:
                    s.login(identifiant, mdp)
                    confier(s, identifiant)
        except smtplib.SMTPAuthenticationError:
            envoi.liberer()
            return _marquer_erreur(c, "le serveur refuse l'identifiant ou le mot de passe")
        except (smtplib.SMTPSenderRefused, smtplib.SMTPRecipientsRefused) as e:
            envoi.liberer()
            return _marquer_erreur(c, f"envoi impossible ({type(e).__name__})")
        except Exception as e:  # noqa: BLE001
            if not etape["donnees"]:  # serveur injoignable, coupure avant l'envoi : sûrement pas parti (sinon la relance toutes les 20 s mangerait le plafond)
                envoi.liberer()
            return _marquer_erreur(c, f"envoi impossible ({type(e).__name__})")
        c.update(etat="envoye", date_envoi=maintenant(), message_id=m["Message-ID"])  # Message-ID : reconnaître notre copie à la relève
        c.pop("erreur", None)
        ecrire(c)
        return True


def envoyer_en_attente():
    """Envoie tous les e-mails validés qui n'ont pas encore parti. Renvoie True si quelque chose a changé."""
    change = False
    for c in tous():
        if c.get("etat") == "valide":
            change = envoyer(c["id"]) or change
    return change
