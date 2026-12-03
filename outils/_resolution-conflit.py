import re, json, os
os.chdir('/Users/lucas/adsmove')

def sides(p):
    t = open(p).read()
    m = re.search(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', t, re.S)
    return t, m

t, m = sides('entreprise/journal.jsonl')
t = t[:m.start()] + m.group(1) + m.group(2) + t[m.end():]
assert '<<<<<<<' not in t and '>>>>>>>' not in t
out = []
for l in t.splitlines():
    if not l.strip():
        continue
    d = json.loads(l)
    if d.get('id') == 'q-role-taxis' and d.get('type') == 'question':
        continue
    out.append(l)
open('entreprise/journal.jsonl', 'w').write("\n".join(out) + "\n")

p = 'cerveau/agents/journal-hugo.md'
t, m = sides(p)
extra = "- Aussi noté côté version en ligne : habiller une voiture en leasing demande l'accord de la société de leasing (règles exactes : X) ; texte officiel (AR du 4 avril 2003, art. XII.13 CDE) à lire avant le premier envoi.\n"
t = t[:m.start()] + m.group(2) + extra + t[m.end():]
open(p, 'w').write(t)

p = 'cerveau/decisions.md'
t, m = sides(p)
t = t[:m.start()] + m.group(2).rstrip('\n') + "\n" + t[m.end():]
open(p, 'w').write(t)

p = 'cerveau/offre/cible.md'
t, m = sides(p)
loc = m.group(2)
add = ("## À faire côté équipe\n"
       "- **Léa** : premier lot = 20 entreprises avec voitures en leasing (deux métiers), puis 10 sociétés de taxis. Entreprises seulement, adresse générique (info@…), source notée, aucun nom ni contact personnel.\n"
       "- **Inès** : modèles d'e-mail flotte et taxis, sans prix (« X » ou « devis sur mesure »), une phrase sur l'accord de la société de leasing, désinscription dans chaque e-mail. Rien n'envoyé sans validation de Lucas.\n"
       "- **Hugo** : lire le texte officiel (AR du 4 avril 2003, art. XII.13 CDE) avant le premier envoi.\n\n")
loc = loc.replace("Voir : [[offre]]", add + "Voir : [[offre]]", 1)
t = t[:m.start()] + loc + t[m.end():]
open(p, 'w').write(t)
