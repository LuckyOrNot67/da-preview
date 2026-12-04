// QG adsmove · mobilier et bâtiments des pôles. Chaque bâtiment est ouvert sur le dessus pour voir les agents travailler.
// Repère d'un terrain : x de -10 à 10, z de -8 (fond) à 8 (rue). L'intérieur va de x ±8,3 et de z -6,6 à 5. L'entrée est au milieu de la façade.
import { THREE, M, plat, lum, verre, boite, cyl, boule, sphere, cone, dalle, tex, image, enseigne, etiquette, alea, sombre } from "./kit.js";

const NOIR = "#0B0B0D", BLANC = "#F4F4F2", GRIS = "#A2A2A8", ANTHRA = "#22222A", BOIS = "#B08A62";
const poser = (g, o, x, y, z, rot = 0) => { o.position.set(x, y, z); o.rotation.y = rot; g.add(o); return o; };

// ---------- Mobilier ----------
export function chaise(g, x, z, rot = 0, c = ANTHRA) { const k = new THREE.Group(); k.add(cyl(0.24, 0.24, 0.07, M(c), 0, 0.45, 0, 14), cyl(0.025, 0.025, 0.36, M("#55555C"), 0, 0.25, 0, 6), boite(0.44, 0.42, 0.05, M(c), 0, 0.75, -0.24)); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; k.add(boite(0.05, 0.03, 0.3, M("#55555C"), Math.sin(a) * 0.14, 0.06, Math.cos(a) * 0.14).rotateY(a)); } return poser(g, k, x, 0, z, rot); }
export function poste(g, x, z, ctx, accent, double) {
  g.add(boite(1.6, 0.04, 0.78, M(BLANC), x, 0.74, z), boite(0.05, 0.72, 0.7, M(ANTHRA), x - 0.75, 0.36, z), boite(0.05, 0.72, 0.7, M(ANTHRA), x + 0.75, 0.36, z), boite(0.4, 0.5, 0.6, M("#D9D9D6"), x + 0.5, 0.3, z));
  const ecran = (dx, r) => { const e = new THREE.Group(); e.add(boite(0.62, 0.38, 0.03, M(NOIR)), boite(0.05, 0.2, 0.05, M(ANTHRA), 0, -0.26, -0.02), boite(0.24, 0.015, 0.16, M(ANTHRA), 0, -0.36, -0.02)); const im = image(ctx.ecrans[Math.floor(alea() * ctx.ecrans.length)], 0.58, 0.34, 0.55); im.position.z = 0.017; e.add(im); poser(g, e, x + dx, 1.13, z - 0.2, r); };
  if (double) { ecran(-0.33, 0.22); ecran(0.33, -0.22); } else ecran(0, 0);
  g.add(boite(0.44, 0.015, 0.15, M("#D9D9D6"), x - 0.05, 0.77, z + 0.14), boite(0.07, 0.02, 0.11, M("#D9D9D6"), x + 0.34, 0.77, z + 0.16), cyl(0.04, 0.035, 0.09, M(accent), x - 0.55, 0.805, z + 0.1, 10));
  if (alea() < 0.5) g.add(boite(0.22, 0.012, 0.3, M(BLANC), x + 0.55, 0.767, z + 0.1), boite(0.2, 0.03, 0.14, M(accent), x - 0.55, 0.775, z - 0.2));
  chaise(g, x, z + 0.72, Math.PI);
  return { x, z: z + 0.7, rot: Math.PI, mode: "tape" };
}
/** n bureaux rangés en grille, sans jamais se marcher dessus : ordre de remplissage = ligne par ligne depuis le coin haut-gauche (manager, bras droit, puis employés).
 *  r = zone { x0, x1, z0, z1, cols } ; au besoin on ajoute des colonnes puis on resserre les lignes. Renvoie les places et l'emprise (pour le tapis). */
export function bureaux(g, n, ctx, accent, double, r) {
  n = Math.max(1, n); const larg = 2.0, prof = 2.0, colsMax = Math.max(r.cols, Math.floor((r.x1 - r.x0) / larg) + 1), rowsMax = Math.floor((r.z1 - r.z0) / prof) + 1;
  let cols = r.cols; while (cols < colsMax && Math.ceil(n / cols) > rowsMax) cols++;
  const rows = Math.ceil(n / cols), dx = cols > 1 ? Math.min(r.dx ?? 3.1, (r.x1 - r.x0) / (cols - 1)) : 0, dz = rows > 1 ? Math.max(1.8, Math.min(r.dz ?? 3.1, (r.z1 - r.z0) / (rows - 1))) : 0, spots = [];
  for (let i = 0; i < n; i++) spots.push(poste(g, r.x0 + (i % cols) * dx, r.z0 + Math.floor(i / cols) * dz, ctx, accent, double));
  const c = Math.min(n, cols); return { spots, cx: r.x0 + ((c - 1) * dx) / 2, cz: r.z0 + ((rows - 1) * dz) / 2 + 0.5, w: (c - 1) * dx + 3.2, d: (rows - 1) * dz + 3.2, rows };
}
export function plante(g, x, z, h = 1.2) { g.add(cyl(0.2, 0.15, 0.36, M(BLANC), x, 0.18, z, 12)); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + alea(), f = cone(0.09, h * (0.6 + alea() * 0.4), plat(i % 2 ? "#2F5A44" : "#3C6E55"), x + Math.sin(a) * 0.1, 0.36 + h * 0.35, z + Math.cos(a) * 0.1, 5); f.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); g.add(f); } }
export function canape(g, x, z, rot, w = 2.2, c = ANTHRA) { const k = new THREE.Group(); k.add(boite(w, 0.3, 0.85, M(c), 0, 0.27, 0), boite(w, 0.5, 0.2, M(c), 0, 0.6, -0.33), boite(0.2, 0.42, 0.85, M(c), -w / 2 + 0.1, 0.5, 0), boite(0.2, 0.42, 0.85, M(c), w / 2 - 0.1, 0.5, 0), boite(w - 0.5, 0.12, 0.6, M(sombre(c, -0.2) === c ? c : "#3A3A44"), 0, 0.46, 0.06), boite(0.4, 0.3, 0.12, M(BLANC), -w / 4, 0.62, -0.18)); return poser(g, k, x, 0, z, rot); }
export const tableBasse = (g, x, z, r = 0.45) => g.add(cyl(r, r, 0.04, M(BLANC), x, 0.4, z, 20), cyl(0.04, 0.04, 0.38, M(ANTHRA), x, 0.2, z, 8), cyl(r * 0.6, r * 0.6, 0.02, M(ANTHRA), x, 0.01, z, 14), boite(0.24, 0.02, 0.17, M(GRIS), x + 0.1, 0.43, z));
export function etagere(g, x, z, rot, w = 1.6, h = 2) { const k = new THREE.Group(), n = Math.floor((h - 0.1) / 0.46), cadre = M(ANTHRA);
  k.add(boite(w, h, 0.03, M("#15151A"), 0, h / 2, -0.15), boite(0.04, h, 0.32, cadre, -w / 2 + 0.02, h / 2, 0), boite(0.04, h, 0.32, cadre, w / 2 - 0.02, h / 2, 0), boite(w, 0.04, 0.32, cadre, 0, h - 0.02, 0));
  for (let r = 0; r < n; r++) { const y = 0.06 + r * 0.46; k.add(boite(w - 0.06, 0.035, 0.3, cadre, 0, y, 0)); let px = -w / 2 + 0.08;
    while (px < w / 2 - 0.16) { const lw = 0.045 + alea() * 0.05, lh = 0.24 + alea() * 0.13; if (alea() < 0.82) k.add(boite(lw, lh, 0.2, M([BLANC, GRIS, "#55555C", "#D9D9D6", "#3A3A44"][Math.floor(alea() * 5)]), px + lw / 2, y + 0.018 + lh / 2, 0.02)); px += lw + 0.014; } }
  return poser(g, k, x, 0.22, z, rot); }
