/* Maquette v3 de l'onglet E-mails (Léo, 2026-12-06 ; v3 = colonne de gauche : tri par état, par adresse, agents au travail) : un poste de validation, pas une boîte à lire.
   Chaque e-mail reçu est préparé par un agent (réponse prête, ou question pour Lucas). Lucas relit, discute avec l'agent
   (réécriture en direct, changements surlignés, retour à la version d'avant), valide : envoi depuis l'adresse imposée.
   Tout est inventé (dépôt public). Rien ne part, aucun agent n'est lancé : les réécritures sont simulées ici.
   Tout le contenu d'un e-mail passe par textContent (fonction el). Forme des données = contrat.md (§ Préparation). */
"use strict";

const DOM = "adsmove.be";
const NOS = { contact: "contact@" + DOM, annonceurs: "info.annonceur@" + DOM, conducteurs: "info.conducteur@" + DOM, partenaires: "partenaires@" + DOM };
const ETATS = {
  prep: { nom: "En préparation", cl: "gris" },
  question: { nom: "Question pour toi", cl: "jaune" },
  prete: { nom: "Réponse prête", cl: "vert" },
  envoye: { nom: "Envoyé", cl: "mut" },
  sansrep: { nom: "Sans réponse", cl: "mut" },
};
const A_TRAITER = new Set(["prep", "question", "prete"]);
// Délais de la maquette (en vrai : 10 à 40 s pour une réécriture, à mesurer)
const D_REFLEXION = 2200, D_MOT = 22, D_PREP = 6000, D_ARRIVEE = 15000;

const SIGN = "Bien à vous,\nLucas\nadsmove";
const MIN = 60e3, T0 = Date.now();
const il = m => T0 - m * MIN;

/* ---------- faux e-mails ---------- */
let MAILS = [
  { id: "m-julie", nom: "Julie Martin", adr: "julie.martin@exemple.be", recu: NOS.annonceurs, quand: il(12), lu: false,
    objet: "Prix pour 2 camionnettes ?", etat: "question",
    texte: "Bonjour,\n\nJ'ai 2 camionnettes qui roulent tous les jours entre Namur et Wavre. Combien coûte une pub sur les deux, pour 3 mois ?\n\nMerci,\nJulie Martin\nFleurs Exemple",
    chat: [{ qui: "agent", t: "Elle demande un prix pour 2 camionnettes pendant 3 mois. Je n'ai aucun prix validé dans le cerveau : quel prix je lui donne ? (ou dis-moi si on propose plutôt un appel)" }],
    rediger: rep => `Bonjour Julie,\n\nMerci pour votre message et pour l'intérêt que vous portez à adsmove.\n\nPour vos 2 camionnettes, sur 3 mois : ${rep.replace(/[.\s]+$/, "")}.\n\nCe prix comprend la pose et le retrait de la pub. Si cela vous convient, je vous envoie un devis détaillé.\n\n${SIGN}` },
  { id: "m-sophie", nom: "Sophie Leroy", adr: "s.leroy@flotte-exemple.be", recu: NOS.contact, quand: il(48), lu: false,
    objet: "Pub sur nos 12 voitures de service", etat: "prete",
    avant: [
      { qui: "Sophie Leroy", quand: il(60 * 26), t: "Bonjour, vous faites de la pub sur des voitures de société ?" },
      { qui: "Toi", depuis: NOS.contact, quand: il(60 * 24), t: "Bonjour Sophie, oui, c'est justement notre métier. Combien de véhicules avez-vous ?" },
    ],
    texte: "Bonjour,\n\nNous avons 12 voitures de service dans le Brabant wallon. Est-ce qu'on peut en parler cette semaine ?\n\nSophie Leroy\nFlotte Exemple SRL",
    chat: [{ qui: "agent", t: "Réponse prête : je propose un appel cette semaine, sans donner de prix (aucun prix validé)." }],
    brouillon: `Bonjour Sophie,\n\nAvec plaisir ! 12 voitures dans le Brabant wallon, c'est une très belle visibilité.\n\nJe vous propose un appel de 15 minutes cette semaine pour voir vos trajets et vos attentes. Quel jour vous arrange le mieux ?\n\n${SIGN}` },
  { id: "m-thomas", nom: "Thomas Renard", adr: "t.renard@exemple.be", recu: NOS.conducteurs, quand: il(5), lu: false,
    objet: "Assurance de ma voiture", etat: "prep",
    texte: "Bonjour,\n\nSi je mets votre pub sur ma voiture, est-ce que je dois prévenir mon assurance ?\n\nThomas",
    apresPrep: { etat: "question", chat: "Il demande s'il doit prévenir son assurance. Je ne trouve rien là-dessus dans le cerveau : qu'est-ce que je lui réponds ?" } },
  { id: "m-boulangerie", nom: "Boulangerie Exemple", adr: "commande@boulangerie-exemple.be", recu: NOS.annonceurs, quand: il(2), lu: false,
    objet: "Pub sur notre camionnette de livraison", etat: "prep",
    texte: "Bonjour,\n\nNous livrons du pain tous les matins dans 6 villages autour de Gembloux. Une pub sur notre camionnette, c'est possible ?\n\nLa Boulangerie Exemple",
    apresPrep: { etat: "prete", delai: 11000, chat: "Réponse prête : je dis oui, c'est possible, et je propose un appel. Aucun prix donné (aucun prix validé).",
      brouillon: `Bonjour,\n\nMerci pour votre message ! Oui, c'est tout à fait possible : une camionnette qui passe chaque matin dans 6 villages, c'est une belle visibilité.\n\nJe vous propose un court appel pour voir vos trajets et ce que vous attendez de la pub. Quel moment vous arrange ?\n\n${SIGN}` } },
  { id: "m-karim", nom: "Karim B.", adr: "karim.b@exemple.be", recu: NOS.conducteurs, quand: il(95), lu: true,
    objet: "Je roule 60 km par jour", etat: "prete",
    texte: "Salut,\n\nJe fais 60 km par jour pour le travail, surtout sur l'E411. Je peux mettre une pub sur ma voiture ?\n\nKarim",
    chat: [{ qui: "agent", t: "Réponse prête : je l'invite à remplir le formulaire conducteur. Je le tutoie, il nous tutoie." }],
    brouillon: `Salut Karim,\n\nMerci pour ton message ! 60 km par jour sur l'E411, c'est exactement ce qu'on cherche.\n\nPour t'inscrire, il suffit de remplir le formulaire conducteur sur notre site. On te recontacte ensuite pour la suite.\n\nÀ bientôt,\nLucas\nadsmove` },
  { id: "m-atelier", nom: "Atelier Covering Exemple", adr: "bonjour@covering-exemple.be", recu: NOS.partenaires, quand: il(60 * 5), lu: true,
    objet: "Proposition de collaboration pour la pose", etat: "question",
    texte: "Bonjour,\n\nNous posons des films et des marquages sur véhicules à Charleroi. Seriez-vous intéressés par une collaboration pour vos poses ?\n\nL'équipe de l'Atelier",
    chat: [{ qui: "agent", t: "Un poseur propose de travailler avec nous. Je lui réponds « oui, parlons-en » ou « non merci pour l'instant » ?" }],
    rediger: rep => /non/i.test(rep)
      ? `Bonjour,\n\nMerci pour votre proposition. Nous n'en avons pas besoin pour le moment, mais nous gardons votre contact.\n\n${SIGN}`
      : `Bonjour,\n\nMerci pour votre proposition, elle nous intéresse. Pouvez-vous nous dire vos délais habituels pour une voiture, et vos disponibilités pour un appel ?\n\n${SIGN}` },
  { id: "m-garage", nom: "Garage Exemple", adr: "info@garage-exemple.be", recu: NOS.contact, quand: il(60 * 28), lu: true,
    objet: "Merci pour la présentation", etat: "envoye", envoyeQuand: il(60 * 27),
    texte: "Bonjour,\n\nMerci pour la présentation, on en parle en équipe et on revient vers vous.\n\nLe Garage",
    chat: [{ qui: "agent", t: "Réponse prête : un simple merci." }],
    brouillon: `Bonjour,\n\nMerci à vous ! Je reste disponible pour toute question.\n\n${SIGN}` },
];
// Arrive pendant que la maquette est ouverte : préparé tout seul
const ARRIVEE = { id: "m-sarah", nom: "Sarah Dumont", adr: "sarah.d@exemple.be", recu: NOS.contact, lu: false,
  objet: "Vous êtes à Liège ?", etat: "prep",
  texte: "Bonjour,\n\nVous travaillez aussi à Liège ? J'ai un commerce et deux voitures.\n\nSarah",
  apresPrep: { etat: "prete", chat: "Réponse prête : je confirme qu'on peut en parler et je propose un appel. Je ne promets rien sur Liège : à toi de vérifier.",
    brouillon: `Bonjour Sarah,\n\nMerci pour votre message ! Parlons-en : pouvez-vous me dire où roulent vos deux voitures chaque semaine ?\n\nJe vous propose un court appel pour voir ce qui est possible.\n\n${SIGN}` } };

