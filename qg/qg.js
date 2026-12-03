// adsmove · QG des agents · maquette 3D navigable.
// Un petit monde : l'île du cerveau au centre, une île par pôle reliée par un pont, des agents qui travaillent,
// consultent le cerveau ou font une pause. L'activité est simulée : rien n'est encore branché à de vrais agents.
import * as THREE from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";
import { POLES, AGENTS, NOTES, CATEGORIES } from "./donnees.js";

// les étiquettes sont dessinées avec les polices du site : on attend qu'elles soient chargées
try { await Promise.all([document.fonts.load("800 54px 'Inter Tight'"), document.fonts.load("500 34px Inter")]); } catch {}
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const R = 25, RING = 6.6, IW = 15, ID = 13, calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const angle = (place) => (place * Math.PI) / 3;
const pt = (a, r) => new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
const pole = (id) => POLES.find((p) => p.id === id);
let graine = 7; const alea = () => { graine = (graine * 1664525 + 1013904223) % 4294967296; return graine / 4294967296; };

// ---------- Scène ----------
const canvas = $("#scene");
const rendu = new THREE.WebGLRenderer({ canvas, antialias: true });
rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;
rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
{ const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = c.getContext("2d"), d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, "#040406"); d.addColorStop(0.55, "#0B0B10"); d.addColorStop(1, "#1A1A26"); g.fillStyle = d; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
scene.fog = new THREE.Fog("#0B0B10", 120, 320);
const cam = new THREE.PerspectiveCamera(32, 1, 0.5, 500);
cam.position.set(52, 58, 66);
const ctrl = new OrbitControls(cam, canvas);
Object.assign(ctrl, { enableDamping: true, dampingFactor: 0.08, minDistance: 10, maxDistance: 150, maxPolarAngle: 1.34, minPolarAngle: 0.12, screenSpacePanning: false, zoomSpeed: 0.9 });
scene.add(new THREE.HemisphereLight("#C4CCFF", "#15151C", 1.0));
const soleil = new THREE.DirectionalLight("#DCE4FF", 1.7);
soleil.position.set(40, 60, 25); soleil.castShadow = true; soleil.shadow.mapSize.set(4096, 4096);
Object.assign(soleil.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 160 }); soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.03;
scene.add(soleil);

