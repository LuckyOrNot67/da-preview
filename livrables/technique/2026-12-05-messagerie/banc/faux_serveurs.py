# Faux serveurs de messagerie (IMAP avec « Envoyés » + APPEND, et SMTP) pour tester l'envoi (étape 4). Malo, 2026-12-05.
# Aucune donnée réelle : adresses exemple.test. Usage : python3 faux_serveurs.py <port_imap> <port_smtp> <dossier_log>
# Le comportement du faux SMTP se choisit en écrivant dans <dossier_log>/mode : ok | refuse_de | refuse_a | coupure
# Ce qu'ils reçoivent : <dossier_log>/smtp.jsonl (enveloppe + e-mail brut), <dossier_log>/imap.log (commandes), <dossier_log>/append.jsonl.
import email.utils, json, socketserver, sys, threading
from pathlib import Path

LOG = Path(sys.argv[3])
LOG.mkdir(parents=True, exist_ok=True)
verrou = threading.Lock()
DOSSIERS = {"INBOX": {}, "INBOX.Sent": {}}
UIDV = {"INBOX": 77, "INBOX.Sent": 88}


def mk(uid, to, subj, body, seen=False):
    raw = (f"From: Client Test <client{uid}@exemple.test>\r\nTo: {to}\r\nSubject: {subj}\r\n"
           f"Date: {email.utils.formatdate(1764900000 + uid * 3600)}\r\nMessage-ID: <m{uid}@exemple.test>\r\n"
           "Content-Type: text/plain; charset=utf-8\r\n\r\n" + body + "\r\n").encode()
    DOSSIERS["INBOX"][uid] = [raw, seen]


mk(1, "contact@adsmove.be", "Faux 1 contact", "Bonjour, faux e-mail un.")
mk(2, "info.annonceur@adsmove.be", "Faux 2 annonceur", "Texte deux", seen=True)
# un e-mail « envoyé d'ailleurs » (webmail) déjà dans Envoyés
DOSSIERS["INBOX.Sent"][1] = [b"From: partenaires@adsmove.be\r\nTo: x@exemple.test\r\nSubject: Envoye du webmail\r\n"
                             b"Date: Fri, 04 Dec 2026 10:00:00 +0100\r\nMessage-ID: <web1@exemple.test>\r\n\r\nvieux\r\n", True]


class IMAP(socketserver.StreamRequestHandler):
    def w(self, s):
        self.wfile.write(s if isinstance(s, bytes) else s.encode())

    def handle(self):
        sel = None
        self.w("* OK faux\r\n")
        while True:
            l = self.rfile.readline().decode().rstrip("\r\n")
            if not l:
                return
            tag, cmd, *r = l.split(" ", 2)
            arg, c = (r[0] if r else ""), cmd.upper()
            with verrou:
                (LOG / "imap.log").open("a").write(c + " " + (arg.split(" ")[0] if c in ("UID", "EXAMINE", "SELECT", "APPEND") else "") + "\n")
            if c == "CAPABILITY":
                self.w("* CAPABILITY IMAP4rev1 AUTH=PLAIN\r\n")
            elif c == "LOGIN":
                if "bon" not in arg:
                    self.w(f"{tag} NO refuse\r\n"); continue
            elif c == "LIST":
                for d in ('(\\HasChildren) "." INBOX', '(\\HasNoChildren \\UnMarked \\Trash) "." INBOX.Trash',
                          '(\\HasNoChildren \\UnMarked \\Sent) "." INBOX.Sent', '(\\HasNoChildren \\UnMarked \\Drafts) "." INBOX.Drafts'):
                    self.w(f"* LIST {d}\r\n")
            elif c == "EXAMINE":
                nom = arg.strip('"')
                if nom not in DOSSIERS:
                    self.w(f"{tag} NO inconnu\r\n"); continue
                sel = nom
                self.w(f"* {len(DOSSIERS[sel])} EXISTS\r\n* OK [UIDVALIDITY {UIDV[sel]}] x\r\n{tag} OK [READ-ONLY] ok\r\n"); continue
            elif c == "APPEND":
                nom, reste = arg.split(" ", 1)
                n = int(reste.rsplit("{", 1)[1].rstrip("}+"))
                self.w("+ vas-y\r\n")
                brut = self.rfile.read(n)
                self.rfile.readline()
                with verrou:
                    d = DOSSIERS[nom.strip('"')]
                    d[max(d, default=0) + 1] = [brut, "\\Seen" in reste]
                    (LOG / "append.jsonl").open("a").write(json.dumps({"dossier": nom, "lu": "\\Seen" in reste, "brut": brut.decode("utf8", "replace")}) + "\n")
            elif c == "LOGOUT":
                self.w("* BYE\r\n"); self.w(f"{tag} OK\r\n"); return
            elif c == "UID":
                sub, rest = arg.split(" ", 1)
                M = DOSSIERS[sel]
                if sub.upper() == "SEARCH":
                    ids = [u for u, (r_, s) in M.items() if ("UNSEEN" not in rest or not s)]
                    self.w("* SEARCH " + " ".join(map(str, ids)) + "\r\n")
                else:
                    seq, what = rest.split(" ", 1)
                    for u in map(int, seq.split(",")):
                        raw = M[u][0]
                        if "SIZE" in what:
                            self.w(f"* {u} FETCH (UID {u} RFC822.SIZE {len(raw)})\r\n")
                        else:
                            self.w(f"* {u} FETCH (UID {u} BODY[] {{{len(raw)}}}\r\n"); self.w(raw); self.w(")\r\n")
            else:
                self.w(f"{tag} BAD\r\n"); continue
            self.w(f"{tag} OK fait\r\n")


