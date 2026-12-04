"""Construit les parties communes du site adsmove : un seul modèle pour le haut de page,
le bloc final et le pied de page, recopié dans toutes les pages. Fabrique aussi les pages
Mentions légales, Vie privée et « page introuvable », et remplit les informations de
l'entreprise à partir de outils/entreprise.json (une valeur vide s'affiche « X »).

Usage : python3 outils/construire.py   (à relancer après chaque changement de modèle ou d'informations)
Pour une nouvelle page : l'ajouter à PAGES ci-dessous, puis relancer.
"""
import html, json, os, re, datetime
from urllib.parse import urlparse

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(RACINE, 'site')
E = json.load(open(os.path.join(RACINE, 'outils', 'entreprise.json'), encoding='utf-8'))
MAJ = 'Dernière mise à jour : décembre 2026.'

def esc(v): return html.escape(v, quote=True)
def X(k, html_ok=False):
    v = (E.get(k) or '').strip()
    return esc(v) if v else '<span class="todo">X</span>'

# ---------- règles de sécurité de la page ----------
def csp():
    connect = ["'self'"]
    u = (E.get('adresse_envoi_formulaires') or '').strip()
    if u:
        p = urlparse(u)
        assert p.scheme == 'https', "L'adresse d'envoi des formulaires doit commencer par https://"
        connect.append(f'{p.scheme}://{p.netloc}')
    return '; '.join([
        "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:", "font-src 'self'", "connect-src " + ' '.join(connect),
        "frame-src 'self'", "form-action 'self'", "base-uri 'self'", "object-src 'none'",
        "upgrade-insecure-requests"])

def tete(R, titre, desc):
    return f'''<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="{csp()}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{titre}</title>
<meta name="description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="adsmove">
<meta property="og:title" content="{titre}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{E['adresse_site']}img/partage.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="fr_BE">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{R}img/icones/favicon.svg" type="image/svg+xml">
<link rel="icon" href="{R}img/icones/favicon-32.png" type="image/png" sizes="32x32">
<link rel="shortcut icon" href="{R}img/icones/favicon.ico">
<link rel="apple-touch-icon" href="{R}img/icones/apple-touch-icon.png">
<link rel="manifest" href="{R}manifest.webmanifest">
<meta name="theme-color" content="#0B0B0D">
<link rel="preload" href="{R}fonts/intertight-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{R}fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{R}fonts/polices.css">
<script src="{R}mo.js"></script>
<link rel="stylesheet" href="{R}site.css">
</head>'''

def rl(t): return f'<span class="rl" data-t="{t}">{t}</span>'

def barre(R, accueil=False):
    a = '' if accueil else R
    nav = [('Concept', 'concept'), ('Formats', 'formats'), ('Méthode', 'expertise'), ('Suivi', 'suivi')]
    return (f'<header class="bar">\n  <a class="logo" href="{"#top" if accueil else R}" aria-label="adsmove"><b class="lg"></b></a>\n'
            f'  <nav class="links" aria-label="Navigation principale">' + ''.join(f'<a href="{a}#{h}">{rl(t)}</a>' for t, h in nav) + '</nav>\n'
            f'  <div class="acts"><a class="drv" href="{R}conducteur/">{rl("Espace conducteur")}</a><a class="btn sm" href="{R}demande/">{rl("Créer ma campagne")}</a><button class="menu" data-menu aria-expanded="false" aria-controls="sheet">Menu</button></div>\n'
            f'</header>\n<div class="sheet" data-sheet id="sheet">' + ''.join(f'<a href="{a}#{h}">{t}</a>' for t, h in nav + [('Questions', 'questions')])
            + f'<a href="{R}demande/">Créer ma campagne</a><a href="{R}conducteur/">Espace conducteur</a></div>')

def fin(R):
    return f'''<section class="wrapc" id="contact" aria-labelledby="k-t">
  <div class="cta">
    <h2 id="k-t" class="tt"><span>Votre marque a des choses à dire.</span> <em>Faisons-la circuler.</em></h2>
    <p>Parlez-nous de votre projet, même sans avoir choisi la ville ou le format. Réponse sous 24 h.</p>
    <div class="ct2"><a class="btn inv" href="{R}demande/">{rl("Créer ma campagne")}</a><a class="btn gh" href="{R}conducteur/">{rl("Espace conducteur")}</a></div>
  </div>
</section>'''