{ const n = 900, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = 330, k = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * k * r, u * r, Math.sin(a) * k * r], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#FFFFFF", size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 }))); }
const mats = {};
const M = (color, o) => (o ? new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }) : (mats[color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.8 })));
const plat = (color) => (mats["f" + color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true }));
const lum = (color, i = 1.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.4 });
const omb = (m, recoit = true) => { m.castShadow = true; m.receiveShadow = recoit; return m; };
const boite = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = omb(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); return m; };
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 20) => { const m = omb(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat)); m.position.set(x, y, z); return m; };
const boule = (r, mat, x = 0, y = 0, z = 0, d = 1) => { const m = omb(new THREE.Mesh(new THREE.IcosahedronGeometry(r, d), mat)); m.position.set(x, y, z); return m; };
function forme(w, d, r) { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
const dalle = (w, d, h, r, mat, y = 0) => { const m = omb(new THREE.Mesh(new THREE.ExtrudeGeometry(forme(w, d, r), { depth: h, bevelEnabled: false, curveSegments: 10 }), mat)); m.rotation.x = -Math.PI / 2; m.position.y = y - h; return m; };
function damier(c1, c2, nx, nz) { const c = document.createElement("canvas"); c.width = nx * 16; c.height = nz * 16; const g = c.getContext("2d"); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * 16, j * 16, 16, 16); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); }
const clair = (hex, k) => "#" + new THREE.Color(hex).lerp(new THREE.Color("#FFFFFF"), k).getHexString();
const sombre = (hex, k) => "#" + new THREE.Color(hex).lerp(new THREE.Color("#000000"), k).getHexString();
function etiquette(lignes, fond, taille = 1, texte = "#FFFFFF", contour = "rgba(255,255,255,.55)") {
  const c = document.createElement("canvas"), g = c.getContext("2d"), H = lignes[1] ? 150 : 100;
  g.font = "800 54px 'Inter Tight', Inter, sans-serif";
  const w = Math.max(g.measureText(lignes[0].toUpperCase()).width + 90, 200); c.width = w; c.height = H + 8;
  g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.roundRect(0, 8, w, H, 26); g.fill();
  g.fillStyle = fond; g.beginPath(); g.roundRect(0, 0, w, H, 26); g.fill();
  g.strokeStyle = contour; g.lineWidth = 7; g.beginPath(); g.roundRect(2.5, 2.5, w - 5, H - 5, 24); g.stroke();
  g.font = "800 54px 'Inter Tight', Inter, sans-serif"; g.fillStyle = texte; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(lignes[0].toUpperCase(), w / 2, lignes[1] ? 54 : H / 2 + 3);
  if (lignes[1]) { g.globalAlpha = 0.85; g.font = "600 32px Inter, sans-serif"; g.fillText(lignes[1], w / 2, 110); g.globalAlpha = 1; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set((w / (H + 8)) * 1.4 * taille, 1.4 * taille, 1); s.renderOrder = 10; return s;
}
const lisible = (hex) => (new THREE.Color(hex).getHSL({}).l > 0.7 ? "#0B0B0D" : "#FFFFFF");

// ---------- Décor : arbres, buissons, rochers, fleurs, lampadaires ----------
const VERTS = ["#E8E8E4", "#C9C9CD", "#A2A2A8", "#DADAD6"], FLEURS = ["#F4F4F2", "#A2A2A8", "#8B6CFF", "#FF7A45", "#3DDC97"];
function arbre(g, x, z, k = 1, pin = alea() < 0.35) {
  const a = new THREE.Group(); a.position.set(x, 0, z); a.scale.setScalar(k * (0.85 + alea() * 0.4)); a.rotation.y = alea() * 6;
  if (pin) { a.add(cyl(0.16, 0.22, 0.9, M("#2B2B33"), 0, 0.45, 0, 8)); [[1.05, 1.5, 1.4], [0.82, 1.3, 2.25], [0.55, 1.1, 3.05]].forEach(([r, h, y], i) => { const c = omb(new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), plat(i % 2 ? "#C9C9CD" : "#E8E8E4"))); c.position.y = y; a.add(c); }); }
  else { a.add(cyl(0.18, 0.26, 1.5, M("#2B2B33"), 0, 0.75, 0, 8)); const v = VERTS[Math.floor(alea() * 4)]; a.add(boule(1.05, plat(v), 0, 2.1, 0), boule(0.75, plat(clair(v, 0.12)), 0.55, 2.7, 0.2), boule(0.7, plat(sombre(v, 0.08)), -0.5, 2.55, -0.3)); }
  g.add(a); return a;
}
const buisson = (g, x, z, k = 1) => { const v = VERTS[Math.floor(alea() * 4)]; g.add(boule(0.5 * k, plat(v), x, 0.3 * k, z), boule(0.36 * k, plat(clair(v, 0.1)), x + 0.4 * k, 0.24 * k, z + 0.15)); };
const rocher = (g, x, z, k = 1) => { const m = boule(0.45 * k, plat("#3A3A44"), x, 0.2 * k, z, 0); m.scale.set(1, 0.7, 0.85); m.rotation.y = alea() * 6; g.add(m); };
const fleurs = (g, x, z, n = 5) => { for (let i = 0; i < n; i++) { const fx = x + (alea() - 0.5) * 1.6, fz = z + (alea() - 0.5) * 1.2; g.add(cyl(0.025, 0.025, 0.3, M("#6B6B71"), fx, 0.15, fz, 5), boule(0.1, M(FLEURS[Math.floor(alea() * 5)]), fx, 0.34, fz, 0)); } };
function lampadaire(g, x, z) { g.add(cyl(0.07, 0.1, 2.4, M("#2B2B33"), x, 1.2, z, 8), cyl(0.2, 0.12, 0.16, M("#2B2B33"), x, 2.42, z, 8)); const l = boule(0.22, lum("#FFFFFF", 1.3), x, 2.68, z, 1); l.castShadow = false; g.add(l); }
// île flottante : herbe dessus, terre et roche dessous
function ile(g, w, d, r) {
  const herbe = dalle(w, d, 0.55, r, M("#1C1C21")); g.add(herbe);
  g.add(dalle(w + 0.3, d + 0.3, 0.14, r + 0.1, lum("#F4F4F2", 0.32), -0.04));
  [["#2E2E36", 0.98, 1.3], ["#25252B", 0.9, 1.4], ["#1B1B20", 0.74, 1.5], ["#131316", 0.5, 1.6]].reduce((y, [c, k, h]) => { const m = dalle(w * k, d * k, h, r * k, plat(c), y); m.castShadow = false; g.add(m); return y - h; }, -0.55);
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.7 + alea() * 0.8, 2 + alea() * 2.5, 6), plat(i % 2 ? "#131316" : "#1B1B20")); c.rotation.x = Math.PI; c.position.set((alea() - 0.5) * w * 0.5, -6.6 - alea() * 1.2, (alea() - 0.5) * d * 0.5); g.add(c); }
  return herbe;
}

// ---------- Nuages ----------
const nuages = [];
for (let i = 0; i < 16; i++) { const n = new THREE.Group(), bas = i < 10; const m = new THREE.MeshStandardMaterial({ color: "#4A4A58", roughness: 1, transparent: true, opacity: bas ? 0.55 : 0.3 });
  for (let k = 0; k < 4 + Math.floor(alea() * 3); k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + alea() * 1.6, 1), m); b.position.set((k - 2) * 2 + alea(), alea() * 0.8, (alea() - 0.5) * 2); b.scale.y = 0.6; n.add(b); }
  const a = alea() * 6.28, r = bas ? 14 + alea() * 50 : 60 + alea() * 40; n.position.set(Math.cos(a) * r, bas ? -9 - alea() * 10 : 14 + alea() * 14, Math.sin(a) * r); n.scale.setScalar(bas ? 1 + alea() : 1.6 + alea() * 1.4); n.userData.v = 0.25 + alea() * 0.5; scene.add(n); nuages.push(n); }