class SMTP(socketserver.StreamRequestHandler):
    def w(self, s):
        self.wfile.write(s.encode())

    def handle(self):
        mode = (LOG / "mode").read_text().strip() if (LOG / "mode").exists() else "ok"
        env = {"de": None, "a": []}
        self.w("220 faux\r\n")
        while True:
            l = self.rfile.readline().decode().rstrip("\r\n")
            if not l:
                return
            c = l[:4].upper()
            if c in ("EHLO", "HELO"):
                self.w("250-faux\r\n250 8BITMIME\r\n")
            elif c == "MAIL":
                if mode == "refuse_de":
                    self.w("553 5.7.1 Sender address rejected: not owned by user\r\n"); continue
                env["de"] = l.split(":", 1)[1].split()[0].strip("<>"); self.w("250 ok\r\n")
            elif c == "RCPT":
                if mode == "refuse_a":
                    self.w("550 5.1.1 no such user\r\n"); continue
                env["a"].append(l.split(":", 1)[1].strip().strip("<>")); self.w("250 ok\r\n")
            elif c == "DATA":
                self.w("354 vas-y\r\n")
                lignes = []
                while True:
                    x = self.rfile.readline()
                    if x in (b".\r\n", b".\n", b""):
                        break
                    lignes.append(x)
                if mode == "coupure":  # reçu mais pas de réponse : on ne sait pas s'il est parti
                    with verrou:
                        (LOG / "smtp.jsonl").open("a").write(json.dumps({**env, "coupure": True}) + "\n")
                    return
                with verrou:
                    (LOG / "smtp.jsonl").open("a").write(json.dumps({**env, "brut": b"".join(lignes).decode("utf8", "replace")}) + "\n")
                self.w("250 ok\r\n")
            elif c == "RSET" or c == "NOOP":
                env = {"de": None, "a": []}; self.w("250 ok\r\n")
            elif c == "QUIT":
                self.w("221 bye\r\n"); return
            else:
                self.w("502 ?\r\n")


socketserver.ThreadingTCPServer.allow_reuse_address = True
socketserver.ThreadingTCPServer.daemon_threads = True
threading.Thread(target=socketserver.ThreadingTCPServer(("127.0.0.1", int(sys.argv[1])), IMAP).serve_forever, daemon=True).start()
socketserver.ThreadingTCPServer(("127.0.0.1", int(sys.argv[2])), SMTP).serve_forever()
