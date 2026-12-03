// adsmove · QG des agents · maquette 3D navigable.
// Une ville : le cerveau au centre, un bâtiment par pôle, des terrains libres pour les suivants. Les agents travaillent à leur poste,
// vont consulter le cerveau à pied, font une pause à la cafétéria. L'activité est simulée : rien n'est encore branché à de vrais agents.
import { THREE, etiquette } from "./kit.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";
import { construire } from "./ville.js";
import { personnage } from "./perso.js";
import { POLES, AGENTS, NOTES, CATEGORIES } from "./donnees.js";

try { await Promise.all([document.fonts.load("800 54px 'Inter Tight'"), document.fonts.load("500 34px Inter")]); } catch {}
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Scène : nuit douce, pas d'éclairage dur ----------
const canvas = $("#scene");
const rendu = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
rendu.setPixelRatio(Math.min(devicePixelRatio, 2)); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;
rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.08;
const scene = new THREE.Scene();
{ const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = c.getContext("2d"), d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, "#050508"); d.addColorStop(0.5, "#0D0E16"); d.addColorStop(1, "#1E2030"); g.fillStyle = d; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
scene.fog = new THREE.Fog("#10111A", 420, 1000);
{ const n = 1100, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, k = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * k * 430, u * 430, Math.sin(a) * k * 430], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#FFFFFF", size: 1.5, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.7 }))); }
scene.add(new THREE.HemisphereLight("#C2CCFF", "#22232E", 1.35));
const lune = new THREE.DirectionalLight("#DFE6FF", 1.25); lune.position.set(-55, 90, 60); lune.castShadow = true; lune.shadow.mapSize.set(4096, 4096); lune.shadow.radius = 5;
Object.assign(lune.shadow.camera, { left: -105, right: 105, top: 105, bottom: -105, near: 10, far: 340 }); lune.shadow.bias = -0.0004; lune.shadow.normalBias = 0.04; scene.add(lune);
const cam = new THREE.PerspectiveCamera(34, 1, 0.5, 900); cam.position.set(30, 104, 150);
const ctrl = new OrbitControls(cam, canvas);
Object.assign(ctrl, { enableDamping: true, dampingFactor: 0.09, minDistance: 5, maxDistance: 270, maxPolarAngle: 1.25, minPolarAngle: 0.15, screenSpacePanning: false, zoomSpeed: 1.1, panSpeed: 1.1, zoomToCursor: true });
ctrl.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }; ctrl.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };

const ville = await construire(scene);
const { noyau, cage } = ville.cerveau;

