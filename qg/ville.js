// QG adsmove · la ville : une île aux bords irréguliers qui flotte. Le cerveau au centre, les pôles serrés tout autour (quelques pas
// entre deux portes), les terrains à bâtir un peu plus loin. Les ruelles sont piétonnes ; une seule route fait le tour de l'île.
import { THREE, M, plat, lum, boite, cyl, dalle, profil, tex, image, photo, logoTexture, alea } from "./kit.js";
import * as B from "./batiments.js?v=20261204f";
import { DECOR } from "./donnees.js";

const cle = (t) => t.join(",");
export const centreTerrain = ([x, z]) => new THREE.Vector3(x, 0, z);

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

export async function construire(scene, { POLES, AGENTS, NOTES }) {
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

  // ---------- L'île : un rond irrégulier ----------
  const TAU = Math.PI * 2, Rf = (a) => 87 + 5 * Math.sin(3 * a + 0.6) + 2.5 * Math.sin(5 * a + 2), pol = (a, r) => [Math.sin(a) * r, Math.cos(a) * r], R = 78;
  const grain = (c, n) => new THREE.MeshStandardMaterial({ roughness: 0.92, map: tex(256, 256, (g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } }, [n, n]) });
  const ile = (k, h, mat, y) => { const f = new THREE.Shape(); for (let i = 0; i < 200; i++) { const a = (i / 200) * TAU, [x, z] = pol(a, Rf(a) * k); i ? f.lineTo(x, z) : f.moveTo(x, z); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: h, bevelEnabled: false, curveSegments: 1 }).rotateX(Math.PI / 2), mat); m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
  ile(1, 1.2, grain("#1D1D22", 0.11), 0); ile(1.004, 0.3, M("#D9D9D6"), -0.05);
  [["#26262C", 0.97, 2.4], ["#1E1E23", 0.86, 3], ["#17171B", 0.66, 3.6], ["#101013", 0.38, 4.4]].reduce((y, [c, k, h]) => { ile(k, h, plat(c), y); return y - h; }, -1.2);
  // bandes au sol qui suivent le bord de l'île (route, bordures, lignes)
  let rang = 0; const bande = (d0, d1, mat) => { const n = 260, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; for (const d of [d0, d1]) { const [x, z] = pol(a, Rf(a) - d); pos.push(x, 0, z); uv.push(x / 7, z / 7); } if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); m.position.y = 0.02 + ++rang * 0.012; m.receiveShadow = true; scene.add(m); };
  const clair = () => M("#D9D9D6", { roughness: 0.8 }), AXE = 6;
  bande(AXE - 3.4, AXE + 3.4, M("#C9C9C6")); bande(AXE - 3, AXE + 3, grain("#111114", 1)); bande(AXE - 2.8, AXE - 2.66, clair()); bande(AXE + 2.66, AXE + 2.8, clair());
  { const n = 130, mat = clair(); for (let k = 0; k < n; k++) { const a = (k / n) * TAU, [x, z] = pol(a, Rf(a) - AXE), [x2, z2] = pol(a + 0.01, Rf(a + 0.01) - AXE), t = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.7), mat); t.rotation.set(-Math.PI / 2, Math.atan2(x2 - x, z2 - z), 0, "YXZ"); t.position.set(x, 0.1, z); t.receiveShadow = true; scene.add(t); } }
  const lien = (a, b, c, w, i) => { const d = b.clone().sub(a), l = d.length(), m = boite(w, 0.02, l, lum(c, i), (a.x + b.x) / 2, 0.03, (a.z + b.z) / 2); m.rotation.y = Math.atan2(d.x, d.z); m.castShadow = false; scene.add(m); };

  // ---------- Terrains et chemins des piétons ----------
  const lots = new Map(), noeuds = new Map(), liens = new Map(), clic = [];
  const N = (id, v) => { noeuds.set(id, v); liens.set(id, []); }, lier = (a, b) => { const d = noeuds.get(a).distanceTo(noeuds.get(b)); liens.get(a).push({ vers: b, d }); liens.get(b).push({ vers: a, d }); };
  const trottoir = M("#2A2A31"), bordure = M("#C9C9C6"), places = [[0, 0], ...POLES.map((p) => p.terrain), ...DECOR.map((d) => d.terrain)], dehors = [];
  for (const t of places) {
    const g = new THREE.Group(), L = { id: cle(t), terrain: t, centre: centreTerrain(t), g, clic, spots: [], pause: [], viaZ: 3.9 };
    g.position.copy(L.centre); scene.add(g); lots.set(L.id, L);
    const b = dalle(20.16, 16.16, 0.14, 1.3, bordure, 0.14), s = dalle(20, 16, 0.16, 1.2, trottoir, 0.15); s.userData.lot = L; g.add(b, s); clic.push(s);
    N(L.id + "P", L.centre.clone().add(new THREE.Vector3(0, 0.15, 7.0)));
    for (const [n, x, z] of [["NO", -11.3, -9.3], ["NE", 11.3, -9.3], ["SO", -11.3, 9.3], ["SE", 11.3, 9.3], ["S", 0, 9.3]]) { N(L.id + n, L.centre.clone().add(new THREE.Vector3(x, 0.02, z))); dehors.push(L.id + n); }
    lier(L.id + "P", L.id + "S");
    B.lampadaire(g, -9.8, 4.6, -Math.PI / 2); B.lampadaire(g, 9.8, -4.6, Math.PI / 2);
  }
  // deux points se voient si le trait qui les relie ne coupe aucun terrain : les agents contournent les bâtiments par les ruelles
  const coupe = (p, q) => { for (const L of lots.values()) { let t0 = 0, t1 = 1, ok = true; for (const [o, d, h] of [[p.x - L.centre.x, q.x - p.x, 10.4], [p.z - L.centre.z, q.z - p.z, 8.4]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(o) >= h) { ok = false; break; } continue; } let u = (-h - o) / d, v = (h - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) { ok = false; break; } } if (ok) return true; } return false; };
  for (let i = 0; i < dehors.length; i++) for (let j = i + 1; j < dehors.length; j++) { const p = noeuds.get(dehors[i]), q = noeuds.get(dehors[j]); if (p.distanceTo(q) < 48 && !coupe(p, q)) lier(dehors[i], dehors[j]); }
  /** plus court chemin à pied entre deux portes */
  function route(a, b) {
    const dep = a + "P", arr = b + "P", dist = new Map([[dep, 0]]), prec = new Map(), vus = new Set();
    for (;;) { let u = null, m = Infinity; for (const [k, d] of dist) if (!vus.has(k) && d < m) { m = d; u = k; } if (u == null || u === arr) break; vus.add(u); for (const l of liens.get(u)) { const d = m + l.d; if (d < (dist.get(l.vers) ?? Infinity)) { dist.set(l.vers, d); prec.set(l.vers, u); } } }
    const ch = []; for (let k = arr; k; k = prec.get(k)) ch.unshift({ v: noeuds.get(k).clone(), cross: false }); return ch;
  }

  // ---------- Bâtiments ----------
  const nbAgents = (p) => AGENTS.filter((a) => a.pole === p.id).length, sous = (p) => (p.cafe ? "pause" : `${nbAgents(p)} agent${nbAgents(p) > 1 ? "s" : ""}`);
  const C = lots.get("0,0"); C.cerveau = true; C.nom = "Cerveau"; const cerveau = B.batirCerveau(C, ctx, NOTES.length);
  for (const p of POLES) { const L = lots.get(cle(p.terrain)); L.pole = p; p.lot = L;
    if (p.vide) B.batirChantier(L, ctx); else { ({ prospection: B.batirProspection, suivi: B.batirProspection, technique: B.batirDirection, identite: B.batirIdentite, direction: B.batirDirection, cafe: B.batirCafe })[p.id]?.(L, p, ctx, sous(p), nbAgents(p)); for (const x of [-8, -4.6, 4.6, 8]) B.arbre(L.g, x, 7.62, 0.62); lien(L.centre.clone().setY(0).normalize().multiplyScalar(9), L.centre, p.couleur, 0.3, 0.45); } }
  for (const d of DECOR) { const L = lots.get(cle(d.terrain)); if (d.genre === "parc") B.batirParc(L); else B.batirParking(L, ctx, voiture); }
  // arbres semés dans les espaces vides, loin des ruelles
  { const g = new THREE.Group(); scene.add(g); let n = 0; for (let k = 0; k < 900 && n < 75; k++) { const a = alea() * TAU, r = Math.sqrt(alea()) * (Rf(a) - AXE - 5), [x, z] = pol(a, r); if ([...lots.values()].some((L) => Math.abs(x - L.centre.x) < 15 && Math.abs(z - L.centre.z) < 13)) continue; B.arbre(g, x, z, 0.8 + alea() * 0.5); n++; } }

  // ---------- Circulation : trois voitures habillées sur la route qui fait le tour, rien d'autre ----------
  const autos = [], pts = []; for (let k = 0; k < 220; k++) { const a = (k / 220) * TAU, [x, z] = pol(a, Rf(a) - AXE - 1.45); pts.push(new THREE.Vector3(x, 0.07, z)); }
  const cum = [0]; for (let i = 0; i < pts.length; i++) cum.push(cum[i] + pts[i].distanceTo(pts[(i + 1) % pts.length])); const b = { pts, cum, total: cum.at(-1) };
  ["#8B6CFF", "#FF7A45", "#3DDC97"].forEach((c, i) => { const v = voiture(c); scene.add(v); autos.push({ v, b, s: (b.total * i) / 3 + i * 23, vit: 5.5, pos: new THREE.Vector3(), dir: new THREE.Vector3(1, 0, 0) }); });
  const placer = (a) => { const { pts, cum, total } = a.b; a.s = ((a.s % total) + total) % total; let i = 0; while (cum[i + 1] < a.s) i++; const p = pts[i], q = pts[(i + 1) % pts.length], u = (a.s - cum[i]) / (cum[i + 1] - cum[i] || 1); a.pos.lerpVectors(p, q, u); a.dir.subVectors(q, p).normalize(); };
  function circuler(dt) { for (const a of autos) { a.s += a.vit * dt; placer(a); a.v.position.copy(a.pos); a.v.rotation.y = Math.atan2(-a.dir.z, a.dir.x); for (const r of a.v.roues) r.rotation.z -= (a.vit * dt) / 0.34; } }
  const danger = () => false; // les piétons ne croisent jamais la route
  return { lots, route, circuler, danger, clic, cerveau, C, R };
}
