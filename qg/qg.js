// adsmove · QG des agents · ville 3D navigable.
// Les agents, les pôles, le plan, le cerveau et le journal viennent de entreprise/etat.json, dans le dépôt GitHub privé
// (fabriqué par `python3 outils/qg.py construire`). Le QG les lit et écrit les actions de Lucas avec SA clé GitHub,
// gardée uniquement dans son navigateur : la page publiée ne contient aucune donnée.
// Le journal est réel (ce que les agents ont fait, dit, demandé). Seuls les déplacements sont animés. Règle du bureau (Lucas) :
// un agent au travail (tâche en cours, ou activité dans le journal depuis moins de 10 minutes) va à son bureau et y reste ;
// s'il était dehors, il dit « Je vais au bureau et je travaille » et ses messages pour Lucas n'apparaissent qu'à son arrivée.
// Après 10 minutes sans rien, il peut aller relire le cerveau ou faire une pause.
import { THREE, etiquette, bulleParole } from "./kit.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";
import { construire } from "./ville.js?v=20261204f";
import { personnage } from "./perso.js";
import { PLAN, LIBRES, CAFE, CATEGORIES } from "./donnees.js";

try { await Promise.all([document.fonts.load("800 54px 'Inter Tight'"), document.fonts.load("500 34px Inter")]); } catch {}
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Mini-format des messages : HTML échappé d'abord, puis lignes, puces « - » / « 1) », **gras**. 1re ligne mise en avant.
function fmt(v, premiere = true) {
  const gras = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"), L = String(v ?? "").replace(/\r/g, "").trim().split("\n");
  let h = "", liste = null, n = 0;
  const ferme = () => { if (liste) { h += `</${liste}>`; liste = null; } };
  for (const brut of L) {
    const t = brut.trim(), p = /^[-•*]\s+(.*)$/.exec(t), o = /^\d+[).]\s+(.*)$/.exec(t);
    if (p || o) { const k = p ? "ul" : "ol"; if (liste !== k) { ferme(); h += `<${k}>`; liste = k; } h += `<li>${gras((p || o)[1])}</li>`; continue; }
    ferme();
    if (!t) { continue; }
    h += `<span class="${n === 0 && premiere ? "l1" : "lg"}">${gras(t)}</span>`; n++;
  }
  ferme(); return h;
}
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
// ---------- Le dépôt privé : lecture et écriture avec la clé de Lucas ----------
const API = "https://api.github.com/repos/LuckyOrNot67/da-preview/contents/", enLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
// sur le Mac de Lucas (python3 outils/local.py) : tout passe en direct, sans GitHub ni clé
let maxOccupe = false, maxPour = [];
const LOCAL = enLocal && (await fetch("/api/etat", { cache: "no-store" }).then((r) => r.ok).catch(() => false));
let CLE = (() => { try { return localStorage.getItem("adsmove-qg-cle") || ""; } catch { return ""; } })();
async function api(chemin, o = {}) {
  const r = await fetch(API + chemin.split("/").map(encodeURIComponent).join("/"), { ...o, cache: "no-store", headers: { Authorization: `Bearer ${CLE}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...o.headers } });
  if (!r.ok) throw Object.assign(new Error(`GitHub ${r.status}`), { status: r.status });
  return r;
}
const lireTexte = async (chemin) => (!CLE || LOCAL ? (await fetch(`../${chemin}?${Date.now()}`, { cache: "no-store" })).text() : (await api(chemin, { headers: { Accept: "application/vnd.github.raw+json" } })).text());
const b64 = (octets) => { let t = ""; for (let i = 0; i < octets.length; i += 0x8000) t += String.fromCharCode(...octets.subarray(i, i + 0x8000)); return btoa(t); };
const deposer = (chemin, octets, message) => api(chemin, { method: "PUT", body: JSON.stringify({ message, content: b64(octets) }) });
const tampon = () => `${new Date().toISOString().replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 7)}`;
/** une action de Lucas (message, réponse, case cochée, fichier) : un petit fichier dans entreprise/boite/, lu par Max */
const envoyes = []; // ce que Lucas a envoyé depuis l'ouverture de la page (au cas où GitHub tarde à le renvoyer)
async function boiter(x) {
  x = { date: new Date().toISOString(), ...x, de: "lucas", en_attente: true };
  ETAT.journal.push(x); envoyes.push(x); recalculer();
  if (LOCAL) {
    const r = await fetch("/api/boite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(x) }).catch(() => null);
    if (!r?.ok) { ETAT.journal.splice(ETAT.journal.indexOf(x), 1); envoyes.splice(envoyes.indexOf(x), 1); recalculer(); infoBulle("Le serveur local ne répond pas : relance python3 outils/local.py.", false); throw new Error("local"); }
    return x;
  }
  if (!CLE) { await demanderCle("", true); if (!CLE) { ETAT.journal.splice(ETAT.journal.indexOf(x), 1); envoyes.splice(envoyes.indexOf(x), 1); recalculer(); throw new Error("pas de clé"); } }
  try { await deposer(`entreprise/boite/${tampon()}.json`, new TextEncoder().encode(JSON.stringify(x, null, 1)), `QG : ${x.type} de Lucas`); }
  catch (e) { ETAT.journal.splice(ETAT.journal.indexOf(x), 1); envoyes.splice(envoyes.indexOf(x), 1); recalculer(); infoBulle(`Envoi impossible (${e.message}). Vérifie ta connexion ou ta clé.`, false); throw e; }
  return x;
}
async function envoyerFichier(f) {
  if (f.size > 20e6) { infoBulle(`${f.name} dépasse 20 Mo : dépose-le plutôt sur Google Drive et envoie le lien.`, false); return null; }
  if (LOCAL) { const r = await fetch(`/api/fichier?nom=${encodeURIComponent(f.name)}`, { method: "POST", body: f }); if (!r.ok) throw new Error("fichier"); return (await r.json()).chemin; }
  const chemin = `entreprise/recus/${new Date().toISOString().slice(0, 10)}-${f.name.normalize("NFD").replace(/[^\w.-]+/g, "-")}`;
  await deposer(chemin, new Uint8Array(await f.arrayBuffer()), `QG : fichier de Lucas (${f.name})`);
  return chemin;
}
async function lireBoite() {
  if (LOCAL) return []; // en local, Max vide la boîte lui-même ; ce qui est en route est dans « envoyes »
  if (!CLE) return [];
  try { const l = (await (await api("entreprise/boite")).json()).filter((x) => x.name.endsWith(".json")); return await Promise.all(l.map(async (x) => ({ ...JSON.parse(await lireTexte(x.path)), de: "lucas", en_attente: true }))); } catch { return []; }
}
async function charger() {
  const e = JSON.parse(await lireTexte("entreprise/etat.json")), b = [...await lireBoite(), ...envoyes], k = new Set(e.journal.map((x) => x.date + x.type + x.texte));
  for (const x of b) { const c = x.date + x.type + x.texte; if (!k.has(c)) { k.add(c); e.journal.push(x); } } e.journal.sort((a, c) => new Date(a.date) - new Date(c.date));
  return e;
}
// pas de clé : on la demande (une seule fois, elle reste dans ce navigateur)
function demanderCle(erreur, envoi) {
  return new Promise((ok) => {
    const d = $("#connexion"); d.hidden = false; $("#cle-erreur").textContent = erreur || ""; $("#cle").value = "";
    $("#cle-plus-tard").onclick = () => { d.hidden = true; ok(); };
    $("#cle-form").onsubmit = (e) => { e.preventDefault(); CLE = $("#cle").value.trim(); try { localStorage.setItem("adsmove-qg-cle", CLE); } catch {} $("#deconnexion").hidden = !CLE; d.hidden = true; ok(); };
  });
}
let ETAT = null;
while (!ETAT) {
  try { ETAT = await charger(); } catch (e) { CLE = ""; try { localStorage.removeItem("adsmove-qg-cle"); } catch {} await demanderCle(e.status === 401 ? "Cette clé ne marche pas (expirée ou mal copiée)." : e.status === 404 ? "Cette clé n'a pas accès au dépôt da-preview." : "Impossible de joindre GitHub. Réessaie."); }
}
$("#deconnexion").hidden = !CLE;
$("#deconnexion").addEventListener("click", () => { try { localStorage.removeItem("adsmove-qg-cle"); } catch {} location.reload(); });
const POLES = [...ETAT.poles.map((p) => ({ ...p, terrain: PLAN[p.id] ?? LIBRES.shift() })), { ...CAFE, terrain: PLAN.cafe },
  ...LIBRES.map((t, i) => ({ id: "libre" + (i + 1), nom: "Terrain libre", couleur: "#6B6B71", terrain: t, vide: true, role: "Terrain à bâtir : prêt pour le prochain pôle (conducteurs, facturation…)." }))];
const AGENTS = ETAT.agents.map((a) => ({ ...a, fait: a.role })), NOTES = ETAT.notes;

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

const ville = await construire(scene, { POLES, AGENTS, NOTES });
const { noyau, cage } = ville.cerveau;

// ---------- Agents ----------
const cafe = POLES.find((p) => p.cafe).lot, pris = new Set();
const pos = (L, x, z, y = 0.22) => L.centre.clone().add(new THREE.Vector3(x, y, z));
const dedans = (L, s) => [pos(L, s.x + 0.9, s.z), pos(L, s.x + 0.9, L.viaZ), pos(L, 0, L.viaZ), pos(L, 0, 5.7)];
// places fixes : manager d'abord, puis le bras droit, puis les employés (dans l'ordre des fiches)
const rang = (a) => (a.manager ? 0 : a.brasDroit || /^bras droit/i.test(a.titre ?? "") ? 1 : 2);
const ORDRE = new Map(); for (const p of new Set(AGENTS.map((a) => a.pole))) AGENTS.filter((a) => a.pole === p).map((a, k) => [a, k]).sort((x, y) => rang(x[0]) - rang(y[0]) || x[1] - y[1]).forEach(([a], k) => ORDRE.set(a, k));
AGENTS.forEach((a, i) => {
  const p = POLES.find((x) => x.id === a.pole), n = ORDRE.get(a);
  Object.assign(a, { p, chezLui: { L: p.lot, s: p.lot.spots[n] ?? p.lot.spots.at(-1) }, phase: Math.random() * 6, chemin: [], etat: "travaille", minuteur: 4 + Math.random() * 18, traverse: false });
  a.ici = a.chezLui; pris.add(a.ici.s); a.obj = personnage(i, p.couleur); a.obj.position.copy(pos(a.ici.L, a.ici.s.x, a.ici.s.z)); a.obj.rotation.y = a.ici.s.rot;
  const et = etiquette([a.nom], "#F4F4F2", 0.34, "#0B0B0D", "rgba(0,0,0,.15)"); et.position.y = 2.15; a.obj.add(et);
  a.parole = bulleParole("Je vais au bureau et je travaille"); a.parole.position.y = 2.4; a.parole.visible = false; a.obj.add(a.parole);
  scene.add(a.obj);
});
// ---------- Le journal réel ----------
const quand = (x) => new Date(x.date);
const nomDe = (id) => (id === "lucas" ? "Toi" : AGENTS.find((a) => a.id === id)?.nom ?? id);
/** état actuel des tâches et des demandes : la dernière ligne d'un même id gagne */
function dernier(type) { const m = new Map(); for (const x of ETAT.journal) if (x.type === type && x.id) m.set(`${x.de}:${x.id}`, { ...m.get(`${x.de}:${x.id}`), ...x, debut: m.get(`${x.de}:${x.id}`)?.debut ?? x.date }); return [...m.values()].sort((a, b) => quand(b) - quand(a)); }
const tacheEnCours = (a) => dernier("tache").find((t) => t.de === a.id && t.etat === "en cours");
const occupe = (a) => !!tacheEnCours(a);
// ---------- Le bureau : qui est au travail ----------
const DIX_MIN = 10 * 60 * 1000, ACTIVITE = new Map(); // id d'agent → date (ms) de sa dernière activité dans le journal
/** activité = tout ce qu'un agent fait ou reçoit (tâche, message, rapport, demande, question, réponse de Lucas…) */
function majActivite() {
  ACTIVITE.clear(); const ids = new Set(AGENTS.map((a) => a.id));
  for (const x of ETAT.journal) { const t = +quand(x); if (!t) continue; for (const id of [x.de, ...String(x.a ?? "").split(",")]) if (ids.has(id) && !(ACTIVITE.get(id) >= t)) ACTIVITE.set(id, t); }
  for (const a of AGENTS) a.enCours = occupe(a);
}
/** au travail : une tâche « en cours », ou une activité depuis moins de 10 minutes */
const auTravail = (a) => !!a.enCours || Date.now() - (ACTIVITE.get(a.id) ?? 0) < DIX_MIN;
const auBureau = (a) => !a.chemin.length && a.ici.s === a.chezLui.s;
// messages pour Lucas gardés de côté tant que leur agent n'est pas arrivé au bureau (clé du journal → { x, a, depuis })
const ACK = /je vais (au|à mon) bureau|bien re[çc]u/i; // l'accusé « je vais au bureau » s'affiche tout de suite, pendant que l'agent marche
/** l'agent était déjà « au bureau » quand il écrit x : tâche en cours, ou autre trace de lui dans les 10 min avant (tâche fermée, message…) → son message s'affiche tout de suite */
const dejaAuBureau = (a, x) => { const t = +quand(x); return a.enCours || ETAT.journal.some((y) => y !== x && y.de === a.id && +quand(y) <= t && t - +quand(y) < DIX_MIN); };
const retenus = new Map(), cleJ = (x) => x.date + x.de + x.texte;
let derniereImage = 0; // la 3D tourne-t-elle ? (onglet caché, téléphone en veille… : on n'attend pas l'agent)
const troisD = () => !document.hidden && performance.now() - derniereImage < 2000;
// ce que Lucas a déjà vu (gardé dans ce navigateur)
const lu = (() => { try { return JSON.parse(localStorage.getItem("adsmove-qg-lu") || "{}"); } catch { return {}; } })();
const garder = () => { try { localStorage.setItem("adsmove-qg-lu", JSON.stringify(lu)); } catch {} };
/** le fil d'un agent : ses messages et ceux de Lucas, ses demandes, et ses étapes de travail */
// la discussion ne montre que ce qui s'adresse à Lucas : le travail interne (tâches, rapports entre agents) reste dans l'onglet Tâches
const fil = (a) => ETAT.journal.filter((x) => (x.de === a.id && x.a === "lucas" && x.type !== "tache" && x.type !== "rapport" && !retenus.has(cleJ(x))) || (x.de === "lucas" && x.a === a.id && x.type !== "coche"));
const pourLucas = (x) => x.de !== "lucas" && x.a === "lucas" && x.type !== "tache" && x.type !== "rapport";
/** une question ou une demande est réglée si Lucas a répondu (même en attente de lecture par Max) */
const repondu = (q) => ETAT.journal.some((x) => x.de === "lucas" && x.id === q.id && x.a === q.de && (x.type === "reponse" || x.type === "fichier"));
const ouvertes = () => [...dernier("question"), ...dernier("demande")].filter((q) => q.a === "lucas" && q.etat === "ouverte" && !repondu(q) && !(retenus.size && ETAT.journal.some((x) => x.type === q.type && x.id === q.id && x.de === q.de && retenus.has(cleJ(x))))).sort((a, b) => quand(a) - quand(b));
/** l'état des cases du plan : la dernière coche (agent ou Lucas) gagne */
function recalculer() {
  const c = {}; for (const x of ETAT.journal) if (x.type === "coche") c[x.id] = x;
  for (const ph of ETAT.plan.phases) for (const e of ph.etapes) { const x = c[`${ph.id}/${e.id}`]; e.fait = !!(x && x.fait !== false); e.par = x?.de; e.date = x?.date; }
  majActivite(); majBadges?.();
}
const phaseActive = () => ETAT.plan.phases.find((p) => p.etapes.some((e) => !e.fait)) ?? ETAT.plan.phases.at(-1);
const aToi = () => ouvertes().length + phaseActive().etapes.filter((e) => e.qui === "lucas" && !e.fait && !e.question).length;
const nonLus = (a) => fil(a).filter((x) => pourLucas(x) && (!lu[a.id] || quand(x) > new Date(lu[a.id]))).length;

function partir(a, L, s, etatRoute, etatArrivee) {
  const de = a.ici, sortie = dedans(de.L, de.s).map((v) => ({ v })), entree = dedans(L, s).reverse().map((v) => ({ v }));
  const pts = de.L === L ? [sortie[0], sortie[1], entree[2], entree[3]] : [...sortie, ...ville.route(de.L.id, L.id), ...entree];
  pts.push({ v: pos(L, s.x, s.z) });
  pris.delete(de.s); pris.add(s); Object.assign(a, { chemin: pts, etat: etatRoute, apres: etatArrivee, ici: { L, s } });
}
const libre = (L) => { const l = L.spots.filter((s) => !pris.has(s)); return l[Math.floor(Math.random() * l.length)] || L.spots[0]; };
/** du travail arrive alors que l'agent est dehors : « Je vais au bureau et je travaille », et il y file */
function appeler(a) {
  if (a.appele || auBureau(a)) return;
  a.appele = true; a.parole.visible = true;
  if (a.ici.s === a.chezLui.s) return; // déjà en route vers son bureau
  if (a.chemin.length) a.rappel = true; // il finit son pas en cours, puis repart vers le bureau
  else partir(a, a.chezLui.L, a.chezLui.s, "va au bureau", "travaille");
}
/** l'agent est à son bureau : ses messages gardés de côté s'affichent */
function liberer(a) {
  let n = 0;
  for (const [k, r] of retenus) if (!a || r.a === a) { retenus.delete(k); n++; if (!(ouvert === r.a && vueA === "conv" && !P.hidden && $("#fil"))) notifier(r.x); }
  if (!n) return; majBadges(); rafraichirVue(); if (ouvert?.obj && vueA === "conv" && !P.hidden && $("#fil")) marquerLu(ouvert);
}
function arrive(a) {
  a.etat = a.apres; a.obj.rotation.y = a.ici.s.rot; a.obj.position.y = 0.22 + (a.ici.s.y || 0);
  if (a.ici.s === a.chezLui.s) { a.appele = a.rappel = false; a.parole.visible = false; a.etat = "travaille"; liberer(a); }
  else if (a.rappel) { a.rappel = false; return partir(a, a.chezLui.L, a.chezLui.s, "va au bureau", "travaille"); }
  if (a.etat === "consulte le cerveau") a.minuteur = 5 + Math.random() * 4;
  if (a.etat === "en pause") a.minuteur = auTravail(a) ? 0 : 10 + Math.random() * 14;
  if (a.etat === "travaille") a.minuteur = auTravail(a) ? 5 : 12 + Math.random() * 20;
}
function vivre(a, dt, t) {
  if (auTravail(a) && !a.appele && !auBureau(a)) appeler(a);
  const o = a.obj, w = a.chemin[0];
  if (w) {
    const d = w.v.clone().sub(o.position); d.y = 0; const L = d.length(), pas = (a.appele ? 5 : 3.3) * dt;
    if (L <= pas) { o.position.x = w.v.x; o.position.z = w.v.z; a.chemin.shift(); if (!a.chemin.length) return arrive(a); }
    else { d.multiplyScalar(pas / L); o.position.add(d); const cap = Math.atan2(d.x, d.z); o.rotation.y += ((((cap - o.rotation.y) % 6.283) + 9.425) % 6.283 - Math.PI) * Math.min(1, dt * 9); o.position.y += (w.v.y - o.position.y) * Math.min(1, dt * 8); }
    return o.pose("marche", t, a.phase);
  }
  o.pose(a.etat === "travaille" ? "tape" : a.etat === "consulte le cerveau" ? "lit" : a.ici.s.mode === "assis" ? "assis" : "debout", t, a.phase);
  if ((a.minuteur -= dt) > 0) return;
  const chezSoi = a.ici.s === a.chezLui.s;
  if (auTravail(a)) { if (chezSoi) { a.etat = "travaille"; a.minuteur = 5; } else appeler(a); return; } // au travail : il ne quitte pas son bureau
  if (a.etat === "travaille") Math.random() < 0.5 ? partir(a, ville.C, libre(ville.C), "va relire le cerveau", "consulte le cerveau") : partir(a, cafe, libre(cafe), "va en pause", "en pause");
  else partir(a, a.chezLui.L, a.chezLui.s, "retourne à son poste", "travaille");
}
/** où est l'agent, en mots */
function lieu(a) {
  const t = tacheEnCours(a);
  if (a.appele) return "va au bureau pour travailler";
  if (a.chemin.length) return a.ici.s === a.chezLui.s ? "rejoint son bureau" : a.ici.L === cafe ? "va en pause" : "va relire le cerveau";
  if (t) return `travaille : ${t.texte}`;
  if (auTravail(a) && a.ici.s === a.chezLui.s) return "à son bureau, au travail";
  return a.ici.s === a.chezLui.s ? "à son bureau, disponible" : a.ici.L === cafe ? "en pause, disponible" : "relit le cerveau, disponible";
}

// ---------- Interface ----------
let vue = "bureau", ouvert = null, vueA = "profil";
let citation = null; // message auquel Lucas est en train de répondre : { a: agent, date, texte }
const mailsLocaux = new Map(); // décisions sur les e-mails pas encore appliquées par Max (QG en ligne)
const P = $("#panneau");
const heure = (d) => new Date(d).toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" });
const jourHeure = (d) => { const x = new Date(d), auj = new Date().toDateString() === x.toDateString(); return auj ? heure(x) : x.toLocaleDateString("fr-BE", { day: "numeric", month: "short" }) + " " + heure(x); };
const tete = (eye) => `<div class="p-haut"><p class="eye">${eye}</p><button type="button" class="fermer" data-act="fermer" aria-label="Fermer">×</button></div>`;
const agentDe = (id) => AGENTS.find((a) => a.id === id);
const lien = (f) => (f ? `<a class="fichier" href="https://github.com/LuckyOrNot67/da-preview/blob/main/${encodeURI(f)}" target="_blank" rel="noopener">${esc(f.split("/").pop())}</a>` : "");
const ligneTache = (x) => { const a = agentDe(x.de); return `<button type="button" data-act="conv" data-id="${x.de}" style="--c:${a?.p.couleur ?? "#A2A2A8"}"><i class="pt"></i><span><b>${esc(x.texte)}</b><small>${esc(a?.nom ?? x.de)} · ${esc(a?.p.nom ?? "")}${x.fichier ? " · fichier prêt" : ""}</small></span><em class="${x.etat === "bloqué" ? "rouge" : ""}">${x.etat === "fait" ? jourHeure(x.date) : esc(x.etat)}</em></button>`; };
let discret = false; // mise à jour silencieuse : pas d'animation d'ouverture
function ouvrir(html, conv) { P.classList.toggle("conv", !!conv); P.innerHTML = html; P.hidden = false; if (discret) return; P.style.animation = "none"; void P.offsetWidth; P.style.animation = ""; }
function fermer() { P.hidden = true; P.classList.remove("conv"); ouvert = null; if (vue !== "bureau") onglet("bureau", true); }

// ---------- Discussion ----------
// Ce que Lucas écrit ici part dans le dépôt (entreprise/boite/). Les agents ne tournent que dans une session Claude :
// Max lit la boîte au début de chaque session, répond et fait suivre. La réponse revient ici.
const enAttente = `<time class="attente">Envoyé ✓</time>`;
function formReponse(q) { return `<form class="repondre" data-q="${esc(q.id)}" data-a="${esc(q.de)}" autocomplete="off"><textarea name="r" rows="1" placeholder="Ta réponse…" aria-label="Ta réponse"></textarea>${q.type === "demande" ? `<label class="plus" title="Envoyer un fichier"><input type="file" name="f" hidden>+</label>` : ""}<button type="submit" aria-label="Envoyer">↑</button></form>`; }
function carteQuestion(q, avecQui) {
  const a = agentDe(q.de), fini = repondu(q) || q.etat !== "ouverte";
  return `<div class="msg agent demande ${fini ? "reglee" : ""}" style="--c:${a?.p.couleur}"><small class="de">${avecQui ? esc(a?.nom ?? q.de) + " · " : ""}${q.type === "demande" ? "Fichier demandé" : "Question"}${fini ? " · " + (repondu(q) ? "répondu" : esc(q.etat)) : ""}</small><div class="txt q">${fmt(q.texte)}${q.pourquoi ? `<div class="pq">${fmt(q.pourquoi, false)}</div>` : ""}</div>${fini ? "" : formReponse(q)}<time>${jourHeure(q.date)}</time></div>`;
}
/** la citation d'un message en réponse (champ reponse_a = date du message cité ; citation = son début, gardé au cas où il serait introuvable) */
function citeHtml(x) {
  if (!x.reponse_a) return "";
  const o = ETAT.journal.find((y) => y.date === x.reponse_a && y.texte), txt = x.citation ?? o?.texte ?? "";
  const qui = o ? nomDe(o.de) : x.de === "lucas" ? nomDe(x.a) : "Toi";
  return `<blockquote class="cit"><b>${esc(qui)}</b>${esc(txt.slice(0, 140))}</blockquote>`;
}
function bulleHtml(x) {
  if (x.type === "question" || x.type === "demande") { const q = dernier(x.type).find((y) => y.id === x.id && y.de === x.de) ?? x; return x === ETAT.journal.find((y) => y.type === x.type && y.id === x.id && y.de === x.de) ? carteQuestion(q) : ""; }
  if (x.de === "lucas") return `<div class="msg moi">${x.type === "reponse" ? `<small class="de">Réponse</small>` : ""}${citeHtml(x)}${x.texte && x.type !== "fichier" ? `<p>${esc(x.texte)}</p>` : ""}${x.type === "fichier" ? `${x.texte && x.texte !== x.nom ? `<p>${esc(x.texte)}</p>` : ""}${lien(x.fichier)}` : ""}${x.en_attente ? enAttente : `<time>${jourHeure(x.date)}</time>`}</div>`;
  if (x.type === "message" || x.type === "rapport") return `<div class="msg agent${x.type === "message" ? " glissable" : ""}" ${x.type === "message" ? `data-d="${esc(x.date)}"` : ""}>${x.type === "rapport" ? `<small class="de">Rapport de ${esc(nomDe(x.de))}</small>` : ""}${citeHtml(x)}<div class="txt">${fmt(x.texte)}</div>${lien(x.fichier)}<time>${jourHeure(x.date)}</time></div>`;
  return `<div class="msg sys">${x.etat === "en cours" ? "Commence" : x.etat === "fait" ? "Terminé" : x.etat === "bloqué" ? "Bloqué" : esc(x.etat)} : ${esc(x.texte)} ${lien(x.fichier)} · ${jourHeure(x.date)}</div>`;
}
// en bas de la conversation : « X va au bureau… » pendant qu'il marche, puis « X travaille » une fois à son bureau
const statut = (a) => { const bosse = a.enCours || (maxOccupe && maxPour.includes(a.id)); if (!bosse) return ""; return auBureau(a) ? "travaille" : "va"; };
const statutHtml = (a) => { const e = statut(a); return e ? `<div class="msg sys ecrit">${esc(a.nom)} ${e === "va" ? "va au bureau…" : "travaille"}</div>` : ""; };
const filHtml = (a) => { const f = fil(a).map(bulleHtml).join("") + statutHtml(a); return f || `<div class="vide-b">Pas encore d'échange avec ${esc(a.nom)}. Écris-lui en dessous ou glisse un fichier : ${esc(a.nom)} le recevra tout de suite.</div>`; };
function marquerLu(a) { lu[a.id] = new Date().toISOString(); garder(); majBadges(); }
function infoBulle(t, ok = true) { const n = document.createElement("div"); n.className = "notif info" + (ok ? "" : " rouge"); n.innerHTML = `<span><b>${ok ? "Envoyé" : "Oups"}</b><small>${esc(t)}</small></span>`; pile.prepend(n); setTimeout(() => { n.classList.add("part"); setTimeout(() => n.remove(), 400); }, 6000); }
// la mise à jour automatique ne doit jamais effacer ce que Lucas est en train d'écrire
function rafraichirVue() {
  const cle = (i) => i.closest("form")?.dataset.q || i.id, actif = document.activeElement;
  const saisies = [...P.querySelectorAll("textarea[name=r], #msg")].filter((i) => i.value || i === actif).map((i) => ({ k: cle(i), v: i.value, f: i === actif, d: i.selectionStart }));
  const haut = P.scrollTop;
  discret = true; try { rafraichirVue0(); } finally { discret = false; }
  P.scrollTop = haut; P.querySelectorAll("form.repondre").forEach(peindrePj);
  for (const x of saisies) { const i = [...P.querySelectorAll("textarea[name=r], #msg")].find((j) => cle(j) === x.k); if (!i) continue; i.value = x.v; i.dispatchEvent(new Event("input", { bubbles: true })); if (x.f) { i.focus({ preventScroll: true }); try { i.setSelectionRange(x.d, x.d); } catch {} } }
}
function rafraichirVue0() {
  if (ouvert?.obj && vueA === "conv" && !P.hidden && $("#fil")) { const f = $("#fil"), bas = f.scrollHeight - f.scrollTop - f.clientHeight < 40; f.innerHTML = filHtml(ouvert); if (bas) f.scrollTop = f.scrollHeight; }
  else if (vue === "plan") panneauPlan(); else if (vue === "taches") panneauTaches(); else if (vue === "messages") panneauMessages(); else if (vue === "emails") panneauEmails();
}
async function ecrireA(a, texte, extra = {}) { await boiter({ type: "message", a: a.id, texte, ...extra }); rafraichirVue(); infoBulle(`${a.id === "max" ? "Max le lira" : `Max transmettra à ${a.nom}`} dans quelques minutes.`); }
// Pièces jointes en attente : un fichier choisi s'ajoute à la zone d'écriture (aperçu + croix) et ne part qu'avec le texte, au clic sur envoyer
const PJ = new Map(), URLS = new WeakMap(); // clé de la zone → [File]
const cleForm = (f) => f.id === "ecrire" ? "ecrire:" + ouvert?.id : f.id || `q:${f.dataset.a}/${f.dataset.q}`;
const apercu = (f) => { if (!URLS.has(f)) URLS.set(f, URL.createObjectURL(f)); return URLS.get(f); };
const libererPj = (l) => l.forEach((f) => { if (URLS.has(f)) URL.revokeObjectURL(URLS.get(f)); });
function peindrePj(f) {
  if (!f) return;
  const l = PJ.get(cleForm(f)) ?? []; let z = f.querySelector(".pj");
  if (!l.length) { z?.remove(); f.classList.remove("avec-pj"); return; }
  if (!z) { z = document.createElement("div"); z.className = "pj"; const r = f.querySelector(".rang"); if (r) r.before(z); else f.prepend(z); }
  f.classList.add("avec-pj");
  z.innerHTML = l.map((x, i) => `<div class="pj-i" title="${esc(x.name)}">${x.type.startsWith("image/") ? `<img src="${apercu(x)}" alt="">` : x.type.startsWith("video/") ? `<video src="${apercu(x)}#t=0.1" muted playsinline preload="metadata"></video>` : `<span class="ic">${esc((x.name.split(".").pop() || "fichier").slice(0, 5).toUpperCase())}</span>`}<small>${esc(x.name)}</small><button type="button" class="pj-x" data-pj-non="${i}" aria-label="Retirer ${esc(x.name)}">×</button></div>`).join("");
}
function ajouterPj(f, liste) {
  if (!f) return; const k = cleForm(f), l = PJ.get(k) ?? [];
  for (const x of liste) { if (x.size > 20e6) { infoBulle(`${x.name} dépasse 20 Mo : dépose-le plutôt sur Google Drive et envoie le lien.`, false); continue; } l.push(x); }
  PJ.set(k, l); peindrePj(f);
}
function prendrePj(f) { const k = cleForm(f), l = PJ.get(k) ?? []; PJ.delete(k); peindrePj(f); return l; }
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-pj-non]"); if (!b) return;
  const f = b.closest("form"), k = cleForm(f), l = PJ.get(k) ?? [], [x] = l.splice(+b.dataset.pjNon, 1); if (x) libererPj([x]); PJ.set(k, l); peindrePj(f);
});
/** fichier(s) + texte dans le même envoi : le texte est collé au premier fichier (une ligne « fichier » du journal par fichier) */
async function fichiersA(a, liste, id, texte = "", extra = {}) {
  let ok = false;
  for (const f of liste) {
    try { const c = await envoyerFichier(f); if (c) { await boiter({ type: "fichier", a: a.id, id, texte: !ok && texte ? texte : f.name, nom: f.name, fichier: c, ...(ok ? {} : extra) }); ok = true; } } catch {}
  }
  libererPj(liste);
  if (!ok && texte) { try { await boiter({ type: id ? "reponse" : "message", a: a.id, id, texte, ...extra }); } catch {} }
  rafraichirVue();
  if (ok) infoBulle(a.id === "max" ? "Max le lira dans quelques minutes." : `Envoyé à ${a.nom}.`);
}
// notifications : au chargement et à chaque mise à jour du journal
const pile = document.createElement("div"); pile.className = "notifs"; pile.setAttribute("aria-live", "polite"); document.body.append(pile);
function notifier(x) {
  const a = agentDe(x.de); if (!a) return;
  const n = document.createElement("button"); n.type = "button"; n.className = "notif"; n.dataset.act = "conv"; n.dataset.id = a.id; n.style.setProperty("--c", a.p.couleur);
  const t = x.type === "demande" ? `Fichier demandé : ${x.texte}` : x.type === "question" ? `Question : ${x.texte}` : x.type === "tache" ? `${x.etat === "fait" ? "Terminé" : "Bloqué"} : ${x.texte}` : x.texte;
  n.innerHTML = `<b class="av">${esc(a.nom[0])}</b><span><b>${esc(a.nom)}</b><small>${esc(t)}</small></span>`;
  pile.prepend(n); while (pile.children.length > 3) pile.lastChild.remove();
  setTimeout(() => { n.classList.add("part"); setTimeout(() => n.remove(), 400); }, 9000);
}
function majBadges() {
  if (!AGENTS?.[0]?.p) return;
  const total = AGENTS.reduce((s, a) => s + nonLus(a), 0), b = $("#nb-msg");
  b.textContent = total; b.hidden = !total; document.title = (total ? `(${total}) ` : "") + "adsmove · QG";
  const c = $("#nb-conv"); if (c && ouvert?.obj) { const n = nonLus(ouvert); c.textContent = n || ""; c.hidden = !n; }
  const n = aToi(), bp = $("#nb-plan"); bp.textContent = n; bp.hidden = !n;
  const nm = aValider(), bm = $("#nb-mail"); bm.textContent = nm; bm.hidden = !nm;
}
function panneauMessages() {
  const der = (a) => fil(a).at(-1), L = [...AGENTS].sort((x, y) => (der(y) ? quand(der(y)) : 0) - (der(x) ? quand(der(x)) : 0));
  ouvrir(`${tete("Messages")}<h2>Discussions</h2><p class="lead">Une discussion par agent : leurs messages, leurs questions et leurs étapes de travail. Les nouveautés arrivent en notification.</p>
    <div class="liste convs">${L.map((a) => { const m = der(a), n = nonLus(a); return `<button type="button" data-act="conv" data-id="${a.id}" style="--c:${a.p.couleur}"><b class="av">${esc(a.nom[0])}</b><span><b>${esc(a.nom)}</b><small>${m ? esc((m.de === "lucas" ? "Toi : " : "") + m.texte) : esc(a.titre)}</small></span>${n ? `<em class="pastille">${n}</em>` : m ? `<em>${jourHeure(m.date)}</em>` : ""}</button>`; }).join("")}</div>`);
}
// ---------- Plan de suivi ----------
const quiHtml = (q) => { const a = agentDe(q); return q === "lucas" ? `<em class="resp moi">Toi</em>` : `<em class="resp" style="--c:${a?.p.couleur ?? "#A2A2A8"}">${esc(a?.nom ?? q)}</em>`; };
// étape « à toi » qui se règle en répondant à une question : pas de case, on renvoie vers la question
function etapeQuestion(ph, e) {
  const [de, id] = e.question.split("/"), q = dernier("question").find((x) => x.de === de && x.id === id), r = q && repondu(q);
  const etat = e.fait ? "Fait" : r ? "Répondu · l'équipe s'en occupe" : q && q.etat === "ouverte" ? "Réponds à la question de " + nomDe(de) + " (en haut, « À toi maintenant »)" : "En attente";
  return `<div class="etape ${e.fait ? "faite" : ""}"><span class="rond">${e.fait || r ? "✓" : "?"}</span><span><b>${esc(e.texte)}</b>${e.detail ? `<small>${esc(e.detail)}</small>` : ""}<small class="par">${esc(etat)}</small></span>${quiHtml(e.qui)}</div>`;
}
function etapeHtml(ph, e) {
  if (e.question) return etapeQuestion(ph, e);
  return `<label class="etape ${e.fait ? "faite" : ""} ${e.qui === "lucas" && !e.fait ? "a-toi" : ""}"><input type="checkbox" data-coche="${esc(ph.id)}/${esc(e.id)}" ${e.fait ? "checked" : ""}><span><b>${esc(e.texte)}</b>${e.detail ? `<small>${esc(e.detail)}</small>` : ""}${e.fait && e.par ? `<small class="par">Coché par ${esc(nomDe(e.par))} · ${jourHeure(e.date)}</small>` : ""}</span>${quiHtml(e.qui)}</label>`;
}
function panneauPlan() {
  const Q = ouvertes(), act = phaseActive(), miennes = act.etapes.filter((e) => e.qui === "lucas" && !e.fait && !e.question);
  ouvrir(`${tete("Plan de suivi")}<h2>Plan</h2><p class="lead">Une phase après l'autre. Les infos à donner (e-mail, téléphone…) : tu réponds aux questions ci-dessous, l'équipe les range et les met sur le site, la signature et les devis. Les cases « Toi » sont des actions à faire toi-même : coche-les quand c'est fait. Les autres, ce sont les agents qui les cochent.</p>
    <h3>À toi maintenant <em class="pastille" ${Q.length + miennes.length ? "" : "hidden"}>${Q.length + miennes.length}</em></h3>
    ${Q.length || miennes.length ? `<div class="atoi">${Q.map((q) => carteQuestion(q, true)).join("")}${miennes.length ? `<div class="etapes">${miennes.map((e) => etapeHtml(act, e)).join("")}</div>` : ""}</div>` : `<div class="vide-b">Rien à faire de ton côté pour l'instant.</div>`}
    ${ETAT.plan.phases.map((ph, i) => { const n = ph.etapes.filter((e) => e.fait).length, t = ph.etapes.length, p = POLES.find((x) => x.id === ph.pole);
      return `<details class="phase" ${ph === act ? "open" : ""} style="--c:${p?.couleur ?? "#6B6B71"}"><summary><b>${i + 1}. ${esc(ph.nom)}</b><span class="barre-p"><i style="width:${t ? (n / t) * 100 : 0}%"></i></span><em>${ph === act ? "en cours · " : n === t && t ? "fait · " : "à venir · "}${n}/${t}</em></summary><p class="fine">${esc(ph.but ?? "")}</p><div class="etapes">${ph.etapes.map((e) => etapeHtml(ph, e)).join("")}</div></details>`; }).join("")}`);
}
P.addEventListener("change", async (e) => {
  const c = e.target.closest("[data-coche]");
  if (c) { try { await boiter({ type: "coche", id: c.dataset.coche, fait: c.checked }); } catch { c.checked = !c.checked; } rafraichirVue(); return; }
  if (e.target.name === "f") { ajouterPj(e.target.closest("form.repondre"), [...e.target.files]); e.target.value = ""; }
  if (e.target.id === "fichiers") { ajouterPj(e.target.closest("form"), [...e.target.files]); e.target.value = ""; }
});
function ficheAgent(a, sansVol, mode = "profil") {
  ouvert = a; vueA = mode; const t = dernier("tache").filter((x) => x.de === a.id).slice(0, 6), outils = `<div class="tags">${a.outils.map((o) => `<span class="tag">${esc(o)}</span>`).join("")}<span class="tag mono">${esc(a.modele)}</span></div>`;
  if (mode === "conv") {
    ouvrir(`<div class="c-haut" style="--c:${a.p.couleur}"><button type="button" class="fermer" data-act="profil" data-id="${a.id}" aria-label="Retour au profil">←</button><b class="av">${esc(a.nom[0])}</b><span><b>${esc(a.nom)}</b><small id="etat-a">${esc(a.titre)} · ${esc(lieu(a))}</small></span><button type="button" class="fermer" data-act="fermer" aria-label="Fermer">×</button></div>
      ${outils}
      <div class="chat" style="--c:${a.p.couleur}"><div class="fil" id="fil">${filHtml(a)}</div>
        <form class="ecrire" id="ecrire" autocomplete="off"><div class="cite" id="cite" hidden></div><div class="rang"><label class="plus" title="Envoyer des fichiers"><input type="file" id="fichiers" multiple hidden>+</label><textarea id="msg" rows="1" placeholder="Écrire à ${esc(a.nom)}…" aria-label="Message"></textarea><button type="submit" aria-label="Envoyer">↑</button></div></form>
        <div class="depot">Dépose tes fichiers ici</div></div>`, true);
    if (citation && citation.a !== a.id) citation = null;
    majCite(); peindrePj($("#ecrire"));
    const f = $("#fil"); f.scrollTop = f.scrollHeight; if (matchMedia("(hover:hover)").matches) $("#msg").focus({ preventScroll: true });
    marquerLu(a);
  } else {
    const n = nonLus(a);
    ouvrir(`${tete(`Agent · ${esc(a.p.nom)}${a.manager ? " · manager" : ""}`)}
      <div class="qui" style="--c:${a.p.couleur}"><b class="av">${esc(a.nom[0])}</b><div><h2>${esc(a.nom)}</h2><span id="etat-a">${esc(a.titre)} · ${esc(lieu(a))}</span></div></div>
      <button type="button" class="btn conv-btn" data-act="conv" data-id="${a.id}">Discuter avec ${esc(a.nom)}<em class="pastille" id="nb-conv" ${n ? "" : "hidden"}>${n || ""}</em></button>
      <p class="lead">${esc(a.fait)}</p>
      <h3>Outils</h3>${outils}
      <h3>Tâches</h3>${t.length ? `<div class="liste">${t.map(ligneTache).join("")}</div>` : `<div class="vide-b">Pas encore de tâche pour ${esc(a.nom)}.</div>`}
      <h3>Se déclenche quand</h3><p class="lead">${esc(a.declencheur)}</p>
      <h3>Ce qu'il lit dans le cerveau</h3><div class="tags">${a.lit.map((n) => `<button type="button" class="tag mono" data-act="note" data-n="${esc(n)}">${esc(n)}</button>`).join("")}</div>`);
  }
  majBadges(); suivi = a; if (!sansVol) viser(a.obj.position, 16);
}
P.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (e.target.id === "ecrire") {
    const t = $("#msg").value.trim(), a = ouvert; if (!t && !(PJ.get(cleForm(e.target))?.length)) return; $("#msg").value = "";
    const extra = citation && citation.a === a.id ? { reponse_a: citation.date, citation: citation.texte } : {}, pj = prendrePj(e.target);
    citation = null; majCite(); if (pj.length) await fichiersA(a, pj, undefined, t, extra); else await ecrireA(a, t, extra);
  }
  if (e.target.matches("form.refus")) { const t = e.target.r.value.trim(); e.target.r.disabled = true; await decider(e.target.dataset.q, "refuse", t); rafraichirVue(); return; }
  if (e.target.matches("form.repondre")) { const t = e.target.r.value.trim(), nb = PJ.get(cleForm(e.target))?.length; if (!t && !nb) return; e.target.r.disabled = true; if (nb) { await fichiersA(agentDe(e.target.dataset.a), prendrePj(e.target), e.target.dataset.q, t); return; } try { await boiter({ type: "reponse", id: e.target.dataset.q, a: e.target.dataset.a, texte: t }); infoBulle(`Réponse envoyée à ${nomDe(e.target.dataset.a)}.`); } catch {} rafraichirVue(); }
});
for (const ev of ["dragenter", "dragover"]) P.addEventListener(ev, (e) => { if (!ouvert?.obj) return; e.preventDefault(); P.classList.add("glisse"); });
P.addEventListener("dragleave", (e) => { if (!P.contains(e.relatedTarget)) P.classList.remove("glisse"); });
P.addEventListener("drop", (e) => { if (!ouvert?.obj) return; e.preventDefault(); P.classList.remove("glisse"); if (vueA !== "conv") ficheAgent(ouvert, true, "conv"); ajouterPj($("#ecrire"), [...e.dataTransfer.files]); });
addEventListener("dragover", (e) => e.preventDefault()); addEventListener("drop", (e) => e.preventDefault());
// ---------- Glisser un message vers la droite pour y répondre (comme iMessage) ----------
const SEUIL = 56; // en pixels : au-delà, on lâche et la réponse s'ouvre
function tirer(m, t) { m.style.setProperty("--t", t + "px"); m.style.setProperty("--k", Math.min(1, t / SEUIL).toFixed(2)); m.style.transform = t ? `translateX(${t}px)` : ""; }
function majCite() {
  const c = $("#cite"); if (!c) return; c.hidden = !citation;
  c.innerHTML = citation ? `<span><b>Réponse à ${esc(nomDe(citation.de))}</b><i>${esc(citation.texte)}</i></span><button type="button" data-act="cite-non" aria-label="Annuler la réponse">×</button>` : "";
}
function repondreA(date) {
  const x = ETAT.journal.find((y) => y.date === date && y.type === "message" && y.de === ouvert?.id); if (!x || !ouvert?.obj) return;
  citation = { a: ouvert.id, de: x.de, date: x.date, texte: x.texte.slice(0, 140) }; majCite(); $("#msg")?.focus({ preventScroll: true });
}
let tire = null;
P.addEventListener("pointerdown", (e) => {
  const m = e.target.closest?.(".msg.glissable"); if (!m || (e.pointerType === "mouse" && e.button !== 0)) return;
  tire = { m, x: e.clientX, y: e.clientY, t: 0, actif: false, id: e.pointerId };
});
P.addEventListener("pointermove", (e) => {
  if (!tire || e.pointerId !== tire.id) return;
  const dx = e.clientX - tire.x, dy = e.clientY - tire.y;
  if (!tire.actif) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { tire = null; return; } // c'est un défilement vertical
    if (dx < 8) return;
    tire.actif = true; tire.m.classList.add("tire"); getSelection()?.removeAllRanges(); try { tire.m.setPointerCapture(e.pointerId); } catch {}
  }
  tire.t = Math.max(0, Math.min(90, dx * 0.7)); tirer(tire.m, tire.t);
});
const finGlisse = (e) => {
  if (!tire || e.pointerId !== tire.id) return;
  const { m, t, actif } = tire; tire = null; if (!actif) return;
  m.classList.remove("tire"); tirer(m, 0); if (e.type === "pointerup" && t >= SEUIL * 0.7) repondreA(m.dataset.d);
};
P.addEventListener("pointerup", finGlisse); P.addEventListener("pointercancel", finGlisse);
// pavé tactile (deux doigts vers la droite) : même geste, sans clic
{ let cumul = 0, lock = false, minuteur = 0, cible = null;
  P.addEventListener("wheel", (e) => {
    const m = e.target.closest?.(".msg.glissable"); if (!m || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); if (cible !== m) { if (cible) tirer(cible, 0); cible = m; cumul = 0; lock = false; }
    cumul = Math.max(0, cumul - e.deltaX); m.classList.add("tire"); tirer(m, Math.min(90, cumul * 0.7));
    if (!lock && cumul * 0.7 >= SEUIL) { lock = true; repondreA(m.dataset.d); }
    clearTimeout(minuteur); minuteur = setTimeout(() => { m.classList.remove("tire"); tirer(m, 0); cumul = 0; lock = false; cible = null; }, 160);
  }, { passive: false });
}

