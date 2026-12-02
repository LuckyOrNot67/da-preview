// adsmove · application · deux accès : annonceur et conducteur.
// Les comptes sont créés par adsmove. À la validation, la personne reçoit par e-mail son code d'accès ;
// à la première connexion, elle choisit son mot de passe. Rien n'est modifiable dans l'app : on contacte adsmove.
// En pause (fichiers *-v3) : choisir une campagne, candidater, réserver le créneau, signer. Pour l'instant : par téléphone.
import { COMPTES, CAMPAGNE, CONDUCTEUR, BONUS, VOITURES, aujourdhui } from "./donnees.js";

const $ = (s, r = document) => r.querySelector(s);
const CLE = "adsmove-app-v4";
const neuf = () => ({ v: 4, session: null, mdp: { conducteur: null, annonceur: null }, etat: "en_cours", releves: [] });
let S = charger();
function charger() {
  try { const x = JSON.parse(localStorage.getItem(CLE) || "null"); return x && x.v === 4 ? { ...neuf(), ...x } : neuf(); } catch { return neuf(); }
}
// Démo intégrée au site (?demo=conducteur) : session forcée, rien n'est enregistré.
const DEMO = new URLSearchParams(location.search).get("demo");
if (DEMO === "conducteur" || DEMO === "annonceur") S = { ...neuf(), session: { role: DEMO } };
if (DEMO) document.querySelector(".demo-btn")?.remove();
const garder = () => { if (DEMO) return; try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };

// ---------- Outils ----------
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const JOUR = 864e5;
const ms = (iso) => new Date(iso + "T12:00:00").getTime();
const isoDe = (n) => new Date(n).toISOString().slice(0, 10);
const date = (iso, o) => new Date(iso + "T12:00:00").toLocaleDateString("fr-BE", o);
const long = (iso) => date(iso, { weekday: "long", day: "numeric", month: "long" });
const court = (iso) => date(iso, { day: "numeric", month: "short" }).replace(".", "");
const heure = (h) => `${Number(h.slice(0, 2))} h${h.slice(3) === "00" ? "" : h.slice(3)}`;
const eur = (n) => `${Math.round(n).toLocaleString("fr-BE")} €`;
const km = (n) => `${Math.round(n).toLocaleString("fr-BE")} km`;
const jours = (a, b) => Math.round((ms(b) - ms(a)) / JOUR);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const P = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', plus: '<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 6l6 6-6 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  car: '<path d="M5 16l1.5-5.5A2 2 0 018.4 9h7.2a2 2 0 011.9 1.5L19 16"/><rect x="3" y="15" width="18" height="4" rx="2"/><circle cx="7.5" cy="19.5" r="1.5"/><circle cx="16.5" cy="19.5" r="1.5"/>',
  pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0112 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>', cal: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  gauge: '<path d="M4 16a8 8 0 1116 0"/><path d="M12 16l4-5"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/>', route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3.5 3.5 0 000-7h-4a3.5 3.5 0 010-7h6"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  oeil: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', cache: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2"/>',
  voiture: '<path d="M3 15.5l1.8-4.6A3 3 0 017.6 9h7.3a3 3 0 012.3 1.1L20 13.5l1.2.4a1 1 0 01.8 1v2.6a1 1 0 01-1 1h-1.6"/><path d="M5.4 18.5H3.5a1 1 0 01-1-1v-1.4a1 1 0 01.5-.9"/><path d="M9.6 18.5h5.2"/><circle cx="7.5" cy="18.5" r="2"/><circle cx="16.9" cy="18.5" r="2"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n] ?? ""}</svg>`;
