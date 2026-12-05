#!/usr/bin/env python3
"""Essai de LECTURE de la boîte Hostinger (décision Axel + Léo, 2026-12-05). Lancé par Malo, pas par Lucas :
    python3 outils/essai_lecture.py

But : prouver que le QG peut lire la boîte (porte « lecture », IMAP) avec le mot de passe déjà rangé
dans le trousseau du Mac (service « adsmove-smtp », le même que pour l'envoi).

Strictement en lecture seule :
- une seule question au serveur : STATUS de la Réception (nombre d'e-mails, nombre de non lus) ;
- aucun e-mail ouvert (pas de SELECT, pas de FETCH : rien ne passe « lu ») ;
- rien envoyé, rien écrit (ni dépôt, ni journal, ni état publié) ;
- jamais d'adresse ni de mot de passe affichés : seulement les deux nombres, ou la raison de l'échec.
Code de sortie : 0 = lu ; 1 = mot de passe refusé ; 2 = rien dans le trousseau ; 3 = serveur injoignable ou réponse inattendue.
Test : ADSMOVE_IMAP_TEST=localhost:port (faux serveur IMAP sans chiffrement ; tout autre hôte est refusé).

Option « en-têtes » (décision Axel + Léo, 2026-12-05) : python3 outils/essai_lecture.py --en-tetes
But : savoir si on peut trier par adresse (contact@, info.annonceur@…) alors que tout arrive dans une seule boîte.
- Réception ouverte en lecture seule (EXAMINE) ; on ne lit que les en-têtes À, Cc, Delivered-To, X-Original-To
  des 20 derniers e-mails, et du champ « De » seulement « est-ce une adresse @adsmove.be ? » (pour reconnaître
  la copie cachée de nos propres envois). BODY.PEEK : rien ne passe « lu ».
- On n'affiche que des nombres par adresse : jamais d'expéditeur, d'objet, de contenu, ni l'adresse nominative.
"""
import imaplib, os, re, socket, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import courriers  # noqa: E402  (lecture du trousseau : compte() et mot_de_passe())

SERVEUR, PORT = "imap.hostinger.com", 993
ALIAS = ("contact", "info.annonceur", "info.conducteur", "partenaires")  # créés le 2026-12-05 (cerveau/projets/email.md)
DOMAINE = "adsmove.be"
EN_TETES = ("TO", "CC", "DELIVERED-TO", "X-ORIGINAL-TO")
NB = 20


def connecter():
    test = os.environ.get("ADSMOVE_IMAP_TEST")
    if test:
        hote, _, port = test.partition(":")
        if hote not in ("localhost", "127.0.0.1", "::1"):  # connexion non chiffrée : jamais vers un vrai serveur
            raise OSError("ADSMOVE_IMAP_TEST réservé à localhost")
        return imaplib.IMAP4(hote, int(port or 143), timeout=30)
    return imaplib.IMAP4_SSL(SERVEUR, PORT, timeout=30)


def identifier(m, compte, mdp):
    """LOGIN classique ; mot de passe accentué (imaplib n'envoie que de l'ASCII) : AUTHENTICATE PLAIN en UTF-8."""
    if (compte + mdp).isascii():
        m.login(compte, mdp)
    else:
        m.authenticate("PLAIN", lambda _: b"\0" + compte.encode("utf8") + b"\0" + mdp.encode("utf8"))


