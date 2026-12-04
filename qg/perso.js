// QG adsmove · personnages articulés (1,75 m) : hanches, genoux, épaules, coudes. Ils marchent, s'assoient, tapent au clavier.
import { THREE, M, boite, cyl, sphere, capsule } from "./kit.js";

const PEAUX = ["#F2CFB4", "#E3AE88", "#C68B62", "#8A583A", "#F0C6A4", "#A56D49"], CHEVEUX = ["#2A1C13", "#0B0B0D", "#B98238", "#6E381B", "#D8C8A0", "#3A3A44"], BAS = ["#0B0B0D", "#2B2B33", "#3A3A44", "#1B2433"];
export function personnage(i, accent) {
  const g = new THREE.Group(), corps = new THREE.Group(); g.add(corps);
  const peau = M(PEAUX[i % 6]), chev = M(CHEVEUX[(i * 5 + 1) % 6]), bas = M(BAS[i % 4]);
  const hautC = [accent, "#F4F4F2", "#0B0B0D"][i % 3], haut = M(hautC), manches = i % 2 === 0;
  // jambes : cuisse, genou, tibia, chaussure
  const jambes = [-0.1, 0.1].map((x) => { const h = new THREE.Group(); h.position.set(x, 0.92, 0); h.add(capsule(0.078, 0.3, bas, 0, -0.23, 0)); const k = new THREE.Group(); k.position.y = -0.46; k.add(capsule(0.062, 0.3, bas, 0, -0.2, 0), boite(0.1, 0.075, 0.26, M(i % 2 ? "#F4F4F2" : "#0B0B0D"), 0, -0.425, 0.05)); h.add(k); corps.add(h); return { h, k }; });
  // buste, badge à la couleur du pôle, cou, tête
  const buste = cyl(0.2, 0.165, 0.56, haut, 0, 1.2, 0, 14); buste.scale.z = 0.66; corps.add(buste, cyl(0.17, 0.17, 0.12, bas, 0, 0.93, 0, 14));
  corps.children.at(-1).scale.z = 0.7;
  corps.add(boite(0.07, 0.09, 0.012, M(accent), 0.09, 1.32, 0.135), cyl(0.05, 0.055, 0.09, peau, 0, 1.53, 0, 10));
  const tete = new THREE.Group(); tete.position.y = 1.66; const cr = sphere(0.125, peau); cr.scale.set(0.95, 1.1, 1); tete.add(cr);
  const ch = sphere(0.132, chev, 0, 0.03, -0.012); ch.scale.set(1, 1, 1.02); ch.geometry = new THREE.SphereGeometry(0.132, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55); tete.add(ch);
  if (i % 3 === 1) tete.add(sphere(0.07, chev, 0, 0.13, -0.09)); // chignon
  if (i % 3 === 2) tete.add(boite(0.25, 0.2, 0.09, chev, 0, -0.04, -0.1)); // carré
  for (const x of [-0.045, 0.045]) tete.add(sphere(0.014, M("#15151A"), x, 0.01, 0.118));
  corps.add(tete);
  // bras : épaule, coude, avant-bras, main
  const bras = [-0.245, 0.245].map((x) => { const e = new THREE.Group(); e.position.set(x, 1.43, 0); e.add(sphere(0.062, haut), capsule(0.05, 0.2, haut, 0, -0.15, 0)); const c = new THREE.Group(); c.position.y = -0.3; c.add(capsule(0.043, 0.19, manches ? haut : peau, 0, -0.13, 0), sphere(0.048, peau, 0, -0.27, 0)); e.add(c); corps.add(e); return { e, c }; });
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(0.28, 18), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.28, depthWrite: false })); ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.012; g.add(ombre);
  g.traverse((o) => { if (o.isMesh && o !== ombre) { o.castShadow = true; o.receiveShadow = false; } });
  /** pose : "marche", "assis", "tape", "debout", "lit" */
  g.pose = (mode, t, ph) => {
    const [L, Rr] = jambes, [A, B] = bras;
    if (mode === "marche") { const a = t * 9 + ph, s = Math.sin(a); corps.position.y = Math.abs(Math.cos(a)) * 0.03; corps.rotation.x = 0.05;
      L.h.rotation.x = -s * 0.55; Rr.h.rotation.x = s * 0.55; L.k.rotation.x = Math.max(0, Math.sin(a + 1.9)) * 0.95; Rr.k.rotation.x = Math.max(0, Math.sin(a + 1.9 + Math.PI)) * 0.95;
      A.e.rotation.x = s * 0.5; B.e.rotation.x = -s * 0.5; A.c.rotation.x = -0.25 - Math.max(0, s) * 0.3; B.c.rotation.x = -0.25 - Math.max(0, -s) * 0.3; tete.rotation.set(0, 0, 0); return; }
    const assis = mode === "assis" || mode === "tape"; corps.rotation.x = 0; corps.position.y = (assis ? -0.44 : 0) + Math.sin(t * 1.6 + ph) * 0.006;
    for (const j of jambes) { j.h.rotation.x = assis ? -1.5 : 0; j.k.rotation.x = assis ? 1.5 : 0; }
    if (mode === "tape") { A.e.rotation.x = -0.75; B.e.rotation.x = -0.75; A.c.rotation.x = -0.95 + Math.sin(t * 13 + ph) * 0.06; B.c.rotation.x = -0.95 + Math.sin(t * 11 + ph + 2) * 0.06; tete.rotation.set(0.12, Math.sin(t * 0.5 + ph) * 0.15, 0); }
    else if (mode === "assis") { A.e.rotation.x = -0.45; A.c.rotation.x = -0.9; B.e.rotation.x = -0.9 - Math.max(0, Math.sin(t * 0.7 + ph)) * 0.5; B.c.rotation.x = -1.5; tete.rotation.set(0, Math.sin(t * 0.4 + ph) * 0.4, 0); }
    else if (mode === "lit") { A.e.rotation.x = -0.6; B.e.rotation.x = -0.6; A.c.rotation.x = -1.1 + Math.sin(t * 5 + ph) * 0.1; B.c.rotation.x = -1.1; tete.rotation.set(0.2, 0, 0); }
    else { A.e.rotation.x = B.e.rotation.x = 0; A.c.rotation.x = B.c.rotation.x = -0.12; tete.rotation.set(0, Math.sin(t * 0.6 + ph) * 0.5, 0); }
  };
  // l'apparence, pour redessiner le même personnage à plat (portrait rond du profil, qg.js > portrait)
  g.look = { peau: PEAUX[i % 6], cheveux: CHEVEUX[(i * 5 + 1) % 6], haut: hautC, coiffe: i % 3 };
  return g;
}