const btn = (label, attrs = "", cls = "") => `<button class="btn ${cls}" ${attrs}>${label}</button>`;
const lien = (label, href, cls = "") => `<a class="btn ${cls}" href="${href}">${label}</a>`;
const ligne = ({ i, small, b, span, droite = "", act }) => {
  const [o, f] = act ? [`button type="button" data-act="${act}"`, "button"] : ["div", "div"];
  return `<${o} class="ligne">${i ? `<span class="ri">${ic(i)}</span>` : ""}<span class="lt">${small ? `<small>${small}</small>` : ""}<b>${b}</b>${span ? `<span>${span}</span>` : ""}</span>${droite}${act ? `<svg class="ic chev" viewBox="0 0 24 24">${P.chev}</svg>` : ""}</${f}>`;
};
const secret = (name, label, auto) => `<label class="champ"><span class="ri">${ic("lock")}</span><span class="cf"><small>${label}</small><input name="${name}" type="password" autocomplete="${auto}" required></span><button type="button" class="oeil" data-act="voir" aria-label="Afficher le mot de passe">${ic("oeil")}</button></label>`;
const sortir = `<button type="button" class="sortir" data-act="sortir">Se déconnecter</button>`;

// ---------- Données dérivées ----------
const C = CONDUCTEUR;
const releves = () => [...C.releves, ...S.releves];
const dernier = () => releves().at(-1);
const avance = (debut, fin) => {
  const tot = jours(debut, fin), fait = Math.min(tot, Math.max(0, jours(debut, aujourdhui)));
  return { tot, fait, reste: tot - fait, pct: Math.round((fait / tot) * 100) };
};
const totalKm = () => VOITURES.reduce((s, v) => s + v.km, 0);
const communes = () => [...new Set(VOITURES.flatMap((v) => v.communes))];
const kmConducteur = () => Math.max(0, dernier().km - C.releves[0].km);

