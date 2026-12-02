// adsmove · application · deux accès : annonceur et conducteur.
// Les comptes sont créés par adsmove. À la validation, la personne reçoit par e-mail son code d'accès ;
// à la première connexion, elle choisit son mot de passe. Rien n'est modifiable dans l'app : on contacte adsmove.
// En pause (version 3, fichiers *-v3) : choisir une campagne, candidater, réserver le créneau, signer. Pour l'instant : par téléphone.
import { COMPTES, CAMPAGNE, CONDUCTEUR, BONUS, VOITURES, aujourdhui } from "./donnees.js";

const $ = (s, r = document) => r.querySelector(s);
const CLE = "adsmove-app-v4";
const neuf = () => ({ v: 4, session: null, mdp: { conducteur: null, annonceur: null }, etat: "en_cours", releves: [] });
let S = charger();
function charger() {
  try { const x = JSON.parse(localStorage.getItem(CLE) || "null"); return x && x.v === 4 ? { ...neuf(), ...x } : neuf(); } catch { return neuf(); }
}
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };

// Démo intégrée au site (?demo=conducteur) : session forcée, rien n'est enregistré.
const DEMO = new URLSearchParams(location.search).get("demo");
if (DEMO === "conducteur" || DEMO === "annonceur") S = { ...neuf(), session: { role: DEMO } };
const enregistre = () => { if (!DEMO) garder(); };

// ---------- Outils ----------
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const jour = 864e5;
const t = (iso) => new Date(iso + "T12:00:00").getTime();
const date = (iso, o = { weekday: "long", day: "numeric", month: "long" }) => new Date(iso + "T12:00:00").toLocaleDateString("fr-BE", o);
const court = (iso) => date(iso, { day: "numeric", month: "short" }).replace(".", "");
const heure = (h) => `${Number(h.slice(0, 2))} h${h.slice(3) === "00" ? "" : h.slice(3)}`;
const eur = (n) => `${Math.round(n).toLocaleString("fr-BE")} €`;
const km = (n) => `${Math.round(n).toLocaleString("fr-BE")} km`;
const jours = (a, b) => Math.round((t(b) - t(a)) / jour);
const P = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', plus: '<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', fl: '<path d="M5 12h14M13 6l6 6-6 6"/>', chev: '<path d="M9 6l6 6-6 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 018 0v3"/>', car: '<path d="M5 16l1.5-5.5A2 2 0 018.4 9h7.2a2 2 0 011.9 1.5L19 16"/><rect x="3" y="15" width="18" height="4" rx="2"/><circle cx="7.5" cy="19.5" r="1.5"/><circle cx="16.5" cy="19.5" r="1.5"/>',
  pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0112 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>', cal: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  gauge: '<path d="M4 16a8 8 0 1116 0"/><path d="M12 16l4-5"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/>', route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3.5 3.5 0 000-7h-4a3.5 3.5 0 010-7h6"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
  out: '<path d="M10 5H5v14h5M15 8l4 4-4 4M19 12H9"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n] ?? ""}</svg>`;
const btn = (label, attrs = "", cls = "") => `<button class="btn ${cls}" ${attrs}><span>${label}</span><span class="fl">${ic("fl")}</span></button>`;
const lien = (label, href, cls = "") => `<a class="btn ${cls}" href="${href}"><span>${label}</span><span class="fl">${ic("fl")}</span></a>`;
const ligne = ({ i, small, b, span, droite = "", href, act }) => {
  const tag = href ? `a href="${href}"` : act ? `button type="button" data-act="${act}"` : "div";
  const end = href ? "a" : act ? "button" : "div";
  return `<${tag} class="ligne">${i ? `<span class="ri">${ic(i)}</span>` : ""}<span class="lt">${small ? `<small>${small}</small>` : ""}<b>${b}</b>${span ? `<span>${span}</span>` : ""}</span>${droite}${href || act ? `<svg class="ic chev" viewBox="0 0 24 24">${P.chev}</svg>` : ""}</${end}>`;
};
const contact = `<div class="carte">${ligne({ i: "mail", small: "E-mail", b: "X" })}${ligne({ i: "phone", small: "Téléphone", b: "X" })}</div>`;