const ENVOYES_NOUVEAUX = [];  // nouveaux e-mails écrits par Lucas

/* ---------- état de l'écran ---------- */
// filtre : "atraiter", "tout", ou un état précis ("question", "prete", "prep") choisi à gauche ; adr : une de nos adresses, ou null
const S = { dossier: "reception", filtre: "atraiter", adr: null, ouvert: null, edition: false };
const ETATS_TRI = ["question", "prete", "prep"];
const $ = s => document.querySelector(s);
const mail = $("#mail");
const tel = () => matchMedia("(max-width: 760px)").matches;

function el(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}
function bouton(txt, cls, fn) { const b = el("button", cls, txt); b.type = "button"; b.addEventListener("click", fn); return b; }
const heure = t => new Date(t).toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" });
function quand(t) {
  const d = new Date(t), auj = new Date();
  if (d.toDateString() === auj.toDateString()) return heure(t);
  return d.toLocaleDateString("fr-BE", { weekday: "short", day: "numeric" });
}
const initiales = n => n.split(/\s+/).map(x => x[0]).join("").slice(0, 2).toUpperCase();
const trouve = id => MAILS.find(m => m.id === id) || ENVOYES_NOUVEAUX.find(m => m.id === id);

function init(m) {
  m.chat = m.chat || [];
  m.versions = m.versions || (m.brouillon ? [{ t: m.brouillon, par: "agent" }] : []);
  m.vi = m.versions.length - 1;
  m.surligne = null;
  m.travail = null;
  if (m.etat === "question") m.chat.forEach(b => { if (b.qui === "agent") b.question = true; });
  if (m.etat === "envoye" && !m.envoye) { m.envoye = m.brouillon; m.depuis = m.recu; }
  if (m.etat === "prep") m.prepDebut = Date.now();
  else if (m.brouillon && !m.fini) m.fini = { quand: m.quand + 40e3, quoi: "réponse prête" };
}
MAILS.forEach(init);

// Ce que Lucas est en train d'écrire à l'agent ne se perd jamais quand on redessine (texte, curseur, focus).
function garderSaisie(fn) {
  const ta = document.querySelector(".chat-saisie textarea");
  const etat = ta && { v: ta.value, f: document.activeElement === ta, a: ta.selectionStart, b: ta.selectionEnd };
  fn();
  const nv = document.querySelector(".chat-saisie textarea");
  if (etat && nv && nv !== ta && !nv.disabled) {
    nv.value = etat.v;
    if (etat.f) { nv.focus(); nv.setSelectionRange(etat.a, etat.b); }
  }
}

/* ---------- différences mot à mot (changements surlignés) ---------- */
const mots = t => t.split(/(\s+)/).filter(x => x !== "");
function nouveaux(avant, apres) {
  // Suite d'opérations mot à mot : "=" gardé, "+" ajouté (surligné), "-" retiré (barré). Plus longue sous-suite commune.
  const a = mots(avant), b = mots(apres), n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ops = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { ops.push({ t: b[j], k: "=" }); i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { ops.push({ t: b[j], k: /^\s+$/.test(b[j]) ? "=" : "+" }); j++; }
    else { if (!/^\s+$/.test(a[i])) ops.push({ t: a[i], k: "-" }); i++; }
  }
  return ops;
}

