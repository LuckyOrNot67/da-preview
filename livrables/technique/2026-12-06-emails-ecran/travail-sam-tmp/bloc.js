// ---------- E-mails v2 : un poste de validation (maquette v3 de Léo, oui de Lucas le 2026-12-06 ; écran : Sam) ----------
// Chaque e-mail reçu est préparé par un agent (réponse prête, ou question pour Lucas). Lucas relit, discute avec l'agent (réécriture
// en direct, changements surlignés, retour à la version d'avant), valide : ça part de l'adresse imposée (calculée par le serveur).
// À gauche : Nouvel e-mail, Réception, Envoyés, Brouillons, Prospection (e-mails des agents à valider), tri par état, par adresse, « En ce moment ».
// Routes : livrables/technique/2026-12-05-emails-refonte/contrat.md + serveur.md (Malo). QG en ligne : seulement « Prospection ».
// Garde-fous : tout ce qui vient d'un e-mail passe par textContent ; la case pour écrire à l'agent et le texte modifié à la main
// sont construits UNE fois par e-mail ouvert : aucune mise à jour automatique ne les reconstruit (texte, curseur, focus gardés).
const MX = { jeton: null };
async function mxJeton() {
  if (!MX.jeton) { const r = await fetch("/api/messagerie/jeton", { cache: "no-store" }); if (!r.ok) throw Object.assign(new Error("messagerie"), { status: r.status, corps: {} }); MX.jeton = (await r.json()).jeton; }
  return MX.jeton;
}
async function mxApi(chemin, o = {}, encore = true) {
  await mxJeton();
  const r = await fetch(chemin, { ...o, cache: "no-store", headers: { ...o.headers, "X-Adsmove-Jeton": MX.jeton } });
  // le jeton change à chaque relance du QG local : on le redemande une fois
  if (r.status === 403 && encore && (await r.clone().json().catch(() => ({}))).erreur === "jeton") { MX.jeton = null; return mxApi(chemin, o, false); }
  // refus : le serveur rend {"erreur": "phrase"} (+ derniere, travail, de_impose selon le cas)
  if (!r.ok) { const corps = await r.json().catch(() => ({})); throw Object.assign(new Error("messagerie"), { status: r.status, corps }); }
  return r.json();
}
const mxPost = (chemin, corps) => mxApi(chemin, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
const mxEl = (tag, cls, texte) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texte != null) e.textContent = String(texte); return e; };
const mlBouton = (texte, cls, fn) => { const b = mxEl("button", cls, texte); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };

const ML_ETATS = { prep: ["En préparation", "gris"], question: ["Question pour toi", "jaune"], prete: ["Réponse prête", "vert"], echec: ["Échec de préparation", "rouge"], envoye: ["Envoyé", "mut"], sansrep: ["Sans réponse", "mut"] };
const ML_ATRAITER = new Set(["prep", "question", "prete", "echec"]), ML_TRI = ["question", "prete", "prep", "echec"];
const ML = { dossier: LOCAL ? "reception" : "prospection", filtre: "atraiter", filtreChoisi: false, adr: null, sel: null, nouv: null,
  rec: null, env: null, brs: null, sig: "", envSig: "", brsSig: "", prep: null, ce: null, adr4: [], releve: null, releveSig: "", releveT: 0, indispo: false, panne: false,
  f: null, edition: false, touche: false, bases: new Map(), aSauver: null, tSauve: 0, chaine: Promise.resolve(), etatSauve: "", envoi: false, demande: false,
  flux: null, fin: null, partiel: null, baseTexte: "", surligne: null, revSrc: null, filBas: false, nouvSauve: "", tNouv: 0, minuteur: 0 };