// ---------- L'île du cerveau, au centre : une place blanche, une route circulaire, des voitures habillées ----------
const RC = 12.4, ROUTE = 9.6;
const centre = new THREE.Group(); scene.add(centre);
centre.add(cyl(RC, RC, 0.55, M("#1C1C21"), 0, -0.275, 0, 64), cyl(RC + 0.15, RC + 0.15, 0.14, lum("#F4F4F2", 0.32), 0, -0.11, 0, 64));
[["#2E2E36", RC - 0.3, 10, 1.4], ["#25252B", 10, 7.6, 1.6], ["#1B1B20", 7.6, 4.6, 1.8], ["#131316", 4.6, 1.2, 2.4]].reduce((y, [c, a, b, h]) => { const m = cyl(a, b, h, plat(c), 0, y - h / 2, 0, 10); m.castShadow = false; centre.add(m); return y - h; }, -0.55);
centre.add(cyl(10.9, 10.9, 0.08, M("#0F0F12"), 0, 0.04, 0, 64), cyl(8.3, 8.3, 0.1, M("#F4F4F2"), 0, 0.06, 0, 64), cyl(8.05, 8.05, 0.11, M("#C9C9C6"), 0, 0.065, 0, 64), cyl(5.4, 5.4, 0.13, M("#DADAD6"), 0, 0.07, 0, 64), cyl(4.3, 4.3, 0.15, M("#0B0B0D"), 0, 0.08, 0, 64));
for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.283, m = boite(0.7, 0.03, 0.12, M("#F4F4F2"), 0, 0.1, 0); m.position.copy(pt(a, ROUTE)).setY(0.1); m.rotation.y = -a + Math.PI / 2; m.castShadow = false; centre.add(m); }
const cerveau = new THREE.Group(); centre.add(cerveau);
cerveau.add(cyl(2.9, 3.3, 0.7, M("#17171B"), 0, 0.5, 0, 32), cyl(2.3, 2.6, 0.6, M("#0B0B0D"), 0, 1.1, 0, 32), cyl(2.45, 2.45, 0.12, lum("#F4F4F2", 0.7), 0, 1.42, 0, 32));
const noyau = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 1), new THREE.MeshStandardMaterial({ color: "#FFFFFF", emissive: "#FFFFFF", emissiveIntensity: 0.4, flatShading: true, roughness: 0.25 })); noyau.position.y = 3.6; noyau.castShadow = true; cerveau.add(noyau);
const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(2.25, 1), new THREE.MeshBasicMaterial({ color: "#FFFFFF", wireframe: true, transparent: true, opacity: 0.4 })); cage.position.y = 3.6; cerveau.add(cage);
const sat = Object.values(CATEGORIES).map(([, c], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), lum(c, 2)); m.userData.a = (i / 6) * Math.PI * 2; cerveau.add(m); return m; });
const halo = new THREE.PointLight("#FFFFFF", 10, 20); halo.position.y = 3.6; cerveau.add(halo);
const etCerveau = etiquette(["Cerveau", `${NOTES.length} notes`], "#F4F4F2", 1.25, "#0B0B0D", "#0B0B0D"); etCerveau.position.set(0, 7.4, 0); cerveau.add(etCerveau);
for (let i = 0; i < 6; i++) { const a = angle(i) + Math.PI / 6, p = pt(a, 11.6); arbre(centre, p.x, p.z, 0.7); const q = pt(a + 0.2, 11.5); buisson(centre, q.x, q.z, 0.8); const l1 = pt(angle(i) + 0.17, 11.3), l2 = pt(angle(i) - 0.17, 11.3); lampadaire(centre, l1.x, l1.z); lampadaire(centre, l2.x, l2.z);
  const b = new THREE.Group(), bp = pt(a, 7.3); b.position.set(bp.x, 0.1, bp.z); b.rotation.y = -a + Math.PI / 2; b.add(boite(1.8, 0.12, 0.55, M("#0B0B0D"), 0, 0.45, 0), boite(1.8, 0.5, 0.1, M("#0B0B0D"), 0, 0.75, 0.25), boite(0.12, 0.45, 0.5, M("#3A3A44"), -0.75, 0.22, 0), boite(0.12, 0.45, 0.5, M("#3A3A44"), 0.75, 0.22, 0)); centre.add(b);
  for (let k = -2; k <= 2; k++) { const z = boite(2.2, 0.03, 0.26, M("#F4F4F2"), 0, 0.1, 0); z.position.copy(pt(angle(i) + k * 0.052, ROUTE)).setY(0.1); z.rotation.y = -angle(i); z.castShadow = false; centre.add(z); } }
// voiture habillée adsmove : carrosserie blanche, bande noire en diagonale, phares allumés
function voiture(accent) {
  const v = new THREE.Group(), noir = M("#0B0B0D");
  v.add(boite(2.3, 0.42, 1.0, M("#F4F4F2"), 0, 0.5, 0), boite(1.25, 0.4, 0.9, M("#F4F4F2"), -0.15, 0.9, 0), boite(1.15, 0.3, 0.92, M("#1B2433", { roughness: 0.2 }), -0.15, 0.92, 0), boite(0.5, 0.1, 0.94, M("#F4F4F2"), -0.15, 1.11, 0));
  const b = boite(0.55, 0.43, 1.02, noir, 0.35, 0.5, 0); b.geometry = b.geometry.clone(); b.geometry.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.9, 0, 0, 0)); v.add(b, boite(0.3, 0.43, 1.02, M(accent), -0.75, 0.5, 0));
  for (const [x, z] of [[0.75, 0.5], [0.75, -0.5], [-0.75, 0.5], [-0.75, -0.5]]) { const r = cyl(0.24, 0.24, 0.18, noir, x, 0.26, z, 14); r.rotation.x = Math.PI / 2; v.add(r); }
  for (const z of [0.32, -0.32]) { const a = boite(0.06, 0.12, 0.22, lum("#FFFFFF", 3), 1.16, 0.55, z), r = boite(0.06, 0.1, 0.22, lum("#FF3B3B", 2), -1.16, 0.55, z); a.castShadow = r.castShadow = false; v.add(a, r); }
  return v;
}
const autos = ["#8B6CFF", "#FF7A45", "#3DDC97", "#F4F4F2"].map((c, i) => { const v = voiture(c); v.userData.a = (i / 4) * 6.283 + i * 0.4; centre.add(v); return v; });