const ctx0 = { accent: GRIS };
export const tapis = (g, x, z, w, d, c) => { const m = dalle(w, d, 0.02, 0.2, M(c), 0.235); m.position.x = x; m.position.z = z; m.castShadow = false; g.add(m); };
export function suspension(g, x, z, h = 3.3, c = NOIR) { g.add(cyl(0.008, 0.008, h - 2.35, M(NOIR), x, (h + 2.35) / 2, z, 4), cone(0.22, 0.2, M(c), x, 2.3, z, 16)); const b = sphere(0.07, lum("#FFE9C4", 0.9), x, 2.2, z); b.castShadow = false; g.add(b); }
export function tableau(g, x, z, rot, w, h, t, y = 1.6) { const k = new THREE.Group(); k.add(boite(w + 0.08, h + 0.08, 0.04, M(ANTHRA))); const im = image(t, w, h); im.position.z = 0.025; k.add(im); return poser(g, k, x, y, z, rot); }
export function ecranMural(g, x, z, rot, w, h, t, y = 1.7) { const k = new THREE.Group(); k.add(boite(w + 0.06, h + 0.06, 0.06, M(NOIR))); const im = image(t, w, h, 0.5); im.position.z = 0.035; k.add(im); return poser(g, k, x, y, z, rot); }
const cloison = (g, x, z, w, d, h = 2.3, mat = M(BLANC)) => g.add(boite(w, h, d, mat, x, 0.2 + h / 2, z));
/** bloc toilettes : deux cabines, un lavabo, un miroir. (x, z) = coin au fond à gauche ; ouvre vers l'avant (+z). */
export function toilettes(g, x, z, ctx) {
  const W = 3.1, D = 2.5, k = new THREE.Group(); k.position.set(x, 0, z); g.add(k);
  k.add(dalle(W, D, 0.03, 0.05, ctx.carrelage, 0.245).translateX(W / 2).translateY(-D / 2)); // sol carrelé
  cloison(k, W / 2, D, W, 0.08, 2.3); cloison(k, 0, D / 2, 0.08, D, 2.3); cloison(k, 1.05, 0.75, 0.06, 1.5, 2.0, M("#D9D9D6")); cloison(k, 2.1, D / 2, 0.06, D, 2.3);
  for (const cx of [0.52, 1.58]) { k.add(boite(0.36, 0.38, 0.5, M(BLANC), cx, 0.4, 0.35), cyl(0.2, 0.17, 0.06, M(BLANC), cx, 0.61, 0.42, 14), boite(0.4, 0.5, 0.16, M(BLANC), cx, 0.72, 0.1), boite(0.1, 0.1, 0.1, M("#D9D9D6"), cx + 0.36, 0.95, 0.5)); const p = boite(0.82, 1.9, 0.04, M(ANTHRA), cx + 0.1, 1.2, 1.52); p.rotation.y = cx < 1 ? 0.5 : 0; k.add(p, sphere(0.03, M(GRIS), cx + 0.42, 1.2, 1.56)); }
  k.add(boite(0.85, 0.12, 0.5, M(BLANC), 2.6, 0.95, 0.4), cyl(0.16, 0.12, 0.1, M("#D9D9D6"), 2.6, 0.99, 0.4, 14), cyl(0.012, 0.012, 0.2, M(GRIS), 2.6, 1.1, 0.2, 6), boite(0.7, 0.9, 0.03, M("#9FB4C8", { roughness: 0.1, metalness: 0.6 }), 2.6, 1.7, 0.07), boite(0.16, 0.24, 0.12, M(BLANC), 2.95, 1.35, 0.5), cyl(0.14, 0.12, 0.4, M(ANTHRA), 2.9, 0.42, 2.1, 10));
  const s = image(ctx.wc, 0.42, 0.42); s.position.set(1.05, 2.05, D + 0.045); k.add(boite(0.48, 0.48, 0.02, M(NOIR), 1.05, 2.05, D + 0.04), s);
}
/** kitchenette le long d'un mur : plan de travail, évier, machine à café, micro-ondes, frigo. Longueur 3,2 m, face vers +z. */
export function kitchenette(g, x, z, rot, accent) {
  const k = new THREE.Group(); k.add(boite(2.4, 0.86, 0.6, M(ANTHRA), -0.4, 0.63, 0), boite(2.44, 0.04, 0.64, M(BLANC), -0.4, 1.08, 0), boite(0.5, 0.02, 0.36, M("#9FA6B0", { metalness: 0.7, roughness: 0.3 }), -1.1, 1.1, 0.02), cyl(0.012, 0.012, 0.24, M(GRIS), -1.1, 1.2, -0.2, 6),
    boite(0.3, 0.38, 0.36, M(NOIR), -0.35, 1.29, -0.05), boite(0.22, 0.03, 0.2, lum(accent, 0.5), -0.35, 1.2, 0.14), cyl(0.035, 0.03, 0.08, M(BLANC), -0.35, 1.14, 0.12, 8), boite(0.5, 0.3, 0.36, M("#D9D9D6"), 0.3, 1.25, -0.05), boite(0.3, 0.2, 0.01, M(NOIR), 0.24, 1.25, 0.135),
    boite(0.7, 1.9, 0.66, M("#D9D9D6"), 1.25, 1.15, 0), boite(0.03, 0.5, 0.03, M(GRIS), 0.98, 1.4, 0.35), boite(2.4, 0.5, 0.32, M(ANTHRA), -0.4, 2.0, -0.14));
  for (let i = 0; i < 4; i++) k.add(cyl(0.035, 0.03, 0.09, M(i % 2 ? BLANC : accent), -1.4 + i * 0.12, 1.145, 0.2, 8));
  return poser(g, k, x, 0, z, rot);
}
/** salle de réunion vitrée (w × d), table, chaises, écran. Centre en (x, z). Renvoie les places assises. */
export function salleReunion(g, x, z, w, d, ctx, accent, places = 4) {
  const k = new THREE.Group(); k.position.set(x, 0, z); g.add(k);
  for (const [bw, bd, bx, bz] of [[w, 0.05, 0, -d / 2], [0.05, d, -w / 2, 0], [0.05, d, w / 2, 0]]) { const v = boite(bw, 2.2, bd, verre, bx, 1.3, bz); v.castShadow = false; k.add(v, boite(bw + 0.04, 0.06, bd + 0.04, M(NOIR), bx, 2.42, bz), boite(bw + 0.04, 0.06, bd + 0.04, M(NOIR), bx, 0.23, bz)); }
  for (const [px, pz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) k.add(boite(0.07, 2.25, 0.07, M(NOIR), px, 1.32, pz));
  tapis(k, 0, 0, w - 0.5, d - 0.5, sombre(accent, 0.55));
  k.add(boite(w - 1.6, 0.05, 1.0, M(BLANC), 0, 0.74, 0), boite(0.08, 0.7, 0.6, M(ANTHRA), -w / 2 + 1.3, 0.37, 0), boite(0.08, 0.7, 0.6, M(ANTHRA), w / 2 - 1.3, 0.37, 0));
  ecranMural(k, 0, -d / 2 + 0.08, 0, 1.5, 0.85, ctx.ecrans[1], 1.55);
  const s = []; for (let i = 0; i < places / 2; i++) { const px = -(places / 4 - 0.5) * 0.9 + i * 0.9; chaise(k, px, 0.85, Math.PI); chaise(k, px, -0.85, 0); s.push({ x: x + px, z: z + 0.83, rot: Math.PI, mode: "assis" }); }
  return s;
}
export function banc(g, x, z, rot) { const k = new THREE.Group(); k.add(boite(1.7, 0.06, 0.45, M(BOIS), 0, 0.45, 0), boite(1.7, 0.4, 0.05, M(BOIS), 0, 0.72, -0.2), boite(0.06, 0.45, 0.4, M(ANTHRA), -0.7, 0.22, 0), boite(0.06, 0.45, 0.4, M(ANTHRA), 0.7, 0.22, 0)); return poser(g, k, x, 0.15, z, rot); }
export function lampadaire(g, x, z, rot = 0) { const k = new THREE.Group(); k.add(cyl(0.06, 0.09, 5, M(ANTHRA), 0, 2.5, 0, 8), boite(0.08, 0.08, 1.3, M(ANTHRA), 0, 4.95, 0.6), boite(0.22, 0.06, 0.5, M(ANTHRA), 0, 4.93, 1.15)); const l = boite(0.16, 0.03, 0.4, lum("#FFE9C4", 1.0), 0, 4.89, 1.15); l.castShadow = false; k.add(l); return poser(g, k, x, 0.15, z, rot); }
export function arbre(g, x, z, k = 1) { const a = new THREE.Group(), v = ["#2F5A44", "#3C6E55", "#27503C"][Math.floor(alea() * 3)]; a.add(cyl(0.1, 0.15, 1.9, M("#3B2C22"), 0, 0.95, 0, 8), boule(1.0, plat(v), 0, 2.6, 0), boule(0.72, plat("#3C6E55"), 0.5, 3.1, 0.2), boule(0.68, plat("#27503C"), -0.5, 3.0, -0.25), boule(0.6, plat(v), 0.1, 3.5, 0)); a.scale.setScalar(k * (0.85 + alea() * 0.35)); a.rotation.y = alea() * 6; a.position.set(x, 0.15, z); g.add(a); return a; }
export const jardiniere = (g, x, z) => { g.add(boite(1.3, 0.3, 1.3, M("#3A3A44"), x, 0.3, z), boite(1.15, 0.05, 1.15, M("#1E2A22"), x, 0.46, z)); arbre(g, x, z, 0.8).position.y = 0.4; };

// ---------- Coque d'un bâtiment : sol, murs, vitrages, poutres, suspensions, enseigne ----------
function coque(L, accent, nom, ctx, o = {}) {
  const g = L.g; ctx0.accent = accent;
  const sol = dalle(17, 12, 0.07, 0.15, o.sol || ctx.parquet, 0.22); sol.position.z = -0.8; sol.userData.lot = L; g.add(sol); L.clic.push(sol);
  const mur = M(BLANC), bas = 1.0;
  if (!o.sansFond) g.add(boite(17.2, 3.3, 0.2, mur, 0, 1.8, -6.8), boite(17.2, 0.1, 0.24, lum(accent, 0.45), 0, 3.5, -6.8));
  for (const s of [-1, 1]) { g.add(boite(0.2, 3.3, 5.2, mur, s * 8.5, 1.8, -4.2), boite(0.24, 0.1, 5.2, lum(accent, 0.45), s * 8.5, 3.5, -4.2), boite(0.2, bas, 6.8, mur, s * 8.5, 0.15 + bas / 2, 1.8), boite(0.24, 0.07, 6.84, M(NOIR), s * 8.5, 0.15 + bas + 0.03, 1.8)); const v = boite(0.05, 1.5, 6.8, verre, s * 8.5, 1.95, 1.8); v.castShadow = false; g.add(v, boite(0.1, 0.07, 6.84, M(NOIR), s * 8.5, 2.72, 1.8));
    g.add(boite(6.9, bas, 0.2, mur, s * 5.05, 0.15 + bas / 2, 5.2), boite(6.94, 0.07, 0.24, M(NOIR), s * 5.05, 0.15 + bas + 0.03, 5.2)); const f = boite(6.9, 1.5, 0.05, verre, s * 5.05, 1.95, 5.2); f.castShadow = false; g.add(f, boite(6.94, 0.07, 0.1, M(NOIR), s * 5.05, 2.72, 5.2), boite(0.12, 2.6, 0.24, M(NOIR), s * 1.6, 1.45, 5.2), boite(0.2, 2.6, 0.2, mur, s * 8.5, 1.45, 5.2)); }
  g.add(boite(3.3, 0.14, 0.3, M(NOIR), 0, 2.78, 5.2), boite(3.0, 0.02, 1.4, M(sombre(accent, 0.3)), 0, 0.165, 6.0)); // linteau, paillasson
  const e = image(enseigne(nom, accent), 3.0, 0.56, 0.5); e.position.set(0, 3.25, 5.36); g.add(boite(3.1, 0.66, 0.1, M(NOIR), 0, 3.25, 5.3), e);
  for (const z of [-5, -1.6, 1.8]) g.add(boite(17, 0.1, 0.1, M(NOIR), 0, 3.4, z));
  for (const [x, z] of o.lampes || [[-5.5, -1.6], [0, -1.6], [5.5, -1.6], [-5.5, 1.8], [0, 1.8], [5.5, 1.8], [-3, -5], [3, -5]]) suspension(g, x, z);
  const l = new THREE.PointLight("#FFE4C2", 14, 17, 1.6); l.position.set(0, 3, -1); g.add(l);
  // dehors : totem du pôle, banc, vélos, jardinières
  const t = new THREE.Group(); t.add(boite(0.7, 2.4, 0.18, M(NOIR), 0, 1.2, 0), boite(0.72, 0.08, 0.2, lum(accent, 0.6), 0, 2.44, 0)); const ti = image(tex(128, 420, (c, w, h) => { c.fillStyle = NOIR; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); c.fillStyle = BLANC; c.font = "800 62px 'Inter Tight', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(nom.toUpperCase(), 0, 4); c.restore(); }), 0.64, 2.1, 0.45); ti.position.set(0, 1.25, 0.095); t.add(ti); poser(g, t, -3.4, 0.15, 5.85);
  banc(g, 5.6, 5.75, 0); g.add(cyl(0.2, 0.17, 0.6, M(ANTHRA), 7.3, 0.45, 5.8, 12));
  for (let i = 0; i < 3; i++) { const v = new THREE.Group(); const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 18), M(NOIR)), r2 = r1.clone(); r1.position.set(-0.5, 0.33, 0); r2.position.set(0.5, 0.33, 0); v.add(r1, r2, boite(0.9, 0.04, 0.04, M(i === 1 ? accent : BLANC), 0, 0.6, 0), boite(0.04, 0.4, 0.04, M(ANTHRA), 0.42, 0.62, 0), boite(0.3, 0.04, 0.04, M(ANTHRA), 0.42, 0.82, 0), boite(0.2, 0.05, 0.1, M(NOIR), -0.3, 0.78, 0)); poser(g, v, -6.6 + i * 0.5, 0.15, 5.95, Math.PI / 2 + 0.1); }
  const et = etiquette([nom, o.sous], NOIR, 1.5, "#FFFFFF", accent); et.position.set(0, 6.2, -2); g.add(et);
  L.viaZ = 3.9; L.spots = []; L.pause = [];
  return g;
}

// ---------- Les pôles ----------
export function batirProspection(L, p, ctx, sous, nb = 6) {
  const g = coque(L, p.couleur, p.nom, ctx, { sous }), a = p.couleur;
  const bu = bureaux(g, nb, ctx, a, false, { x0: -6.7, x1: 0.8, z0: nb > 6 ? -4.3 : -3.6, z1: 1.9, cols: 3, dx: 3, dz: 3.1 }); L.spots.push(...bu.spots);
  tapis(g, Math.max(bu.cx, -3.7), bu.cz - 0.5, Math.max(8.6, bu.w), Math.max(5.4, bu.d), "#17171B");
  tableau(g, -5.6, -6.68, 0, 3.4, 1.5, ctx.kanban, 1.75); tableau(g, -1.3, -6.68, 0, 2.2, 1.5, ctx.carte, 1.75); ecranMural(g, 1.6, -6.66, 0, 1.6, 0.9, ctx.ecrans[2], 1.9);
  toilettes(g, 5.2, -6.7, ctx); kitchenette(g, 3.4, -6.35, 0, a);
  L.pause.push(...salleReunion(g, 5.6, -1.4, 4.6, 3.2, ctx, a, 4));
  canape(g, 5.6, 2.2, Math.PI, 2.4); tableBasse(g, 5.6, 1.2); plante(g, 7.7, 2.3, 1.5); plante(g, -7.8, 2.4, 1.3); etagere(g, -8.2, -1.6, Math.PI / 2, 2.2, 1.6);
  g.add(boite(0.5, 1.0, 0.5, M("#D9D9D6"), 2.4, 0.72, 1.6), boite(0.44, 0.1, 0.4, M(ANTHRA), 2.4, 1.27, 1.6), boite(0.3, 0.01, 0.2, M(BLANC), 2.4, 1.33, 1.75)); // imprimante
  g.add(boite(0.1, 0.34, 0.1, M("#C8362E"), 8.3, 1.2, 4.4), cyl(0.16, 0.16, 0.03, M(BLANC), -8.38, 2.6, 0.5, 20).rotateZ(Math.PI / 2)); // extincteur, horloge
}
export function batirIdentite(L, p, ctx, sous, nb = 4) {
  const g = coque(L, p.couleur, p.nom, ctx, { sous, sol: ctx.beton }), a = p.couleur;
  const bu = bureaux(g, nb, ctx, a, true, { x0: -6.6, x1: 0.2, z0: nb > 4 ? -4.1 : -3.4, z1: 1.9, cols: 2, dx: 3.2, dz: 3.1 }); L.spots.push(...bu.spots);
  tapis(g, Math.max(bu.cx, -5), bu.cz - 0.5, Math.max(6.6, bu.w), Math.max(5.6, bu.d), "#17171B");
  ecranMural(g, -5.0, -6.66, 0, 4.2, 1.3, ctx.logo, 1.9); // grand écran : le logo
  ["#0B0B0D", "#F4F4F2", "#A2A2A8"].forEach((c, i) => g.add(boite(0.5, 0.5, 0.03, M(c), -7.6 + i * 0.6, 0.85, -6.68), boite(0.54, 0.54, 0.02, M("#55555C"), -7.6 + i * 0.6, 0.85, -6.69)));
  ctx.photos.slice(0, 4).forEach((t, i) => t && tableau(g, -1.6 + (i % 2) * 1.5, -6.68, 0, 1.3, 0.85, t, 2.25 - Math.floor(i / 2) * 1.0)); // mur d'inspiration : les visuels du site
  // studio photo : fond blanc, deux boîtes à lumière, appareil sur trépied, tabouret
  const fond = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3.0, 20, 1, true, Math.PI, Math.PI / 2), M(BLANC, { side: THREE.DoubleSide })); fond.rotation.z = Math.PI / 2; fond.rotation.y = Math.PI / 2; fond.position.set(3.2, 1.72, -4.9); fond.castShadow = true; g.add(fond, boite(3.0, 0.02, 2.2, M(BLANC), 3.2, 0.235, -3.9), boite(3.1, 0.08, 0.08, M(NOIR), 3.2, 3.2, -6.35));
  for (const s of [-1, 1]) { const k = new THREE.Group(); k.add(cyl(0.02, 0.02, 1.9, M(NOIR), 0, 0.95, 0, 6), boite(0.7, 0.9, 0.3, M(NOIR), 0, 2.0, 0)); const d = boite(0.62, 0.82, 0.02, lum("#FFF4E0", 0.7), 0, 2.0, 0.16); d.castShadow = false; k.add(d); for (let i = 0; i < 3; i++) k.add(boite(0.02, 0.02, 0.7, M(NOIR), 0, 0.04, 0).rotateY((i / 3) * Math.PI)); poser(g, k, 3.2 + s * 1.9, 0.22, -3.1, Math.PI - s * 0.7); }
  const cam = new THREE.Group(); cam.add(cyl(0.015, 0.015, 1.4, M(NOIR), 0, 0.7, 0, 6), boite(0.2, 0.14, 0.12, M(NOIR), 0, 1.46, 0), cyl(0.05, 0.05, 0.14, M(ANTHRA), 0, 1.46, 0.12, 12).rotateX(Math.PI / 2)); for (let i = 0; i < 3; i++) cam.add(boite(0.02, 0.02, 0.6, M(NOIR), 0, 0.03, 0).rotateY((i / 3) * Math.PI)); poser(g, cam, 3.2, 0.22, -1.9, Math.PI);
  g.add(cyl(0.2, 0.2, 0.05, M(a), 3.2, 0.7, -4.4, 14), cyl(0.03, 0.03, 0.46, M(ANTHRA), 3.2, 0.45, -4.4, 6));
  toilettes(g, 5.2, -6.7, ctx);
  // traceur grand format, table d'échantillons, salon
  g.add(boite(1.7, 0.3, 0.5, M("#D9D9D6"), 7.2, 1.15, -2.9), boite(0.06, 0.9, 0.4, M(ANTHRA), 6.5, 0.67, -2.9), boite(0.06, 0.9, 0.4, M(ANTHRA), 7.9, 0.67, -2.9), boite(1.3, 0.7, 0.01, M(BLANC), 7.2, 0.72, -2.62), boite(1.0, 0.36, 0.012, M(a), 7.2, 0.76, -2.61));
  g.add(boite(2.4, 0.05, 1.1, M(BLANC), 6.6, 0.9, -0.3), boite(0.06, 0.86, 1, M(ANTHRA), 5.5, 0.47, -0.3), boite(0.06, 0.86, 1, M(ANTHRA), 7.7, 0.47, -0.3));
  [NOIR, BLANC, GRIS, a, "#3A3A44", "#D9D9D6", a, NOIR].forEach((c, i) => g.add(boite(0.24, 0.012, 0.34, M(c), 5.75 + (i % 4) * 0.34 + (i > 3 ? 0.5 : 0), 0.932 + i * 0.001, -0.5 + Math.floor(i / 4) * 0.4).rotateY((alea() - 0.5) * 0.5)));
  g.add(cyl(0.16, 0.16, 0.5, M(BLANC), 7.4, 1.18, -0.2, 10).rotateZ(Math.PI / 2), cyl(0.13, 0.13, 0.5, M(NOIR), 7.4, 1.12, 0.05, 10).rotateZ(Math.PI / 2)); // rouleaux de vinyle
  canape(g, 2.9, 2.2, Math.PI, 2.2, "#2B2B33"); tableBasse(g, 2.9, 1.2); plante(g, 0.9, 2.3, 1.5); plante(g, -8, 2.5, 1.2); etagere(g, -8.2, -1.6, Math.PI / 2, 2.4, 2);
  L.pause.push({ x: 2.6, z: 2.05, rot: Math.PI, mode: "assis" });
}
export function batirDirection(L, p, ctx, sous, nb = 1) {
  const g = coque(L, p.couleur, p.nom, ctx, { sous, sansFond: true, lampes: [[-5.5, -1.6], [5.5, -1.6], [-5.5, 1.8], [0, 1.8], [5.5, 1.8]] });
  // la tour : façade vitrée, fenêtres allumées, logo au sommet
  const tour = new THREE.Mesh(new THREE.BoxGeometry(7.4, 17, 3.6), [M(ANTHRA), M(ANTHRA), M(NOIR), M(NOIR), new THREE.MeshStandardMaterial({ map: ctx.fenetres, emissiveMap: ctx.fenetres, emissive: "#FFFFFF", emissiveIntensity: 0.4, roughness: 0.3 }), M(ANTHRA)]); tour.position.set(0, 8.7, -5.1); tour.castShadow = tour.receiveShadow = true; g.add(tour);
  g.add(boite(7.8, 0.3, 4, M(NOIR), 0, 17.3, -5.1), boite(1.4, 1.2, 1.4, M("#3A3A44"), -2.2, 18.0, -5.4), cyl(0.04, 0.04, 3.2, M(GRIS), 2.6, 19, -5.6, 6), boite(4.4, 3.3, 0.2, M(BLANC), -6.3, 1.8, -6.8), boite(4.4, 3.3, 0.2, M(BLANC), 6.3, 1.8, -6.8));
  const lg = image(ctx.logo, 5.2, 1.6, 0.6); lg.position.set(0, 15.6, -3.27); g.add(lg); const acc = image(ctx.logo, 3.4, 1.05, 0.55); acc.position.set(0, 2.2, -3.27); g.add(acc);
  // accueil
  g.add(boite(3.4, 1.05, 0.7, M(NOIR), 0, 0.75, 0.2), boite(3.5, 0.05, 0.8, M(BLANC), 0, 1.3, 0.2), boite(3.2, 0.06, 0.02, lum(BLANC, 0.5), 0, 0.5, 0.56)); chaise(g, 0, -0.5, 0);
  // bureau de direction
  const bu = bureaux(g, nb, ctx, nb > 1 ? p.couleur : GRIS, true, nb > 1 ? { x0: -7.2, x1: -1.4, z0: -2.4, z1: 1.8, cols: 3, dx: 2.9, dz: 2.6 } : { x0: -5.6, x1: -5.6, z0: -2.2, z1: -2.2, cols: 1 }); L.spots.push(...bu.spots);
  tapis(g, nb > 1 ? bu.cx : -5.6, nb > 1 ? bu.cz - 0.5 : -1.6, nb > 1 ? bu.w + 0.6 : 4, nb > 1 ? bu.d + 0.4 : 3.4, "#17171B"); etagere(g, -8.2, -2, Math.PI / 2, 2.6, 2); ecranMural(g, -6.3, -6.66, 0, 2.6, 1.3, ctx.ecrans[3], 1.9);
  // salle du conseil
  L.pause.push(...salleReunion(g, 5.3, -2.3, 5.4, 3.6, ctx, "#8A8A90", 6));
  toilettes(g, 5.2, -6.7, ctx);
  if (bu.rows < 3) { canape(g, -5.4, 2.3, Math.PI, 2.6); tableBasse(g, -5.4, 1.25); } plante(g, -7.8, 2.4, 1.6); plante(g, 7.8, 2.4, 1.6); plante(g, 2.4, 0.4, 1.1);
  for (const s of [-1, 1]) { g.add(cyl(0.04, 0.05, 5.5, M(GRIS), s * 2.4, 2.9, 6.9, 8)); const d = image(ctx.logo, 1.5, 0.5); d.material.side = THREE.DoubleSide; d.position.set(s * 2.4 + 0.8, 5.2, 6.9); g.add(d); }
}
export function batirCafe(L, p, ctx, sous) {
  const g = coque(L, p.couleur, p.nom, ctx, { sous, sol: ctx.damier }), a = p.couleur;
  // comptoir, machine à café, vitrine, étagères de tasses
  g.add(boite(6.4, 1.05, 0.75, M(NOIR), -4.6, 0.75, -4.6), boite(6.6, 0.05, 0.9, M(BOIS), -4.6, 1.3, -4.6), boite(6.3, 0.05, 0.03, lum(a, 0.5), -4.6, 0.45, -4.21), boite(0.75, 1.05, 1.7, M(NOIR), -1.75, 0.75, -5.6), boite(0.9, 0.05, 1.8, M(BOIS), -1.75, 1.3, -5.6));
  g.add(boite(0.7, 0.5, 0.5, M("#9FA6B0", { metalness: 0.8, roughness: 0.25 }), -6.4, 1.58, -4.6), boite(0.6, 0.06, 0.4, M(NOIR), -6.4, 1.86, -4.6), cyl(0.03, 0.03, 0.14, M(NOIR), -6.55, 1.42, -4.3, 6), cyl(0.03, 0.03, 0.14, M(NOIR), -6.25, 1.42, -4.3, 6));
  const vit = boite(1.4, 0.5, 0.55, verre, -4.4, 1.58, -4.6); vit.castShadow = false; g.add(vit, boite(1.3, 0.03, 0.45, M(BLANC), -4.4, 1.5, -4.6)); for (let i = 0; i < 5; i++) g.add(cyl(0.09, 0.09, 0.05, M(i % 2 ? "#C89A5B" : "#8A5A3B"), -4.9 + i * 0.25, 1.55, -4.6, 10));
  g.add(boite(0.3, 0.42, 0.3, M(BLANC), -2.9, 1.54, -4.6), boite(0.22, 0.14, 0.02, M(NOIR), -2.9, 1.62, -4.44));
  for (const y of [1.9, 2.4]) { g.add(boite(5.6, 0.04, 0.3, M(BOIS), -5, y, -6.5)); for (let i = 0; i < 14; i++) g.add(cyl(0.045, 0.035, 0.1, M([BLANC, a, GRIS][i % 3]), -7.6 + i * 0.4, y + 0.07, -6.5, 8)); }
  tableau(g, -5, -6.68, 0, 2.6, 0.7, ctx.menu, 3.0);
  for (let i = 0; i < 4; i++) { const x = -6.6 + i * 1.25; g.add(cyl(0.2, 0.2, 0.05, M(BOIS), x, 0.98, -3.7, 12), cyl(0.025, 0.025, 0.75, M(ANTHRA), x, 0.6, -3.7, 6), cyl(0.18, 0.18, 0.02, M(ANTHRA), x, 0.24, -3.7, 12)); L.spots.push({ x, z: -3.68, rot: Math.PI, mode: "assis", y: 0.5 }); }
  for (const [x, z] of [[-5.4, 0.1], [-1.6, -0.9], [2.2, 0.2], [5.9, 1.6]]) { g.add(cyl(0.48, 0.48, 0.04, M(BLANC), x, 0.96, z, 20), cyl(0.04, 0.04, 0.72, M(ANTHRA), x, 0.6, z, 8), cyl(0.3, 0.3, 0.03, M(ANTHRA), x, 0.24, z, 14), cyl(0.04, 0.035, 0.09, M(a), x + 0.15, 1.03, z + 0.1, 8), cyl(0.04, 0.035, 0.09, M(BLANC), x - 0.18, 1.03, z - 0.05, 8));
    chaise(g, x - 0.85, z, Math.PI / 2, "#3A3A44"); chaise(g, x + 0.85, z, -Math.PI / 2, "#3A3A44"); L.spots.push({ x: x - 0.83, z, rot: Math.PI / 2, mode: "assis" }, { x: x + 0.83, z, rot: -Math.PI / 2, mode: "assis" }); }
  toilettes(g, 5.2, -6.7, ctx);
  g.add(boite(0.9, 1.9, 0.7, M(NOIR), 3.9, 1.17, -6.2), boite(0.6, 1.1, 0.02, lum("#DCE8FF", 0.45), 3.8, 1.4, -5.84), boite(0.7, 1.9, 0.7, M("#D9D9D6"), 2.9, 1.17, -6.2)); // distributeur, frigo
  canape(g, 6.4, -1.9, -Math.PI / 2, 2.4, "#2B2B33"); tableBasse(g, 5.3, -1.9); plante(g, 7.8, 2.4, 1.6); plante(g, -7.9, 2.5, 1.4); plante(g, 0.4, -5.9, 1.2);
  for (let i = 0; i < 16; i++) { const b = sphere(0.045, lum("#FFE9C4", 0.9), -7.5 + i, 3.28 - Math.sin((i / 15) * Math.PI) * 0.25, 1.8); b.castShadow = false; g.add(b); } // guirlande
}
/** le cerveau : une place, le cristal de la mémoire, les baies de serveurs, des bornes de consultation */
export function batirCerveau(L, ctx, nb) {
  const g = L.g; L.viaZ = 4.6; L.spots = []; L.pause = [];
  const sol = dalle(17, 13, 0.07, 1.2, M("#15151A"), 0.22); sol.position.z = -0.6; sol.userData.lot = L; g.add(sol); L.clic.push(sol);
  g.add(cyl(4.6, 4.6, 0.06, M("#D9D9D6"), 0, 0.25, -1.4, 48), cyl(4.3, 4.3, 0.07, M("#1B1B20"), 0, 0.255, -1.4, 48), cyl(2.6, 2.9, 0.35, M(NOIR), 0, 0.43, -1.4, 32), cyl(2.0, 2.2, 0.3, M("#17171B"), 0, 0.75, -1.4, 32), cyl(2.05, 2.05, 0.05, lum(BLANC, 0.5), 0, 0.92, -1.4, 32));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, r = boite(2.6, 0.02, 0.08, lum(BLANC, 0.35), Math.cos(a) * 5.9, 0.235, -1.4 + Math.sin(a) * 5.9); r.rotation.y = -a; r.castShadow = false; if (Math.abs(Math.sin(a) * 5.9 - 1.4) < 7) g.add(r); } // lignes de données au sol
  const noyau = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshStandardMaterial({ color: "#FFFFFF", emissive: "#E8ECFF", emissiveIntensity: 0.3, flatShading: true, roughness: 0.2, metalness: 0.1 })); noyau.position.set(0, 2.9, -1.4); noyau.castShadow = true;
  const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(1.85, 1), new THREE.MeshBasicMaterial({ color: "#FFFFFF", wireframe: true, transparent: true, opacity: 0.28 })); cage.position.copy(noyau.position); g.add(noyau, cage);
  const l = new THREE.PointLight("#E8ECFF", 9, 14, 1.6); l.position.set(0, 3, -1.4); g.add(l);
  // baies de serveurs en arc, voyants qui clignotent
  L.baies = []; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.12 + (i / 6) * 0.76), k = new THREE.Group(); k.add(boite(1.0, 2.3, 0.8, M(NOIR), 0, 1.15, 0), boite(1.04, 0.06, 0.84, M("#3A3A44"), 0, 2.33, 0)); const f = image(ctx.baie, 0.86, 2.1, 0.5); f.position.set(0, 1.18, 0.405); k.add(f); L.baies.push(f); poser(g, k, Math.cos(a) * 6.7, 0.22, -1.4 + Math.sin(a) * 4.9, Math.PI / 2 - a + Math.PI); }
  // bornes de consultation
  for (const x of [-6.2, -4.1, -2, 2, 4.1, 6.2]) { const k = new THREE.Group(); k.add(boite(0.5, 1.0, 0.3, M(NOIR), 0, 0.5, 0), boite(0.62, 0.42, 0.04, M(NOIR), 0, 1.22, 0.05).rotateX(-0.45)); const e = image(ctx.ecrans[4], 0.56, 0.36, 0.55); e.position.set(0, 1.225, 0.075); e.rotation.x = -0.45; k.add(e, boite(0.5, 0.03, 0.02, lum(BLANC, 0.4), 0, 0.12, 0.16)); poser(g, k, x, 0.22, 2.6, 0); L.spots.push({ x, z: 3.25, rot: Math.PI, mode: "lit" }); }
  banc(g, -6.8, 5.9, 0); banc(g, 6.8, 5.9, 0); jardiniere(g, -8.4, -6.4); jardiniere(g, 8.4, -6.4); jardiniere(g, -8.6, 2); jardiniere(g, 8.6, 2);
  const et = etiquette(["Cerveau", `${nb} notes`], BLANC, 1.7, NOIR, NOIR); et.position.set(0, 6, -1.4); g.add(et);
  return { noyau, cage };
}

