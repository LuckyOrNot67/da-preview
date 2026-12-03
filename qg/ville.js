// QG adsmove · la ville : un socle flottant, un quadrillage de rues, un terrain par pôle, des trottoirs, des passages piétons,
// des voitures habillées qui roulent à droite et laissent passer les piétons.
import { THREE, M, plat, lum, boite, cyl, dalle, profil, tex, image, photo, logoTexture, alea } from "./kit.js";
import * as B from "./batiments.js";
import { POLES, DECOR, CERVEAU, COLONNES, RANGS, NOTES, AGENTS } from "./donnees.js";

export const PX = 26, PZ = 22, ROUTE = 6;
const cle = (t) => t.join(",");
export const centreTerrain = ([c, r]) => new THREE.Vector3((c - (COLONNES - 1) / 2) * PX, 0, (r - (RANGS - 1) / 2) * PZ);
const axeX = (k) => (k - COLONNES / 2) * PX, axeZ = (j) => (j - RANGS / 2) * PZ;

// voiture habillée adsmove (4,3 m) : carrosserie blanche, bande noire en diagonale, touche de couleur
export function voiture(accent) {
  const v = new THREE.Group(), blanc = M("#F4F4F2", { roughness: 0.35, metalness: 0.25 }), noir = M("#0B0B0D", { roughness: 0.5 });
  v.add(profil([[-2.1, 0.32], [-2.15, 0.78], [-1.92, 0.98], [-1.32, 1.02], [-0.92, 1.42], [0.28, 1.45], [0.96, 1.02], [1.9, 0.86], [2.14, 0.62], [2.1, 0.32]], 1.74, blanc));
  v.add(profil([[-1.22, 1.03], [-0.88, 1.37], [0.24, 1.4], [0.82, 1.03]], 1.76, M("#141C28", { roughness: 0.15, metalness: 0.5 })), profil([[-0.36, 1.03], [-0.3, 1.39], [-0.2, 1.39], [-0.26, 1.03]], 1.77, blanc));
  v.add(profil([[0.0, 0.33], [0.72, 0.33], [0.28, 1.0], [-0.44, 1.0]], 1.755, noir), profil([[-1.5, 0.33], [-1.1, 0.33], [-1.34, 0.7], [-1.74, 0.7]], 1.755, M(accent)), boite(4.1, 0.12, 1.78, noir, 0, 0.31, 0));
  v.roues = [[1.32, 0.86], [1.32, -0.86], [-1.3, 0.86], [-1.3, -0.86]].map(([x, z]) => { const r = new THREE.Group(); r.add(cyl(0.34, 0.34, 0.22, M("#111114"), 0, 0, 0, 18).rotateX(Math.PI / 2), cyl(0.2, 0.2, 0.23, M("#C9C9CD", { metalness: 0.6, roughness: 0.3 }), 0, 0, 0, 10).rotateX(Math.PI / 2)); r.position.set(x, 0.34, z); v.add(r); return r; });
  for (const z of [0.6, -0.6]) { const a = boite(0.05, 0.14, 0.34, lum("#FFF6E0", 1.1), 2.13, 0.68, z), r = boite(0.05, 0.12, 0.4, lum("#E0352B", 0.8), -2.15, 0.82, z); a.castShadow = r.castShadow = false; v.add(a, r); }
  return v;
}