// ---------- Mobilier ----------
function bureau(g, x, z, couleur) {
  g.add(boite(2.3, 0.12, 1.15, M("#F4F4F2"), x, 1.0, z), boite(0.12, 0.95, 1, M("#22222A"), x - 1.0, 0.5, z), boite(0.12, 0.95, 1, M("#22222A"), x + 1.0, 0.5, z), boite(0.5, 0.5, 0.9, M("#D9D9D6"), x + 0.65, 0.68, z));
  g.add(boite(1.25, 0.8, 0.08, M("#22222A"), x, 1.62, z - 0.34), boite(0.14, 0.22, 0.14, M("#22222A"), x, 1.14, z - 0.34), boite(0.5, 0.04, 0.3, M("#22222A"), x, 1.08, z - 0.34));
  const ecran = boite(1.12, 0.67, 0.02, lum(couleur, 0.35), x, 1.62, z - 0.29); ecran.castShadow = false; g.add(ecran);
  g.add(boite(0.7, 0.03, 0.26, M("#F4F4F2"), x - 0.1, 1.08, z + 0.2), cyl(0.09, 0.07, 0.16, M(couleur), x + 0.8, 1.14, z + 0.3, 10));
  g.add(cyl(0.38, 0.38, 0.1, M("#3A3A44"), x, 0.62, z + 1.05, 14), cyl(0.05, 0.05, 0.5, M("#22222A"), x, 0.33, z + 1.05, 6), cyl(0.3, 0.3, 0.05, M("#22222A"), x, 0.08, z + 1.05, 10), boite(0.7, 0.7, 0.1, M("#3A3A44"), x, 1.05, z + 1.42));
  return ecran;
}
function etagere(g, x, z, rot = 0) { const e = new THREE.Group(); e.position.set(x, 0, z); e.rotation.y = rot; e.add(boite(1.8, 2.2, 0.45, M("#2B2B33"), 0, 1.1, 0)); for (let r = 0; r < 3; r++) { let px = -0.75; while (px < 0.7) { const w = 0.1 + alea() * 0.12, h = 0.38 + alea() * 0.18; e.add(boite(w, h, 0.3, M(FLEURS[Math.floor(alea() * 5)]), px + w / 2, 0.35 + r * 0.68 + h / 2, 0.1)); px += w + 0.02; } } g.add(e); }
const plante = (g, x, z, k = 1) => { g.add(cyl(0.26 * k, 0.2 * k, 0.45 * k, M("#D9D9D6"), x, 0.22 * k, z, 10), boule(0.42 * k, plat("#C9C9CD"), x, 0.75 * k, z), boule(0.3 * k, plat("#E8E8E4"), x + 0.2 * k, 1.05 * k, z)); };
const tapis = (g, x, z, w, d, c) => { const m = dalle(w, d, 0.04, 0.4, M(c), 0.05); m.position.x = x; m.position.z = z; m.castShadow = false; g.add(m); };

