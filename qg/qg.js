// adsmove · QG des agents · maquette 3D navigable.
// Une carte : le cerveau au centre, six emplacements de pôle autour, des agents qui travaillent, consultent le cerveau ou font une pause.
// L'activité est simulée : rien n'est encore branché à de vrais agents.
import * as THREE from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { POLES, AGENTS, NOTES, CATEGORIES } from "./donnees.js";

// les étiquettes sont dessinées avec les polices du site : on attend qu'elles soient chargées
try { await Promise.all([document.fonts.load("800 54px 'Inter Tight'"), document.fonts.load("500 34px Inter")]); } catch {}
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const R = 19, RING = 6.2, calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const angle = (place) => (place * Math.PI) / 3;
const pt = (a, r) => new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
const pole = (id) => POLES.find((p) => p.id === id);

// ---------- Scène ----------
const canvas = $("#scene");
const rendu = new THREE.WebGLRenderer({ canvas, antialias: true });
rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#0B0B0D");
scene.fog = new THREE.Fog("#0B0B0D", 120, 240);
const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
cam.position.set(40, 50, 52);
const ctrl = new OrbitControls(cam, canvas);
Object.assign(ctrl, { enableDamping: true, dampingFactor: 0.08, minDistance: 9, maxDistance: 120, maxPolarAngle: 1.36, minPolarAngle: 0.15, screenSpacePanning: false, zoomSpeed: 0.9 });
ctrl.target.set(0, 0, 0);

scene.add(new THREE.HemisphereLight("#DDE0FF", "#1A1A22", 1.5));
const soleil = new THREE.DirectionalLight("#FFFFFF", 2.2);
soleil.position.set(24, 44, 18);
soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 120 });
soleil.shadow.bias = -0.0005;
scene.add(soleil);

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...o });
const lum = (color, i = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.4 });
const boite = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
function dalle(w, d, h, r, mat) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }), mat);
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.castShadow = true;
  return m;
}
function etiquette(lignes, couleur, taille = 1) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), H = lignes[1] ? 150 : 104;
  g.font = "800 54px 'Inter Tight', Inter, sans-serif";
  const w = Math.max(g.measureText(lignes[0].toUpperCase()).width + 150, 300);
  c.width = w; c.height = H;
  g.fillStyle = "rgba(15,15,18,.92)"; g.beginPath(); g.roundRect(0, 0, w, H, 40); g.fill();
  g.strokeStyle = "rgba(244,244,242,.16)"; g.lineWidth = 3; g.beginPath(); g.roundRect(1.5, 1.5, w - 3, H - 3, 40); g.stroke();
  g.fillStyle = couleur; g.beginPath(); g.roundRect(34, H / 2 - 22, 44, 44, 13); g.fill();
  g.fillStyle = "#F4F4F2"; g.font = "800 54px 'Inter Tight', Inter, sans-serif"; g.textBaseline = "middle";
  g.fillText(lignes[0].toUpperCase(), 104, lignes[1] ? 56 : H / 2 + 3);
  if (lignes[1]) { g.fillStyle = "#A2A2A8"; g.font = "500 34px Inter, sans-serif"; g.fillText(lignes[1], 104, 110); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set((w / H) * 1.5 * taille, 1.5 * taille, 1); s.renderOrder = 10;
  return s;
}

// Sol : une grande plaque sombre, une grille discrète, les allées vers chaque pôle.
const sol = new THREE.Mesh(new THREE.CircleGeometry(70, 96), M("#15151A", { roughness: 0.95 }));
sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
const grille = new THREE.GridHelper(140, 70, "#26262E", "#1D1D23"); grille.position.y = 0.01; scene.add(grille);
const allee = M("#2A2A32", { roughness: 0.9 });
const anneau = new THREE.Mesh(new THREE.RingGeometry(RING - 0.9, RING + 0.9, 64), allee); anneau.rotation.x = -Math.PI / 2; anneau.position.y = 0.03; anneau.receiveShadow = true; scene.add(anneau);