/* ---------- réécriture simulée (en vrai : l'agent, 10 à 40 s) ---------- */
function paragraphes(t) { return t.split(/\n\n/); }
function reecrire(texte, demande) {
  const d = demande.toLowerCase(), P = paragraphes(texte), fin = P.length - 1;
  if (/court|bref|raccourc|moins long/.test(d)) {
    const milieu = P.slice(1, fin).map(p => p.split(/(?<=[.!?])\s+/)[0]);
    return [P[0], ...milieu.slice(0, 2), P[fin]].join("\n\n");
  }
  if (/chaleur|sympa|gentil|souriant/.test(d)) {
    const P2 = [P[0], "Un grand merci pour votre message, ça nous fait vraiment plaisir !", ...P.slice(1)];
    P2[P2.length - 1] = P2[P2.length - 1].replace(/^Bien à vous,/, "Très belle journée à vous,");
    return P2.join("\n\n");
  }
  if (/appel|téléphon|rendez|rdv/.test(d)) {
    return [...P.slice(0, fin), "Je vous propose un court appel cette semaine : quel moment vous arrange ?", P[fin]].join("\n\n");
  }
  // Demande libre : la maquette ajoute juste la phrase de Lucas (en vrai, l'agent réécrit tout le texte selon sa demande)
  let phrase = demande.trim().replace(/\s+/g, " ");
  phrase = phrase.charAt(0).toUpperCase() + phrase.slice(1);
  if (!/[.!?]$/.test(phrase)) phrase += ".";
  return [...P.slice(0, fin), phrase, P[fin]].join("\n\n");
}

/* ---------- liste ---------- */
function compteurs() {
  const at = MAILS.filter(m => A_TRAITER.has(m.etat)).length;
  $("#nb-reception").textContent = at || "";
  $("#nb-atraiter").textContent = at;
  $("#nb-total").textContent = at || "";
  $("#nb-total").hidden = !at;
  const env = MAILS.filter(m => m.etat === "envoye").length + ENVOYES_NOUVEAUX.length;
  $("#nb-envoyes").textContent = "";
  return { at, env };
}

const envoyesTous = () => [...MAILS.filter(m => m.etat === "envoye"), ...ENVOYES_NOUVEAUX];
const adresseDe = m => S.dossier === "envoyes" ? m.depuis : m.recu;
const passeEtat = (m, f) => f === "tout" || (f === "atraiter" ? A_TRAITER.has(m.etat) : m.etat === f);

function lignesDuDossier() {
  if (S.dossier === "envoyes") {
    return envoyesTous().filter(m => !S.adr || m.depuis === S.adr).sort((a, b) => (b.envoyeQuand || 0) - (a.envoyeQuand || 0));
  }
  const l = MAILS.filter(m => passeEtat(m, S.filtre) && (!S.adr || m.recu === S.adr));
  return l.sort((a, b) => b.quand - a.quand);
}

/* ---------- colonne de gauche : tri par état, tri par adresse, agents au travail ---------- */
function boutonTri(nom, nb, actif, cls, fn) {
  const b = bouton("", "tri-ligne" + (actif ? " on" : "") + (nb ? "" : " zero"), fn);
  const pt = el("i", "point " + cls);
  if (cls === "gris" && nb) pt.className = "roue gris";
  b.append(pt, el("span", "tri-nom", nom), el("em", "tri-nb", String(nb)));
  b.setAttribute("aria-pressed", actif ? "true" : "false");
  return b;
}

function choisirEtat(k) {
  S.filtre = S.filtre === k ? "atraiter" : k;  // 2e clic = on enlève le tri
  S.dossier = "reception";
  dessineListe();
}
function choisirAdresse(adr) {
  S.adr = S.adr === adr ? null : adr;
  dessineListe();
}

function dessineNav() {
  const env = S.dossier === "envoyes";
  // Par état (Réception seulement) : nombres selon l'adresse choisie
  $("#tri-etat").hidden = env;
  const etats = $("#etats");
  etats.replaceChildren();
  const puces = $("#puces-tel");
  puces.replaceChildren();
  const base = MAILS.filter(m => !S.adr || m.recu === S.adr);
  for (const k of ETATS_TRI) {
    const nb = base.filter(m => m.etat === k).length;
    etats.append(boutonTri(ETATS[k].nom, nb, S.filtre === k, ETATS[k].cl, () => choisirEtat(k)));
    if (!env) {
      const p = bouton(ETATS[k].nom + " " + nb, "filtre puce-etat " + ETATS[k].cl + (S.filtre === k ? " on" : ""), () => choisirEtat(k));
      p.dataset.etat = k;
      puces.append(p);
    }
  }
  // Par adresse : en Réception, nombres selon l'état choisi ; dans Envoyés, ce qui est parti de chaque adresse
  $("#titre-adresses").textContent = env ? "Envoyé depuis" : "Reçu sur";
  const adrs = $("#adresses");
  adrs.replaceChildren();
  const pool = env ? envoyesTous() : MAILS.filter(m => passeEtat(m, S.filtre));
  for (const adr of Object.values(NOS)) {
    const nb = pool.filter(m => adresseDe(m) === adr).length;
    const b = boutonTri(adr.split("@")[0] + "@", nb, S.adr === adr, "adr", () => choisirAdresse(adr));
    b.dataset.adr = adr;
    b.title = adr;
    adrs.append(b);
    const p = bouton(adr.split("@")[0] + "@ " + nb, "filtre puce-adr" + (S.adr === adr ? " on" : ""), () => choisirAdresse(adr));
    p.dataset.adr = adr;
    puces.append(p);
  }
  // Rappel du tri choisi + « tout voir »
  const ta = $("#tri-actif");
  ta.replaceChildren();
  const morceaux = [];
  if (!env && ETATS[S.filtre]) morceaux.push(ETATS[S.filtre].nom);
  if (S.adr) morceaux.push((env ? "depuis " : "reçu sur ") + S.adr);
  ta.hidden = !morceaux.length;
  if (morceaux.length) {
    ta.append(el("span", null, "Trié : " + morceaux.join(" · ")),
      bouton("Tout voir", "lien", () => { S.filtre = "atraiter"; S.adr = null; dessineListe(); $("#filtres").scrollLeft = 0; }));
  }
  dessineAgents();
}