// ---------- Agents ----------
const taches = [];
const journal = (agent, texte, etat = "fait") => { taches.unshift({ h: new Date(), agent: agent.id, texte, etat }); if (taches.length > 40) taches.pop(); if (vue === "taches") panneauTaches(); };
const cafe = POLES.find((p) => p.cafe).lot, pris = new Set();
const local = (L, x, z, y = 0.22) => L.centre.clone().add(new THREE.Vector3(x, y, z));
const dedans = (L, s) => [local(L, s.x + 0.9, s.z), local(L, s.x + 0.9, L.viaZ), local(L, 0, L.viaZ), local(L, 0, 5.7)];
AGENTS.forEach((a, i) => {
  const p = POLES.find((x) => x.id === a.pole), n = AGENTS.filter((x, k) => x.pole === a.pole && k < i).length;
  Object.assign(a, { p, chezLui: { L: p.lot, s: p.lot.spots[n] }, phase: Math.random() * 6, chemin: [], conv: [], etat: "travaille", minuteur: 8 + Math.random() * 18, traverse: false });
  a.ici = a.chezLui; pris.add(a.ici.s); a.obj = personnage(i, p.couleur); a.obj.position.copy(local(a.ici.L, a.ici.s.x, a.ici.s.z)); a.obj.rotation.y = a.ici.s.rot;
  const et = etiquette([a.nom], "#F4F4F2", 0.34, "#0B0B0D", "rgba(0,0,0,.15)"); et.position.y = 2.15; a.obj.add(et);
  scene.add(a.obj);
});
function partir(a, L, s, etatRoute, etatArrivee) {
  const de = a.ici, sortie = dedans(de.L, de.s).map((v) => ({ v })), entree = dedans(L, s).reverse().map((v) => ({ v }));
  const pts = de.L === L ? [sortie[0], sortie[1], entree[2], entree[3]] : [...sortie, ...ville.route(de.L.id, L.id), ...entree];
  pts.push({ v: local(L, s.x, s.z) });
  pris.delete(de.s); pris.add(s); Object.assign(a, { chemin: pts, etat: etatRoute, apres: etatArrivee, ici: { L, s } });
}
const libre = (L) => { const l = L.spots.filter((s) => !pris.has(s)); return l[Math.floor(Math.random() * l.length)] || L.spots[0]; };
function arrive(a) {
  a.etat = a.apres; a.obj.rotation.y = a.ici.s.rot; a.obj.position.y = 0.22 + (a.ici.s.y || 0);
  if (a.etat === "consulte le cerveau") { a.minuteur = 5 + Math.random() * 3; journal(a, `Consulte le cerveau : ${a.lit[Math.floor(Math.random() * a.lit.length)]}`); }
  if (a.etat === "en pause") a.minuteur = a.mission ? 0 : 12 + Math.random() * 14;
  if (a.etat === "travaille") { a.minuteur = a.mission ? 14 : 16 + Math.random() * 26; if (a.mission) journal(a, `Travaille sur : ${a.mission}`, "en cours"); }
}
function vivre(a, dt, t) {
  const o = a.obj, w = a.chemin[0];
  if (w) {
    if (w.cross && !a.traverse) { if (ville.danger(o.position.clone().lerp(w.v, 0.5))) return o.pose("debout", t, a.phase); a.traverse = true; }
    const d = w.v.clone().sub(o.position); d.y = 0; const L = d.length(), pas = 3.3 * dt;
    if (L <= pas) { o.position.x = w.v.x; o.position.z = w.v.z; if (w.cross) a.traverse = false; a.chemin.shift(); if (!a.chemin.length) return arrive(a); }
    else { d.multiplyScalar(pas / L); o.position.add(d); const cap = Math.atan2(d.x, d.z); o.rotation.y += ((((cap - o.rotation.y) % 6.283) + 9.425) % 6.283 - Math.PI) * Math.min(1, dt * 9); o.position.y += ((a.traverse ? 0.02 : w.v.y) - o.position.y) * Math.min(1, dt * 8); }
    return o.pose("marche", t, a.phase);
  }
  o.pose(a.etat === "travaille" ? "tape" : a.etat === "consulte le cerveau" ? "lit" : a.ici.s.mode === "assis" ? "assis" : "debout", t, a.phase);
  if ((a.minuteur -= dt) > 0) return;
  if (a.etat === "travaille") { if (a.mission) { journal(a, `Terminé : ${a.mission} (simulation)`); a.mission = null; }
    Math.random() < 0.55 ? partir(a, ville.C, libre(ville.C), "va consulter le cerveau", "consulte le cerveau") : partir(a, cafe, libre(cafe), "va en pause", "en pause"); }
  else partir(a, a.chezLui.L, a.chezLui.s, "retourne à son poste", "travaille");
}

// ---------- Interface ----------
let vue = "bureau", ouvert = null;
const P = $("#panneau");
const heure = (d) => d.toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" });
const tete = (eye) => `<div class="p-haut"><p class="eye">${eye}</p><button type="button" class="fermer" data-act="fermer" aria-label="Fermer">×</button></div>`;
const ligneTache = (x) => { const a = AGENTS.find((y) => y.id === x.agent); return `<div style="--c:${a.p.couleur}"><i class="pt"></i><span><b>${esc(x.texte)}</b><small>${esc(a.nom)} · ${esc(a.p.nom)}</small></span><em>${x.etat === "en cours" ? "en cours" : heure(x.h)}</em></div>`; };
function ouvrir(html) { P.innerHTML = html; P.hidden = false; P.style.animation = "none"; void P.offsetWidth; P.style.animation = ""; }
function fermer() { P.hidden = true; ouvert = null; if (vue !== "bureau") onglet("bureau", true); }
// la discussion avec un agent (simulée) : on écrit une mission, il pose une question, on répond, il s'y met
const QUESTIONS = { max: "Pour quand tu en as besoin, et quel résultat tu attends ?", lea: "Je vise quel type d'entreprise, et dans quelle zone ?", iris: "Tu as un fichier source à me donner (AI ou SVG) ? Glisse-le ici.", tom: "C'est sur quelle page du site ? Tu as un texte ou une image à me fournir ?", zoe: "C'est pour l'accès annonceur ou l'accès conducteur ?", nino: "Pour quel réseau, et quel format : image, carrousel ou vidéo ?" };
const ROUTES = [[/prospect|client|annonceur|e-?mail|entreprise|devis|crm/i, "lea"], [/site|page|formulaire|mentions/i, "tom"], [/appli/i, "zoe"], [/post|insta|linkedin|tiktok|r[ée]seau|publication|story/i, "nino"], [/logo|couleur|marque|police|identit|charte|visuel/i, "iris"]];
let joints = [];
const filHtml = (a) => a.conv.length ? a.conv.map((m) => m.de === "sys" ? `<div class="msg sys">${esc(m.t)}</div>` : `<div class="msg ${m.de}">${m.t ? `<p>${esc(m.t)}</p>` : ""}${m.f?.length ? `<div class="pj">${m.f.map((n) => `<span>${esc(n)}</span>`).join("")}</div>` : ""}</div>`).join("") + (a.ecrit ? `<div class="msg agent pts"><i></i><i></i><i></i></div>` : "")
  : `<div class="vide-b">Écris ta mission juste en dessous. ${esc(a.nom)} te répond ici et peut te poser des questions. Tu peux glisser des fichiers.</div>`;