// Carte de campagne : la même chez l'annonceur et chez le conducteur.
const carteCampagne = ({ img, pastille, petit, titre, sous, chiffres, href }) => {
  const [o, f] = href ? [`a class="carte cc" href="${href}"`, "a"] : ['div class="carte cc"', "div"];
  return `<${o}><div class="cc-img"><img src="${img}" alt="">${pastille}</div>
    <div class="cc-in"><small>${petit}</small><b>${titre}</b><span>${sous}</span></div>
    ${chiffres ? `<div class="chiffres">${chiffres.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>` : ""}</${f}>`;
};
const pastille = (txt, on) => `<span class="pastille ${on ? "on" : ""}">${on ? "<i></i>" : ""}${txt}</span>`;
const avancement = (a) => `<div class="av"><div class="barre" style="--w:${a.pct}%"><i></i></div><p class="avancee"><span>Jour ${a.fait} sur ${a.tot}</span><span>${a.reste} jours restants</span></p></div>`;

// ---------- Écrans ----------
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
    const R = role === "annonceur" ? "annonceur" : "conducteur";
    return { genre: "page", titre: R === "annonceur" ? "Espace annonceur" : "Espace conducteur", retour: "#/", html: `
      <h1 class="titre">Connexion</h1>
      <form class="champs" id="f-cx" data-form="connexion" data-role="${R}" novalidate>
        <label class="champ"><span class="ri">${ic("mail")}</span><span class="cf"><small>E-mail</small><input name="email" type="email" autocomplete="username" required placeholder="vous@exemple.be"></span></label>
        ${secret("secret", "Mot de passe ou code d'accès", "current-password")}
      </form>
      <p class="erreur" id="err"></p>
      <div class="note">${ic("info")}<span>Première connexion : utilisez le code reçu par e-mail. Vous choisirez ensuite votre mot de passe.</span></div>`,
      pied: `${btn("Se connecter", 'type="submit" form="f-cx"')}<button type="button" class="lien" data-act="feuille" data-f="oubli">Mot de passe oublié ?</button>` };
  },

  mdp: () => {
    if (!S.attente) return aller("#/");
    return { genre: "page", titre: "Première connexion", retour: `#/connexion/${S.attente}`, html: `
      <h1 class="titre">Choisissez votre<br><em>mot de passe.</em></h1>
      <p class="lead">Vous l'utiliserez à chaque connexion. Le code reçu par e-mail ne servira plus.</p>
      <form class="champs" id="f-mdp" data-form="mdp" novalidate>
        ${secret("a", "Nouveau mot de passe", "new-password")}
        ${secret("b", "Le même, une seconde fois", "new-password")}
      </form>
      <ul class="regles" id="regles">
        <li data-r="long">${ic("check")}8 caractères minimum</li>
        <li data-r="chiffre">${ic("check")}Au moins un chiffre</li>
        <li data-r="pareil">${ic("check")}Les deux sont identiques</li>
      </ul>`,
      pied: btn("Enregistrer", 'type="submit" form="f-mdp" id="ok-mdp" disabled') };
  },

  // ----- Conducteur -----
  conducteur: () => {
    const e = S.etat, pr = COMPTES.conducteur.prenom;
    const titre = `<h1 class="titre">Bonjour<br><em>${esc(pr)}.</em></h1>`;
    const sous = `${esc(CAMPAGNE.annonceur)} · Format ${esc(CAMPAGNE.format)} · ${esc(C.voiture.modele)}`;
    if (e === "sans") return { genre: "espace", onglets: false, html: `${titre}
      <div class="carte vide"><span class="rond-xl">${ic("phone")}</span><b class="titre sm">Pas encore<br><em>de campagne.</em></b><p class="lead">Dès qu'une campagne correspond à votre voiture et à vos communes, adsmove vous appelle pour tout fixer.</p></div>
      <p class="sec">Ce que nous savons de vous</p>
      <div class="carte">${ligne({ i: "car", small: "Voiture", b: esc(C.voiture.modele), span: String(C.voiture.annee) })}${ligne({ i: "pin", small: "Communes", b: esc(C.communes.join(", ")) })}</div>` };
    if (e === "pose_prevue") {
      const p = C.posePrevue, retrait = isoDe(ms(p.date) + 90 * JOUR);
      return { genre: "espace", onglets: true, onglet: "accueil", html: `${titre}
      ${carteCampagne({ img: C.voiture.photo, pastille: pastille("Bientôt"), petit: "Votre campagne", titre: esc(CAMPAGNE.produit), sous, chiffres: [["3 mois", "de campagne"], [eur(C.minimum), "minimum par mois"], [`J − ${jours(aujourdhui, p.date)}`, "avant la pose"]] })}
      <p class="sec">Votre rendez-vous de pose</p>
      <div class="carte rdv"><small>${cap(date(p.date, { weekday: "long" }))}</small><b>${date(p.date, { day: "numeric", month: "long" })}</b><span>à ${heure(p.heure)}</span></div>
      <div class="carte">${ligne({ i: "pin", small: "Atelier", b: esc(C.atelier.nom), span: esc(C.atelier.adresse) })}${ligne({ i: "cal", small: "Retrait prévu", b: cap(long(retrait)) })}</div>` };
    }
    const a = avance(C.pose.date, C.retrait.date), gain = C.minimum + C.bonusDuMois, r = dernier();
    return { genre: "espace", onglets: true, onglet: "accueil", html: `${titre}
      ${carteCampagne({ img: C.voiture.photo, pastille: pastille("En cours", true), petit: "Votre campagne", titre: esc(CAMPAGNE.produit), sous, chiffres: [[a.reste, "jours restants"], [kmConducteur().toLocaleString("fr-BE"), "km depuis la pose"], [eur(gain), "ce mois-ci"]] })}
      <div class="carte p">${avancement(a)}</div>
      <p class="sec">Prochaine étape</p>
      <div class="carte rdv"><small>Retrait · ${cap(date(C.retrait.date, { weekday: "long" }))}</small><b>${date(C.retrait.date, { day: "numeric", month: "long" })}</b><span>à ${heure(C.retrait.heure)} · ${esc(C.atelier.nom)}</span></div>
      <p class="sec">Votre kilométrage</p>
      <div class="carte">${ligne({ i: "gauge", small: "Dernier relevé", b: km(r.km), span: `${cap(date(r.date, { day: "numeric", month: "long" }))} · ${esc(r.par)}` })}
        <div class="ligne-btn">${btn("Envoyer mon kilométrage", 'data-act="feuille" data-f="releve"', "gh")}</div></div>` };
  },

  plus: () => ({ genre: "espace", onglets: true, onglet: "plus", html: `
    <h1 class="titre">Gagner<br><em>plus.</em></h1>
    <p class="lead">Vos gains du mois se font en deux parties : un minimum garanti, puis des bonus.</p>
    <div class="carte p pile">
      <div class="pile-b"><i class="base" style="--w:${(C.minimum / C.maximum) * 100}%"></i><i class="bon"></i></div>
      <div class="pile-l"><span><b>${eur(C.minimum)}</b>minimum garanti</span><span><b>+ ${eur(C.maximum - C.minimum)}</b>de bonus au plus</span></div>
      <p class="fine">Jusqu'à ${eur(C.maximum)} par mois.</p>
    </div>
    <p class="sec">1 · Le minimum garanti</p>
    <div class="carte p"><p class="lead"><b>${eur(C.minimum)} chaque mois de campagne</b>, dès que votre voiture est habillée. Vous n'avez rien à faire de plus : il suffit de rouler comme d'habitude.</p></div>
    <p class="sec">2 · Les bonus</p>
    ${BONUS.map((x) => `<div class="carte bonus"><div class="bo-h"><span class="ri">${ic(x.ic)}</span><b>${esc(x.titre)}</b><span class="g">${esc(x.gain)}</span></div>
      <dl><dt>Ce que vous faites</dt><dd>${esc(x.vous)}</dd><dt>Comment c'est vérifié</dt><dd>${esc(x.preuve)}</dd></dl></div>`).join("")}
    <div class="note">${ic("shield")}<span>Pas de GPS : vos trajets restent à vous. Les bonus se prouvent par le compteur ou par une photo.</span></div>` }),

  compteC: () => ({ genre: "page", titre: "Mon compte", retour: "#/conducteur", html: `
    <div class="moi"><span class="avatar xl">${esc(COMPTES.conducteur.prenom[0])}</span><span class="lt"><b class="titre sm">${esc(COMPTES.conducteur.prenom)} ${esc(COMPTES.conducteur.nom)}</b><span>Conducteur</span></span></div>
    <div class="carte">${ligne({ i: "mail", small: "E-mail", b: esc(COMPTES.conducteur.email) })}${ligne({ i: "phone", small: "Téléphone", b: esc(C.telephone) })}${ligne({ i: "car", small: "Voiture", b: esc(C.voiture.modele), span: String(C.voiture.annee) })}${ligne({ i: "pin", small: "Communes", b: esc(C.communes.join(", ")) })}</div>
    <div class="note">${ic("info")}<span>Une information à changer ? Prévenez adsmove : nous la mettons à jour pour vous.</span></div>
    <a class="lien" href="../confidentialite/" target="_blank" rel="noopener">Vos données personnelles</a>
    ${sortir}` }),

  // ----- Annonceur -----
  annonceur: () => {
    const a = avance(CAMPAGNE.debut, CAMPAGNE.fin);
    return { genre: "espace", html: `
      <h1 class="titre">Vos<br><em>campagnes.</em></h1>
      ${carteCampagne({ href: "#/annonceur/campagne", img: CAMPAGNE.visuel, pastille: pastille("En cours", true), petit: esc(CAMPAGNE.annonceur), titre: esc(CAMPAGNE.produit), sous: `Format ${esc(CAMPAGNE.format)} · ${esc(CAMPAGNE.zone)} · jusqu'au ${court(CAMPAGNE.fin)}`, chiffres: [[VOITURES.length, "voitures"], [totalKm().toLocaleString("fr-BE"), "km parcourus"], [a.reste, "jours restants"]] })}` };
  },

  campagne: () => {
    const a = avance(CAMPAGNE.debut, CAMPAGNE.fin), max = Math.max(...VOITURES.map((v) => v.km));
    return { genre: "page", titre: "Campagne", retour: "#/annonceur", html: `
      <div class="affiche"><img src="${CAMPAGNE.visuel}" alt=""><div class="af-in">${pastille("En cours", true)}<h1 class="titre">${esc(CAMPAGNE.produit)}</h1><p>Du ${court(CAMPAGNE.debut)} au ${court(CAMPAGNE.fin)} · Format ${esc(CAMPAGNE.format)}</p></div></div>
      <div class="carte"><div class="chiffres"><div><b>${VOITURES.length}</b><span>voitures</span></div><div><b>${totalKm().toLocaleString("fr-BE")}</b><span>km parcourus</span></div><div><b>${communes().length}</b><span>communes</span></div></div>
        <div class="av-p">${avancement(a)}</div></div>
      <p class="sec">Vos ${VOITURES.length} voitures</p>
      <div class="flotte">${VOITURES.map((v) => `<button type="button" class="vt" data-act="voiture" data-n="${v.n}" style="--k:${(v.km / max).toFixed(2)}">${ic("voiture")}<b>${km(v.km)}</b><small>N° ${Number(v.n)}</small></button>`).join("")}</div>
      <p class="fine ctr">Touchez une voiture pour voir ses communes et son dernier relevé.</p>
      <p class="sec">Communes couvertes</p>
      <div class="puces">${communes().map((c) => `<span class="puce">${esc(c)}</span>`).join("")}</div>
      <div class="note">${ic("shield")}<span>Aucune donnée personnelle des conducteurs : ni nom, ni plaque, ni trajet. Les kilomètres viennent des relevés de compteur, sans GPS.</span></div>
      <div class="note">${ic("doc")}<span>Le bilan complet vous est envoyé à la fin de la campagne, le ${date(CAMPAGNE.fin, { day: "numeric", month: "long" })}.</span></div>` };
  },

  compteA: () => ({ genre: "page", titre: "Mon compte", retour: "#/annonceur", html: `
    <div class="moi"><span class="avatar xl">${esc(COMPTES.annonceur.entreprise[0])}</span><span class="lt"><b class="titre sm">${esc(COMPTES.annonceur.entreprise)}</b><span>Annonceur</span></span></div>
    <div class="carte">${ligne({ i: "user", small: "Contact", b: esc(COMPTES.annonceur.contact) })}${ligne({ i: "mail", small: "E-mail", b: esc(COMPTES.annonceur.email) })}</div>
    <div class="note">${ic("info")}<span>Une information à changer ? Prévenez adsmove : nous la mettons à jour pour vous.</span></div>
    ${sortir}` }),
};

// ---------- Feuilles du bas ----------
const F = {
  oubli: () => `<h2 class="titre sm">Mot de passe oublié</h2><p class="lead">Prévenez adsmove : nous vous renvoyons un code d'accès par e-mail, et vous choisissez un nouveau mot de passe.</p>
    <div class="carte noire">${ligne({ i: "mail", small: "E-mail", b: "X" })}${ligne({ i: "phone", small: "Téléphone", b: "X" })}</div>${btn("Fermer", 'data-act="fermer"', "gh")}`,
  releve: () => `<h2 class="titre sm">Mon kilométrage</h2><p class="lead">Une fois par mois, le chiffre du compteur et sa photo. C'est ce qui compte vos kilomètres et vos bonus.</p>
    <form class="champs" id="f-km" data-form="releve" novalidate><label class="champ"><span class="ri">${ic("gauge")}</span><span class="cf"><small>Compteur (km)</small><input name="km" inputmode="numeric" required placeholder="${(dernier().km + 1000).toLocaleString("fr-BE")}"></span></label></form>
    <label class="photo">${ic("camera")}<span id="ph-l">Photo du compteur</span><em id="ph-e">obligatoire</em><input type="file" accept="image/*" capture="environment" name="photo" data-act="photo"></label>
    <p class="erreur" id="err"></p>${btn("Envoyer", 'type="submit" form="f-km"')}`,
  merci: () => `<span class="coche">${ic("check")}</span><h2 class="titre sm ctr">C'est envoyé.</h2><p class="lead ctr">adsmove vérifie votre relevé. Il apparaît sur votre accueil.</p>${btn("Fermer", 'data-act="fermer"', "gh")}`,
  voiture: (n) => {
    const v = VOITURES.find((x) => x.n === n);
    return `<h2 class="titre sm">Voiture n° ${Number(v.n)}</h2>
      <div class="carte noire">${ligne({ i: "gauge", small: "Kilomètres parcourus", b: km(v.km) })}${ligne({ i: "pin", small: "Communes", b: esc(v.communes.join(", ")) })}${ligne({ i: "cal", small: "Dernier relevé", b: cap(long(v.releve)) })}</div>
      <p class="fine">Sans nom, plaque ni trajet : les conducteurs restent anonymes.</p>${btn("Fermer", 'data-act="fermer"', "gh")}`;
  },
};
function ouvrir(nom, arg) {
  const f = $("#feuille");
  $(".fe-corps", f).innerHTML = F[nom](arg);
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
  if (h === "#/conducteur/plus" && S.etat === "sans") return aller("#/conducteur");
  const v = fn(h.match(re));
  if (!v) return;
  const qui = S.session?.role;
  const tete = v.genre === "espace"
    ? `<header class="haut"><span></span><a class="avatar" href="${ESPACE[qui]}/compte" aria-label="Mon compte">${esc(qui === "annonceur" ? COMPTES.annonceur.entreprise[0] : COMPTES.conducteur.prenom[0])}</a></header>`
    : v.genre === "page" ? `<header class="haut"><a class="rond" href="${v.retour}" aria-label="Retour">${ic("back")}</a><span class="ht">${esc(v.titre)}</span><span class="vide-40"></span></header>` : "";
  const el = document.createElement("section");
  el.className = `ecran frais ${prof > profondeur && profondeur >= 0 && v.genre === "page" ? "entre" : ""}`;
  el.innerHTML = v.genre === "porte" ? v.html : `${tete}<div class="corps">${v.html}</div>${v.pied ? `<div class="pied">${v.pied}</div>` : ""}`;
  $("#vue").replaceChildren(el);
  profondeur = prof;
  const tabs = qui === "conducteur" && v.genre === "espace" && v.onglets;
  $("#app").classList.toggle("avec-onglets", !!tabs);
  $("#onglets").innerHTML = tabs ? `<a href="#/conducteur" class="${v.onglet === "accueil" ? "on" : ""}">${ic("home")}<span>Accueil</span></a><a href="#/conducteur/plus" class="${v.onglet === "plus" ? "on" : ""}">${ic("plus")}<span>Gagner plus</span></a>` : "";
  $(".stage").classList.toggle("gauche", v.genre === "espace");
  fermer();
  panneau();
}

// ---------- Actions ----------
const hache = async (txt) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const erreur = (txt) => { const e = $("#err"); if (e) e.textContent = txt; };
const regles = () => {
  const f = $("#f-mdp");
  if (!f) return;
  const a = f.a.value, b = f.b.value, ok = { long: a.length >= 8, chiffre: /\d/.test(a), pareil: a.length > 0 && a === b };
  document.querySelectorAll("#regles li").forEach((li) => li.classList.toggle("ok", ok[li.dataset.r]));
  $("#ok-mdp").disabled = !Object.values(ok).every(Boolean);
};

document.addEventListener("submit", async (ev) => {
  const f = ev.target;
  ev.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  if (f.dataset.form === "connexion") {
    const R = f.dataset.role, compte = COMPTES[R];
    const mail = (d.email || "").trim().toLowerCase(), sec = (d.secret || "").replace(/\s/g, "");
    if (!mail || !sec) return erreur("Indiquez votre e-mail et votre mot de passe.");
    if (mail !== compte.email) return erreur("E-mail ou mot de passe incorrect.");
    if (sec === compte.code) {
      if (S.mdp[R]) return erreur("Ce code a déjà servi. Utilisez votre mot de passe.");
      S.attente = R;
      return aller("#/mot-de-passe");
    }
    if (!S.mdp[R] || (await hache(sec)) !== S.mdp[R]) return erreur("E-mail ou mot de passe incorrect.");
    S.session = { role: R };
    garder();
    return aller(ESPACE[R]);
  }
  if (f.dataset.form === "mdp") {
    if ($("#ok-mdp").disabled) return;
    const R = S.attente;
    S.mdp[R] = await hache(d.a);
    S.session = { role: R };
    delete S.attente;
    garder();
    message("Mot de passe enregistré.");
    return aller(ESPACE[R]);
  }
  if (f.dataset.form === "releve") {
    const n = Number(String(d.km || "").replace(/\D/g, ""));
    if (!n) return erreur("Indiquez le chiffre du compteur.");
    if (n <= dernier().km) return erreur(`Le compteur doit dépasser ${km(dernier().km)}.`);
    if (!$('#feuille input[type="file"]').files.length) return erreur("Ajoutez la photo du compteur.");
    S.releves.push({ date: aujourdhui, km: n, par: "envoyé par vous, en vérification" });
    garder();
    $(".fe-corps").innerHTML = F.merci();
  }
});

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const a = el.dataset.act;
  if (a === "fermer") { const re = !!$("#f-km") || !!$("#feuille .coche"); fermer(); if (re) afficher(); }
  if (a === "feuille") ouvrir(el.dataset.f);
  if (a === "voiture") ouvrir("voiture", el.dataset.n);
  if (a === "voir") {
    const i = el.parentElement.querySelector("input"), vu = i.type === "password";
    i.type = vu ? "text" : "password";
    el.innerHTML = ic(vu ? "cache" : "oeil");
    el.setAttribute("aria-label", vu ? "Masquer le mot de passe" : "Afficher le mot de passe");
  }
  if (a === "sortir") { S.session = null; garder(); aller("#/"); }
  if (a === "d-role") { const r = el.dataset.v; S.session = r ? { role: r } : null; garder(); aller(r ? ESPACE[r] : "#/"); }
  if (a === "d-etat") { S.etat = el.dataset.v; garder(); aller("#/conducteur"); }
  if (a === "d-remplir") {
    const f = $("#f-cx");
    if (!f) return aller(`#/connexion/${el.dataset.v}`);
    const R = f.dataset.role;
    f.email.value = COMPTES[R].email;
    f.secret.value = S.mdp[R] ? "" : COMPTES[R].code;
    if (S.mdp[R]) erreur("Code déjà utilisé : tapez le mot de passe choisi.");
  }
  if (a === "demo") $("#demo").classList.toggle("ouvert");
  if (a.startsWith("d-")) setTimeout(() => $("#demo").classList.remove("ouvert"), 250);
  if (a === "d-reset") { S = neuf(); garder(); aller("#/"); message("Démo remise à zéro."); }
});
document.addEventListener("input", (ev) => { if (ev.target.closest("#f-mdp")) regles(); });
document.addEventListener("change", (ev) => {
  if (ev.target.matches('[data-act="photo"]') && ev.target.files.length) { $("#ph-l").textContent = "Photo ajoutée"; $("#ph-e").textContent = ev.target.files[0].name.slice(0, 18); }
});