// Les agents au travail, mis à jour chaque seconde (cette zone n'a aucune case de saisie : on peut la redessiner sans rien perdre)
function travaux() {
  const l = [];
  for (const m of MAILS) {
    if (m.etat === "prep") l.push({ id: m.id, nom: m.nom, quoi: "prépare la réponse", depuis: m.prepDebut });
    else if (m.travail) l.push({ id: m.id, nom: m.nom, quoi: m.travail.base == null ? "rédige avec ta réponse" : "réécrit ta réponse", depuis: m.travail.debut });
  }
  if (S.nouveau && S.nouveau.travail) l.push({ id: null, nom: "Nouvel e-mail", quoi: "écrit ton premier jet", depuis: S.nouveau.travailDebut });
  return l;
}
// Ouvrir depuis « En ce moment » : on revient dans Réception, sans tri qui le cacherait
function ouvrirDepuisAgents(id) { S.dossier = "reception"; S.filtre = "tout"; S.adr = null; ouvrir(id); }
const depuis = t => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + " s" : Math.floor(s / 60) + " min"; };
function ilya(t) {
  const m = Math.round((Date.now() - t) / MIN);
  if (m < 1) return "à l'instant";
  if (m < 60) return "il y a " + m + " min";
  return "il y a " + Math.round(m / 60) + " h";
}

function dessineAgents() {
  const z = $("#agents");
  z.replaceChildren();
  const l = travaux();
  $("#nb-agents").textContent = l.length ? l.length + " au travail" : "";
  for (const t of l) {
    const b = bouton("", "agent-ligne", () => { if (t.id) ouvrirDepuisAgents(t.id); });
    b.setAttribute("role", "listitem");
    if (t.id) b.dataset.id = t.id;
    b.append(el("i", "roue"), el("b", "agent-nom", t.nom), el("span", "agent-temps", depuis(t.depuis)), el("span", "agent-quoi", "L'agent " + t.quoi));
    z.append(b);
  }
  if (!l.length) z.append(el("p", "agent-vide", "Aucun agent au travail. Dès qu'un e-mail arrive, un agent s'y met tout seul."));
  // Juste en dessous, en plus discret : le dernier fini
  const finis = MAILS.filter(m => m.fini && m.etat !== "prep" && !m.travail).sort((a, b) => b.fini.quand - a.fini.quand).slice(0, 1);
  for (const m of finis) {
    const b = bouton("", "agent-ligne fini", () => ouvrirDepuisAgents(m.id));
    b.setAttribute("role", "listitem");
    b.append(el("i", "coche", "✓"), el("b", "agent-nom", m.nom), el("span", "agent-temps", ilya(m.fini.quand)), el("span", "agent-quoi", "Fini : " + m.fini.quoi));
    z.append(b);
  }
  // Téléphone : une ligne résumée au-dessus de la liste
  const tel = $("#agents-tel");
  tel.replaceChildren();
  if (l.length) {
    tel.append(el("i", "roue"), el("span", null, (l.length > 1 ? l.length + " agents préparent : " : "Un agent prépare : ") + l.map(t => t.nom).join(", ")));
    tel.onclick = () => { const p = l.find(t => t.id); if (p) ouvrirDepuisAgents(p.id); };
  } else {
    tel.append(el("span", null, "Aucun agent au travail · rien ne part sans ton clic"));
    tel.onclick = null;
  }
}

function dessineListe() {
  compteurs();
  dessineNav();
  document.querySelectorAll("[data-dossier]").forEach(b => b.classList.toggle("on", b.dataset.dossier === S.dossier));
  document.querySelectorAll("[data-filtre]").forEach(b => b.classList.toggle("on", b.dataset.filtre === S.filtre));
  $("#titre-liste").textContent = S.dossier === "envoyes" ? "Envoyés" : "Réception";
  document.querySelectorAll("[data-filtre]").forEach(b => { b.hidden = S.dossier === "envoyes"; });
  const zone = $("#lignes");
  const haut = zone.scrollTop;
  zone.replaceChildren();
  const l = lignesDuDossier();
  if (!l.length) {
    const trie = S.adr || ETATS[S.filtre];
    zone.append(el("p", "vide", trie ? "Rien ici pour ce tri." : S.dossier === "envoyes" ? "Rien d'envoyé pour l'instant." : "Tout est traité. Les nouveaux e-mails arriveront ici, déjà préparés."));
  }
  for (const m of l) {
    const envoyes = S.dossier === "envoyes";
    const b = el("button", "ligne");
    b.type = "button";
    b.dataset.id = m.id;
    b.setAttribute("role", "listitem");
    if (!m.lu && !envoyes) b.classList.add("non-lu");
    if (!A_TRAITER.has(m.etat) && !envoyes) b.classList.add("traite");
    if (S.ouvert === m.id) b.classList.add("on");
    const qui = el("span", "qui", envoyes ? "À : " + (m.nom || m.a) : m.nom);
    const q = el("span", "quand", quand(envoyes ? m.envoyeQuand : m.quand));
    const obj = el("span", "obj", m.objet);
    const debut = el("span", "debut", (envoyes ? (m.envoye || "") : m.texte).replace(/\s+/g, " ").slice(0, 110));
    const pied = el("span", "pied");
    if (!envoyes) {
      const e = ETATS[m.etat];
      const tag = el("span", "etat " + e.cl, e.nom);
      if (m.etat === "prep") tag.prepend(el("i", "roue"));
      pied.append(tag);
    }
    pied.append(el("span", "alias", (envoyes ? "depuis " : "sur ") + (envoyes ? m.depuis : m.recu).split("@")[0] + "@"));
    b.append(qui, q, obj, debut, pied);
    b.addEventListener("click", () => ouvrir(m.id));
    zone.append(b);
  }
  zone.scrollTop = haut;
}