// ---------- Terrains sans pôle ----------
export function batirChantier(L, ctx) {
  const g = L.g, sol = dalle(17, 12, 0.05, 0.2, M("#2B2924"), 0.2); sol.position.z = -0.8; sol.userData.lot = L; g.add(sol); L.clic.push(sol);
  for (let i = 0; i < 9; i++) { const x = -8 + i * 2; for (const z of [-6.7, 5.1]) g.add(boite(1.9, 1.8, 0.04, M("#8A8F98", { transparent: true, opacity: 0.35 }), x, 1.1, z), cyl(0.03, 0.03, 2, M(GRIS), x - 0.97, 1.15, z, 6), boite(0.5, 0.12, 0.3, M("#55555C"), x - 0.97, 0.2, z)); }
  for (let i = 0; i < 6; i++) for (const x of [-8.5, 8.5]) g.add(boite(0.04, 1.8, 1.9, M("#8A8F98", { transparent: true, opacity: 0.35 }), x, 1.1, -5.7 + i * 2));
  // grue
  const gr = new THREE.Group(); gr.add(boite(1.6, 0.5, 1.6, M("#55555C"), 0, 0.25, 0)); for (let i = 0; i < 9; i++) { gr.add(boite(0.7, 0.05, 0.7, M("#E8C547"), 0, 0.6 + i * 1.4, 0)); for (const [x, z] of [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]]) gr.add(boite(0.07, 1.4, 0.07, M("#E8C547"), x, 1.3 + i * 1.4, z)); const d = boite(0.05, 1.5, 0.05, M("#E8C547"), 0, 1.3 + i * 1.4, 0.33); d.rotation.z = i % 2 ? 0.45 : -0.45; gr.add(d); }
  gr.add(boite(1, 0.8, 1, M(BLANC), 0, 13.6, 0), boite(11, 0.2, 0.4, M("#E8C547"), 3.4, 14.2, 0), boite(0.5, 0.9, 0.8, M("#55555C"), -1.8, 13.9, 0), cyl(0.012, 0.012, 7, M(NOIR), 6.6, 10.6, 0, 4), boite(0.25, 0.3, 0.25, M("#E8C547"), 6.6, 7, 0), boite(1.6, 0.14, 1.0, M("#8A8F98"), 6.6, 6.5, 0)); poser(g, gr, -5.6, 0.2, -3.6, -0.5);
  // dalle, poteaux, échafaudage, conteneur, matériaux
  g.add(boite(7, 0.25, 5, M("#8A8F98"), 3.2, 0.33, -2.6)); for (const [x, z] of [[0.2, -4.6], [3.2, -4.6], [6.2, -4.6], [0.2, -0.6], [3.2, -0.6], [6.2, -0.6]]) { g.add(boite(0.4, 2.6, 0.4, M("#9A9FA8"), x, 1.75, z)); for (const d of [-0.1, 0.1]) g.add(cyl(0.012, 0.012, 0.5, M("#6E3B24"), x + d, 3.3, z + d, 4)); }
  for (let i = 0; i < 4; i++) { for (const z of [-5.4, -3.9]) g.add(cyl(0.03, 0.03, 3.6, M(GRIS), -0.6 + i * 2.4, 2, z, 6)); } for (const y of [1.6, 3.4]) g.add(boite(7.4, 0.06, 1.5, M(BOIS), 3, y, -4.65), boite(7.4, 0.04, 0.04, M(GRIS), 3, y + 1, -5.4));
  g.add(boite(4.2, 2.2, 1.9, M(BLANC), -4.6, 1.3, 3), boite(4.22, 0.5, 1.92, M(NOIR), -4.6, 0.6, 3)); const lg = image(ctx.logoBlanc, 2.6, 0.8); lg.position.set(-4.6, 1.5, 3.96); g.add(lg);
  for (let i = 0; i < 5; i++) g.add(boite(2.8, 0.1, 0.24, M(BOIS), 2, 0.28 + (i > 2 ? 0.1 : 0), 2 + (i % 3) * 0.28)); for (let i = 0; i < 3; i++) g.add(cyl(0.3, 0.3, 1.6, M("#9A9FA8"), 5.6 + (i === 2 ? 0.3 : i * 0.62), 0.5 + (i === 2 ? 0.52 : 0), 2.4, 12).rotateX(Math.PI / 2));
  for (const [x, z] of [[-1.2, 5.7], [1.2, 5.7], [-1.2, 6.9], [1.2, 6.9]]) g.add(cone(0.16, 0.5, M("#FF7A45"), x, 0.42, z, 10), boite(0.36, 0.03, 0.36, M("#FF7A45"), x, 0.17, z));
  const pan = image(tex(512, 256, (c, w, h) => { c.fillStyle = BLANC; c.fillRect(0, 0, w, h); c.fillStyle = NOIR; c.fillRect(0, 0, w, 64); c.fillStyle = BLANC; c.font = "800 34px 'Inter Tight', sans-serif"; c.fillText("ADSMOVE", 24, 44); c.fillStyle = NOIR; c.font = "800 52px 'Inter Tight', sans-serif"; c.fillText("TERRAIN LIBRE", 24, 140); c.font = "500 28px Inter, sans-serif"; c.fillStyle = "#55555C"; c.fillText("Ici, bientôt, un nouveau pôle.", 24, 196); }), 2.4, 1.2); pan.position.set(4.6, 1.75, 5.35); g.add(pan, boite(2.5, 1.3, 0.06, M(NOIR), 4.6, 1.75, 5.3), cyl(0.04, 0.04, 1.2, M(GRIS), 3.6, 0.7, 5.3, 6), cyl(0.04, 0.04, 1.2, M(GRIS), 5.6, 0.7, 5.3, 6));
  const et = etiquette(["Terrain libre", "à bâtir"], NOIR, 1.3, "#FFFFFF", "#6B6B71"); et.position.set(0, 5.4, 0); g.add(et);
}
export function batirParc(L) {
  const g = L.g, h = dalle(17.4, 13.4, 0.08, 1.5, M("#1F3329"), 0.23); h.position.z = -0.2; g.add(h);
  const ch = dalle(2.2, 13.4, 0.02, 0.4, M("#B9B4A8"), 0.25); ch.position.z = -0.2; g.add(ch); const ch2 = dalle(17.4, 2, 0.02, 0.4, M("#B9B4A8"), 0.252); ch2.position.z = -0.2; g.add(ch2);
  g.add(cyl(2.4, 2.4, 0.4, M("#D9D9D6"), 0, 0.42, -0.2, 28), cyl(2.1, 2.1, 0.06, M("#3E6E8E", { roughness: 0.15, metalness: 0.3 }), 0, 0.6, -0.2, 28), cyl(0.3, 0.45, 1.1, M("#D9D9D6"), 0, 0.95, -0.2, 14), cyl(0.9, 0.2, 0.2, M("#D9D9D6"), 0, 1.55, -0.2, 18), cyl(0.82, 0.82, 0.03, M("#3E6E8E", { roughness: 0.15 }), 0, 1.64, -0.2, 18));
  for (const [x, z] of [[-6.5, -5], [-3.6, -5.4], [3.8, -5.2], [6.8, -4.4], [-7, 4.2], [-4, 4.8], [4.2, 4.6], [7, 3.6], [-6.8, -1.9], [6.9, 1.4]]) arbre(g, x, z, 1.15);
  for (const [x, z, r] of [[-3.2, -1.7, 0], [3.2, -1.7, 0], [-3.2, 1.3, Math.PI], [3.2, 1.3, Math.PI]]) banc(g, x, z, r);
  for (let i = 0; i < 26; i++) { const x = (alea() - 0.5) * 16, z = (alea() - 0.5) * 12 - 0.2; if (Math.abs(x) < 1.4 || Math.abs(z + 0.2) < 1.3 || Math.hypot(x, z + 0.2) < 2.8) continue; g.add(boule(0.3 + alea() * 0.25, plat("#2F5A44"), x, 0.4, z, 0)); }
  lampadaire(g, -1.4, 3.6, Math.PI / 2); lampadaire(g, 1.4, -4, -Math.PI / 2);
}
export function batirParking(L, ctx, voiture) {
  const g = L.g, sol = dalle(17.6, 13.6, 0.04, 0.6, M("#15151A"), 0.19); sol.position.z = -0.2; g.add(sol);
  const C = ["#8B6CFF", "#FF7A45", "#3DDC97", "#F4F4F2", "#3DA9FC", "#FF5C7A"]; let n = 0;
  for (const [z, r] of [[-4.2, Math.PI / 2], [3.8, -Math.PI / 2]]) for (let i = 0; i < 6; i++) { const x = -7.2 + i * 2.88; g.add(boite(0.1, 0.012, 4.6, M("#D9D9D6"), x - 1.44, 0.2, z)); if (i === 5) g.add(boite(0.1, 0.012, 4.6, M("#D9D9D6"), x + 1.44, 0.2, z)); if ((i + n) % 3 !== 1) { const v = voiture(C[(i + n * 2) % 6]); v.position.set(x, 0.19, z); v.rotation.y = r; g.add(v); } n++; }
  g.add(boite(0.4, 1.5, 0.3, M(NOIR), 8.2, 0.94, 6), boite(0.3, 0.2, 0.02, lum("#DCE8FF", 0.5), 8.2, 1.3, 6.16), boite(0.06, 2.6, 0.06, M(GRIS), -8.4, 1.5, 6.2), boite(0.7, 0.7, 0.04, M("#2D5BD6"), -8.4, 2.6, 6.2)); const P = image(tex(96, 96, (c) => { c.fillStyle = "#2D5BD6"; c.fillRect(0, 0, 96, 96); c.fillStyle = "#FFF"; c.font = "800 78px Inter, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("P", 48, 52); }), 0.66, 0.66); P.position.set(-8.4, 2.6, 6.225); g.add(P);
  lampadaire(g, -8.6, -0.2, Math.PI / 2); lampadaire(g, 8.6, -0.2, -Math.PI / 2); for (const x of [-8.4, 8.4]) jardiniere(g, x, -6.6);
}