// ---------- Le cerveau, au centre ----------
const cerveau = new THREE.Group(); scene.add(cerveau);
cerveau.add(cyl(4.2, 4.6, 0.5, M("#17171B"), 0, 0.25, 0, 48));
cerveau.add(cyl(3.2, 3.2, 0.12, M("#2E2E36"), 0, 0.56, 0, 48));
const noyau = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), new THREE.MeshStandardMaterial({ color: "#F4F4F2", emissive: "#F4F4F2", emissiveIntensity: 0.35, flatShading: true, roughness: 0.3 }));
noyau.position.y = 3; cerveau.add(noyau);
const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), new THREE.MeshBasicMaterial({ color: "#F4F4F2", wireframe: true, transparent: true, opacity: 0.25 }));
cage.position.y = 3; cerveau.add(cage);
const sat = Object.values(CATEGORIES).map(([, c], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), lum(c, 2)); m.userData.a = (i / 6) * Math.PI * 2; cerveau.add(m); return m; });
const halo = new THREE.PointLight("#F4F4F2", 14, 20); halo.position.y = 3; cerveau.add(halo);
const etCerveau = etiquette(["Cerveau", `${NOTES.length} notes`], "#F4F4F2", 1.1); etCerveau.position.set(0, 6.6, 0); cerveau.add(etCerveau);
cerveau.traverse((o) => (o.userData.cerveau = true));

// ---------- Les pôles ----------
const W = 12, D = 9.5, cliquables = [];
const POSTES = [[-3.6, -1.6], [0, -1.6], [3.6, -1.6], [-3.6, 2.2], [0, 2.2], [3.6, 2.2]];
const TABLES = [[-3, -1.2], [2.6, 1.4], [-1.2, 2.6], [3.4, -2.2]];
for (const p of POLES) {
  const a = angle(p.place), g = new THREE.Group();
  p.centre = pt(a, R); p.porte = pt(a, R - D / 2 - 1.2); p.anneau = pt(a, RING); p.angle = a;
  g.position.copy(p.centre); g.rotation.y = -a + Math.PI / 2; // la façade regarde le cerveau
  scene.add(g); p.groupe = g;
  // allée du cerveau au pôle
  const r = new THREE.Mesh(new THREE.PlaneGeometry(R - D / 2 - RING, 1.8), allee); r.rotation.x = -Math.PI / 2;
  r.position.copy(pt(a, (R - D / 2 + RING) / 2)).setY(0.03); r.rotation.z = -a; r.receiveShadow = true; scene.add(r);
  const base = dalle(W, D, 0.45, 1.1, M(p.vide ? "#1B1B20" : "#2B2B33")); g.add(base);
  const lis = dalle(W + 0.36, D + 0.36, 0.12, 1.25, p.vide ? M("#2A2A30") : lum(p.couleur, 0.9)); lis.position.y = -0.02; g.add(lis);
  base.userData.pole = p; cliquables.push(base);
  const et = etiquette([p.nom, p.vide ? "à créer" : p.cafe ? "pause" : `${AGENTS.filter((x) => x.pole === p.id).length} agent${AGENTS.filter((x) => x.pole === p.id).length > 1 ? "s" : ""}`], p.couleur);
  et.position.set(0, 5.2, 0); g.add(et);
  if (p.vide) { // emplacement libre : contour en pointillés et un « + »
    for (let i = 0; i < 14; i++) { const t = i / 14, b = boite(0.5, 0.06, 0.12, M("#3A3A42"), -W / 2 + 1.4 + t * (W - 2.8), 0.5, 0); g.add(b); }
    g.add(boite(2.2, 0.12, 0.4, M("#3A3A42"), 0, 0.52, 0), boite(0.4, 0.12, 2.2, M("#3A3A42"), 0, 0.52, 0));
    continue;
  }
  // muret du fond et des côtés (ouvert côté cerveau), baies vitrées colorées
  const mur = M("#3A3A44"), verre = new THREE.MeshStandardMaterial({ color: p.couleur, transparent: true, opacity: 0.16, roughness: 0.1 });
  g.add(boite(W - 1.6, 1.5, 0.22, mur, 0, 1.2, -D / 2 + 0.3), boite(0.22, 1.5, D - 3, mur, -W / 2 + 0.3, 1.2, -0.6), boite(0.22, 1.5, D - 3, mur, W / 2 - 0.3, 1.2, -0.6));
  g.add(boite(W - 1.6, 1.3, 0.08, verre, 0, 2.6, -D / 2 + 0.3));
  g.add(boite(W - 1.6, 0.1, 0.3, lum(p.couleur, 1.4), 0, 3.3, -D / 2 + 0.3));
  if (p.cafe) {
    p.spots = TABLES.map(([x, z]) => { g.add(cyl(0.9, 0.9, 0.1, M("#F4F4F2"), x, 1.25, z), cyl(0.12, 0.3, 0.8, M("#2A2A30"), x, 0.85, z)); return [[x - 1.3, z], [x + 1.3, z]]; }).flat();
    g.add(boite(4.5, 1.1, 0.9, M("#2A2A30"), 0, 1, -D / 2 + 1.3), boite(4.7, 0.1, 1.1, lum(p.couleur, 0.8), 0, 1.6, -D / 2 + 1.3));
    for (const x of [-1.5, 0, 1.5]) g.add(cyl(0.18, 0.14, 0.4, M("#F4F4F2"), x, 1.85, -D / 2 + 1.3));
  } else {
    p.spots = POSTES.map(([x, z]) => {
      g.add(boite(2.4, 0.1, 1.2, M("#E9E9E6"), x, 1.2, z), boite(0.1, 0.75, 1, M("#222228"), x - 1.05, 0.83, z), boite(0.1, 0.75, 1, M("#222228"), x + 1.05, 0.83, z));
      const ecran = boite(1.2, 0.75, 0.06, lum(p.couleur, 0.25), x, 1.75, z - 0.35); ecran.userData.ecran = true; g.add(ecran, boite(0.12, 0.2, 0.12, M("#222228"), x, 1.32, z - 0.35));
      return [x, z + 1.15, ecran];
    });
  }
  for (const [x, z] of [[-W / 2 + 1, D / 2 - 1], [W / 2 - 1, D / 2 - 1]]) { g.add(cyl(0.3, 0.24, 0.5, M("#2A2A30"), x, 0.7, z)); const f = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 8), M("#2F6B4F")); f.position.set(x, 1.5, z); f.castShadow = true; g.add(f); }
}
const monde = (p, [x, z]) => p.groupe.localToWorld(new THREE.Vector3(x, 0.45, z));
scene.updateMatrixWorld(true);