/* ---------- l'e-mail ouvert ---------- */
function ouvrir(id) {
  const m = trouve(id);
  if (!m) return;
  S.ouvert = id;
  S.edition = false;
  S.nouveau = null;
  m.lu = true;
  mail.dataset.vue = "lecture";
  dessineListe();
  dessineLecture();
}

function fermerLecture() {
  S.ouvert = null;
  S.nouveau = null;
  mail.dataset.vue = "liste";
  dessineListe();
  dessineLecture();
}

function accueil() {
  const a = el("div", "accueil");
  a.append(el("h3", null, "Ici, tu ne lis pas tes e-mails : tu valides."));
  const ol = el("ol");
  ["Un e-mail arrive : un agent le lit tout seul, tout de suite.",
    "Il prépare la réponse. S'il lui manque une info (un prix, une date…), il te pose la question dans l'e-mail.",
    "Tu relis. Tu veux changer quelque chose ? Tu lui écris, comme dans un chat, et tu vois la réponse changer.",
    "Tu cliques sur « Valider et envoyer ». Elle part de l'adresse qui a reçu l'e-mail. Rien ne part sans ton clic."]
    .forEach(t => ol.append(el("li", null, t)));
  a.append(ol, el("p", "fine", "Ouvre un e-mail de la liste pour essayer. Dans cette maquette, tout est inventé et rien ne part."));
  return a;
}

function enTete(m) {
  const h = el("div", "l-haut");
  h.append(bouton("‹", "retour", fermerLecture));
  h.lastChild.setAttribute("aria-label", "Retour à la liste");
  const t = el("div", "l-titre");
  t.append(el("h3", null, m.objet));
  const e = ETATS[m.etat];
  const tag = el("span", "etat " + e.cl, e.nom);
  if (m.etat === "prep") tag.prepend(el("i", "roue"));
  t.append(tag);
  h.append(t);
  return h;
}

function carteMessage(qui, adr, quandT, texte, cls, detail) {
  const c = el("article", "msg " + (cls || ""));
  const tete = el("div", "msg-tete");
  tete.append(el("span", "avatar", qui === "Toi" ? "L" : initiales(qui)), el("b", null, qui), el("span", "quand", quand(quandT)));
  tete.append(el("span", "det", detail || adr));
  c.append(tete);
  if (texte != null) c.append(el("div", "msg-texte", texte));
  return c;
}

function dessineLecture() { garderSaisie(dessineLecture0); }
function dessineLecture0() {
  const z = $("#lecture");
  z.replaceChildren();
  if (S.nouveau) return dessineNouveau(z);
  const m = S.ouvert && trouve(S.ouvert);
  if (!m) { z.append(accueil()); return; }
  z.append(enTete(m));
  const corps = el("div", "l-corps");
  const doc = el("div", "l-doc");
  const discu = el("div", "l-chat");
  corps.append(doc, discu);
  z.append(corps);

  if (m.nouveau) {  // un e-mail écrit par Lucas, déjà envoyé
    doc.append(carteMessage("Toi", m.depuis, m.envoyeQuand, m.envoye, "nous", "depuis " + m.depuis + " · à " + m.a));
    return;
  }
  // Fil : messages d'avant repliés, puis l'e-mail reçu
  if (m.avant && m.avant.length) {
    const r = bouton(m.avant.length + " messages avant", "replies", () => { r.replaceWith(...m.avant.map(a => carteMessage(a.qui, "", a.quand, a.t, a.qui === "Toi" ? "nous petit" : "petit", a.depuis ? "depuis " + a.depuis : ""))); });
    doc.append(r);
  }
  doc.append(carteMessage(m.nom, m.adr, m.quand, m.texte, "", m.adr + " · a écrit à " + m.recu));
  if (m.etat === "envoye") {
    doc.append(carteMessage("Toi", m.recu, m.envoyeQuand, m.envoye || m.versions[m.vi].t, "nous", "envoyé depuis " + m.recu));
  } else if (m.etat === "sansrep") {
    doc.append(el("p", "note", "Classé sans réponse."));
  } else {
    doc.append(carteReponse(m));
  }
  dessineChat(m, discu);
}

/* La réponse préparée */
function carteReponse(m) {
  const c = el("section", "reponse");
  c.id = "reponse";
  const de = el("div", "rep-de");
  de.append(el("span", "cadenas", "●"), el("span", null, "Ta réponse part de "), el("b", null, m.recu), el("span", "fine", "· l'adresse qui a reçu son e-mail"));
  c.append(de);
  c.append(el("div", "rep-a fine", "À : " + m.nom + " <" + m.adr + ">"));
  const zone = el("div", "rep-zone");
  zone.id = "rep-zone";
  c.append(zone);
  const outils = el("div", "rep-outils");
  outils.id = "rep-outils";
  c.append(outils);
  const bas = el("div", "rep-bas");
  const env = bouton("Valider et envoyer", "bt plein envoyer", () => envoyer(m));
  env.id = "envoyer";
  const sans = bouton("Ne pas répondre", "lien", () => { m.etat = "sansrep"; toast("Classé sans réponse (maquette)."); dessineListe(); dessineLecture(); });
  bas.append(sans, env);
  c.append(bas);
  dessineReponse(m, c);
  return c;
}