export async function construire(scene) {
  // ---------- Textures ----------
  const racine = "../site/";
  const [logo, logoBlanc, ...photos] = await Promise.all([logoTexture(racine + "img/logo/adsmove.svg"), logoTexture(racine + "img/logo/adsmove.svg", "#F4F4F2", "#0B0B0D"),
    ...["application/img/sn-polo-gauche.webp", "img/hero.webp", "application/img/ad-cheddar.webp", "img/p_city.webp", "img/app/app-accueil.webp"].map((u) => photo(racine + u))]);
  const ui = (v) => tex(256, 150, (g, w, h) => { g.fillStyle = "#0E0E12"; g.fillRect(0, 0, w, h); g.fillStyle = "#1C1C22"; g.fillRect(0, 0, w, 16); g.fillRect(0, 16, 54, h); g.fillStyle = "#F4F4F2"; g.fillRect(8, 5, 34, 6);
    for (let i = 0; i < 6; i++) { g.fillStyle = i === v % 6 ? "#F4F4F2" : "#3A3A44"; g.fillRect(8, 28 + i * 16, 36, 6); }
    if (v % 3 === 0) { for (let i = 0; i < 7; i++) { g.fillStyle = "#26262E"; g.fillRect(64, 26 + i * 17, 184, 12); g.fillStyle = ["#8B6CFF", "#3DDC97", "#FF7A45", "#A2A2A8"][i % 4]; g.fillRect(68, 30 + i * 17, 6, 4); g.fillStyle = "#C9C9CD"; g.fillRect(80, 30 + i * 17, 60 + ((i * 37) % 70), 4); } }
    else if (v % 3 === 1) { g.fillStyle = "#F4F4F2"; g.font = "800 22px sans-serif"; g.fillText("13 300", 66, 46); for (let i = 0; i < 10; i++) { const bh = 20 + ((i * 53) % 60); g.fillStyle = i === 9 ? "#F4F4F2" : "#55555C"; g.fillRect(66 + i * 18, 136 - bh, 12, bh); } }
    else { g.fillStyle = "#F4F4F2"; g.fillRect(64, 26, 110, 70); g.fillStyle = "#0B0B0D"; g.fillRect(74, 50, 60, 10); g.fillStyle = "#26262E"; g.fillRect(182, 26, 66, 32); g.fillRect(182, 64, 66, 32); for (let i = 0; i < 3; i++) { g.fillStyle = "#C9C9CD"; g.fillRect(64, 106 + i * 12, 150 - i * 30, 5); } } });
  const ctx = { logo, logoBlanc, photos, ecrans: [ui(0), ui(1), ui(2), ui(4), ui(3)],
    parquet: new THREE.MeshStandardMaterial({ roughness: 0.6, map: tex(256, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#26262C", "#2B2B32", "#232329", "#2E2E35"][i % 4]; g.fillRect(0, i * 32, 256, 32); g.fillStyle = "#1A1A1F"; g.fillRect(0, i * 32, 256, 1); g.fillRect(((i * 97) % 200) + 20, i * 32, 1, 32); } }, [5, 4]) }),
    beton: new THREE.MeshStandardMaterial({ roughness: 0.75, map: tex(256, 256, (g) => { g.fillStyle = "#2C2C33"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); } g.strokeStyle = "#232329"; g.strokeRect(0, 0, 256, 256); }, [4, 3]) }),
    damier: new THREE.MeshStandardMaterial({ roughness: 0.5, map: tex(64, 64, (g) => { g.fillStyle = "#D9D9D5"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#2B2B31"; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); }, [0.55, 0.55]) }),
    carrelage: new THREE.MeshStandardMaterial({ roughness: 0.35, map: tex(64, 64, (g) => { g.fillStyle = "#D9D9D6"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "#A2A2A8"; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); }, [6, 5]) }),
    wc: tex(128, 128, (g) => { g.fillStyle = "#0B0B0D"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#F4F4F2"; g.font = "800 62px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("WC", 64, 68); }),
    kanban: tex(680, 300, (g, w, h) => { g.fillStyle = "#F4F4F2"; g.fillRect(0, 0, w, h); ["À CONTACTER", "CONTACTÉ", "RÉPONSE", "DEVIS"].forEach((t, i) => { g.fillStyle = "#0B0B0D"; g.font = "800 20px sans-serif"; g.fillText(t, 16 + i * 168, 30); g.fillStyle = "#D9D9D6"; g.fillRect(12 + i * 168, 42, 152, 2); for (let k = 0; k < [5, 4, 2, 1][i]; k++) { g.fillStyle = ["#8B6CFF", "#C9BDFF", "#0B0B0D", "#A2A2A8"][(k + i) % 4]; g.fillRect(14 + i * 168, 54 + k * 46, 148, 38); g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(22 + i * 168, 64 + k * 46, 80, 5); g.fillRect(22 + i * 168, 76 + k * 46, 50, 4); } }); }),
    carte: tex(440, 300, (g, w, h) => { g.fillStyle = "#15151A"; g.fillRect(0, 0, w, h); g.fillStyle = "#2B2B33"; g.beginPath(); [[60, 90], [150, 50], [250, 70], [330, 60], [390, 130], [350, 190], [370, 250], [290, 230], [220, 260], [150, 200], [80, 180], [40, 130]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.strokeStyle = "#55555C"; g.lineWidth = 2; g.stroke();
      [[205, 135, 9], [150, 95, 6], [300, 150, 6], [120, 150, 5], [250, 205, 5], [330, 105, 4], [185, 180, 4]].forEach(([x, y, r], i) => { g.fillStyle = i ? "#8B6CFF" : "#F4F4F2"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); g.fillStyle = "#A2A2A8"; g.font = "700 18px sans-serif"; g.fillText("BELGIQUE", 16, 28); }),
    menu: tex(520, 140, (g, w, h) => { g.fillStyle = "#0B0B0D"; g.fillRect(0, 0, w, h); g.fillStyle = "#F4F4F2"; g.font = "800 34px 'Inter Tight', sans-serif"; g.fillText("PAUSE", 20, 46); g.font = "500 20px Inter, sans-serif"; g.fillStyle = "#A2A2A8"; ["Espresso", "Allongé", "Thé", "Eau"].forEach((t, i) => g.fillText(t, 20 + i * 124, 100)); g.fillStyle = "#3DDC97"; g.fillRect(20, 60, 480, 3); }),
    fenetres: tex(256, 512, (g, w, h) => { g.fillStyle = "#07070A"; g.fillRect(0, 0, w, h); for (let r = 0; r < 14; r++) for (let c = 0; c < 6; c++) { const a = Math.random(); g.fillStyle = a < 0.3 ? "#FFE4B8" : a < 0.42 ? "#CFE0FF" : "#14141A"; g.fillRect(12 + c * 40, 14 + r * 34, 30, 22); } }),
    baie: tex(96, 240, (g, w, h) => { g.fillStyle = "#07070A"; g.fillRect(0, 0, w, h); for (let r = 0; r < 20; r++) { g.fillStyle = "#17171B"; g.fillRect(6, 6 + r * 11.6, w - 12, 8); for (let c = 0; c < 6; c++) if (Math.random() < 0.55) { g.fillStyle = ["#3DDC97", "#F4F4F2", "#3DA9FC", "#FF7A45"][Math.floor(Math.random() * 4)]; g.fillRect(12 + c * 9, 9 + r * 11.6, 4, 2); } } }) };

  // ---------- Socle et rues ----------
  const W = COLONNES * PX + ROUTE + 5, D = RANGS * PZ + ROUTE + 5;
  const asphalte = new THREE.MeshStandardMaterial({ roughness: 0.92, map: tex(256, 256, (g) => { g.fillStyle = "#131316"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.045})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } }, [W / 8, D / 8]) });
  scene.add(dalle(W, D, 1.2, 5, asphalte, 0));
  scene.add(dalle(W + 0.5, D + 0.5, 0.3, 5.2, M("#D9D9D6"), -0.05)); // bordure claire du socle
  [["#26262C", 0.985, 2.2], ["#1E1E23", 0.93, 2.6], ["#17171B", 0.8, 3], ["#101013", 0.58, 3.6]].reduce((y, [c, k, h]) => { const m = dalle(W * k, D * k, h, 5, plat(c), y); m.castShadow = false; scene.add(m); return y - h; }, -1.2);
  const tirets = tex(32, 128, (g) => { g.clearRect(0, 0, 32, 128); g.fillStyle = "#D9D9D6"; g.fillRect(8, 0, 16, 64); });
  const trait = (x, z, w, d, n, t = tirets) => { const m = t.clone(); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(1, n); if (w > d) { m.rotation = Math.PI / 2; m.center.set(0.5, 0.5); } m.needsUpdate = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: m, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.012, z); p.receiveShadow = true; scene.add(p); };
  for (let k = 0; k <= COLONNES; k++) trait(axeX(k), 0, 0.3, RANGS * PZ, (RANGS * PZ) / 3);
  for (let j = 0; j <= RANGS; j++) trait(0, axeZ(j), COLONNES * PX, 0.3, (COLONNES * PX) / 3);
  for (let k = 0; k <= COLONNES; k++) for (let j = 0; j <= RANGS; j++) { const c = boite(ROUTE, 0.02, ROUTE, asphalte, axeX(k), 0.008, axeZ(j)); c.castShadow = false; scene.add(c); } // carrefours sans tirets
  const zebre = tex(128, 32, (g) => { g.clearRect(0, 0, 128, 32); g.fillStyle = "#E4E4E0"; for (let i = 0; i < 7; i++) g.fillRect(4 + i * 18, 0, 10, 32); }), zebreV = tex(32, 128, (g) => { g.clearRect(0, 0, 32, 128); g.fillStyle = "#E4E4E0"; for (let i = 0; i < 7; i++) g.fillRect(0, 4 + i * 18, 32, 10); });
  const passage = (x, z, vertical) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(vertical ? 2.6 : ROUTE - 0.3, vertical ? ROUTE - 0.3 : 2.6), new THREE.MeshStandardMaterial({ map: vertical ? zebreV : zebre, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4 })); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.02, z); p.receiveShadow = true; scene.add(p); };

  // ---------- Terrains, trottoirs, graphe des piétons ----------
  const lots = new Map(), noeuds = new Map(), liens = new Map(), clic = [];
  const N = (id, v) => { noeuds.set(id, v); liens.set(id, []); }, lier = (a, b, cross) => { const d = noeuds.get(a).distanceTo(noeuds.get(b)); liens.get(a).push({ vers: b, d, cross }); liens.get(b).push({ vers: a, d, cross }); };
  const trottoir = M("#2A2A31"), bordure = M("#C9C9C6");
  for (let c = 0; c < COLONNES; c++) for (let r = 0; r < RANGS; r++) {
    const t = [c, r], g = new THREE.Group(), L = { id: cle(t), terrain: t, centre: centreTerrain(t), g, clic, spots: [], pause: [], viaZ: 3.9 };
    g.position.copy(L.centre); scene.add(g); lots.set(L.id, L);
    const b = dalle(20.16, 16.16, 0.14, 1.3, bordure, 0.14), s = dalle(20, 16, 0.16, 1.2, trottoir, 0.15); s.userData.lot = L; g.add(b, s); clic.push(s);
    for (const [n, x, z] of [["NO", -9.25, -7.45], ["NE", 9.25, -7.45], ["SO", -9.25, 7.0], ["SE", 9.25, 7.0], ["P", 0, 7.0]]) N(L.id + n, L.centre.clone().add(new THREE.Vector3(x, 0.15, z)));
    lier(L.id + "NO", L.id + "NE"); lier(L.id + "NE", L.id + "SE"); lier(L.id + "SE", L.id + "P"); lier(L.id + "P", L.id + "SO"); lier(L.id + "SO", L.id + "NO");
    B.lampadaire(g, -9.8, 4.6, -Math.PI / 2); B.lampadaire(g, 9.8, -4.6, Math.PI / 2);
  }
  for (const L of lots.values()) { const [c, r] = L.terrain, e = lots.get(cle([c + 1, r])), s = lots.get(cle([c, r + 1]));
    if (e) { lier(L.id + "NE", e.id + "NO", true); lier(L.id + "SE", e.id + "SO", true); passage(L.centre.x + PX / 2, L.centre.z - 7.45, false); passage(L.centre.x + PX / 2, L.centre.z + 7.0, false); }
    if (s) { lier(L.id + "SO", s.id + "NO", true); lier(L.id + "SE", s.id + "NE", true); passage(L.centre.x - 9.25, L.centre.z + PZ / 2, true); passage(L.centre.x + 9.25, L.centre.z + PZ / 2, true); } }
  /** plus court chemin à pied entre deux portes : liste de points, avec « cross » quand on traverse une rue */
  function route(a, b) {
    const dep = a + "P", arr = b + "P", dist = new Map([[dep, 0]]), prec = new Map(), vus = new Set();
    for (;;) { let u = null, m = Infinity; for (const [k, d] of dist) if (!vus.has(k) && d < m) { m = d; u = k; } if (u == null || u === arr) break; vus.add(u); for (const l of liens.get(u)) { const d = m + l.d + (l.cross ? 2 : 0); if (d < (dist.get(l.vers) ?? Infinity)) { dist.set(l.vers, d); prec.set(l.vers, { de: u, cross: l.cross }); } } }
    const ch = []; for (let k = arr; k; k = prec.get(k)?.de) ch.unshift({ v: noeuds.get(k).clone(), cross: !!prec.get(k)?.cross }); return ch;
  }

  // ---------- Bâtiments ----------
  const nbAgents = (p) => AGENTS.filter((a) => a.pole === p.id).length, sous = (p) => (p.cafe ? "pause" : `${nbAgents(p)} agent${nbAgents(p) > 1 ? "s" : ""}`);
  const C = lots.get(cle(CERVEAU)); C.cerveau = true; C.nom = "Cerveau"; const cerveau = B.batirCerveau(C, ctx, NOTES.length);
  for (const p of POLES) { const L = lots.get(cle(p.terrain)); L.pole = p; p.lot = L;
    if (p.vide) B.batirChantier(L, ctx); else ({ prospection: B.batirProspection, identite: B.batirIdentite, direction: B.batirDirection, cafe: B.batirCafe })[p.id]?.(L, p, ctx, sous(p)); }
  for (const d of DECOR) { const L = lots.get(cle(d.terrain)); if (d.genre === "parc") B.batirParc(L); else B.batirParking(L, ctx, voiture); }
  // arbres d'alignement le long des trottoirs des terrains bâtis
  for (const L of lots.values()) if (L.pole || L.cerveau) for (const x of [-8, -4.6, 4.6, 8]) B.arbre(L.g, x, 7.62, 0.62);

  // ---------- Circulation : des boucles à sens unique sur la voie de droite ----------
  const VOIE = 1.45, autos = [];
  function boucle(k0, k1, j0, j1) { const x0 = axeX(k0) + VOIE, x1 = axeX(k1) - VOIE, z0 = axeZ(j0) + VOIE, z1 = axeZ(j1) - VOIE, coins = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], pts = [], R = 2.2;
    coins.forEach(([x, z], i) => { const [px, pz] = coins[(i + 3) % 4], [nx, nz] = coins[(i + 1) % 4], a = new THREE.Vector2(x - px, z - pz).normalize(), b = new THREE.Vector2(nx - x, nz - z).normalize(); for (let s = 0; s <= 6; s++) { const u = s / 6, A = new THREE.Vector2(x - a.x * R, z - a.y * R), Cc = new THREE.Vector2(x + b.x * R, z + b.y * R), P = new THREE.Vector2(x, z); pts.push(new THREE.Vector3((1 - u) * (1 - u) * A.x + 2 * u * (1 - u) * P.x + u * u * Cc.x, 0.02, (1 - u) * (1 - u) * A.y + 2 * u * (1 - u) * P.y + u * u * Cc.y)); } });
    const cum = [0]; for (let i = 0; i < pts.length; i++) cum.push(cum[i] + pts[i].distanceTo(pts[(i + 1) % pts.length])); return { pts, cum, total: cum.at(-1) }; }
  const couleurs = ["#8B6CFF", "#FF7A45", "#3DDC97", "#F4F4F2", "#3DA9FC", "#FF5C7A", "#F4F4F2", "#8B6CFF", "#3DDC97"];
  [[0, COLONNES, 0, RANGS, 4], [CERVEAU[0], CERVEAU[0] + 1, CERVEAU[1], CERVEAU[1] + 1, 1], [1, COLONNES - 1, 0, RANGS, 2], [0, COLONNES, 1, RANGS - 1, 2]].forEach(([k0, k1, j0, j1, n], bi) => { const b = boucle(k0, k1, j0, j1); for (let i = 0; i < n; i++) { const v = voiture(couleurs[autos.length % couleurs.length]); scene.add(v); autos.push({ v, b, bi, s: (b.total * i) / n + bi * 9, vit: 0, idx: autos.length, pos: new THREE.Vector3(), dir: new THREE.Vector3(1, 0, 0) }); } });
  const placer = (a) => { const { pts, cum, total } = a.b; a.s = ((a.s % total) + total) % total; let i = 0; while (cum[i + 1] < a.s) i++; const p = pts[i], q = pts[(i + 1) % pts.length], u = (a.s - cum[i]) / (cum[i + 1] - cum[i] || 1); a.pos.lerpVectors(p, q, u); a.dir.subVectors(q, p).normalize(); };
  autos.forEach(placer);
  /** fait avancer les voitures ; elles freinent pour un piéton qui traverse ou une voiture devant */
  function circuler(dt, pietons) {
    for (const a of autos) {
      let stop = false; const dx = a.dir.x, dz = a.dir.z;
      for (const p of pietons) { const rx = p.obj.position.x - a.pos.x, rz = p.obj.position.z - a.pos.z, f = rx * dx + rz * dz, l = Math.abs(rx * dz - rz * dx); if (f > 0.5 && ((p.traverse && f < 11 && l < 4.6) || (f < 6 && l < 1.5))) { stop = true; break; } }
      if (!stop) for (const o of autos) { if (o === a) continue; const rx = o.pos.x - a.pos.x, rz = o.pos.z - a.pos.z, f = rx * dx + rz * dz, l = Math.abs(rx * dz - rz * dx); if (f > 0.5 && f < 8.5 && l < 1.9 && (o.bi === a.bi || o.idx < a.idx || o.dir.dot(a.dir) > 0.7)) { stop = true; break; } }
      a.vit += ((stop ? 0 : 7.5) - a.vit) * Math.min(1, dt * (stop ? 7 : 1.6)); if (a.vit < 0.05 && stop) a.vit = 0;
      a.s += a.vit * dt; placer(a); a.v.position.copy(a.pos); const cap = Math.atan2(-a.dir.z, a.dir.x); a.v.rotation.y += ((((cap - a.v.rotation.y) % 6.283) + 9.425) % 6.283 - Math.PI) * Math.min(1, dt * 8); for (const r of a.v.roues) r.rotation.z -= (a.vit * dt) / 0.34;
    }
  }
  /** une voiture en mouvement arrive-t-elle près de ce point ? (le piéton attend au bord du trottoir) */
  const danger = (v) => autos.some((a) => a.vit > 1.2 && a.pos.distanceTo(v) < 9 && (v.x - a.pos.x) * a.dir.x + (v.z - a.pos.z) * a.dir.z > -1);
  return { lots, route, circuler, danger, clic, cerveau, C, W, D };
}