const mlVisible = () => vue === "emails" && !P.hidden && !!$("#ml");
const mlRepeindre = () => { if (mlVisible()) mlPeindre(); };
const mlCourt = (a) => (a ? String(a).split("@")[0] + "@" : "");
const mlIdOuvert = () => ML.sel ?? ML.nouv?.id ?? null;
const mlCleSaisie = () => "em:" + (ML.sel ?? (ML.nouv ? "nouveau" : ""));
const mlNom = (id) => { const m = ML.rec?.find((x) => x.id === String(id)); return m ? m.nom || m.adr || "(sans nom)" : String(id).startsWith("n-") ? "Nouvel e-mail" : "Un e-mail"; };
const mlSecondes = (d) => { const s = Math.max(0, Math.round((Date.now() - new Date(d)) / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min`; };
const mlRaisonPrep = (r) => (/consigne/.test(r ?? "") ? "pas encore en marche : la façon d'écrire des agents est en préparation" : /interrupteur/.test(r ?? "") ? "coupée (Réglages, en bas à gauche)" : r || "pas en marche");
const mlRaisonDe = { normal: "· l'adresse qui a reçu son e-mail", plusieurs: "· la première de tes adresses qui a reçu son e-mail", suite: "· l'adresse de ta dernière réponse dans cette conversation", atrier: "· reçu en copie cachée : contact@ par défaut" };
// les secondes de « En ce moment » et de « Je réécris… » avancent toutes seules (rien n'est reconstruit)
setInterval(() => { if (mlVisible()) for (const s of P.querySelectorAll("[data-mls]")) s.textContent = mlSecondes(s.dataset.mls); }, 1000);

/* ---------- différences mot à mot (changements surlignés), reprises de la maquette ---------- */
const mlMots = (t) => String(t).split(/(\s+)/).filter((x) => x !== "");
function mlDiff(avant, apres) {
  // "=" gardé, "+" ajouté (surligné), "-" retiré (barré). Plus longue sous-suite commune ; trop long = pas de surlignage.
  const a = mlMots(avant), b = mlMots(apres), n = a.length, m = b.length;
  if (n * m > 4e6) return null;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ops = []; let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { ops.push({ t: b[j], k: "=" }); i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { ops.push({ t: b[j], k: /^\s+$/.test(b[j]) ? "=" : "+" }); j++; }
    else { if (!/^\s+$/.test(a[i])) ops.push({ t: a[i], k: "-" }); i++; }
  }
  return ops;
}
function mlRemplir(z, texte, ops) {
  z.replaceChildren();
  if (!ops) { z.textContent = texte; return; }
  for (const o of ops) {
    if (o.k === "+") z.append(mxEl("mark", "", o.t));
    else if (o.k === "-") { const av = z.lastChild?.textContent; if (av && !/\s$/.test(av)) z.append(" "); z.append(mxEl("del", "", o.t), " "); }
    else z.append(o.t);
  }
}

/* ---------- données (serveur local) ---------- */
async function mlChargerEnv() {
  let R; try { R = await mxApi("/api/messagerie/liste?dossier=envoyes&filtre=tout"); } catch { return false; }
  const s = JSON.stringify(R.messages); if (s === ML.envSig) return false; ML.envSig = s; ML.env = R.messages; return true;
}
async function mlChargerBrs() {
  let R; try { R = await mxApi("/api/messagerie/liste?dossier=brouillons&filtre=tout"); } catch { return false; }
  const s = JSON.stringify(R.messages); if (s === ML.brsSig) return false; ML.brsSig = s; ML.brs = R.messages; return true;
}
async function mlRafraichir() {
  clearTimeout(ML.minuteur);
  if (!LOCAL) return;
  try {
    const R = await mxApi("/api/messagerie/liste?dossier=reception&filtre=tout");
    ML.panne = false; ML.indispo = false;
    if (!ML.adr4.length) { const a = await mxApi("/api/messagerie/adresses").catch(() => null); if (a) ML.adr4 = (a.de ?? []).filter((x) => x.boite !== "nominative").map((x) => x.adresse); }
    const sig = JSON.stringify([R.messages.map((m) => [m.id, m.etat, m.lu, m.file]), R.preparation, R.en_ce_moment]);
    let change = sig !== ML.sig; ML.sig = sig; ML.rec = R.messages; ML.prep = R.preparation; ML.ce = R.en_ce_moment;
    if (mxNb !== (R.nb_atraiter ?? 0)) { mxNb = R.nb_atraiter ?? 0; majBadges(); }
    if (mlVisible() && ML.dossier === "envoyes" && (await mlChargerEnv())) change = true;
    if (await mlChargerBrs()) change = true;
    // état de la relève et de l'envoi (interrupteurs, garde-fou 8) : relu toutes les 30 s quand l'onglet est ouvert
    if (mlVisible() && Date.now() - ML.releveT > 30000) {
      ML.releveT = Date.now(); const L = await mxApi("/api/messagerie").catch(() => null);
      if (L) { const s = JSON.stringify([L.active, L.erreur, L.en_cours, L.derniere_releve, L.envoi_actif, L.envoyes_aujourdhui]); if (s !== ML.releveSig) { ML.releveSig = s; ML.releve = { active: L.active, erreur: L.erreur, en_cours: L.en_cours, derniere_releve: L.derniere_releve, envoi_actif: L.envoi_actif, envoyes_aujourdhui: L.envoyes_aujourdhui }; change = true; } }
    }
    if (change) mlRepeindre();
    // l'e-mail ouvert : relu quand son état bouge dans la liste (préparation finie, envoyé d'ailleurs…)
    if (mlVisible() && ML.sel && ML.f && !ML.flux) { const m = ML.rec.find((x) => x.id === ML.sel); if (m && (m.etat !== ML.f.etat || m.file !== !!ML.f.file)) mlRelire(); }
  } catch (e) {
    if (ML.rec) ML.panne = true; else ML.indispo = e.status === 404 ? "ancien" : true;
    mlRepeindre();
  }
  // un agent au travail : on regarde plus souvent (le serveur est sur le Mac, ça ne coûte rien)
  const vite = mlVisible() && ((ML.ce?.travaux?.length ?? 0) + (ML.ce?.en_attente?.length ?? 0) > 0);
  ML.minuteur = setTimeout(mlRafraichir, vite ? 3000 : 10000);
}

/* ---------- le panneau ---------- */
function panneauEmails() {
  if (mlVisible()) return mlPeindre();
  ouvert = null; suivi = null;
  if (!LOCAL) ML.dossier = "prospection";
  ouvrir(`${tete("E-mails", "…")}<div class="ml" id="ml" data-vue="liste">
    <aside class="ml-col ml-nav" aria-label="Dossiers">
      <button type="button" class="ml-bt plein ml-nouveau" data-ml="nouveau">+ Nouvel e-mail</button>
      <nav class="ml-dossiers" id="ml-dossiers"></nav>
      <section class="ml-tri" id="ml-tri-etat" aria-label="Trier par état"><h4>Par état</h4><div id="ml-etats"></div></section>
      <section class="ml-tri" id="ml-tri-adr" aria-label="Trier par adresse"><h4 id="ml-titre-adr">Reçu sur</h4><div id="ml-adrs"></div></section>
      <section class="ml-ce" id="ml-ce" aria-label="Agents au travail"><h4>En ce moment <span class="fine" id="ml-nb-agents"></span></h4><div id="ml-agents" role="list"></div><p class="fine">Rien ne part sans ton clic. Marche quand le QG tourne sur ton Mac.</p></section>
      <details class="ml-regl" id="ml-regl"><summary>Réglages : relève, envoi, préparation</summary><div id="ml-regl-corps"></div></details>
    </aside>
    <section class="ml-col ml-liste" aria-label="Liste des e-mails">
      <div class="ml-col-haut"><h3 id="ml-titre-liste">Réception</h3><div class="ml-segs ml-tel" id="ml-segs" role="group" aria-label="Dossiers"></div><button type="button" class="ml-bt plein ml-rond ml-tel" data-ml="nouveau" aria-label="Nouvel e-mail">+</button></div>
      <div class="ml-filtres" id="ml-filtres" role="group" aria-label="Filtres"></div>
      <div class="ml-tri-actif" id="ml-tri-actif" hidden></div>
      <div class="ml-info" id="ml-info" hidden></div>
      <button type="button" class="ml-agents-tel ml-tel" id="ml-agents-tel"></button>
      <div class="ml-lignes" id="ml-lignes" role="list" data-sc="ml-lignes"></div>
    </section>
    <section class="ml-col ml-lecture" aria-label="E-mail ouvert"><div class="ml-l" id="ml-l"></div></section>
  </div>`, false, true, true);
  mlPeindre();
  if (LOCAL) mlRafraichir();
}
function mlPeindre() {
  const Z = $("#ml"); if (!Z) return;
  const nat = (ML.rec ?? []).filter((m) => ML_ATRAITER.has(m.etat)).length, nv = aValider(), fine = P.querySelector(".p-haut .fine");
  if (fine) fine.textContent = [LOCAL && nat && `${nat} à traiter`, nv && `${nv} à valider`].filter(Boolean).join(" · ") || (LOCAL && !ML.rec && !ML.indispo ? "chargement…" : "rien de neuf");
  // filtre par défaut « À traiter » ; « Tout » tant que la préparation automatique n'est pas en marche (sinon la liste serait vide)
  if (!ML.filtreChoisi) ML.filtre = ML.prep && !ML.prep.active ? "tout" : "atraiter";
  Z.dataset.vue = ML.sel || ML.nouv ? "lecture" : "liste"; Z.dataset.dossier = ML.dossier;
  mlNav(); mlListe(); mlLecture();
}
const mlPasse = (m, f) => f === "tout" || (f === "atraiter" ? ML_ATRAITER.has(m.etat) : m.etat === f);
function mlTriLigne(nom, n, on, cl, k, v) {
  const b = mlBouton("", "ml-tri-ligne" + (on ? " on" : "") + (n ? "" : " zero")); b.dataset.ml = k; b.dataset.v = v; b.setAttribute("aria-pressed", String(on));
  b.append(mxEl("i", cl === "gris" && n ? "ml-roue gris" : "ml-point " + cl), mxEl("span", "ml-tri-nom", nom), mxEl("em", "ml-tri-nb", n));
  return b;
}
function mlDossiers() {
  const nat = (ML.rec ?? []).filter((m) => ML_ATRAITER.has(m.etat)).length, nv = aValider(), nb = ML.brs?.length ?? 0;
  if (!LOCAL) return [["prospection", "Prospection", nv]];
  return [["reception", "Réception", nat], ["envoyes", "Envoyés", 0], ...(nb || ML.dossier === "brouillons" ? [["brouillons", "Brouillons", nb]] : []),
    ...(nv || (ETAT.courriers ?? []).length || ML.dossier === "prospection" ? [["prospection", "Prospection", nv]] : [])];
}
function mlNav() {
  const D = $("#ml-dossiers"), S = $("#ml-segs"); D.replaceChildren(); S.replaceChildren();
  for (const [k, nom, n] of mlDossiers()) {
    const b = mlBouton("", "ml-dossier" + (ML.dossier === k ? " on" : "")); b.dataset.ml = "dossier"; b.dataset.d = k; b.setAttribute("aria-pressed", String(ML.dossier === k));
    b.append(mxEl("span", "", nom), mxEl("em", "ml-nb" + (k === "brouillons" ? " neutre" : ""), n || "")); D.append(b);
    const s = mlBouton(nom, "ml-seg" + (ML.dossier === k ? " on" : "")); s.dataset.ml = "dossier"; s.dataset.d = k; if (n) s.append(mxEl("em", "ml-nb", n)); S.append(s);
  }
  const rec = ML.dossier === "reception", env = ML.dossier === "envoyes";
  $("#ml-tri-etat").hidden = !LOCAL || !rec; $("#ml-tri-adr").hidden = !LOCAL || !(rec || env);
  for (const x of P.querySelectorAll(".ml-nouveau, .ml-rond, #ml-ce, #ml-regl")) x.hidden = !LOCAL;
  // Par état (Réception) : les nombres suivent l'adresse choisie
  const E = $("#ml-etats"); E.replaceChildren();
  const base = (ML.rec ?? []).filter((m) => !ML.adr || m.recu_sur === ML.adr);
  for (const k of ML_TRI) { const n = base.filter((m) => m.etat === k).length; if (k === "echec" && !n && ML.filtre !== k) continue; E.append(mlTriLigne(ML_ETATS[k][0], n, ML.filtre === k, ML_ETATS[k][1], "etat", k)); }
  // Par adresse : en Réception, les nombres suivent l'état choisi ; dans Envoyés, ce qui est parti de chaque adresse
  $("#ml-titre-adr").textContent = env ? "Envoyé depuis" : "Reçu sur";
  const A = $("#ml-adrs"); A.replaceChildren();
  const pool = env ? ML.env ?? [] : (ML.rec ?? []).filter((m) => mlPasse(m, ML.filtre));
  for (const adr of ML.adr4) { const b = mlTriLigne(mlCourt(adr), pool.filter((m) => m.recu_sur === adr).length, ML.adr === adr, "adr", "adr", adr); b.title = adr; A.append(b); }
  mlAgents(); mlReglages();
}
// « En ce moment » : les agents au travail (le serveur dit lesquels ; le temps avance dans la page)
function mlAgents() {
  const Z = $("#ml-agents"); if (!Z) return; Z.replaceChildren();
  const ce = ML.ce ?? {}, T = ce.travaux ?? [], W = ce.en_attente ?? [];
  $("#ml-nb-agents").textContent = T.length ? `${T.length} au travail` : "";
  const ligne = (id, cls) => { const b = mlBouton("", "ml-agent" + (cls ? " " + cls : "")); b.dataset.ml = "agent"; b.dataset.id = id; b.setAttribute("role", "listitem"); Z.append(b); return b; };
  for (const t of T) { const s = mxEl("span", "ml-agent-temps", mlSecondes(t.depuis)); s.dataset.mls = t.depuis; ligne(t.id).append(mxEl("i", "ml-roue"), mxEl("b", "ml-agent-nom", mlNom(t.id)), s, mxEl("span", "ml-agent-quoi", t.type === "revision" ? "L'agent réécrit ta réponse" : "L'agent prépare la réponse")); }
  for (const t of W) ligne(t.id, "attend").append(mxEl("i", "ml-point gris"), mxEl("b", "ml-agent-nom", mlNom(t.id)), mxEl("span", "ml-agent-temps", ""), mxEl("span", "ml-agent-quoi", "En file d'attente : un agent à la fois"));
  if (!T.length && !W.length) Z.append(mxEl("p", "ml-agent-vide", ML.prep && !ML.prep.active ? `Préparation automatique ${mlRaisonPrep(ML.prep.raison)}.` : "Aucun agent au travail. Dès qu'un e-mail arrive, un agent s'y met tout seul."));
  const d = ce.dernier;
  if (d?.id && !T.some((t) => t.id === d.id)) ligne(d.id, "fini").append(mxEl("i", "ml-coche", d.echec ? "!" : "✓"), mxEl("b", "ml-agent-nom", mlNom(d.id)), mxEl("span", "ml-agent-temps", "il y a " + duree(d.fini)), mxEl("span", "ml-agent-quoi", d.echec ? "Échec : à réessayer" : d.type === "revision" ? "Fini : réponse réécrite" : "Fini : préparation terminée"));
  // téléphone : une ligne résumée au-dessus de la liste
  const tel = $("#ml-agents-tel"); tel.replaceChildren();
  if (T.length) { tel.append(mxEl("i", "ml-roue"), mxEl("span", "", (T.length > 1 ? `${T.length} agents préparent : ` : "Un agent prépare : ") + T.map((t) => mlNom(t.id)).join(", "))); tel.dataset.ml = "agent"; tel.dataset.id = T[0].id; }
  else { tel.append(mxEl("span", "", W.length ? `${W.length} en file d'attente · rien ne part sans ton clic` : "Aucun agent au travail · rien ne part sans ton clic")); delete tel.dataset.ml; }
  tel.hidden = !LOCAL || ML.dossier === "prospection";
}
// Réglages (garde-fou 8) : couper ou rallumer la relève, l'envoi et la préparation automatique
function mlReglages() {
  const Z = $("#ml-regl-corps"); if (!Z) return; Z.replaceChildren();
  const R = ML.releve, pr = ML.prep;
  const L = [["releve", "Relève", !R ? "…" : !R.active ? "coupée : les e-mails n'arrivent plus" : R.en_cours ? "en cours…" : `relevé ${R.derniere_releve ? jourHeure(R.derniere_releve) : "jamais"} · toutes les 5 min`, R?.active !== false, !R],
    ["envoi", "Envoi", !R ? "…" : R.envoi_actif === false ? "coupé : rien ne peut partir" : `en marche · ${R.envoyes_aujourdhui ?? 0} parti${(R.envoyes_aujourdhui ?? 0) > 1 ? "s" : ""} aujourd'hui`, R?.envoi_actif !== false, !R],
    ["preparation", "Préparation", !pr ? "…" : pr.active ? `en marche · ${pr.lances_heure}/${pr.plafond} cette heure` : mlRaisonPrep(pr.raison), !/interrupteur/.test(pr?.raison ?? ""), !pr]];
  for (const [k, nom, txt, on, attente] of L) {
    const l = mxEl("div", "ml-regl-l"), t = mxEl("span"); t.append(mxEl("b", "", nom), mxEl("span", "fine", txt));
    const b = mlBouton(on ? "Couper" : "Rallumer", "ml-bt petit"); b.dataset.ml = "reglage"; b.dataset.v = k; b.dataset.on = on ? "1" : ""; b.disabled = attente;
    l.append(t, b); Z.append(l);
  }
}
function mlPuce(texte, on, k, v, cl = "") { const b = mlBouton(texte, "ml-filtre" + cl + (on ? " on" : "")); b.dataset.ml = k; b.dataset.v = v; b.setAttribute("aria-pressed", String(on)); return b; }
function mlListe() {
  const F = $("#ml-filtres"), Z = $("#ml-lignes"), rec = ML.dossier === "reception", env = ML.dossier === "envoyes";
  $("#ml-titre-liste").textContent = { reception: "Réception", envoyes: "Envoyés", brouillons: "Brouillons", prospection: "Prospection" }[ML.dossier];
  F.replaceChildren(); F.hidden = !LOCAL || !(rec || env);
  if (rec) {
    F.append(mlPuce("À traiter", ML.filtre === "atraiter", "filtre", "atraiter"), mlPuce("Tout", ML.filtre === "tout", "filtre", "tout"));
    const nat = (ML.rec ?? []).filter((m) => ML_ATRAITER.has(m.etat) && (!ML.adr || m.recu_sur === ML.adr)).length; F.firstChild.append(mxEl("em", "", nat));
    // téléphone : les tris en puces qui défilent (ordinateur : colonne de gauche)
    const base = (ML.rec ?? []).filter((m) => !ML.adr || m.recu_sur === ML.adr);
    for (const k of ML_TRI) { const n = base.filter((m) => m.etat === k).length; if (k !== "echec" || n) F.append(mlPuce(`${ML_ETATS[k][0]} ${n}`, ML.filtre === k, "etat", k, " ml-tel-puce " + ML_ETATS[k][1])); }
  }
  if (rec || env) { const pool = env ? ML.env ?? [] : (ML.rec ?? []).filter((m) => mlPasse(m, ML.filtre)); for (const adr of ML.adr4) F.append(mlPuce(`${mlCourt(adr)} ${pool.filter((m) => m.recu_sur === adr).length}`, ML.adr === adr, "adr", adr, " ml-tel-puce adr")); }
  // rappel du tri choisi + « Tout voir »
  const ta = $("#ml-tri-actif"), morceaux = []; ta.replaceChildren();
  if (rec && ML_ETATS[ML.filtre]) morceaux.push(ML_ETATS[ML.filtre][0]);
  if ((rec || env) && ML.adr) morceaux.push((env ? "depuis " : "reçu sur ") + ML.adr);
  ta.hidden = !morceaux.length;
  if (morceaux.length) { const b = mlBouton("Tout voir", "ml-lien"); b.dataset.ml = "tout-voir"; ta.append(mxEl("span", "", "Trié : " + morceaux.join(" · ")), b); }
  mlInfo();
  if (ML.dossier === "prospection") return mlProspection(Z);
  if (Z.classList.contains("ml-prosp")) { Z.classList.remove("ml-prosp"); delete Z.dataset.sig; }
  const charge = rec ? ML.rec : env ? ML.env : ML.brs;
  const L = rec ? (ML.rec ?? []).filter((m) => mlPasse(m, ML.filtre) && (!ML.adr || m.recu_sur === ML.adr)) : env ? (ML.env ?? []).filter((m) => !ML.adr || m.recu_sur === ML.adr) : ML.brs ?? [];
  const haut = Z.scrollTop; Z.replaceChildren();
  if (!charge) Z.append(mxEl("p", "ml-vide", ML.indispo ? "La messagerie de ton Mac ne répond pas pour l'instant." : "Chargement des e-mails…"));
  else if (!L.length) Z.append(mxEl("p", "ml-vide", ML.adr || ML_ETATS[ML.filtre] ? "Rien ici pour ce tri." : env ? "Rien d'envoyé pour l'instant." : !rec ? "Aucun brouillon." : ML.filtre === "atraiter" ? "Tout est traité. Les nouveaux e-mails arriveront ici, déjà préparés." : "Aucun e-mail relevé pour l'instant."));
  const ouvertId = mlIdOuvert();
  for (const m of L) {
    const b = mlBouton("", "ml-ligne"); b.dataset.ml = "ouvrir"; b.dataset.id = m.id; b.setAttribute("role", "listitem");
    if (rec && !m.lu) { b.classList.add("non-lu"); b.setAttribute("aria-label", `Pas encore ouvert : ${m.objet || "sans objet"}`); }
    if (rec && !ML_ATRAITER.has(m.etat)) b.classList.add("traite");
    if (ouvertId === m.id) b.classList.add("on");
    const pied = mxEl("span", "ml-pied");
    if (rec) pied.append(mlTag(m.etat, m.file));
    if (m.erreur) pied.append(mxEl("span", "ml-err", m.erreur));
    pied.append(mxEl("span", "ml-alias", rec ? `sur ${mlCourt(m.recu_sur) || "copie cachée"}` : `depuis ${mlCourt(m.recu_sur)}`));
    b.append(mxEl("span", "ml-qui", rec ? m.nom || m.adr || "(sans expéditeur)" : `À : ${m.adr || "(pas encore de destinataire)"}`), mxEl("span", "ml-quand", m.quand ? jourHeure(m.quand) : ""),
      mxEl("span", "ml-obj", m.objet || "(sans objet)"), mxEl("span", "ml-debut", m.apercu || ""), pied);
    Z.append(b);
  }
  Z.scrollTop = haut;
}
function mlTag(etat, file) {
  const [nom, cl] = ML_ETATS[etat] ?? [etat, "mut"], t = mxEl("span", "ml-etat " + cl, file && etat === "prep" ? "En file d'attente" : nom);
  if (etat === "prep" && !file) t.prepend(mxEl("i", "ml-roue"));
  return t;
}
function mlInfo() {
  const I = $("#ml-info"), t = []; I.replaceChildren();
  if (!LOCAL) t.push(["", "Tes e-mails reçus et envoyés sont dans le QG de ton Mac. Ici : les e-mails préparés par les agents de prospection, à valider."]);
  else if (ML.indispo === "ancien") t.push(["rouge", "La nouvelle messagerie démarre au prochain redémarrage du QG sur ton Mac (il se fait tout seul)."]);
  else if (ML.indispo) t.push(["rouge", "La messagerie de ton Mac ne répond pas pour l'instant."]);
  else if (ML.panne) t.push(["rouge", "Le serveur local ne répond pas : la liste n'est plus à jour."]);
  if (LOCAL && ML.dossier !== "prospection") {
    if (ML.releve?.erreur) t.push(["rouge", ML.releve.erreur]);
    if (ML.releve && !ML.releve.active) t.push(["jaune", "Relève coupée : les nouveaux e-mails n'arrivent plus (Réglages, en bas à gauche)."]);
    if (ML.dossier === "reception" && ML.prep && !ML.prep.active) t.push(["jaune", `Préparation automatique ${mlRaisonPrep(ML.prep.raison)}. Tu peux répondre toi-même : ouvre un e-mail, puis « Écrire moi-même ».`]);
    else if (ML.dossier === "reception" && ML.prep?.active && ML.prep.lances_heure >= ML.prep.plafond) t.push(["jaune", `${ML.prep.plafond} préparations dans l'heure : les suivantes attendent leur tour.`]);
  }
  for (const [c, x] of t) I.append(mxEl("p", c, x));
  I.hidden = !t.length;
}
// Prospection : les e-mails préparés par les agents (entreprise/courriers/), comme avant. Reconstruit seulement quand ils changent.
function mlProspection(Z) {
  const C = COURRIERS(), sig = JSON.stringify(C.map((c) => [c.id, c.etat, c.erreur, c.attente, c.mot, c.date_envoi]));
  if (!Z.classList.contains("ml-prosp")) { Z.classList.add("ml-prosp"); delete Z.dataset.sig; }
  if (Z.dataset.sig === sig) return; Z.dataset.sig = sig;
  const att = C.filter((c) => c.etat === "a_valider"), autres = C.filter((c) => c.etat !== "a_valider").sort((x, y) => new Date(y.date) - new Date(x.date));
  Z.innerHTML = `<p class="lead">Les e-mails de prospection préparés par les agents. Rien ne part sans ton OK, et tu en reçois une copie dans la boîte principale.</p>
    <h3>À valider <em class="pastille" ${att.length ? "" : "hidden"}>${att.length}</em></h3>${att.length ? att.map(carteMail).join("") : `<div class="vide-b">Aucun e-mail n'attend ta validation.</div>`}
    ${autres.length ? `<h3>Déjà traités</h3>${autres.map(carteMail).join("")}` : ""}`;
}

/* ---------- l'e-mail ouvert ---------- */
function mlLecture() {
  const Z = $("#ml-l"); if (!Z) return;
  const etatF = ML.f ? "ok" : ML.f === false ? "x" : "…";
  const cle = ML.nouv ? `n:${ML.nouv.cle}:${ML.nouv.id && !ML.f ? "…" : "ok"}` : ML.sel ? `m:${ML.sel}:${etatF}` : "vide";
  if (Z.dataset.cle !== cle) { Z.dataset.cle = cle; Z.replaceChildren(); mlConstruire(Z); }
  mlMaj();
}
function mlAccueil() {
  const a = mxEl("div", "ml-accueil");
  a.append(mxEl("h3", "", "Ici, tu ne lis pas tes e-mails : tu valides."));
  const ol = mxEl("ol");
  for (const t of ["Un e-mail arrive : un agent le lit tout seul, tout de suite.", "Il prépare la réponse. S'il lui manque une info (un prix, une date…), il te pose la question dans l'e-mail.",
    "Tu relis. Tu veux changer quelque chose ? Tu lui écris, comme dans un chat, et tu vois la réponse changer.", "Tu cliques sur « Valider et envoyer ». Elle part de l'adresse qui a reçu l'e-mail. Rien ne part sans ton clic."]) ol.append(mxEl("li", "", t));
  a.append(ol, mxEl("p", "fine", "Ouvre un e-mail de la liste."));
  return a;
}
function mlCarte(qui, quand, texte, cls, det) {
  const c = mxEl("article", "ml-msg" + (cls ? " " + cls : "")), t = mxEl("div", "ml-msg-tete");
  t.append(mxEl("span", "ml-avatar", /nous/.test(cls) ? "L" : String(qui || "?").split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase()), mxEl("b", "", qui || "(sans nom)"), mxEl("span", "ml-quand", quand ? jourHeure(quand) : ""), mxEl("span", "ml-det", det || ""));
  c.append(t, mxEl("div", "ml-msg-texte", texte ?? ""));
  return c;
}
function mlHaut(Z, titre) {
  const h = mxEl("div", "ml-haut"), r = mlBouton("‹", "ml-retour"); r.dataset.ml = "retour"; r.setAttribute("aria-label", "Retour à la liste");
  const t = mxEl("div", "ml-titre"); t.append(mxEl("h3", "", titre), mxEl("span", "ml-tag-zone")); h.append(r, t); Z.append(h);
}
function mlConstruire(Z) {
  if (ML.nouv) return mlConstruireNouveau(Z);
  if (!ML.sel) return Z.append(mlAccueil());
  const f = ML.f, m = [...(ML.rec ?? []), ...(ML.env ?? [])].find((x) => x.id === ML.sel);
  mlHaut(Z, (f?.email ?? m)?.objet || "(sans objet)");
  if (!f) return Z.append(mxEl("p", "ml-vide", f === false ? "Impossible d'ouvrir cet e-mail pour l'instant." : "Chargement…"));
  const corps = mxEl("div", "ml-corps"), doc = mxEl("div", "ml-doc"), chat = mxEl("div", "ml-chat"), e = f.email;
  doc.dataset.sc = "ml-doc-" + ML.sel; corps.append(doc, chat); Z.append(corps);
  if (/^[sb]-/.test(e.id)) { corps.classList.add("seul"); chat.remove(); doc.append(mlCarte("Toi", e.quand, e.texte || "(e-mail sans texte)", "nous", `depuis ${e.recu_sur} · à ${e.adr}`)); return; }
  if (f.avant?.length) { const b = mlBouton(`${f.avant.length} message${f.avant.length > 1 ? "s" : ""} avant`, "ml-replies", () => b.replaceWith(...f.avant.map((a) => mlCarte(a.qui, a.quand, a.texte, a.depuis === "envoyé" ? "nous petit" : "petit", a.depuis === "envoyé" ? "envoyé" : "reçu")))); doc.append(b); }
  doc.append(mlCarte(e.nom || e.adr, e.quand, e.texte || "(e-mail sans texte)", "", `${e.adr} · a écrit à ${e.recu_sur || "une copie cachée"}`));
  if (e.pieces?.length) { const pj = mxEl("div", "ml-pj"); pj.append(mxEl("span", "fine", `${e.pieces.length} pièce${e.pieces.length > 1 ? "s" : ""} jointe${e.pieces.length > 1 ? "s" : ""} · à ouvrir dans ta messagerie habituelle`)); for (const p of e.pieces) pj.append(mxEl("span", "tag", `${p.nom || "sans nom"} · ${p.taille >= 1e6 ? (p.taille / 1e6).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round((p.taille || 0) / 1e3)) + " Ko"}`)); doc.append(pj); }
  const suite = mxEl("div", "ml-suite"); suite.id = "ml-suite"; doc.append(suite);
  mlConstruireChat(chat, false);
  ML.filBas = true;
}
function mlCarteReponse(f) {
  const c = mxEl("section", "ml-reponse"); c.id = "ml-rep";
  const de = mxEl("div", "ml-rep-de"); de.append(mxEl("span", "ml-cadenas", "●"), mxEl("span", "", "Ta réponse part de "), mxEl("b", "", f.de_impose?.de ?? ""), mxEl("span", "fine", mlRaisonDe[f.de_impose?.raison] ?? ""));
  const zone = mxEl("div", "ml-rep-zone"), outils = mxEl("div", "ml-rep-outils"), bas = mxEl("div", "ml-rep-bas"), err = mxEl("p", "ml-rep-err");
  zone.id = "ml-rep-zone"; outils.id = "ml-rep-outils"; err.id = "ml-rep-err";
  const sans = mlBouton("Ne pas répondre", "ml-lien", mlSansReponse); sans.id = "ml-sans";
  const env = mlBouton("Valider et envoyer", "ml-bt plein ml-envoyer", (ev) => mlEnvoyer(ev.currentTarget)); env.id = "ml-envoyer";
  bas.append(err, sans, env);
  c.append(de, mxEl("div", "ml-rep-a fine", `À : ${f.email.nom ? `${f.email.nom} <${f.email.adr}>` : f.email.adr}`), zone, outils, bas);
  return c;
}
// Mise à jour de ce qui est ouvert, SANS toucher à la case de discussion ni au texte en modification
function mlMaj() {
  const f = ML.f; if (!f || !$("#ml-l")) return;
  const tz = P.querySelector(".ml-tag-zone"); if (tz && !ML.nouv) tz.replaceChildren(mlTag(f.etat, f.file || f.travail?.file));
  if (ML.nouv) mlMajNouveau();
  else {
    const S = $("#ml-suite");
    if (S) {
      const k = f.etat === "envoye" ? "envoye" : "rep";
      if (S.dataset.k !== k) {
        S.dataset.k = k; S.replaceChildren();
        if (k === "rep") S.append(mlCarteReponse(f));
        else { const v = f.versions?.at(-1); S.append(v ? mlCarte("Toi", v.quand, v.texte, "nous", `envoyé depuis ${f.de_impose?.de ?? ""}`) : mxEl("p", "ml-note", "Réponse envoyée.")); ML.edition = false; }
      }
      mlMajReponse();
    }
  }
  mlMajChat();
}
function mlMajReponse() {
  const f = ML.f, zone = $("#ml-rep-zone"); if (!f || !zone) return;
  const outils = $("#ml-rep-outils"), env = $("#ml-envoyer"), vs = f.versions ?? [], v = vs.at(-1), tr = f.travail, coupe = ML.releve?.envoi_actif === false;
  // « grisé » posé au dessin, jamais après coup (erreur du 05/12)
  env.disabled = !v || !v.texte.trim() || !!tr || ML.envoi || coupe;
  env.textContent = ML.envoi ? "Envoi…" : `Valider et envoyer depuis ${mlCourt(f.de_impose?.de)}`;
  $("#ml-sans").hidden = f.etat === "sansrep" || !!tr;
  $("#ml-rep-err").textContent = coupe ? "Envoi coupé (Réglages, en bas à gauche) : rien ne peut partir." : "";
  outils.replaceChildren();
  if (ML.edition) {
    let ta = zone.querySelector("textarea.ml-rep-texte");
    if (!ta) {
      zone.replaceChildren(); ta = mxEl("textarea", "ml-rep-texte"); ta.id = "ml-rep-edit"; ta.value = ML.aSauver?.id === ML.sel ? ML.aSauver.texte : v?.texte ?? ""; ta.setAttribute("aria-label", "Texte de ta réponse");
      ta.addEventListener("input", () => { ML.touche = true; mlHauteur(ta); mlTape(ML.sel, ta.value); }); zone.append(ta); requestAnimationFrame(() => mlHauteur(ta));
    }
    mlOutils(outils); return;
  }
  zone.replaceChildren();
  if (ML.partiel != null) { const t = mxEl("div", "ml-rep-texte lu"); t.id = "ml-rep-texte"; mlRemplir(t, ML.partiel, ML.baseTexte ? mlDiff(ML.baseTexte, ML.partiel) : null); zone.append(t); outils.append(mxEl("span", "fine ml-version", "L'agent écrit…")); return; }
  if (!v) {
    const a = mxEl("div", "ml-attente");
    if (f.etat === "prep" || tr?.type === "preparation") a.append(mxEl("i", "ml-roue"), mxEl("span", "", f.file || tr?.file ? "En file d'attente : un agent à la fois sur ton Mac, il s'y met dès que le précédent a fini." : "L'agent prépare la réponse… C'est automatique, dès qu'un e-mail arrive."));
    else if (tr) a.append(mxEl("i", "ml-roue"), mxEl("span", "", "L'agent rédige la réponse avec ce que tu lui as dit…"));
    else if (f.etat === "echec") { a.classList.add("rouge"); a.append(mxEl("span", "", `La préparation a échoué${f.erreur ? ` (${f.erreur})` : ""}.`), mlBouton("Réessayer", "ml-bt petit", mlReessayer)); }
    else if (f.etat === "question") { a.classList.add("jaune"); a.append(mxEl("span", "", "Pas encore de réponse : l'agent attend ta réponse à sa question, dans la discussion.")); }
    else { a.append(mxEl("span", "", f.etat === "sansrep" ? "Classé sans réponse." : "Pas encore de réponse.")); if (ML.prep?.active) a.append(mlBouton("Préparer une réponse", "ml-bt petit", mlReessayer)); }
    if (!tr && f.etat !== "prep") a.append(mlBouton("Écrire moi-même", "ml-lien", () => mlEditer(true)));
    zone.append(a); return;
  }
  const t = mxEl("div", "ml-rep-texte lu"); t.id = "ml-rep-texte"; mlRemplir(t, v.texte, ML.surligne?.n === v.n ? ML.surligne.ops : null); zone.append(t);
  mlOutils(outils);
}
function mlHauteur(ta) { ta.style.height = "auto"; ta.style.height = Math.max(180, ta.scrollHeight + 4) + "px"; }
function mlCibleRevenir() {
  const vs = ML.f?.versions ?? [], d = vs.at(-1); if (!d) return null;
  // après un retour en arrière, le suivant continue plus loin (sinon deux clics feraient l'aller-retour)
  const src = ML.revSrc?.id === mlIdOuvert() && ML.revSrc.apres === d.n ? ML.revSrc.n : d.n;
  return [...vs].reverse().find((x) => x.n < src && x.texte !== d.texte) ?? null;
}
function mlOutils(o) {
  const f = ML.f, v = f.versions?.at(-1), tr = f.travail;
  if (v) o.append(mxEl("span", "fine ml-version", `Version ${v.n} · ${v.par === "toi" ? "modifiée par toi" : "préparée par l'agent"}`));
  if (ML.surligne?.n === v?.n && ML.surligne.ops && !ML.edition) o.append(mxEl("span", "fine ml-legende", "surligné = ajouté · barré = retiré"));
  if (ML.edition) { const s = mxEl("span", "fine ml-sauve", ML.etatSauve); s.id = "ml-sauve"; o.append(s); }
  const ed = mlBouton(ML.edition ? "Terminer" : "Modifier à la main", "ml-lien", () => mlEditer(!ML.edition)); ed.id = "ml-editer"; o.append(ed);
  const c = mlCibleRevenir();
  if (c && !ML.edition) { const r = mlBouton("↶ Revenir à la version d'avant", "ml-lien", () => mlRevenir(c)); r.id = "ml-revenir"; r.disabled = !!tr; o.append(r); }
}
function mlEditer(on) {
  if (!ML.f || ML.f.etat === "envoye") return;
  if (!on) { ML.edition = false; mlSauver(); mlMaj(); return; }
  if (ML.partiel != null) return; // le texte se remplit : on attend la fin
  ML.edition = true; ML.touche = false; ML.surligne = null; ML.etatSauve = "";
  if (!ML.bases.has(ML.sel)) ML.bases.set(ML.sel, ML.f.versions?.at(-1)?.n ?? 0);
  mlMaj(); const ta = $("#ml-rep-edit"); if (ta) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
}
function mlMajSauve() { const s = $("#ml-sauve"); if (s) s.textContent = ML.etatSauve; }

/* Enregistrement de ce que Lucas tape (≈ 0,8 s après la dernière touche). Toujours la dernière version tapée gagne : en cas de conflit
   (l'agent a fini entre-temps), on réessaie sur la nouvelle base ; la version de l'agent reste dans l'historique. */
function mlTape(id, texte) {
  ML.aSauver = { id, texte, nouv: id ? null : ML.nouv }; ML.etatSauve = "…"; mlMajSauve();
  clearTimeout(ML.tSauve); ML.tSauve = setTimeout(mlSauver, 800);
}
function mlSauver() { clearTimeout(ML.tSauve); ML.chaine = ML.chaine.then(mlSauver0, mlSauver0); return ML.chaine; }
async function mlSauver0() {
  const s = ML.aSauver; if (!s) return; ML.aSauver = null;
  if (!s.id) { s.id = await mlCreerNouveau(s.nouv); if (!s.id) { if (!ML.aSauver) ML.aSauver = s; return; } }
  let base = ML.bases.get(s.id) ?? (mlIdOuvert() === s.id ? ML.f?.versions?.at(-1)?.n ?? 0 : 0);
  for (let essai = 0; essai < 80; essai++) {
    try {
      const r = await mxPost(`/api/messagerie/${s.id}/brouillon`, { texte: s.texte, base });
      ML.bases.set(s.id, r.n);
      const f = ML.f;
      if (f && mlIdOuvert() === s.id) {
        const l = f.versions.at(-1);
        if (l && l.n === r.n) Object.assign(l, { texte: s.texte, par: "toi" }); else f.versions.push({ n: r.n, texte: s.texte, par: "toi", quand: new Date().toISOString() });
        if (["echec", "question", "prep", "sansrep"].includes(f.etat) && !f.travail) f.etat = "prete";
        if (ML.nouv) ML.nouvSauve = s.texte;
        ML.etatSauve = ML.aSauver ? "…" : "Enregistré"; mlMaj();
      }
      return;
    } catch (e) {
      if (e.status === 409 && typeof e.corps?.derniere === "number") { base = e.corps.derniere; continue; } // l'agent a fini entre-temps : ta version passe par-dessus
      if (e.status === 409 && e.corps?.travail) { ML.etatSauve = "en attente : l'agent écrit…"; mlMajSauve(); await new Promise((r) => setTimeout(r, 1500)); if (ML.aSauver?.id === s.id) return; continue; }
      if (!ML.aSauver) ML.aSauver = s; // gardé : repart à la prochaine frappe ou au prochain clic
      ML.etatSauve = e.status ? `Pas enregistré : ${e.corps?.erreur || "refusé"}` : "Pas enregistré : le serveur local ne répond pas"; mlMajSauve();
      return;
    }
  }
}
// une frappe juste avant de quitter la page part quand même (keepalive)
addEventListener("pagehide", () => {
  const s = ML.aSauver; if (!s?.id || !MX.jeton) return;
  fetch(`/api/messagerie/${s.id}/brouillon`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "X-Adsmove-Jeton": MX.jeton }, body: JSON.stringify({ texte: s.texte, base: ML.bases.get(s.id) ?? 0 }) }).catch(() => {});
});

/* La discussion avec l'agent : la case est construite une fois par e-mail ; ce qui y est tapé est gardé (changement d'e-mail, rechargement) */
function mlConstruireChat(c, nouveau) {
  const tete = mxEl("div", "ml-chat-tete");
  tete.append(mxEl("b", "", nouveau ? "Demander à l'agent" : "Discussion avec l'agent"), mxEl("span", "fine", nouveau ? "Dis-lui à qui tu écris et pourquoi : il rédige, tu relis." : "Dis-lui ce que tu veux changer, ou réponds à sa question."));
  const fil = mxEl("div", "ml-chat-fil"), sug = mxEl("div", "ml-sug"), note = mxEl("p", "fine ml-chat-note"), form = mxEl("form", "ml-saisie");
  fil.id = "ml-fil"; sug.id = "ml-sug"; note.id = "ml-chat-note"; form.id = "ml-saisie"; form.autocomplete = "off";
  for (const s of ["Plus court", "Plus chaleureux", "Propose un appel"]) sug.append(mlBouton(s, "ml-puce", () => mlDiscuter(s)));
  const k = mlCleSaisie(), ta = mxEl("textarea"), go = mxEl("button", "ml-bt plein", "Envoyer à l'agent");
  ta.name = "ml"; ta.rows = 1; ta.setAttribute("aria-label", "Écrire à l'agent"); ta.value = brouillons.get(k) ?? ""; go.type = "submit"; go.id = "ml-go";
  ta.addEventListener("input", () => { if (ta.value) brouillons.set(k, ta.value); else brouillons.delete(k); });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && grand()) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const t = ta.value.trim(); if (!t || go.disabled) return;
    if (await mlDiscuter(t)) { if (ta.value.trim() === t) ta.value = ""; if (!ta.value) brouillons.delete(k); noterEnvoi(t); }
  });
  form.append(ta, go); c.append(tete, fil, sug, note, form);
}
function mlMajChat() {
  const f = ML.f, fil = $("#ml-fil"); if (!f || !fil) return;
  const enBas = ML.filBas || fil.scrollHeight - fil.scrollTop - fil.clientHeight < 40; fil.replaceChildren();
  const D = f.discussion ?? [], derProp = f.proposition ? D.reduce((x, d, i) => (d.proposition ? i : x), -1) : -1;
  D.forEach((d, i) => {
    const b = mxEl("div", "ml-bulle " + (d.qui === "toi" ? "toi" : "agent") + (d.question ? " question" : ""));
    b.append(mxEl("span", "ml-bulle-qui", d.qui === "toi" ? "Toi" : "Agent"));
    if (d.texte) b.append(mxEl("span", "ml-bulle-t", d.texte));
    if (d.question) b.append(mxEl("span", "ml-bulle-t ml-q", d.question));
    if (i === derProp && !f.travail) b.append(mlBouton("Prendre sa version", "ml-bt petit", mlPrendre));
    fil.append(b);
  });
  if (!D.length && !f.travail) fil.append(mxEl("p", "fine ml-chat-vide", ML.nouv ? "Exemple : « relance le garage pour la présentation de mardi »." : "Pas encore d'échange avec l'agent sur cet e-mail."));
  if (f.travail) {
    const w = mxEl("div", "ml-bulle agent travail"), s = mxEl("span", "ml-agent-temps", mlSecondes(f.travail.depuis)); s.dataset.mls = f.travail.depuis;
    w.append(mxEl("i", "ml-roue"), mxEl("span", "", f.travail.file ? "En file d'attente : un agent à la fois…" : ML.partiel != null ? "J'écris…" : f.travail.type === "preparation" ? "Je prépare la réponse…" : "Je réécris la réponse…"), s); fil.append(w);
  }
  if (enBas) fil.scrollTop = fil.scrollHeight; ML.filBas = false;
  const ro = f.etat === "envoye", inactif = !!ML.prep && !ML.prep.active, go = $("#ml-go"), ta = P.querySelector("#ml-saisie textarea");
  $("#ml-sug").hidden = ro || !f.versions?.length || !!f.travail || inactif;
  $("#ml-saisie").hidden = ro;
  go.disabled = !!f.travail || ML.demande || inactif;
  ta.placeholder = f.etat === "question" ? "Ta réponse à l'agent…" : ML.nouv ? "Ex. : relance le garage pour la présentation" : "Ex. : dis-lui qu'on passe le voir mardi";
  $("#ml-chat-note").textContent = inactif && !ro ? `L'agent de rédaction n'est pas encore en marche : ${ML.nouv ? "écris ton e-mail" : "écris ta réponse"} toi-même${ML.nouv ? "" : " (« Écrire moi-même » ou « Modifier à la main »)"}.` : "";
}
async function mlDiscuter(texte) {
  const f = ML.f; if (!f || f.travail || ML.demande || !texte.trim()) return false;
  ML.demande = true; mlMajChat();
  let id = mlIdOuvert(), r = null;
  if (!id && ML.nouv) id = await mlCreerNouveau(ML.nouv);
  if (id) await mlSauver();
  let base = (mlIdOuvert() === id ? ML.f : f).versions?.at(-1)?.n ?? 0;
  for (let essai = 0; id && essai < 2 && !r; essai++) {
    try { r = await mxPost(`/api/messagerie/${id}/discuter`, { texte, base }); }
    catch (e) {
      if (e.status === 409 && typeof e.corps?.derniere === "number" && !essai) { base = e.corps.derniere; continue; }
      infoBulle(e.status === 503 ? `L'agent ne peut pas écrire pour l'instant : ${mlRaisonPrep(e.corps?.erreur)}. Ton message est resté dans la case.` : e.status === 409 ? "L'agent travaille déjà sur cet e-mail : attends qu'il ait fini (ton message est resté dans la case)." : e.status ? `Pas transmis : ${e.corps?.erreur || "refusé"}.` : "Le serveur local ne répond pas : ton message n'est pas parti, il est resté dans la case.", false);
      break;
    }
  }
  ML.demande = false;
  if (!r) { mlMajChat(); return false; }
  if (mlIdOuvert() === id && ML.f) {
    ML.f.discussion.push({ qui: "toi", texte }); ML.f.travail = r.travail; ML.partiel = null; ML.surligne = null; ML.filBas = true;
    ML.baseTexte = (ML.f.versions ?? []).find((v) => v.n === r.travail?.base)?.texte ?? "";
    mlMaj(); mlSuivre(id);
  }
  mlRafraichir();
  return true;
}
// Flux en direct (contrat §5) : fetch + lecture ligne par ligne ; à la fin, ou si le flux casse, on relit l'e-mail (repli : toutes les 2 s)
async function mlSuivre(id) {
  if (ML.flux) return;
  const ctl = new AbortController(); ML.flux = { id, ctl }; ML.fin = null;
  try {
    const r = await fetch(`/api/messagerie/${id}/flux`, { cache: "no-store", headers: { "X-Adsmove-Jeton": await mxJeton() }, signal: ctl.signal });
    if (!r.ok || !r.body) throw new Error("flux");
    const lec = r.body.getReader(), dec = new TextDecoder(); let reste = "";
    for (;;) {
      const { value, done } = await lec.read(); if (done) break;
      reste += dec.decode(value, { stream: true }); let i;
      while ((i = reste.indexOf("\n")) >= 0) { const l = reste.slice(0, i); reste = reste.slice(i + 1); if (l.trim()) try { mlEvenement(id, JSON.parse(l)); } catch {} }
    }
  } catch {}
  if (ML.flux?.ctl !== ctl) return; // fermé (autre e-mail ouvert)
  ML.flux = null;
  const ev = ML.fin, avant = ML.baseTexte, ecrivait = ML.partiel != null; ML.partiel = null;
  if (mlIdOuvert() !== id) return;
  await mlRelire();
  const f = ML.f; if (!f || mlIdOuvert() !== id) return;
  const v = ev?.version != null ? f.versions.find((x) => x.n === ev.version) : null;
  if (v && avant) ML.surligne = { n: v.n, ops: mlDiff(avant, v.texte) };
  if (v) {
    // en modification sans rien avoir tapé : on montre la nouvelle version (rien de ce que Lucas a tapé n'est touché)
    if (ML.edition && !ML.touche && !ML.aSauver) { const ta = $("#ml-rep-edit"); if (ta) { ta.value = v.texte; mlHauteur(ta); } ML.bases.set(id, v.n); }
    if (ML.nouv) { const ta = $("#ml-nouv-texte"); if (ta && (ecrivait || ta.value === ML.nouvSauve) && !ML.aSauver) { ta.value = v.texte; ML.nouvSauve = v.texte; ML.bases.set(id, v.n); } if (ta) ta.readOnly = false; }
  }
  if (ML.nouv) { const ta = $("#ml-nouv-texte"); if (ta) ta.readOnly = false; }
  mlMaj();
  if (f.travail) setTimeout(() => { if (mlIdOuvert() === id && !ML.flux) mlRelire(); }, 2000);
  mlRafraichir();
}
function mlEvenement(id, ev) {
  if (mlIdOuvert() !== id || !ML.f) return;
  if (ev.fin || ev.echec || ev.proposition || ev.annule) { ML.fin = ev; return; }
  if (ev.debut) { if (ML.f.travail) ML.f.travail.file = false; mlMaj(); return; }
  if ("texte_partiel" in ev) {
    const premier = ML.partiel == null; ML.partiel = String(ev.texte_partiel ?? ""); if (ML.f.travail) ML.f.travail.file = false;
    if (ML.nouv) {
      const ta = $("#ml-nouv-texte");
      if (ta && (ta.readOnly || (!ML.aSauver && ta.value === ML.nouvSauve))) { ta.readOnly = true; ta.value = ML.partiel; }
      if (premier) mlMajChat(); return;
    }
    const t = $("#ml-rep-texte");
    if (premier || !t || ML.edition) return mlMaj();
    mlRemplir(t, ML.partiel, ML.baseTexte ? mlDiff(ML.baseTexte, ML.partiel) : null);
  }
}
async function mlRelire() {
  const id = mlIdOuvert(); if (!id) return;
  let f; try { f = await mxApi(`/api/messagerie/${id}`); } catch { if (mlIdOuvert() === id && !ML.f) { ML.f = false; mlLecture(); } return; }
  if (mlIdOuvert() !== id) return;
  ML.f = f; if (!f.travail && !ML.flux) ML.partiel = null;
  if (f.travail && !ML.flux) { ML.baseTexte = (f.versions ?? []).find((v) => v.n === f.travail.base)?.texte ?? ""; mlSuivre(id); }
  if (ML.nouv && !ML.nouv.charge) { ML.nouv.charge = true; ML.nouv.de = f.email.recu_sur || ML.nouv.de; ML.nouv.a = f.email.adr ?? ""; ML.nouv.objet = f.email.objet ?? ""; ML.nouvSauve = f.versions?.at(-1)?.texte ?? ""; }
  mlLecture();
  const m = ML.rec?.find((x) => x.id === id); if (m && !m.lu) { m.lu = true; mlListe(); } // le serveur l'a marqué « lu » en l'ouvrant
}
function mlFermerLecture() {
  if (ML.aSauver) mlSauver();
  if (ML.tNouv) mlSauverNouv();
  if (ML.flux) { ML.flux.ctl.abort(); ML.flux = null; }
  Object.assign(ML, { sel: null, nouv: null, f: null, edition: false, partiel: null, surligne: null, revSrc: null, fin: null });
}
async function mlOuvrir(id) {
  id = String(id); mlFermerLecture();
  if (id.startsWith("n-")) ML.nouv = { cle: id, id, de: ML.adr4[0] ?? "", a: "", objet: "", charge: false }; else ML.sel = id;
  ML.filBas = true; mlPeindre();
  if (!grand()) P.querySelector(".ml-l")?.scrollTo?.(0, 0);
  await mlRelire();
}
async function mlEnvoyer(bt) {
  const f = ML.f; if (!f || ML.envoi || bt.disabled) return;
  const id = ML.sel; ML.envoi = true; mlMajReponse();
  await mlSauver(); ML.edition = false;
  const v = ML.f?.versions?.at(-1);
  try {
    const r = await mxPost(`/api/messagerie/${id}/envoyer`, { n: v.n, de: f.de_impose.de });
    infoBulle(r.erreur ? `Ta réponse est partie (${r.erreur}).` : `Ta réponse est partie depuis ${f.de_impose.de}.`);
    brouillons.delete("em:" + id);
  } catch (e) {
    const err = e.corps?.erreur;
    infoBulle(err === "de_impose" ? "Pas envoyée : l'adresse d'envoi a changé. Regarde-la et revalide." : err === "version" ? "Pas envoyée : le texte a changé entre-temps. Relis-le et revalide." : e.status ? `Pas envoyée : ${err || "refusé par le serveur"}.` : "Le serveur local ne répond pas. Regarde dans Envoyés avant de renvoyer.", false);
  }
  ML.envoi = false; if (ML.sel === id) await mlRelire(); mlRafraichir();
}
async function mlAction(chemin, corps, ok, ko) {
  try { const r = await mxPost(chemin, corps); if (ok) infoBulle(ok); return r; }
  catch (e) { infoBulle(ko?.(e) || (e.status ? `Rien n'a changé : ${e.corps?.erreur || "refusé"}.` : "Le serveur local ne répond pas : rien n'a changé."), false); return null; }
}
async function mlSansReponse() { const id = ML.sel; if (!id) return; await mlSauver(); ML.edition = false; await mlAction(`/api/messagerie/${id}/sans-reponse`, {}, "Classé sans réponse."); if (ML.sel === id) await mlRelire(); mlRafraichir(); }
async function mlReessayer() {
  const id = ML.sel; if (!id) return;
  const r = await mlAction(`/api/messagerie/${id}/reessayer`, {}, "", (e) => (e.status === 503 ? `L'agent ne peut pas écrire pour l'instant : ${mlRaisonPrep(e.corps?.erreur)}.` : e.status === 409 ? "Écris plutôt à l'agent ce que tu veux répondre (dans la discussion)." : ""));
  if (r && ML.sel === id) { await mlRelire(); } mlRafraichir();
}
async function mlRevenir(c) {
  const id = mlIdOuvert(), d = ML.f?.versions?.at(-1); if (!id || !d) return;
  const r = await mlAction(`/api/messagerie/${id}/revenir`, { vers: c.n });
  if (!r) return;
  ML.revSrc = { id, n: c.n, apres: r.n }; ML.bases.delete(id);
  const ops = mlDiff(d.texte, c.texte); await mlRelire(); ML.surligne = { n: r.n, ops }; mlMaj();
  if (ML.nouv) { const ta = $("#ml-nouv-texte"); if (ta && !ML.aSauver) { ta.value = c.texte; ML.nouvSauve = c.texte; } }
}
async function mlPrendre() {
  const id = mlIdOuvert(), avant = ML.f?.versions?.at(-1)?.texte ?? ""; if (!id) return;
  await mlSauver(); ML.edition = false;
  const r = await mlAction(`/api/messagerie/${id}/prendre`, {}); if (!r) return;
  ML.bases.delete(id); await mlRelire();
  const v = ML.f?.versions?.find((x) => x.n === r.n); if (v) { ML.surligne = { n: v.n, ops: avant ? mlDiff(avant, v.texte) : null }; if (ML.nouv) { const ta = $("#ml-nouv-texte"); if (ta) { ta.value = v.texte; ML.nouvSauve = v.texte; } } }
  mlMaj();
}

/* ---------- nouvel e-mail : « De » au choix parmi nos 4 adresses ; l'agent peut écrire le premier jet ---------- */
function mlNouveau() {
  mlFermerLecture();
  ML.nouv = { cle: "neuf-" + Date.now(), id: null, de: ML.adr4[0] ?? "", a: "", objet: "", charge: true };
  ML.f = { email: {}, versions: [], discussion: [], travail: null, etat: "prete", nouveau: true }; ML.nouvSauve = "";
  if (!["reception", "brouillons", "envoyes"].includes(ML.dossier)) ML.dossier = "reception";
  mlPeindre();
  if (grand()) $("#ml-nouv-a")?.focus({ preventScroll: true });
}
function mlCreerNouveau(n = ML.nouv) {
  if (!n) return Promise.resolve(null); if (n.id) return Promise.resolve(n.id);
  if (!n.creation) n.creation = mxPost("/api/messagerie/nouveau", { de: n.de, a: n.a, objet: n.objet, texte: "" }).then((r) => {
    n.id = r.id; ML.bases.set(r.id, 0);
    if (ML.nouv === n && ML.f) Object.assign(ML.f, { email: { id: r.id }, etat: r.etat }); mlChargerBrs().then((c) => c && mlRepeindre());
    return r.id;
  }).catch((e) => { n.creation = null; const er = $("#ml-nouv-err"); if (er) er.textContent = e.status ? `Pas enregistré : ${e.corps?.erreur || "refusé"}.` : "Pas enregistré : le serveur local ne répond pas."; return null; });
  return n.creation;
}
function mlSauverNouv() { const n = ML.nouv; clearTimeout(ML.tNouv); ML.tNouv = 0; const f = () => mlSauverNouv0(n); ML.chaine = ML.chaine.then(f, f); return ML.chaine; }
async function mlSauverNouv0(n) {
  if (!n) return;
  if (!n.id) { if (n.a || n.objet) await mlCreerNouveau(n); return; }
  try { await mxPost("/api/messagerie/nouveau", { id: n.id, de: n.de, a: n.a, objet: n.objet }); const er = $("#ml-nouv-err"); if (er) er.textContent = ""; }
  catch (e) { const er = $("#ml-nouv-err"); if (er) er.textContent = e.status ? `Pas enregistré : ${e.corps?.erreur || "refusé"}.` : "Pas enregistré : le serveur local ne répond pas."; }
}
const mlAdresseOk = (a) => { const L = String(a).split(/[,;]/).map((x) => x.trim()).filter(Boolean); return L.length > 0 && L.every((x) => /^[^@\s<>]+@[^@\s<>]+\.[a-z]{2,}$/i.test(x)); };
function mlConstruireNouveau(Z) {
  const n = ML.nouv; mlHaut(Z, "Nouvel e-mail");
  if (n.id && !ML.f) return Z.append(mxEl("p", "ml-vide", "Chargement…"));
  const corps = mxEl("div", "ml-corps"), doc = mxEl("div", "ml-doc"), chat = mxEl("div", "ml-chat"), c = mxEl("section", "ml-reponse ml-compo");
  corps.append(doc, chat); Z.append(corps); doc.append(c);
  const ligne = (lab, el) => { const l = mxEl("label", "ml-rep-ligne"); l.append(mxEl("span", "", lab), el); c.append(l); return el; };
  const de = ligne("De", mxEl("select")); de.id = "ml-nouv-de";
  const A = [...ML.adr4]; if (n.de && !A.includes(n.de)) A.unshift(n.de);
  for (const x of A) { const o = mxEl("option", "", x); o.value = x; de.append(o); } de.value = n.de || A[0] || "";
  const a = ligne("À", mxEl("input")); a.id = "ml-nouv-a"; a.type = "text"; a.inputMode = "email"; a.placeholder = "adresse@exemple.be (plusieurs : sépare par une virgule)"; a.value = n.a; a.dataset.micro = "1"; a.spellcheck = false;
  const o = ligne("Objet", mxEl("input")); o.id = "ml-nouv-objet"; o.type = "text"; o.placeholder = "Objet"; o.value = n.objet; o.dataset.micro = "1";
  const ta = mxEl("textarea", "ml-rep-texte"); ta.id = "ml-nouv-texte"; ta.setAttribute("aria-label", "Ton e-mail"); ta.placeholder = "Écris toi-même, ou demande à l'agent de le rédiger."; ta.value = ML.f?.versions?.at(-1)?.texte ?? ""; c.append(ta);
  const bas = mxEl("div", "ml-rep-bas"), err = mxEl("p", "ml-rep-err"); err.id = "ml-nouv-err";
  const ferme = mlBouton("Fermer", "ml-lien"); ferme.dataset.ml = "retour"; ferme.id = "ml-nouv-fermer";
  const env = mlBouton("Valider et envoyer", "ml-bt plein ml-envoyer", (ev) => mlEnvoyerNouveau(ev.currentTarget)); env.id = "ml-envoyer";
  bas.append(err, ferme, env); c.append(bas);
  const champs = () => { n.de = de.value; n.a = a.value; n.objet = o.value; mlMajNouveau(); clearTimeout(ML.tNouv); ML.tNouv = setTimeout(mlSauverNouv, 800); };
  de.addEventListener("change", champs); a.addEventListener("input", champs); o.addEventListener("input", champs);
  ta.addEventListener("input", () => { mlTape(n.id, ta.value); mlMajNouveau(); });
  mlConstruireChat(chat, true);
}
function mlMajNouveau() {
  const n = ML.nouv, env = $("#ml-envoyer"), ta = $("#ml-nouv-texte"); if (!n || !env || !ta) return;
  env.disabled = !mlAdresseOk(n.a) || !ta.value.trim() || !!ML.f?.travail || ML.envoi || ML.releve?.envoi_actif === false || ta.readOnly;
  env.textContent = ML.envoi ? "Envoi…" : `Valider et envoyer depuis ${mlCourt(n.de)}`;
  const f = $("#ml-nouv-fermer"); if (f) f.textContent = n.id ? "Fermer (gardé dans Brouillons)" : "Fermer";
}
async function mlEnvoyerNouveau(bt) {
  const n = ML.nouv; if (!n || ML.envoi || bt.disabled) return;
  ML.envoi = true; mlMajNouveau();
  clearTimeout(ML.tNouv); await mlSauverNouv(); await mlSauver();
  const v = ML.f?.versions?.at(-1);
  try {
    if (!n.id || !v) throw Object.assign(new Error("messagerie"), { status: 0, corps: {} });
    const r = await mxPost(`/api/messagerie/${n.id}/envoyer`, { n: v.n, de: n.de });
    infoBulle(r.erreur ? `Ton e-mail est parti (${r.erreur}).` : `Ton e-mail est parti depuis ${n.de}.`); brouillons.delete("em:nouveau");
    ML.envoi = false; mlFermerLecture(); ML.dossier = "envoyes"; ML.adr = null; ML.envSig = ""; ML.brsSig = "";
    await Promise.all([mlChargerEnv(), mlChargerBrs()]); mlPeindre(); mlRafraichir(); return;
  } catch (e) {
    const er = $("#ml-nouv-err"); if (er) er.textContent = e.status ? `Pas envoyé : ${e.corps?.erreur || "refusé par le serveur"}.` : "Pas envoyé : le serveur local ne répond pas. Regarde dans Envoyés avant de renvoyer.";
  }
  ML.envoi = false; mlMajNouveau();
}

/* ---------- clics de l'onglet ---------- */
P.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-ml]"); if (!el || !P.contains(el) || !$("#ml")) return;
  const k = el.dataset.ml, v = el.dataset.v;
  if (k === "dossier") {
    if (ML.dossier === el.dataset.d && !ML.sel && !ML.nouv) return;
    mlFermerLecture(); ML.dossier = el.dataset.d; ML.adr = null; $("#ml-lignes").scrollTop = 0; mlPeindre();
    if ((ML.dossier === "envoyes" && (await mlChargerEnv())) || (ML.dossier === "brouillons" && (await mlChargerBrs()))) mlRepeindre();
  }
  else if (k === "etat") { ML.filtre = ML.filtre === v ? "atraiter" : v; ML.filtreChoisi = true; if (ML.dossier !== "reception") { mlFermerLecture(); ML.dossier = "reception"; } mlPeindre(); } // 2e clic = on enlève le tri
  else if (k === "filtre") { ML.filtre = v; ML.filtreChoisi = true; mlPeindre(); }
  else if (k === "adr") { ML.adr = ML.adr === v ? null : v; mlPeindre(); }
  else if (k === "tout-voir") { ML.filtreChoisi = false; ML.adr = null; mlPeindre(); $("#ml-filtres").scrollLeft = 0; }
  else if (k === "ouvrir") mlOuvrir(el.dataset.id);
  else if (k === "agent") { const id = el.dataset.id; if (!id) return; if (id.startsWith("n-")) ML.dossier = "brouillons"; else { ML.dossier = "reception"; ML.filtre = "tout"; ML.filtreChoisi = true; ML.adr = null; } mlOuvrir(id); }
  else if (k === "retour") { mlFermerLecture(); mlPeindre(); }
  else if (k === "nouveau") mlNouveau();
  else if (k === "reglage") {
    const on = !el.dataset.on, noms = { releve: "Relève", envoi: "Envoi", preparation: "Préparation automatique" }; el.disabled = true;
    await mlAction("/api/messagerie/reglages", { [v]: on }, `${noms[v]} ${on ? "rallumée" : "coupée"}.`.replace("Envoi rallumée", "Envoi rallumé").replace("Envoi coupée", "Envoi coupé"));
    ML.releveT = 0; ML.sig = ""; mlRafraichir();
  }
});
if (LOCAL) { mlRafraichir(); addEventListener("focus", mlRafraichir); }