// ---------- Données dérivées ----------
const C = CONDUCTEUR;
const releves = () => [...C.releves, ...S.releves];
const dernierReleve = () => releves().at(-1);
const prog = () => {
  const tot = jours(C.pose.date, C.retrait.date), fait = Math.min(tot, Math.max(0, jours(C.pose.date, aujourdhui)));
  return { tot, fait, pct: Math.round((fait / tot) * 100) };
};
const totalKm = () => VOITURES.reduce((s, v) => s + v.km, 0);
const communes = () => [...new Set(VOITURES.flatMap((v) => v.communes))];

// ---------- Écrans ----------
// genre : porte (plein écran), page (retour en haut à gauche), espace (avatar en haut à droite, menu du bas pour le conducteur)
const E = {
  porte: () => ({ genre: "porte", html: `<div class="porte">
      <div class="porte-img"><img src="img/welcome.webp" alt=""></div>
      <span class="lg" role="img" aria-label="adsmove"></span>
      <div class="porte-in">
        <h1 class="titre xl">Votre espace<br><em>adsmove.</em></h1>
        <p class="lead">Connectez-vous avec l'e-mail et le code reçus d'adsmove.</p>
        <div class="acces">${lien("Je suis annonceur", "#/connexion/annonceur")}${lien("Je suis conducteur", "#/connexion/conducteur", "gh")}</div>
      </div></div>` }),

  connexion: (role) => {
    const R = role === "annonceur" ? "annonceur" : "conducteur", d = COMPTES[R];
    return { genre: "page", titre: R === "annonceur" ? "Espace annonceur" : "Espace conducteur", retour: "#/", html: `
      <h1 class="titre">Connexion</h1>
      <form class="champs" id="f-cx" data-form="connexion" data-role="${R}" novalidate>
        <label class="champ"><span class="ri">${ic("mail")}</span><span class="cf"><small>E-mail</small><input name="email" type="email" autocomplete="username" required placeholder="vous@exemple.be"></span></label>
        <label class="champ"><span class="ri">${ic("lock")}</span><span class="cf"><small>Mot de passe ou code d'accès</small><input name="secret" type="password" autocomplete="current-password" required placeholder="••••••••"></span></label>
      </form>
      <p class="erreur" id="err"></p>
      <div class="note">${ic("info")}<span>Première connexion : utilisez le code reçu par e-mail. Vous choisirez ensuite votre mot de passe.</span></div>
      <div class="demo-id"><span>Démo : <b>${esc(d.email)}</b> · code <b>${esc(d.code)}</b></span><button type="button" class="btn seul" data-act="remplir" data-role="${R}">Remplir</button></div>`,
      pied: `${btn("Se connecter", 'type="submit" form="f-cx"')}<button type="button" class="lien" data-act="feuille" data-f="oubli">Mot de passe oublié ?</button>` };
  },

  mdp: () => {
    const R = S.attente;
    if (!R) return aller("#/");
    return { genre: "page", titre: "Première connexion", retour: `#/connexion/${R}`, html: `
      <h1 class="titre">Votre<br><em>mot de passe.</em></h1>
      <p class="lead">Choisissez le mot de passe que vous utiliserez à chaque connexion. Le code reçu par e-mail ne servira plus.</p>
      <form class="champs" id="f-mdp" data-form="mdp" novalidate>
        <label class="champ"><span class="ri">${ic("lock")}</span><span class="cf"><small>Nouveau mot de passe (8 caractères minimum)</small><input name="a" type="password" autocomplete="new-password" required minlength="8"></span></label>
        <label class="champ"><span class="ri">${ic("lock")}</span><span class="cf"><small>Confirmer</small><input name="b" type="password" autocomplete="new-password" required minlength="8"></span></label>
      </form>
      <p class="erreur" id="err"></p>`,
      pied: btn("Enregistrer et entrer", 'type="submit" form="f-mdp"') };
  },

  // ----- Conducteur -----
  conducteur: () => {
    const etat = S.etat, p = prog(), r = dernierReleve();
    const voiture = `<div class="socle ${etat === "sans" ? "attente" : ""}"><img src="${C.voiture.habillee}" alt="Votre ${esc(C.voiture.modele)}"><i class="disque"></i></div>`;
    const camp = (pastille) => `<div class="carte camp"><img src="${CAMPAGNE.visuel}" alt=""><span class="lt"><small>${esc(CAMPAGNE.annonceur)}</small><b>${esc(CAMPAGNE.produit)}</b><span>Format ${esc(CAMPAGNE.format)} · ${esc(CAMPAGNE.zone)}</span></span>${pastille}</div>`;
    let bloc = "";
    if (etat === "sans") bloc = `<div class="carte p"><p class="sec" style="margin:0 0 6px">Pas encore de campagne</p><p class="lead">adsmove vous appelle dès qu'une campagne correspond à votre voiture et à vos communes.</p></div>
      ${lien("Voir comment gagner plus", "#/conducteur/plus", "gh")}`;
    if (etat === "pose_prevue") bloc = `${camp('<span class="pastille">Bientôt</span>')}
      <div class="carte"><div class="dates"><div><small>Pose</small><b>${court(C.posePrevue.date)}</b><span>${cap(date(C.posePrevue.date, { weekday: "long" }))} à ${heure(C.posePrevue.heure)}</span></div><div><small>Retrait</small><b>${court(new Date(t(C.posePrevue.date) + 90 * jour).toISOString().slice(0, 10))}</b><span>Après 3 mois</span></div></div></div>
      <div class="carte">${ligne({ i: "pin", small: "Lieu de la pose", b: esc(C.atelier.nom), span: esc(C.atelier.adresse) })}</div>`;
    if (etat === "en_cours") {
      const total = C.minimum + C.bonusDuMois, w = Math.round((total / C.maximum) * 100);
      bloc = `${camp('<span class="pastille on"><i></i>En cours</span>')}
      <div class="carte"><div class="dates"><div class="fait"><small>Pose</small><b>${court(C.pose.date)}</b><span>Faite</span></div><div><small>Retrait</small><b>${court(C.retrait.date)}</b><span>${cap(date(C.retrait.date, { weekday: "long" }))} à ${heure(C.retrait.heure)}</span></div></div>
        <div style="padding:0 16px 16px"><div class="barre" style="--w:${p.pct}%"><i></i></div><p class="avancee"><span>Jour ${p.fait} sur ${p.tot}</span><span>${p.tot - p.fait} jours restants</span></p></div></div>
      <div class="carte p gain"><div class="gain-h"><span class="lt"><small>Ce mois-ci</small><span class="num">${total}<small> €</small></span></span><span class="ld"><b>${eur(C.minimum)}</b><small>minimum garanti</small></span></div>
        <div class="echelle" style="--w:${w}%"><i></i></div><p class="echelle-l"><span>0 €</span><span>jusqu'à ${eur(C.maximum)} avec les bonus</span></p></div>
      ${lien("Gagner plus", "#/conducteur/plus")}
      <div class="carte">${ligne({ i: "gauge", small: "Dernier relevé de compteur", b: km(r.km), span: `${cap(date(r.date, { day: "numeric", month: "long" }))} · ${esc(r.par)}`, act: "feuille-releve" })}</div>`;
    }
    return { genre: "espace", onglet: "accueil", html: `<h1 class="titre">Bonjour<br><em>${esc(COMPTES.conducteur.prenom)}.</em></h1>${voiture}${bloc}` };
  },

  plus: () => ({ genre: "espace", onglet: "plus", html: `
    <h1 class="titre">Gagner<br><em>plus.</em></h1>
    <p class="lead">Chaque mois de campagne, vous touchez un minimum garanti. Les bonus s'y ajoutent.</p>
    <div class="carte"><div class="chiffres" style="grid-template-columns:1fr 1fr"><div><b>${eur(C.minimum)}</b><span>minimum garanti par mois</span></div><div><b>${eur(C.maximum)}</b><span>maximum par mois avec les bonus</span></div></div></div>
    <p class="sec">Les bonus</p>
    <div class="carte">${BONUS.map((x) => `<div class="bonus"><span class="ri">${ic(x.ic)}</span><span class="lt"><b>${esc(x.titre)}</b><span>${esc(x.texte)}</span></span><span class="g">${esc(x.gain)}</span></div>`).join("")}</div>
    <div class="note">${ic("shield")}<span>Pas de GPS : les bonus se prouvent avec votre relevé de compteur ou une photo, jamais en suivant vos trajets.</span></div>
    <p class="fine">Montants et règles des bonus confirmés par adsmove avant chaque campagne.</p>` }),

  compteC: () => ({ genre: "page", titre: "Mon compte", retour: "#/conducteur", html: `
    <div style="display:flex;align-items:center;gap:14px"><span class="avatar xl">${esc(COMPTES.conducteur.prenom[0])}</span><span class="lt"><b class="titre sm">${esc(COMPTES.conducteur.prenom)} ${esc(COMPTES.conducteur.nom)}</b><span>Conducteur</span></span></div>
    <div class="carte">${ligne({ i: "mail", small: "E-mail", b: esc(COMPTES.conducteur.email) })}${ligne({ i: "phone", small: "Téléphone", b: esc(C.telephone) })}${ligne({ i: "car", small: "Voiture", b: esc(C.voiture.modele), span: String(C.voiture.annee) })}${ligne({ i: "pin", small: "Communes", b: esc(C.communes.join(", ")) })}</div>
    <div class="note">${ic("info")}<span>Une information à changer ? Contactez adsmove, nous la mettons à jour pour vous.</span></div>
    ${contact}
    <a class="lien" href="../confidentialite/" target="_blank" rel="noopener">Vos données personnelles</a>`,
    pied: btn("Se déconnecter", 'data-act="sortir"', "gh") }),

  // ----- Annonceur -----
  annonceur: () => {
    const p = prog();
    return { genre: "espace", html: `
      <h1 class="titre">Vos<br><em>campagnes.</em></h1>
      <a class="carte cc" href="#/annonceur/campagne">
        <div class="cc-img"><img src="${CAMPAGNE.visuel}" alt=""><span class="pastille"><i></i>En cours</span></div>
        <div class="cc-in"><small>${esc(CAMPAGNE.annonceur)}</small><b>${esc(CAMPAGNE.produit)}</b><span>Format ${esc(CAMPAGNE.format)} · ${esc(CAMPAGNE.zone)} · jusqu'au ${court(CAMPAGNE.fin)}</span></div>
        <div class="chiffres"><div><b>${VOITURES.length}</b><span>voitures</span></div><div><b>${totalKm().toLocaleString("fr-BE")}</b><span>km parcourus</span></div><div><b>${p.tot - p.fait}</b><span>jours restants</span></div></div>
      </a>
      <div class="note">${ic("info")}<span>Une nouvelle campagne ? Contactez adsmove, nous préparons la proposition avec vous.</span></div>` };
  },

  campagne: () => {
    const p = prog();
    return { genre: "page", titre: "Campagne", retour: "#/annonceur", html: `
      <div class="bandeau"><img src="${CAMPAGNE.visuel}" alt=""></div>
      <span class="pastille on"><i></i>En cours</span>
      <h1 class="titre">${esc(CAMPAGNE.produit)}</h1>
      <p class="lead">Du ${court(CAMPAGNE.debut)} au ${court(CAMPAGNE.fin)} · Format ${esc(CAMPAGNE.format)} · ${esc(CAMPAGNE.zone)}</p>
      <div class="carte"><div class="chiffres"><div><b>${VOITURES.length}</b><span>voitures</span></div><div><b>${totalKm().toLocaleString("fr-BE")}</b><span>km parcourus</span></div><div><b>${communes().length}</b><span>communes</span></div></div>
        <div style="padding:0 16px 16px"><div class="barre" style="--w:${p.pct}%"><i></i></div><p class="avancee"><span>Jour ${p.fait} sur ${p.tot}</span><span>${p.tot - p.fait} jours restants</span></p></div></div>
      <p class="sec">Communes couvertes</p>
      <div class="puces">${communes().map((c) => `<span class="puce">${esc(c)}</span>`).join("")}</div>
      <p class="sec">Les voitures</p>
      <div class="carte">${[...VOITURES].sort((a, b) => b.km - a.km).map((v) => `<div class="voiture"><span class="no">${v.n}</span><span class="lt"><b>Voiture ${v.n}</b><span>${esc(v.communes.join(", "))} · relevé du ${court(v.releve)}</span></span><span class="ld"><b>${km(v.km)}</b></span></div>`).join("")}</div>
      <div class="note">${ic("shield")}<span>Aucune donnée personnelle des conducteurs : ni nom, ni plaque, ni trajet. Les kilomètres viennent des relevés de compteur, sans GPS.</span></div>
      <div class="note">${ic("doc")}<span>Le bilan complet vous est envoyé à la fin de la campagne, le ${date(CAMPAGNE.fin, { day: "numeric", month: "long" })}.</span></div>` };
  },

  compteA: () => ({ genre: "page", titre: "Mon compte", retour: "#/annonceur", html: `
    <div style="display:flex;align-items:center;gap:14px"><span class="avatar xl">${esc(COMPTES.annonceur.entreprise[0])}</span><span class="lt"><b class="titre sm">${esc(COMPTES.annonceur.entreprise)}</b><span>Annonceur</span></span></div>
    <div class="carte">${ligne({ i: "user", small: "Contact", b: esc(COMPTES.annonceur.contact) })}${ligne({ i: "mail", small: "E-mail", b: esc(COMPTES.annonceur.email) })}</div>
    <div class="note">${ic("info")}<span>Une information à changer ? Contactez adsmove, nous la mettons à jour pour vous.</span></div>
    ${contact}`,
    pied: btn("Se déconnecter", 'data-act="sortir"', "gh") }),
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Feuilles du bas ----------
const F = {
  oubli: () => `<h2 class="titre sm">Mot de passe oublié</h2><p class="lead">Contactez adsmove : nous vous renvoyons un code d'accès par e-mail.</p>${contact.replace('class="carte"', 'class="carte" style="background:var(--bg)"')}${btn("Fermer", 'data-act="fermer"', "seul")}`,
  releve: () => `<h2 class="titre sm">Mon kilométrage</h2><p class="lead">Une fois par mois, envoyez le chiffre du compteur et sa photo. C'est ce qui compte vos kilomètres et vos bonus.</p>
    <form class="champs" id="f-km" data-form="releve" novalidate><label class="champ"><span class="ri">${ic("gauge")}</span><span class="cf"><small>Compteur (km)</small><input name="km" inputmode="numeric" pattern="[0-9 ]*" required placeholder="${(dernierReleve().km + 1000).toLocaleString("fr-BE")}"></span></label></form>
    <label class="photo">${ic("camera")}<span id="ph-l">Photo du compteur</span><em id="ph-e">obligatoire</em><input type="file" accept="image/*" capture="environment" form="f-km" name="photo" data-act="photo"></label>
    <p class="erreur" id="err"></p>${btn("Envoyer", 'type="submit" form="f-km"')}`,
  merci: () => `<span class="coche">${ic("check")}</span><h2 class="titre sm" style="text-align:center">C'est envoyé.</h2><p class="lead" style="text-align:center">adsmove vérifie votre relevé. Il apparaît sur votre accueil.</p>${btn("Fermer", 'data-act="fermer"', "seul")}`,
};
function ouvrir(nom) {
  const f = $("#feuille");
  $(".fe-corps", f).innerHTML = F[nom]();
  f.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add("on")));
}
function fermer() {
  const f = $("#feuille");
  f.classList.remove("on");
  setTimeout(() => { if (!f.classList.contains("on")) f.hidden = true; }, 450);
}
function message(txt) {
  const m = $("#message");
  m.textContent = txt;
  m.classList.add("on");
  clearTimeout(message.t);
  message.t = setTimeout(() => m.classList.remove("on"), 2600);
}