def contact():
    m, t = (E.get('email') or '').strip(), (E.get('telephone') or '').strip()
    a = f'<a class="fct" href="mailto:{esc(m)}">{esc(m)}</a>' if m else '<p class="fct">E-mail : X</p>'
    b = f'<a class="fct" href="tel:{esc(re.sub(r"[^+0-9]", "", t))}">{esc(t)}</a>' if t else '<p class="fct">Téléphone : X</p>'
    return a + b

def pied(R, accueil=False):
    a = '' if accueil else R
    return (f'<footer id="conducteur"><div class="fg2"><div class="fbr"><a class="wm" href="{"#top" if accueil else R}" aria-label="adsmove, accueil"><b class="lg"></b></a><p>Publicité sur véhicules, partout en Belgique.</p><a class="btn" href="{R}demande/">Créer ma campagne</a></div>'
            f'<div class="fc"><p class="fh">Annonceurs</p><a href="{a}#concept">Concept</a><a href="{a}#formats">Formats</a><a href="{a}#expertise">Méthode</a><a href="{a}#suivi">Suivi</a><a href="{a}#questions">Questions</a></div>'
            f'<div class="fc"><p class="fh">Conducteurs</p><a href="{R}conducteur/#etapes">L\'application</a><a href="{R}conducteur/#parcours">Les étapes</a><a href="{R}conducteur/#formats">Rémunération</a><a href="{R}conducteur/#candidature">Rejoindre la liste</a></div>'
            f'<div class="fc"><p class="fh">Informations</p><a href="{R}mentions-legales/">Mentions légales</a><a href="{R}confidentialite/">Vie privée</a></div>'
            f'<div class="fc"><p class="fh">Contact</p>{contact()}</div></div>'
            f'<div class="fbt"><span>© 2026 adsmove</span><span>Images créées par IA, modèles sans logo. Démonstrations sans client réel.</span></div></footer>')

def scripts(R, extra=''):
    return (f'<script src="{R}vendor/gsap.min.js"></script><script src="{R}vendor/ScrollTrigger.min.js"></script>'
            f'<script src="{R}base.js"></script><script src="{R}menu.js"></script>{extra}<script src="{R}app.js"></script>')

# ---------- pages de texte ----------
def page_texte(R, titre, lignes, desc, intro, sections, maj=MAJ, fin_bloc=False):
    t = ''.join(f'<span class="ln"><span>{l}</span></span>' for l in lignes)
    corps = f'<div class="endw"><main id="top" class="lgl-m"><article class="lgl"><header class="lgl-h"><h1 class="lgl-t" aria-label="{titre}">{t}</h1><p class="lgl-i">{intro}</p>' + (f'<p class="lgl-d">{maj}</p>' if maj else '') + '</header>'
    for h, contenu in sections:
        corps += f'<section><h2>{h}</h2>{contenu}</section>' if h else contenu
    corps += '</article></main>\n'
    # comme sur l'accueil : la fin du texte reste en place, le pied de page monte par-dessus
    bas = pied(R) + '\n</div>\n'
    return ('<!doctype html>\n<html lang="fr" data-bf="noir" data-bl="non" data-c="noir" data-m="nuit" data-f="1" data-expertise="1" data-app="1" data-ov="non">\n'
            + tete(R, f'{titre} · adsmove', desc) + '\n<body>\n<a class="skip" href="#top">Aller au contenu</a>\n' + barre(R) + '\n\n' + corps + bas + scripts(R) + '\n</body>\n</html>\n')

def dl(rangs): return '<dl>' + ''.join(f'<dt>{a}</dt><dd>{b}</dd>' for a, b in rangs) + '</dl>'