const majFil = (a) => { if (ouvert !== a) return; const f = $("#fil"); if (f) { f.innerHTML = filHtml(a); f.scrollTop = f.scrollHeight; } };
const majJoints = () => { const j = $("#joints"); if (j) j.innerHTML = joints.map((n, i) => `<span>${esc(n)}<button type="button" data-act="retirer" data-i="${i}" aria-label="Retirer">×</button></span>`).join(""); };
function envoyer(a, texte, fichiers = []) {
  a.conv.push({ de: "moi", t: texte, f: fichiers }); a.ecrit = true; majFil(a);
  setTimeout(() => { a.ecrit = false; const recu = fichiers.length ? `Bien reçu : ${fichiers.length} fichier${fichiers.length > 1 ? "s" : ""}. ` : "";
    if (a.attente) { a.attente = false; a.mission = a.sujet; a.conv.push({ de: "agent", t: recu + "C'est clair. Je m'y mets et je te préviens ici dès que c'est prêt." }); journal(a, `Mission lancée : ${a.sujet}`, "en cours"); if (a.etat === "travaille") a.minuteur = 14; else if (!a.chemin.length) a.minuteur = 0; }
    else if (!texte) a.conv.push({ de: "agent", t: recu + "Tu veux que j'en fasse quoi ?" });
    else { a.sujet = texte; a.attente = true; a.conv.push({ de: "agent", t: recu + QUESTIONS[a.id] }); journal(a, `Mission reçue : ${texte}`, "en cours"); }
    majFil(a); }, calme ? 0 : 1100);
}
function ficheAgent(a, sansVol) {
  ouvert = a; joints = []; const mes = taches.filter((x) => x.agent === a.id).slice(0, 5);
  ouvrir(`${tete(`Agent · ${esc(a.p.nom)}`)}
    <div class="qui" style="--c:${a.p.couleur}"><b class="av">${esc(a.nom[0])}</b><div><h2>${esc(a.nom)}</h2><span>${esc(a.titre)} · ${esc(a.etat)}</span></div></div>
    <p class="lead">${esc(a.fait)}</p>
    <div class="chat" style="--c:${a.p.couleur}"><div class="fil" id="fil">${filHtml(a)}</div>
      <form class="ecrire" id="ecrire" autocomplete="off"><div class="pj" id="joints"></div>
        <div class="rang"><label class="plus" title="Joindre des fichiers"><input type="file" id="fichiers" multiple hidden>+</label><input id="msg" maxlength="400" placeholder="Donner une mission à ${esc(a.nom)}…" aria-label="Message"><button type="submit" aria-label="Envoyer">↑</button></div></form>
      <div class="depot">Dépose tes fichiers ici</div></div>
    <p class="fine">Maquette : les réponses sont simulées et les fichiers ne sont envoyés nulle part.</p>
    <h3>Outils</h3><div class="tags">${a.outils.map((o) => `<span class="tag">${esc(o)}</span>`).join("")}<span class="tag mono">${esc(a.modele)}</span></div>
    <h3>Tâches récentes</h3>${mes.length ? `<div class="liste">${mes.map(ligneTache).join("")}</div>` : `<div class="vide-b">Pas encore de tâche pour ${esc(a.nom)}.</div>`}
    <h3>Se déclenche quand</h3><p class="lead">${esc(a.declencheur)}</p>
    <h3>Ce qu'il lit dans le cerveau</h3><div class="tags">${a.lit.map((n) => `<button type="button" class="tag mono" data-act="note" data-n="${esc(n)}">${esc(n)}</button>`).join("")}</div>`);
  const f = $("#fil"); f.scrollTop = f.scrollHeight; if (matchMedia("(hover:hover)").matches) $("#msg").focus({ preventScroll: true });
  suivi = a; if (!sansVol) viser(a.obj.position, 16);
}
P.addEventListener("submit", (e) => { if (e.target.id !== "ecrire") return; e.preventDefault(); const t = $("#msg").value.trim(); if (!t && !joints.length) return; const f = joints; joints = []; $("#msg").value = ""; majJoints(); envoyer(ouvert, t, f); });
P.addEventListener("change", (e) => { if (e.target.id !== "fichiers") return; joints.push(...[...e.target.files].map((x) => x.name)); e.target.value = ""; majJoints(); });
for (const ev of ["dragenter", "dragover"]) P.addEventListener(ev, (e) => { if (!ouvert?.conv) return; e.preventDefault(); P.classList.add("glisse"); });
P.addEventListener("dragleave", (e) => { if (!P.contains(e.relatedTarget)) P.classList.remove("glisse"); });
P.addEventListener("drop", (e) => { if (!ouvert?.conv) return; e.preventDefault(); P.classList.remove("glisse"); joints.push(...[...e.dataTransfer.files].map((x) => x.name)); majJoints(); $("#msg")?.focus(); });
addEventListener("dragover", (e) => e.preventDefault()); addEventListener("drop", (e) => e.preventDefault());
function fichePole(p) {
  ouvert = p; const A = AGENTS.filter((a) => a.pole === p.id), ici = AGENTS.filter((a) => a.ici.L === p.lot && !a.chemin.length);
  ouvrir(`${tete(p.vide ? "Terrain" : "Pôle")}<h2>${esc(p.nom)}</h2><p class="lead">${esc(p.role)}</p>
    ${p.vide ? `<div class="vide-b"><b>Terrain à bâtir</b>Dis-moi quel pôle créer ici : je construis le bâtiment et j'y installe ses agents.</div>`
      : `<h3>${p.cafe ? "En pause maintenant" : "Agents"}</h3>${(p.cafe ? ici : A).length ? `<div class="liste">${(p.cafe ? ici : A).map((a) => `<button type="button" data-act="agent" data-id="${a.id}" style="--c:${a.p.couleur}"><i class="pt"></i><span><b>${esc(a.nom)}</b><small>${esc(a.titre)}</small></span><em>${esc(a.etat)}</em></button>`).join("")}</div>` : `<div class="vide-b">Personne pour l'instant.</div>`}`}`);
  suivi = null; viser(p.lot.centre, 34);
}
function panneauTaches() {
  ouvrir(`${tete("Historique")}<h2>Tâches</h2><p class="lead">Tout ce que font les agents est noté ici, avec l'heure. Dans la vraie version, chaque ligne s'ouvre sur le détail : ce que l'agent a lu, cherché et produit.</p>
    ${taches.length ? `<div class="liste">${taches.map(ligneTache).join("")}</div>` : `<div class="vide-b">Aucune tâche pour l'instant.</div>`}<p class="fine">Activité simulée pour la maquette.</p>`);
}
function panneauCerveau(nom) {
  const n = nom && NOTES.find((x) => x.f === nom);
  ouvrir(`${tete("Cerveau · fichiers Markdown")}<h2>Le cerveau</h2><p class="lead">${NOTES.length} notes, ${NOTES.reduce((s, x) => s + x.liens.length, 0)} liens. La mémoire partagée : chaque agent la lit avant d'agir, et y écrit ce qu'il apprend.</p>
    <canvas id="graphe" width="680" height="590"></canvas>
    <div class="legende">${Object.values(CATEGORIES).map(([l, c]) => `<span><i style="--c:${c}"></i>${l}</span>`).join("")}</div>
    ${n ? `<h3>${esc(n.f)}</h3><pre class="note">${esc(n.t)}</pre>` : ""}
    <h3>Notes</h3><div class="liste">${NOTES.map((x) => `<button type="button" data-act="note" data-n="${esc(x.f)}" style="--c:${CATEGORIES[x.cat][1]}"><i class="pt"></i><span><b>${esc(x.f)}</b><small>${CATEGORIES[x.cat][0]}</small></span><em>${x.liens.length} lien${x.liens.length > 1 ? "s" : ""}</em></button>`).join("")}</div>`);
  graphe(n?.f); suivi = null; if (!nom) viser(ville.C.centre, 34);
}
function graphe(actif) {
  const c = $("#graphe"); if (!c) return; const g = c.getContext("2d"), cx = c.width / 2, cy = c.height / 2, pos = {}, cats = Object.keys(CATEGORIES).filter((k) => k !== "racine");
  NOTES.forEach((n) => { if (n.cat === "racine") return (pos[n.f] = [cx, cy]); const ci = cats.indexOf(n.cat), fr = NOTES.filter((x) => x.cat === n.cat), k = fr.indexOf(n), a = (ci / cats.length) * Math.PI * 2 - 1.2 + (k - (fr.length - 1) / 2) * 0.42, r = 150 + (k % 2) * 70; pos[n.f] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  g.clearRect(0, 0, c.width, c.height); g.lineWidth = 1.5;
  NOTES.forEach((n) => n.liens.forEach((l) => { if (!pos[l]) return; g.strokeStyle = n.f === actif || l === actif ? "rgba(244,244,242,.8)" : "rgba(244,244,242,.16)"; g.beginPath(); g.moveTo(...pos[n.f]); g.lineTo(...pos[l]); g.stroke(); }));
  NOTES.forEach((n) => { const [x, y] = pos[n.f], r = n.cat === "racine" ? 22 : 9 + n.liens.length * 2.5; g.fillStyle = CATEGORIES[n.cat][1]; g.globalAlpha = actif && n.f !== actif ? 0.55 : 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
    if (n.f === actif) { g.strokeStyle = "#F4F4F2"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.stroke(); g.lineWidth = 1.5; }
    g.fillStyle = "#C9C9CD"; g.font = "500 19px Inter, sans-serif"; g.textAlign = "center"; g.fillText(n.f.replace(".md", ""), x, y + r + 22); });
}
function onglet(v, silencieux) {
  vue = v; document.querySelectorAll(".onglets button").forEach((b) => b.classList.toggle("on", b.dataset.vue === v));
  if (silencieux) return;
  if (v === "taches") panneauTaches(); else if (v === "cerveau") panneauCerveau(); else { P.hidden = true; ouvert = null; suivi = null; viser(new THREE.Vector3(0, 0, 6), 185); }
}
// la caméra glisse vers un point ; « suivi » : elle accompagne un agent qui marche
let vol = null, suivi = null;
function viser(point, dist) { const dir = cam.position.clone().sub(ctrl.target).normalize(); if (dir.y < 0.45) { dir.y = 0.55; dir.normalize(); } vol = { t: 0, c0: ctrl.target.clone(), c1: point.clone().setY(0.8), p0: cam.position.clone(), p1: point.clone().setY(0.8).add(dir.multiplyScalar(dist)) }; }

const bati = POLES.filter((p) => !p.vide), libres = POLES.filter((p) => p.vide);
$("#poles").innerHTML = `<button type="button" data-act="vue" style="--c:#F4F4F2"><i></i>Toute la ville</button><button type="button" data-act="cerveau" style="--c:#F4F4F2"><i></i>Cerveau<small>${NOTES.length}</small></button>` +
  bati.map((p) => `<button type="button" data-act="pole" data-id="${p.id}" style="--c:${p.couleur}"><i></i>${esc(p.nom)}${p.cafe ? "" : `<small>${AGENTS.filter((a) => a.pole === p.id).length}</small>`}</button>`).join("") +
  `<button type="button" data-act="libre" class="vide" style="--c:#6B6B71"><i></i>Terrains libres<small>${libres.length}</small></button>`;
let tourLibre = 0;
document.addEventListener("click", (e) => {
  const o = e.target.closest("[data-vue]"); if (o) return onglet(o.dataset.vue);
  const el = e.target.closest("[data-act]"); if (!el) return;
  const a = el.dataset.act;
  if (a === "fermer") fermer();
  if (a === "vue") onglet("bureau");
  if (a === "cerveau") onglet("cerveau");
  if (a === "pole") { onglet("bureau", true); fichePole(POLES.find((p) => p.id === el.dataset.id)); }
  if (a === "libre") { onglet("bureau", true); fichePole(libres[tourLibre++ % libres.length]); }
  if (a === "agent") { onglet("bureau", true); ficheAgent(AGENTS.find((x) => x.id === el.dataset.id)); }
  if (a === "note") { onglet("cerveau", true); panneauCerveau(el.dataset.n); }
  if (a === "retirer") { joints.splice(+el.dataset.i, 1); majJoints(); }
});
// barre du bas : on écrit, le bon agent est choisi tout seul (règles simples pour la maquette ; dans la vraie version, c'est Max qui décide)
$("#mission").addEventListener("submit", (e) => {
  e.preventDefault(); const t = $("#m-texte").value.trim(); if (!t) return;
  const a = AGENTS.find((x) => x.id === (ROUTES.find(([r]) => r.test(t))?.[1] ?? "max")); $("#m-texte").value = "";
  if (a.id !== "max") a.conv.push({ de: "sys", t: `Max a confié cette mission à ${a.nom}` });
  onglet("bureau", true); ficheAgent(a); envoyer(a, t);
});

// clic et survol dans la scène
const rayon = new THREE.Raycaster(), souris = new THREE.Vector2(), bulle = $("#bulle"), ecran = new THREE.Vector3(); let bas = null, vise = null;
const halo = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 40), new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.9, depthTest: false })); halo.rotation.x = -Math.PI / 2; halo.renderOrder = 5; halo.visible = false; scene.add(halo);
// un agent se sélectionne dans un cercle large autour de lui (70 px), dès qu'on est assez près ; sinon on vise la zone
function toucher(e) {
  const r = canvas.getBoundingClientRect(); let mieux = null, dm = e.pointerType === "touch" ? 60 : 78;
  for (const a of AGENTS) { if (cam.position.distanceTo(a.obj.position) > 95) continue; ecran.copy(a.obj.position).setY(a.obj.position.y + 1).project(cam); if (ecran.z > 1) continue; const d = Math.hypot(((ecran.x + 1) / 2) * r.width + r.left - e.clientX, ((1 - ecran.y) / 2) * r.height + r.top - e.clientY); if (d < dm) { dm = d; mieux = a; } }
  if (mieux) return { agent: mieux };
  souris.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rayon.setFromCamera(souris, cam); const h = rayon.intersectObjects([...ville.clic, noyau, cage], false)[0]; if (!h) return null; const u = h.object.userData;
  return u.lot?.pole ? { pole: u.lot.pole } : u.lot?.cerveau || h.object === noyau || h.object === cage ? { cerveau: true } : null;
}
canvas.addEventListener("pointerdown", (e) => { bas = [e.clientX, e.clientY]; suivi = null; vol = null; });
canvas.addEventListener("pointerup", (e) => { if (!bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 6) return; const h = toucher(e); if (!h) return; if (h.agent) { onglet("bureau", true); ficheAgent(h.agent); } else if (h.pole) { onglet("bureau", true); fichePole(h.pole); } else onglet("cerveau"); });
canvas.addEventListener("pointermove", (e) => { if (e.buttons) { vise = null; return (bulle.hidden = true); } const h = toucher(e); vise = h?.agent ?? null; canvas.style.cursor = h ? "pointer" : ""; bulle.hidden = !vise; if (vise) { bulle.textContent = `${vise.nom} · ${vise.etat}`; bulle.style.left = e.clientX + "px"; bulle.style.top = e.clientY + "px"; } });
canvas.addEventListener("pointerleave", () => { bulle.hidden = true; vise = null; });
canvas.addEventListener("wheel", () => { vol = null; suivi = null; }, { passive: true });
// clavier : flèches ou ZQSD / WASD pour se déplacer, A / E pour tourner
const touches = new Set();
addEventListener("keydown", (e) => { if (e.target.matches("input,select,textarea")) return; touches.add(e.key.toLowerCase()); });
addEventListener("keyup", (e) => touches.delete(e.key.toLowerCase()));
function clavier(dt) {
  let ax = 0, az = 0, rot = 0; const T = (...k) => k.some((x) => touches.has(x));
  if (T("arrowup", "z", "w")) az -= 1; if (T("arrowdown", "s")) az += 1; if (T("arrowleft", "q")) ax -= 1; if (T("arrowright", "d")) ax += 1; if (T("a")) rot += 1; if (T("e")) rot -= 1;
  if (!ax && !az && !rot) return; vol = null; suivi = null;
  const d = cam.position.clone().sub(ctrl.target), dist = d.length(), av = new THREE.Vector3(-d.x, 0, -d.z).normalize(), dr = new THREE.Vector3(-av.z, 0, av.x), m = av.multiplyScalar(-az).add(dr.multiplyScalar(ax)).multiplyScalar(dist * 0.9 * dt);
  ctrl.target.add(m); cam.position.add(m);
  if (rot) { const o = cam.position.clone().sub(ctrl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot * dt * 1.3); cam.position.copy(ctrl.target).add(o); }
}