function dessineReponse(m, racine) {
  const c = racine || document.getElementById("reponse");
  if (!c) return;
  const zone = c.querySelector("#rep-zone"), outils = c.querySelector("#rep-outils"), env = c.querySelector("#envoyer");
  const v = m.versions[m.vi];
  outils.replaceChildren();
  // « désactivé » posé tout de suite, au dessin (erreur du 05/12)
  env.disabled = !v || !!m.travail || m.etat === "prep";
  env.textContent = "Valider et envoyer depuis " + m.recu.split("@")[0] + "@";
  if (m.etat === "prep") {
    zone.replaceChildren();
    const p = el("div", "attente");
    p.append(el("i", "roue"), el("span", null, "L'agent prépare la réponse… C'est automatique, dès qu'un e-mail arrive."));
    zone.append(p);
    return;
  }
  if (!v) {
    zone.replaceChildren();
    zone.append(el("div", "attente jaune", "Pas encore de réponse : l'agent attend ta réponse à sa question."));
    return;
  }
  const enCours = zone.querySelector("textarea.rep-texte");
  if (S.edition && S.ouvert === m.id && enCours) { dessineOutils(m, outils); return; }
  zone.replaceChildren();
  if (S.edition && S.ouvert === m.id) {
    const ta = el("textarea", "rep-texte");
    ta.value = v.t;
    ta.setAttribute("aria-label", "Texte de la réponse");
    ta.addEventListener("input", () => {
      if (m.versions[m.vi].par !== "toi") {  // 1re frappe seulement : nouvelle version « à la main » (une seule, pas une par touche)
        m.versions = m.versions.slice(0, m.vi + 1);
        m.versions.push({ t: ta.value, par: "toi" });
        m.vi = m.versions.length - 1;
        m.surligne = null;
        dessineOutils(m, outils);
      } else m.versions[m.vi].t = ta.value;
      m.main = true;
    });
    zone.append(ta);
    requestAnimationFrame(() => { ta.style.height = Math.max(180, ta.scrollHeight + 4) + "px"; });
  } else {
    const t = el("div", "rep-texte lu");
    t.id = "rep-texte";
    remplir(t, v.t, m.surligne);
    zone.append(t);
  }
  dessineOutils(m, outils);
}

function remplir(conteneur, texte, surligne) {
  conteneur.replaceChildren();
  if (!surligne) { conteneur.textContent = texte; return; }
  for (const o of surligne) {
    if (o.k === "+") conteneur.append(el("mark", null, o.t));
    else if (o.k === "-") {
      const avant = conteneur.lastChild && conteneur.lastChild.textContent;
      if (avant && !/\s$/.test(avant)) conteneur.append(document.createTextNode(" "));
      conteneur.append(el("del", null, o.t), document.createTextNode(" "));
    }
    else conteneur.append(document.createTextNode(o.t));
  }
}

function dessineOutils(m, outils) {
  outils.replaceChildren();
  const v = m.versions[m.vi];
  const qui = v.par === "toi" ? "modifiée par toi" : "préparée par l'agent";
  outils.append(el("span", "fine version", "Version " + (m.vi + 1) + " · " + qui));
  if (m.surligne && !S.edition) outils.append(el("span", "fine legende", "surligné = ajouté · barré = retiré"));
  const ed = bouton(S.edition ? "Terminer" : "Modifier à la main", "lien", () => {
    S.edition = !S.edition;
    dessineReponse(m);
    if (S.edition) document.querySelector(".rep-texte")?.focus();
  });
  ed.disabled = !!(m.travail && m.travail.ecrit);  // on peut corriger à la main pendant que l'agent réfléchit (jamais écrasé)
  outils.append(ed);
  if (m.vi > 0) {
    const r = bouton("↶ Revenir à la version d'avant", "lien", () => {
      m.vi--;
      m.surligne = null;
      S.edition = false;
      m.main = m.versions[m.vi].par === "toi";
      dessineReponse(m);
    });
    r.id = "revenir";
    r.disabled = !!m.travail;
    outils.append(r);
  }
}

/* La discussion avec l'agent */
function dessineChat(m, racine) { garderSaisie(() => dessineChat0(m, racine)); }
function dessineChat0(m, racine) {
  const c = racine || document.querySelector(".l-chat");
  if (!c) return;
  c.replaceChildren();
  const tete = el("div", "chat-tete");
  tete.append(el("b", null, "Discussion avec l'agent"), el("span", "fine", "Dis-lui ce que tu veux changer, ou réponds à sa question."));
  c.append(tete);
  const fil = el("div", "chat-fil");
  fil.id = "chat-fil";
  for (const b of m.chat) {
    const bulle = el("div", "bulle " + b.qui + (b.question ? " question" : ""));
    bulle.append(el("span", "bulle-qui", b.qui === "toi" ? "Toi" : "Agent"));
    bulle.append(el("span", "bulle-t", b.t));
    if (b.proposition) {
      const prendre = bouton("Prendre sa version", "bt petit", () => {
        b.proposition = null;
        appliquer(m, b.propTexte, "agent");
        dessineChat(m);
      });
      bulle.append(prendre);
    }
    fil.append(bulle);
  }
  if (m.travail) {
    const w = el("div", "bulle agent travail");
    w.append(el("i", "roue"), el("span", null, m.travail.ecrit ? "J'écris…" : "Je réécris la réponse… (en vrai : 10 à 40 s)"));
    fil.append(w);
  }
  c.append(fil);
  if (m.etat === "envoye" || m.etat === "sansrep") return;
  // Suggestions rapides
  if (m.versions.length && !m.travail) {
    const sug = el("div", "suggestions");
    for (const s of ["Plus court", "Plus chaleureux", "Propose un appel"]) sug.append(bouton(s, "puce", () => demander(m, s)));
    c.append(sug);
  }
  const f = el("form", "chat-saisie");
  const ta = el("textarea");
  ta.rows = 1;
  ta.placeholder = m.etat === "question" ? "Ta réponse à l'agent…" : "Ex. : dis-lui qu'on passe le voir mardi";
  ta.disabled = m.etat === "prep";
  ta.setAttribute("aria-label", "Écrire à l'agent");
  const go = el("button", "bt plein", "Envoyer à l'agent");
  go.type = "submit";
  go.disabled = !!m.travail || m.etat === "prep";
  ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
  f.addEventListener("submit", e => { e.preventDefault(); const t = ta.value.trim(); if (t && !m.travail) { ta.value = ""; demander(m, t); } });
  f.append(ta, go);
  c.append(f);
  fil.scrollTop = fil.scrollHeight;
}