// ---------- Les agents ----------
const taches = [];
const journal = (agent, texte, etat = "fait") => { taches.unshift({ h: new Date(), agent: agent.id, texte, etat }); if (taches.length > 40) taches.pop(); if (vue === "taches") panneauTaches(); };
function personnage(couleur) {
  const g = new THREE.Group(), c = new THREE.Color(couleur);
  const corps = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.5, 6, 14), M(c, { roughness: 0.5 })); corps.position.y = 0.72;
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 18), M("#F1D2B8", { roughness: 0.6 })); tete.position.y = 1.52;
  const cheveux = new THREE.Mesh(new THREE.SphereGeometry(0.315, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), M("#1B1B20")); cheveux.position.y = 1.56;
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.35 })); ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.02;
  const bague = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.66, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, side: THREE.DoubleSide })); bague.rotation.x = -Math.PI / 2; bague.position.y = 0.04;
  for (const m of [corps, tete, cheveux]) m.castShadow = true;
  g.add(corps, tete, cheveux, ombre, bague);
  return Object.assign(g, { corps, tete, bague });
}
AGENTS.forEach((a, i) => {
  const p = pole(a.pole), n = AGENTS.filter((x, k) => x.pole === a.pole && k < i).length, spot = p.spots[n];
  a.p = p; a.poste = monde(p, spot); a.ecran = spot[2];
  a.obj = personnage(p.couleur); a.obj.position.copy(a.poste); a.obj.rotation.y = p.groupe.rotation.y + Math.PI; // face à l'écran
  a.faceEcran = a.obj.rotation.y;
  a.et = etiquette([a.nom], p.couleur, 0.55); a.et.position.y = 2.5; a.obj.add(a.et);
  a.obj.traverse((o) => { if (o.isMesh) { o.userData.agent = a; cliquables.push(o); } });
  scene.add(a.obj);
  a.etat = "travaille"; a.chemin = []; a.minuteur = 6 + Math.random() * 14; a.phase = Math.random() * 6;
});
// chemin d'un point d'anneau à un autre, en suivant l'anneau par le plus court côté
function parAnneau(a1, a2) {
  let d = ((a2 - a1 + Math.PI * 3) % (Math.PI * 2)) - Math.PI; const n = Math.max(1, Math.round(Math.abs(d) / (Math.PI / 6))), l = [];
  for (let i = 0; i <= n; i++) l.push(pt(a1 + (d * i) / n, RING).setY(0.06));
  return l;
}
const sortir = (a) => [a.p.porte.clone().setY(0.06), ...[a.p.anneau.clone().setY(0.06)]];
function envoyer(a, quoi) {
  if (quoi === "cerveau") { a.chemin = [...sortir(a), pt(a.p.angle, 4.9).setY(0.06)]; a.etat = "va au cerveau"; a.apres = "lit"; }
  if (quoi === "cafe") { const c = pole("cafe"), s = c.spots[AGENTS.indexOf(a) % c.spots.length]; a.chemin = [...sortir(a), ...parAnneau(a.p.angle, c.angle), c.porte.clone().setY(0.06), monde(c, s)]; a.etat = "va en pause"; a.apres = "pause"; }
  if (quoi === "poste") {
    const d = a.obj.position.length() < 8 ? [a.p.anneau.clone().setY(0.06)] : a.obj.position.distanceTo(a.p.centre) < 9 ? [] : [pole("cafe").porte.clone().setY(0.06), ...parAnneau(pole("cafe").angle, a.p.angle)];
    a.chemin = [...d, a.p.porte.clone().setY(0.06), a.poste.clone()]; a.etat = "retourne à son poste"; a.apres = "travaille";
  }
}
const LIT = (a) => a.lit[Math.floor(Math.random() * a.lit.length)];
function arrive(a) {
  a.etat = a.apres;
  if (a.etat === "lit") { a.minuteur = 4; const n = LIT(a); a.note = n; journal(a, `Consulte le cerveau : ${n}`); }
  if (a.etat === "pause") { a.minuteur = a.mission ? 0 : 10 + Math.random() * 12; }
  if (a.etat === "travaille") { a.obj.rotation.y = a.faceEcran; a.minuteur = a.mission ? 12 : 14 + Math.random() * 22; if (a.mission) journal(a, `Travaille sur : ${a.mission}`, "en cours"); }
}
function vivre(a, dt, t) {
  const o = a.obj;
  if (a.chemin.length) {
    const cible = a.chemin[0], d = cible.clone().sub(o.position); d.y = 0; const L = d.length(), pas = 3.4 * dt;
    if (L <= pas) { o.position.x = cible.x; o.position.z = cible.z; a.chemin.shift(); if (!a.chemin.length) { o.position.y = cible.y; arrive(a); } }
    else { d.normalize(); o.position.addScaledVector(d, pas); const y = Math.atan2(d.x, d.z); o.rotation.y += ((((y - o.rotation.y) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 10); o.position.y += ((a.chemin.length > 1 || cible.y < 0.2 ? 0.06 : cible.y) - o.position.y) * Math.min(1, dt * 6); }
    o.corps.position.y = 0.72 + Math.abs(Math.sin(t * 9 + a.phase)) * 0.09;
    return;
  }
  o.corps.position.y = 0.72 + Math.sin(t * 2 + a.phase) * 0.02;
  if (a.etat === "travaille" && a.ecran) a.ecran.material.emissiveIntensity = 0.9 + Math.sin(t * 6 + a.phase) * 0.35;
  a.minuteur -= dt;
  if (a.minuteur > 0) return;
  if (a.ecran) a.ecran.material.emissiveIntensity = 0.25;
  if (a.etat === "travaille") { if (a.mission) { journal(a, `Terminé : ${a.mission} (simulation)`); a.mission = null; } envoyer(a, Math.random() < 0.55 ? "cerveau" : "cafe"); }
  else if (a.etat === "lit") envoyer(a, "poste");
  else if (a.etat === "pause") envoyer(a, "poste");
}

// ---------- Interface ----------
let vue = "bureau", ouvert = null;
const P = $("#panneau");
const heure = (d) => d.toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" });
const tete = (eye) => `<div class="p-haut"><p class="eye">${eye}</p><button type="button" class="fermer" data-act="fermer" aria-label="Fermer">×</button></div>`;
const ligneTache = (x) => { const a = AGENTS.find((y) => y.id === x.agent); return `<div style="--c:${a.p.couleur}"><i class="pt"></i><span><b>${esc(x.texte)}</b><small>${esc(a.nom)} · ${esc(a.p.nom)}</small></span><em>${x.etat === "en cours" ? "en cours" : heure(x.h)}</em></div>`; };
function ouvrir(html) { P.innerHTML = html; P.hidden = false; P.style.animation = "none"; void P.offsetWidth; P.style.animation = ""; }
function fermer() { P.hidden = true; ouvert = null; if (vue !== "bureau") onglet("bureau", true); }
function ficheAgent(a) {
  ouvert = a; const mes = taches.filter((x) => x.agent === a.id).slice(0, 5);
  ouvrir(`${tete(`Agent · ${esc(a.p.nom)}`)}
    <div class="qui" style="--c:${a.p.couleur}"><b class="av">${esc(a.nom[0])}</b><div><h2>${esc(a.nom)}</h2><span>${esc(a.titre)} · ${esc(a.etat)}</span></div></div>
    <div class="tags"><span class="tag" style="--c:${a.p.couleur}"><i></i>${esc(a.p.nom)}</span><span class="tag mono">${esc(a.modele)}</span>${a.premier ? '<span class="tag">Premier agent à brancher</span>' : ""}</div>
    <p class="lead">${esc(a.fait)}</p>
    <h3>Déclencheur</h3><p class="lead">${esc(a.declencheur)}</p>
    <h3>Outils</h3><div class="tags">${a.outils.map((o) => `<span class="tag">${esc(o)}</span>`).join("")}</div>
    <h3>Ce qu'il lit dans le cerveau</h3><div class="tags">${a.lit.map((n) => `<button type="button" class="tag mono" data-act="note" data-n="${esc(n)}">${esc(n)}</button>`).join("")}</div>
    <h3>Tâches récentes</h3>${mes.length ? `<div class="liste">${mes.map(ligneTache).join("")}</div>` : `<div class="vide-b">Pas encore de tâche pour ${esc(a.nom)}.</div>`}
    <button type="button" class="btn" data-act="mission" data-id="${a.id}">Donner une mission à ${esc(a.nom)}</button>
    <p class="fine">Maquette : l'agent n'est pas encore branché, son activité est simulée.</p>`);
  viser(a.obj.position, 16);
}
function fichePole(p) {
  ouvert = p; const A = AGENTS.filter((a) => a.pole === p.id), ici = p.cafe ? AGENTS.filter((a) => a.etat === "pause") : [];
  ouvrir(`${tete("Pôle")}<h2>${esc(p.nom)}</h2><p class="lead">${esc(p.role)}</p>
    ${p.vide ? `<div class="vide-b"><b>Emplacement libre</b>Dites-moi quel pôle créer ici : je l'ajoute avec ses agents.</div>`
      : `<h3>${p.cafe ? "En pause maintenant" : "Agents"}</h3>${(p.cafe ? ici : A).length ? `<div class="liste">${(p.cafe ? ici : A).map((a) => `<button type="button" data-act="agent" data-id="${a.id}" style="--c:${a.p.couleur}"><i class="pt"></i><span><b>${esc(a.nom)}</b><small>${esc(a.titre)}</small></span><em>${esc(a.etat)}</em></button>`).join("")}</div>` : `<div class="vide-b">Personne pour l'instant.</div>`}`}`);
  viser(p.centre, 30);
}
function panneauTaches() {
  ouvrir(`${tete("Historique")}<h2>Tâches</h2><p class="lead">Tout ce que font les agents est noté ici, avec l'heure. Dans la vraie version, chaque ligne s'ouvre sur le détail : ce que l'agent a lu, cherché et produit.</p>
    ${taches.length ? `<div class="liste">${taches.map(ligneTache).join("")}</div>` : `<div class="vide-b">Aucune tâche pour l'instant.</div>`}
    <p class="fine">Activité simulée pour la maquette.</p>`);
}
function panneauCerveau(nom) {
  const n = nom && NOTES.find((x) => x.f === nom);
  ouvrir(`${tete("Cerveau · fichiers Markdown")}<h2>Le cerveau</h2><p class="lead">${NOTES.length} notes, ${NOTES.reduce((s, x) => s + x.liens.length, 0)} liens. La mémoire partagée : chaque agent la lit avant d'agir, et y écrit ce qu'il apprend.</p>
    <canvas id="graphe" width="680" height="590"></canvas>
    <div class="legende">${Object.values(CATEGORIES).map(([l, c]) => `<span><i style="--c:${c}"></i>${l}</span>`).join("")}</div>
    ${n ? `<h3>${esc(n.f)}</h3><pre class="note">${esc(n.t)}</pre>` : ""}
    <h3>Notes</h3><div class="liste">${NOTES.map((x) => `<button type="button" data-act="note" data-n="${esc(x.f)}" style="--c:${CATEGORIES[x.cat][1]}"><i class="pt"></i><span><b>${esc(x.f)}</b><small>${CATEGORIES[x.cat][0]}</small></span><em>${x.liens.length} lien${x.liens.length > 1 ? "s" : ""}</em></button>`).join("")}</div>`);
  graphe(n?.f);
  if (!nom) viser(new THREE.Vector3(0, 2, 0), 22);
}
function graphe(actif) {
  const c = $("#graphe"); if (!c) return; const g = c.getContext("2d"), cx = c.width / 2, cy = c.height / 2, pos = {};
  const cats = Object.keys(CATEGORIES).filter((k) => k !== "racine");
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
  if (v === "taches") panneauTaches(); else if (v === "cerveau") panneauCerveau(); else { P.hidden = true; ouvert = null; viser(new THREE.Vector3(0, 0, 0), 82); }
}
// la caméra glisse vers un point
let vol = null;
function viser(point, dist) { const dir = cam.position.clone().sub(ctrl.target).normalize(); vol = { t: 0, c0: ctrl.target.clone(), c1: point.clone().setY(Math.max(0, point.y)), p0: cam.position.clone(), p1: point.clone().add(dir.multiplyScalar(dist)) }; }

$("#poles").innerHTML = `<button type="button" data-act="vue" style="--c:#F4F4F2"><i></i>Vue d'ensemble</button><button type="button" data-act="cerveau" style="--c:#F4F4F2"><i></i>Cerveau<small>${NOTES.length}</small></button>` +
  POLES.map((p) => `<button type="button" data-act="pole" data-id="${p.id}" class="${p.vide ? "vide" : ""}" style="--c:${p.couleur}"><i></i>${esc(p.nom)}${p.vide || p.cafe ? "" : `<small>${AGENTS.filter((a) => a.pole === p.id).length}</small>`}</button>`).join("");
$("#m-agent").innerHTML = AGENTS.map((a) => `<option value="${a.id}">${esc(a.nom)} · ${esc(a.titre)}</option>`).join("");
document.addEventListener("click", (e) => {
  const o = e.target.closest("[data-vue]"); if (o) return onglet(o.dataset.vue);
  const el = e.target.closest("[data-act]"); if (!el) return;
  const a = el.dataset.act;
  if (a === "fermer") fermer();
  if (a === "vue") onglet("bureau");
  if (a === "cerveau") onglet("cerveau");
  if (a === "pole") { onglet("bureau", true); fichePole(pole(el.dataset.id)); }
  if (a === "agent") { onglet("bureau", true); ficheAgent(AGENTS.find((x) => x.id === el.dataset.id)); }
  if (a === "note") { vue = "cerveau"; onglet("cerveau", true); panneauCerveau(el.dataset.n); }
  if (a === "mission") { $("#m-agent").value = el.dataset.id; $("#m-texte").focus(); }
});
$("#mission").addEventListener("submit", (e) => {
  e.preventDefault(); const t = $("#m-texte").value.trim(); if (!t) return;
  const a = AGENTS.find((x) => x.id === $("#m-agent").value); a.mission = t; journal(a, `Mission reçue : ${t}`, "en cours");
  if (a.etat !== "travaille") { a.minuteur = 0; if (!a.chemin.length && a.etat !== "travaille") envoyer(a, "poste"); } else a.minuteur = 12;
  $("#m-texte").value = ""; ficheAgent(a);
});

// clic et survol dans la scène
const rayon = new THREE.Raycaster(), souris = new THREE.Vector2(), bulle = $("#bulle"); let bas = null;
const toucher = (e) => { const r = canvas.getBoundingClientRect(); souris.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rayon.setFromCamera(souris, cam); const h = rayon.intersectObjects([...cliquables, noyau, cage], false)[0]; return h && (h.object.userData.agent ? { agent: h.object.userData.agent } : h.object.userData.pole ? { pole: h.object.userData.pole } : { cerveau: true }); };
canvas.addEventListener("pointerdown", (e) => (bas = [e.clientX, e.clientY]));
canvas.addEventListener("pointerup", (e) => { if (!bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 6) return; const h = toucher(e); if (!h) return; if (h.agent) { onglet("bureau", true); ficheAgent(h.agent); } else if (h.pole) { onglet("bureau", true); fichePole(h.pole); } else onglet("cerveau"); });
canvas.addEventListener("pointermove", (e) => { if (e.buttons) return (bulle.hidden = true); const h = toucher(e); canvas.style.cursor = h ? "pointer" : ""; bulle.hidden = !h?.agent; if (h?.agent) { bulle.textContent = `${h.agent.nom} · ${h.agent.etat}`; bulle.style.left = e.clientX + "px"; bulle.style.top = e.clientY + "px"; } });
canvas.addEventListener("pointerleave", () => (bulle.hidden = true));

// ---------- Boucle ----------
function taille() { const w = innerWidth, h = innerHeight; rendu.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener("resize", taille); taille();
const horloge = new THREE.Clock(); let dernier = "";
function boucle() {
  const dt = Math.min(horloge.getDelta(), 0.05), t = horloge.elapsedTime;
  if (!calme) { noyau.rotation.y = t * 0.4; noyau.rotation.x = t * 0.2; cage.rotation.y = -t * 0.15; noyau.position.y = 3 + Math.sin(t * 1.2) * 0.15; sat.forEach((m) => m.position.set(Math.cos(t * 0.6 + m.userData.a) * 3, 3 + Math.sin(t + m.userData.a * 2) * 0.8, Math.sin(t * 0.6 + m.userData.a) * 3)); }
  for (const a of AGENTS) vivre(a, dt, t);
  if (vol) { vol.t = Math.min(1, vol.t + dt / 0.9); const k = 1 - Math.pow(1 - vol.t, 4); ctrl.target.lerpVectors(vol.c0, vol.c1, k); cam.position.lerpVectors(vol.p0, vol.p1, k); if (vol.t >= 1) vol = null; }
  ctrl.update();
  const actifs = AGENTS.filter((a) => a.etat !== "pause").length, txt = `${AGENTS.length} agents · ${actifs} actifs`;
  if (txt !== dernier) { $("#compte").textContent = dernier = txt; if (ouvert?.cafe) fichePole(ouvert); }
  rendu.render(scene, cam);
  requestAnimationFrame(boucle);
}
document.fonts?.ready.then(() => 0);
boucle();
window.__qg = { AGENTS, envoyer, cam, ctrl };
