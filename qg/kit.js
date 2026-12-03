// QG adsmove · boîte à outils 3D : matières, formes, textures dessinées, étiquettes. Tout est à l'échelle réelle (1 unité = 1 mètre).
import * as THREE from "./vendor/three.module.min.js";
export { THREE };

const mats = {};
export const M = (color, o) => (o ? new THREE.MeshStandardMaterial({ color, roughness: 0.82, ...o }) : (mats[color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.82 })));
export const plat = (color) => (mats["f" + color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: true }));
export const lum = (color, i = 0.6) => (mats["l" + color + i] ||= new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.5 }));
export const verre = (mats.verre = new THREE.MeshStandardMaterial({ color: "#C8D4E8", transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0.2, depthWrite: false }));
const omb = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
export const boite = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = omb(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); return m; };
export const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 18) => { const m = omb(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat)); m.position.set(x, y, z); return m; };
export const boule = (r, mat, x = 0, y = 0, z = 0, d = 1) => { const m = omb(new THREE.Mesh(new THREE.IcosahedronGeometry(r, d), mat)); m.position.set(x, y, z); return m; };
export const sphere = (r, mat, x = 0, y = 0, z = 0) => { const m = omb(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat)); m.position.set(x, y, z); return m; };
export const capsule = (r, l, mat, x = 0, y = 0, z = 0) => { const m = omb(new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 5, 12), mat)); m.position.set(x, y, z); return m; };
export const cone = (r, h, mat, x = 0, y = 0, z = 0, seg = 10) => { const m = omb(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat)); m.position.set(x, y, z); return m; };
export function rectArrondi(w, d, r) { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
/** dalle aux coins arrondis, posée à plat ; y = hauteur du dessus */
export const dalle = (w, d, h, r, mat, y = 0) => { const m = omb(new THREE.Mesh(new THREE.ExtrudeGeometry(rectArrondi(w, d, r), { depth: h, bevelEnabled: false, curveSegments: 8 }), mat)); m.rotation.x = -Math.PI / 2; m.position.y = y - h; return m; };
/** profil 2D (dans le plan x,y) extrudé sur une largeur, centré en z */
export const profil = (pts, largeur, mat) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: largeur, bevelEnabled: false }); g.translate(0, 0, -largeur / 2); return omb(new THREE.Mesh(g, mat)); };
export const clair = (hex, k) => "#" + new THREE.Color(hex).lerp(new THREE.Color("#FFFFFF"), k).getHexString();
export const sombre = (hex, k) => "#" + new THREE.Color(hex).lerp(new THREE.Color("#000000"), k).getHexString();

/** texture dessinée sur un canvas */
export function tex(w, h, dessin, repete) { const c = document.createElement("canvas"); c.width = w; c.height = h; dessin(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repete) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repete); } return t; }
/** panneau plat qui porte une image (écran, affiche, enseigne) ; lumineux = écran allumé */
export function image(t, w, h, lumineux = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lumineux ? new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: "#FFFFFF", emissiveIntensity: lumineux, roughness: 0.4 }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); m.receiveShadow = !lumineux; return m; }
const chargeur = new THREE.TextureLoader();
export const photo = (url) => new Promise((ok) => chargeur.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, () => ok(null)));
/** le logo adsmove (SVG du site) dessiné en clair sur fond sombre, ou l'inverse */
export async function logoTexture(url, fond = "#0B0B0D", encre = "#F4F4F2", w = 1024, h = 320) {
  const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
  return tex(w, h, (g) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); if (!im) { g.fillStyle = encre; g.font = "800 150px 'Inter Tight', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("adsmove", w / 2, h / 2); return; }
    const k = Math.min((w * 0.74) / im.width, (h * 0.5) / im.height), iw = im.width * k, ih = im.height * k, c = document.createElement("canvas"); c.width = iw; c.height = ih; const x = c.getContext("2d"); x.drawImage(im, 0, 0, iw, ih); x.globalCompositeOperation = "source-in"; x.fillStyle = encre; x.fillRect(0, 0, iw, ih); g.drawImage(c, (w - iw) / 2, (h - ih) / 2); });
}
/** étiquette flottante, toujours face à la caméra */
export function etiquette(lignes, fond, taille = 1, texte = "#FFFFFF", contour = "rgba(255,255,255,.4)") {
  const c = document.createElement("canvas"), g = c.getContext("2d"), H = lignes[1] ? 150 : 100; g.font = "800 54px 'Inter Tight', Inter, sans-serif";
  const w = Math.max(g.measureText(lignes[0].toUpperCase()).width + 90, 200); c.width = w; c.height = H;
  g.fillStyle = fond; g.beginPath(); g.roundRect(0, 0, w, H, 26); g.fill(); g.strokeStyle = contour; g.lineWidth = 7; g.beginPath(); g.roundRect(3.5, 3.5, w - 7, H - 7, 23); g.stroke();
  g.font = "800 54px 'Inter Tight', Inter, sans-serif"; g.fillStyle = texte; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(lignes[0].toUpperCase(), w / 2, lignes[1] ? 54 : H / 2 + 3);
  if (lignes[1]) { g.globalAlpha = 0.8; g.font = "600 32px Inter, sans-serif"; g.fillText(lignes[1], w / 2, 110); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set((w / H) * taille, taille, 1); s.renderOrder = 10; return s;
}
/** bulle de parole (bande dessinée) au-dessus d'un agent : texte foncé sur fond clair, petite pointe en bas */
export function bulleParole(texte, taille = 0.5) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), H = 120, P = 26; g.font = "700 48px Inter, sans-serif";
  const w = Math.ceil(g.measureText(texte).width) + 80; c.width = w; c.height = H + P;
  g.fillStyle = "#F4F4F2"; g.beginPath(); g.roundRect(4, 4, w - 8, H - 8, 40); g.fill();
  g.beginPath(); g.moveTo(w / 2 - 22, H - 6); g.lineTo(w / 2, H + P - 4); g.lineTo(w / 2 + 22, H - 6); g.closePath(); g.fill();
  g.fillStyle = "#0B0B0D"; g.font = "700 48px Inter, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texte, w / 2, H / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set((w / (H + P)) * taille, taille, 1); s.center.set(0.5, 0); s.renderOrder = 11; return s;
}
/** enseigne : texte clair sur fond noir, liseré à la couleur du pôle */
export const enseigne = (txt, accent, w = 512, h = 96) => tex(w, h, (g) => { g.fillStyle = "#0B0B0D"; g.fillRect(0, 0, w, h); g.fillStyle = accent; g.fillRect(0, h - 10, w, 10); g.fillStyle = "#F4F4F2"; g.font = `800 ${h * 0.5}px 'Inter Tight', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt.toUpperCase(), w / 2, h / 2 - 4); });
let graine = 11; export const alea = () => { graine = (graine * 1664525 + 1013904223) % 4294967296; return graine / 4294967296; };