def trier(m, compte):
    """Compte, pour les NB derniers e-mails, où chaque adresse adsmove apparaît. Rien d'autre ne sort."""
    import email.parser, email.utils
    typ, data = m.select("INBOX", readonly=True)  # EXAMINE : lecture seule
    if typ != "OK":
        raise imaplib.IMAP4.error("EXAMINE refusé")
    total = int((data[0] or b"0").decode() or 0)
    if not total:
        print("OK : Réception vide, rien à trier.")
        return 0
    debut = max(1, total - NB + 1)
    champs = " ".join(EN_TETES + ("FROM",))
    typ, data = m.fetch(f"{debut}:{total}", f"(BODY.PEEK[HEADER.FIELDS ({champs})])")
    if typ != "OK":
        raise imaplib.IMAP4.error("FETCH refusé")
    noms = {f"{a}@{DOMAINE}": a + "@" for a in ALIAS}
    noms[compte.lower()] = "boîte à ton nom"
    par_adresse = {v: {"lus": 0, "visible": 0, "cache": 0} for v in noms.values()}
    sans_trace, nos_copies, vus = 0, 0, 0
    for morceau in data:
        if not isinstance(morceau, tuple):
            continue
        vus += 1
        h = email.parser.BytesHeaderParser().parsebytes(morceau[1])
        visibles = {a.lower() for _, a in email.utils.getaddresses(h.get_all("To", []) + h.get_all("Cc", []))}
        livres = {a.lower() for _, a in email.utils.getaddresses(h.get_all("Delivered-To", []) + h.get_all("X-Original-To", []))}
        de = {a.lower() for _, a in email.utils.getaddresses(h.get_all("From", []))}
        nous = {a for a in visibles | livres if a in noms}
        if any(a.endswith("@" + DOMAINE) for a in de) and not (visibles & set(noms)):
            nos_copies += 1  # envoyé par nous vers quelqu'un d'autre : la boîte n'a reçu qu'une copie cachée
            continue
        if not nous:
            sans_trace += 1
            continue
        for a in nous:
            c = par_adresse[noms[a]]
            c["lus"] += 1
            c["visible" if a in visibles else "cache"] += 1
    print(f"OK : {vus} derniers e-mails regardés (en-têtes seulement, rien ouvert, rien marqué lu, rien écrit).")
    for nom, c in par_adresse.items():
        detail = f" (dans À/Cc : {c['visible']}, seulement dans l'adresse de livraison : {c['cache']})" if c["lus"] else ""
        print(f"  {nom:<22} {c['lus']} e-mail(s){detail}")
    print(f"  copies cachées de nos envois : {nos_copies}")
    print(f"  aucune de nos adresses trouvée : {sans_trace}")
    return 0


def main():
    compte, mdp = courriers.compte(), courriers.mot_de_passe()
    if not compte or not mdp:
        print("ÉCHEC : rien dans le trousseau du Mac (boîte ou mot de passe absents).")
        return 2
    try:
        m = connecter()
    except (OSError, socket.timeout, imaplib.IMAP4.error) as e:
        print(f"ÉCHEC : serveur de lecture injoignable ({type(e).__name__}).")
        return 3
    try:
        try:
            identifier(m, compte, mdp)
        except imaplib.IMAP4.error:
            print("ÉCHEC : le serveur de lecture refuse ce mot de passe.")
            return 1
        if "--en-tetes" in sys.argv[1:]:
            return trier(m, compte)
        typ, data = m.status("INBOX", "(MESSAGES UNSEEN)")
        texte = (data[0] or b"").decode("utf8", "replace") if typ == "OK" and data else ""
        total, non_lus = re.search(r"MESSAGES (\d+)", texte), re.search(r"UNSEEN (\d+)", texte)
        if not total:
            print(f"ÉCHEC : réponse inattendue du serveur ({typ}).")
            return 3
        print(f"OK : Réception lue : {total.group(1)} e-mail(s), dont {non_lus.group(1) if non_lus else '?'} non lu(s). "
              "Aucun e-mail ouvert, rien envoyé, rien écrit.")
        return 0
    except (OSError, imaplib.IMAP4.error) as e:
        print(f"ÉCHEC : coupure pendant la lecture ({type(e).__name__}).")
        return 3
    finally:
        try:
            m.logout()
        except (OSError, imaplib.IMAP4.error):
            pass


if __name__ == "__main__":
    sys.exit(main())