// ---------- Les îles des pôles ----------
const cliquables = [], SW = 11.4, SD = 8.6, SZ = -1.1;
const POSTES = [[-3.5, -2.2], [0, -2.2], [3.5, -2.2], [-3.5, 1.3], [0, 1.3], [3.5, 1.3]];
const TABLES = [[-3.2, -0.6], [0.2, 1.6], [3.4, -0.2], [-1.4, 2.6]];
for (const p of POLES) {
  const a = angle(p.place), g = new THREE.Group();
  p.centre = pt(a, R); p.porte = pt(a, R - ID / 2 + 0.6).setY(0.02); p.anneau = pt(a, RING).setY(0.02); p.angle = a;
  g.position.copy(p.centre); g.rotation.y = -a - Math.PI / 2; scene.add(g); p.groupe = g; // l'avant de l'île regarde le cerveau
  const herbe = ile(g, IW, ID, 2.2); herbe.userData.pole = p; cliquables.push(herbe);
  // pont routier vers l'île du cerveau
  const L = R - ID / 2 - RC + 0.5, pont = new THREE.Group(); pont.position.copy(pt(a, RC - 0.25 + L / 2)); pont.rotation.y = -a; scene.add(pont);
  pont.add(boite(L, 0.3, 2.8, M("#0F0F12"), 0, -0.13, 0), boite(L, 0.5, 2.2, plat("#1B1B20"), 0, -0.5, 0), boite(L, 0.04, 0.1, M("#F4F4F2"), 0, 0.03, -1.25), boite(L, 0.04, 0.1, M("#F4F4F2"), 0, 0.03, 1.25));
  for (let x = -L / 2 + 0.6; x < L / 2 - 0.3; x += 1.2) { const d = boite(0.6, 0.04, 0.1, M("#F4F4F2"), x, 0.03, 0); d.castShadow = false; pont.add(d); }
  for (const z of [-1.38, 1.38]) { for (let x = -L / 2 + 0.2; x <= L / 2; x += (L - 0.4) / 4) pont.add(cyl(0.06, 0.06, 0.8, M("#F4F4F2"), x, 0.4, z, 6)); pont.add(boite(L - 0.3, 0.07, 0.07, M("#F4F4F2"), 0, 0.8, z), boite(L - 0.3, 0.05, 0.05, M("#A2A2A8"), 0, 0.45, z)); }
  // panneau du pôle : un mât et un fanion
  g.add(cyl(0.1, 0.12, 4.6, M("#2B2B33"), -5.6, 2.3, 5.2, 8)); const et = etiquette([p.nom, p.vide ? "à construire" : p.cafe ? "pause" : `${AGENTS.filter((x) => x.pole === p.id).length} agent${AGENTS.filter((x) => x.pole === p.id).length > 1 ? "s" : ""}`], "#0B0B0D", 1.15, "#FFFFFF", p.vide ? "#6B6B71" : p.couleur); et.position.set(-5.6, 5.4, 5.2); g.add(et);
  // nature autour
  arbre(g, -6.4, -5.3, 1.05); arbre(g, 6.3, -5.2, 0.95); arbre(g, 6.5, 4.6, 0.85); buisson(g, 6.4, 1.2); buisson(g, -6.6, -1); rocher(g, -6.5, 2.2); rocher(g, 4.2, 5.6, 0.8); fleurs(g, 6.2, 3, 4); fleurs(g, -6.3, 3.6, 4); lampadaire(g, 1.9, 5.6); lampadaire(g, -1.9, 5.6);
  if (p.vide) { // terrain à bâtir : piquets, cordes, caisses, un panneau
    for (const [x, z] of [[-4.5, -4], [4.5, -4], [-4.5, 2.4], [4.5, 2.4], [0, -4], [0, 2.4], [-4.5, -0.8], [4.5, -0.8]]) g.add(cyl(0.09, 0.09, 0.9, M("#F4F4F2"), x, 0.45, z, 6));
    g.add(boite(9, 0.05, 0.05, M("#F4F4F2"), 0, 0.8, -4), boite(9, 0.05, 0.05, M("#F4F4F2"), 0, 0.8, 2.4), boite(0.05, 0.05, 6.4, M("#F4F4F2"), -4.5, 0.8, -0.8), boite(0.05, 0.05, 6.4, M("#F4F4F2"), 4.5, 0.8, -0.8));
    g.add(boite(1, 1, 1, M("#F4F4F2"), -1.6, 0.5, -1.4), boite(0.9, 0.9, 0.9, M("#2B2B33"), -0.5, 0.45, -1.1), boite(0.8, 0.8, 0.8, M("#F4F4F2"), -1.1, 1.35, -1.3), boite(2.6, 0.14, 0.4, M("#F4F4F2"), 1.8, 0.1, 0.2), boite(2.6, 0.14, 0.4, M("#F4F4F2"), 1.9, 0.24, 0.5), arbre(g, 2.6, -2.4, 0.9));
    continue;
  }
  // la salle : sol en damier, murets vitrés sur trois côtés, ouverte vers le cerveau
  const s = new THREE.Group(); s.position.set(0, 0, SZ); g.add(s); p.salle = s;
  const c = p.couleur, sol = boite(SW, 0.14, SD, damier("#1B1B20", "#2A2A31", 12, 9), 0, 0.07, 0); sol.userData.pole = p; cliquables.push(sol); s.add(sol);
  s.add(dalle(SW + 0.5, SD + 0.5, 0.1, 0.3, M("#F4F4F2"), 0.06)); { const l = new THREE.PointLight(c, 9, 14); l.position.set(0, 3.4, 0); s.add(l); }
  if (!p.cafe) { const v = voiture(c); v.position.set(5.2, 0, SD / 2 + 2.2); v.rotation.y = 0.25; s.add(v); }
  const mur = M("#F4F4F2"), bord = lum(c, 0.75), vitre = new THREE.MeshStandardMaterial({ color: "#DCE4FF", transparent: true, opacity: 0.14, roughness: 0.1 });
  for (const [w, d, x, z] of [[SW, 0.25, 0, -SD / 2], [0.25, SD, -SW / 2, 0], [0.25, SD, SW / 2, 0]]) { s.add(boite(w, 1.0, d, mur, x, 0.62, z), boite(w + 0.06, 0.14, d + 0.06, bord, x, 1.18, z)); const v = boite(Math.max(w - 0.6, 0.1), 1.1, Math.max(d - 0.6, 0.1), vitre, x, 1.8, z); v.castShadow = false; s.add(v, boite(w + 0.06, 0.12, d + 0.06, bord, x, 2.4, z)); }
  for (const [x, z] of [[-SW / 2, -SD / 2], [SW / 2, -SD / 2], [-SW / 2, SD / 2], [SW / 2, SD / 2]]) s.add(boite(0.4, 2.5, 0.4, mur, x, 1.25, z), boite(0.5, 0.14, 0.5, bord, x, 2.55, z));
  tapis(s, 0, SD / 2 + 0.9, 2.6, 1.3, c); // paillasson
  if (p.cafe) {
    p.spots = TABLES.map(([x, z]) => { s.add(cyl(0.95, 0.95, 0.1, M("#FFFFFF"), x, 1.0, z, 20), cyl(0.1, 0.1, 0.9, M("#3A3A44"), x, 0.55, z, 8), cyl(0.5, 0.5, 0.06, M("#3A3A44"), x, 0.17, z, 14), cyl(0.1, 0.08, 0.16, M(c), x + 0.3, 1.13, z + 0.1, 8), cyl(0.1, 0.08, 0.16, M("#F4F4F2"), x - 0.3, 1.13, z - 0.15, 8)); for (const dx of [-1.35, 1.35]) s.add(cyl(0.32, 0.32, 0.1, M(c), x + dx, 0.62, z, 12), cyl(0.05, 0.05, 0.5, M("#3A3A44"), x + dx, 0.37, z, 6)); return [[x - 1.35, z, null, Math.PI / 2], [x + 1.35, z, null, -Math.PI / 2]]; }).flat();
    s.add(boite(5.4, 1.05, 1, M("#F4F4F2"), -2.2, 0.66, -SD / 2 + 0.9), boite(5.6, 0.1, 1.2, M("#FFFFFF"), -2.2, 1.24, -SD / 2 + 0.9), boite(0.8, 0.9, 0.7, M("#2B2B33"), -3.8, 1.74, -SD / 2 + 0.8), boite(0.6, 0.1, 0.5, lum(c, 0.8), -3.8, 2.24, -SD / 2 + 0.8));
    for (const x of [-2.6, -2.1, -1.6]) s.add(cyl(0.12, 0.1, 0.24, M("#FFFFFF"), x, 1.41, -SD / 2 + 1));
    s.add(boite(1.4, 2.4, 0.9, M(c), 4.4, 1.34, -SD / 2 + 0.8), boite(1.0, 1.2, 0.05, lum("#FFFFFF", 0.9), 4.4, 1.7, -SD / 2 + 1.27));
    const par = new THREE.Group(); par.position.set(0.2, 0.14, 1.6); par.add(cyl(0.06, 0.06, 3, M("#FFFFFF"), 0, 1.6, 0, 6)); const toile = omb(new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.8, 8), plat(c))); toile.position.y = 3.2; par.add(toile); s.add(par);
    plante(s, SW / 2 - 0.8, SD / 2 - 0.8, 1.2); plante(s, -SW / 2 + 0.8, SD / 2 - 0.8, 1.1);
  } else {
    p.spots = POSTES.map(([x, z]) => [x, z + 1.05, bureau(s, x, z + 0.07 - 0.07, c), 0]);
    tapis(s, 0, 0, 9.4, 1.5, sombre(c, 0.45));
    etagere(s, -SW / 2 + 0.55, 3.2, Math.PI / 2); plante(s, SW / 2 - 0.8, 3.4, 1.2); plante(s, -SW / 2 + 0.8, -SD / 2 + 0.8);
    // un élément propre au pôle, contre le mur du fond
    if (p.id === "prospection") { s.add(boite(3.4, 1.5, 0.1, M("#FFFFFF"), 2.4, 2.0, -SD / 2 + 0.25)); for (let i = 0; i < 9; i++) s.add(boite(0.42, 0.42, 0.04, M(FLEURS[i % 5]), 1.1 + (i % 5) * 0.62, 2.35 - Math.floor(i / 5) * 0.62, -SD / 2 + 0.33)); s.add(cyl(0.5, 0.5, 0.05, M(c), -3.6, 2.1, -SD / 2 + 0.3, 20).rotateX(Math.PI / 2), cyl(0.3, 0.3, 0.06, M("#FFFFFF"), -3.6, 2.1, -SD / 2 + 0.32, 20).rotateX(Math.PI / 2), cyl(0.12, 0.12, 0.07, M(c), -3.6, 2.1, -SD / 2 + 0.34, 12).rotateX(Math.PI / 2)); }
    if (p.id === "identite") { ["#0B0B0D", "#F4F4F2", "#A2A2A8", c].forEach((k, i) => s.add(boite(0.8, 0.8, 0.06, M(k), -4.2 + i * 0.95, 2.0, -SD / 2 + 0.3))); s.add(boite(3, 1.6, 0.1, M("#0B0B0D"), 2.6, 2.05, -SD / 2 + 0.25), boite(1.6, 0.24, 0.04, M("#F4F4F2"), 2.6, 2.05, -SD / 2 + 0.33)); const ch = new THREE.Group(); ch.position.set(SW / 2 - 1.3, 0.14, 0.6); ch.rotation.y = -0.7; ch.add(boite(0.08, 1.9, 0.08, M("#2B2B33"), -0.45, 0.95, 0), boite(0.08, 1.9, 0.08, M("#2B2B33"), 0.45, 0.95, 0), boite(1.2, 0.9, 0.06, M("#FFFFFF"), 0, 1.3, 0.08), boite(0.5, 0.4, 0.02, M(c), -0.15, 1.35, 0.12), boite(0.3, 0.3, 0.02, M("#0B0B0D"), 0.3, 1.2, 0.12)); s.add(ch); }
    if (p.id === "direction") { s.add(boite(3.2, 1.5, 0.1, M("#FFFFFF"), 0, 2.0, -SD / 2 + 0.25)); [0.5, 0.9, 0.65, 1.1, 0.8].forEach((h, i) => s.add(boite(0.36, h, 0.05, M(i === 3 ? "#3DDC97" : c), -1 + i * 0.5, 1.4 + h / 2, -SD / 2 + 0.33))); }
  }
}
scene.updateMatrixWorld(true);
const monde = (p, [x, z]) => p.salle.localToWorld(new THREE.Vector3(x, 0.14, z));

