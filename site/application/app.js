// adsmove · application · deux accès : annonceur et conducteur.
// Les comptes sont créés par adsmove. À la validation, la personne reçoit par e-mail son code d'accès ;
// à la première connexion, elle choisit son mot de passe. Rien n'est modifiable dans l'app : on contacte adsmove.
// Conducteur : sans campagne → proposition (adsmove appelle, le conducteur accepte en glissant) → pose prévue → campagne en cours.
// Annonceur : aucune campagne (il en demande une, adsmove rappelle) ou campagne en cours ; ses bilans sont dans son compte.
// En pause (fichiers *-v3) : parcourir les campagnes, candidater, réserver soi-même son créneau.
import { COMPTES, CAMPAGNE, CONDUCTEUR, MISSIONS, VOITURES, PORTEFEUILLE, ANCIENNES, aujourdhui } from "./donnees.js";
import { ENTREPRISE } from "./entreprise.js";

const $ = (s, r = document) => r.querySelector(s);
const CLE = "adsmove-app-v8";
const neuf = () => ({ v: 8, session: null, mdp: { conducteur: null, annonceur: null }, etat: "en_cours", annEtat: "en_cours", missions: {}, solde: PORTEFEUILLE.solde, demande: null, historique: [], qte: 1 });
let S = charger();
function charger() {
  try { const x = JSON.parse(localStorage.getItem(CLE) || "null"); return x && x.v === 8 ? { ...neuf(), ...x } : neuf(); } catch { return neuf(); }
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
const jm = (iso) => date(iso, { day: "numeric", month: "long" });
const court = (iso) => date(iso, { day: "numeric", month: "short" }).replace(".", "");
const jour = (iso) => cap(date(iso, { weekday: "long" }));
const heure = (h) => `${Number(h.slice(0, 2))} h${h.slice(3) === "00" ? "" : h.slice(3)}`;
const eur = (n) => `${Math.round(n).toLocaleString("fr-BE")} €`;
const km = (n) => `${Math.round(n).toLocaleString("fr-BE")} km`;
const nb = (n) => Math.round(n).toLocaleString("fr-BE");
const jours = (a, b) => Math.round((ms(b) - ms(a)) / JOUR);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const dans = (n) => (n <= 0 ? "aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`);
const finDeMois = () => { const d = new Date(aujourdhui + "T12:00:00"); return isoDe(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); };
const P = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 6l6 6-6 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  car: '<path d="M5 16l1.5-5.5A2 2 0 018.4 9h7.2a2 2 0 011.9 1.5L19 16"/><rect x="3" y="15" width="18" height="4" rx="2"/><circle cx="7.5" cy="19.5" r="1.5"/><circle cx="16.5" cy="19.5" r="1.5"/>',
  pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0112 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>', cal: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  gauge: '<path d="M4 16a8 8 0 1116 0"/><path d="M12 16l4-5"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/>', route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3.5 3.5 0 000-7h-4a3.5 3.5 0 010-7h6"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  oeil: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', cache: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2"/>',
  plus2: '<path d="M12 5v14M5 12h14"/>',
  copie: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
  banque: '<path d="M3 10l9-6 9 6M5 10v8M19 10v8M9.5 10v8M14.5 10v8M3 20h18"/>', cadeau: '<rect x="3" y="9" width="18" height="4" rx="1"/><path d="M5 13v8h14v-8M12 9v12M12 9C10 5 6 5 7 8s5 1 5 1 4 2 5-1-3-3-5 1"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 5v14M17 5v14M3 10h4M3 14h4M17 10h4M17 14h4"/>', resto: '<path d="M7 3v8a2 2 0 002 2v8M7 3v6M10 3v6M17 3c-2 2-2 6 0 8v10"/>',
  cible: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>', fl: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  oeil2: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', grille: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
};
const SILHOUETTE = `<svg class="sil" viewBox="0 0 120 50" aria-hidden="true"><path class="sil-c" d="M5 37c0-4 1-7 4-9l9-6c3-2 6-3 10-4l12-6c4-2 8-3 13-3h22c6 0 11 2 15 6l8 7c7 1 13 3 15 7 1 2 1 5 1 8H5z"/><path class="sil-v" d="M44 14l-14 8h24V11c-4 0-7 1-10 3zM58 11v11h27l-6-7c-3-3-6-4-10-4z"/><path class="sil-b" d="M64 37l22-26h12L76 37z"/><circle class="sil-r" cx="30" cy="38" r="8"/><circle class="sil-r" cx="94" cy="38" r="8"/><circle class="sil-j" cx="30" cy="38" r="3.2"/><circle class="sil-j" cx="94" cy="38" r="3.2"/></svg>`;
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n] ?? ""}</svg>`;
const chev = `<svg class="ic chev" viewBox="0 0 24 24" aria-hidden="true">${P.chev}</svg>`;
const btn = (label, attrs = "", cls = "") => `<button class="btn ${cls}" ${attrs}>${label}</button>`;
const lien = (label, href, cls = "") => `<a class="btn ${cls}" href="${href}">${label}</a>`;
const ligne = ({ i, small, b, span, droite = "" }) => `<div class="ligne">${i ? `<span class="ri">${ic(i)}</span>` : ""}<span class="lt">${small ? `<small>${small}</small>` : ""}<b>${b}</b>${span ? `<span>${span}</span>` : ""}</span>${droite}</div>`;
const secret = (name, label, auto) => `<label class="champ"><span class="ri">${ic("lock")}</span><span class="cf"><small>${label}</small><input name="${name}" type="password" autocomplete="${auto}" required></span><button type="button" class="oeil" data-act="voir" aria-label="Afficher le mot de passe">${ic("oeil")}</button></label>`;
const photo = (label) => `<label class="photo">${ic("camera")}<span id="ph-l">${label}</span><em id="ph-e">obligatoire</em><input type="file" accept="image/*" capture="environment" name="photo" data-act="photo"></label>`;
const sortir = `<button type="button" class="sortir" data-act="sortir">Se déconnecter</button>`;
const pastille = (txt, on) => `<span class="pastille ${on ? "on" : ""}">${on ? "<i></i>" : ""}${txt}</span>`;
const adresse = (nom, adr) => `<div class="adr"><span class="lt"><b>${esc(nom)}</b><span>${esc(adr)}</span></span><button type="button" class="copie" data-act="copier" data-txt="${esc(adr)}">${ic("copie")}<span>Copier</span></button></div>`;
const quand = (iso, h) => `<p class="quand"><span>${jour(iso)} ${jm(iso)}</span><span>${heure(h)}</span></p>`;
// Glisser pour valider : même geste partout (accepter une campagne, activer un bonus, confirmer un retrait d'argent).
const glisseur = (label, act, attrs = "") => `<div class="glisse" data-fin="${act}" ${attrs}><span class="gl-l">${label}</span><button type="button" class="gl-b" aria-label="${label} (Entrée)">${ic("fl")}</button></div>`;
// Suivi en étapes : fait, en cours, à venir.
const suivi = (etapes) => `<ol class="suivi">${etapes.map(([etat, titre, sous]) => `<li class="${etat === "fait" ? "ok" : etat}"><span class="pt">${etat === "fait" ? ic("check") : ""}</span><span class="lt"><b>${titre}</b>${sous ? `<span>${sous}</span>` : ""}</span></li>`).join("")}</ol>`;

// ---------- Données dérivées ----------
const C = CONDUCTEUR;
const totalKm = () => VOITURES.reduce((s, v) => s + v.km, 0);
const communes = () => [...new Set(VOITURES.flatMap((v) => v.communes))];
const kmMois = () => MISSIONS.find((x) => x.id === "km").fait;
const etatMission = (id) => S.missions[id];
const posePrevue = () => C.posePrevue;

// ---------- Écrans ----------
// genre : porte (plein écran), page (retour en haut à gauche, sans menu du bas), espace (titre et avatar sur une ligne, menu du bas)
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
      <form class="champs" id="f-mdp" data-form="mdp" novalidate>${secret("a", "Nouveau mot de passe", "new-password")}${secret("b", "Le même, une seconde fois", "new-password")}</form>
      <ul class="regles" id="regles"><li data-r="long">${ic("check")}8 caractères minimum</li><li data-r="chiffre">${ic("check")}Au moins un chiffre</li><li data-r="pareil">${ic("check")}Les deux sont identiques</li></ul>`,
      pied: btn("Enregistrer", 'type="submit" form="f-mdp" id="ok-mdp" disabled') };
  },

  // ===== Conducteur =====
  conducteur: () => {
    const e = S.etat, bonjour = `Bonjour ${esc(COMPTES.conducteur.prenom)}.`;
    const tete = (p) => `<div class="vitrine"><img src="${C.voiture.photo}" alt="Votre voiture, habillée pour ${esc(CAMPAGNE.annonceur)}"></div>
      <div class="vit-in">${p}<h2 class="titre">${esc(CAMPAGNE.produit)}</h2><p>${esc(CAMPAGNE.annonceur)} · ${esc(CAMPAGNE.format)}</p></div>`;
    if (e === "sans") return { genre: "espace", titre: bonjour, html: `
      <div class="attente"><span class="pulse"><i></i>${ic("phone")}</span><b class="titre sm">Pas encore<br><em>de campagne.</em></b>
        <p class="lead">Dès qu'une campagne correspond à votre voiture et à vos communes, adsmove vous appelle pour tout fixer.</p></div>` };

    if (e === "proposition") {
      const p = posePrevue();
      return { genre: "espace", titre: bonjour, html: `
      <p class="eye nouveau"><i></i>Nouvelle campagne pour vous</p>
      ${tete("")}
      <div class="argent"><p class="gros sm">${C.minimum}<small> € / mois</small></p><p>minimum garanti pendant ${CAMPAGNE.mois} mois, plus les bonus des missions.</p></div>
      <dl class="termes"><dt>Pose</dt><dd>${jour(p.date)} ${jm(p.date)} à ${heure(p.heure)}<span>${esc(C.atelier.nom)}</span></dd><dt>Habillage</dt><dd>${esc(CAMPAGNE.surfaces)}</dd></dl>`,
      pied: `<p class="fine ctr">En glissant, vous acceptez la campagne et le rendez-vous de pose.</p>${glisseur("Glisser pour accepter", "accepter")}<button type="button" class="lien" data-act="feuille" data-f="refus">Je ne suis pas disponible</button>` };
    }

    if (e === "pose_prevue") {
      const p = posePrevue(), j = Math.max(0, jours(aujourdhui, p.date));
      return { genre: "espace", titre: bonjour, fixe: true, html: `
      <div class="affiche-t"><img src="${C.voiture.photo}" alt="">${pastille("Acceptée")}<h2 class="titre">${esc(CAMPAGNE.produit)}</h2></div>
      <section class="pose"><p class="eye">Votre pose · ${esc(CAMPAGNE.annonceur)}</p>
        <p class="j"><b data-compte="${j}">${j}</b><span>jour${j > 1 ? "s" : ""}<br>avant la pose</span></p>
        <button type="button" class="douce" data-act="feuille" data-f="pose">${ic("cal")}<span><b>${jour(p.date)} ${jm(p.date)}</b> à ${heure(p.heure)}</span>${chev}</button></section>` };
    }

    // dépose faite : la campagne est terminée, on voit ce qu'elle a rapporté
    if (e === "terminee") {
      const tot = C.minimum * CAMPAGNE.mois;
      return { genre: "espace", titre: bonjour, fixe: true, html: `
      <div class="affiche-t"><img src="${C.voiture.photo}" alt="">${pastille("Terminée")}<h2 class="titre">${esc(CAMPAGNE.produit)}</h2></div>
      <section class="pose"><p class="eye">Campagne terminée · merci</p>
        <p class="gros"><span data-compte="${tot}">${tot}</span><small> € gagnés</small></p>
        <p class="lead">Habillage retiré le ${jm(C.retrait.date)}. Vos derniers gains s'ajoutent à votre solde après le relevé du poseur.</p>
        <a class="douce" href="#/conducteur/compte">${ic("banque")}<span>Voir <b>mes gains</b></span>${chev}</a></section>
      <p class="fine ctr">adsmove vous appelle dès qu'une nouvelle campagne correspond à votre voiture.</p>` };
    }

    // en cours : la campagne, l'argent du mois, le retrait. Les missions ont leur onglet.
    const gagne = C.minimum + C.bonusDuMois, r = C.retrait;
    return { genre: "espace", titre: bonjour, fixe: true, onglets: true, onglet: "accueil", html: `
      ${tete(pastille("En campagne", true))}
      <div class="mois"><p class="eye">Gains de ${date(aujourdhui, { month: "long" })}</p><p class="gros"><span data-compte="${gagne}">${gagne}</span><small> €</small></p></div>
      <button type="button" class="douce" data-act="feuille" data-f="retrait">${ic("cal")}<span>Retrait le <b>${jm(r.date)}</b> à ${heure(r.heure)}</span>${chev}</button>` };
  },

  missions: () => {
    const statut = (m) => { const st = etatMission(m.id); return st ? (st.etat === "active" ? "Bonus activé" : "En vérification") : m.quand; };
    return { genre: "espace", titre: "Missions.", onglets: true, onglet: "missions", html: `
      ${MISSIONS.map((m) => `<a class="mc ${etatMission(m.id) ? "faite" : ""}" href="#/conducteur/mission/${m.id}">
        <span class="mc-img"><img src="${m.img}" alt="" loading="lazy"></span>
        <span class="mc-g">${esc(m.gain)}</span>
        <span class="mc-in"><small>${etatMission(m.id) ? ic("check") : ""}${esc(statut(m))}</small><b>${esc(m.titre)}</b></span>
      </a>`).join("")}` };
  },

  mission: (id) => {
    const m = MISSIONS.find((x) => x.id === id);
    if (!m) return aller("#/conducteur/missions");
    const st = etatMission(id), fin = finDeMois();
    const haut = `<div class="mi-hero"><img src="${m.img}" alt=""><span class="mc-g xl">${esc(m.gain)}</span></div><h1 class="titre">${esc(m.titre)}.</h1>`;
    const page = (html, pied = "") => ({ genre: "page", titre: "", retour: "#/conducteur/missions", fixe: true, html: haut + html, pied });
    if (st?.etat === "active") return page(`
      <div class="statut attend"><span class="anneau"><i></i>${ic("route")}</span><span><b>Bonus activé</b>Vérifié avec votre relevé du ${jm(fin)}.</span></div>
      ${suivi([["fait", "Bonus activé", `le ${jm(st.date)}`], ["en", "Vous roulez", `Jusqu'au ${jm(fin)}`], ["", "Relevé de fin de mois", "Le chiffre du compteur et sa photo"], ["", "Bonus validé", `${esc(m.gain)} ajoutés à vos gains`]])}`);
    if (st?.etat === "envoyee") return page(`
      <div class="statut attend"><span class="sablier"></span><span><b>Validation en attente</b>adsmove vérifie votre photo.</span></div>
      ${suivi([["fait", "Photo envoyée", `le ${jm(st.date)}`], ["en", "Vérification par adsmove", "adsmove regarde votre photo"], ["", "Bonus ajouté", `${esc(m.gain)} sur vos gains du mois`]])}`);
    if (m.type === "code") return page(`
      <p class="lead"><b>${esc(m.gain)} pour vous</b> chaque fois qu'un conducteur invité démarre sa première campagne.</p>
      <div class="code"><small>Votre code</small><b>${esc(C.code)}</b></div>
      <ol class="etapes court">${m.etapes.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>`,
      btn(m.action, `data-act="copier" data-txt="${esc(C.code)}" data-ok="Code copié : donnez-le au conducteur."`));
    return page(`
      <p class="lead">${esc(m.resume)}</p>
      <div class="puces"><span class="puce">${ic("cal")}${esc(m.quand)}</span><span class="puce">${ic("check")}${esc(m.preuve)}</span></div>
      <ol class="etapes court">${m.etapes.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>`,
      m.type === "km" ? glisseur("Glisser pour activer", "activer", `data-id="${m.id}"`) : btn(m.action, `data-act="feuille" data-f="photo" data-n="${m.id}"`));
  },

  compteC: () => ({ genre: "page", titre: "Mon compte", retour: "#/conducteur", fixe: true, html: `
    <div class="moi"><span class="avatar xl">${esc(COMPTES.conducteur.prenom[0])}</span><span class="lt"><b class="titre sm">${esc(COMPTES.conducteur.prenom)} ${esc(COMPTES.conducteur.nom)}</b><span>Conducteur</span></span></div>
    <a class="porte-monnaie" href="#/conducteur/gains"><span><small>Mes gains disponibles</small><b>${eur(S.solde)}</b></span><span class="pm-a">Mes gains${ic("fl")}</span></a>
    <div class="carte">${ligne({ i: "mail", small: "E-mail", b: esc(COMPTES.conducteur.email) })}${ligne({ i: "phone", small: "Téléphone", b: esc(C.telephone) })}${ligne({ i: "car", small: "Voiture", b: esc(C.voiture.modele), span: String(C.voiture.annee) })}${ligne({ i: "pin", small: "Communes", b: esc(C.communes.join(", ")) })}</div>
    <p class="fine ctr">Une information à changer ? Prévenez adsmove. · <a class="souligne" href="../confidentialite/" target="_blank" rel="noopener">Vos données</a></p>
    ${sortir}` }),

  // Mes gains : le solde, la demande en cours, l'historique. La page ne défile pas, seul l'historique défile.
  gains: () => {
    const D = S.demande;
    const ligneH = (h, i) => `<button type="button" class="hist" data-act="feuille" data-f="historique" data-n="${i}"><span class="ri">${ic(h.type === "virement" ? "banque" : "cadeau")}</span><span class="lt"><b>${esc(h.libelle)}</b><span>${h.etat === "envoye" ? `<i class="bulle"></i>Envoyé · selon votre banque` : h.etat === "pret" ? "Bon disponible" : h.etat === "recu" ? "Reçu" : ""} · ${court(h.emis)}</span></span><span class="ld"><b>${eur(h.montant)}</b></span>${chev}</button>`;
    return { genre: "page", titre: "Mes gains", retour: "#/conducteur/compte", fixe: true, html: `
      <section class="solde"><p class="eye">Disponible</p><p class="gros"><span data-compte="${S.solde}">${S.solde}</span><small> €</small></p>
        <p class="fine">${S.solde ? `Gains validés jusqu'à fin ${PORTEFEUILLE.moisValides}. Récupérez-les quand vous voulez : ils s'additionnent d'un mois à l'autre.` : "Vos gains s'ajoutent ici à la fin de chaque mois, après votre relevé."}</p></section>
      ${S.solde ? btn("Récupérer mes gains", 'data-act="feuille" data-f="recuperer"') : ""}
      ${D ? `<button type="button" class="demande-c" data-act="feuille" data-f="demande"><span class="sablier petit"></span><span class="lt"><small>Demande en cours</small><b>${esc(D.libelle)}</b><span>Envoyée le ${jm(D.date)}</span></span><span class="ld"><b>${eur(D.montant)}</b></span>${chev}</button>` : ""}
      <p class="sec">Historique</p>
      <div class="defile">${S.historique.length ? S.historique.map(ligneH).join("") : `<p class="fine">Vos virements et vos bons d'activité apparaîtront ici.</p>`}</div>` };
  },

  virement: () => {
    if (!S.solde) return aller("#/conducteur/gains");
    return { genre: "page", titre: "Par virement", retour: "#/conducteur/gains", fixe: true, html: `
      <div class="carte-b"><span class="cb-lg"></span><span class="cb-puce"></span><p class="cb-m"><span data-compte="${S.solde}">${S.solde}</span><small> €</small></p><p class="cb-n">${esc(COMPTES.conducteur.prenom)} ${esc(COMPTES.conducteur.nom)}<span>Vers le compte communiqué à adsmove</span></p></div>
      ${suivi([["", "Vous confirmez", "Maintenant"], ["", "adsmove émet le virement", "À la fin du mois"], ["", "Sur votre compte", "Selon les délais de votre banque"]])}`,
      pied: glisseur("Glisser pour confirmer", "virement") };
  },

  activites: () => {
    if (!S.solde) return aller("#/conducteur/gains");
    return { genre: "page", titre: "En activités", retour: "#/conducteur/gains", html: `
      <p class="lead">Vous avez <b>${eur(S.solde)}</b>. Choisissez une sortie : adsmove vous envoie le bon.</p>
      <div class="act-l">${PORTEFEUILLE.offres.map((o) => `<a class="act ${o.valeur > S.solde ? "off" : ""}" href="#/conducteur/activite/${o.id}"><span class="act-img"><img src="img/activites/${o.id}.svg" alt=""></span><span class="act-in"><span class="lt"><b>${esc(o.titre)}</b><span>${esc(o.sous)}</span></span><span class="act-p">${eur(o.valeur)}<small>/ ${o.unite}</small></span></span></a>`).join("")}</div>
      <p class="fine">Exemples sans marque : partenaires et valeurs annoncés prochainement.</p>` };
  },

  activite: (id) => {
    const o = PORTEFEUILLE.offres.find((x) => x.id === id);
    if (!o || !S.solde) return aller("#/conducteur/gains");
    const max = Math.floor(S.solde / o.valeur), q = Math.min(Math.max(1, S.qte || 1), Math.max(1, max));
    return { genre: "page", titre: o.titre, retour: "#/conducteur/activites", fixe: true, html: `
      <div class="act-hero"><img src="img/activites/${o.id}.svg" alt=""><span class="lt"><b>${esc(o.titre)}</b><span>${esc(o.sous)}</span></span></div>
      ${max ? `<div class="qte"><button type="button" data-act="qte" data-v="-1" ${q <= 1 ? "disabled" : ""} aria-label="Moins">−</button><span><b>${q}</b>${o.unite}${q > 1 ? "s" : ""}</span><button type="button" data-act="qte" data-v="1" ${q >= max ? "disabled" : ""} aria-label="Plus">+</button></div>
      <div class="calcul"><span>${q} × ${eur(o.valeur)}</span><b>${eur(q * o.valeur)}</b></div>
      <p class="fine ctr">Il vous restera ${eur(S.solde - q * o.valeur)} disponibles.</p>` : `<p class="lead">Il vous faut au moins ${eur(o.valeur)} pour cette sortie.</p>`}`,
      pied: max ? `${glisseur("Glisser pour confirmer", "activite", `data-id="${o.id}" data-q="${q}"`)}` : "" };
  },

  // ===== Annonceur =====
  annonceur: () => {
    if (S.annEtat !== "en_cours") {
      const demande = S.annEtat === "demandee";
      return { genre: "espace", titre: "Bonjour.", html: `
      <div class="attente"><span class="zero" data-compte="0">0</span><b class="titre sm">Campagne<br><em>active.</em></b>
        <p class="lead">${demande ? "C'est noté : adsmove vous appelle sous 24 h pour préparer votre campagne." : "Une nouvelle campagne ? adsmove vous appelle sous 24 h pour la préparer avec vous."}</p></div>`,
        pied: demande ? `<p class="fine ctr">${ic("check")} Demande envoyée</p>` : btn("Lancer une campagne", 'data-act="lancer"') };
    }
    const tot = jours(CAMPAGNE.debut, CAMPAGNE.fin), fait = Math.min(tot, Math.max(0, jours(CAMPAGNE.debut, aujourdhui)));
    return { genre: "espace", titre: "Votre campagne.", fixe: true, onglets: true, onglet: "campagne", html: `
      <div class="affiche-t"><img src="${C.voiture.photo}" alt="">${pastille("En cours", true)}<h2 class="titre">${esc(CAMPAGNE.produit)}</h2></div>
      <p class="per"><span>${court(CAMPAGNE.debut)}</span><i style="--w:${Math.round((fait / tot) * 100)}%"></i><span>${court(CAMPAGNE.fin)}</span></p>
      <div class="duo"><span><b>${VOITURES.length}</b><small>voitures</small></span><span><b>${esc(CAMPAGNE.format)}</b><small>format</small></span></div>
      <div class="total"><p class="eye">Kilomètres parcourus</p><p class="gros"><span data-compte="${totalKm()}">${nb(totalKm())}</span><small> km</small></p><a class="lien sm" href="#/annonceur/voitures">Voir chaque voiture</a></div>` };
  },

  voitures: () => ({ genre: "espace", titre: "Vos voitures.", onglets: true, onglet: "voitures", html: `
    ${VOITURES.map((v) => `<button type="button" class="vo2" data-act="feuille" data-f="voiture" data-n="${v.n}"><span class="vo-p">${SILHOUETTE}</span><span class="lt"><b>Voiture ${Number(v.n)}</b><span>${esc(v.modele)}</span></span><span class="vo-km">${km(v.km)}</span><span class="vo-o">${ic("plus2")}</span></button>`).join("")}
    <p class="fine">Sans nom, plaque ni trajet : les conducteurs restent anonymes. Kilomètres relevés au compteur.</p>` }),

  compteA: () => {
    const liste = [...(S.annEtat === "en_cours" ? [{ id: "en-cours", produit: CAMPAGNE.produit, debut: CAMPAGNE.debut, fin: CAMPAGNE.fin, visuel: C.voiture.photo, encours: true }] : []), ...ANCIENNES];
    return { genre: "page", titre: "Mon compte", retour: "#/annonceur", fixe: true, html: `
    <div class="moi"><span class="avatar xl">${esc(COMPTES.annonceur.entreprise[0])}</span><span class="lt"><b class="titre sm">${esc(COMPTES.annonceur.entreprise)}</b><span>Annonceur</span></span></div>
    <div class="carte">${ligne({ i: "user", small: "Contact", b: esc(COMPTES.annonceur.contact) })}${ligne({ i: "mail", small: "E-mail", b: esc(COMPTES.annonceur.email) })}</div>
    <p class="sec">Vos campagnes</p>
    <div class="defile campagnes">${liste.map((c) => `<a class="hc" href="#/annonceur/bilan/${c.id}"><span class="hc-img"><img src="${c.visuel}" alt=""></span><span class="lt"><b>${esc(c.produit)}</b><span>${court(c.debut)} – ${court(c.fin)}${c.encours ? " · en cours" : ""}</span></span>${chev}</a>`).join("")}</div>
    ${sortir}` };
  },

  bilan: (id) => {
    const enc = id === "en-cours";
    const c = enc ? { produit: CAMPAGNE.produit, debut: CAMPAGNE.debut, fin: CAMPAGNE.fin, voitures: VOITURES.length, km: totalKm(), format: CAMPAGNE.format, communes: communes(), visuel: C.voiture.photo } : ANCIENNES.find((x) => x.id === id);
    if (!c) return aller("#/annonceur/compte");
    const sem = Math.round(jours(c.debut, c.fin) / 7);
    return { genre: "page", titre: "Bilan", retour: "#/annonceur/compte", html: `
      <div class="affiche-t"><img src="${c.visuel}" alt="">${pastille(enc ? "En cours" : "Terminée", enc)}<h1 class="titre">${esc(c.produit)}</h1></div>
      <p class="lead">Du ${jm(c.debut)} au ${jm(c.fin)} · ${esc(c.format)}</p>
      <div class="rapport">
        <div><b data-compte="${c.km}">${nb(c.km)}</b><small>kilomètres${enc ? " à ce jour" : " parcourus"}</small></div>
        <div><b>${c.voitures}</b><small>voitures habillées</small></div>
        <div><b>${sem}</b><small>semaines de campagne</small></div>
        <div><b>${c.communes.length}</b><small>communes couvertes</small></div>
      </div>
      <p class="sec">Communes couvertes</p><p class="lead">${esc(c.communes.join(", "))}.</p>
      <p class="sec">Investissement</p><p class="lead">X € pour ${c.voitures} voitures pendant ${sem} semaines.</p>
      ${enc ? `<p class="fine">Le bilan complet est disponible à la fin de la campagne.</p>` : ""}`,
      pied: enc ? "" : `<a class="btn gh" href="docs/bilan-exemple.pdf" target="_blank" rel="noopener">Télécharger le bilan (PDF)</a>` };
  },
};

// ---------- Feuilles du bas : on les ferme en les tirant vers le bas ou en touchant à côté ----------
// Coordonnées d'adsmove : lues dans le fichier commun des infos entreprise ; inconnue = « X ».
const mailA = ENTREPRISE.email, telA = ENTREPRISE.telephone;
const contact = `<div class="carte noire">${ligne({ i: "mail", small: "E-mail", b: mailA ? `<a href="mailto:${esc(mailA)}">${esc(mailA)}</a>` : "X" })}${ligne({ i: "phone", small: "Téléphone", b: telA ? `<a href="tel:${esc(telA.replace(/[^+0-9]/g, ""))}">${esc(telA)}</a>` : "X" })}</div>`;
const suiviRetrait = (h) => h.type === "virement"
  ? [["fait", "Demande envoyée", `le ${jm(h.date)}`], [h.emis ? "fait" : "en", "Virement émis par adsmove", h.emis ? `le ${jm(h.emis)}` : "À la fin du mois"], [h.etat === "recu" ? "fait" : h.emis ? "en" : "", "Sur votre compte", h.etat === "recu" ? "Reçu" : "Selon les délais de votre banque"]]
  : [["fait", "Demande envoyée", `le ${jm(h.date)}`], [h.emis ? "fait" : "en", "Bon d'activité préparé", h.emis ? `le ${jm(h.emis)}` : "adsmove le réserve pour vous"], [h.emis ? "fait" : "", "Bon disponible", h.emis ? "Téléchargez-le ci-dessous" : "En PDF, ici même"]];
const F = {
  oubli: () => `<h2 class="titre sm">Mot de passe oublié</h2><p class="lead">Prévenez adsmove : nous vous renvoyons un code d'accès par e-mail, et vous choisissez un nouveau mot de passe.</p>${contact}`,
  refus: () => `<h2 class="titre sm">Pas disponible ?</h2><p class="lead">Appelez adsmove : nous cherchons avec vous une autre date de pose, ou une autre campagne.</p>${contact}`,
  pose: () => { const p = posePrevue(); return `<p class="eye">Pose de l'habillage · ${dans(jours(aujourdhui, p.date))}</p>
    <div class="rdv-g"><b>${jour(p.date)}</b><b>${jm(p.date)}</b><span>${heure(p.heure)}</span></div>
    <div class="carte noire adr-c">${adresse(C.atelier.nom, C.atelier.adresse)}</div>
    <p class="lead">Venez avec la voiture propre. Le poseur relève le compteur, puis pose l'habillage.</p>`; },
  retrait: () => { const r = C.retrait; return `<p class="eye">Retrait de l'habillage · ${dans(jours(aujourdhui, r.date))}</p>
    <div class="rdv-g"><b>${jour(r.date)}</b><b>${jm(r.date)}</b><span>${heure(r.heure)}</span></div>
    <div class="carte noire adr-c">${adresse(C.atelier.nom, C.atelier.adresse)}</div>
    <p class="lead">Le poseur relève le compteur, puis retire l'habillage. Votre voiture repart comme avant.</p>`; },
  photo: (id) => { const m = MISSIONS.find((x) => x.id === id); return `<h2 class="titre sm">${esc(m.titre)}</h2><p class="lead">${esc(m.preuve)}.</p>${photo("Ajouter la photo")}<p class="erreur" id="err"></p>${glisseur("Glisser pour envoyer", "photo", `data-id="${m.id}"`)}`; },
  recuperer: () => `<h2 class="titre sm">Récupérer ${eur(S.solde)}</h2><p class="lead">Comment voulez-vous recevoir vos gains ?</p>
    <div class="choix"><a class="ch" href="#/conducteur/virement"><span class="ri">${ic("banque")}</span><span class="lt"><b>Par virement</b><span>Sur votre compte bancaire</span></span>${chev}</a>
    <a class="ch" href="#/conducteur/activites"><span class="ri">${ic("cadeau")}</span><span class="lt"><b>En activités</b><span>Parc, cinéma, restaurant…</span></span>${chev}</a></div>`,
  demande: () => { const D = S.demande; return `<p class="eye">Demande en cours · ${eur(D.montant)}</p><h2 class="titre sm">${esc(D.libelle)}</h2>${suivi(suiviRetrait(D))}`; },
  historique: (i) => { const h = S.historique[Number(i)]; return `<p class="eye">${eur(h.montant)} · ${h.type === "virement" ? "virement" : "activité"}</p><h2 class="titre sm">${esc(h.libelle)}</h2>${suivi(suiviRetrait(h))}
    ${h.type === "virement" && h.etat === "envoye" ? btn("J'ai reçu le virement", `data-act="recu" data-n="${i}"`) : ""}
    ${h.type === "activite" ? `<a class="btn" href="docs/bon-exemple.pdf" target="_blank" rel="noopener">Télécharger mon bon (PDF)</a>` : ""}`; },
  voiture: (n) => { const v = VOITURES.find((x) => x.n === n); return `<div class="auto-f">${SILHOUETTE}</div><p class="eye">Voiture ${Number(v.n)}</p><h2 class="titre sm">${esc(v.modele)}</h2>
    <p class="gros sm"><span>${nb(v.km)}</span><small> km depuis la pose</small></p>
    <div class="carte noire">${ligne({ i: "pin", small: "Communes du conducteur", b: esc(v.communes.join(", ")) })}${ligne({ i: "cal", small: "Dernier relevé", b: `${jour(v.releve)} ${jm(v.releve)}` })}${ligne({ i: "car", small: "Habillée depuis", b: jm(CAMPAGNE.debut) })}</div>
    <p class="fine">Sans nom, plaque ni trajet : le conducteur reste anonyme.</p>`; },
  lancer: () => `<h2 class="titre sm">Lancer une campagne</h2><p class="lead">adsmove vous appelle sous 24 h pour comprendre votre objectif et vous proposer une campagne.</p>${glisseur("Glisser pour demander", "lancer")}<button type="button" class="lien" data-act="fermer">Annuler</button>`,
};
function ouvrir(nom, arg) {
  const f = $("#feuille");
  $(".fe-corps", f).innerHTML = F[nom](arg);
  f.hidden = false;
  $(".fe-panneau", f).style.transform = "";
  glisse(f);
  requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add("on")));
}
function fermer() {
  const f = $("#feuille");
  f.classList.remove("on");
  $(".fe-panneau", f).style.transform = "";
  setTimeout(() => { if (!f.classList.contains("on")) f.hidden = true; }, 450);
}
// Tirer la feuille vers le bas pour la fermer.
{
  const pan = $(".fe-panneau");
  let y0 = null, dy = 0;
  pan.addEventListener("pointerdown", (e) => { if (e.target.closest("button,a,input,label,.glisse")) return; y0 = e.clientY; dy = 0; pan.classList.add("tire"); pan.setPointerCapture(e.pointerId); });
  pan.addEventListener("pointermove", (e) => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); pan.style.transform = `translateY(${dy}px)`; });
  const fin = () => { if (y0 == null) return; y0 = null; pan.classList.remove("tire"); if (dy > 90) fermer(); else pan.style.transform = ""; };
  pan.addEventListener("pointerup", fin);
  pan.addEventListener("pointercancel", fin);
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
  [/^#\/conducteur\/missions$/, () => E.missions(), 3, "conducteur", "en_cours"],
  [/^#\/conducteur\/mission\/([a-z]+)$/, (m) => E.mission(m[1]), 4, "conducteur", "en_cours"],
  [/^#\/conducteur\/compte$/, () => E.compteC(), 4, "conducteur"],
  [/^#\/conducteur\/gains$/, () => E.gains(), 5, "conducteur"],
  [/^#\/conducteur\/virement$/, () => E.virement(), 6, "conducteur"],
  [/^#\/conducteur\/activites$/, () => E.activites(), 6, "conducteur"],
  [/^#\/conducteur\/activite\/([a-z]+)$/, (m) => E.activite(m[1]), 7, "conducteur"],
  [/^#\/annonceur$/, () => E.annonceur(), 3, "annonceur"],
  [/^#\/annonceur\/voitures$/, () => E.voitures(), 3, "annonceur", "en_cours"],
  [/^#\/annonceur\/compte$/, () => E.compteA(), 4, "annonceur"],
  [/^#\/annonceur\/bilan\/([a-z-]+)$/, (m) => E.bilan(m[1]), 5, "annonceur"],
];
const ESPACE = { conducteur: "#/conducteur", annonceur: "#/annonceur" };
const ONGLETS = {
  conducteur: [["accueil", "#/conducteur", "home", "Accueil"], ["missions", "#/conducteur/missions", "star", "Missions"]],
  annonceur: [["campagne", "#/annonceur", "home", "Campagne"], ["voitures", "#/annonceur/voitures", "car", "Voitures"]],
};
let profondeur = -1;
function aller(h) { if (location.hash === h) afficher(); else location.hash = h; return null; }

function afficher() {
  const h = location.hash || "#/";
  const r = ROUTES.find(([re]) => re.test(h));
  if (!r) return aller("#/");
  const [re, fn, prof, role, besoin] = r;
  if (role && S.session?.role !== role) return aller(S.session ? ESPACE[S.session.role] : "#/");
  if (!role && prof < 3 && S.session && !DEMO) return aller(ESPACE[S.session.role]);
  if (besoin && (role === "conducteur" ? S.etat : S.annEtat) !== besoin) return aller(ESPACE[role]);
  const v = fn(h.match(re));
  if (!v) return;
  const qui = S.session?.role;
  const avatar = `<a class="avatar" href="${ESPACE[qui]}/compte" aria-label="Mon compte">${esc(qui === "annonceur" ? COMPTES.annonceur.entreprise[0] : COMPTES.conducteur.prenom[0])}</a>`;
  const tete = v.genre === "espace" ? `<header class="haut haut-t"><h1 class="titre">${v.titre}</h1>${avatar}</header>`
    : v.genre === "page" ? `<header class="haut"><a class="rond" href="${v.retour}" aria-label="Retour">${ic("back")}</a><span class="ht">${esc(v.titre || "")}</span><span class="vide-40"></span></header>` : "";
  const el = document.createElement("section");
  el.className = `ecran frais ${prof > profondeur && profondeur >= 0 && v.genre === "page" ? "entre" : ""}`;
  el.innerHTML = v.genre === "porte" ? v.html : `${tete}<div class="corps ${v.fixe ? "fixe" : ""}">${v.html}</div>${v.pied ? `<div class="pied">${v.pied}</div>` : ""}`;
  $("#vue").replaceChildren(el);
  profondeur = prof;
  const tabs = v.genre === "espace" && v.onglets;
  $("#app").classList.toggle("avec-onglets", !!tabs);
  $("#onglets").innerHTML = tabs ? ONGLETS[qui].map(([k, href, i, t]) => `<a href="${href}" class="${v.onglet === k ? "on" : ""}">${ic(i)}<span>${t}</span></a>`).join("") : "";
  $("#onglets").style.setProperty("--n", tabs ? ONGLETS[qui].length : 2);
  compter(el);
  glisse(el);
  fermer();
  panneau();
}

// ---------- Actions ----------
const hache = async (txt) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const erreur = (txt) => { const e = $("#err"); if (e) e.textContent = txt; };
const copier = (txt, ok) => { const fin = () => message(ok); if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(fin, fin); else fin(); };
const regles = () => {
  const f = $("#f-mdp");
  if (!f) return;
  const a = f.a.value, b = f.b.value, ok = { long: a.length >= 8, chiffre: /\d/.test(a), pareil: a.length > 0 && a === b };
  document.querySelectorAll("#regles li").forEach((li) => li.classList.toggle("ok", ok[li.dataset.r]));
  $("#ok-mdp").disabled = !Object.values(ok).every(Boolean);
};
// Les grands chiffres comptent jusqu'à leur valeur à l'arrivée de l'écran, comme les montants du site.
function compter(root) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  root.querySelectorAll("[data-compte]").forEach((el) => {
    const v = Number(el.dataset.compte), t0 = performance.now(), d = 1100;
    const pas = (t) => { const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 4); el.textContent = nb(v * e); if (p < 1) requestAnimationFrame(pas); };
    requestAnimationFrame(pas);
  });
}
// Glisser pour valider : le rond suit le doigt ; au bout, l'action part.
function glisse(root) {
  root.querySelectorAll(".glisse").forEach((g) => {
    const b = g.querySelector(".gl-b");
    let x0 = null, max = 0;
    const pos = (p) => g.style.setProperty("--p", p);
    const ok = () => { pos(1); g.classList.add("ok"); setTimeout(() => fini(g), 280); };
    b.addEventListener("pointerdown", (e) => { x0 = e.clientX; max = g.clientWidth - b.offsetWidth - 12; b.setPointerCapture(e.pointerId); g.classList.add("tire"); });
    b.addEventListener("pointermove", (e) => { if (x0 == null) return; pos(Math.max(0, Math.min(1, (e.clientX - x0) / max))); });
    const lache = () => { if (x0 == null) return; x0 = null; g.classList.remove("tire"); if (Number(g.style.getPropertyValue("--p")) > 0.85) ok(); else pos(0); };
    b.addEventListener("pointerup", lache);
    b.addEventListener("pointercancel", lache);
    b.addEventListener("keydown", (e) => { if (e.key === "Enter") ok(); });
  });
}
function fini(g) {
  const a = g.dataset.fin;
  if (a === "accepter") { S.etat = "pose_prevue"; message("Campagne acceptée. À bientôt à l'atelier."); }
  if (a === "activer") { S.missions[g.dataset.id] = { etat: "active", date: aujourdhui }; message("Bonus activé."); }
  if (a === "photo") {
    if (!$('#feuille input[type="file"]').files.length) { g.classList.remove("ok"); g.style.setProperty("--p", 0); return erreur("Ajoutez d'abord la photo de la voiture."); }
    S.missions[g.dataset.id] = { etat: "envoyee", date: aujourdhui }; message("Photo envoyée.");
  }
  if (a === "virement") { S.demande = { type: "virement", libelle: "Virement bancaire", montant: S.solde, date: aujourdhui }; S.solde = 0; message("Demande de virement envoyée."); garder(); return aller("#/conducteur/gains"); }
  if (a === "activite") {
    const o = PORTEFEUILLE.offres.find((x) => x.id === g.dataset.id), q = Number(g.dataset.q);
    S.demande = { type: "activite", libelle: `${o.titre} · ${q} ${o.unite}${q > 1 ? "s" : ""}`, montant: q * o.valeur, date: aujourdhui };
    S.solde -= q * o.valeur; S.qte = 1; message("Demande envoyée à adsmove."); garder(); return aller("#/conducteur/gains");
  }
  if (a === "lancer") { S.annEtat = "demandee"; message("C'est noté. adsmove vous appelle sous 24 h."); }
  garder();
  afficher();
}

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
});

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const a = el.dataset.act;
  if (a === "fermer") fermer();
  if (a === "feuille") ouvrir(el.dataset.f, el.dataset.n);
  if (a === "offre") ouvrir("offre", el.dataset.v);
  if (a === "lancer") ouvrir("lancer");
  if (a === "copier") copier(el.dataset.txt, el.dataset.ok || "Adresse copiée.");
  if (a === "qte") { S.qte = Math.max(1, (S.qte || 1) + Number(el.dataset.v)); afficher(); }
  if (a === "recu") { const h = S.historique[Number(el.dataset.n)]; h.etat = "recu"; garder(); fermer(); afficher(); message("Virement marqué comme reçu."); }
  if (a === "voir") {
    const i = el.parentElement.querySelector("input"), vu = i.type === "password";
    i.type = vu ? "text" : "password";
    el.innerHTML = ic(vu ? "cache" : "oeil");
    el.setAttribute("aria-label", vu ? "Masquer le mot de passe" : "Afficher le mot de passe");
  }
  if (a === "sortir") { S.session = null; garder(); aller("#/"); }
  if (a === "demo") $("#demo").classList.toggle("ouvert");
  if (a.startsWith("d-")) setTimeout(() => $("#demo").classList.remove("ouvert"), 250);
  if (a === "d-role") { const r = el.dataset.v; S.session = r ? { role: r } : null; garder(); aller(r ? ESPACE[r] : "#/"); }
  if (a === "d-etat") { S.etat = el.dataset.v; S.session = { role: "conducteur" }; garder(); aller("#/conducteur"); }
  if (a === "d-ann") { S.annEtat = el.dataset.v; S.session = { role: "annonceur" }; garder(); aller("#/annonceur"); }
  if (a === "d-avance") { if (S.demande) { const D = S.demande; S.historique.unshift({ ...D, emis: aujourdhui, etat: D.type === "virement" ? "envoye" : "pret" }); S.demande = null; garder(); afficher(); message(D.type === "virement" ? "adsmove a émis le virement." : "Le bon d'activité est prêt."); } }
  if (a === "d-raz-m") { S.missions = {}; S.solde = PORTEFEUILLE.solde; S.demande = null; S.historique = []; garder(); afficher(); }
  if (a === "d-mois") { S.solde += C.minimum; garder(); afficher(); message(`Fin du mois : + ${eur(C.minimum)} disponibles.`); }
  if (a === "d-remplir") {
    const f = $("#f-cx");
    if (!f) return aller(`#/connexion/${el.dataset.v}`);
    const R = f.dataset.role;
    f.email.value = COMPTES[R].email;
    f.secret.value = S.mdp[R] ? "" : COMPTES[R].code;
    if (S.mdp[R]) erreur("Code déjà utilisé : tapez le mot de passe choisi.");
  }
  if (a === "d-reset") { S = neuf(); garder(); aller("#/"); message("Démo remise à zéro."); }
});
document.addEventListener("input", (ev) => { if (ev.target.closest("#f-mdp")) regles(); });
document.addEventListener("change", (ev) => {
  if (ev.target.matches('[data-act="photo"]') && ev.target.files.length) { $("#ph-l").textContent = "Photo ajoutée"; $("#ph-e").textContent = ev.target.files[0].name.slice(0, 18); }
});

// ---------- Panneau de démo (il n'existe pas dans l'application réelle) ----------
function panneau() {
  const d = $("#demo");
  if (!d || DEMO) return;
  const b = (label, act, v, on) => `<button type="button" data-act="${act}" data-v="${v}" class="${on ? "on" : ""}">${label}</button>`;
  const r = S.session?.role ?? "";
  const cx = (location.hash.match(/connexion\/(\w+)/) || [])[1];
  d.innerHTML = `<strong>Démo</strong><p>Ces réglages n'existent pas dans l'application réelle.</p>
    <div class="grp"><span>Accès</span><div class="opts">${b("Annonceur", "d-role", "annonceur", r === "annonceur")}${b("Conducteur", "d-role", "conducteur", r === "conducteur")}${b("Déconnecté", "d-role", "", !r)}</div></div>
    <div class="grp"><span>Conducteur</span><div class="opts">${b("Sans campagne", "d-etat", "sans", S.etat === "sans")}${b("Proposition", "d-etat", "proposition", S.etat === "proposition")}${b("Pose prévue", "d-etat", "pose_prevue", S.etat === "pose_prevue")}${b("En cours", "d-etat", "en_cours", S.etat === "en_cours")}${b("Dépose faite", "d-etat", "terminee", S.etat === "terminee")}</div>
      <div class="opts">${b("adsmove : virement émis ou bon prêt", "d-avance", "", false)}${b("Fin du mois : + 75 €", "d-mois", "", false)}${b("Missions et gains à zéro", "d-raz-m", "", false)}</div></div>
    <div class="grp"><span>Annonceur</span><div class="opts">${b("Campagne en cours", "d-ann", "en_cours", S.annEtat === "en_cours")}${b("Aucune campagne", "d-ann", "aucune", S.annEtat !== "en_cours")}</div></div>
    <div class="grp"><span>Identifiants de démo</span><p>Annonceur : ${esc(COMPTES.annonceur.email)} · code ${esc(COMPTES.annonceur.code)}<br>Conducteur : ${esc(COMPTES.conducteur.email)} · code ${esc(COMPTES.conducteur.code)}</p>
      ${cx ? `<div class="opts">${b("Remplir la connexion", "d-remplir", cx, false)}</div>` : ""}</div>
    <div class="opts">${b("Tout remettre à zéro", "d-reset", "", false)}</div>`;
}

const horloge = () => { const c = $("#clock"); if (c) c.textContent = new Date().toTimeString().slice(0, 5).replace(/^0/, ""); };
horloge();
setInterval(horloge, 30000);
addEventListener("hashchange", afficher);
afficher();
