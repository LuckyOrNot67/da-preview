// adsmove · application · deux accès : annonceur et conducteur.
// Les comptes sont créés par adsmove. À la validation, la personne reçoit par e-mail son code d'accès ;
// à la première connexion, elle choisit son mot de passe. Rien n'est modifiable dans l'app : on contacte adsmove.
// Conducteur : sans campagne → proposition (adsmove appelle, le conducteur accepte en glissant) → pose prévue → campagne en cours.
// En pause (fichiers *-v3) : parcourir les campagnes, candidater, réserver soi-même son créneau.
import { COMPTES, CAMPAGNE, CONDUCTEUR, MISSIONS, VOITURES, SEMAINES, PORTEFEUILLE, aujourdhui } from "./donnees.js";

const $ = (s, r = document) => r.querySelector(s);
const CLE = "adsmove-app-v6";
const neuf = () => ({ v: 6, retire: null, session: null, mdp: { conducteur: null, annonceur: null }, etat: "en_cours", releves: [], missions: {} });
let S = charger();
function charger() {
  try { const x = JSON.parse(localStorage.getItem(CLE) || "null"); return x && x.v === 6 ? { ...neuf(), ...x } : neuf(); } catch { return neuf(); }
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
  copie: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
  banque: '<path d="M3 10l9-6 9 6M5 10v8M19 10v8M9.5 10v8M14.5 10v8M3 20h18"/>', cadeau: '<rect x="3" y="9" width="18" height="4" rx="1"/><path d="M5 13v8h14v-8M12 9v12M12 9C10 5 6 5 7 8s5 1 5 1 4 2 5-1-3-3-5 1"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 5v14M17 5v14M3 10h4M3 14h4M17 10h4M17 14h4"/>', resto: '<path d="M7 3v8a2 2 0 002 2v8M7 3v6M10 3v6M17 3c-2 2-2 6 0 8v10"/>',
  cible: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>', fl: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  oeil2: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', grille: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
};
const SILHOUETTE = `<svg class="sil" viewBox="0 0 120 50" aria-hidden="true"><path class="sil-c" d="M5 37c0-4 1-7 4-9l9-6c3-2 6-3 10-4l12-6c4-2 8-3 13-3h22c6 0 11 2 15 6l8 7c7 1 13 3 15 7 1 2 1 5 1 8H5z"/><path class="sil-v" d="M44 14l-14 8h24V11c-4 0-7 1-10 3zM58 11v11h27l-6-7c-3-3-6-4-10-4z"/><path class="sil-b" d="M64 37l22-26h12L76 37z"/><circle class="sil-r" cx="30" cy="38" r="8"/><circle class="sil-r" cx="94" cy="38" r="8"/><circle class="sil-j" cx="30" cy="38" r="3.2"/><circle class="sil-j" cx="94" cy="38" r="3.2"/></svg>`;
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n] ?? ""}</svg>`;
const btn = (label, attrs = "", cls = "") => `<button class="btn ${cls}" ${attrs}>${label}</button>`;
const lien = (label, href, cls = "") => `<a class="btn ${cls}" href="${href}">${label}</a>`;
const ligne = ({ i, small, b, span, droite = "", href }) => {
  const [o, f] = href ? [`a href="${href}"`, "a"] : ["div", "div"];
  return `<${o} class="ligne">${i ? `<span class="ri">${ic(i)}</span>` : ""}<span class="lt">${small ? `<small>${small}</small>` : ""}<b>${b}</b>${span ? `<span>${span}</span>` : ""}</span>${droite}${href ? `<svg class="ic chev" viewBox="0 0 24 24">${P.chev}</svg>` : ""}</${f}>`;
};
const secret = (name, label, auto) => `<label class="champ"><span class="ri">${ic("lock")}</span><span class="cf"><small>${label}</small><input name="${name}" type="password" autocomplete="${auto}" required></span><button type="button" class="oeil" data-act="voir" aria-label="Afficher le mot de passe">${ic("oeil")}</button></label>`;
const photo = (label) => `<label class="photo">${ic("camera")}<span id="ph-l">${label}</span><em id="ph-e">obligatoire</em><input type="file" accept="image/*" capture="environment" name="photo" data-act="photo"></label>`;
const sortir = `<button type="button" class="sortir" data-act="sortir">Se déconnecter</button>`;
const pastille = (txt, on) => `<span class="pastille ${on ? "on" : ""}">${on ? "<i></i>" : ""}${txt}</span>`;
const adresse = (nom, adr) => `<div class="adr"><span class="lt"><b>${esc(nom)}</b><span>${esc(adr)}</span></span><button type="button" class="copie" data-act="copier" data-txt="${esc(adr)}">${ic("copie")}<span>Copier</span></button></div>`;
const quand = (iso, h) => `<p class="quand"><span>${jour(iso)} ${jm(iso)}</span><span>${heure(h)}</span></p>`;

// ---------- Données dérivées ----------
const C = CONDUCTEUR;
const dernier = () => [...C.releves, ...S.releves].at(-1);
const avance = (debut, fin) => { const tot = jours(debut, fin), fait = Math.min(tot, Math.max(0, jours(debut, aujourdhui))); return { tot, fait, reste: tot - fait }; };
const totalKm = () => VOITURES.reduce((s, v) => s + v.km, 0);
const communes = () => [...new Set(VOITURES.flatMap((v) => v.communes))];
const kmMission = () => { const m = MISSIONS.find((x) => x.id === "km"); return Math.max(m.fait, dernier().km - C.releves[0].km); };
const etatMission = (id) => S.missions[id];
const ouvertes = () => MISSIONS.filter((m) => !etatMission(m.id));
const posePrevue = () => C.posePrevue;
const retraitPrevu = () => isoDe(ms(C.posePrevue.date) + CAMPAGNE.mois * 30 * JOUR);

// ---------- Écrans ----------
// genre : porte (plein écran), page (retour en haut à gauche), espace (titre et avatar sur la même ligne, menu du bas)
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
      pied: `<p class="fine ctr">En glissant, vous acceptez la campagne et le rendez-vous de pose.</p><div class="glisse" data-act="accepter"><span class="gl-l">Glisser pour accepter</span><button type="button" class="gl-b" aria-label="Accepter la campagne (Entrée)">${ic("fl")}</button></div><button type="button" class="lien" data-act="feuille" data-f="refus">Je ne suis pas disponible</button>` };
    }

    if (e === "pose_prevue") {
      const p = posePrevue(), j = Math.max(0, jours(aujourdhui, p.date));
      return { genre: "espace", titre: bonjour, fixe: true, html: `
      ${tete(pastille("Acceptée"))}
      <section class="decompte"><p class="eye">Votre pose</p>
        <p class="j"><b data-compte="${j}">${j}</b><span>jour${j > 1 ? "s" : ""}<br>avant la pose</span></p>
        <p class="quand"><span>${jour(p.date)} ${jm(p.date)}</span><span>${heure(p.heure)}</span></p>
        ${adresse(C.atelier.nom, C.atelier.adresse)}</section>` };
    }

    // en cours : la voiture, la campagne, l'argent du mois, le retrait. Tout tient sur l'écran.
    const gagne = C.minimum + C.bonusDuMois, n = ouvertes().length, r = C.retrait;
    return { genre: "espace", titre: bonjour, fixe: true, onglets: true, onglet: "accueil", html: `
      ${tete(pastille("En campagne", true))}
      <section class="gain-mois"><p class="eye">Gains de ${date(aujourdhui, { month: "long" })}</p><p class="gros"><span data-compte="${gagne}">${gagne}</span><small> €</small></p></section>
      <button type="button" class="rang" data-act="feuille" data-f="retrait"><span class="ri">${ic("cal")}</span><span class="lt"><small>Retrait de l'habillage</small><b>${jour(r.date)} ${jm(r.date)} · ${heure(r.heure)}</b></span><svg class="ic chev" viewBox="0 0 24 24">${P.chev}</svg></button>
      <a class="appel" href="#/conducteur/missions"><span><b>${n} mission${n > 1 ? "s" : ""} pour gagner plus</b>jusqu'à ${eur(C.maximum - C.minimum)} de bonus ce mois-ci</span>${ic("fl")}</a>` };
  },

  missions: () => {
    const rang = (m) => { const st = etatMission(m.id);
      return `<a class="mi" href="#/conducteur/mission/${m.id}"><span class="mi-ic">${ic(m.ic)}</span><span class="lt"><b>${esc(m.titre)}</b><span>${st ? `<em class="ok">${ic("check")}${esc(st)}</em>` : esc(m.quand)}</span></span><span class="mi-g">${esc(m.gain)}</span><svg class="ic chev" viewBox="0 0 24 24">${P.chev}</svg></a>`; };
    return { genre: "espace", titre: "Missions.", onglets: true, onglet: "missions", html: `<div class="liste">${MISSIONS.map(rang).join("")}</div>` };
  },

  mission: (id) => {
    const m = MISSIONS.find((x) => x.id === id);
    if (!m) return aller("#/conducteur/missions");
    const st = etatMission(id), fin = isoDe(new Date(new Date(aujourdhui).getFullYear(), new Date(aujourdhui).getMonth() + 1, 0, 12));
    const etatTxt = m.type === "km" ? `Bonus activé. Il sera validé avec votre relevé de compteur du ${jm(fin)}.` : m.type === "photo" ? "Photo envoyée. adsmove la vérifie, puis le bonus s'ajoute à vos gains." : "Lien copié. Le bonus s'ajoute dès la première pose du conducteur invité.";
    return { genre: "page", titre: "", retour: "#/conducteur/missions", html: `
      <div class="mi-tete"><span class="mi-ic xl">${ic(m.ic)}</span><p class="mi-prix">${esc(m.gain)}</p></div>
      <h1 class="titre">${esc(m.titre)}.</h1>
      <p class="lead">${esc(m.resume)}</p>
      <div class="puces"><span class="puce">${ic("cal")}${esc(m.quand)}</span><span class="puce">${ic("check")}${esc(m.preuve)}</span></div>
      <ol class="etapes">${m.etapes.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
      ${st ? `<div class="fait">${ic("check")}<span>${etatTxt}</span></div>` : ""}`,
      pied: st ? "" : btn(m.action, `data-act="mission" data-id="${m.id}"`) };
  },

  compteC: () => {
    const d = PORTEFEUILLE.disponible;
    return { genre: "page", titre: "Mon compte", retour: "#/conducteur", html: `
    <div class="moi"><span class="avatar xl">${esc(COMPTES.conducteur.prenom[0])}</span><span class="lt"><b class="titre sm">${esc(COMPTES.conducteur.prenom)} ${esc(COMPTES.conducteur.nom)}</b><span>Conducteur</span></span></div>
    <a class="porte-monnaie" href="#/conducteur/gains"><span><small>Mes gains disponibles</small><b>${S.retire ? "0 €" : eur(d.montant)}</b></span><span class="pm-a">${S.retire ? "Demande envoyée" : "Récupérer"}${ic("fl")}</span></a>
    <div class="carte">${ligne({ i: "mail", small: "E-mail", b: esc(COMPTES.conducteur.email) })}${ligne({ i: "phone", small: "Téléphone", b: esc(C.telephone) })}${ligne({ i: "car", small: "Voiture", b: esc(C.voiture.modele), span: String(C.voiture.annee) })}${ligne({ i: "pin", small: "Communes", b: esc(C.communes.join(", ")) })}</div>
    <div class="note">${ic("info")}<span>Une information à changer ? Prévenez adsmove : nous la mettons à jour pour vous.</span></div>
    <a class="lien" href="../confidentialite/" target="_blank" rel="noopener">Vos données personnelles</a>
    ${sortir}` };
  },

  gains: () => {
    const d = PORTEFEUILLE.disponible, dispo = S.retire ? 0 : d.montant;
    return { genre: "page", titre: "Mes gains", retour: "#/conducteur/compte", html: `
      <p class="eye">Disponible</p>
      <p class="gros"><span data-compte="${dispo}">${dispo}</span><small> €</small></p>
      <p class="lead">${dispo ? `Vos gains de ${d.mois} sont validés. Choisissez comment les recevoir.` : S.retire ? `Demande envoyée : ${S.retire}. adsmove s'en occupe.` : "Vos gains sont validés à la fin de chaque mois, avec votre relevé de compteur."}</p>
      ${dispo ? `<div class="choix">
        <button type="button" class="ch" data-act="feuille" data-f="virement"><span class="ri">${ic("banque")}</span><span class="lt"><b>Par virement</b><span>Sur votre compte bancaire</span></span><svg class="ic chev" viewBox="0 0 24 24">${P.chev}</svg></button>
        <button type="button" class="ch" data-act="feuille" data-f="activites"><span class="ri">${ic("cadeau")}</span><span class="lt"><b>En activités</b><span>Chez nos partenaires</span></span><svg class="ic chev" viewBox="0 0 24 24">${P.chev}</svg></button>
      </div>` : ""}
      <p class="sec">Ce mois-ci</p>
      <p class="fine">${S.etat === "en_cours" ? `${eur(C.minimum + C.bonusDuMois)} en cours pour ${date(aujourdhui, { month: "long" })}, validés avec votre relevé de fin de mois.` : "Rien en cours pour l'instant."}</p>` };
  },

  // ===== Annonceur =====
  annonceur: () => {
    const a = avance(CAMPAGNE.debut, CAMPAGNE.fin), der = SEMAINES.at(-1), slots = 8;
    const barres = Array.from({ length: slots }, (_, i) => SEMAINES[SEMAINES.length - slots + i] ?? null);
    const maxS = Math.max(...SEMAINES);
    return { genre: "espace", titre: "Votre campagne.", onglets: true, onglet: "campagne", html: `
      <div class="vitrine"><img src="${C.voiture.photo}" alt=""></div>
      <div class="vit-in">${pastille("En cours", true)}<h2 class="titre">${esc(CAMPAGNE.produit)}</h2><p>${VOITURES.length} voitures à vos couleurs · encore ${a.reste} jours</p></div>
      <section class="bloc">
        <p class="eye">Kilomètres parcourus</p>
        <p class="gros"><span data-compte="${totalKm()}">${nb(totalKm())}</span><small> km</small></p>
        <div class="bougies">${barres.map((v, i) => v == null ? "<span></span>" : `<span class="${i === slots - 1 ? "der" : ""}" style="--h:${(v / maxS).toFixed(3)}"><i></i><small>S${SEMAINES.length - slots + i + 1}</small></span>`).join("")}</div>
        <p class="j-l"><span>+ ${nb(der)} km la semaine dernière</span><span>par semaine</span></p>
      </section>
      <section class="bloc">
        <p class="eye">Visibilité estimée</p>
        <p class="gros sm">X<small> vues</small></p>
        <p class="fine">Estimation à partir des kilomètres parcourus en ville. Méthode de calcul détaillée dans votre bilan.</p>
      </section>
      <a class="appel" href="#/annonceur/voitures"><span><b>${VOITURES.length} voitures en circulation</b>Voir les kilomètres de chaque voiture</span>${ic("fl")}</a>` };
  },

  voitures: () => {
    // Où roulent les voitures : chaque voiture compte pour moitié dans ses deux communes.
    const z = {};
    VOITURES.forEach((v) => v.communes.forEach((c) => { z[c] = (z[c] || 0) + v.km / v.communes.length; }));
    const zones = Object.entries(z).sort((a, b) => b[1] - a[1]), maxZ = zones[0][1], tot = totalKm();
    return { genre: "espace", titre: "Vos voitures.", onglets: true, onglet: "voitures", html: `
      <p class="sec">Où elles roulent</p>
      <div class="zones">${zones.slice(0, 6).map(([c, k]) => `<div class="zo"><span class="zo-t"><b>${esc(c)}</b><span>${Math.round((k / tot) * 100)} %</span></span><span class="zo-b"><i style="--w:${((k / maxZ) * 100).toFixed(1)}%"></i></span></div>`).join("")}</div>
      <p class="fine">Part des kilomètres par commune, d'après les communes déclarées par les conducteurs.</p>
      <p class="sec">Les ${VOITURES.length} voitures</p>
      <div class="garage">${[...VOITURES].sort((a, b) => b.km - a.km).map((v) => `<button type="button" class="auto" data-act="feuille" data-f="voiture" data-n="${v.n}">${SILHOUETTE}<b>${km(v.km)}</b><span>${esc(v.communes.join(" · "))}</span><small>Voiture ${Number(v.n)}</small></button>`).join("")}</div>
      <p class="fine">Sans nom, plaque ni trajet : les conducteurs restent anonymes. Kilomètres relevés au compteur, sans GPS.</p>` };
  },

  infos: () => {
    const a = avance(CAMPAGNE.debut, CAMPAGNE.fin);
    return { genre: "espace", titre: "Infos.", onglets: true, onglet: "infos", html: `
      <section class="periode"><p class="eye">${esc(CAMPAGNE.produit)} · ${esc(CAMPAGNE.annonceur)}</p>
        <p class="per"><span>${court(CAMPAGNE.debut)}</span><i></i><span>${court(CAMPAGNE.fin)}</span></p>
        <p class="fine">Fin estimée ${dans(a.reste)}, le ${jour(CAMPAGNE.fin).toLowerCase()} ${jm(CAMPAGNE.fin)}.</p></section>
      <div class="trio"><span><b>${esc(CAMPAGNE.format)}</b><small>format</small></span><span><b>${VOITURES.length}</b><small>voitures</small></span><span><b>${CAMPAGNE.mois} mois</b><small>de campagne</small></span></div>
      <p class="sec">Habillage</p><p class="lead">${esc(CAMPAGNE.surfaces)}.</p>
      <p class="sec">Communes visées</p><div class="puces">${communes().map((c) => `<span class="puce">${esc(c)}</span>`).join("")}</div>
      <p class="sec">Bilan</p><p class="lead">Envoyé à la fin de la campagne : kilomètres, communes couvertes et visibilité estimée.</p>
      <div class="note">${ic("info")}<span>Un changement à faire sur la campagne ? Prévenez adsmove.</span></div>` };
  },

  compteA: () => ({ genre: "page", titre: "Mon compte", retour: "#/annonceur", html: `
    <div class="moi"><span class="avatar xl">${esc(COMPTES.annonceur.entreprise[0])}</span><span class="lt"><b class="titre sm">${esc(COMPTES.annonceur.entreprise)}</b><span>Annonceur</span></span></div>
    <div class="carte">${ligne({ i: "user", small: "Contact", b: esc(COMPTES.annonceur.contact) })}${ligne({ i: "mail", small: "E-mail", b: esc(COMPTES.annonceur.email) })}</div>
    <div class="note">${ic("info")}<span>Une information à changer ? Prévenez adsmove : nous la mettons à jour pour vous.</span></div>
    ${sortir}` }),
};

// ---------- Feuilles du bas ----------
const contact = `<div class="carte noire">${ligne({ i: "mail", small: "E-mail", b: "X" })}${ligne({ i: "phone", small: "Téléphone", b: "X" })}</div>`;
const F = {
  retrait: () => { const r = C.retrait; return `<p class="eye">Retrait de l'habillage, ${dans(jours(aujourdhui, r.date))}</p>${quand(r.date, r.heure)}${adresse(C.atelier.nom, C.atelier.adresse)}<p class="fine">Le poseur relève le compteur, puis retire l'habillage.</p>${btn("Fermer", 'data-act="fermer"', "gh")}`; },
  virement: () => `<h2 class="titre sm">Par virement</h2><p class="lead">${eur(PORTEFEUILLE.disponible.montant)} envoyés sur le compte bancaire que vous avez communiqué à adsmove.</p>${btn("Confirmer le virement", 'data-act="retirer" data-v="par virement"')}${btn("Annuler", 'data-act="fermer"', "gh")}`,
  activites: () => `<h2 class="titre sm">En activités</h2><p class="lead">Échangez vos ${eur(PORTEFEUILLE.disponible.montant)} contre une sortie chez un partenaire adsmove.</p>
    <div class="carte noire">${PORTEFEUILLE.activites.map((a) => `<button type="button" class="ligne" data-act="retirer" data-v="en activité, ${esc(a.titre.toLowerCase())}"><span class="ri">${ic(a.ic)}</span><span class="lt"><b>${esc(a.titre)}</b><span>${esc(a.texte)}</span></span><svg class="ic chev" viewBox="0 0 24 24">${P.chev}</svg></button>`).join("")}</div>
    <p class="fine">Partenaires annoncés prochainement.</p>${btn("Annuler", 'data-act="fermer"', "gh")}`,
  voiture: (n) => { const v = VOITURES.find((x) => x.n === n); return `<div class="auto-f">${SILHOUETTE}</div><h2 class="titre sm">Voiture ${Number(v.n)}</h2>
    <div class="carte noire">${ligne({ i: "gauge", small: "Kilomètres depuis la pose", b: km(v.km) })}${ligne({ i: "pin", small: "Communes", b: esc(v.communes.join(", ")) })}${ligne({ i: "cal", small: "Dernier relevé", b: `${jour(v.releve)} ${jm(v.releve)}` })}</div>
    <p class="fine">Sans nom, plaque ni trajet : le conducteur reste anonyme.</p>${btn("Fermer", 'data-act="fermer"', "gh")}`; },
  oubli: () => `<h2 class="titre sm">Mot de passe oublié</h2><p class="lead">Prévenez adsmove : nous vous renvoyons un code d'accès par e-mail, et vous choisissez un nouveau mot de passe.</p>${contact}${btn("Fermer", 'data-act="fermer"', "gh")}`,
  refus: () => `<h2 class="titre sm">Pas disponible ?</h2><p class="lead">Appelez adsmove : nous cherchons avec vous une autre date de pose, ou une autre campagne.</p>${contact}${btn("Fermer", 'data-act="fermer"', "gh")}`,
  releve: () => `<h2 class="titre sm">Mon compteur</h2><p class="lead">Le chiffre du compteur et sa photo. C'est ce qui compte vos kilomètres pour la mission.</p>
    <form class="champs" id="f-km" data-form="releve" novalidate><label class="champ"><span class="ri">${ic("gauge")}</span><span class="cf"><small>Compteur (km)</small><input name="km" inputmode="numeric" required placeholder="${nb(dernier().km + 600)}"></span></label></form>
    ${photo("Photo du compteur")}<p class="erreur" id="err"></p>${btn("Envoyer", 'type="submit" form="f-km"')}`,
  photo: (id) => {
    const m = MISSIONS.find((x) => x.id === id);
    return `<h2 class="titre sm">${esc(m.titre)}</h2><p class="lead">${esc(m.preuve)}.</p><form id="f-ph" data-form="photo" data-id="${m.id}" novalidate>${photo("Ajouter la photo")}</form><p class="erreur" id="err"></p>${btn("Envoyer", 'type="submit" form="f-ph"')}`;
  },
  merci: (txt) => `<span class="coche">${ic("check")}</span><h2 class="titre sm ctr">C'est envoyé.</h2><p class="lead ctr">${txt}</p>${btn("Fermer", 'data-act="fermer"', "gh")}`,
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
  [/^#\/conducteur\/missions$/, () => E.missions(), 3, "conducteur", true],
  [/^#\/conducteur\/mission\/([a-z]+)$/, (m) => E.mission(m[1]), 4, "conducteur", true],
  [/^#\/conducteur\/compte$/, () => E.compteC(), 4, "conducteur"],
  [/^#\/conducteur\/gains$/, () => E.gains(), 5, "conducteur"],
  [/^#\/annonceur$/, () => E.annonceur(), 3, "annonceur"],
  [/^#\/annonceur\/voitures$/, () => E.voitures(), 3, "annonceur"],
  [/^#\/annonceur\/infos$/, () => E.infos(), 3, "annonceur"],
  [/^#\/annonceur\/compte$/, () => E.compteA(), 4, "annonceur"],
];
const ESPACE = { conducteur: "#/conducteur", annonceur: "#/annonceur" };
const ONGLETS = {
  conducteur: [["accueil", "#/conducteur", "home", "Accueil"], ["missions", "#/conducteur/missions", "star", "Missions"]],
  annonceur: [["campagne", "#/annonceur", "home", "Campagne"], ["voitures", "#/annonceur/voitures", "car", "Voitures"], ["infos", "#/annonceur/infos", "doc", "Infos"]],
};
let profondeur = -1;
function aller(h) { if (location.hash === h) afficher(); else location.hash = h; return null; }

function afficher() {
  const h = location.hash || "#/";
  const r = ROUTES.find(([re]) => re.test(h));
  if (!r) return aller("#/");
  const [re, fn, prof, role, enCours] = r;
  if (role && S.session?.role !== role) return aller(S.session ? ESPACE[S.session.role] : "#/");
  if (!role && prof < 3 && S.session && !DEMO) return aller(ESPACE[S.session.role]);
  if (enCours && S.etat !== "en_cours") return aller("#/conducteur");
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
  const tabs = v.genre === "espace" && (qui === "annonceur" || v.onglets);
  $("#app").classList.toggle("avec-onglets", !!tabs);
  $("#onglets").innerHTML = tabs ? ONGLETS[qui].map(([k, href, i, t]) => `<a href="${href}" class="${v.onglet === k ? "on" : ""}">${ic(i)}<span>${t}</span></a>`).join("") : "";
  $("#onglets").style.setProperty("--n", tabs ? ONGLETS[qui].length : 2);
  $(".stage").classList.toggle("gauche", false);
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
// Glisser pour accepter : le rond suit le doigt ; au bout, la campagne est acceptée.
function glisse(root) {
  const g = root.querySelector(".glisse");
  if (!g) return;
  const b = g.querySelector(".gl-b");
  let x0 = null, max = 0;
  const pos = (p) => { g.style.setProperty("--p", p); };
  b.addEventListener("pointerdown", (e) => { x0 = e.clientX; max = g.clientWidth - b.offsetWidth - 8; b.setPointerCapture(e.pointerId); g.classList.add("tire"); });
  b.addEventListener("pointermove", (e) => { if (x0 == null) return; pos(Math.max(0, Math.min(1, (e.clientX - x0) / max))); });
  const fin = () => { if (x0 == null) return; x0 = null; g.classList.remove("tire"); if (Number(g.style.getPropertyValue("--p")) > 0.85) { pos(1); accepter(); } else pos(0); };
  b.addEventListener("pointerup", fin);
  b.addEventListener("pointercancel", fin);
  b.addEventListener("keydown", (e) => { if (e.key === "Enter") { pos(1); accepter(); } });
}
function accepter() {
  S.etat = "pose_prevue";
  garder();
  setTimeout(() => { message("Campagne acceptée. À bientôt à l'atelier."); afficher(); }, 350);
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
  if (f.dataset.form === "releve") {
    const n = Number(String(d.km || "").replace(/\D/g, ""));
    if (!n) return erreur("Indiquez le chiffre du compteur.");
    if (n <= dernier().km) return erreur(`Le compteur doit dépasser ${km(dernier().km)}.`);
    if (!$('#feuille input[type="file"]').files.length) return erreur("Ajoutez la photo du compteur.");
    S.releves.push({ date: aujourdhui, km: n, par: "Envoyé par vous" });
    S.missions.km = "Relevé envoyé";
    garder();
    $(".fe-corps").innerHTML = F.merci("adsmove vérifie votre relevé. Le bonus s'ajoute une fois la mission validée.");
  }
  if (f.dataset.form === "photo") {
    if (!$('#feuille input[type="file"]').files.length) return erreur("Ajoutez la photo de la voiture.");
    S.missions[f.dataset.id] = "Photo envoyée";
    garder();
    $(".fe-corps").innerHTML = F.merci("adsmove vérifie la photo. Le bonus s'ajoute à vos gains une fois validé.");
  }
});

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const a = el.dataset.act;
  if (a === "fermer") { const re = !!$("#feuille .coche"); fermer(); if (re) afficher(); }
  if (a === "feuille") ouvrir(el.dataset.f, el.dataset.n);
  if (a === "retirer") { S.retire = el.dataset.v; garder(); fermer(); message("Demande envoyée à adsmove."); afficher(); }
  if (a === "mission") {
    const m = MISSIONS.find((x) => x.id === el.dataset.id);
    if (m.type === "km") { S.missions.km = "Bonus activé"; garder(); message("Bonus activé. Validation avec votre relevé de fin de mois."); afficher(); }
    if (m.type === "photo") ouvrir("photo", m.id);
    if (m.type === "lien") { copier(`https://${C.lienParrainage}`, "Lien copié : envoyez-le à un conducteur."); S.missions[m.id] = "Lien copié"; garder(); afficher(); }
  }
  if (a === "copier") copier(el.dataset.txt, "Adresse copiée.");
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
  if (a === "d-etat") { S.etat = el.dataset.v; garder(); if (S.session?.role !== "conducteur") S.session = { role: "conducteur" }; aller("#/conducteur"); }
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
    <div class="grp"><span>Situation du conducteur</span><div class="opts">${b("Sans campagne", "d-etat", "sans", S.etat === "sans")}${b("Proposition", "d-etat", "proposition", S.etat === "proposition")}${b("Pose prévue", "d-etat", "pose_prevue", S.etat === "pose_prevue")}${b("En cours", "d-etat", "en_cours", S.etat === "en_cours")}</div></div>
    <div class="grp"><span>Identifiants de démo</span><p>Annonceur : ${esc(COMPTES.annonceur.email)} · code ${esc(COMPTES.annonceur.code)}<br>Conducteur : ${esc(COMPTES.conducteur.email)} · code ${esc(COMPTES.conducteur.code)}</p>
      ${cx ? `<div class="opts">${b("Remplir la connexion", "d-remplir", cx, false)}</div>` : ""}</div>
    <div class="opts">${b("Tout remettre à zéro", "d-reset", "", false)}</div>`;
}

const horloge = () => { const c = $("#clock"); if (c) c.textContent = new Date().toTimeString().slice(0, 5).replace(/^0/, ""); };
horloge();
setInterval(horloge, 30000);
addEventListener("hashchange", afficher);
afficher();