MENTIONS = [
 ("Éditeur du site", dl([("Nom de l'entreprise", X('nom')), ("Forme juridique", X('forme_juridique')), ("Adresse du siège", X('adresse')),
     ("Numéro d'entreprise (BCE)", X('numero_entreprise')), ("Numéro de TVA", X('numero_tva')), ("E-mail", X('email')), ("Téléphone", X('telephone')),
     ("Hébergement du site", X('hebergeur'))]) + "<p>adsmove est le nom commercial sous lequel l'activité est exercée.</p>"),
 ("Notre activité", "<p>adsmove est une agence belge de publicité sur véhicules. Nous concevons le visuel, organisons la pose sur des voitures de particuliers, des taxis et des flottes d'entreprise, puis nous suivons la campagne jusqu'au bilan.</p>"),
 ("Prix et devis", "<p>Les prix et les fourchettes affichés sur le site sont donnés à titre indicatif. Seul le devis que nous vous envoyons, une fois accepté, nous engage. De même, les montants indiqués aux conducteurs dépendent du format, de la durée et des kilomètres parcourus : ils sont confirmés avant chaque campagne.</p>"),
 ("Images et démonstrations", "<p>Les images du site ont été créées par intelligence artificielle. Les voitures et les marques montrées sont des exemples : elles ne représentent aucun client réel. Les écrans de l'application sont des démonstrations.</p>"),
 ("Propriété intellectuelle", "<p>Les textes, les images, le logo et la mise en page de ce site appartiennent à adsmove. Vous pouvez les consulter librement. Toute reprise ou diffusion, même partielle, demande notre accord écrit. Les polices de caractères Inter et Inter Tight sont utilisées sous licence libre (SIL Open Font License).</p>"),
 ("Responsabilité", "<p>Nous veillons à ce que les informations du site soient exactes et à jour. Une erreur reste possible : si vous en voyez une, écrivez-nous et nous la corrigerons. Le site peut être indisponible pendant une mise à jour ou une panne.</p>"),
 ("Signaler un problème de sécurité", "<p>Si vous pensez avoir trouvé une faille sur ce site, écrivez-nous à l'adresse ci-dessus. Merci de ne pas la rendre publique avant que nous ayons pu la corriger.</p>"),
 ("Vos données personnelles", '<p>La façon dont nous utilisons les informations que vous nous confiez est expliquée dans la page <a href="../confidentialite/">Vie privée</a>.</p>'),
 ("Droit applicable", "<p>Ce site et son utilisation sont soumis au droit belge.</p>"),
]