// ---------- E-mails à valider (entreprise/courriers/) ----------
const COURRIERS = () => (ETAT.courriers ?? []).map((c) => { const o = mailsLocaux.get(c.id); return o && c.etat === "a_valider" ? { ...c, etat: o.etat, mot: o.mot, attente: true } : c; });
const aValider = () => COURRIERS().filter((c) => c.etat === "a_valider").length;
async function decider(id, decision, mot = "") {
  const c = (ETAT.courriers ?? []).find((x) => x.id === id); if (!c) return;
  if (LOCAL) {
    const r = await fetch("/api/courrier", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, decision, mot }) }).catch(() => null);
    if (!r?.ok) { infoBulle("Le serveur local ne répond pas : relance python3 outils/local.py.", false); return; }
    Object.assign(c, await r.json());
  } else {
    try { await boiter({ type: "courrier", id, decision, mot }); } catch { return; }
    mailsLocaux.set(id, { etat: decision, mot });
  }
  infoBulle(decision === "valide" ? (LOCAL ? "OK, l'e-mail part." : "Validé : il partira depuis ton Mac.") : "Noté : l'agent le revoit.");
  majBadges();
}
function carteMail(c) {
  const a = agentDe(c.agent), tag = { a_valider: "À valider", valide: "Validé", envoye: "Envoyé", refuse: "À revoir" }[c.etat] ?? c.etat;
  const statut = c.etat === "valide" ? (c.erreur ? `<p class="mail-st rouge-t">${esc(c.erreur)}</p>` : `<p class="mail-st">${c.attente ? "Validé : enregistrement en cours." : LOCAL ? "Validé : l'envoi part dans quelques secondes." : "Validé : il partira depuis ton Mac, quand le QG local est ouvert."}</p>`)
    : c.etat === "envoye" ? `<p class="mail-st">Envoyé ${c.date_envoi ? jourHeure(c.date_envoi) : ""}</p>`
    : c.etat === "refuse" ? `<p class="mail-st">${c.attente ? "Enregistrement en cours. " : ""}${c.mot ? `Ton mot : « ${esc(c.mot)} »` : "Renvoyé à l'agent pour qu'il le revoie."}</p>`
    : c.erreur ? `<p class="mail-st rouge-t">${esc(c.erreur)}</p>` : "";
  const actions = c.etat === "a_valider" ? `<div class="mail-actions"><button type="button" class="btn" data-act="mail-ok" data-id="${esc(c.id)}">OK, envoie</button><button type="button" class="btn mail-non" data-act="mail-non" data-id="${esc(c.id)}">Non / à revoir</button></div>
    <form class="refus" data-q="${esc(c.id)}" autocomplete="off" hidden><textarea name="r" rows="1" placeholder="Un petit mot pour ${esc(a?.nom ?? "l'agent")} (facultatif)…" aria-label="Un petit mot"></textarea><button type="submit" aria-label="Renvoyer à l'agent">↑</button></form>` : "";
  return `<article class="mail ${c.etat}" style="--c:${a?.p.couleur ?? "#A2A2A8"}"><div class="mail-haut"><b>${esc(c.objet)}</b><em class="mail-tag">${tag}</em></div>
    <dl><dt>De</dt><dd>${esc(c.de)}</dd><dt>À</dt><dd>${esc(c.a)}</dd></dl><div class="mail-corps">${esc(c.corps)}</div>
    <small class="mail-par">Préparé par ${esc(a?.nom ?? c.agent)} · ${jourHeure(c.date)}</small>${statut}${actions}</article>`;
}
function panneauEmails() {
  const L = COURRIERS(), att = L.filter((c) => c.etat === "a_valider"), autres = L.filter((c) => c.etat !== "a_valider").sort((x, y) => new Date(y.date) - new Date(x.date));
  ouvrir(`${tete("E-mails")}<h2>E-mails</h2><p class="lead">Les e-mails préparés par les agents. Rien ne part sans ton OK, et tu en reçois une copie dans la boîte principale.</p>
    <h3>À valider <em class="pastille" ${att.length ? "" : "hidden"}>${att.length}</em></h3>${att.length ? att.map(carteMail).join("") : `<div class="vide-b">Aucun e-mail n'attend ta validation.</div>`}
    ${autres.length ? `<h3>Déjà traités</h3>${autres.map(carteMail).join("")}` : ""}`);
}

// rechargement du journal toutes les 60 s : les nouveautés deviennent des notifications
let vus = new Set(ETAT.journal.map((x) => x.date + x.de + x.texte));
let signature = "";
// voyants en haut à droite (mode local) : mise à jour locale + sauvegarde GitHub (clic = sauvegarder maintenant)
const hhmm = (t) => (t ? new Date(t * 1000).toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" }) : "jamais");
function majSynchro(s) {
  const b = $("#synchro"); if (!b) return; b.hidden = false; const g = s.sauvegarde || {};
  $("#sy-local").innerHTML = `<i class="ok"></i>Local à jour · ${hhmm(s.maj_locale)}`;
  const gh = $("#sy-github"); gh.classList.toggle("tourne", !!g.en_cours); gh.classList.toggle("ko", !!g.erreur && !g.en_cours);
  gh.innerHTML = g.en_cours ? `<i class="roue"></i>GitHub · sauvegarde…` : `<i class="${g.erreur ? "ko" : "ok"}"></i>GitHub · ${g.erreur ? "à refaire" : hhmm(g.derniere)}`;
  gh.title = g.erreur ? `Dernière sauvegarde impossible : ${g.erreur}. Clique pour réessayer.` : "Sauvegardé automatiquement au plus une fois par heure quand tu travailles. Clique pour sauvegarder maintenant.";
}
document.addEventListener("click", (e) => { if (e.target.closest("#sy-github")) fetch("/api/sauver", { method: "POST" }).then(() => infoBulle("Sauvegarde GitHub lancée.")); });
async function rafraichir() {
  try {
    if (LOCAL) { const s = await (await fetch("/api/etat", { cache: "no-store" })).json(); majSynchro(s); const o = !!s.occupe, p = Array.isArray(s.pour) ? s.pour : []; if (o !== maxOccupe || p.join() !== maxPour.join()) { maxOccupe = o; maxPour = p; signature = ""; } }
    const e = await charger(), sig = `${e.journal.length}|${e.journal.at(-1)?.date}|${e.notes.length}|${maxOccupe}|${(e.courriers ?? []).map((c) => c.id + c.etat + (c.erreur ?? "")).join(",")}`;
    if (sig === signature) return; // rien de neuf : on ne touche pas à l'écran
    signature = sig; ETAT.journal = e.journal; ETAT.notes = e.notes; ETAT.plan = e.plan; ETAT.courriers = e.courriers ?? []; recalculer();
    for (const x of ETAT.journal) { const k = cleJ(x); if (!vus.has(k)) { vus.add(k); const a = agentDe(x.de); if (!a || !pourLucas(x)) continue;
      if (troisD() && !auBureau(a) && !dejaAuBureau(a, x) && !ACK.test(x.texte)) { retenus.set(k, { x, a, depuis: Date.now() }); appeler(a); continue; } // il répond une fois arrivé au bureau
      if (!(ouvert === a && vueA === "conv" && !P.hidden && $("#fil"))) notifier(x); } }
    majBadges(); rafraichirVue(); if (ouvert?.obj && vueA === "conv" && !P.hidden && $("#fil")) marquerLu(ouvert);
  } catch {}
}
setInterval(rafraichir, LOCAL ? 2000 : 20000); addEventListener("focus", rafraichir);
// filet de sécurité : un message gardé de côté s'affiche quand même si la 3D s'arrête (onglet caché, veille) ou au bout de 2 minutes
let sigStatut = "";
setInterval(() => { const sg = ouvert?.obj ? ouvert.id + statut(ouvert) : ""; if (sg !== sigStatut) { sigStatut = sg; rafraichirVue(); } }, 500);
setInterval(() => { const L = new Set([...retenus.values()].filter((r) => auBureau(r.a) || !troisD() || Date.now() - r.depuis > 120000).map((r) => r.a)); L.forEach(liberer); }, 1000);
// au chargement : les non-lus en notification (les 3 plus récents)
setTimeout(() => AGENTS.flatMap((a) => fil(a).filter((x) => pourLucas(x) && (!lu[a.id] || quand(x) > new Date(lu[a.id])))).sort((a, b) => quand(a) - quand(b)).slice(-3).forEach(notifier), 1200);
function fichePole(p) {
  ouvert = p; const A = AGENTS.filter((a) => a.pole === p.id).sort((x, y) => y.manager - x.manager), ici = AGENTS.filter((a) => a.ici.L === p.lot && !a.chemin.length);
  const liste = p.cafe ? ici : A;
  ouvrir(`${tete(p.vide ? "Terrain" : "Pôle")}<h2>${esc(p.nom)}</h2><p class="lead">${esc(p.role)}</p>
    ${p.vide ? `<div class="vide-b"><b>Terrain à bâtir</b>Dis à Max quel pôle créer ici : il construit le bâtiment et y installe l'équipe.</div>`
      : `<h3>${p.cafe ? "Ici maintenant" : "Équipe"}</h3>${liste.length ? `<div class="liste">${liste.map((a) => `<button type="button" data-act="agent" data-id="${a.id}" style="--c:${a.p.couleur}"><i class="pt"></i><span><b>${esc(a.nom)}${a.manager ? " · manager" : ""}</b><small>${esc(a.titre)}</small></span><em>${auTravail(a) ? "au travail" : "disponible"}</em></button>`).join("")}</div>` : `<div class="vide-b">Personne pour l'instant.</div>`}`}`);
  suivi = null; viser(p.lot.centre, 34);
}
function panneauTaches() {
  const T = dernier("tache"), D = dernier("demande").filter((x) => x.etat === "ouverte"), enCours = T.filter((x) => x.etat === "en cours" || x.etat === "bloqué"), finies = T.filter((x) => x.etat === "fait" || x.etat === "annulé");
  ouvrir(`${tete("Journal réel")}<h2>Tâches</h2><p class="lead">Ce que font vraiment les agents, d'après leur journal. Clique une ligne pour ouvrir la discussion.</p>
    <button type="button" class="btn sec" data-vue="plan">Ce qu'on attend de toi : ${aToi()}</button>
    <h3>En cours</h3>${enCours.length ? `<div class="liste">${enCours.map(ligneTache).join("")}</div>` : `<div class="vide-b">Aucune tâche en cours.</div>`}
    <h3>Terminées</h3>${finies.length ? `<div class="liste">${finies.map(ligneTache).join("")}</div>` : `<div class="vide-b">Rien de terminé pour l'instant.</div>`}`);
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
  if (v === "taches") panneauTaches(); else if (v === "plan") panneauPlan(); else if (v === "messages") panneauMessages(); else if (v === "emails") panneauEmails(); else if (v === "cerveau") panneauCerveau(); else { P.hidden = true; ouvert = null; suivi = null; viser(new THREE.Vector3(0, 0, 6), 185); }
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
  if (a === "agent") { onglet("bureau", true); ficheAgent(agentDe(el.dataset.id)); }
  if (a === "conv" || a === "profil") { const ag = agentDe(el.dataset.id); if (!ag) return; if (el.classList.contains("notif")) el.remove(); onglet("bureau", true); ficheAgent(ag, a === "profil" || ouvert === ag, a); }
  if (a === "note") { onglet("cerveau", true); panneauCerveau(el.dataset.n); }
  if (a === "cite-non") { citation = null; majCite(); }
  if (a === "mail-non") { const f = el.closest(".mail")?.querySelector("form.refus"); if (f) { f.hidden = false; f.r.focus(); } }
  if (a === "mail-ok") {
    if (!el.dataset.pret) { // deux appuis : un envoi ne se rattrape pas
      el.dataset.pret = "1"; el.textContent = "Sûr ? Appuie encore pour envoyer"; setTimeout(() => { if (el.isConnected) { delete el.dataset.pret; el.textContent = "OK, envoie"; } }, 5000); return;
    }
    el.disabled = true; decider(el.dataset.id, "valide").then(rafraichirVue);
  }
});
// barre du bas : un message pour Max, qui le confie au bon agent
$("#mission").addEventListener("submit", async (e) => {
  e.preventDefault(); const t = $("#m-texte").value.trim(); if (!t && !(PJ.get("mission")?.length)) return; $("#m-texte").value = "";
  const pj = prendrePj(e.currentTarget), m = agentDe("max"); onglet("bureau", true); ficheAgent(m, false, "conv");
  if (pj.length) await fichiersA(m, pj, undefined, t); else await ecrireA(m, t);
});
$("#m-fichiers").addEventListener("change", (e) => { ajouterPj($("#mission"), [...e.target.files]); e.target.value = ""; });
recalculer();

// clic et survol dans la scène
const rayon = new THREE.Raycaster(), souris = new THREE.Vector2(), bulle = $("#bulle"), ecran = new THREE.Vector3(); let bas = null, vise = null;
const halo = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 40), new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); halo.rotation.x = -Math.PI / 2; halo.visible = false; scene.add(halo);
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
canvas.addEventListener("pointermove", (e) => { if (e.buttons) { vise = null; return (bulle.hidden = true); } const h = toucher(e); vise = h?.agent ?? null; canvas.style.cursor = h ? "pointer" : ""; bulle.hidden = !vise; if (vise) { bulle.textContent = `${vise.nom} · ${lieu(vise)}`; bulle.style.left = e.clientX + "px"; bulle.style.top = e.clientY + "px"; } });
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
const horloge = new THREE.Clock(), decal = new THREE.Vector3(); let compteVu = "";
function boucle() {
  const dt = Math.min(horloge.getDelta(), 0.05), t = horloge.elapsedTime; derniereImage = performance.now();
  if (!calme) { noyau.rotation.y = t * 0.35; noyau.rotation.x = t * 0.18; cage.rotation.y = -t * 0.12; noyau.position.y = cage.position.y = 2.9 + Math.sin(t * 1.1) * 0.12; }
  for (const a of AGENTS) vivre(a, dt, t);
  ville.circuler(dt, AGENTS); clavier(dt);
  if (vol) { vol.t = Math.min(1, vol.t + dt / 1.0); const k = 1 - Math.pow(1 - vol.t, 4); ctrl.target.lerpVectors(vol.c0, vol.c1, k); cam.position.lerpVectors(vol.p0, vol.p1, k); if (vol.t >= 1) vol = null; }
  else if (suivi?.chemin.length) { const d = suivi.obj.position.clone().setY(0.8).sub(ctrl.target).multiplyScalar(Math.min(1, dt * 3)); ctrl.target.add(d); cam.position.add(d); }
  ctrl.update();
  { const d = cam.position.distanceTo(ctrl.target), n = Math.max(0.3, d / 30); if (Math.abs(n - cam.near) > n * 0.08) { cam.near = n; cam.far = 1400; cam.updateProjectionMatrix(); } }
  // on reste dans le périmètre de la ville, sans jamais changer l'angle de vue : la caméra suit le même décalage que son point de visée
  { const c = ctrl.target, r = Math.hypot(c.x, c.z), k = r > ville.R ? ville.R / r : 1; decal.set(c.x * k - c.x, (vol ? c.y : 0.8) - c.y, c.z * k - c.z); if (decal.lengthSq() > 1e-8) { c.add(decal); cam.position.add(decal); } }
  const cible = vise ?? (ouvert?.obj ? ouvert : null); halo.visible = !!cible; if (cible) { halo.position.set(cible.obj.position.x, cible.obj.position.y + 0.025, cible.obj.position.z); halo.scale.setScalar(vise ? 1.15 + Math.sin(t * 5) * 0.08 : 1); }
  const actifs = AGENTS.filter(auTravail).length, txt = `${AGENTS.length} agents · ${actifs} au travail`;
  if (txt !== compteVu) { $("#compte").textContent = compteVu = txt; if (ouvert?.cafe) fichePole(ouvert); }
  if (ouvert?.obj) { const e = $("#etat-a"), v = `${ouvert.titre} · ${lieu(ouvert)}`; if (e && e.textContent !== v) e.textContent = v; }
  if (compo) compo.render(); else rendu.render(scene, cam);
  requestAnimationFrame(boucle);
}
boucle();
window.__qg = { AGENTS, ETAT, partir, ville, cam, ctrl, libre, cafe, retenus, auTravail, auBureau, appeler, rafraichir, recalculer, pas: (n) => { let t = horloge.elapsedTime; for (let i = 0; i < n; i++) { t += 0.05; for (const a of AGENTS) vivre(a, 0.05, t); ville.circuler(0.05, AGENTS); } } };
