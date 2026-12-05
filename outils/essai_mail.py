#!/usr/bin/env python3
"""Prépare l'e-mail d'essai depuis contact@ (décision de Lucas, 2026-12-05). Lancé UNE fois par Lucas sur son Mac :
    python3 outils/essai_mail.py

1. Demande sa boîte adsmove à son nom (identifiant de connexion) et son mot de passe (saisi sans affichage).
2. Vérifie le mot de passe auprès du serveur d'envoi Hostinger (connexion seulement : rien n'est envoyé).
3. Range les deux dans le trousseau du Mac (service « adsmove-smtp » ; adresse = champ « compte »). Rien dans le dépôt.
4. Demande l'adresse où recevoir l'essai et prépare UN e-mail de contact@ vers elle, dans entreprise/prive/courriers/
   (ignoré par git). Il attend le clic de Lucas dans l'onglet E-mails du QG : rien ne part sans lui.
5. Si le QG local ne tourne pas, le lance (bash lancer.sh). S'il tourne, il prend le nouveau code tout seul.

Jamais d'adresse ni de mot de passe affichés dans le journal, l'état publié ou un message d'erreur.
Tests : ADSMOVE_TROUSSEAU=<autre service> et ADSMOVE_SMTP_TEST=hote:port (faux serveur, la vérification du mot de passe est sautée).
"""
import getpass, os, smtplib, socket, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import courriers  # noqa: E402

RACINE = Path(__file__).resolve().parent.parent
DE = "contact@adsmove.be"
ID_ESSAI = "essai-contact"
OBJET = "Essai d'envoi adsmove"
CORPS = ("Bonjour,\n\n"
         "Ceci est un e-mail d'essai envoyé depuis le QG adsmove, avec l'adresse contact@adsmove.be.\n\n"
         "Il n'y a rien à faire.\n\n"
         "adsmove")


def demander(texte, defaut=None):
    while True:
        v = input(texte).strip().lower() or (defaut or "")
        if courriers._MAIL.match(v):
            return v
        print("  Ce n'est pas une adresse e-mail complète (exemple : nom@domaine.be). Recommence.")


def verifier(compte, mdp):
    """True : le serveur accepte ; False : il refuse ; None : serveur injoignable (on range quand même)."""
    if os.environ.get("ADSMOVE_SMTP_TEST"):
        return True
    try:
        with smtplib.SMTP_SSL(courriers.SERVEUR, courriers.PORT, timeout=30) as s:
            s.login(compte, mdp)
        return True
    except smtplib.SMTPAuthenticationError:
        return False
    except (OSError, smtplib.SMTPException):
        return None


def ranger(compte, mdp):
    subprocess.run(["security", "delete-generic-password", "-s", courriers.SERVICE_TROUSSEAU],
                   capture_output=True, timeout=20)  # un seul élément : l'ancien (s'il existe) est remplacé
    try:  # mot de passe par l'entrée, jamais en argument. start_new_session : sans ça, dans un vrai terminal, security lit
        # le terminal (/dev/tty) au lieu de l'entrée, redemande le mot de passe en silence et bloque (vu par Léo, 2026-12-05)
        r = subprocess.run(["security", "add-generic-password", "-U", "-s", courriers.SERVICE_TROUSSEAU, "-a", compte,
                            "-l", "adsmove : envoi des e-mails", "-w"],
                           input=f"{mdp}\n{mdp}\n", capture_output=True, text=True, timeout=20, start_new_session=True)
    except (OSError, subprocess.SubprocessError):
        return False
    return r.returncode == 0 and courriers.mot_de_passe() == mdp and courriers.compte() == compte


def qg_tourne():
    try:
        with socket.create_connection(("127.0.0.1", int(os.environ.get("PORT", "4400"))), timeout=2):
            return True
    except OSError:
        return False


def main():
    if sys.platform != "darwin" and not os.environ.get("ADSMOVE_SMTP_TEST"):
        sys.exit("À lancer sur le Mac (le mot de passe va dans son trousseau).")
    print("\nE-mail d'essai adsmove : rien ne part sans ton clic dans le QG.\n")
    deja = courriers.compte()
    if deja and courriers.mot_de_passe() and input("Ta boîte et ton mot de passe sont déjà rangés. Les changer ? (o/N) ").strip().lower() != "o":
        compte = deja
    else:
        compte = demander("Ta boîte adsmove à ton nom (celle qui a un mot de passe) : ")
        for essai in range(3):
            mdp = getpass.getpass("Son mot de passe (rien ne s'affiche quand tu tapes, c'est normal) : ")
            if not mdp:
                continue
            ok = verifier(compte, mdp)
            if ok is False:
                if essai < 2:
                    print("  Hostinger refuse ce mot de passe pour cette boîte. Réessaie.")
                continue
            if ok is None:
                print("  Je n'arrive pas à joindre Hostinger pour vérifier (internet ?). Je le range quand même.")
            if not ranger(compte, mdp):
                sys.exit("Je n'ai pas pu le ranger dans le trousseau du Mac. Copie-moi ce qui s'affiche dans le QG.")
            print("  Rangé dans le trousseau du Mac.")
            break
        else:
            sys.exit("Mot de passe refusé 3 fois : rien n'est rangé. Vérifie-le dans Hostinger, puis relance la même commande.")
    try:
        c = courriers.lire(ID_ESSAI)
    except (OSError, ValueError):
        c = None
    if c and c.get("etat") in ("a_valider", "valide"):
        print("\nL'e-mail d'essai est déjà prêt : il attend ton clic dans l'onglet E-mails du QG.")
    else:
        if c:  # déjà envoyé ou refusé : on en refait un seul, le nouveau remplace l'ancien
            (courriers.DOSSIER / f"{ID_ESSAI}.json").unlink()
        a = demander("\nAdresse où recevoir l'essai (Entrée = ta boîte adsmove) : ", compte)
        courriers.deposer(DE, a, OBJET, CORPS, "malo", ID_ESSAI)
        print("\nC'est prêt : l'e-mail d'essai (de contact@adsmove.be) attend ton clic dans l'onglet E-mails du QG.")
    if qg_tourne():
        print("Le QG est ouvert : va dans l'onglet E-mails (s'il n'y est pas encore, attends quelques secondes).")
    elif not os.environ.get("ADSMOVE_SMTP_TEST"):
        print("Je lance le QG…")
        os.execvp("bash", ["bash", str(RACINE / "lancer.sh")])


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\nArrêté : rien n'a été envoyé.")