// ---------- Navigation ----------
const ROUTES = [
  [/^#?\/?$/, () => E.porte(), 0],
  [/^#\/connexion\/(annonceur|conducteur)$/, (m) => E.connexion(m[1]), 1],
  [/^#\/mot-de-passe$/, () => E.mdp(), 2],
  [/^#\/conducteur$/, () => E.conducteur(), 3, "conducteur"],
  [/^#\/conducteur\/plus$/, () => E.plus(), 3, "conducteur"],
  [/^#\/conducteur\/compte$/, () => E.compteC(), 4, "conducteur"],
  [/^#\/annonceur$/, () => E.annonceur(), 3, "annonceur"],
  [/^#\/annonceur\/campagne$/, () => E.campagne(), 4, "annonceur"],
  [/^#\/annonceur\/compte$/, () => E.compteA(), 4, "annonceur"],
];
const ESPACE = { conducteur: "#/conducteur", annonceur: "#/annonceur" };
let profondeur = -1;
function aller(h) { if (location.hash === h) afficher(); else location.hash = h; return null; }

function afficher() {
  const h = location.hash || "#/";
  const r = ROUTES.find(([re]) => re.test(h));
  if (!r) return aller("#/");
  const [re, fn, prof, role] = r;
  if (role && S.session?.role !== role) return aller(S.session ? ESPACE[S.session.role] : "#/");
  if (!role && prof < 3 && S.session && !DEMO) return aller(ESPACE[S.session.role]);
  const v = fn(h.match(re));
  if (!v) return;
  const role2 = S.session?.role;
  const tete = v.genre === "espace"
    ? `<header class="haut"><span></span><a class="avatar" href="${ESPACE[role2]}/compte" aria-label="Mon compte">${esc(role2 === "annonceur" ? COMPTES.annonceur.entreprise[0] : COMPTES.conducteur.prenom[0])}</a></header>`
    : v.genre === "page" ? `<header class="haut"><a class="rond" href="${v.retour}" aria-label="Retour">${ic("back")}</a><span class="ht">${esc(v.titre)}</span><span style="width:40px"></span></header>` : "";
  const el = document.createElement("section");
  el.className = `ecran frais ${prof > profondeur && profondeur >= 0 && v.genre === "page" ? "entre" : ""}`;
  el.innerHTML = v.genre === "porte" ? v.html : `${tete}<div class="corps">${v.html}</div>${v.pied ? `<div class="pied">${v.pied}</div>` : ""}`;
  $("#vue").replaceChildren(el);
  profondeur = prof;
  const tabs = role2 === "conducteur" && v.genre === "espace";
  $("#app").classList.toggle("avec-onglets", tabs);
  $("#onglets").innerHTML = tabs ? `<a href="#/conducteur" class="${v.onglet === "accueil" ? "on" : ""}">${ic("home")}<span>Accueil</span></a><a href="#/conducteur/plus" class="${v.onglet === "plus" ? "on" : ""}">${ic("plus")}<span>Gagner plus</span></a>` : "";
  fermer();
  panneau();
}

// ---------- Actions ----------
const hache = async (txt) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const erreur = (txt) => { const e = $("#err"); if (e) e.textContent = txt; };

document.addEventListener("submit", async (ev) => {
  const f = ev.target;
  ev.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  if (f.dataset.form === "connexion") {
    const R = f.dataset.role, compte = COMPTES[R];
    const mail = (d.email || "").trim().toLowerCase(), secret = (d.secret || "").replace(/\s/g, "");
    if (!mail || !secret) return erreur("Indiquez votre e-mail et votre mot de passe.");
    if (mail !== compte.email) return erreur("E-mail ou mot de passe incorrect.");
    if (secret === compte.code) {
      if (S.mdp[R]) return erreur("Ce code a déjà servi. Utilisez votre mot de passe.");
      S.attente = R;
      return aller("#/mot-de-passe");
    }
    if (!S.mdp[R] || (await hache(secret)) !== S.mdp[R]) return erreur("E-mail ou mot de passe incorrect.");
    S.session = { role: R };
    enregistre();
    return aller(ESPACE[R]);
  }
  if (f.dataset.form === "mdp") {
    if ((d.a || "").length < 8) return erreur("8 caractères minimum.");
    if (d.a !== d.b) return erreur("Les deux mots de passe ne sont pas identiques.");
    const R = S.attente;
    S.mdp[R] = await hache(d.a);
    S.session = { role: R };
    delete S.attente;
    enregistre();
    message("Mot de passe enregistré.");
    return aller(ESPACE[R]);
  }
  if (f.dataset.form === "releve") {
    const n = Number(String(d.km || "").replace(/\D/g, ""));
    if (!n) return erreur("Indiquez le chiffre du compteur.");
    if (n <= dernierReleve().km) return erreur(`Le compteur doit dépasser ${km(dernierReleve().km)}.`);
    if (!$('#feuille input[type="file"]').files.length) return erreur("Ajoutez la photo du compteur.");
    S.releves.push({ date: aujourdhui, km: n, par: "Envoyé par vous, en vérification" });
    enregistre();
    $(".fe-corps").innerHTML = F.merci();
    return;
  }
});

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const a = el.dataset.act;
  if (a === "fermer") { fermer(); if ($("#app .corps")) afficher(); }
  if (a === "feuille") ouvrir(el.dataset.f);
  if (a === "feuille-releve") ouvrir("releve");
  if (a === "remplir") { const f = $("#f-cx"); f.email.value = COMPTES[el.dataset.role].email; f.secret.value = S.mdp[el.dataset.role] ? "" : COMPTES[el.dataset.role].code; f.secret.focus(); if (S.mdp[el.dataset.role]) erreur("Code déjà utilisé : tapez le mot de passe choisi."); }
  if (a === "sortir") { S.session = null; enregistre(); aller("#/"); }
  if (a === "d-role") { const r = el.dataset.v; S.session = r ? { role: r } : null; enregistre(); aller(r ? ESPACE[r] : "#/"); }
  if (a === "d-etat") { S.etat = el.dataset.v; enregistre(); aller("#/conducteur"); }
  if (a === "d-reset") { S = neuf(); enregistre(); aller("#/"); message("Démo remise à zéro."); }
});
document.addEventListener("change", (ev) => {
  if (ev.target.matches('[data-act="photo"]') && ev.target.files.length) { $("#ph-l").textContent = "Photo ajoutée"; $("#ph-e").textContent = ev.target.files[0].name.slice(0, 18); }
});

// ---------- Panneau de démo (grand écran) ----------
function panneau() {
  const d = $("#demo");
  if (!d || DEMO) return;
  const b = (label, act, v, on) => `<button type="button" data-act="${act}" data-v="${v}" class="${on ? "on" : ""}">${label}</button>`;
  const r = S.session?.role ?? "";
  d.innerHTML = `<strong>Démo</strong><p>Ces réglages n'existent pas dans l'application réelle.</p>
    <div class="grp"><span>Accès</span><div class="opts">${b("Annonceur", "d-role", "annonceur", r === "annonceur")}${b("Conducteur", "d-role", "conducteur", r === "conducteur")}${b("Déconnecté", "d-role", "", !r)}</div></div>
    <div class="grp"><span>Situation du conducteur</span><div class="opts">${b("Sans campagne", "d-etat", "sans", S.etat === "sans")}${b("Pose prévue", "d-etat", "pose_prevue", S.etat === "pose_prevue")}${b("En cours", "d-etat", "en_cours", S.etat === "en_cours")}</div></div>
    <div class="grp"><span>Identifiants</span><p>Annonceur : ${esc(COMPTES.annonceur.email)} · ${esc(COMPTES.annonceur.code)}<br>Conducteur : ${esc(COMPTES.conducteur.email)} · ${esc(COMPTES.conducteur.code)}</p></div>
    <div class="opts">${b("Tout remettre à zéro", "d-reset", "", false)}</div>`;
}

const horloge = () => { const c = $("#clock"); if (c) c.textContent = new Date().toTimeString().slice(0, 5).replace(/^0/, ""); };
horloge();
setInterval(horloge, 30000);
addEventListener("hashchange", afficher);
afficher();