function demander(m, texte) {
  if (m.travail || m.etat === "prep") return;
  m.chat.push({ qui: "toi", t: texte });
  const v = m.versions[m.vi];
  // Ce qu'on réécrit = la version affichée, modifications à la main comprises
  m.travail = { base: v ? v.t : null, vi: m.vi, nb: m.versions.length, ecrit: false, debut: Date.now() };
  if (S.ouvert === m.id) { dessineChat(m); dessineReponse(m); }
  dessineAgents();
  setTimeout(() => {
    const cible = m.travail.base == null ? m.rediger(texte) : reecrire(m.travail.base, texte);
    // Lucas a modifié le texte (ou changé de version) pendant la réécriture : on n'écrase rien.
    const vNow = m.versions[m.vi];
    const touche = m.travail.base != null && (m.vi !== m.travail.vi || m.versions.length !== m.travail.nb || vNow.t !== m.travail.base || (S.edition && S.ouvert === m.id));
    if (touche) {
      m.travail = null;
      dessineAgents();
      m.chat.push({ qui: "agent", t: "Tu as modifié la réponse pendant que je réécrivais : je n'ai rien remplacé. Ma version est prête si tu la veux.", proposition: true, propTexte: cible });
      if (S.ouvert === m.id) { dessineChat(m); dessineReponse(m); }
      return;
    }
    m.travail.ecrit = true;
    if (S.ouvert === m.id) dessineChat(m);
    ecrireEnDirect(m, cible, m.travail.base == null ? "Voilà la réponse, d'après ce que tu m'as dit. Relis-la et valide si elle te va." : "C'est fait : les changements sont surlignés. Tu peux revenir à la version d'avant.");
  }, D_REFLEXION);
}

// Le texte se remplit mot à mot dans la réponse (flux en direct)
function ecrireEnDirect(m, cible, phrase) {
  const avant = m.travail.base || "";
  const ops = avant ? nouveaux(avant, cible) : mots(cible).map(t => ({ t, k: "=" }));
  if (m.etat === "question") m.etat = "prete";
  m.versions = m.versions.slice(0, m.vi + 1);
  m.versions.push({ t: "", par: "agent" });
  m.vi = m.versions.length - 1;
  S.edition = false;
  if (S.ouvert === m.id) { dessineListe(); dessineLecture(); }
  let k = 0;
  const tic = () => {
    k = Math.min(ops.length, k + 2);
    const part = ops.slice(0, k);
    m.versions[m.vi].t = part.filter(o => o.k !== "-").map(o => o.t).join("");
    m.surligne = avant ? part : null;
    const t = document.getElementById("rep-texte");
    if (t && S.ouvert === m.id) remplir(t, m.versions[m.vi].t, m.surligne);
    if (k < ops.length) return setTimeout(tic, D_MOT);
    m.versions[m.vi].t = cible;
    m.travail = null;
    m.main = false;
    m.fini = { quand: Date.now(), quoi: avant ? "réponse réécrite" : "réponse rédigée" };
    m.chat.push({ qui: "agent", t: phrase });
    if (S.ouvert === m.id) { dessineReponse(m); dessineChat(m); }
    dessineListe();
  };
  tic();
}

function appliquer(m, texte, par) {
  const avant = m.versions[m.vi] ? m.versions[m.vi].t : "";
  m.versions = m.versions.slice(0, m.vi + 1);
  m.versions.push({ t: texte, par });
  m.vi = m.versions.length - 1;
  m.surligne = avant ? nouveaux(avant, texte) : null;
  S.edition = false;
  m.main = false;
  dessineReponse(m);
}

function envoyer(m) {
  const v = m.versions[m.vi];
  if (!v || m.travail) return;
  m.envoye = v.t;
  m.envoyeQuand = Date.now();
  m.depuis = m.recu;
  m.etat = "envoye";
  S.edition = false;
  toast("Envoyé depuis " + m.recu + " (maquette : rien n'est parti).");
  dessineListe();
  dessineLecture();
}

/* ---------- nouvel e-mail ---------- */
function nouvelEmail() {
  S.ouvert = null;
  S.edition = false;
  S.nouveau = { de: NOS.contact, a: "", objet: "", t: "", chat: [], travail: false };
  mail.dataset.vue = "lecture";
  dessineListe();
  dessineLecture();
}