// ---------- Boucle ----------
let compo = null;
try { compo = new EffectComposer(rendu); compo.addPass(new RenderPass(scene, cam)); compo.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.14, 0.5, 0.93)); compo.addPass(new OutputPass()); } catch { compo = null; }
function taille() { const w = innerWidth, h = innerHeight; rendu.setSize(w, h, false); compo?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener("resize", taille); taille();
const horloge = new THREE.Clock(), decal = new THREE.Vector3(); let dernier = "";
function boucle() {
  const dt = Math.min(horloge.getDelta(), 0.05), t = horloge.elapsedTime;
  if (!calme) { noyau.rotation.y = t * 0.35; noyau.rotation.x = t * 0.18; cage.rotation.y = -t * 0.12; noyau.position.y = cage.position.y = 2.9 + Math.sin(t * 1.1) * 0.12; }
  for (const a of AGENTS) vivre(a, dt, t);
  ville.circuler(dt, AGENTS); clavier(dt);
  if (vol) { vol.t = Math.min(1, vol.t + dt / 1.0); const k = 1 - Math.pow(1 - vol.t, 4); ctrl.target.lerpVectors(vol.c0, vol.c1, k); cam.position.lerpVectors(vol.p0, vol.p1, k); if (vol.t >= 1) vol = null; }
  else if (suivi?.chemin.length) { const d = suivi.obj.position.clone().setY(0.8).sub(ctrl.target).multiplyScalar(Math.min(1, dt * 3)); ctrl.target.add(d); cam.position.add(d); }
  ctrl.update();
  { const d = cam.position.distanceTo(ctrl.target), n = Math.max(0.3, d / 30); if (Math.abs(n - cam.near) > n * 0.08) { cam.near = n; cam.far = 1400; cam.updateProjectionMatrix(); } }
  // on reste dans le périmètre de la ville, sans jamais changer l'angle de vue : la caméra suit le même décalage que son point de visée
  { const c = ctrl.target, r = Math.hypot(c.x, c.z), k = r > ville.R ? ville.R / r : 1; decal.set(c.x * k - c.x, (vol ? c.y : 0.8) - c.y, c.z * k - c.z); if (decal.lengthSq() > 1e-8) { c.add(decal); cam.position.add(decal); } }
  const cible = vise ?? (ouvert?.conv ? ouvert : null); halo.visible = !!cible; if (cible) { halo.position.set(cible.obj.position.x, cible.obj.position.y + 0.06, cible.obj.position.z); halo.scale.setScalar(vise ? 1.15 + Math.sin(t * 5) * 0.08 : 1); }
  const actifs = AGENTS.filter((a) => a.etat !== "en pause").length, txt = `${AGENTS.length} agents · ${actifs} actifs`;
  if (txt !== dernier) { $("#compte").textContent = dernier = txt; if (ouvert?.cafe) fichePole(ouvert); }
  if (compo) compo.render(); else rendu.render(scene, cam);
  requestAnimationFrame(boucle);
}
boucle();
window.__qg = { AGENTS, partir, ville, cam, ctrl, libre, cafe, pas: (n) => { let t = horloge.elapsedTime; for (let i = 0; i < n; i++) { t += 0.05; for (const a of AGENTS) vivre(a, 0.05, t); ville.circuler(0.05, AGENTS); } } };