// ---------- Panneau de démo (grand écran seulement : il n'existe pas dans l'application réelle) ----------
function panneau() {
  const d = $("#demo");
  if (!d || DEMO) return;
  const b = (label, act, v, on) => `<button type="button" data-act="${act}" data-v="${v}" class="${on ? "on" : ""}">${label}</button>`;
  const r = S.session?.role ?? "";
  const cx = (location.hash.match(/connexion\/(\w+)/) || [])[1];
  d.innerHTML = `<strong>Démo</strong><p>Ces réglages n'existent pas dans l'application réelle.</p>
    <div class="grp"><span>Accès</span><div class="opts">${b("Annonceur", "d-role", "annonceur", r === "annonceur")}${b("Conducteur", "d-role", "conducteur", r === "conducteur")}${b("Déconnecté", "d-role", "", !r)}</div></div>
    <div class="grp"><span>Situation du conducteur</span><div class="opts">${b("Sans campagne", "d-etat", "sans", S.etat === "sans")}${b("Pose prévue", "d-etat", "pose_prevue", S.etat === "pose_prevue")}${b("En cours", "d-etat", "en_cours", S.etat === "en_cours")}</div></div>
    <div class="grp"><span>Identifiants de démo</span><p>Annonceur : ${esc(COMPTES.annonceur.email)} · code ${esc(COMPTES.annonceur.code)}<br>Conducteur : ${esc(COMPTES.conducteur.email)} · code ${esc(COMPTES.conducteur.code)}</p>
      ${cx ? `<div class="opts">${b("Remplir la connexion", "d-remplir", cx, false)}</div>` : ""}</div>
    <div class="opts">${b("Tout remettre à zéro", "d-reset", "", false)}</div>`;
}

const horloge = () => { const c = $("#clock"); if (c) c.textContent = new Date().toTimeString().slice(0, 5).replace(/^0/, ""); };
horloge();
setInterval(horloge, 30000);
addEventListener("hashchange", afficher);
afficher();