function dessineNouveau(z) {
  const n = S.nouveau;
  const h = el("div", "l-haut");
  h.append(bouton("‹", "retour", fermerLecture), el("div", "l-titre"));
  h.lastChild.append(el("h3", null, "Nouvel e-mail"));
  z.append(h);
  const corps = el("div", "l-corps");
  const doc = el("div", "l-doc");
  const c = el("section", "reponse");
  const ligneDe = el("label", "rep-ligne");
  const sel = el("select");
  sel.id = "choix-de";
  for (const [k, adr] of Object.entries(NOS)) { const o = el("option", null, adr); o.value = adr; if (adr === n.de) o.selected = true; sel.append(o); }
  sel.addEventListener("change", () => { n.de = sel.value; maj(); });
  ligneDe.append(el("span", null, "De"), sel);
  const ligneA = el("label", "rep-ligne");
  const a = el("input");
  a.type = "email"; a.id = "nouveau-a"; a.placeholder = "adresse@exemple.be"; a.value = n.a;
  a.addEventListener("input", () => { n.a = a.value; maj(); });
  ligneA.append(el("span", null, "À"), a);
  const ligneO = el("label", "rep-ligne");
  const o = el("input");
  o.id = "nouveau-objet"; o.placeholder = "Objet"; o.value = n.objet;
  o.addEventListener("input", () => { n.objet = o.value; });
  ligneO.append(el("span", null, "Objet"), o);
  const ta = el("textarea", "rep-texte");
  ta.id = "nouveau-texte";
  ta.placeholder = "Écris toi-même, ou demande à l'agent de le rédiger (à droite).";
  ta.value = n.t;
  ta.addEventListener("input", () => { n.t = ta.value; n.main = true; maj(); });
  const bas = el("div", "rep-bas");
  const env = bouton("", "bt plein envoyer", () => {
    ENVOYES_NOUVEAUX.push({ id: "n-" + Date.now(), nouveau: true, objet: n.objet || "(sans objet)", a: n.a, nom: n.a, depuis: n.de, envoye: n.t, envoyeQuand: Date.now(), etat: "envoye", recu: n.de, texte: "" });
    toast("Envoyé depuis " + n.de + " (maquette : rien n'est parti).");
    S.nouveau = null;
    S.dossier = "envoyes";
    mail.dataset.vue = "liste";
    dessineListe(); dessineLecture();
  });
  env.id = "envoyer";
  bas.append(bouton("Annuler", "lien", fermerLecture), env);
  c.append(ligneDe, ligneA, ligneO, ta, bas);
  doc.append(c);
  // Discussion : l'agent rédige le premier jet
  const ch = el("div", "l-chat");
  const tete = el("div", "chat-tete");
  tete.append(el("b", null, "Demander à l'agent"), el("span", "fine", "Dis-lui à qui tu écris et pourquoi : il rédige, tu relis."));
  ch.append(tete);
  const fil = el("div", "chat-fil");
  n.chat.forEach(b => { const x = el("div", "bulle " + b.qui); x.append(el("span", "bulle-qui", b.qui === "toi" ? "Toi" : "Agent"), el("span", "bulle-t", b.t)); fil.append(x); });
  if (n.travail) { const w = el("div", "bulle agent travail"); w.append(el("i", "roue"), el("span", null, "J'écris… (en vrai : 10 à 40 s)")); fil.append(w); }
  ch.append(fil);
  const f = el("form", "chat-saisie");
  const q = el("textarea");
  q.rows = 1; q.placeholder = "Ex. : relance le garage pour la présentation"; q.setAttribute("aria-label", "Écrire à l'agent");
  const go = el("button", "bt plein", "Envoyer à l'agent");
  go.type = "submit"; go.disabled = n.travail;
  q.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
  f.addEventListener("submit", e => {
    e.preventDefault();
    const t = q.value.trim();
    if (!t || n.travail) return;
    q.value = "";
    n.chat.push({ qui: "toi", t });
    n.travail = true;
    n.travailDebut = Date.now();
    const base = n.t;
    dessineLecture();
    dessineAgents();
    setTimeout(() => {
      n.travail = false;
      let phrase = t.charAt(0).toUpperCase() + t.slice(1);
      if (!/[.!?]$/.test(phrase)) phrase += ".";
      const jet = `Bonjour,\n\n${phrase}\n\n${SIGN}`;
      if (n.t !== base) n.chat.push({ qui: "agent", t: "Tu as écrit dans l'e-mail pendant ce temps : je n'ai rien remplacé." });
      else { n.t = jet; n.chat.push({ qui: "agent", t: "Premier jet écrit (maquette : en vrai, je rédige vraiment à partir de ta demande)." }); }
      if (S.nouveau === n) dessineLecture();
      dessineAgents();
    }, D_REFLEXION);
  });
  f.append(q, go);
  ch.append(f);
  corps.append(doc, ch);
  z.append(corps);
  function maj() {
    env.textContent = "Valider et envoyer depuis " + n.de.split("@")[0] + "@";
    env.disabled = !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(n.a.trim()) || !n.t.trim();
  }
  maj();
}

/* ---------- divers ---------- */
let toastMinuteur;
function toast(t) {
  const x = $("#toast");
  x.textContent = t;
  x.hidden = false;
  clearTimeout(toastMinuteur);
  toastMinuteur = setTimeout(() => { x.hidden = true; }, 4000);
}

function finPrep(m) {
  const a = m.apresPrep;
  m.etat = a.etat;
  m.fini = { quand: Date.now(), quoi: a.etat === "question" ? "une question pour toi" : "réponse prête" };
  m.chat.push({ qui: "agent", t: a.chat, question: a.etat === "question" });
  if (a.brouillon) { m.versions = [{ t: a.brouillon, par: "agent" }]; m.vi = 0; }
  else m.rediger = rep => `Bonjour Thomas,\n\nMerci pour votre question. ${rep.replace(/[.\s]+$/, "")}.\n\nN'hésitez pas si vous avez d'autres questions.\n\n${SIGN}`;
  dessineListe();
  // On ne redessine l'e-mail ouvert que si c'est celui-là (jamais pendant que Lucas écrit ailleurs)
  if (S.ouvert === m.id) dessineLecture();
}

document.querySelectorAll("[data-dossier]").forEach(b => b.addEventListener("click", () => {
  S.dossier = b.dataset.dossier;
  S.ouvert = null; S.nouveau = null;
  mail.dataset.vue = "liste";
  dessineListe(); dessineLecture();
}));
document.querySelectorAll("[data-filtre]").forEach(b => b.addEventListener("click", () => { S.filtre = b.dataset.filtre; dessineListe(); }));
$("#nouveau").addEventListener("click", nouvelEmail);
$("#nouveau-tel").addEventListener("click", nouvelEmail);

// Ordinateur : l'e-mail le plus important (question pour toi) n'est pas ouvert d'office : on montre d'abord comment ça marche.
dessineListe();
dessineLecture();
// Thomas et la boulangerie : en préparation à l'ouverture, prêts quelques secondes après
setTimeout(() => finPrep(trouve("m-thomas")), D_PREP);
setTimeout(() => finPrep(trouve("m-boulangerie")), trouve("m-boulangerie").apresPrep.delai);
// « En ce moment » : les secondes avancent
setInterval(dessineAgents, 1000);
// Un nouvel e-mail arrive : il est préparé tout seul
setTimeout(() => {
  const m = { ...ARRIVEE, quand: Date.now() };
  init(m);
  MAILS.push(m);
  dessineListe();
  toast("Nouvel e-mail de " + m.nom + " : l'agent prépare la réponse.");
  setTimeout(() => finPrep(m), D_PREP);
}, D_ARRIVEE);