contact_donnees = X('email_donnees') if (E.get('email_donnees') or '').strip() else X('email')
VIE_PRIVEE = [
 ("Qui est responsable de vos données", "<p>Le responsable du traitement est l'entreprise qui exploite adsmove :</p>" + dl([("Entreprise", X('nom')), ("Adresse", X('adresse')), ("Numéro d'entreprise (BCE)", X('numero_entreprise')), ("Contact pour vos données", contact_donnees)])),
 ("Les données que nous collectons", """<p>Nous ne collectons que ce que vous écrivez vous-même dans nos formulaires.</p>
<h3>Si vous êtes annonceur (formulaire « Créer ma campagne »)</h3>
<ul><li>Votre nom et votre prénom</li><li>Le nom de votre entreprise</li><li>Votre e-mail et votre téléphone</li><li>Le format souhaité, les zones visées et votre message</li></ul>
<h3>Si vous êtes conducteur (formulaire « Rejoindre la liste »)</h3>
<ul><li>Votre nom et votre prénom</li><li>Votre e-mail et votre téléphone</li><li>Votre commune</li><li>Votre voiture : modèle, année et kilomètres parcourus par mois</li><li>Les précisions que vous ajoutez</li></ul>"""),
 ("Ce que nous ne faisons pas", """<ul>
<li><strong>Pas de GPS.</strong> Nous ne suivons pas vos trajets. Les kilomètres sont relevés au compteur.</li>
<li><strong>Pas de données de conducteur chez l'annonceur.</strong> Les rapports de campagne ne contiennent que des zones et des kilomètres, jamais le nom ni les coordonnées d'un conducteur.</li>
<li><strong>Pas de vente de données.</strong> Nous ne vendons et ne louons vos informations à personne.</li>
<li><strong>Pas de collecte à votre insu.</strong> Nous n'achetons pas de fichiers et ne récupérons pas de données sur d'autres sites.</li>
<li><strong>Pas de traceur.</strong> Le site n'utilise ni cookie, ni outil de mesure d'audience, ni publicité ciblée. Les polices de caractères sont hébergées sur notre site : votre navigateur ne contacte aucun service tiers en l'affichant.</li>
</ul>"""),
 ("Pourquoi nous les utilisons", """<table><thead><tr><th>Usage</th><th>Ce qui nous y autorise</th></tr></thead><tbody>
<tr><td>Répondre à votre demande de campagne et préparer votre devis</td><td>Votre demande : ce sont les étapes qui précèdent un contrat</td></tr>
<tr><td>Vous inscrire sur la liste des conducteurs et vous proposer une campagne</td><td>Votre accord, donné en cochant la case du formulaire</td></tr>
<tr><td>Vous recontacter au sujet de votre demande</td><td>Votre accord, donné en cochant la case du formulaire</td></tr>
</tbody></table>
<p>Nous n'envoyons pas de lettre d'information et nous ne prenons aucune décision automatisée à votre sujet.</p>"""),
 ("Combien de temps nous les gardons", f"""<ul>
<li><strong>Demande de campagne sans suite :</strong> {X('conservation_demande')} après notre dernier échange.</li>
<li><strong>Inscription conducteur :</strong> tant que vous souhaitez rester sur la liste, et au plus {X('conservation_conducteur')} sans campagne ni nouvelle de votre part.</li>
<li><strong>Si une campagne a lieu :</strong> les documents comptables sont conservés pendant la durée imposée par la loi.</li>
</ul><p>Passé ce délai, vos données sont supprimées.</p>"""),
 ("Qui y a accès", f"""<p>Seule l'équipe adsmove lit vos informations. Elles passent aussi par deux prestataires techniques, uniquement pour faire fonctionner le service :</p><ul>
<li><strong>L'hébergeur du site :</strong> {X('hebergeur')}. Comme tout hébergeur, il enregistre l'adresse IP des visiteurs pour des raisons de sécurité.</li>
<li><strong>L'outil qui reçoit les formulaires :</strong> {X('outil_formulaires')}.</li>
</ul><p>Si l'un de ces prestataires est situé hors de l'Union européenne, le transfert est encadré par les garanties prévues par le RGPD.</p>"""),
 ("Comment nous les protégeons", "<p>Le site n'est accessible qu'en connexion chiffrée (HTTPS). Il ne charge aucun contenu venant d'autres sites et bloque l'exécution de tout code extérieur. Les demandes reçues ne sont accessibles qu'à l'équipe adsmove, avec un mot de passe propre à chaque compte et une double vérification à la connexion.</p>"),
 ("Cookies", "<p>Le site ne dépose aucun cookie. Il n'y a donc pas de bandeau à accepter.</p>"),
 ("Vos droits", f"""<p>Vous pouvez à tout moment, et gratuitement :</p><ul>
<li>savoir quelles données nous avons sur vous et en recevoir une copie ;</li>
<li>les faire corriger ;</li>
<li>les faire supprimer ;</li>
<li>retirer votre accord, par exemple pour quitter la liste des conducteurs ;</li>
<li>vous opposer à leur utilisation ou demander de la limiter ;</li>
<li>les récupérer dans un format réutilisable.</li>
</ul><p>Pour cela, écrivez-nous : {contact_donnees}. Nous vous répondons au plus tard dans le mois.</p>"""),
 ("Réclamation", """<p>Si notre réponse ne vous convient pas, vous pouvez vous adresser à l'Autorité de protection des données :</p>
<p>Autorité de protection des données<br>Rue de la Presse 35, 1000 Bruxelles<br><a href="https://www.autoriteprotectiondonnees.be" rel="noopener noreferrer">www.autoriteprotectiondonnees.be</a></p>"""),
 ("Modification de cette page", "<p>Si nous changeons notre façon d'utiliser vos données, cette page sera mise à jour et la date en haut de page sera modifiée.</p>"),
]

def ecrire(chemin, txt):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    open(chemin, 'w', encoding='utf-8').write(txt)

ecrire(os.path.join(S, 'mentions-legales', 'index.html'), page_texte('../', 'Mentions légales', ['Mentions', 'légales'],
    "Qui édite le site adsmove et comment nous contacter.", "Les informations que tout site d'entreprise doit afficher en Belgique.", MENTIONS))
ecrire(os.path.join(S, 'confidentialite', 'index.html'), page_texte('../', 'Vie privée', ['Vie privée'],
    "Quelles données adsmove collecte, pourquoi, combien de temps, et quels sont vos droits.",
    "Ce que nous faisons des informations que vous nous confiez, en clair. Ce texte suit le règlement européen sur la protection des données (RGPD).", VIE_PRIVEE))

