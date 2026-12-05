# Faux serveur de messagerie pour tester (3 faux e-mails, adresses exemple.test, aucune donnée réelle). Malo, 2026-12-05.
# Usage : python3 faux_imap.py 4143 /tmp/imap.log, puis local.py avec ADSMOVE_MESSAGERIE=<dossier> ADSMOVE_IMAP_TEST=localhost:4143
#         ADSMOVE_IMAP_TEST_COMPTE=lucas@adsmove.be ADSMOVE_IMAP_TEST_MDP=bon (voir ../routes.md).
import socketserver, sys, email.utils
MSGS = {}
def mk(uid, to, subj, body, cc="", seen=False):
    raw = (f"From: Client Test <client{uid}@exemple.test>\r\nTo: {to}\r\n" + (f"Cc: {cc}\r\n" if cc else "") +
           f"Subject: {subj}\r\nDate: {email.utils.formatdate(1764900000+uid*3600)}\r\nMessage-ID: <m{uid}@exemple.test>\r\n"
           "Content-Type: text/plain; charset=utf-8\r\n\r\n" + body + "\r\n").encode()
    MSGS[uid] = (raw, seen)
mk(1, "contact@adsmove.be", "Faux 1 contact", "Bonjour, faux e-mail un. <script>alert(1)</script>")
mk(2, "info.annonceur@adsmove.be", "Faux 2 annonceur é", "Texte deux " + "x"*300, seen=True)
mk(3, "inconnu@exemple.test", "Faux 3 à trier", "trois")
class H(socketserver.StreamRequestHandler):
    def w(self, s): self.wfile.write(s if isinstance(s, bytes) else s.encode())
    def handle(self):
        self.w("* OK faux\r\n")
        while True:
            l = self.rfile.readline().decode().strip()
            if not l: return
            open(sys.argv[2], "a").write(l.split(" ",2)[1] + " " + (l.split(" ",2)[2].split(" ")[0] if l.count(" ")>1 else "") + "\n")
            tag, cmd, *r = l.split(" ", 2); arg = r[0] if r else ""; c = cmd.upper()
            if c == "CAPABILITY": self.w("* CAPABILITY IMAP4rev1 AUTH=PLAIN\r\n")
            elif c == "LOGIN":
                if "bon" not in arg: self.w(f"{tag} NO refuse\r\n"); continue
            elif c == "EXAMINE": self.w(f"* {len(MSGS)} EXISTS\r\n* OK [UIDVALIDITY 77] x\r\n{tag} OK [READ-ONLY] ok\r\n"); continue
            elif c == "LOGOUT": self.w("* BYE\r\n"); self.w(f"{tag} OK\r\n"); return
            elif c == "UID":
                sub, rest = arg.split(" ", 1)
                if sub.upper() == "SEARCH":
                    ids = [u for u,(r_,s) in MSGS.items() if ("UNSEEN" not in rest or not s)]
                    self.w("* SEARCH " + " ".join(map(str, ids)) + "\r\n")
                else:
                    seq, what = rest.split(" ", 1)
                    for u in map(int, seq.split(",")):
                        raw, s = MSGS[u]
                        if "SIZE" in what: self.w(f"* {u} FETCH (UID {u} RFC822.SIZE {len(raw)})\r\n")
                        else: self.w(f"* {u} FETCH (UID {u} BODY[] {{{len(raw)}}}\r\n"); self.w(raw); self.w(")\r\n")
            else: self.w(f"{tag} BAD\r\n"); continue
            self.w(f"{tag} OK fait\r\n")
socketserver.ThreadingTCPServer.allow_reuse_address = True
socketserver.ThreadingTCPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()