// ---------- Les agents ----------
const taches = [];
const journal = (agent, texte, etat = "fait") => { taches.unshift({ h: new Date(), agent: agent.id, texte, etat }); if (taches.length > 40) taches.pop(); if (vue === "taches") panneauTaches(); };
const PEAUX = ["#F6D3B8", "#E8B48E", "#C98C63", "#8D5A3B", "#F1C7A5", "#A66E4A"], CHEVEUX = ["#2B1D14", "#0B0B0D", "#C48A3F", "#7A3E1D", "#E8D8B0", "#B03A2E"], HAUTS = ["#FF6B6B", "#4D96FF", "#F4F4F2", "#6BCB77", "#B78CFF", "#FF8A5B"];
function personnage(i, couleur) {
  const g = new THREE.Group(), haut = new THREE.Group(), peau = M(PEAUX[i % 6]), tissu = M(couleur), chev = M(CHEVEUX[(i * 5 + 1) % 6]);
  const jambes = [-0.16, 0.16].map((x) => { const j = new THREE.Group(); j.position.set(x, 0.62, 0); j.add(boite(0.24, 0.6, 0.26, M("#0B0B0D"), 0, -0.3, 0), boite(0.26, 0.12, 0.36, M("#FFFFFF"), 0, -0.58, 0.05)); g.add(j); return j; });
  haut.add(boite(0.66, 0.72, 0.4, tissu, 0, 0.98, 0));
  const bras = [-0.42, 0.42].map((x) => { const b = new THREE.Group(); b.position.set(x, 1.28, 0); b.add(boite(0.18, 0.56, 0.2, tissu, 0, -0.26, 0), boite(0.16, 0.14, 0.18, peau, 0, -0.6, 0)); haut.add(b); return b; });
  haut.add(boite(0.2, 0.12, 0.2, peau, 0, 1.4, 0), boule(0.36, peau, 0, 1.76, 0, 2));
  const c = boule(0.39, chev, 0, 1.84, -0.05, 2); c.scale.set(1, 0.82, 1); haut.add(c);
  if (i % 3 === 1) haut.add(boule(0.2, chev, 0, 2.2, -0.12, 1)); if (i % 3 === 2) haut.add(boite(0.74, 0.3, 0.3, chev, 0, 1.6, -0.24));
  for (const x of [-0.13, 0.13]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), M("#1B1B20")); o.position.set(x, 1.78, 0.33); haut.add(o); }
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.22 })); ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.03;
  g.add(haut, ombre); g.traverse((o) => o.isMesh && o !== ombre && (o.castShadow = true));
  return Object.assign(g, { corps: haut, jambes, bras });
}
AGENTS.forEach((a, i) => {
  const p = pole(a.pole), n = AGENTS.filter((x, k) => x.pole === a.pole && k < i).length, spot = p.spots[n];
  a.p = p; a.poste = monde(p, spot); a.ecran = spot[2];
  a.obj = personnage(i, p.couleur); a.obj.position.copy(a.poste); a.obj.rotation.y = p.groupe.rotation.y + Math.PI; // face à l'écran
  a.faceEcran = a.obj.rotation.y;
  a.et = etiquette([a.nom], "#FFFFFF", 0.5, "#0B0B0D"); a.et.position.y = 2.95; a.obj.add(a.et);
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
  if (quoi === "cafe") { const c = pole("cafe"), s = c.spots[AGENTS.indexOf(a) % c.spots.length]; a.spotCafe = s; a.chemin = [...sortir(a), ...parAnneau(a.p.angle, c.angle), c.porte.clone().setY(0.06), monde(c, s)]; a.etat = "va en pause"; a.apres = "pause"; }
  if (quoi === "poste") {
    const d = a.obj.position.length() < 8 ? [a.p.anneau.clone().setY(0.06)] : a.obj.position.distanceTo(a.p.centre) < 9 ? [] : [pole("cafe").porte.clone().setY(0.06), ...parAnneau(pole("cafe").angle, a.p.angle)];
    a.chemin = [...d, a.p.porte.clone().setY(0.06), a.poste.clone()]; a.etat = "retourne à son poste"; a.apres = "travaille";
  }
}
const LIT = (a) => a.lit[Math.floor(Math.random() * a.lit.length)];
function arrive(a) {
  a.etat = a.apres;
  if (a.etat === "lit") { a.minuteur = 4; const n = LIT(a); a.note = n; journal(a, `Consulte le cerveau : ${n}`); }
  if (a.etat === "pause") { a.obj.rotation.y = pole("cafe").groupe.rotation.y + a.spotCafe[3]; a.minuteur = a.mission ? 0 : 10 + Math.random() * 12; }
  if (a.etat === "travaille") { a.obj.rotation.y = a.faceEcran; a.minuteur = a.mission ? 12 : 14 + Math.random() * 22; if (a.mission) journal(a, `Travaille sur : ${a.mission}`, "en cours"); }
}
function vivre(a, dt, t) {
  const o = a.obj;
  if (a.chemin.length) {
    const cible = a.chemin[0], d = cible.clone().sub(o.position); d.y = 0; const L = d.length(), pas = 3.4 * dt;
    if (L <= pas) { o.position.x = cible.x; o.position.z = cible.z; a.chemin.shift(); if (!a.chemin.length) { o.position.y = cible.y; arrive(a); } }
    else { d.normalize(); o.position.addScaledVector(d, pas); const y = Math.atan2(d.x, d.z); o.rotation.y += ((((y - o.rotation.y) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 10); o.position.y += ((a.chemin.length > 1 || cible.y < 0.2 ? 0.06 : cible.y) - o.position.y) * Math.min(1, dt * 6); }
    const m = Math.sin(t * 10 + a.phase); o.corps.position.y = Math.abs(m) * 0.07; o.jambes[0].rotation.x = m * 0.7; o.jambes[1].rotation.x = -m * 0.7; o.bras[0].rotation.x = -m * 0.6; o.bras[1].rotation.x = m * 0.6;
    return;
  }
  const assis = a.etat === "travaille" || a.etat === "pause", tape = a.etat === "travaille";
  o.corps.position.y = (assis ? -0.12 : 0) + Math.sin(t * 2 + a.phase) * 0.015; o.jambes.forEach((j) => (j.rotation.x = assis ? -1.45 : 0));
  o.bras.forEach((b, k) => (b.rotation.x = tape ? -1.15 + Math.sin(t * 14 + a.phase + k * 2) * 0.12 : assis ? -0.5 : 0));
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
  viser(a.obj.position, 17);
}
function fichePole(p) {
  ouvert = p; const A = AGENTS.filter((a) => a.pole === p.id), ici = p.cafe ? AGENTS.filter((a) => a.etat === "pause") : [];
  ouvrir(`${tete("Pôle")}<h2>${esc(p.nom)}</h2><p class="lead">${esc(p.role)}</p>
    ${p.vide ? `<div class="vide-b"><b>Emplacement libre</b>Dites-moi quel pôle créer ici : je l'ajoute avec ses agents.</div>`
      : `<h3>${p.cafe ? "En pause maintenant" : "Agents"}</h3>${(p.cafe ? ici : A).length ? `<div class="liste">${(p.cafe ? ici : A).map((a) => `<button type="button" data-act="agent" data-id="${a.id}" style="--c:${a.p.couleur}"><i class="pt"></i><span><b>${esc(a.nom)}</b><small>${esc(a.titre)}</small></span><em>${esc(a.etat)}</em></button>`).join("")}</div>` : `<div class="vide-b">Personne pour l'instant.</div>`}`}`);
  viser(p.centre, 36);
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
  if (!nom) viser(new THREE.Vector3(0, 2, 0), 34);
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
  if (v === "taches") panneauTaches(); else if (v === "cerveau") panneauCerveau(); else { P.hidden = true; ouvert = null; viser(new THREE.Vector3(0, 0, 0), 102); }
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
let compo = null;
try { compo = new EffectComposer(rendu); compo.addPass(new RenderPass(scene, cam)); compo.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.28, 0.6, 0.92)); compo.addPass(new OutputPass()); } catch { compo = null; }
function taille() { const w = innerWidth, h = innerHeight; rendu.setSize(w, h, false); compo?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener("resize", taille); taille();
const horloge = new THREE.Clock(); let dernier = "";
function boucle() {
  const dt = Math.min(horloge.getDelta(), 0.05), t = horloge.elapsedTime;
  if (!calme) { noyau.rotation.y = t * 0.4; noyau.rotation.x = t * 0.2; cage.rotation.y = -t * 0.15; noyau.position.y = 3.6 + Math.sin(t * 1.2) * 0.18; sat.forEach((m) => m.position.set(Math.cos(t * 0.6 + m.userData.a) * 3, 3.6 + Math.sin(t + m.userData.a * 2) * 0.8, Math.sin(t * 0.6 + m.userData.a) * 3)); autos.forEach((v) => { const a = v.userData.a + t * 0.22; v.position.copy(pt(a, ROUTE)).setY(0.08); v.rotation.y = -a - Math.PI / 2; }); nuages.forEach((n) => { n.position.x += n.userData.v * dt; if (n.position.x > 110) n.position.x = -110; }); }
  for (const a of AGENTS) vivre(a, dt, t);
  if (vol) { vol.t = Math.min(1, vol.t + dt / 0.9); const k = 1 - Math.pow(1 - vol.t, 4); ctrl.target.lerpVectors(vol.c0, vol.c1, k); cam.position.lerpVectors(vol.p0, vol.p1, k); if (vol.t >= 1) vol = null; }
  ctrl.update();
  const actifs = AGENTS.filter((a) => a.etat !== "pause").length, txt = `${AGENTS.length} agents · ${actifs} actifs`;
  if (txt !== dernier) { $("#compte").textContent = dernier = txt; if (ouvert?.cafe) fichePole(ouvert); }
  if (compo) compo.render(); else rendu.render(scene, cam);
  requestAnimationFrame(boucle);
}
document.fonts?.ready.then(() => 0);
boucle();
window.__qg = { AGENTS, envoyer, cam, ctrl };