# page introuvable : servie à la racine pour toute adresse inconnue, d'où des liens absolus
B = E['chemin_site']
ecrire(os.path.join(RACINE, '404.html'), page_texte(B, 'Page introuvable', ['Page', 'introuvable.'],
    "Cette page n'existe pas.", "L'adresse a peut-être changé, ou la page n'existe plus.",
    [(None, f'<p class="nf-a"><a class="btn" href="{B}">{rl("Retour à l’accueil")}</a></p>')], maj=''))

# ---------- pages existantes : on remplace les parties communes ----------
def remplacer(s, motif, nouveau, nom, f):
    s2, n = re.subn(motif, lambda m: nouveau, s, count=1, flags=re.S)
    assert n == 1, f'{f} : {nom} introuvable'
    return s2

PAGES = {  # chemin : (préfixe vers site/, accueil ?, barre annonceurs ?, bloc final ?)
    'index.html': ('', True, True, True),
    'demande/index.html': ('../', False, True, False),
    'conducteur/index.html': ('../', False, False, False),
}
TAILLES = {'name': 120, 'company': 120, 'email': 160, 'phone': 30, 'zones': 300, 'city': 120, 'car': 120, 'message': 2000, 'info': 2000}
for f, (R, acc, bar, fb) in PAGES.items():
    p = os.path.join(S, f); s = open(p, encoding='utf-8').read()
    titre = re.search(r'<title>(.*?)</title>', s).group(1); desc = re.search(r'<meta name="description" content="(.*?)">', s).group(1)
    s = remplacer(s, r'<head>.*?</head>', tete(R, titre, desc), 'head', f)
    if bar: s = remplacer(s, r'<header class="bar">.*?</header>\s*<div class="sheet"[^>]*>.*?</div>', barre(R, acc), 'barre', f)
    if fb: s = remplacer(s, r'<section class="wrapc" id="contact".*?</section>', fin(R), 'bloc final', f)
    s = remplacer(s, r'<footer.*?</footer>', pied(R, acc), 'pied', f)
    s = s.replace('<script>document.documentElement.classList.remove("mo")</script>', '')
    assert '<script>' not in s, f'{f} : script écrit dans la page (bloqué par les règles de sécurité)'
    for nm, n in TAILLES.items():  # longueur maximale des champs
        s = re.sub(r'(<(?:input|textarea)\b[^>]*\bname="%s"(?![^>]*maxlength)[^>]*?)(\s*/?>)' % nm, r'\1 maxlength="%d"\2' % n, s)
    ecrire(p, s)

# application de démonstration (cadre de la page conducteur) : mêmes polices, hébergées sur le site
pa = os.path.join(S, 'application', 'index.html'); a = open(pa, encoding='utf-8').read()
a = re.sub(r'<link rel="preconnect" href="https://fonts\.[^>]*>\n?', '', a)
a = re.sub(r'<link href="https://fonts\.googleapis\.com[^>]*>', '<link rel="stylesheet" href="../fonts/polices.css">', a)
ecrire(pa, a)
# coordonnées de l'application lues ici (une valeur vide s'affiche « X » dans l'app, rien n'est inventé)
ecrire(os.path.join(S, 'application', 'entreprise.js'),
       '// Fabriqué par outils/construire.py depuis outils/entreprise.json : ne pas modifier à la main.\n'
       'export const ENTREPRISE = ' + json.dumps({'email': (E.get('email') or '').strip(), 'telephone': (E.get('telephone') or '').strip()}, ensure_ascii=False) + ';\n')

# fichier de contact sécurité (norme RFC 9116), seulement quand l'e-mail est connu
m = (E.get('email') or '').strip()
st = os.path.join(RACINE, '.well-known', 'security.txt')
if m:
    exp = (datetime.date.today() + datetime.timedelta(days=360)).isoformat()
    ecrire(st, f'Contact: mailto:{m}\nExpires: {exp}T00:00:00.000Z\nPreferred-Languages: fr, en\n')
elif os.path.exists(st):
    os.remove(st)

# contrôle : aucune adresse extérieure chargée par les pages du site
for f in ['index.html', 'demande/index.html', 'conducteur/index.html', 'mentions-legales/index.html', 'confidentialite/index.html']:
    s = open(os.path.join(S, f), encoding='utf-8').read()
    ext = re.findall(r'(?:src|href)="(https?://[^"]+)"', s)
    ext = [u for u in ext if not u.startswith('https://www.autoriteprotectiondonnees.be')]
    assert not ext, (f, ext)
print('ok')
