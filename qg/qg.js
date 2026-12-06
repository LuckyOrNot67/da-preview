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
import { personnage } from "./perso.js?v=20261205c";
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
    h += `<span class="${n === 0 && premiere ? "l1" : "ln"}">${gras(t)}</span>`; n++;
  }
  ferme(); return h;
}
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
// ---------- Le dépôt privé : lecture et écriture avec la clé de Lucas ----------
const API = "https://api.github.com/repos/LuckyOrNot67/da-preview/contents/", enLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
// sur le Mac de Lucas (python3 outils/local.py) : tout passe en direct, sans GitHub ni clé
let maxOccupe = false, maxPour = [], maxStatut = "";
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
  scene.add(a.obj);
});
// ---------- Le journal réel ----------
const quand = (x) => new Date(x.date);
const nomDe = (id) => (id === "lucas" ? "Toi" : AGENTS.find((a) => a.id === id)?.nom ?? id);
/** état actuel des tâches et des demandes : la dernière ligne d'un même id gagne */
const FAIT = new Set(["fini", "finie", "faite", "terminé", "terminée"]); // synonymes de « fait » (correctif Malo)
const etatNorm = (e) => (FAIT.has(String(e ?? "").trim().toLowerCase()) ? "fait" : e);
// Un cycle va de la 1re ligne d'un id jusqu'à « fait »/« annulé » ; un id rouvert repart de zéro (bug « En cours · 3 h », 2026-12-05).
// entree = 1re ligne du cycle (rang de pile) ; debut = 1re ligne « en cours » du cycle (durée affichée ; « bloqué » puis « en cours » la garde).
// Même règle que cycle_tache() de outils/qg.py.
const clos = (e) => e === "fait" || e === "annulé";
function dernier(type) { const m = new Map(); for (const x of ETAT.journal) if (x.type === type && x.id) { const k = `${x.de}:${x.id}`, av = m.get(k), cy = av && !clos(av.etat) ? av : undefined, etat = etatNorm(x.etat); m.set(k, { ...cy, ...x, etat, entree: cy?.entree ?? x.date, debut: cy?.debut ?? (etat === "en cours" ? x.date : undefined) }); } return [...m.values()].sort((a, b) => quand(b) - quand(a)); }
const tacheEnCours = (a) => dernier("tache").find((t) => t.de === a.id && t.etat === "en cours");
const occupe = (a) => !!tacheEnCours(a);
/** « sans nouvelle depuis X » : tâche « en cours » mais l'agent n'a rien écrit depuis 20 min. Calculé ICI, à l'heure qu'il est
 * (même règle que taches_suspectes() de qg.py) : sinon le chiffre reste figé tant que le journal ne bouge pas (bug vu par Lucas, 2026-12-04). */
const SEUIL_SN = 20 * 60000;
// dernière activité : ses propres lignes (jamais les lignes auto du QG), les fichiers modifiés vus par le QG local
// (derniere_activite des lignes auto, et /api/etat.taches en direct). Même règle que taches_suspectes() de qg.py.
let ACTIVITE = {};
const derniereDe = (id) => { let d = ACTIVITE[id] ?? 0; for (const x of ETAT.journal) { const q = x.auto ? x.pour === id && x.derniere_activite : x.de === id && x.date; if (q) d = Math.max(d, +new Date(q) || 0); } return d ? new Date(d).toISOString() : null; };
const silence = (id) => { const d = id && id !== "max" && id !== "lucas" ? derniereDe(id) : null; return d && Date.now() - new Date(d) >= SEUIL_SN ? d : null; };
/** le texte « sans nouvelle depuis … », avec une durée qui avance toute seule (data-depuis, voir le minuteur plus bas) */
const snTexte = (d, html) => (html ? `sans nouvelle depuis <span data-depuis="${esc(d)}">${duree(d)}</span> · dernière activité ${heure(d)}` : `sans nouvelle depuis ${duree(d)} · dernière activité ${heure(d)}`);
/** pour une tâche du journal : son texte si elle est « en cours » et son agent silencieux, sinon null */
const snTache = (x, html) => { if (etatNorm(x.etat) !== "en cours") return null; const d = silence(x.de); return d ? snTexte(d, html) : null; };
/** pour un agent : « sans nouvelle depuis … » s'il a une tâche en cours et ne donne plus signe de vie, sinon null */
const snAgent = (a, html) => (tacheEnCours(a) ? snTache({ de: a.id, etat: "en cours" }, html) : null);
// ---------- Le bureau : règle unique (Lucas, 2026-12-04) ----------
// Un agent (Max compris) est à son bureau si et seulement si il a une tâche « en cours ». Sans tâche, il se balade librement dans la ville.
function majActivite() { for (const a of AGENTS) a.enCours = occupe(a); }
const auTravail = (a) => !!a.enCours;
const auPoste = auTravail;
const auBureau = (a) => !a.chemin.length && a.ici.s === a.chezLui.s;
// réponses à Lucas pas encore affichées (« X est en train d'écrire… ») : clé du journal → { x, a }. Cachées du fil tant que la file de l'agent ne les a pas montrées.
const retenus = new Map(), cleJ = (x) => x.date + x.de + x.texte;
// ce que Lucas a déjà vu (gardé dans ce navigateur)
const lu = (() => { try { return JSON.parse(localStorage.getItem("adsmove-qg-lu") || "{}"); } catch { return {}; } })();
const garder = () => { try { localStorage.setItem("adsmove-qg-lu", JSON.stringify(lu)); } catch {} };
/** le fil d'un agent : ses messages et ceux de Lucas, ses demandes, et ses étapes de travail */
// la discussion ne montre que ce qui s'adresse à Lucas : le travail interne (tâches, rapports entre agents) reste dans l'onglet Tâches
const fil = (a) => ETAT.journal.filter((x) => x.type !== "range" && (x.de === a.id && x.a === "lucas" && x.type !== "tache" && x.type !== "rapport" && !retenus.has(cleJ(x))) || (x.de === "lucas" && x.a === a.id && x.type !== "coche" && x.type !== "relance"));
const pourLucas = (x) => x.de !== "lucas" && x.a === "lucas" && x.type !== "range" && x.type !== "tache" && x.type !== "rapport";
/** une question ou une demande est réglée si Lucas a répondu (même en attente de lecture par Max) */
const repondu = (q) => ETAT.journal.some((x) => x.de === "lucas" && x.id === q.id && x.a === q.de && (x.type === "reponse" || x.type === "fichier"));
const ouvertes = () => [...dernier("question"), ...dernier("demande")].filter((q) => q.a === "lucas" && q.etat === "ouverte" && !repondu(q) && !(retenus.size && ETAT.journal.some((x) => x.type === q.type && x.id === q.id && x.de === q.de && retenus.has(cleJ(x))))).sort((a, b) => quand(a) - quand(b));
/** l'état des cases du plan : la dernière coche (agent ou Lucas) gagne */
function recalculer() {
  const c = {}; for (const x of ETAT.journal) if (x.type === "coche") c[x.id] = x;
  for (const ph of ETAT.plan.phases) for (const e of ph.etapes) { const x = c[`${ph.id}/${e.id}`]; e.fait = !!(x && x.fait !== false); e.par = x?.de; e.date = x?.date; }
  majActivite(); majBadges?.();
}
/** une phase « en parallèle » (champ etat du plan, ex. la phase QG) avance à côté des phases métier : elle n'est jamais « la phase active » */
const parallele = (p) => /parall/i.test(p?.etat ?? "");
const phaseActive = () => { const M = ETAT.plan.phases.filter((p) => !parallele(p)); return M.find((p) => p.etapes.some((e) => !e.fait)) ?? M.at(-1) ?? ETAT.plan.phases.at(-1); };
/** la phase d'une question : l'étape qui la cite, sinon le champ phase, sinon la phase du pôle de l'agent (Technique → phase « qg »), sinon la phase active */
function phaseDeQ(q) {
  const PH = ETAT.plan.phases, k = `${q.de}/${q.id}`, parEtape = PH.find((p) => p.etapes.some((e) => e.question === k)); if (parEtape) return parEtape;
  const parId = q.phase && PH.find((p) => p.id === q.phase); if (parId) return parId;
  const pole = agentDe(q.de)?.pole, M = PH.filter((p) => (p.pole && p.pole === pole) || (pole === "technique" && p.id === "qg"));
  return M.find((p) => p.etapes.some((e) => !e.fait)) ?? M[0] ?? phaseActive();
}
/** ce que Lucas doit faire dans une phase : ses questions ouvertes + ses étapes à cocher (phase en cours ou phase en parallèle) */
const aToiDe = (p, Q = ouvertes()) => { const act = phaseActive(), q = Q.filter((x) => phaseDeQ(x) === p), m = p === act || parallele(p) ? p.etapes.filter((e) => e.qui === "lucas" && !e.fait && !e.question) : []; return { q, m, n: q.length + m.length }; };
const aToi = () => { const Q = ouvertes(); return ETAT.plan.phases.reduce((s, p) => s + aToiDe(p, Q).n, 0); };
const nonLus = (a) => fil(a).filter((x) => pourLucas(x) && (!lu[a.id] || quand(x) > new Date(lu[a.id]))).length;

function partir(a, L, s, etatRoute, etatArrivee) {
  const de = a.ici, sortie = dedans(de.L, de.s).map((v) => ({ v })), entree = dedans(L, s).reverse().map((v) => ({ v }));
  const pts = de.L === L ? [sortie[0], sortie[1], entree[2], entree[3]] : [...sortie, ...ville.route(de.L.id, L.id), ...entree];
  pts.push({ v: pos(L, s.x, s.z) });
  pris.delete(de.s); pris.add(s); Object.assign(a, { chemin: pts, etat: etatRoute, apres: etatArrivee, ici: { L, s } });
}
const libre = (L) => { const l = L.spots.filter((s) => !pris.has(s)); return l[Math.floor(Math.random() * l.length)] || L.spots[0]; };
/** une tâche s'ouvre alors que l'agent est dehors : il marche à son bureau, sans rien dire */
function appeler(a) {
  if (a.appele || auBureau(a)) return;
  a.appele = true;
  if (a.ici.s === a.chezLui.s) return; // déjà en route vers son bureau
  if (a.chemin.length) a.rappel = true; // il finit son pas en cours, puis repart vers le bureau
  else partir(a, a.chezLui.L, a.chezLui.s, "rejoint son bureau", "travaille");
}
// ---------- « X est en train d'écrire… » : chaque NOUVELLE réponse à Lucas passe par une file (une par agent, jamais empilée) ----------
const dureeEcriture = (t) => Math.min(10000, Math.max(2000, 1500 + 25 * String(t ?? "").length)); // ~1,5 s + 25 ms/caractère, entre 2 et 10 s
const files = new Map(); // id d'agent → [{ k, x, a }] ; le premier est en train d'être « écrit »
const ecritA = (a) => (files.get(a.id)?.length ?? 0) > 0;
function enFile(k, x, a) {
  retenus.set(k, { x, a }); const f = files.get(a.id) ?? []; files.set(a.id, f); f.push({ k, x, a });
  if (f.length === 1) lancerEcriture(a);
  majBadges(); rafraichirVue();
}
function lancerEcriture(a) { const f = files.get(a.id); if (f?.length) setTimeout(() => montrer(a), dureeEcriture(f[0].x.texte)); }
function montrer(a) {
  const r = files.get(a.id)?.shift(); if (!r) return;
  retenus.delete(r.k);
  if (!(ouvert === a && vueA === "conv" && !P.hidden && $("#fil"))) notifier(r.x);
  majBadges(); rafraichirVue(); if (ouvert?.obj && vueA === "conv" && !P.hidden && $("#fil")) marquerLu(ouvert);
  lancerEcriture(a);
}
function arrive(a) {
  a.etat = a.apres; a.obj.rotation.y = a.ici.s.rot; a.obj.position.y = 0.22 + (a.ici.s.y || 0);
  if (a.ici.s === a.chezLui.s) { a.appele = a.rappel = false; a.etat = auPoste(a) ? "travaille" : "en pause"; }
  else if (a.rappel) { a.rappel = false; if (auPoste(a)) return partir(a, a.chezLui.L, a.chezLui.s, "rejoint son bureau", "travaille"); a.appele = false; }
  if (a.etat === "consulte le cerveau") a.minuteur = auPoste(a) ? 0 : 8 + Math.random() * 18;
  if (a.etat === "en pause") a.minuteur = auPoste(a) ? 0 : a.ici.L === cafe ? 60 + Math.random() ** 2 * 7140 : 10 + Math.random() * 20; // cafétéria : de 1 min à ~2 h
  if (a.etat === "travaille") a.minuteur = auPoste(a) ? 5 : 3 + Math.random() * 6;
}
function vivre(a, dt, t) {
  if (auPoste(a) && !a.appele && !auBureau(a)) appeler(a);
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
  if (auPoste(a)) { if (chezSoi) { a.etat = "travaille"; a.minuteur = 5; } else appeler(a); return; } // au travail : il ne quitte pas son bureau
  // sans tâche : il se balade (cafétéria le plus souvent, parfois le cerveau), jamais de retour forcé au bureau
  const versCafe = a.ici.L === cafe ? false : a.ici.L === ville.C ? true : Math.random() < 0.65;
  if (versCafe) partir(a, cafe, libre(cafe), "va en pause", "en pause"); else partir(a, ville.C, libre(ville.C), "va relire le cerveau", "consulte le cerveau");
}
/** où est l'agent, en mots */
function lieu(a) {
  const t = tacheEnCours(a);
  if (a.appele) return "rejoint son bureau";
  if (a.chemin.length) return a.ici.s === a.chezLui.s ? "rejoint son bureau" : a.ici.L === cafe ? "va en pause" : "va relire le cerveau";
  if (t) return snAgent(a) ?? `travaille : ${t.texte}`;
  return a.ici.s === a.chezLui.s ? "à son bureau, disponible" : a.ici.L === cafe ? "en pause, disponible" : "relit le cerveau, disponible";
}

// ---------- Interface ----------
let vue = "bureau", ouvert = null, vueA = "profil";
let retourA = null; // d'où on vient quand on ouvre un profil : "carte", "messages:<id>" ou "conv:<id>" (la croix y ramène)
const brouillons = new Map(); // ce que Lucas a commencé à écrire à un agent (id → texte) : gardé quand il passe par le profil ou un autre panneau, effacé à l'envoi
const CLE_BR = "adsmove-qg-brouillons"; // brouillons gardés le temps d'un clic sur « nouvelle version » (rechargement voulu par Lucas)
const brouillonMax = (() => { try { const o = JSON.parse(sessionStorage.getItem(CLE_BR) || "null"); sessionStorage.removeItem(CLE_BR); if (!o) return ""; for (const [k, v] of Object.entries(o.agents ?? {})) if (v) brouillons.set(k, v); return o.max ?? ""; } catch { return ""; } })();
let citation = null; // message auquel Lucas est en train de répondre : { a: agent, date, texte }
let mxNb = 0; // e-mails reçus non lus (messagerie du Mac), pour la pastille de l'onglet E-mails
const mailsLocaux = new Map(); // décisions sur les e-mails pas encore appliquées par Max (QG en ligne)
const P = $("#panneau");
const heure = (d) => new Date(d).toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" });
const meme = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const jourLabel = (d) => (meme(d, Date.now()) ? "Aujourd'hui" : meme(d, Date.now() - 864e5) ? "Hier" : new Date(d).toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long" }));
/** durée écoulée en mots : « 12 min », « 3 h », « 2 j » */
const duree = (d) => { const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 60000)); return m < 1 ? "un instant" : m < 60 ? `${m} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} j`; };
const jourHeure = (d) => { const x = new Date(d), auj = new Date().toDateString() === x.toDateString(); return auj ? heure(x) : x.toLocaleDateString("fr-BE", { day: "numeric", month: "short" }) + " " + heure(x); };
/** l'en-tête commun à tous les panneaux : titre, précision facultative, croix (voir la référence de style en tête de qg.css) */
const tete = (titre, sous = "", act = "fermer") => `<div class="p-haut"><h2>${titre}</h2>${sous ? `<span class="fine">${sous}</span>` : ""}<button type="button" class="fermer" data-act="${act}" aria-label="Fermer">×</button></div>`;
const agentDe = (id) => AGENTS.find((a) => a.id === id);
// fichier : sur le Mac, servi par le serveur local ; en ligne, les fichiers reçus de Lucas (jamais sur GitHub) s'affichent sans lien
const lien = (f) => (!f ? "" : LOCAL ? `<a class="fichier" href="/${encodeURI(f)}" target="_blank" rel="noopener">${esc(f.split("/").pop())}</a>` : /^entreprise\/(recus|prive)\//.test(f) ? `<span class="fichier" title="Ouvre le QG sur ton Mac pour voir ce fichier">${esc(f.split("/").pop())} · sur le Mac</span>` : `<a class="fichier" href="https://github.com/LuckyOrNot67/da-preview/blob/main/${encodeURI(f)}" target="_blank" rel="noopener">${esc(f.split("/").pop())}</a>`);
let discret = false; // mise à jour silencieuse : pas d'animation d'ouverture
/** affiche le panneau. conv : une conversation ; vaste : true = panneau « large » (Messages, Profil, Cerveau, Plan, E-mails), "fin" = colonne fine (Tâches), sinon étroit ;
 * plein : section en plein écran (E-mails, Messages, Plan ; Lucas, 2026-12-06), un seul mécanisme : voir majPlein() */
function ouvrir(html, conv, vaste, plein = false) {
  const sc = new Map([...P.querySelectorAll("[data-sc]")].map((x) => [x.dataset.sc, x.scrollTop])); // défilements internes gardés quand le même bloc revient
  P.classList.toggle("conv", !!conv); P.classList.toggle("large", vaste === true || (!!conv && vue === "messages")); P.classList.toggle("fin", vaste === "fin"); P.classList.toggle("plein", plein); P.innerHTML = html; P.hidden = false;
  for (const x of P.querySelectorAll("[data-sc]")) if (sc.has(x.dataset.sc)) x.scrollTop = sc.get(x.dataset.sc); if (discret) return; P.style.animation = "none"; void P.offsetWidth; P.style.animation = ""; }
function fermer() { P.hidden = true; P.classList.remove("conv"); ouvert = null; retourA = null; if (vue !== "bureau") onglet("bureau", true); }
// Barre du milieu (message à Max) : un seul point central, qui voit tous les chemins d'ouverture et de fermeture du panneau
// (ouvrir, onglet, croix, clic dans le vide...) en regardant le panneau lui-même. Cachée seulement si le panneau la recouvrirait.
const barreMax = $("#mission");
function majBarre() {
  let cache = false;
  if (!P.hidden) { // offsetLeft/Top ignorent l'animation d'entrée ; la barre est décalée de -50 % de sa largeur par transform
    const m = { l: barreMax.offsetLeft - barreMax.offsetWidth / 2, r: barreMax.offsetLeft + barreMax.offsetWidth / 2, t: barreMax.offsetTop, b: barreMax.offsetTop + barreMax.offsetHeight };
    cache = P.offsetLeft < m.r + 12 && P.offsetLeft + P.offsetWidth > m.l - 12 && P.offsetTop < m.b && P.offsetTop + P.offsetHeight > m.t;
  }
  document.body.classList.toggle("panneau-ouvert", !P.hidden);
  if (cache === document.body.classList.contains("barre-cachee")) return;
  document.body.classList.toggle("barre-cachee", cache);
  if (cache) { if (barreMax.contains(document.activeElement)) document.activeElement.blur(); document.dispatchEvent(new Event("barre-cachee")); } // la dictée s'arrête, le champ lâche le focus
}
new MutationObserver(majBarre).observe(P, { attributes: true, attributeFilter: ["hidden", "class"] });
// Plein écran (Lucas, 2026-12-06) : E-mails, Messages et Plan prennent la page ; sur ordinateur une bande de ville vivante reste à gauche.
// La 3D ne se dessine alors que sur cette bande (canvas réduit : moins de calcul) et le point visé se retrouve au milieu de la bande.
// Téléphone : le panneau couvre tout sous la barre du haut, la 3D ne se dessine plus (rien à voir, batterie épargnée).
let pleinTel = false;
function majPlein() {
  const pl = !P.hidden && P.classList.contains("plein"); pleinTel = pl && !grand();
  if (pl === document.body.classList.contains("plein-ecran")) return;
  document.body.classList.toggle("plein-ecran", pl); requestAnimationFrame(() => taille());
}
new MutationObserver(majPlein).observe(P, { attributes: true, attributeFilter: ["hidden", "class"] });
addEventListener("resize", () => { pleinTel = document.body.classList.contains("plein-ecran") && !grand(); });
// Échap ferme une section en plein écran ; dans un champ, il lâche d'abord le champ (rien de tapé n'est perdu)
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || P.hidden || !P.classList.contains("plein") || e.defaultPrevented) return;
  if (e.target.matches?.("input,select,textarea,[contenteditable]")) return e.target.blur();
  fermer();
});
new ResizeObserver(majBarre).observe(P); // hauteur qui change (« Voir plus » déplié, texte qui s'allonge) : la barre se recalcule aussi
addEventListener("resize", majBarre);

// ---------- Discussion ----------
// Ce que Lucas écrit ici part dans le dépôt (entreprise/boite/). Les agents ne tournent que dans une session Claude :
// Max lit la boîte au début de chaque session, répond et fait suivre. La réponse revient ici.
const COCHE = `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M1 6.5 4.5 10 11 2"/></svg>`, COCHES = `<svg viewBox="0 0 17 12" width="17" height="12" aria-hidden="true"><path d="M1 6.5 4.5 10 11 2"/><path d="M7.8 8.3 9.5 10 16 2"/></svg>`;
/** où en est un message de Lucas : « Envoyé » (pas encore lu), « Transmis » (Max l'a lu et le porte à l'agent), « Vu » (lu par celui à qui il écrit).
 * Message à un agent : « Vu » seulement quand cet agent a écrit à Lucas après (bug vu par Lucas, 2026-12-04 : « Vu » s'allumait dès que Max avait fini de lire). */
function accuse(x) {
  if (x.en_attente || (x.a_traiter && !x.vu)) return ["env", "Envoyé", COCHE];
  const dest = x.a && x.a !== "max" && agentDe(x.a);
  if (!dest) return ["vu", "Vu", COCHES];
  const t = new Date(x.vu || x.date);
  return ETAT.journal.some((y) => y.de === x.a && y.a === "lucas" && new Date(y.date) >= t) ? ["vu", "Vu", COCHES] : ["tr", "Transmis", COCHES];
}
const accuseHtml = (x) => { const [c, mot, svg] = accuse(x); return `<time class="accuse ${c}" title="${mot}" data-mot="${mot}">${heure(x.date)}${svg}<span class="lecteur">${mot}</span></time>`; };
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
  if (x.de === "lucas") return `<div class="msg moi">${x.type === "reponse" ? `<small class="de">Réponse</small>` : ""}${citeHtml(x)}${x.texte && x.type !== "fichier" ? `<p>${esc(x.texte)}</p>` : ""}${x.type === "fichier" ? `${x.texte && x.texte !== x.nom ? `<p>${esc(x.texte)}</p>` : ""}${lien(x.fichier)}` : ""}</div>${accuseHtml(x)}`;
  if (x.type === "message" || x.type === "rapport") return `<div class="msg agent${x.type === "message" ? " glissable" : ""}" ${x.type === "message" ? `data-d="${esc(x.date)}"` : ""}>${x.type === "rapport" ? `<small class="de">Rapport de ${esc(nomDe(x.de))}</small>` : ""}${citeHtml(x)}<div class="txt">${fmt(x.texte)}</div>${lien(x.fichier)}<time>${heure(x.date)}</time></div>`;
  const e = etatNorm(x.etat);
  return `<div class="msg sys">${e === "en attente" ? "En attente" : e === "en cours" ? "Commence" : e === "fait" ? "Terminé" : e === "bloqué" ? "Bloqué" : esc(e)} : ${esc(x.texte)} ${lien(x.fichier)} · ${heure(x.date)}</div>`;
}
// en bas de la conversation : « X travaille » une fois à son bureau (rien pendant la marche), puis « X est en train d'écrire… » avant un nouveau message
// Max occupé (mode local) : petit signe animé dans son chat, et dans celui de l'agent à qui Lucas vient d'écrire. Ce n'est pas un message.
const maxIci = (a) => maxOccupe && (a.id === "max" || maxPour.includes(a.id));
const maxHtml = (a) => (maxIci(a) && !ecritA(a) ? `<div class="msg sys occupe"><span class="pts" aria-hidden="true"><i></i><i></i><i></i></span>${esc(a.id === "max" ? `Max ${maxStatut || "lit tes messages"}` : maxStatut ? `Max ${maxStatut}` : "Max porte ton message")}</div>` : "");
const statut = (a) => (a.enCours && auBureau(a) ? "travaille" : "") + (ecritA(a) ? "|ecrit" : "") + (maxIci(a) ? "|max" + maxStatut : "");
const statutHtml = (a) => (a.enCours && auBureau(a) ? `<div class="msg sys ecrit">${esc(a.nom)} travaille</div>` : "") + (ecritA(a) ? `<div class="msg agent saisie" style="--c:${a.p.couleur}"><div class="txt">${esc(a.nom)} est en train d'écrire<span class="pts" aria-hidden="true"><i></i><i></i><i></i></span></div></div>` : "");
/** le fil, avec un petit repère par jour */
const filJours = (a) => { let j = ""; return fil(a).map((x) => { const h = bulleHtml(x); if (!h) return ""; const k = new Date(x.date).toDateString(), t = k !== j ? `<div class="jour"><span>${esc(jourLabel(x.date))}</span></div>` : ""; j = k; return t + h; }).join(""); };
const filHtml = (a) => { const f = filJours(a) + statutHtml(a) + maxHtml(a); return f || `<div class="vide-b">Pas encore d'échange avec ${esc(a.nom)}. Écris-lui en dessous ou glisse un fichier : ${esc(a.nom)} le recevra tout de suite.</div>`; };
function marquerLu(a) { lu[a.id] = new Date().toISOString(); garder(); majBadges(); }
function infoBulle(t, ok = true) { const n = document.createElement("div"); n.className = "notif info" + (ok ? "" : " rouge"); n.innerHTML = `<span><b>${ok ? "Envoyé" : "Oups"}</b><small>${esc(t)}</small></span>`; pile.prepend(n); setTimeout(() => { n.classList.add("part"); setTimeout(() => n.remove(), 400); }, 6000); }
// ---------- Plus de crédits (demande de Lucas, 2026-12-05) ----------
// Contrat Malo/Sam (tranché par Axel) : etat.json > limite = { jusqua: date ISO ou null, vu: date ISO }. Absent ou heure passée = rien.
const limiteActive = () => { const l = ETAT.limite; if (!l || typeof l !== "object") return null; const j = l.jusqua ? new Date(l.jusqua) : null, ok = j && !isNaN(j); if (ok && j <= Date.now()) return null; return { jusqua: ok ? j : null }; };
const retourTxt = (j) => (meme(j, Date.now()) ? `vers ${heure(j)}` : meme(j, Date.now() + 864e5) ? `demain vers ${heure(j)}` : `le ${j.toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "short" })} vers ${heure(j)}`);
const bandeauL = document.createElement("div"); bandeauL.id = "limite"; bandeauL.className = "bandeau-credits"; bandeauL.setAttribute("role", "status"); bandeauL.hidden = true; document.body.append(bandeauL);
function majLimite() {
  const l = limiteActive(), t = !l ? "" : l.jusqua ? `Plus de crédits : ça revient ${retourTxt(l.jusqua)}` : "Plus de crédits : l'heure du retour n'est pas connue";
  if (bandeauL.textContent !== t) bandeauL.textContent = t; if (bandeauL.hidden === !!l) bandeauL.hidden = !l; document.body.classList.toggle("sans-credits", !!l);
}
// la mise à jour automatique ne doit jamais effacer ce que Lucas est en train d'écrire
function rafraichirVue() {
  const cle = (i) => i.closest("form")?.dataset.q || i.id, actif = document.activeElement;
  const saisies = [...P.querySelectorAll("textarea[name=r], #msg")].filter((i) => i.value || i === actif).map((i) => ({ el: i, k: cle(i), v: i.value, f: i === actif, d: i.selectionStart }));
  const haut = P.scrollTop;
  discret = true; try { rafraichirVue0(); } finally { discret = false; }
  P.scrollTop = haut; P.querySelectorAll("form.repondre").forEach(peindrePj);
  for (const x of saisies) { const i = [...P.querySelectorAll("textarea[name=r], #msg")].find((j) => cle(j) === x.k); if (!i || i === x.el) continue; const fr = i.closest("form.refus"); if (fr) fr.hidden = false; i.value = x.v; i.dispatchEvent(new Event("input", { bubbles: true })); if (x.f) { i.focus({ preventScroll: true }); try { i.setSelectionRange(x.d, x.d); } catch {} } }
}
function rafraichirVue0() {
  const L = vue === "messages" && !P.hidden ? P.querySelector(".m-liste.convs") : null;
  if (ouvert?.obj && vueA === "conv" && !P.hidden && $("#fil")) { majFil($("#fil"), ouvert); if (L) majListeConvs(L); }
  else if (L) majListeConvs(L);
  else if (vue === "plan") panneauPlan(); else if (vue === "taches") panneauTaches(); else if (vue === "messages") panneauMessages(); else if (vue === "emails") panneauEmails(); else if (vue === "prospection") panneauProspection();
}
async function ecrireA(a, texte, extra = {}) { await boiter({ type: "message", a: a.id, texte, ...extra }); rafraichirVue(); infoBulle(a.id === "max" ? "Max le lit tout de suite." : `Max le porte à ${a.nom}. Tu verras « Vu » sous ton message.`); }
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
// un seul petit toast : plusieurs nouveautés rapprochées sont regroupées en « N nouveaux messages » ; il disparaît après ~6 s
let toast = null, groupe = [], tToast = 0, tFin = 0;
function fermerToast() { clearTimeout(tToast); clearTimeout(tFin); toast?.remove(); toast = null; groupe = []; }
function notifier(x) {
  const a = agentDe(x.de); if (!a) return;
  groupe.push({ x, a }); clearTimeout(tToast); clearTimeout(tFin);
  if (!toast) { toast = document.createElement("button"); toast.type = "button"; toast.id = "toast"; pile.append(toast); }
  toast.className = "notif"; const n = groupe.length;
  if (n === 1) {
    const t = x.type === "demande" ? `Fichier demandé : ${x.texte}` : x.type === "question" ? `Question : ${x.texte}` : x.type === "tache" ? `${etatNorm(x.etat) === "fait" ? "Terminé" : "Bloqué"} : ${x.texte}` : x.texte;
    delete toast.dataset.vue; toast.dataset.act = "conv"; toast.dataset.id = a.id; toast.style.setProperty("--c", a.p.couleur);
    toast.innerHTML = `<b class="av">${esc(a.nom[0])}</b><span><b>${esc(a.nom)}</b><small>${esc(t)}</small></span>`;
  } else {
    const noms = [...new Set(groupe.map((g) => g.a.nom))];
    delete toast.dataset.act; delete toast.dataset.id; toast.dataset.vue = "messages"; toast.style.setProperty("--c", "#F4F4F2");
    toast.innerHTML = `<b class="av">${n}</b><span><b>${n} nouveaux messages</b><small>${esc(noms.slice(0, 3).join(", ") + (noms.length > 3 ? "…" : ""))}</small></span>`;
  }
  tToast = setTimeout(() => { toast?.classList.add("part"); tFin = setTimeout(fermerToast, 400); }, 6000);
}
pile.addEventListener("click", (e) => { if (e.target.closest("#toast")) setTimeout(fermerToast, 0); });
function majBadges() {
  if (!AGENTS?.[0]?.p) return;
  const total = AGENTS.reduce((s, a) => s + nonLus(a), 0), b = $("#nb-msg");
  b.textContent = total; b.hidden = !total; document.title = (total ? `(${total}) ` : "") + "adsmove · QG";
  const c = $("#nb-conv"); if (c && ouvert?.obj) { const n = nonLus(ouvert); c.textContent = n || ""; c.hidden = !n; }
  P.querySelectorAll("[data-nbm]").forEach((e) => { const k = nonLus(agentDe(e.dataset.nbm)); e.textContent = k; e.hidden = !k; });
  const n = aToi(), bp = $("#nb-plan"); bp.textContent = n; bp.hidden = !n;
  const nm = aValider() + mxNb, bm = $("#nb-mail"); bm.textContent = nm; bm.hidden = !nm;
  const np = typeof PR === "undefined" ? 0 : prNb(), bpr = $("#nb-prosp"); if (bpr) { bpr.textContent = np; bpr.hidden = !np; }
}
// Messages : la liste des agents (pastilles de non-lus) et le fil à droite. Sur téléphone : la liste, puis le fil avec un bouton retour.
const ordreConvs = () => { const der = (a) => fil(a).at(-1); return [...AGENTS].sort((x, y) => (der(y) ? quand(der(y)) : 0) - (der(x) ? quand(der(x)) : 0)); };
/** une ligne de la liste des discussions (aperçu du dernier message, pastille, heure) */
function ligneConv(a, sel) {
  const m = fil(a).at(-1), n = nonLus(a);
  return `<button type="button" class="${a.id === sel ? "sel" : ""}" data-act="msg" data-id="${a.id}" style="--c:${a.p.couleur}"><b class="av">${esc(a.nom[0])}</b><span><b>${esc(a.nom)}</b><small>${m ? esc((m.de === "lucas" ? "Toi : " : "") + String(m.texte ?? "").replace(/\*\*|__|`/g, "")) : esc(a.titre)}</small></span><em class="pastille" data-nbm="${a.id}" ${n ? "" : "hidden"}>${n}</em>${m ? `<em class="t">${jourHeure(m.date)}</em>` : ""}</button>`;
}
const listeConvs = (sel) => ordreConvs().map((a) => ligneConv(a, sel)).join("");
// Mise à jour sur place de la liste (demande de Lucas, 2026-12-05) : la dernière personne qui a écrit passe en haut, aperçu, heure et
// pastille suivent ; seules les lignes qui ont changé sont touchées, la liste garde son défilement, rien n'est reconstruit.
function majListeConvs(L) {
  const sel = L.querySelector("button.sel")?.dataset.id, ordre = ordreConvs();
  ordre.forEach((a, i) => {
    let b = L.querySelector(`:scope > button[data-id="${a.id}"]`); const t = document.createElement("template"); t.innerHTML = ligneConv(a, sel); const nv = t.content.firstElementChild;
    if (!b) { b = nv; L.append(b); } else if (b.innerHTML !== nv.innerHTML) b.innerHTML = nv.innerHTML;
    if (L.children[i] !== b) L.insertBefore(b, L.children[i]);
  });
}
// Fil ouvert mis à jour sur place : les bulles déjà affichées restent, seuls les nouveaux messages (et la ligne « est en train d'écrire ») changent.
function majFil(f, a) {
  const t = document.createElement("template"); t.innerHTML = filHtml(a); const N = [...t.content.childNodes], O = [...f.childNodes];
  let i = 0; while (i < O.length && i < N.length && (O[i].isEqualNode(N[i]) || (O[i].nodeType === 1 && N[i].nodeType === 1 && O[i].outerHTML === N[i].outerHTML))) i++;
  if (i === O.length && i === N.length) return;
  const bas = f.scrollHeight - f.scrollTop - f.clientHeight < 40;
  for (const x of O.slice(i)) x.remove();
  f.append(...N.slice(i));
  if (bas) f.scrollTop = f.scrollHeight;
}
function panneauMessages() {
  if (matchMedia("(min-width: 761px)").matches) { const L = ordreConvs(); return ficheAgent(L.find((a) => nonLus(a)) ?? L[0], true, "conv"); }
  ouvert = null; suivi = null; vueA = "profil";
  ouvrir(`${tete("Messages")}<div class="m-cols"><div class="m-liste liste convs" data-sc="convs">${listeConvs()}</div></div>`, true, undefined, true);
}
// ---------- Plan de suivi ----------
const quiHtml = (q) => { const a = agentDe(q); return q === "lucas" ? `<em class="resp moi">Toi</em>` : `<em class="resp" style="--c:${a?.p.couleur ?? "#A2A2A8"}">${esc(a?.nom ?? q)}</em>`; };
// étape « à toi » qui se règle en répondant à une question : pas de case, on renvoie vers la question
function etapeQuestion(ph, e) {
  const [de, id] = e.question.split("/"), q = dernier("question").find((x) => x.de === de && x.id === id), r = q && repondu(q);
  const etat = e.fait ? "Fait" : r ? "Répondu · l'équipe s'en occupe" : q && q.etat === "ouverte" ? "Réponds à la question de " + nomDe(de) + ", en haut de ce bloc" : "En attente";
  return `<div class="etape ${e.fait ? "faite" : ""}"><span class="rond">${e.fait || r ? "✓" : "?"}</span><span><b>${esc(e.texte)}</b>${e.detail ? `<small>${esc(e.detail)}</small>` : ""}<small class="par">${esc(etat)}</small></span>${quiHtml(e.qui)}</div>`;
}
// Case cochée (ou décochée) par Lucas : rien ne part pendant 1 minute. Un petit chrono à côté de « Toi » ; recliquer annule.
// À la fin du chrono seulement, la case est validée pour de bon et l'équipe est prévenue (demande de Lucas, 2026-12-04, après des clics par erreur).
const DELAI_COCHE = 60000, cochesEnAttente = new Map(); // "phase/etape" → { fait, fin, minuteur }
const resteCoche = (fin) => `Annuler · ${Math.max(0, Math.ceil((fin - Date.now()) / 1000))} s`;
function basculerCoche(id, fait) {
  const p = cochesEnAttente.get(id);
  if (p) { clearTimeout(p.minuteur); cochesEnAttente.delete(id); return; } // reclic pendant le chrono : annulé, rien n'est parti
  const minuteur = setTimeout(async () => { cochesEnAttente.delete(id); try { await boiter({ type: "coche", id, fait }); } catch {} rafraichirVue(); }, DELAI_COCHE);
  cochesEnAttente.set(id, { fait, fin: Date.now() + DELAI_COCHE, minuteur });
}
setInterval(() => { for (const el of document.querySelectorAll("[data-fin-coche]")) el.textContent = resteCoche(+el.dataset.finCoche); }, 1000);
function etapeHtml(ph, e) {
  if (e.question) return etapeQuestion(ph, e);
  const att = cochesEnAttente.get(`${ph.id}/${e.id}`);
  if (att) return `<label class="etape en-validation ${e.qui === "lucas" ? "a-toi" : ""}"><input type="checkbox" data-coche="${esc(ph.id)}/${esc(e.id)}" ${att.fait ? "checked" : ""}><span><b>${esc(e.texte)}</b><small>${att.fait ? "Cochée : validée à la fin du chrono." : "Décochée : prise en compte à la fin du chrono."} Reclique pour annuler.</small></span><em class="pill chrono" data-fin-coche="${att.fin}">${resteCoche(att.fin)}</em>${quiHtml(e.qui)}</label>`;
  return `<label class="etape ${e.fait ? "faite" : ""} ${e.qui === "lucas" && !e.fait ? "a-toi" : ""}"><input type="checkbox" data-coche="${esc(ph.id)}/${esc(e.id)}" ${e.fait ? "checked" : ""}><span><b>${esc(e.texte)}</b>${e.detail ? `<small>${esc(e.detail)}</small>` : ""}${e.fait && e.par ? `<small class="par">Coché par ${esc(nomDe(e.par))} · ${jourHeure(e.date)}</small>` : ""}</span>${quiHtml(e.qui)}</label>`;
}
let phaseSel = null, filtreEt = "afaire";
const grand = () => matchMedia("(min-width: 761px)").matches;
// Plan : à gauche la liste des phases (générique : toutes celles de plan.phases), à droite UN bloc pour la phase choisie
// qui réunit ce que Lucas doit faire (questions + ses étapes, en haut) et toutes les étapes à cocher.
function panneauPlan() {
  const Q = ouvertes(), act = phaseActive(), PH = ETAT.plan.phases, ph = PH.find((p) => p.id === phaseSel) ?? act;
  const tot = PH.reduce((s, p) => s + p.etapes.length, 0), fait = PH.reduce((s, p) => s + p.etapes.filter((e) => e.fait).length, 0), nTout = aToi();
  const coul = (p) => POLES.find((x) => x.id === p.pole)?.couleur ?? "#6B6B71", pc = (n, t) => (t ? Math.round((n / t) * 100) : 0);
  const nav = PH.map((p, i) => { const n = p.etapes.filter((e) => e.fait).length, t = p.etapes.length, aT = aToiDe(p, Q).n;
    return `<button type="button" class="ph ${p === ph ? "sel" : ""}" data-act="phase" data-id="${esc(p.id)}" style="--c:${coul(p)}" aria-pressed="${p === ph}"><span class="ph-n">${i + 1}</span><span class="ph-t"><b>${esc(p.nom)}</b><small>${n}/${t}${n === t && t ? " · fini" : parallele(p) ? " · en parallèle" : p === act ? " · en cours" : " · à venir"}</small><span class="barre-p"><i style="width:${pc(n, t)}%"></i></span></span>${aT ? `<em class="pastille" title="${aT} à faire par toi">${aT}</em>` : ""}</button>`; }).join("");
  const A = aToiDe(ph, Q), dejaHaut = new Set(A.m), nF = ph.etapes.filter((e) => e.fait).length, nT = ph.etapes.length - nF;
  const L = ph.etapes.filter((e) => !dejaHaut.has(e) && (filtreEt === "tout" || (filtreEt === "fait" ? e.fait : !e.fait)));
  const chips = [["afaire", `À faire · ${nT}`], ["fait", `Fait · ${nF}`], ["tout", "Tout"]].map(([id, n]) => `<button type="button" class="${id === filtreEt ? "on" : ""}" data-act="filtre-etape" data-f="${id}">${n}</button>`).join("");
  const haut = A.n ? `<div class="pl-atoi"><p class="atoi-t"><em class="pastille">${A.n}</em><b>À toi maintenant</b></p>${A.q.map((q) => carteQuestion(q, true)).join("")}${A.m.length ? `<div class="etapes">${A.m.map((e) => etapeHtml(ph, e)).join("")}</div>` : ""}</div>` : `<div class="zone-ok">Rien à faire de ton côté dans cette phase.</div>`;
  const vide = filtreEt === "fait" ? "Rien de fini dans cette phase pour l'instant." : A.m.length && filtreEt === "afaire" ? "Le reste est fait ou n'attend que toi (plus haut)." : "Tout est fait dans cette phase.";
  ouvrir(`${tete("Plan", `${fait}/${tot} étapes · ${pc(fait, tot)} %${nTout ? ` · ${nTout} à toi` : " · rien à faire de ton côté"}`)}
    <div class="pl-cols"><nav class="pl-nav" aria-label="Phases">${nav}</nav>
    <section class="pl-bloc" style="--c:${coul(ph)}"><div class="pl-tete"><b>${esc(ph.nom)}</b><small>${esc(ph.but ?? "")}</small><span class="pl-av"><span class="barre-p"><i style="width:${pc(nF, ph.etapes.length)}%"></i></span><small>${nF}/${ph.etapes.length}</small></span></div>
    <div class="pl-corps" data-sc="plan-${esc(ph.id)}">${haut}<div class="pl-sep"><p class="eye">Étapes</p><div class="filtres" role="group" aria-label="Filtrer les étapes">${chips}</div></div>
    <div class="etapes">${L.length ? L.map((e) => etapeHtml(ph, e)).join("") : `<div class="vide-b">${vide}</div>`}</div></div></section></div>`, false, true, true);
  const sel = P.querySelector(".ph.sel"), nv = sel?.parentElement; if (nv && nv.scrollWidth > nv.clientWidth) nv.scrollLeft = sel.offsetLeft - nv.offsetLeft - 8; // téléphone : la phase choisie reste visible dans la bande
}
P.addEventListener("change", async (e) => {
  const c = e.target.closest("[data-coche]");
  if (c) { basculerCoche(c.dataset.coche, c.checked); rafraichirVue(); return; }
  if (e.target.name === "f") { ajouterPj(e.target.closest("form.repondre"), [...e.target.files]); e.target.value = ""; }
  if (e.target.id === "fichiers") { ajouterPj(e.target.closest("form"), [...e.target.files]); e.target.value = ""; }
});
/** le portrait rond d'un agent : son personnage 3D redessiné à plat (même peau, mêmes cheveux, même coiffure, même haut : perso.js > look) ; sans ces infos, son initiale sur la couleur du pôle */
function portrait(a) {
  const k = a.obj?.look, coul = a.p.couleur;
  if (!k) return `<b class="portrait lettre" style="--c:${coul}">${esc(a.nom[0])}</b>`;
  return `<span class="portrait" style="--c:${coul}" role="img" aria-label="Portrait de ${esc(a.nom)}"><svg viewBox="0 0 64 64" aria-hidden="true">${k.coiffe === 2 ? `<rect x="19.5" y="17" width="25" height="24" rx="7" fill="${k.cheveux}"/>` : ""}${k.coiffe === 1 ? `<circle cx="32" cy="11.5" r="5.5" fill="${k.cheveux}"/>` : ""}<path d="M10 66c0-13 9-19 22-19s22 6 22 19z" fill="${k.haut}" stroke="rgba(244,244,242,.28)"/><rect x="28" y="38" width="8" height="11" rx="3.5" fill="${k.peau}"/><ellipse cx="32" cy="28" rx="10.5" ry="12" fill="${k.peau}"/><path d="M21.2 27c-1-8 4-13.500 10.800-13.500s11.800 5.500 10.800 13.500c-3-4.500-7-6-10.800-6s-7.800 1.500-10.800 6z" fill="${k.cheveux}"/><circle cx="28" cy="29.500" r="1.300" fill="#15151A"/><circle cx="36" cy="29.500" r="1.300" fill="#15151A"/></svg></span>`;
}
/** la discussion avec un agent : le fil, la zone d'écriture, la zone de dépôt */
const chatHtml = (a) => `<div class="chat" style="--c:${a.p.couleur}"><div class="fil" id="fil">${filHtml(a)}</div>
        <form class="ecrire" id="ecrire" autocomplete="off"><div class="cite" id="cite" hidden></div><div class="rang"><label class="plus" title="Envoyer des fichiers"><input type="file" id="fichiers" multiple hidden>+</label><textarea id="msg" rows="1" placeholder="Écrire à ${esc(a.nom)}…" aria-label="Message"></textarea><button type="submit" aria-label="Envoyer">↑</button></div></form>
        <div class="depot">Dépose tes fichiers ici</div></div>`;
/** la colonne droite de l'onglet Messages : prénom en haut, puis la discussion */
const mFilHtml = (a) => `<div class="c-haut" style="--c:${a.p.couleur}"><button type="button" class="fermer retour" data-act="msgs-retour" aria-label="Retour à la liste">←</button><b class="av">${esc(a.nom[0])}</b><span><b>${esc(a.nom)}</b><small id="etat-a">${esc(a.titre)} · ${esc(lieu(a))}</small></span><button type="button" class="tag" data-act="profil" data-id="${a.id}">Profil</button></div>${chatHtml(a)}`;
/** une discussion vient d'apparaître : citation, pièces jointes et brouillon de CET agent, fil en bas, lu */
function apresConv(a) {
  if (citation && citation.a !== a.id) citation = null;
  majCite(); peindrePj($("#ecrire"));
  const br = brouillons.get(a.id); if (br) { $("#msg").value = br; $("#msg").dispatchEvent(new Event("input", { bubbles: true })); }
  const f = $("#fil"); f.scrollTop = f.scrollHeight; if (matchMedia("(hover:hover)").matches) $("#msg").focus({ preventScroll: true });
  marquerLu(a);
}
// Onglet Messages, panneau déjà ouvert sur deux colonnes (demande de Lucas, 2026-12-05) : un clic sur une autre personne ne remplace
// que la colonne droite (prénom + fil) et déplace la sélection. Pas de panneau reconstruit, pas d'animation, la liste garde son défilement.
function changerConv(a) {
  const Z = P.querySelector(".m-cols.ouvert > .m-fil"); if (!Z) return false;
  if (a === ouvert) return true;
  const m = $("#msg"); if (m && ouvert?.obj) { if (m.value) brouillons.set(ouvert.id, m.value); else brouillons.delete(ouvert.id); }
  ouvert = a; vueA = "conv"; suivi = null;
  Z.innerHTML = mFilHtml(a);
  P.querySelectorAll(".m-liste.convs > button").forEach((b) => b.classList.toggle("sel", b.dataset.id === a.id));
  apresConv(a); majBadges();
  return true;
}
function ficheAgent(a, sansVol, mode = "profil", retour) {
  if (mode === "profil" && retour !== undefined) retourA = retour; // sans 4e argument (rafraîchissement) : on garde l'origine
  if (mode === "profil" && (retour !== undefined || ouvert !== a)) { fpOnglet = "profil"; fpNote = null; fpTout = null; } // un autre profil, ou une réouverture : on repart de l'onglet Profil
  ouvert = a; vueA = mode; const t = dernier("tache").filter((x) => x.de === a.id).slice(0, 6), outils = `<div class="tags">${a.outils.map((o) => `<span class="tag">${esc(o)}</span>`).join("")}<span class="tag mono">${esc(a.modele)}</span></div>`;
  if (mode === "conv") {
    const titre = `${esc(a.titre)} · ${esc(lieu(a))}`;
    if (vue === "messages") ouvrir(`${tete("Messages")}<div class="m-cols ouvert"><div class="m-liste liste convs" data-sc="convs">${listeConvs(a.id)}</div>
      <div class="m-fil">${mFilHtml(a)}</div></div>`, true, undefined, true);
    else ouvrir(`<div class="c-haut" style="--c:${a.p.couleur}"><b class="av">${esc(a.nom[0])}</b><span><b>${esc(a.nom)}</b><small id="etat-a">${titre}</small></span><button type="button" class="tag" data-act="profil" data-id="${a.id}">Profil</button><button type="button" class="fermer" data-act="fermer" aria-label="Fermer">×</button></div>
      ${outils}${chatHtml(a)}`, true);
    apresConv(a);
  } else {
    const n = nonLus(a), m = a.memoire ?? {}, L = (k) => (Array.isArray(m[k]) ? m[k] : []), tc = tacheEnCours(a), occ = !!tc, sn = snAgent(a, true), trs = a.tachesRecentes ?? [], c = CERV()[a.id];
    const fais = L("fais"), forts = L("forts"), appris = L("appris"), erreurs = L("erreurs");
    const ecrireBt = !/^messages:/.test(retourA ?? ""), icone = { fait: "✓", "en cours": "●", "bloqué": "!" };
    const prefs = (a.prefere ?? []).map((f) => NOTES.find((x) => x.f === f || x.f === f + ".md" || x.f.replace(/\.md$/, "") === f.replace(/\.md$/, ""))?.f).filter(Boolean);
    const dCourte = (d) => new Date(d).toLocaleDateString("fr-BE", { day: "numeric", month: "short" });
    const replie = (titre, l) => (l.length ? `<details class="fp-rep"><summary>${titre}<em>${l.length}</em></summary><ul>${l.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></details>` : "");
    const puces = (l) => `<ul class="fp-liste">${l.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
    const eq = [["Manager", c?.equipe?.manager], ["Bras droit", c?.equipe?.brasDroit]].filter(([, id]) => id && id !== a.id && agentDe(id));
    const etatTxt = occ ? (sn ?? "Occupé") : "Libre", notesC = c?.notes ?? [];
    // le haut de la page, commun aux deux onglets : la taille du panneau ne bouge pas quand on passe de Profil à Cerveau
    const haut = `${tete("Profil", `${esc(a.p.nom)}${a.manager ? " · manager" : ""}`, "profil-fermer")}
      <div class="pf-tete" style="--c:${a.p.couleur}">${portrait(a)}<div class="pf-qui"><h2>${esc(a.nom)}</h2><span id="etat-a">${esc(a.titre)} · ${esc(lieu(a))}</span>
        <div class="tags"><span class="tag"><i></i>Pôle ${esc(a.p.nom)}</span><span class="fp-pastille ${occ ? (sn ? "sn" : "occ") : ""}"><i></i>${etatTxt}</span></div></div>
        ${ecrireBt ? `<button type="button" class="btn pf-ecrire" data-act="conv" data-id="${a.id}">Écrire à ${esc(a.nom)}<em class="pastille" id="nb-conv" ${n ? "" : "hidden"}>${n || ""}</em></button>` : ""}</div>${agOnglets(a)}`;
    // onglet Profil : qui je suis (tiré de la fiche de l'agent, rien d'inventé), mes dernières tâches, mes points forts, puis mon cerveau
    const page = () => `<div class="p-corps pf" data-sc="pf-${esc(a.id)}" style="--c:${a.p.couleur}">
        <section><h3>À propos</h3><p class="pf-moi">Je m'appelle ${esc(a.nom)}. Mon poste : ${esc(a.titre)}, pôle ${esc(a.p.nom)}.</p>
          ${a.fait ? `<p class="eye">Mon rôle</p><p class="lead">${esc(a.fait)}</p>` : ""}
          ${fais.length ? `<p class="eye">Ce que je fais</p>${puces(fais)}` : ""}
          ${eq.length ? `<p class="eye">Mon équipe</p><div class="tags">${eq.map(([l, id]) => `<button type="button" class="tag" data-act="profil" data-id="${esc(id)}" style="--c:${agentDe(id).p.couleur}"><i></i>${l} : ${esc(agentDe(id).nom)}</button>`).join("")}</div>` : ""}
          <p class="eye">Mes outils</p>${outils}</section>
        ${occ ? `<section><h3>En ce moment</h3><div class="fp-cours ${sn ? "sn" : ""}"><i></i><span>${esc(tc.texte || "Une tâche en cours")}${sn ? ` · ${sn}` : ""}</span></div></section>` : ""}
        <section><h3>Dernières tâches</h3>${trs.length ? `<div class="fp-taches">${trs.slice(0, 3).map((x) => { const sn = snTache({ ...x, de: a.id }, true); return `<div class="${x.etat === "en cours" ? "cours" : x.etat === "fait" ? "fait" : x.etat === "bloqué" ? "bloque" : ""}"><i>${sn ? "!" : icone[x.etat] ?? "·"}</i><span>${esc(x.texte)}</span><small class="${sn ? "sn" : ""}">${sn ?? esc(dCourte(x.date))}</small></div>`; }).join("")}</div>` : `<div class="vide-b">Pas encore de tâche pour ${esc(a.nom)}.</div>`}</section>
        ${forts.length ? `<section><h3>Mes points forts</h3>${puces(forts)}</section>` : ""}
        <section><h3>Mon cerveau</h3>${c ? `<p class="fine">${notesC.length} notes · ${c.lignes ?? 0} lignes${c.maj ? " · mis à jour le " + esc(dCourteC(c.maj)) : ""}</p>${notesC.length ? `<div class="liste notes-l">${notesC.map(agNoteLigne).join("")}</div>` : ""}` : `<div class="vide-b">Le cerveau personnel de ${esc(a.nom)} n'est pas encore prêt.</div>`}
          ${replie("Ce que j'ai appris", appris)}${replie("Mes erreurs", erreurs)}${replie("À ranger", aRanger(a.id).map(rangTexte))}
          ${prefs.length ? `<p class="eye">Mes notes préférées</p><div class="tags">${prefs.map((f) => `<button type="button" class="tag mono" data-act="note" data-n="${esc(f)}">${esc(f)}</button>`).join("")}</div>` : ""}
          ${c ? `<button type="button" class="btn pf-ouvrir" data-act="fp-onglet" data-t="cerveau">Ouvrir mon cerveau</button>` : ""}</section>
      </div>`;
    ouvrir(haut + (fpOnglet === "cerveau" ? agCerveau(a) : page()), false, true); P.scrollTop = 0; // téléphone : la page défile en entier ; on repart du haut, ou de la note qu'on vient d'ouvrir
    if (fpOnglet === "cerveau") { const z = fpNote && !grand() ? P.querySelector(".ag-lecture") : null; if (z) P.scrollTop = z.offsetTop - 12; agCharger(a); }
  }
  majBadges(); suivi = mode === "conv" && vue === "messages" ? null : a; if (!sansVol) viser(a.obj.position, 16);
}
P.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (e.target.id === "ecrire") {
    const t = $("#msg").value.trim(), a = ouvert; if (!t && !(PJ.get(cleForm(e.target))?.length)) return; $("#msg").value = ""; brouillons.delete(a.id);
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

// ---------- E-mails : la prospection à valider (e-mails préparés par les agents, entreprise/courriers/, visible aussi en ligne) ----------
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
const ML = { dossier: LOCAL ? "reception" : "prospection", filtre: "tout", filtreChoisi: false, adr: null, sel: null, nouv: null,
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
const mlRaisonPrep = (r) => (/consigne/.test(r ?? "") ? "pas en marche : il manque la façon d'écrire des agents" : /interrupteur/.test(r ?? "") ? "coupée (Réglages, en bas à gauche)" : r || "pas en marche");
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
    let change = sig !== ML.sig; ML.sig = sig; ML.rec = R.messages; ML.prep = R.preparation; if ("signature" in R) ML.sigOk = R.signature; ML.ce = R.en_ce_moment;
    // pastille de l'onglet = à traiter ; tant que la préparation automatique n'est pas en marche : les e-mails pas encore ouverts
    const nb = R.preparation?.active === false ? R.messages.filter((m) => !m.lu && m.etat !== "envoye").length : R.nb_atraiter ?? 0;
    if (mxNb !== nb) { mxNb = nb; majBadges(); }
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
  ouvrir(`${tete("E-mails", "…")}<div class="ml" id="ml" data-mlvue="liste">
    <aside class="ml-col ml-nav" aria-label="Dossiers">
      <button type="button" class="ml-bt plein ml-nouveau" data-ml="nouveau">+ Nouvel e-mail</button>
      <nav class="ml-dossiers" id="ml-dossiers"></nav>
      <section class="ml-tri" id="ml-tri-adr" aria-label="Trier par adresse"><h4 id="ml-titre-adr">Reçu sur</h4><div id="ml-adrs"></div></section>
      <details class="ml-regl" id="ml-regl"><summary title="Réglages : relève, envoi, préparation, signature" aria-label="Réglages"><span class="ml-roue-regl" aria-hidden="true">⚙</span><span>Réglages</span></summary><div class="ml-regl-pop" id="ml-regl-pop"><div id="ml-regl-corps"></div></div></details>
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
  if (fine) fine.textContent = [LOCAL && nat && `${nat} à traiter`, nv && `${nv} à valider`].filter(Boolean).join(" · ") || (LOCAL && !ML.rec && !ML.indispo ? "chargement…" : "");
  // filtre par défaut « À traiter » ; « Tout » tant que la préparation automatique n'est pas en marche (sinon la liste serait vide)
  if (!ML.filtreChoisi) ML.filtre = "tout";
  Z.dataset.mlvue = ML.sel || ML.nouv ? "lecture" : "liste"; Z.dataset.dossier = ML.dossier;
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
  $("#ml-tri-adr").hidden = !LOCAL || !(rec || env);
  for (const x of P.querySelectorAll(".ml-nouveau, .ml-rond, #ml-regl")) x.hidden = !LOCAL;
  // Par adresse : en Réception, les nombres suivent l'état choisi ; dans Envoyés, ce qui est parti de chaque adresse
  $("#ml-titre-adr").textContent = env ? "Envoyé depuis" : "Reçu sur";
  const A = $("#ml-adrs"); A.replaceChildren();
  const pool = env ? ML.env ?? [] : (ML.rec ?? []).filter((m) => mlPasse(m, ML.filtre));
  for (const adr of ML.adr4) { const b = mlTriLigne(mlCourt(adr), pool.filter((m) => m.recu_sur === adr).length, ML.adr === adr, "adr", "adr", adr); b.title = adr; A.append(b); }
  mlAgents(); mlReglages();
}
// Réception : tout, ou seulement ce qui attend Lucas (réponses à valider, questions de l'agent)
const ML_FILTRES = [["tout", "Tout"], ["prete", "Réponses à valider"], ["question", "Questions de l'agent"]];
// « En ce moment » : les agents au travail (le serveur dit lesquels ; le temps avance dans la page)
function mlAgents() {
  const Z = $("#ml-agents") ?? document.createElement("div"); Z.replaceChildren();
  const ce = ML.ce ?? {}, T = ce.travaux ?? [], W = ce.en_attente ?? [];

  const ligne = (id, cls) => { const b = mlBouton("", "ml-agent" + (cls ? " " + cls : "")); b.dataset.ml = "agent"; b.dataset.id = id; b.setAttribute("role", "listitem"); Z.append(b); return b; };
  for (const t of T) { const s = mxEl("span", "ml-agent-temps", mlSecondes(t.depuis)); s.dataset.mls = t.depuis; ligne(t.id).append(mxEl("i", "ml-roue"), mxEl("b", "ml-agent-nom", mlNom(t.id)), s, mxEl("span", "ml-agent-quoi", t.type === "revision" ? "L'agent réécrit ta réponse" : "L'agent prépare la réponse")); }
  for (const t of W) ligne(t.id, "attend").append(mxEl("i", "ml-point gris"), mxEl("b", "ml-agent-nom", mlNom(t.id)), mxEl("span", "ml-agent-temps", ""), mxEl("span", "ml-agent-quoi", "En file d'attente : un agent à la fois"));
  if (!T.length && !W.length) Z.append(mxEl("p", "ml-agent-vide", ML.prep && !ML.prep.active ? `Préparation automatique ${mlRaisonPrep(ML.prep.raison)}.` : "Aucun agent au travail. Dès qu'un e-mail arrive, un agent s'y met tout seul."));
  const d = ce.dernier;
  if (d?.id && !T.some((t) => t.id === d.id)) ligne(d.id, "fini").append(mxEl("i", "ml-coche", d.echec ? "!" : "✓"), mxEl("b", "ml-agent-nom", mlNom(d.id)), mxEl("span", "ml-agent-temps", "il y a " + duree(d.fini)), mxEl("span", "ml-agent-quoi", d.echec ? "Échec : à réessayer" : d.type === "revision" ? "Fini : réponse réécrite" : "Fini : préparation terminée"));
  // téléphone : une ligne résumée au-dessus de la liste
  const tel = $("#ml-agents-tel"); tel.replaceChildren();
  if (T.length) { tel.append(mxEl("i", "ml-roue"), mxEl("span", "", (T.length > 1 ? `${T.length} agents préparent : ` : "Un agent prépare : ") + T.map((t) => mlNom(t.id)).join(", "))); tel.dataset.ml = "agent"; tel.dataset.id = T[0].id; }
  else { tel.append(mxEl("span", "", `${W.length} en file d'attente`)); delete tel.dataset.ml; }
  tel.hidden = !LOCAL || ML.dossier === "prospection" || (!T.length && !W.length);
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
  mlSignature();
}
// Signature : une par adresse (le QG la met à la place de « [signature] ») ; ton nom et ton téléphone restent sur ton Mac
async function mlSignature() {
  const D = $("#ml-regl-pop"); if (!D || !LOCAL || $("#ml-sig")) return;
  const B = mxEl("div", "ml-sig"); B.id = "ml-sig";
  const tete = mxEl("span"), dit = mxEl("span", "fine", "…"); tete.append(mxEl("b", "", "Signature"), dit);
  const champ = (k, nom, ex) => { const l = mxEl("label", "ml-sig-champ"), z = mxEl("input"); z.type = "text"; z.placeholder = ex; z.dataset.k = k; z.dataset.micro = "1"; z.autocomplete = "off"; l.append(mxEl("span", "fine", nom), z); return l; };
  const C = [champ("formule", "Formule", "Cordialement,"), champ("nom", "Ton prénom et ton nom", "Prénom Nom"), champ("telephone", "Ton téléphone (facultatif)", "+32 4XX XX XX XX")];
  const aide = mxEl("p", "fine", "Chaque adresse a sa signature, avec le logo. Ton nom et ton téléphone ne servent que pour ton adresse à toi, et restent sur ton Mac.");
  const bt = mlBouton("Enregistrer la signature", "ml-bt petit"), ap = mxEl("div", "ml-sig-apercu");
  B.append(tete, ...C, aide, bt, ap); D.append(B);
  const val = (k) => B.querySelector(`input[data-k="${k}"]`);
  const voir = (r) => {
    for (const k of ["formule", "nom", "telephone"]) { val(k).value = r[k] ?? ""; if (r.max?.[k]) val(k).maxLength = r.max[k]; }
    dit.textContent = "elle se met toute seule selon l'adresse d'envoi";
    ap.replaceChildren(mxEl("p", "fine", "Ce que la personne verra :"));
    for (const a of r.apercus ?? []) { const c = mxEl("div", "ml-sig-carte"); c.innerHTML = a.html; ap.append(mxEl("p", "fine ml-sig-adr", a.adresse), c); }
  };
  bt.addEventListener("click", async () => {
    bt.disabled = true;
    const r = await mlAction("/api/messagerie/signature", { formule: val("formule").value, nom: val("nom").value, telephone: val("telephone").value }, "Signature enregistrée.");
    bt.disabled = false; if (r) voir(r);
  });
  try { voir(await mxApi("/api/messagerie/signature")); } catch { dit.textContent = "le serveur local ne répond pas"; }
}
function mlPuce(texte, on, k, v, cl = "") { const b = mlBouton(texte, "ml-filtre" + cl + (on ? " on" : "")); b.dataset.ml = k; b.dataset.v = v; b.setAttribute("aria-pressed", String(on)); return b; }
function mlListe() {
  const F = $("#ml-filtres"), Z = $("#ml-lignes"), rec = ML.dossier === "reception", env = ML.dossier === "envoyes";
  $("#ml-titre-liste").textContent = { reception: "Réception", envoyes: "Envoyés", brouillons: "Brouillons", prospection: "Prospection" }[ML.dossier];
  F.hidden = !LOCAL || !(rec || env);
  // les filtres ne sont refaits que si quelque chose y change (sinon le menu ouvert se refermerait sous la souris)
  const baseF = (ML.rec ?? []).filter((m) => !ML.adr || m.recu_sur === ML.adr), poolF = env ? ML.env ?? [] : (ML.rec ?? []).filter((m) => mlPasse(m, ML.filtre));
  const sigF = JSON.stringify([ML.dossier, ML.filtre, ML.adr, ML.adr4, baseF.map((m) => m.etat), poolF.map((m) => m.recu_sur)]);
  if (F.dataset.sig !== sigF) { F.dataset.sig = sigF; F.replaceChildren(); mlFiltres(F, rec, env); }
  mlListeSuite(F, Z, rec, env);
}
function mlFiltres(F, rec, env) {
  if (rec) {
    const base = (ML.rec ?? []).filter((m) => !ML.adr || m.recu_sur === ML.adr);
    // un menu déroulant, « Tout » en premier (Lucas, 2026-12-06 : les puces dépassaient de la case)
    const opts = [...ML_FILTRES, ...(base.some((m) => m.etat === "echec") || ML.filtre === "echec" ? [["echec", "Échecs"]] : [])]
      .map(([k, nom]) => [k, `${nom} (${k === "tout" ? base.length : base.filter((m) => m.etat === k).length})`]);
    const lab = mxEl("label", "ml-menu-l"); lab.append(mxEl("span", "fine", "Voir"), mlMenu("ml-filtre", opts, ML.filtre, (v) => { ML.filtre = v; ML.filtreChoisi = true; mlPeindre(); }));
    F.append(lab);
  }
  if (rec || env) { const pool = env ? ML.env ?? [] : (ML.rec ?? []).filter((m) => mlPasse(m, ML.filtre)); for (const adr of ML.adr4) F.append(mlPuce(`${mlCourt(adr)} ${pool.filter((m) => m.recu_sur === adr).length}`, ML.adr === adr, "adr", adr, " ml-tel-puce adr")); }
}
function mlListeSuite(F, Z, rec, env) {
  // rappel du tri choisi + « Tout voir »
  const ta = $("#ml-tri-actif"), morceaux = []; ta.replaceChildren();
  if (rec && ML.filtre !== "tout" && ML.filtre !== "echec" && !ML_FILTRES.some((x) => x[0] === ML.filtre)) morceaux.push((ML_FILTRES.find((x) => x[0] === ML.filtre) ?? [, ML_ETATS[ML.filtre]?.[0] ?? ML.filtre])[1]);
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
  else if (!L.length) Z.append(mxEl("p", "ml-vide", ML.adr || ML.filtre !== "tout" ? "Rien ici pour ce tri." : env ? "Rien d'envoyé pour l'instant." : !rec ? "Aucun brouillon." : ML.filtre === "atraiter" ? "Tout est traité. Les nouveaux e-mails arriveront ici, déjà préparés." : "Aucun e-mail relevé pour l'instant."));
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
    "Tu relis. Tu veux changer quelque chose ? Tu lui écris, comme dans un chat, et tu vois la réponse changer.", "Tu cliques sur « Envoyer la réponse ». Elle part de l'adresse qui a reçu l'e-mail. Rien ne part sans ton clic."]) ol.append(mxEl("li", "", t));
  a.append(ol, mxEl("p", "fine", "Ouvre un e-mail de la liste."));
  return a;
}
function mlCarte(qui, quand, texte, cls, det) {
  const c = mxEl("article", "ml-msg" + (cls ? " " + cls : "")), t = mxEl("div", "ml-msg-tete");
  t.append(mxEl("span", "ml-avatar", /nous/.test(cls) ? "L" : String(qui || "?").split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase()), mxEl("b", "", qui || "(sans nom)"), mxEl("span", "ml-quand", quand ? jourHeure(quand) : ""), mxEl("span", "ml-det", det || ""));
  c.append(t, mxEl("div", "ml-msg-texte", texte ?? ""));
  return c;
}
// un e-mail parti : sa signature fixe (logo, qui signe, adresse, site) montrée comme la personne l'a reçue
function mlAvecSig(carte, h) { if (h) { const c = mxEl("div", "ml-sig-carte ml-sig-envoye"); c.innerHTML = h; carte.append(c); } return carte; }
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
  if (/^[sb]-/.test(e.id)) { corps.classList.add("seul"); chat.remove(); doc.append(mlAvecSig(mlCarte("Toi", e.quand, e.texte || "(e-mail sans texte)", "nous", `depuis ${e.recu_sur} · à ${e.adr}`), f.signature_html)); return; }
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
  const sig = mxEl("div", "ml-sig-fixe"); sig.id = "ml-rep-sig";
  c.append(de, mxEl("div", "ml-rep-a fine", `À : ${f.email.nom ? `${f.email.nom} <${f.email.adr}>` : f.email.adr}`), zone, sig, outils, bas);
  return c;
}
// Signature fixe : une par adresse d'envoi, toujours ajoutée à l'envoi, jamais modifiable
function mlSigFixe(el, f) {
  if (!el) return;
  const h = f?.signature_html ?? "", cle = h + "|" + !!f?.signature_manque;
  if (el.dataset.cle === cle) return; el.dataset.cle = cle; el.replaceChildren();
  if (f?.signature_manque) { el.append(mxEl("p", "fine ml-sig-manque", "Signature : il manque ton nom pour signer depuis cette adresse (Réglages, en bas à gauche → Signature).")); return; }
  if (!h) return;
  const t = mxEl("p", "fine", "Signature ajoutée à l'envoi · fixe, elle ne se modifie pas"), c = mxEl("div", "ml-sig-carte");
  c.innerHTML = h; el.append(t, c);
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
        if (k === "rep") { S.append(mlCarteReponse(f)); mlVoirBouton(); }
        else { const v = f.versions?.at(-1); S.append(v ? mlAvecSig(mlCarte("Toi", v.quand, v.texte, "nous", `envoyé depuis ${f.de_impose?.de ?? ""}`), f.signature_html) : mxEl("p", "ml-note", "Réponse envoyée.")); ML.edition = false; }
      }
      mlMajReponse();
    }
  }
  mlMajChat();
}
// ordinateur : un long e-mail reçu pousse la réponse tout en bas ; on défile juste assez pour voir son début et « Valider et envoyer » en entier
function mlVoirBouton() {
  requestAnimationFrame(() => {
    const d = P.querySelector(".ml-doc"), c = $("#ml-rep"); if (!d || !c || !grand()) return;
    const voit = d.getBoundingClientRect().bottom - c.getBoundingClientRect().top, besoin = Math.min(c.offsetHeight + 24, 230);
    if (voit < besoin) d.scrollTop += besoin - voit;
  });
}
function mlMajReponse() {
  const f = ML.f, zone = $("#ml-rep-zone"); if (!f || !zone) return;
  const outils = $("#ml-rep-outils"), env = $("#ml-envoyer"), vs = f.versions ?? [], v = vs.at(-1), tr = f.travail, coupe = ML.releve?.envoi_actif === false;
  mlSigFixe($("#ml-rep-sig"), f);
  // « grisé » posé au dessin, jamais après coup (erreur du 05/12)
  env.disabled = !v || !v.texte.trim() || !!tr || ML.envoi || coupe || !!f.signature_manque;
  env.textContent = ML.envoi ? "Envoi…" : "Envoyer la réponse";
  $("#ml-sans").hidden = f.etat === "sansrep" || !!tr;
  $("#ml-rep-err").textContent = coupe ? "Envoi coupé (Réglages, en bas à gauche) : rien ne peut partir." : "";
  // redessiné seulement si quelque chose a changé (un bouton remplacé pendant un clic avalerait ce clic)
  const sig = JSON.stringify([ML.sel, ML.edition, ML.partiel != null, vs.map((x) => [x.n, x.par]), ML.edition ? null : v?.texte, tr && [tr.type, !!tr.file], f.etat, f.file, f.erreur, ML.surligne?.n, mlCibleRevenir()?.n, ML.prep?.active]);
  if (ML.partiel == null && zone.dataset.sig === sig && (!ML.edition || zone.querySelector("textarea"))) return;
  zone.dataset.sig = ML.partiel == null ? sig : "";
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
  if (v && ML.surligne?.n === v.n && ML.surligne.ops && !ML.edition) o.append(mxEl("span", "fine ml-legende", "surligné = ajouté · barré = retiré"));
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
        ML.etatSauve = ML.aSauver ? "…" : "Enregistré"; mlMaj(); mlMajSauve();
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
  const sig = JSON.stringify([mlIdOuvert(), f.discussion, !!f.proposition, f.travail && [f.travail.type, !!f.travail.file, f.travail.depuis], ML.partiel != null]);
  if (fil.dataset.sig !== sig) {
  fil.dataset.sig = sig;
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
  }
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
    const ed = ML.edition ? $("#ml-rep-edit") : null;
    if (ed && !ML.touche && !ML.aSauver) { ed.value = v.texte; mlHauteur(ed); ML.bases.set(id, v.n); }
    // Lucas a tapé pendant que l'agent écrivait : SA version reste la dernière (celle de l'agent est dans l'historique), ce qu'il voit est ce qui part
    else if (ed && ed.value !== v.texte) { mlTape(id, ed.value); mlSauver(); infoBulle("Tu modifiais le texte : ta version est gardée. Celle de l'agent est dans l'historique (« Revenir à la version d'avant »)."); }
    if (ML.nouv) { const ta = $("#ml-nouv-texte"); if (ta && (ecrivait || ta.value === ML.nouvSauve) && !ML.aSauver) { ta.value = v.texte; ML.nouvSauve = v.texte; ML.bases.set(id, v.n); } if (ta) ta.readOnly = false; }
  }
  if (ML.nouv) { const ta = $("#ml-nouv-texte"); if (ta) ta.readOnly = true; }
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
  // en modification : le texte affiché part, tel quel (enregistré d'abord s'il diffère de la dernière version)
  const ed = ML.edition ? $("#ml-rep-edit") : null; if (ed && ed.value !== f.versions?.at(-1)?.texte) mlTape(id, ed.value);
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
  const corps = mxEl("div", "ml-corps"), doc = mxEl("div", "ml-doc ml-doc-compo"), chat = mxEl("div", "ml-chat"), c = mxEl("section", "ml-reponse ml-compo");
  corps.append(doc, chat); Z.append(corps); doc.append(c);
  const ligne = (lab, el) => { const l = mxEl("label", "ml-rep-ligne"); l.append(mxEl("span", "", lab), el); c.append(l); return el; };
  const de = ligne("De", mxEl("select")); de.id = "ml-nouv-de";
  const A = [...ML.adr4]; if (n.de && !A.includes(n.de)) A.unshift(n.de);
  for (const x of A) { const o = mxEl("option", "", x); o.value = x; de.append(o); } de.value = n.de || A[0] || "";
  const a = ligne("À", mxEl("input")); a.id = "ml-nouv-a"; a.type = "text"; a.inputMode = "email"; a.placeholder = "adresse@exemple.be (plusieurs : sépare par une virgule)"; a.value = n.a; a.dataset.micro = "1"; a.spellcheck = false;
  const o = ligne("Objet", mxEl("input")); o.id = "ml-nouv-objet"; o.type = "text"; o.placeholder = "Objet"; o.value = n.objet; o.dataset.micro = "1";
  const ta = mxEl("textarea", "ml-rep-texte"); ta.id = "ml-nouv-texte"; ta.setAttribute("aria-label", "Ton e-mail (écrit par l'agent)"); ta.placeholder = "L'agent écrit l'e-mail ici. Dis-lui en bas à qui tu écris et pourquoi."; ta.readOnly = true; ta.dataset.micro = "1"; ta.tabIndex = -1; ta.value = ML.f?.versions?.at(-1)?.texte ?? ""; const defile = mxEl("div", "ml-compo-defile"); c.append(defile); defile.append(ta); const sigN = mxEl("div", "ml-sig-fixe"); sigN.id = "ml-nouv-sig"; defile.append(sigN);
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
  mlSigFixe($("#ml-nouv-sig"), ML.f);
  mlHauteur(ta); // le texte grandit avec son contenu : une seule zone qui défile (plus de case dans une case)
  env.disabled = !mlAdresseOk(n.a) || !ta.value.trim() || !!ML.f?.travail || ML.partiel != null || ML.envoi || ML.releve?.envoi_actif === false;
  env.textContent = ML.envoi ? "Envoi…" : "Envoyer l'e-mail";
  const f = $("#ml-nouv-fermer"); if (f) f.textContent = n.id ? "Finir plus tard" : "Annuler";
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
document.addEventListener("click", (e) => { const d = $("#ml-regl"); if (d?.open && !d.contains(e.target)) d.open = false; });
if (LOCAL) { mlRafraichir(); addEventListener("focus", mlRafraichir); }

/* ---------- Onglet Prospection (contrat de Léo, livrables/technique/2026-12-06-prospection/contrat.md, 2026-12-06) ----------
   Sur le Mac : les fiches (entreprise/prive/prospection/, servies par /api/prospection/*, même verrou et même jeton que la messagerie).
   En ligne : seulement les compteurs (etat.json > prospection), jamais un nom.
   Tout texte d'une fiche vient du web : écrit par textContent seulement (mxEl), jamais innerHTML. Liens : http(s) seulement, noopener noreferrer.
   La zone d'une fiche n'est reconstruite que si la fiche change (id + rev) : rien de ce que Lucas tape n'est effacé par la relecture des 10 s. */
// Refonte du 2026-12-06 (retours de Lucas) : « Tout » toujours en premier ; peu de statuts (6 groupes) ; un gros bouton « Trouver 5 » ;
// les taxis et flottes TOUJOURS sous Conducteurs ; sur chaque fiche, la bonne personne et son adresse (publiée ou au format de
// l'entreprise), avec le choix du destinataire ; « Préparer l'e-mail » marche dès « Nouveau » ; « Écarter » se défait en un clic.
// les statuts précis du serveur, regroupés en 6 groupes simples (ce que Lucas voit)
const PR_GROUPES = [["tout", "Tout"], ["nouveau", "Nouveaux"], ["acontacter", "À contacter"], ["contacte", "Contactés"], ["interesse", "Intéressés"], ["pas_interesse", "Pas intéressés"], ["ecarte", "Écartés"]];
const PR_GR = { a_trier: "nouveau", retenu: "acontacter", email_pret: "acontacter", contacte: "contacte", repondu: "contacte", interesse: "interesse", pas_interesse: "pas_interesse", ecarte: "ecarte", oppose: "ecarte",
  inscrit: "nouveau", a_appeler: "acontacter", appele: "contacte", valide: "interesse", compte_a_creer: "interesse", refuse: "pas_interesse", en_pause: "ecarte" };
const PR_GS = { nouveau: ["Nouveau", "jaune"], acontacter: ["À contacter", "vert"], contacte: ["Contacté", "gris"], interesse: ["Intéressé", "vert"], pas_interesse: ["Pas intéressé", "mut"], ecarte: ["Écarté", "mut"] };
// étiquettes précises : seulement pour les conducteurs particuliers (leur suite d'étapes compte : appel, validation, compte)
const PR_ST = {
  annonceurs: { a_trier: ["Nouveau", "jaune"], retenu: ["À contacter", "vert"], email_pret: ["À contacter", "vert"], contacte: ["Contacté", "gris"], repondu: ["Contacté", "gris"],
    interesse: ["Intéressé", "vert"], pas_interesse: ["Pas intéressé", "mut"], ecarte: ["Écarté", "mut"], oppose: ["Ne plus contacter", "rouge"] },
  conducteurs: { inscrit: ["Nouveau", "jaune"], a_appeler: ["À appeler", "jaune"], appele: ["Appelé", "gris"], valide: ["Validé", "vert"], compte_a_creer: ["Compte à créer", "gris"],
    refuse: ["Refusé", "mut"], en_pause: ["En pause", "mut"] },
};
// ce qui attend un geste de Lucas (pastille) : par onglet, les compteurs du serveur à additionner
const PR_ATRAITER = { annonceurs: { annonceurs: ["a_trier", "repondu"] }, conducteurs: { flottes: ["a_trier", "repondu"], conducteurs: ["inscrit", "a_appeler"] } };
// ce que Lucas peut faire depuis chaque statut d'une entreprise (le serveur refuse le reste : 409) ; tout se défait
const PR_PASSAGES = {
  contacte: [["interesse", "Intéressé", "plein"], ["pas_interesse", "Pas intéressé"]], repondu: [["interesse", "Intéressé", "plein"], ["pas_interesse", "Pas intéressé"]],
  interesse: [["pas_interesse", "Finalement pas intéressé"], ["contacte", "Remettre en « contacté »"]], pas_interesse: [["interesse", "Finalement intéressé"], ["contacte", "Remettre en « contacté »"]],
  ecarte: [["a_trier", "Remettre dans les nouveaux", "plein"]],
};
const PR_PASSAGES_C = { inscrit: [["a_appeler", "À appeler", "plein"]], a_appeler: [["appele", "Appelé", "plein"]], appele: [["valide", "Validé", "plein"]], valide: [["compte_a_creer", "Créer son compte", "plein"]] };
const PR_NIVEAUX = {
  nominatif_publie: ["Adresse publiée", "vert"], format_deduit: ["Format de l'entreprise", "vert"], generique_verifie: ["Adresse générale vérifiée", "vert"],
  nominatif_accord: ["Accord noté", "vert"], nominatif_sans_accord: ["À revérifier", "jaune"], devine_ne_pas_envoyer: ["Pas prouvée : pas utilisée", "rouge"],
};
const PR_ENVOYABLE = new Set(["nominatif_publie", "format_deduit", "generique_verifie", "nominatif_accord"]);
const PR_ROLES = { decideur: "Décide", marketing: "Marketing", achat_media: "Achat média", communication: "Communication", relais_agence: "Son agence pub", presse: "Presse", gerant: "Gérant", flotte: "Gère la flotte", autre: "Autre" };
const PR_SOURCES = { inscription_site: "Inscrit sur le site", email_recu: "E-mail reçu", contact_lucas: "Contact de Lucas", autre: "Autre" };
const PR_VEHICULES = { particulier: "Voiture particulière", taxi: "Taxi", utilitaire: "Utilitaire", autre: "Autre" };
const PR = { sous: "annonceurs", filtre: "tout", sel: null, nouveau: false, f: null, etat: null, listes: { a: null, c: null },
  sigs: { a: "", c: "" }, etatSig: "", indispo: false, minuteur: 0, occupe: false, accord: { le: "", preuve: "" }, oppConfirme: null };
const prVisible = () => vue === "prospection" && !P.hidden && !!$("#pr");
const prRepeindre = () => { if (prVisible()) prPeindre(); };
const prCompteurs = () => (LOCAL ? PR.etat?.compteurs : ETAT.prospection) ?? null;
// la fiche ouverte : une entreprise (a-…, annonceur ou flotte) ou un conducteur particulier (c-…)
const prGenre = (id) => (String(id ?? "").startsWith("c-") ? "conducteurs" : "annonceurs");
const prG = () => prGenre(PR.sel);
const prNbOnglet = (C, sous) => Object.entries(PR_ATRAITER[sous]).reduce((n, [k, sts]) => n + sts.reduce((m, s) => m + (Number(C?.[k]?.[s]) || 0), 0), 0);
function prNb() { const C = prCompteurs(); return C ? prNbOnglet(C, "annonceurs") + prNbOnglet(C, "conducteurs") : 0; }
const PR_ID = /^[ac]-[0-9a-f]{16}$/;
const prDate = (d) => { const x = new Date(d); return isNaN(x) ? "" : x.toLocaleDateString("fr-BE", { day: "numeric", month: "short", year: "numeric" }); };
// lien vers une source : seulement http(s), ouvert à part, sans rien transmettre à la page ouverte
function prLien(u, texte) {
  let x = null; try { x = new URL(String(u ?? "")); } catch {}
  if (!x || !/^https?:$/.test(x.protocol) || x.username || x.password) return mxEl("span", "pr-url", texte || String(u ?? ""));
  const a = mxEl("a", "pr-url", texte || (x.hostname.replace(/^www\./, "") + (x.pathname.length > 1 ? x.pathname : "")));
  a.href = x.href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = x.href;
  return a;
}
// l'étiquette d'une fiche : le groupe simple (entreprises), l'étape précise (conducteurs particuliers), « ne plus contacter » en rouge
function prTag(x) {
  const [nom, cl] = prGenre(x.id) === "conducteurs" ? PR_ST.conducteurs[x.statut] ?? [x.statut, "mut"] : x.oppose || x.statut === "oppose" ? PR_ST.annonceurs.oppose : PR_GS[PR_GR[x.statut]] ?? [x.statut, "mut"];
  return mxEl("span", "ml-etat " + cl, nom);
}
function prNiveau(niv) { const [nom, cl] = PR_NIVEAUX[niv] ?? ["Pas d'adresse", "mut"]; return mxEl("span", "ml-etat pr-niv " + cl, nom); }
const prPasse = (x, f) => f === "tout" || PR_GR[x.statut] === f;
// les fiches d'un onglet : Annonceurs = les entreprises qui paieraient ; Conducteurs = taxis et flottes (entreprises) + particuliers
function prFiches(sous) {
  const A = PR.listes.a, Cc = PR.listes.c;
  if (sous === "annonceurs") return A && A.filter((x) => x.cible !== "flotte");
  if (!A && !Cc) return null;
  return [...(A ?? []).filter((x) => x.cible === "flotte"), ...(Cc ?? [])];
}

/* ---------- données (serveur du Mac) ---------- */
async function prRafraichir() {
  clearTimeout(PR.minuteur);
  if (!LOCAL) return;
  try {
    const E = await mxApi("/api/prospection");
    PR.indispo = false;
    const s = JSON.stringify(E); let change = s !== PR.etatSig; PR.etatSig = s; PR.etat = E;
    if (change) majBadges();
    if (prVisible()) {
      const [La, Lc] = await Promise.all([mxApi("/api/prospection/annonceurs"), mxApi("/api/prospection/conducteurs")]);
      for (const [k, L] of [["a", La], ["c", Lc]]) { const sl = JSON.stringify(L.fiches ?? []); if (sl !== PR.sigs[k]) { PR.sigs[k] = sl; PR.listes[k] = Array.isArray(L.fiches) ? L.fiches : []; change = true; } }
      // la fiche ouverte : relue si elle a changé (statut, adresse revérifiée…)
      const m = PR.sel && (PR.listes[PR.sel.startsWith("c-") ? "c" : "a"] ?? []).find((x) => x.id === PR.sel);
      if (m && PR.f && m.rev !== PR.f.rev) await prRelire();
    }
    if (change) prRepeindre();
  } catch (e) {
    const avant = PR.indispo; PR.indispo = e.status === 404 ? "ancien" : true;
    if (avant !== PR.indispo) prRepeindre();
  }
  PR.minuteur = setTimeout(prRafraichir, prVisible() || PR.etat?.recherche?.lot_en_cours ? 10000 : 60000);
}
async function prRelire() {
  const id = PR.sel; if (!id) return;
  try { const f = await mxApi(`/api/prospection/${prGenre(id)}/${id}`); if (PR.sel === id) { PR.f = f; prLecture(); } }
  catch { if (PR.sel === id && !PR.f) { PR.f = false; prLecture(); } }
}
async function prAction(chemin, corps, ok, ko) {
  if (PR.occupe) return null;
  PR.occupe = true; prMajActions(); prNav();
  try { const r = await mxPost(chemin, corps); if (ok) infoBulle(ok); return r; }
  catch (e) {
    if (e.status === 409 && e.corps?.erreur === "version") { infoBulle("La fiche a changé entre-temps : je te remets la dernière version, relis puis reclique.", false); await prRelire(); }
    else infoBulle(ko?.(e) || (e.status ? `Rien n'a changé : ${e.corps?.erreur || "refusé"}.` : "Le serveur de ton Mac ne répond pas : rien n'a changé."), false);
    return null;
  } finally { PR.occupe = false; prMajActions(); prNav(); }
}

/* ---------- le panneau ---------- */
function panneauProspection() {
  if (prVisible()) return prPeindre();
  ouvert = null; suivi = null;
  if (!LOCAL) return prEnLigne();
  ouvrir(`${tete("Prospection", "…")}<div class="ml pr" id="pr" data-mlvue="liste">
    <aside class="ml-col ml-nav" aria-label="Annonceurs ou conducteurs">
      <nav class="ml-dossiers" id="pr-sous"></nav>
      <section class="pr-lot" id="pr-lot" aria-label="Chercher de nouvelles entreprises"></section>
    </aside>
    <section class="ml-col ml-liste" aria-label="Liste des fiches">
      <div class="ml-col-haut"><h3 id="pr-titre">Annonceurs</h3><div class="ml-segs ml-tel" id="pr-segs" role="group" aria-label="Annonceurs ou conducteurs"></div></div>
      <div class="pr-lot pr-lot-tel ml-tel" id="pr-lot-tel"></div>
      <div class="ml-filtres pr-filtres" id="pr-filtres"></div>
      <div class="ml-info" id="pr-info" hidden></div>
      <div class="ml-lignes" id="pr-lignes" role="list" data-sc="pr-lignes"></div>
    </section>
    <section class="ml-col ml-lecture" aria-label="Fiche ouverte"><div class="ml-l" id="pr-l"></div></section>
  </div>`, false, true, true);
  prPeindre();
  if (PR.sel && !PR.f) prRelire();
  prRafraichir();
}
// en ligne (GitHub Pages) : les nombres seulement ; les fiches restent sur le Mac
function prEnLigne() {
  ouvrir(`${tete("Prospection")}<div class="ml pr enligne" id="pr"><div class="pr-enligne" id="pr-enligne" data-sc="pr-enligne"></div></div>`, false, true, true);
  prPeindre();
}
function prPeindreEnLigne() {
  const Z = $("#pr-enligne"); if (!Z) return;
  const C = ETAT.prospection, sig = JSON.stringify(C ?? null); if (Z.dataset.sig === sig) return; Z.dataset.sig = sig; Z.replaceChildren();
  const tete0 = mxEl("div", "pr-mac"); tete0.append(mxEl("h3", "", "Les fiches sont sur ton Mac"), mxEl("p", "", "Pour voir les entreprises, préparer un e-mail ou ajouter un conducteur : ouvre le QG sur ton Mac. Ici, seulement les nombres."));
  Z.append(tete0);
  if (!C) { Z.append(mxEl("p", "ml-vide", "Pas encore de chiffres : la prospection n'a pas encore démarré sur ton Mac.")); return; }
  for (const [sous, nom, parts] of [["annonceurs", "Annonceurs", ["annonceurs"]], ["conducteurs", "Conducteurs (taxis, flottes, particuliers)", ["flottes", "conducteurs"]]]) {
    const n = Object.fromEntries(PR_GROUPES.slice(1).map(([k]) => [k, 0]));
    for (const p of parts) for (const [st, v] of Object.entries(C[p] ?? {})) if (PR_GR[st]) n[PR_GR[st]] += Number(v) || 0;
    const tot = Object.values(n).reduce((s, v) => s + v, 0), b = mxEl("section", "pr-compte"), g = mxEl("div", "pr-compte-g");
    b.append(mxEl("h4", "", `${nom} · ${tot}`));
    for (const [k, lib] of PR_GROUPES.slice(1)) { const c = mxEl("div", "pr-chiffre" + (n[k] ? "" : " zero")); c.append(mxEl("b", "", n[k]), mxEl("span", "", lib), mxEl("i", "ml-point " + PR_GS[k][1])); g.append(c); }
    b.append(g); Z.append(b);
  }
  const R = C.recherche ?? {};
  Z.append(mxEl("p", "fine", `${R.dernier_lot ? "Dernière recherche le " + prDate(R.dernier_lot) : "Aucune recherche pour l'instant"}${C.maj ? " · chiffres du " + jourHeure(C.maj) : ""}.`));
}
function prPeindre() {
  if (!$("#pr")) return;
  if (!LOCAL) return prPeindreEnLigne();
  const Z = $("#pr"), fine = P.querySelector(".p-haut .fine"), n = prNb();
  if (fine) fine.textContent = PR.indispo ? "" : !PR.etat ? "chargement…" : n ? `${n} à traiter` : "";
  Z.dataset.mlvue = PR.sel || PR.nouveau ? "lecture" : "liste";
  prNav(); prListe(); prLecture();
}
function prNav() {
  const D = $("#pr-sous"), S = $("#pr-segs"); if (!D || !S) return;
  const C = prCompteurs(); D.replaceChildren(); S.replaceChildren();
  for (const [k, nom, sous] of [["annonceurs", "Annonceurs", "Ils paient la pub"], ["conducteurs", "Conducteurs", "Taxis, flottes, particuliers"]]) {
    const n = prNbOnglet(C, k);
    const b = mlBouton("", "ml-dossier pr-dossier" + (PR.sous === k ? " on" : "")); b.dataset.pa = "sous"; b.dataset.v = k; b.setAttribute("aria-pressed", String(PR.sous === k));
    const t = mxEl("span", "pr-dossier-t"); t.append(mxEl("span", "", nom), mxEl("small", "", sous));
    b.append(t, mxEl("em", "ml-nb", n || "")); D.append(b);
    const s = mlBouton(nom, "ml-seg" + (PR.sous === k ? " on" : "")); s.dataset.pa = "sous"; s.dataset.v = k; if (n) s.append(mxEl("em", "ml-nb", n)); S.append(s);
  }
  for (const Zl of [$("#pr-lot"), $("#pr-lot-tel")]) prLot(Zl);
  $("#pr-lot-tel").hidden = !!PR.sel || PR.nouveau;
}
// la recherche : un gros bouton « Trouver 5 … » ; pendant la recherche, seulement « l'agent cherche » et « Arrêter »
const PR_CIBLE = { annonceurs: "annonceur", conducteurs: "flotte" };
const prQuoi = (cible) => (cible === "flotte" ? "taxis ou flottes" : "annonceurs");
function prTrouverPourquoi() {
  const R = PR.etat?.recherche; if (!R) return null;
  const sem = R.semaine ?? {};
  if (!R.active) return /consigne/.test(R.raison ?? "") ? "La recherche n'est pas encore en marche : il manque ses critères (pôle Prospection)." : "La recherche est coupée : rallume-la à gauche.";
  if (R.lot_en_cours) return "L'agent cherche : les entreprises trouvées arriveront ici.";
  if (Number(sem.plafond) > 0 && Number(sem.lances) >= Number(sem.plafond)) return "Le plafond de recherches de la semaine est atteint : la suite viendra la semaine prochaine.";
  return "";
}
function prLot(Z) {
  if (!Z) return; Z.replaceChildren();
  const R = PR.etat?.recherche; if (!R) return;
  const cible = PR_CIBLE[PR.sous], lot = R.lot_en_cours, sem = R.semaine ?? {}, plein0 = Number(sem.plafond) > 0 && Number(sem.lances) >= Number(sem.plafond);
  if (lot) {
    const l = mxEl("div", "pr-lot-encours"), t = mxEl("span", "pr-lot-txt");
    t.append(mxEl("i", "ml-roue"), mxEl("span", "", ` L'agent cherche ${Number(lot.demande) || 5} ${prQuoi(lot.cible)}…`));
    const dep = mxEl("span", "fine"); if (lot.debut) { dep.append("depuis "); const d = mxEl("span", "", duree(lot.debut)); d.dataset.depuis = lot.debut; dep.append(d); }
    const ar = mlBouton("Arrêter", "ml-lien"); ar.dataset.pa = "arreter";
    l.append(t, mxEl("span", "fine", "Pour chaque entreprise : la bonne personne et son e-mail, vérifiés sur les pages. Tu peux faire autre chose."), dep, ar);
    Z.append(l); return;
  }
  if (!R.active) {
    const consigne = /consigne/.test(R.raison ?? "");
    Z.append(mxEl("p", "fine pr-raison", consigne ? "Pas encore en marche : il manque les critères de recherche (pôle Prospection)." : "La recherche est coupée."));
    if (!consigne) { const s = mlBouton("Rallumer la recherche", "ml-bt plein pr-trouver"); s.dataset.pa = "reglage"; s.dataset.v = "1"; Z.append(s); }
    return;
  }
  const bt = mlBouton("", "ml-bt plein pr-trouver"); bt.dataset.pa = "trouver"; bt.dataset.v = cible;
  bt.append(mxEl("span", "pr-loupe", "⌕"), mxEl("span", "", `Trouver 5 ${prQuoi(cible)}`));
  bt.disabled = plein0 || PR.occupe;
  bt.title = plein0 ? "Plafond de la semaine atteint." : "L'agent cherche 5 entreprises sur le web, avec la bonne personne et son e-mail. Rien n'est envoyé.";
  Z.append(bt, mxEl("p", "fine", plein0 ? `Plafond de la semaine atteint (${sem.plafond} recherches).` : "Avec la bonne personne et son e-mail. Rien n'est envoyé."));
  // seulement ce qui compte : la dernière recherche de cet onglet a échoué ou n'a rien rapporté
  const d = R.dernier;
  if (d && (d.cible || "annonceur") === cible) {
    if (d.etat === "echec") Z.append(mxEl("p", "fine rouge", `La dernière recherche n'a pas abouti : ${d.erreur || "raison inconnue"}. Relance-la.`));
    else if (d.etat === "fini" && !Number(d.resultat?.creees)) Z.append(mxEl("p", "fine jaune", "La dernière recherche n'a rien trouvé de nouveau. Relance-la : l'agent change de secteur à chaque fois."));
  }
}
// le filtre de la liste : un menu déroulant, « Tout » en premier (Lucas, 2026-12-06)
function mlMenu(id, options, valeur, quand) {
  const s = mxEl("select", "ml-menu"); s.id = id; s.setAttribute("aria-label", "Filtrer la liste");
  for (const [k, t] of options) { const o = mxEl("option", "", t); o.value = k; o.selected = k === valeur; s.append(o); }
  s.addEventListener("change", () => quand(s.value));
  return s;
}
function prListe() {
  const sous = PR.sous, F = $("#pr-filtres"), Z = $("#pr-lignes"), L0 = prFiches(sous);
  $("#pr-titre").textContent = sous === "annonceurs" ? "Annonceurs" : "Conducteurs";
  // le menu n'est refait que si ses nombres changent (sinon il se fermerait sous la souris pendant la relecture des 10 s)
  const opts = PR_GROUPES.map(([k, nom]) => [k, L0 ? `${nom} (${L0.filter((x) => prPasse(x, k)).length})` : nom]), so = JSON.stringify([sous, PR.filtre, opts]);
  if (F.dataset.sig !== so) {
    F.dataset.sig = so; F.replaceChildren();
    const lab = mxEl("label", "ml-menu-l"); lab.append(mxEl("span", "fine", "Voir"), mlMenu("pr-filtre", opts, PR.filtre, (v) => { PR.filtre = v; prPeindre(); }));
    F.append(lab);
    if (sous === "conducteurs") { const a = mlBouton("+ Ajouter un particulier", "ml-filtre pr-ajout"); a.dataset.pa = "nouveau"; F.append(a); }
  }
  prInfo();
  const L = (L0 ?? []).filter((x) => prPasse(x, PR.filtre)).sort((a, b) => new Date(b.modifie_le || 0) - new Date(a.modifie_le || 0));
  const sig = JSON.stringify([sous, PR.filtre, PR.sel, L.map((x) => [x.id, x.rev, x.statut, x.niveau, x.oppose, x.qui]), !!L0, PR.indispo, prTrouverPourquoi()]);
  if (Z.dataset.sig === sig) return; Z.dataset.sig = sig;
  const haut = Z.scrollTop; Z.replaceChildren();
  const quoi = prQuoi(PR_CIBLE[sous]);
  if (!L0) Z.append(mxEl("p", "ml-vide", PR.indispo ? "La prospection de ton Mac ne répond pas pour l'instant." : "Chargement des fiches…"));
  else if (!L.length) Z.append(mxEl("p", "ml-vide", PR.filtre !== "tout" ? "Rien ici pour ce filtre." : `Aucune fiche pour l'instant. ${prTrouverPourquoi() || `Clique sur « Trouver 5 ${quoi} ».`}${sous === "conducteurs" ? " Un particulier : « + Ajouter un particulier »." : ""}`));
  for (const x of L) {
    const c = prGenre(x.id) === "conducteurs";
    const b = mlBouton("", "ml-ligne pr-ligne" + (PR.sel === x.id ? " on" : "")); b.dataset.pa = "ouvrir"; b.dataset.id = x.id; b.setAttribute("role", "listitem");
    if (PR.filtre === "tout" && ["contacte", "interesse", "pas_interesse", "ecarte"].includes(PR_GR[x.statut])) b.classList.add("traite");
    const pied = mxEl("span", "ml-pied"); pied.append(prTag(x));
    if (!c) pied.append(x.oppose ? mxEl("span") : prNiveau(x.niveau));
    if (sous === "conducteurs") pied.append(mxEl("span", "ml-alias", c ? "particulier" : "taxi / flotte"));
    // la personne à qui l'e-mail ira (ou l'adresse générale)
    const qui = c ? "" : x.qui?.nom ? `${x.qui.nom}${x.qui.fonction ? " · " + x.qui.fonction : ""}` : x.general ? "Adresse générale de l'entreprise" : x.personnes ? "Personne trouvée, adresse non prouvée" : "Personne pas encore trouvée";
    b.append(mxEl("span", "ml-qui", (c ? x.prenom : x.nom) || "(sans nom)"), mxEl("span", "ml-quand", x.modifie_le ? jourHeure(x.modifie_le) : ""));
    if (qui) b.append(mxEl("span", "ml-debut pr-qui" + (x.qui?.nom ? "" : " mut"), qui));
    b.append(mxEl("span", "ml-debut", (c ? [x.commune] : [x.secteur, x.ville]).filter(Boolean).join(" · ") || " "), pied);
    Z.append(b);
  }
  Z.scrollTop = haut;
}
function prInfo() {
  const I = $("#pr-info"), t = []; I.replaceChildren();
  if (PR.indispo === "ancien") t.push(["jaune", "L'onglet Prospection démarre au prochain redémarrage du QG sur ton Mac."]);
  else if (PR.indispo) t.push(["rouge", "Le serveur de ton Mac ne répond pas : la liste n'est plus à jour."]);
  else if (PR.etat && !PR.etat.modele) t.push(["", "Le modèle d'e-mail de prospection n'est pas encore écrit : « Préparer l'e-mail » attend le pôle Prospection."]);
  if (PR.etat?.envoyes_aujourdhui) t.push(["", `${PR.etat.envoyes_aujourdhui} e-mail${PR.etat.envoyes_aujourdhui > 1 ? "s" : ""} de prospection parti${PR.etat.envoyes_aujourdhui > 1 ? "s" : ""} aujourd'hui.`]);
  for (const [c, x] of t) I.append(mxEl("p", c, x));
  I.hidden = !t.length;
}

/* ---------- la fiche ouverte ---------- */
function prLecture() {
  const Z = $("#pr-l"); if (!Z) return;
  const cle = PR.sous + ":" + (PR.nouveau ? "nouveau" : PR.sel ? `${PR.sel}:${PR.f ? PR.f.rev : PR.f === false ? "x" : "…"}` : "vide");
  if (Z.dataset.cle !== cle) {
    // la fiche change (nouvelle version) : ce que Lucas tapait dans « accord » est gardé à part (PR.accord) et remis
    Z.dataset.cle = cle; Z.replaceChildren(); PR.oppConfirme = null;
    if (PR.nouveau) prNouveauForm(Z); else if (!PR.sel) Z.append(prAccueil()); else prConstruire(Z);
  }
  prMajActions();
}
function prAccueil() {
  const a = mxEl("div", "ml-accueil");
  const ol = mxEl("ol");
  if (PR.sous === "conducteurs") {
    a.append(mxEl("h3", "", "Ceux qui porteront les pubs"));
    for (const t of ["« Trouver 5 taxis ou flottes » : l'agent cherche des sociétés de taxis et des entreprises avec des véhicules, et le gérant ou la personne qui gère la flotte.",
      "Les particuliers viennent des inscriptions du site, des e-mails reçus et de tes contacts : « + Ajouter un particulier ».",
      "Une société : « Préparer l'e-mail ». Un particulier : tu l'appelles, puis tu le valides."]) ol.append(mxEl("li", "", t));
  } else {
    a.append(mxEl("h3", "", "Les marques qui paieraient une campagne"));
    for (const t of ["« Trouver 5 annonceurs » : l'agent cherche des grandes enseignes et des grosses PME qui font de la pub, et dans chacune la bonne personne (marketing, communication, achat média).",
      "Son e-mail est vérifié : écrit tel quel sur une page, ou calculé avec le format d'adresse de l'entreprise (prouvé par une autre adresse publiée).",
      "« Préparer l'e-mail » : l'agent l'écrit pour cette personne, en citant ce que l'entreprise vient de faire.", "Tu le relis dans E-mails, puis tu l'envoies. Rien ne part sans ton clic."]) ol.append(mxEl("li", "", t));
  }
  a.append(ol, mxEl("p", "fine", "Ouvre une fiche de la liste."));
  return a;
}
function prHaut(Z, titre) {
  const h = mxEl("div", "ml-haut"), r = mlBouton("‹", "ml-retour"); r.dataset.pa = "retour"; r.setAttribute("aria-label", "Retour à la liste");
  const t = mxEl("div", "ml-titre"); t.append(mxEl("h3", "", titre), mxEl("span", "pr-tags")); h.append(r, t); Z.append(h);
}
const prBloc = (titre, cls = "") => { const s = mxEl("section", "pr-bloc" + (cls ? " " + cls : "")); if (titre) s.append(mxEl("h4", "", titre)); return s; };
const prLigne = (nom, val) => { const l = mxEl("div", "pr-champ"); l.append(mxEl("span", "fine", nom), val instanceof Node ? val : mxEl("span", "", val)); return l; };
function prConstruire(Z) {
  const f = PR.f, g = prG(), m = (PR.listes[g === "conducteurs" ? "c" : "a"] ?? []).find((x) => x.id === PR.sel);
  prHaut(Z, (g === "annonceurs" ? f?.entreprise?.nom ?? m?.nom : [f?.prenom ?? m?.prenom, f?.nom].filter(Boolean).join(" ")) || "(sans nom)");
  if (!f) return Z.append(mxEl("p", "ml-vide", f === false ? "Impossible d'ouvrir cette fiche pour l'instant." : "Chargement…"));
  const doc = mxEl("div", "ml-doc pr-doc"); doc.dataset.sc = "pr-doc-" + PR.sel;
  if (g === "annonceurs") prDocAnnonceur(doc, f); else prDocConducteur(doc, f);
  const bas = mxEl("div", "pr-actions"); bas.id = "pr-actions";
  Z.append(doc, bas);
}
// une carte « personne » : nom, fonction, rôle, adresse et sa preuve ; « Lui écrire » change le destinataire
function prPersonne(f, p, i) {
  const em = p.email, niv = em?.niveau, v = em?.verification ?? {}, choisi = f.contact?.choix === i, ok = !!em?.adresse && PR_ENVOYABLE.has(niv) && !f.oppose;
  const c = mxEl("div", "pr-pers" + (choisi ? " on" : "") + (ok ? "" : " ko"));
  const h = mxEl("div", "pr-pers-h"), nom = mxEl("div", "pr-pers-nom");
  nom.append(mxEl("b", "", i === "general" ? "Adresse générale" : p.nom || "(nom inconnu)"));
  if (p.fonction) nom.append(mxEl("span", "fine", p.fonction));
  h.append(nom);
  if (p.role && PR_ROLES[p.role]) h.append(mxEl("span", "ml-alias pr-role", PR_ROLES[p.role]));
  if (choisi) h.append(mxEl("span", "pr-ici", "✓ L'e-mail ira ici"));
  else if (ok && ["a_trier", "retenu"].includes(f.statut)) { const b = mlBouton(i === "general" ? "Écrire ici plutôt" : "Lui écrire plutôt", "ml-bt petit"); b.dataset.pa = "choisir"; b.dataset.v = String(i); h.append(b); }
  c.append(h);
  const a = mxEl("div", "pr-adr");
  if (em?.adresse) a.append(mxEl("b", "", em.adresse), prNiveau(niv)); else a.append(mxEl("span", "fine", "Adresse e-mail pas trouvée"));
  c.append(a);
  const preuve = mxEl("p", "fine pr-vue");
  if (niv === "format_deduit") preuve.append(`Calculée : l'entreprise écrit ses adresses au format ${v.modele || "?"} (exemple ${v.exemple || "?"}, vu sur `, prLien(v.page), ").");
  else if (niv === "devine_ne_pas_envoyer") preuve.append("Pas retrouvée telle quelle : on ne l'utilise pas", v.raison ? ` (${v.raison})` : "", ".");
  else if (v.page) preuve.append(niv === "generique_verifie" ? "Vue sur " : "Écrite telle quelle sur ", prLien(v.page), v.le ? ` · vérifiée le ${prDate(v.le)}` : "");
  if (preuve.childNodes.length) c.append(preuve);
  if (v.extrait && niv !== "devine_ne_pas_envoyer") c.append(mxEl("blockquote", "pr-extrait", v.extrait));
  if (p.page && i !== "general") { const s = mxEl("p", "fine pr-vue"); s.append("Nom et fonction vus sur ", prLien(p.page)); c.append(s); }
  if (em?.accord) c.append(mxEl("p", "fine vert", `Accord du ${prDate(em.accord.le)} : ${em.accord.preuve ?? ""}`));
  return c;
}
function prDocAnnonceur(doc, f) {
  const e = f.entreprise ?? {}, c = f.contact ?? {}, P = Array.isArray(f.personnes) ? f.personnes : [], sg = f.signal;
  // 1. à qui écrire : les personnes trouvées (la meilleure d'abord), puis l'adresse générale
  const ct = prBloc(f.cible === "flotte" ? "À qui écrire (gérant ou flotte)" : "À qui écrire", "pr-contact");
  if (f.oppose) ct.append(mxEl("p", "fine rouge", "Cette adresse est dans la liste « ne plus contacter » : plus aucun e-mail ne peut partir vers elle."));
  P.forEach((p, i) => ct.append(prPersonne(f, p, i)));
  if (c.general?.adresse) ct.append(prPersonne(f, { email: c.general }, "general"));
  // anciennes fiches : une seule adresse, sans personnes
  if (!P.length && !c.general && c.email?.adresse) ct.append(prPersonne({ ...f, contact: { ...c, choix: 0 } }, { email: c.email }, 0));
  if (!P.length && !c.general && !c.email?.adresse) ct.append(mxEl("p", "fine", "Personne ni adresse trouvée. Tu peux appeler ou écrire sur LinkedIn à la main, ou l'écarter."));
  if (c.email?.niveau === "nominatif_sans_accord" && !f.oppose) ct.append(prAccordForm());
  if (e.telephone?.numero) { const p = mxEl("p", "pr-tel"); p.append(mxEl("b", "", e.telephone.numero)); if (e.telephone.page) p.append(mxEl("span", "fine", " · vu sur "), prLien(e.telephone.page)); ct.append(p); }
  doc.append(ct);
  // 2. pourquoi elle : le fait récent (signal) et ce qu'on lui propose (angle)
  const pq = prBloc("Pourquoi elle");
  pq.append(mxEl("p", "pr-pourquoi", f.pourquoi || "(pas de raison donnée)"));
  if (sg?.texte) { const p = mxEl("p", "pr-signal"); p.append(mxEl("b", "", "Ce qu'elle vient de faire : "), sg.texte, " "); if (sg.url) p.append(prLien(sg.url, "(source)")); pq.append(p); }
  if (f.angle) { const p = mxEl("p", "pr-signal"); p.append(mxEl("b", "", "Ce qu'on lui propose : "), f.angle); pq.append(p); }
  doc.append(pq);
  const en = prBloc("L'entreprise");
  if (e.site) en.append(prLigne("Site", prLien(e.site)));
  for (const [k, nom] of [["secteur", "Secteur"], ["ville", "Ville"], ["forme", "Forme"], ["bce", "N° d'entreprise"]]) if (e[k]) en.append(prLigne(nom, e[k]));
  en.append(prLigne("Type", f.cible === "flotte" ? "Taxi ou flotte : ses véhicules porteraient les pubs" : "Annonceur : elle paierait une campagne"));
  doc.append(en);
  // toutes les pages d'où viennent les infos, cliquables pour vérifier soi-même
  const pv = (x) => x?.verification?.page;
  const urls = [...new Set([e.site, sg?.url, pv(c.general), ...P.flatMap((p) => [p.page, pv(p.email)]), e.telephone?.page, pv(c.email)].filter(Boolean))];
  if (urls.length) { const s = prBloc("Sources (clique pour vérifier)"), ul = mxEl("ul", "pr-sources"); for (const u of urls) { const li = mxEl("li"); li.append(prLien(u)); ul.append(li); } s.append(ul); doc.append(s); }
  if (f.notes) { const n = prBloc("Tes notes"); n.append(mxEl("p", "pr-pourquoi", f.notes)); doc.append(n); }
  prHistorique(doc, f);
  if (f.statut !== "oppose" && c.email?.adresse) { const o = mlBouton("Ne plus jamais contacter cette adresse", "ml-lien pr-opp"); o.dataset.pa = "opposition"; doc.append(o); }
}
function prDocConducteur(doc, f) {
  const v = f.vehicule ?? {}, b = prBloc("Contact");
  if (f.telephone) b.append(prLigne("Téléphone", f.telephone)); if (f.email) b.append(prLigne("E-mail", f.email)); if (f.commune) b.append(prLigne("Commune", f.commune));
  b.append(prLigne("D'où il vient", PR_SOURCES[f.source] ?? f.source ?? "?"));
  doc.append(b);
  const vb = prBloc("Véhicule");
  vb.append(prLigne("Type", PR_VEHICULES[v.type] ?? v.type ?? "?"));
  const mm = [v.marque, v.modele, v.annee].filter(Boolean).join(" "); if (mm) vb.append(prLigne("Modèle", mm));
  const oui = { oui: "oui", non: "non", inconnu: "pas encore su" };
  vb.append(prLigne("Leasing", oui[v.leasing] ?? "pas encore su"));
  if (v.leasing === "oui") vb.append(prLigne("Accord du loueur", oui[v.accord_loueur] ?? "pas encore su"));
  doc.append(vb);
  if (f.consentement) { const c = prBloc("Son accord"); c.append(mxEl("p", "", `${prDate(f.consentement.le)} · ${f.consentement.comment ?? ""}`)); doc.append(c); }
  if (f.notes) { const n = prBloc("Tes notes"); n.append(mxEl("p", "pr-pourquoi", f.notes)); doc.append(n); }
  prHistorique(doc, f);
}
function prHistorique(doc, f) {
  const H = (f.historique ?? []).slice(-8).reverse(); if (!H.length) return;
  const g = prG(), h = prBloc("Historique"), ul = mxEl("ul", "pr-histo");
  const lib = (k) => (g === "conducteurs" ? PR_ST.conducteurs[k]?.[0] : k === "oppose" ? "ne plus contacter" : k === "email_pret" ? "e-mail préparé" : PR_GS[PR_GR[k]]?.[0]) ?? k;
  for (const x of H) { const li = mxEl("li"); li.append(mxEl("span", "fine", x.le ? jourHeure(x.le) : ""), mxEl("span", "", `${String(x.quoi ?? "").replace(/^statut (\w+)$/, (t, k) => "statut : " + lib(k).toLowerCase())}${x.par && x.par !== "lucas" ? ` (${x.par})` : ""}`)); ul.append(li); }
  h.append(ul); doc.append(h);
}
// accord préalable d'une personne (anciennes fiches) : date + preuve ; ce que Lucas tape est gardé dans PR.accord
function prAccordForm() {
  const d = mxEl("details", "pr-accord"); d.open = !!(PR.accord.le || PR.accord.preuve);
  d.append(mxEl("summary", "", "Elle t'a donné son accord ? Note-le ici"));
  const le = mxEl("input"); le.type = "date"; le.max = new Date().toISOString().slice(0, 10); le.value = PR.accord.le; le.dataset.k = "le";
  const pr = mxEl("textarea"); pr.maxLength = 500; pr.rows = 2; pr.placeholder = "Comment et où (ex. : au salon, elle m'a dit oui pour recevoir notre offre)"; pr.value = PR.accord.preuve; pr.dataset.k = "preuve";
  for (const z of [le, pr]) z.addEventListener("input", () => { PR.accord[z.dataset.k] = z.value; });
  const bt = mlBouton("Noter l'accord", "ml-bt petit"); bt.dataset.pa = "accord";
  const l1 = mxEl("label", "pr-f"); l1.append(mxEl("span", "fine", "Date de l'accord"), le);
  const l2 = mxEl("label", "pr-f"); l2.append(mxEl("span", "fine", "Preuve"), pr);
  d.append(l1, l2, bt);
  return d;
}
// la barre du bas : toujours visible (hors de la zone qui défile). Préparer, changer de statut, Écarter ; la raison quand c'est grisé.
function prMajActions() {
  const B = $("#pr-actions"), f = PR.f; if (!B) return;
  const tz = P.querySelector(".pr-tags"); if (tz && f) tz.replaceChildren(prTag(f));
  B.replaceChildren(); if (!f) return;
  const ligne = mxEl("div", "pr-boutons"), raison = mxEl("p", "pr-raison fine");
  const bt = (k, t, cls = "", v = "") => { const b = mlBouton(t, "ml-bt" + (cls ? " " + cls : "")); b.dataset.pa = k; if (v) b.dataset.v = v; b.disabled = PR.occupe; ligne.append(b); return b; };
  if (prG() === "annonceurs") {
    const em = f.contact?.email, niv = em?.niveau;
    if (f.statut === "email_pret" && f.email_id) { bt("email", "Ouvrir l'e-mail", "plein"); raison.textContent = "L'e-mail est prêt dans E-mails : relis-le, puis envoie-le."; }
    else if (f.statut === "a_trier" || f.statut === "retenu") {
      const why = f.oppose || f.statut === "oppose" ? "Cette entreprise ne veut plus être contactée."
        : !em?.adresse ? "Pas d'adresse utilisable : appelle ou écris sur LinkedIn à la main, ou écarte-la."
        : !PR_ENVOYABLE.has(niv) ? (niv === "nominatif_sans_accord" ? "Adresse à revérifier : note l'accord ou choisis une autre adresse." : "Adresse pas prouvée : on ne l'utilise pas. Choisis une autre adresse.")
        : PR.etat && !PR.etat.modele ? "Le modèle d'e-mail n'est pas encore écrit (pôle Prospection)." : "";
      // grisé dès le dessin (jamais après coup) ; la raison est écrite juste en dessous
      const p = bt("preparer", "Préparer l'e-mail", "plein"); p.disabled = PR.occupe || !!why;
      if (why) { raison.textContent = why; p.setAttribute("aria-describedby", "pr-raison"); raison.id = "pr-raison"; }
      else raison.textContent = `L'agent écrit l'e-mail pour ${em.adresse}. Il s'ouvre dans E-mails : rien ne part sans ton clic.`;
      bt("statut", "Écarter", "pr-ecarter", "ecarte");
    }
    for (const [st, t, cls] of PR_PASSAGES[f.statut] ?? []) bt("statut", t, cls === "plein" ? "plein" : "", st);
    if (f.statut === "ecarte") raison.textContent = "Écartée : elle ne revient plus dans les recherches. Un clic pour la remettre.";
  } else {
    for (const [st, t] of PR_PASSAGES_C[f.statut] ?? []) {
      const b = bt("statut", t, "plein", st);
      // pas encore de serveur de comptes : grisé et expliqué (le serveur refuserait de toute façon)
      if (st === "compte_a_creer") { b.disabled = true; raison.textContent = "Créer son compte : pas encore possible, l'application n'a pas encore de serveur de comptes (c'est une maquette)."; }
    }
    if (f.statut === "en_pause") bt("statut", "Reprendre", "plein", prAvantPause(f));
    else if (f.statut !== "refuse") bt("statut", "Mettre en pause", "", "en_pause");
    if (f.statut !== "refuse") bt("statut", "Refuser", "pr-ecarter", "refuse");
  }
  if (PR.oppConfirme === f.id) { raison.textContent = "Sûr ? L'adresse ne pourra plus jamais recevoir d'e-mail d'adsmove. Reclique sur « Ne plus jamais contacter » pour confirmer."; raison.classList.add("rouge"); }
  B.append(ligne); if (raison.textContent) B.append(raison);
  B.hidden = !ligne.childElementCount && !raison.textContent;
}
// en pause → le statut d'avant : celui que le serveur a gardé (statut_avant), sinon lu dans l'historique « statut x »
function prAvantPause(f) {
  if (f.statut_avant && PR_ST.conducteurs[f.statut_avant] && f.statut_avant !== "en_pause") return f.statut_avant;
  const H = (f.historique ?? []).map((x) => /^statut (\w+)/.exec(x.quoi ?? "")?.[1]).filter((s) => s && PR_ST.conducteurs[s]);
  const i = H.lastIndexOf("en_pause"); const av = i > 0 ? H[i - 1] : null;
  return av && av !== "en_pause" && av !== "refuse" ? av : "inscrit";
}
// nouveau conducteur particulier : formulaire simple (jamais reconstruit pendant qu'il est ouvert)
function prNouveauForm(Z) {
  prHaut(Z, "Nouveau conducteur");
  const doc = mxEl("div", "ml-doc pr-doc"), fm = mxEl("form", "pr-form"); fm.id = "pr-nouveau"; fm.autocomplete = "off";
  const champ = (k, nom, type = "text", ex = "", max = 120) => { const l = mxEl("label", "pr-f"), z = mxEl("input"); z.type = type; z.name = k; z.placeholder = ex; z.maxLength = max; l.append(mxEl("span", "fine", nom), z); return l; };
  const choix = (k, nom, opts) => { const l = mxEl("label", "pr-f"), s = mxEl("select"); s.name = k; for (const [v, t] of Object.entries(opts)) { const o = mxEl("option", "", t); o.value = v; s.append(o); } l.append(mxEl("span", "fine", nom), s); return l; };
  const auj = new Date().toISOString().slice(0, 10), le = champ("le", "Date de son accord", "date"); le.querySelector("input").value = auj; le.querySelector("input").max = auj;
  const com = mxEl("label", "pr-f"), ta = mxEl("textarea"); ta.name = "comment"; ta.rows = 2; ta.maxLength = 500; ta.placeholder = "Il s'est inscrit sur le site / il m'a dit oui au téléphone le …"; com.append(mxEl("span", "fine", "Comment il a dit oui"), ta);
  const g = mxEl("div", "pr-grille");
  g.append(champ("prenom", "Prénom *", "text", "", 60), champ("nom", "Nom", "text", "", 60), champ("telephone", "Téléphone", "tel", "+32 4…", 30), champ("email", "E-mail", "email", "", 254),
    champ("commune", "Commune (pas d'adresse)", "text", "", 80), choix("type", "Véhicule", PR_VEHICULES), choix("source", "D'où il vient", PR_SOURCES), le);
  const err = mxEl("p", "pr-raison fine rouge"); err.id = "pr-nouveau-err";
  fm.append(g, com, mxEl("p", "fine", "Il faut un téléphone ou un e-mail, et son accord. Rien de ceci ne quitte ton Mac."), err);
  doc.append(fm); Z.append(doc);
  const bas = mxEl("div", "pr-actions"), l = mxEl("div", "pr-boutons"), ok = mlBouton("Ajouter le conducteur", "ml-bt plein"), an = mlBouton("Annuler", "ml-bt");
  ok.dataset.pa = "creer"; an.dataset.pa = "retour"; l.append(ok, an); bas.append(l); Z.append(bas);
}
async function prCreer(bt) {
  const fm = $("#pr-nouveau"); if (!fm) return; const v = (k) => fm.elements[k]?.value.trim() ?? "", err = $("#pr-nouveau-err");
  if (!v("prenom")) { err.textContent = "Il manque le prénom."; return; }
  if (!v("telephone") && !v("email")) { err.textContent = "Il faut au moins un téléphone ou un e-mail."; return; }
  if (!v("comment") || !v("le")) { err.textContent = "Note comment et quand il a dit oui."; return; }
  err.textContent = ""; bt.disabled = true;
  const corps = { prenom: v("prenom"), source: v("source"), consentement: { le: v("le"), comment: v("comment") }, vehicule: { type: v("type") } };
  for (const k of ["nom", "telephone", "email", "commune"]) if (v(k)) corps[k] = v(k);
  try {
    const f = await mxPost("/api/prospection/conducteurs/nouveau", corps);
    infoBulle("Conducteur ajouté.");
    PR.nouveau = false; PR.sel = f.id; PR.f = f; PR.filtre = "tout"; PR.sigs.c = ""; prPeindre(); prRafraichir();
  } catch (e) { err.textContent = e.status ? `Pas ajouté : ${e.corps?.erreur || "refusé"}.` : "Pas ajouté : le serveur de ton Mac ne répond pas."; bt.disabled = false; }
}
function prFermerFiche() { Object.assign(PR, { sel: null, f: null, nouveau: false, oppConfirme: null, accord: { le: "", preuve: "" } }); }
function prOuvrir(id) {
  if (!PR_ID.test(String(id ?? ""))) return;
  if (PR.sel !== id) prFermerFiche();
  PR.sel = id; prPeindre(); if (!grand()) $("#pr-l")?.scrollTo?.(0, 0); prRelire();
}
// l'e-mail préparé s'ouvre dans l'onglet E-mails (dossier Brouillons), comme un nouvel e-mail
function prOuvrirEmail(id) {
  if (!/^n-[0-9a-z]+$/i.test(String(id ?? ""))) return;
  ML.dossier = "brouillons"; ML.adr = null; onglet("emails"); mlOuvrir(id);
}
// après un changement de statut : la fiche à jour, la liste relue
function prApres(f, r) { if (r && PR.sel === f.id) { PR.f = r; PR.sigs.a = PR.sigs.c = ""; prLecture(); prRafraichir(); } }

/* ---------- clics de l'onglet ---------- */
P.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-pa]"); if (!el || !P.contains(el) || !$("#pr") || el.disabled) return;
  const k = el.dataset.pa, v = el.dataset.v, f = PR.f;
  if (k === "sous") { if (PR.sous === v && !PR.sel && !PR.nouveau) return; prFermerFiche(); PR.sous = v; PR.filtre = "tout"; $("#pr-lignes").scrollTop = 0; prPeindre(); prRafraichir(); }
  else if (k === "ouvrir") prOuvrir(el.dataset.id);
  else if (k === "retour") { prFermerFiche(); prPeindre(); }
  else if (k === "nouveau") { prFermerFiche(); PR.nouveau = true; prPeindre(); }
  else if (k === "creer") prCreer(el);
  else if (k === "trouver") {
    const cible = v === "flotte" ? "flotte" : "annonceur";
    const r = await prAction("/api/prospection/recherche", { cible }, `C'est parti : l'agent cherche 5 ${prQuoi(cible)}, avec la bonne personne et son e-mail. Tu peux faire autre chose.`, (x) => x.status === 409 ? "Une recherche est déjà en cours." : x.status === 429 ? "Plafond de la semaine atteint." : x.status === 423 ? "La recherche est coupée." : x.status === 503 ? `Pas lancé : ${x.corps?.erreur || "il manque quelque chose sur ton Mac"}.` : "");
    if (r) prRafraichir();
  }
  else if (k === "arreter") { if (await prAction("/api/prospection/recherche/arreter", {}, "Recherche arrêtée. Les fiches déjà vérifiées sont gardées.")) prRafraichir(); }
  else if (k === "reglage") { if (await prAction("/api/prospection/reglages", { recherche: !!v }, v ? "Recherche rallumée." : "Recherche coupée.")) prRafraichir(); }
  else if (!f) return;
  else if (k === "statut") {
    if (v === "compte_a_creer") return;
    const g = prG();
    const r = await prAction(`/api/prospection/${g}/${f.id}/statut`, { statut: v, rev: f.rev }, v === "ecarte" ? "Écartée. Tu peux la remettre d'un clic (filtre « Écartés »)." : "", (x) => x.status === 409 && x.corps?.erreur === "pas_de_serveur_de_comptes" ? "Pas encore possible : l'application n'a pas de serveur de comptes." : x.status === 409 ? "Ce changement n'est pas possible depuis ce statut." : "");
    prApres(f, r);
  }
  else if (k === "choisir") {
    const ch = v === "general" ? "general" : Number(v);
    const r = await prAction(`/api/prospection/annonceurs/${f.id}/choisir`, { rev: f.rev, choix: ch }, "C'est noté : l'e-mail ira à cette adresse.", (x) => x.status === 422 ? "Pas d'adresse utilisable pour ce choix." : x.status === 409 ? "Plus possible de changer : l'e-mail est déjà préparé." : "");
    prApres(f, r);
  }
  else if (k === "preparer") {
    const r = await prAction(`/api/prospection/annonceurs/${f.id}/preparer`, { rev: f.rev }, "", (x) => x.status === 422 ? "Cette adresse ne permet pas l'envoi : rien n'a été préparé." : x.status === 503 ? "Le modèle d'e-mail n'est pas encore écrit (pôle Prospection)." : x.status === 423 ? "L'envoi est coupé (E-mails › Réglages)." : x.status === 409 && x.corps?.email_id ? "Déjà préparé : je l'ouvre." : x.status === 409 ? `Rien n'a été préparé : ${x.corps?.erreur || "déjà fait"}.` : x.status === 429 ? "Trop de pages relues aujourd'hui : réessaie demain." : "");
    if (r?.email_id) { infoBulle(r.personnalise ? "E-mail préparé : l'agent l'écrit pour cette personne, il s'affiche dans un instant." : "E-mail préparé : relis-le avant de l'envoyer."); PR.sigs.a = ""; prRafraichir(); prOuvrirEmail(r.email_id); }
    else if (f.email_id) prOuvrirEmail(f.email_id);
  }
  else if (k === "email") prOuvrirEmail(f.email_id);
  else if (k === "accord") {
    if (!PR.accord.le || !PR.accord.preuve.trim()) return infoBulle("Note la date et comment elle a donné son accord.", false);
    const r = await prAction(`/api/prospection/annonceurs/${f.id}/accord`, { rev: f.rev, le: PR.accord.le, preuve: PR.accord.preuve.trim() }, "Accord noté.");
    if (r && PR.sel === f.id) { PR.accord = { le: "", preuve: "" }; prApres(f, r); }
  }
  else if (k === "opposition") {
    // deux clics : c'est définitif (aucune route ne retire une adresse de la liste)
    if (PR.oppConfirme !== f.id) { PR.oppConfirme = f.id; prMajActions(); return; }
    PR.oppConfirme = null;
    const r = await prAction("/api/prospection/opposition", { fiche: f.id }, "Adresse ajoutée à la liste « ne plus contacter ».");
    if (r) { PR.sigs.a = ""; await prRelire(); prRafraichir(); }
  }
});
if (LOCAL) prRafraichir();

// rechargement du journal toutes les 60 s : les nouveautés deviennent des notifications
let vus = new Set(ETAT.journal.map((x) => x.date + x.de + x.texte));
let signature = "";
// voyants en haut à droite (mode local) : mise à jour locale + sauvegarde GitHub (clic = sauvegarder maintenant)
const hhmm = (t) => (t ? new Date(t * 1000).toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" }) : "jamais");
function majSynchro(s) {
  const b = $("#synchro"); if (!b) return; b.hidden = false; const g = s.sauvegarde || {};
  $("#sy-local").innerHTML = `<i class="ok"></i>Local à jour · ${hhmm(s.maj_locale)}`;
  const gh = $("#sy-github"); gh.classList.toggle("tourne", !!g.en_cours); gh.classList.toggle("ko", !!g.erreur && !g.en_cours);
  gh.innerHTML = g.en_cours ? `<i class="roue"></i>GitHub · envoi…` : `<i class="${g.erreur ? "ko" : g.a_envoyer ? "att" : "ok"}"></i>GitHub · ${g.erreur ? "à refaire" : g.a_envoyer ? "envoyer mon travail ↑" : `à jour${g.derniere ? " · " + hhmm(g.derniere) : ""}`}`;
  // flèches = l'avis du serveur (s.qg.prete) : allumées quand une version finie et vérifiée attend, éteintes dès qu'il retire l'annonce ;
  // on ne touche qu'en cas de changement (pas de clignotement) et jamais pendant un clic en cours (bouton désactivé)
  const mb = $("#maj-bt"); if (mb && !mb.disabled) { const pr = !!s.qg?.prete; if (mb.hidden === pr) mb.hidden = !pr; }
  gh.title = g.erreur ? `Dernière sauvegarde impossible : ${g.erreur}. Clique pour réessayer.` : (g.a_envoyer ? "Ton Mac est bien à jour. Ce voyant dit seulement que ton Mac a du travail en plus (messages, tâches, cases) que GitHub n'a pas encore. " : "") + "Rien ne part tout seul : clique pour envoyer le travail du Mac sur GitHub.";
}
document.addEventListener("click", (e) => { if (e.target.closest("#sy-github")) fetch("/api/sauver", { method: "POST" }).then(() => infoBulle("Envoi sur GitHub lancé.")); });
// icône « nouvelle version » : jamais de rechargement automatique, c'est Lucas qui clique
// Décision de Lucas (decisions-2026-12, « mise à jour du QG en un seul coup ») : les flèches ne s'allument que quand le travail est
// FINI. Donc : empreinte du code (version_qg d'etat.json, refaite à chaque ligne de journal) différente de celle du chargement,
// ET plus aucun agent de la Technique avec une tâche « en cours » (un agent silencieux depuis 20 min ne bloque pas).
// Si la Technique se remet au travail, elles s'éteignent jusqu'à la fin de ce nouveau travail (pas de clic sur du code à moitié fait).
const VERSION0 = ETAT.version_qg ?? null, relancees = new Set(), rangees = new Set(), retirees = new Set();
/** « Supprimer » d'un échec : 1er appui = arme le bouton (4 s), 2e appui = retire (ordre « retirer » dans la boîte) */
let retirerArme = null;
window.__dbg = () => ({ v0: VERSION0, ch: AGENTS.filter((a) => a.pole === "technique" && tacheEnCours(a)).map((a) => [a.id, tacheEnCours(a).id, silence(a.id)]) });
const chantierQG = () => AGENTS.some((a) => a.pole === "technique" && tacheEnCours(a) && !silence(a.id));
function versionNouvelle(v) { const b = $("#maj-bt"); if (LOCAL || !b || !VERSION0 || !v) return; const montrer = v !== VERSION0 && !chantierQG(); if (b.hidden === montrer) b.hidden = !montrer; }
$("#maj-bt")?.addEventListener("click", async (ev) => {
  // mode local : on demande d'abord au serveur de servir le nouveau code (sinon recharger ne change rien), puis on recharge
  // 409 = le serveur dit « pas encore prête » : on éteint les flèches (elles reviendront quand tout sera fini), message court sans jargon
  if (LOCAL) { const bt = ev.currentTarget; bt.disabled = true; const r = await fetch("/api/appliquer", { method: "POST" }).catch(() => null); if (r?.status === 409) { bt.hidden = true; bt.disabled = false; return infoBulle("Pas encore prêt : les flèches reviendront quand tout sera fini.", false); } if (!r?.ok) { bt.disabled = false; return infoBulle("Mise à jour impossible : relance le QG (bash lancer.sh).", false); } try { sessionStorage.setItem("qg-applique", Date.now()); } catch {} }
  // Lucas a choisi de recharger : ce qu'il était en train d'écrire est gardé et revient après le rechargement
  // (un e-mail en cours d'écriture : dernière frappe enregistrée dans son brouillon avant de recharger)
  await Promise.all([mlSauver(), mlSauverNouv()]).catch(() => {});
  try { const m = $("#msg"); if (m && ouvert?.obj && m.value.trim()) brouillons.set(ouvert.id, m.value); sessionStorage.setItem(CLE_BR, JSON.stringify({ max: $("#m-texte")?.value ?? "", agents: Object.fromEntries(brouillons) })); } catch {}
  location.reload();
});
if (brouillonMax) { const t = $("#m-texte"); if (t) { t.value = brouillonMax; t.dispatchEvent(new Event("input", { bubbles: true })); } }
async function rafraichir() {
  try {
    let limApi; if (LOCAL) { const s = await (await fetch("/api/etat", { cache: "no-store" })).json(); majSynchro(s); limApi = s.limite; ACTIVITE = Object.fromEntries((Array.isArray(s.taches) ? s.taches : []).filter((t) => t.agent && t.derniere_activite).map((t) => [t.agent, t.derniere_activite * 1000])); const o = !!s.occupe, p = Array.isArray(s.pour) ? s.pour : [], st = s.statut || ""; if (o !== maxOccupe || p.join() !== maxPour.join() || st !== maxStatut) { maxOccupe = o; maxPour = p; maxStatut = st; signature = ""; } }
    const e = await charger(); ETAT.echecs = e.echecs ?? []; ETAT.limite = e.limite ?? limApi ?? null; majLimite();
    // état des agents calculé par « construire » (occupé, dernières tâches) : suivi lui aussi, sans recharger
    for (const x of e.agents ?? []) { const a = agentDe(x.id); if (a) { a.occupe = x.occupe; a.tachesRecentes = x.tachesRecentes; } }
    const sig = `${(e.echecs ?? []).map((f) => f.id + f.relances).join(",")}|${e.journal.length}|${e.journal.at(-1)?.date}|${e.journal.filter((x) => x.a_traiter).length}/${e.journal.filter((x) => x.vu).length}|${e.notes.length}|${maxOccupe}|${(e.courriers ?? []).map((c) => c.id + c.etat + (c.erreur ?? "")).join(",")}|${e.aRanger ?? 0}|${(Array.isArray(e.aRangerListe) ? e.aRangerListe : []).map((x) => x.id + x.oubliee).join(",")}|${Object.values(e.cerveaux ?? {}).map((c) => c.empreinte).join("")}|${e.savoir?.total ?? ""}|${JSON.stringify(e.prospection ?? null)}`;
    if (sig === signature) return versionNouvelle(e.version_qg); // rien de neuf : on ne touche pas à l'écran
    signature = sig; ETAT.journal = e.journal; ETAT.notes = e.notes; ETAT.plan = e.plan; ETAT.courriers = e.courriers ?? []; ETAT.prospection = e.prospection ?? null; for (const k of ["cerveaux", "savoir", "aRangerListe", "nonRanges", "erreursSansTrace", "rangesSansTrace"]) ETAT[k] = e[k]; recalculer();
    for (const x of ETAT.journal) { const k = cleJ(x); if (!vus.has(k)) { vus.add(k); const a = agentDe(x.de); if (!a || !pourLucas(x)) continue;
      enFile(k, x, a); } } // « X est en train d'écrire… » puis le message (jamais pour l'historique : il est déjà dans vus)
    majBadges(); rafraichirVue(); if (ouvert?.obj && vueA === "conv" && !P.hidden && $("#fil")) marquerLu(ouvert);
    versionNouvelle(e.version_qg); // après le journal : on sait si la Technique a fini
  } catch (err) { console.warn("QG : rafraîchissement manqué", err); } // on réessaie dans 2 s ; jamais d'erreur affichée à Lucas
}
setInterval(rafraichir, LOCAL ? 2000 : 20000); addEventListener("focus", rafraichir);
// Le temps passe même quand le journal ne bouge pas (bug vu par Lucas, 2026-12-04 : « En cours · 2 min » figé pendant 7 min).
// Toutes les 5 s : les durées affichées avancent (data-depuis) ; chaque minute, l'onglet Tâches est redessiné (une tâche peut passer
// « sans nouvelle » à 20 min). Rien n'est rechargé ; rafraichirVue() garde le défilement et ce que Lucas tape.
let minuteVue = Math.floor(Date.now() / 60000);
setInterval(() => {
  for (const el of document.querySelectorAll("[data-depuis]")) { const t = duree(el.dataset.depuis); if (el.textContent !== t) el.textContent = t; }
  majLimite();
  const m =Math.floor(Date.now() / 60000); if (m === minuteVue) return; minuteVue = m;
  if (!P.hidden && vue === "taches") rafraichirVue();
}, 5000);
// le statut (« travaille », « est en train d'écrire ») n'est redessiné que s'il change
let sigStatut = "";
setInterval(() => { const sg = ouvert?.obj ? ouvert.id + statut(ouvert) : ""; if (sg !== sigStatut) { sigStatut = sg; rafraichirVue(); } }, 500);
setInterval(() => { if (!document.hidden && vue === "taches" && !P.hidden) rafraichirVue(); }, 30000);
// au chargement : les non-lus en notification (les 3 plus récents)
setTimeout(() => AGENTS.flatMap((a) => fil(a).filter((x) => pourLucas(x) && (!lu[a.id] || quand(x) > new Date(lu[a.id])))).sort((a, b) => quand(a) - quand(b)).slice(-3).forEach(notifier), 1200);
function fichePole(p) {
  ouvert = p; const A = AGENTS.filter((a) => a.pole === p.id).sort((x, y) => y.manager - x.manager), ici = AGENTS.filter((a) => a.ici.L === p.lot && !a.chemin.length);
  const liste = p.cafe ? ici : A;
  ouvrir(`${tete(esc(p.nom), p.vide ? "Terrain" : "Pôle")}<p class="lead">${esc(p.role)}</p>
    ${p.vide ? `<div class="vide-b"><b>Terrain à bâtir</b>Dis à Max quel pôle créer ici : il construit le bâtiment et y installe l'équipe.</div>`
      : `<h3>${p.cafe ? "Ici maintenant" : "Équipe"}</h3>${liste.length ? `<div class="liste">${liste.map((a) => `<button type="button" data-act="agent" data-id="${a.id}" style="--c:${a.p.couleur}"><i class="pt"></i><span><b>${esc(a.nom)}${a.manager ? " · manager" : ""}</b><small>${esc(a.titre)}</small></span><em class="${snAgent(a) ? "sn" : ""}">${auTravail(a) ? (snAgent(a, true) ?? "au travail") : "disponible"}</em></button>`).join("")}</div>` : `<div class="vide-b">Personne pour l'instant.</div>`}`}`);
  suivi = null; viser(p.lot.centre, 34);
}
let filtrePole = "tous", filtreSt = null, echecsOuvert = null, rangOuvert = false;
P.addEventListener("toggle", (e) => { if (e.target.classList?.contains("aranger")) rangOuvert = e.target.open; else if (e.target.classList?.contains("echecs")) echecsOuvert = e.target.open; }, true);
const repris = (x) => !!x.id && ETAT.journal.some((y) => y.type === "relance" && y.reprise === true && y.id === x.id);
/** tâches en attente d'un agent, la plus ancienne d'abord (sa pile : il les fait une par une) */
const pileDe = (id) => dernier("tache").filter((t) => t.de === id && t.etat === "en attente").sort((a, b) => new Date(a.entree) - new Date(b.entree));
const rangPile = (x) => { const p = pileDe(x.de), n = p.findIndex((t) => t.id === x.id) + 1; return p.length > 1 ? `En attente · ${n}ᵉ de la pile` : "En attente"; };
function carteTache(x) {
  const a = agentDe(x.de), c = a?.p.couleur ?? "#A2A2A8", sn = snTache(x, true), vieille = Date.now() - quand(x) > 864e5;
  // les durées sont dans un <span data-depuis> : le minuteur les fait avancer sans attendre une nouvelle ligne du journal
  const pill = x.etat === "en attente" ? ["att", esc(rangPile(x))] : x.etat === "bloqué" ? ["rouge", "Bloqué"] : x.etat === "annulé" ? ["", "Annulé"] : x.etat === "fait" ? ["ok", "Fait"] : sn ? ["sn", sn] : vieille ? ["sn", snTexte(x.date, true)] : ["cours", `En cours · <span data-depuis="${esc(x.debut ?? x.date)}">${duree(x.debut ?? x.date)}</span>`];
  return `<button type="button" class="tl" data-act="conv" data-id="${esc(x.de)}" style="--c:${c}"><span class="tl-h"><i class="av">${esc((a?.nom ?? x.de)[0])}</i><b>${esc(a?.nom ?? x.de)}</b><small>${esc(a?.p.nom ?? "")}</small><time>${esc(jourHeure(x.date))}</time></span><span class="tl-t">${esc(x.texte)}</span><span class="tl-b"><em class="pill ${pill[0]}">${pill[1]}</em>${repris(x) ? `<em class="pill">repris</em>` : ""}${x.fichier ? `<small>Fichier prêt</small>` : ""}</span></button>`;
}
// Tâches : une seule colonne fine, une ligne par tâche (agent + pôle, texte, statut, heure)
function panneauTaches() {
  const T = dernier("tache").filter((x) => filtrePole === "tous" || agentDe(x.de)?.pole === filtrePole);
  const vieille = (x) => Date.now() - quand(x) > 864e5, bloq = T.filter((x) => x.etat === "bloqué"), cours = T.filter((x) => x.etat === "en cours" && !vieille(x)), anciens = T.filter((x) => x.etat === "en cours" && vieille(x)), attente = T.filter((x) => x.etat === "en attente").sort((a, b) => new Date(a.entree) - new Date(b.entree)), finies = T.filter((x) => x.etat === "fait" || x.etat === "annulé").slice(0, 100);
  const f = filtreSt ?? (bloq.length || cours.length || attente.length ? "cours" : "fait"), grp = [];
  if (f === "tous" || f === "bloque") grp.push({ t: f === "tous" ? "Bloquées" : "", l: bloq });
  if (f === "tous" || f === "cours") { grp.push({ t: f === "tous" || attente.length ? "En cours" : "", l: cours }); grp.push({ t: "En attente (lancées dès que l'agent a fini la précédente)", l: attente }); grp.push({ t: "Sans nouvelle depuis plus de 24 h", l: anciens }); }
  if (f === "tous" || f === "fait") for (const x of finies) { const g = grp.at(-1); if (g?.d && meme(g.d, x.date)) g.l.push(x); else grp.push({ t: jourLabel(x.date), d: x.date, l: [x] }); }
  const corps = grp.filter((g) => g.l.length).map((g) => `${g.t ? `<p class="eye t-grp">${esc(g.t)} · ${g.l.length}</p>` : ""}${g.l.map(carteTache).join("")}`).join("");
  const vide = { cours: "Personne ne travaille sur une tâche pour l'instant.", bloque: "Aucune tâche bloquée.", fait: "Rien de terminé pour l'instant.", tous: "Aucune tâche." }[f];
  const st = [["cours", "En cours", cours.length + anciens.length + attente.length], ["bloque", "Bloqué", bloq.length], ["fait", "Fait", finies.length], ["tous", "Tout", null]];
  const puces = [["tous", "Tous"], ...POLES.filter((p) => !p.vide && !p.cafe).map((p) => [p.id, p.nom])];
  const E = (ETAT.echecs ?? []).filter((x) => !retirees.has(x.id) && (filtrePole === "tous" || x.pole === filtrePole));
  const blocEchecs = E.length ? `<details class="echecs" ${echecsOuvert ?? grand() ? "open" : ""} aria-label="Échecs"><summary><h3>Échecs <em class="pastille">${E.length}</em></h3></summary><div class="e-liste">${E.map((x) => { const a = agentDe(x.agent); return `<div class="echec"><button type="button" data-act="conv" data-id="${esc(x.agent)}"><b>${esc(x.texte)}</b><small>${esc(a?.nom ?? x.agent)} · ${esc(x.etat)} · ${esc(new Date(x.date).toLocaleDateString("fr-BE", { day: "numeric", month: "short" }))}</small></button>${relancees.has(x.id) ? `<span class="ok-r">${limiteActive() ? "Attend le retour des crédits" : "Remise en file"}</span>` : `<span class="e-actions">${(x.relances ?? 0) >= 2 ? "" : `<button type="button" class="relancer" data-act="relancer" data-id="${esc(x.id)}">Relancer</button>`}${retirerArme === x.id ? `<button type="button" class="relancer retirer arme" data-act="retirer" data-id="${esc(x.id)}">Sûr ? Supprimer</button>` : `<button type="button" class="relancer retirer" data-act="retirer" data-id="${esc(x.id)}" title="Retirer cette tâche des échecs (appuie deux fois)">Supprimer</button>`}</span>`}</div>`; }).join("")}</div></details>` : "";
  const R = aRanger().filter((x) => filtrePole === "tous" || agentDe(x.agent)?.pole === filtrePole);
  const blocRang = R.length ? `<details class="echecs aranger" ${rangOuvert ? "open" : ""} aria-label="À ranger"><summary><h3>À ranger <em class="pastille">${R.length}</em></h3></summary><div class="e-liste">${R.map((x) => `<div class="echec"><button type="button" data-act="profil" data-id="${esc(x.agent)}"><b>${esc(rangTexte(x))}</b><small>${esc(agentDe(x.agent)?.nom ?? x.agent)}${x.oubliee ? " · oubliée" : ""}</small></button>${x.oubliee ? (rangees.has(x.id) ? `<span class="ok-r">Demande envoyée</span>` : `<button type="button" class="relancer ranger" data-act="ranger" data-id="${esc(x.id)}">Ranger maintenant</button>`) : ""}</div>`).join("")}</div></details>` : "";
  ouvrir(`${tete("Tâches", "Ce que font vraiment les agents")}${blocEchecs}${blocRang}
    <div class="filtres" role="group" aria-label="Filtrer par statut">${st.map(([id, n, c]) => `<button type="button" class="${id === f ? "on" : ""}" data-act="statut" data-s="${id}">${n}${c != null ? ` · ${c}` : ""}</button>`).join("")}</div>
    <div class="filtres defile" role="group" aria-label="Filtrer par pôle">${puces.map(([id, n]) => `<button type="button" class="${id === filtrePole ? "on" : ""}" data-act="filtre" data-p="${esc(id)}">${esc(n)}</button>`).join("")}</div>
    <div class="t-liste" data-sc="taches">${corps || `<div class="vide-b">${vide}</div>`}</div>`, false, "fin");
}
// ---------- Cerveau : thèmes (tags), recherche, lecture ----------
let cvTheme = null, cvNote = null, cvQ = "", cvLire = false;
const cvSplit = (n) => { const m = /^---\n([\s\S]*?)\n---\n?/.exec(n.t ?? ""); return { resume: /^resume:\s*(.*)$/m.exec(m?.[1] ?? "")?.[1]?.trim() ?? "", corps: m ? n.t.slice(m[0].length) : (n.t ?? "") }; };
const cvNom = (n) => n.f.replace(/\.md$/, "");
const cvTrouver = (x) => { const k = String(x).split("#")[0].trim().replace(/\.md$/, ""); return NOTES.find((n) => cvNom(n) === k); };
const cvThemes = () => { const m = new Map(); for (const n of NOTES) for (const t of (n.tags?.length ? n.tags : ["sans thème"])) m.set(t, [...(m.get(t) ?? []), n]); return [...m].sort((a, b) => a[0].localeCompare(b[0], "fr")); };
function mdInline(s) {
  return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, c, l) => { const pe = /^([a-z]+)\/([\w-]+)(?:\.md)?$/.exec(c.trim()), pn = pe && pe[1] === ouvert?.id && CERV()[pe[1]]?.notes?.find((x) => x.f === pe[2] + ".md"); if (pn) return `<button type="button" class="md-lien" data-act="fp-note" data-k="p:${esc(pn.f)}" data-ag="${esc(pe[1])}">${l ?? c}</button>`; const n = cvTrouver(c); return n ? `<button type="button" class="md-lien" data-act="note" data-n="${esc(n.f)}">${l ?? c}</button>` : `<span class="md-lien off">${l ?? c}</span>`; })
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, `<a href="$2" target="_blank" rel="noopener">$1</a>`);
}
function md(t) {
  let h = "", liste = "", code = false, para = [];
  const fin = () => { if (para.length) { h += `<p>${mdInline(para.join(" "))}</p>`; para = []; } if (liste) { h += `</${liste}>`; liste = ""; } };
  for (const l of t.split("\n")) {
    if (/^```/.test(l)) { fin(); h += code ? "</pre>" : `<pre class="md-code">`; code = !code; continue; }
    if (code) { h += esc(l) + "\n"; continue; }
    let m;
    if (!l.trim()) fin();
    else if ((m = /^(#{1,4})\s+(.*)/.exec(l))) { fin(); h += `<h4 class="md-h${m[1].length}">${mdInline(m[2])}</h4>`; }
    else if ((m = /^(\s*)([-*]|\d+\.)\s+(.*)/.exec(l))) { const k = /\d/.test(m[2]) ? "ol" : "ul"; if (para.length) fin(); if (liste !== k) { if (liste) h += `</${liste}>`; h += `<${k}>`; liste = k; } h += `<li${m[1].length >= 2 ? ` class="sous"` : ""}>${mdInline(m[3])}</li>`; }
    else if (/^>/.test(l)) { fin(); h += `<blockquote>${mdInline(l.replace(/^>\s?/, ""))}</blockquote>`; }
    else if (/^\|/.test(l)) { fin(); h += /^\|[\s:|-]+\|?$/.test(l) ? "" : `<div class="md-row">${l.split("|").slice(1, -1).map((c) => `<span>${mdInline(c.trim())}</span>`).join("")}</div>`; }
    else para.push(l.trim());
  }
  fin(); return h + (code ? "</pre>" : "");
}
function cvRecherche(q) {
  const mots = q.toLowerCase().split(/\s+/).filter(Boolean), R = [];
  for (const n of NOTES) {
    const { resume, corps } = cvSplit(n), nom = cvNom(n).toLowerCase(), tg = (n.tags ?? []).join(" ").toLowerCase(), rs = resume.toLowerCase(), cp = corps.toLowerCase();
    if (!mots.every((w) => nom.includes(w) || tg.includes(w) || rs.includes(w) || cp.includes(w))) continue;
    const sc = mots.reduce((s, w) => s + (nom.includes(w) ? 4 : 0) + (tg.includes(w) ? 2 : 0) + (rs.includes(w) ? 2 : 0) + (cp.includes(w) ? 1 : 0), 0);
    const i = cp.indexOf(mots[0]), ext = nom.includes(mots[0]) || rs.includes(mots[0]) || i < 0 ? resume : "…" + corps.slice(Math.max(0, i - 30), i + 90).replace(/\s+/g, " ") + "…";
    R.push({ n, sc, ext });
  }
  return R.sort((a, b) => b.sc - a.sc).slice(0, 60);
}
const cvLigne = (n, sous) => `<button type="button" class="${n.f === cvNote ? "sel" : ""}" data-act="note" data-n="${esc(n.f)}" style="--c:${CATEGORIES[n.cat]?.[1] ?? "#A2A2A8"}"><i class="pt"></i><span><b>${esc(cvNom(n))}</b><small>${esc(sous ?? cvSplit(n).resume)}</small></span></button>`;
function cvListe() {
  if (cvQ.trim()) { const R = cvRecherche(cvQ); return R.length ? `<p class="eye">${R.length} résultat${R.length > 1 ? "s" : ""}</p><div class="liste">${R.map((r) => cvLigne(r.n, r.ext)).join("")}</div>` : `<div class="vide-b">Rien ne correspond à « ${esc(cvQ)} ».</div>`; }
  return cvThemes().map(([t, L]) => `<details class="theme" data-t="${esc(t)}" ${t === cvTheme ? "open" : ""}><summary><b>${esc(t)}</b><em>${L.length}</em></summary><div class="liste">${L.map((n) => cvLigne(n)).join("")}</div></details>`).join("");
}
function cvLecture() {
  const n = cvNote && NOTES.find((x) => x.f === cvNote);
  if (!n) return `<div class="vide-b cv-vide"><b>Choisis une note</b>Ouvre un thème à gauche, ou cherche un mot : le texte de la note s'affiche ici.</div>`;
  const { resume, corps } = cvSplit(n), liens = n.liens.map(cvTrouver).filter(Boolean);
  return `<div class="cv-tete"><button type="button" class="fermer retour" data-act="cv-retour" aria-label="Retour à la liste">←</button><span><b>${esc(cvNom(n))}</b><small>${esc(resume)}</small></span></div>
    <div class="tags">${(n.tags ?? []).map((t) => `<button type="button" class="tag" data-act="cv-theme" data-t="${esc(t)}">${esc(t)}</button>`).join("")}<span class="tag mono">${esc(n.chemin ?? n.f)}</span></div>
    <div class="note-md" data-sc="cv-${esc(n.f)}">${md(corps)}${liens.length ? `<h4 class="md-h3">Liens</h4><div class="tags">${liens.map((l) => `<button type="button" class="tag mono" data-act="note" data-n="${esc(l.f)}">${esc(cvNom(l))}</button>`).join("")}</div>` : ""}</div>`;
}
function panneauCerveau(nom, garderQ) {
  if (!cvNote && !nom && grand()) { cvNote = NOTES.find((x) => x.f === "adsmove.md")?.f ?? NOTES[0]?.f ?? null; cvTheme = cvTheme ?? NOTES.find((x) => x.f === cvNote)?.tags?.[0] ?? null; } // ordinateur : une note déjà lue à droite
  if (nom && NOTES.some((x) => x.f === nom)) { cvNote = nom; cvLire = true; if (!garderQ) cvQ = ""; const t = NOTES.find((x) => x.f === nom).tags?.[0]; if (t && !cvThemes().some(([k, L]) => k === cvTheme && L.some((x) => x.f === nom))) cvTheme = t; }
  ouvrir(`${tete("Le cerveau", `${NOTES.length} notes · ${cvThemes().length} thèmes`)}
    <div class="cv-rech"><input type="search" id="cv-q" class="cv-q" placeholder="Chercher une note, un mot, un thème…" aria-label="Chercher dans le cerveau" value="${esc(cvQ)}" autocomplete="off"></div>
    <div class="m-cols cv-cols ${cvLire && cvNote ? "ouvert" : ""}"><div class="m-liste cv-liste" id="cv-liste" data-sc="cv-liste">${cvListe()}</div><div class="m-fil cv-lecture" id="cv-lecture">${cvLecture()}</div></div>`, false, true);
  suivi = null; if (!nom) viser(ville.C.centre, 34);
}
P.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("svg .g-n")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
P.addEventListener("input", (e) => { if (e.target.id === "msg" && ouvert?.obj) brouillons.set(ouvert.id, e.target.value); });
P.addEventListener("input", (e) => { if (e.target.id !== "cv-q") return; cvQ = e.target.value; $("#cv-liste").innerHTML = cvListe(); });
P.addEventListener("toggle", (e) => { const d = e.target; if (!d.classList?.contains("theme")) return; if (d.open) { cvTheme = d.dataset.t; for (const o of P.querySelectorAll("details.theme[open]")) if (o !== d) o.open = false; } else if (cvTheme === d.dataset.t) cvTheme = null; }, true);
// ---------- Cerveau personnel d'un agent : onglet « Cerveau » du profil (etat.json > cerveaux) ----------
const CERV = () => ETAT.cerveaux ?? {};
let fpOnglet = "profil", fpNote = null, fpTout = null; // fpTout : note perso affichée en entier (« Tout voir ») // fpNote : « p:facons.md » (note perso) ou « g:qg.md » (note globale)
const cvTextes = new Map(); // empreinte + chemin → texte déjà chargé
const dMin = (m) => (m < 60 ? `${m} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} j`);
const dCourteC = (d) => (d ? new Date(d).toLocaleDateString("fr-BE", { day: "numeric", month: "short" }) : "");
/** « À ranger » : paroles de Lucas et échecs pas encore rangés dans le cerveau (etat.json > nonRanges, erreursSansTrace) */
function aRanger(id) {
  const L = [];
  if (Array.isArray(ETAT.aRangerListe)) { for (const x of ETAT.aRangerListe) if (!id || x.agent === id) L.push({ agent: x.agent, kind: x.type, texte: x.texte ?? "", min: x.depuis_min ?? 0, id: x.id, oubliee: !!x.oubliee && x.action === "ranger", neuf: true }); return L; }
  for (const x of Array.isArray(ETAT.nonRanges) ? ETAT.nonRanges : []) if (!id || x.a === id) L.push({ agent: x.a, kind: "message", texte: x.texte ?? "", min: x.depuis_min ?? 0 });
  for (const x of Array.isArray(ETAT.erreursSansTrace) ? ETAT.erreursSansTrace : []) if (!id || x.agent === id) L.push({ agent: x.agent, kind: "erreur", texte: x.id ?? "", min: x.depuis_min ?? 0 });
  for (const x of Array.isArray(ETAT.rangesSansTrace) ? ETAT.rangesSansTrace : []) { const ag = ETAT.journal.find((y) => y.date === x.reponse_a)?.a ?? ETAT.journal.find((y) => y.date === x.date)?.de ?? ""; if (!id || ag === id) L.push({ agent: ag, kind: "range", texte: `${String(x.note ?? "").split("/").pop()} (${x.raison ?? ""})`, min: 0 }); }
  return L;
}
const rangTexte = (x) => (x.neuf ? `${x.kind === "echec" ? "Échec sans trace" : x.kind === "range_sans_trace" ? "Rangé sans trace" : "Message pas encore rangé"} : ${x.texte} · ${dMin(x.min)}` : x.kind === "range" ? `Rangé sans trace : ${x.texte}` : x.kind === "erreur" ? `Échec « ${x.texte} » sans trace · ${dMin(x.min)}` : `Message pas encore rangé : « ${x.texte} » · ${dMin(x.min)}`);
const agOnglets = (a) => { const n = aRanger(a.id).length;
  return `<div class="fp-onglets" role="tablist" aria-label="Profil de ${esc(a.nom)}">${[["profil", "Profil"], ["cerveau", "Cerveau"]].map(([t, l]) => `<button type="button" role="tab" aria-selected="${fpOnglet === t}" class="${fpOnglet === t ? "on" : ""}" data-act="fp-onglet" data-t="${t}">${l}${t === "cerveau" && n ? `<em class="fp-pt" title="${n} à ranger"></em>` : ""}</button>`).join("")}</div>`; };
const noteC = (f) => NOTES.find((x) => x.f === f);
/** mini-graphe : lui au centre, ses notes autour, son manager et son bras droit en haut, les notes globales qu'il cite en bas */
function agGraphe(a, c) {
  const W = 360, H = 300, cx = W / 2, cy = 142, N = c.notes ?? [], pos = new Map(), couleur = a.p.couleur, court = (t, k = 13) => (t.length > k ? t.slice(0, k - 1) + "…" : t);
  const pts = N.map((n, i) => { const t = (-90 + (i * 360) / Math.max(N.length, 1)) * (Math.PI / 180); return { n, x: cx + 70 * Math.cos(t), y: cy + 62 * Math.sin(t) }; });
  for (const p of pts) pos.set(p.n.f, p);
  const eq = [c.equipe?.manager, c.equipe?.brasDroit].filter((x, i, l) => x && x !== a.id && l.indexOf(x) === i && agentDe(x));
  const eqp = eq.map((id, i) => ({ id, x: eq.length === 1 ? cx : i ? W - 46 : 46, y: 30 }));
  const G = (c.versGlobal ?? []).slice(0, 5), gp = G.map((f, i) => ({ f, x: G.length === 1 ? cx : 40 + (i * (W - 80)) / (G.length - 1), y: 268 }));
  let l = "";
  const ligne = (x1, y1, x2, y2, k) => `<line class="${k}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  for (const p of pts) l += ligne(cx, cy, p.x, p.y, "g-a");
  for (const p of pts) for (const k of p.n.liens ?? []) {
    if (k.type === "perso") { const q = pos.get(String(k.vers).split("/").pop()); if (q && q !== p && p.n.f < q.n.f) l += ligne(p.x, p.y, q.x, q.y, "g-p"); }
    if (k.type === "agent") { const e = eqp.find((z) => z.id === k.vers); if (e) l += ligne(p.x, p.y, e.x, e.y, "g-e"); }
    if (k.type === "note") { const g = gp.find((z) => z.f === k.vers); if (g) l += ligne(p.x, p.y, g.x, g.y, "g-g"); }
  }
  for (const e of eqp) l += ligne(cx, cy, e.x, e.y, "g-e");
  const noeud = (x, y, r, col, lib, attr, cls = "") => `<g class="g-n ${cls}" ${attr} role="button" tabindex="0" aria-label="${esc(lib)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${r}" fill="${col}"/><text y="${r + 11}" text-anchor="middle">${esc(court(lib))}</text></g>`;
  for (const g of gp) { const n = noteC(g.f); l += noeud(g.x, g.y, 7, CATEGORIES[n?.cat]?.[1] ?? "#A2A2A8", g.f.replace(/\.md$/, ""), `data-act="fp-note" data-k="g:${esc(g.f)}"`, fpNote === "g:" + g.f ? "sel" : ""); }
  for (const e of eqp) { const b = agentDe(e.id); l += noeud(e.x, e.y, 10, b.p.couleur, b.nom, `data-act="profil" data-id="${esc(e.id)}"`); }
  for (const p of pts) l += noeud(p.x, p.y, 8, couleur, cvNom(p.n), `data-act="fp-note" data-k="p:${esc(p.n.f)}"`, fpNote === "p:" + p.n.f ? "sel" : "");
  l += `<g class="g-moi" transform="translate(${cx} ${cy})"><circle r="17" fill="${couleur}"/><text class="ini" y="6" text-anchor="middle">${esc(a.nom[0])}</text></g>`;
  return `<svg class="ag-graphe" viewBox="0 0 ${W} ${H}" role="group" aria-label="Liens du cerveau de ${esc(a.nom)}">${l}</svg>`;
}
const agNoteLigne = (n) => `<button type="button" class="${fpNote === "p:" + n.f ? "sel" : ""}" data-act="fp-note" data-k="p:${esc(n.f)}"><span><b>${esc(n.titre || cvNom(n))}</b><small>${esc(n.resume ?? "")}</small></span><em>${n.lignes ?? 0} l.${n.maj ? " · " + esc(dCourteC(n.maj)) : ""}${n.globaux > 0 ? `<i class="ag-glob" title="${n.globaux} ligne(s) partagée(s) avec tous">${n.globaux} partagé${n.globaux > 1 ? "s" : ""}</i>` : ""}</em></button>`;
const tailleNote = (o) => (o >= 1024 ? `${(o / 1024).toFixed(o >= 10240 ? 0 : 1).replace(".", ",")} Ko` : `${o} o`);
/** « Partagé avec tous » : ses lignes [global:…] les plus récentes, et la note savoir-des-agents */
function agPartages(c) {
  const P = Array.isArray(c.partages) ? c.partages : null; if (!P) return "";
  const sv = ETAT.savoir, f = String(sv?.chemin ?? "cerveau/savoir-des-agents.md").split("/").pop(), n = noteC(f), tot = c.partagesTotal ?? P.length;
  const lien = n ? `<button type="button" class="tag mono" data-act="fp-note" data-k="g:${esc(f)}">Savoir de tous les agents${sv?.total ? ` · ${sv.total}` : ""}</button>` : "";
  return `<section><h3>Partagé avec tous${tot ? ` · ${tot}` : ""}</h3>${P.length ? `<ul class="ag-der">${P.map((x) => `<li><span class="tag mono">${esc(x.sujet ?? "")}</span><span>${x.date ? `<small class="fine">${esc(dCourteC(x.date))} · ${esc(String(x.f ?? "").replace(/\.md$/, ""))}</small> ` : ""}${esc(x.texte ?? "")}</span></li>`).join("")}</ul>` : `<div class="vide-b">Rien partagé avec les autres agents pour l'instant.</div>`}${lien ? `<div class="tags">${lien}</div>` : ""}</section>`;
}
const agConseils = (L) => (Array.isArray(L) && L.length ? `<ul class="ag-conseils">${L.map((t) => `<li>Conseil : ${esc(t)}</li>`).join("")}</ul>` : "");
function agAccueil(a, c) {
  const R = c.dernierRecu, nm = (id) => agentDe(id)?.nom ?? id, N = c.notes ?? [];
  const der = N.flatMap((n) => (n.derniers ?? []).map((t) => ({ n, t }))).slice(0, 6), glob = c.versGlobal ?? [], al = c.alertes ?? [];
  return `<section><h3>Ses liens</h3>${agGraphe(a, c)}</section>
    <section><h3>Dernier reçu${R ? ` · de ${esc(nm(R.de))}${R.date ? ", " + esc(dCourteC(R.date)) : ""}` : ""}</h3>${R ? `<p class="ag-recu">${esc(R.texte)}</p>` : `<div class="vide-b">Rien reçu de son manager ou de son bras droit pour l'instant.</div>`}</section>
    <section><h3>Dernières lignes ajoutées</h3>${der.length ? `<ul class="ag-der">${der.map((x) => `<li><button type="button" class="tag mono" data-act="fp-note" data-k="p:${esc(x.n.f)}">${esc(cvNom(x.n))}</button><span>${esc(x.t)}</span></li>`).join("")}</ul>` : `<div class="vide-b">Aucune ligne datée pour l'instant.</div>`}</section>
    <section><h3>Vers quoi il réfléchit</h3>${glob.length ? `<div class="tags">${glob.map((f) => { const n = noteC(f); return n ? `<button type="button" class="tag mono" data-act="fp-note" data-k="g:${esc(f)}">${esc(cvNom(n))}</button>` : `<span class="tag mono todo">${esc(f.replace(/\.md$/, ""))}</span>`; }).join("")}</div>` : `<div class="vide-b">Pas encore de note globale citée.</div>`}</section>
    ${agPartages(c)}
    ${al.length ? `<details class="fp-rep"><summary>À surveiller<em>${al.length}</em></summary><ul>${al.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></details>` : ""}${agConseils(c.conseils)}`;
}
function agLecture(a, c) {
  if (!fpNote) return agAccueil(a, c);
  const g = fpNote.startsWith("g:"), f = fpNote.slice(2), n = g ? noteC(f) : (c.notes ?? []).find((x) => x.f === f);
  const tete = (titre, sous, extra = "") => `<div class="cv-tete"><button type="button" class="fermer ag-retour" data-act="fp-retour" aria-label="Retour">←</button><span><b>${esc(titre)}</b><small>${esc(sous)}</small></span>${extra}</div>`;
  if (!n) return `${tete("Note introuvable", f)}<div class="vide-b">Cette note n'existe pas (ou plus).</div>`;
  if (g) { const { resume, corps } = cvSplit(n); return `${tete(cvNom(n), resume, `<button type="button" class="tag" data-act="note" data-n="${esc(n.f)}">Ouvrir dans le Cerveau</button>`)}<div class="note-md" data-sc="ag-${esc(f)}">${md(corps)}</div>`; }
  const t = cvTextes.get(c.empreinte + n.chemin), tout = fpTout === fpNote;
  const chiffres = [`${n.lignes ?? 0} lignes`, n.points != null ? `${n.points} points` : "", n.datees != null ? `${n.datees} datées` : "", n.octets ? tailleNote(n.octets) : ""].filter(Boolean).join(" · ");
  const der = n.derniers ?? [], cs = (c.conseils ?? []).filter((x) => String(x).startsWith(n.f + " "));
  const carte = `<div class="ag-carte"><p class="fine">${esc(chiffres)}${n.globaux > 0 ? ` <i class="ag-glob">${n.globaux} partagé${n.globaux > 1 ? "s" : ""} avec tous</i>` : ""}</p>
    ${der.length ? `<ul class="ag-der">${der.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul>` : `<p class="fine">Pas de ligne datée dans cette note.</p>`}${agConseils(cs)}</div>`;
  return `${tete(n.titre || cvNom(n), n.resume ?? "")}<div class="tags">${(n.tags ?? []).map((x) => `<button type="button" class="tag" data-act="fp-theme" data-t="${esc(x)}">${esc(x)}</button>`).join("")}<span class="tag mono">${esc(n.chemin)}</span></div>
    ${tout ? `<div class="note-md" id="ag-texte" data-sc="ag-p-${esc(f)}">${t != null ? md(cvSplit({ t }).corps) : `<p class="fine">Chargement…</p>`}</div>` : `${carte}<button type="button" class="btn ag-tout" data-act="fp-tout">Tout voir · ${n.lignes ?? 0} lignes</button>`}`;
}
function agCerveau(a) {
  const c = CERV()[a.id];
  if (!c) return `<div class="vide-b">Le cerveau personnel de ${esc(a.nom)} n'est pas encore prêt. Il apparaîtra ici dès que ses notes seront rangées.</div>`;
  const N = c.notes ?? [], themes = [...new Set(N.flatMap((n) => n.tags ?? []))].filter((t) => t !== a.id), rang = aRanger(a.id);
  return `<div class="ag-cols ${fpNote ? "lit" : ""}" style="--c:${a.p.couleur}">
    <div class="ag-liste" data-sc="ag-liste"><p class="eye">Ses ${N.length} notes · ${c.lignes ?? 0} lignes${c.maj ? " · mis à jour le " + esc(dCourteC(c.maj)) : ""}</p><div class="liste notes-l">${N.map(agNoteLigne).join("") || `<div class="vide-b">Pas encore de note.</div>`}</div>
      ${themes.length ? `<p class="eye">Ses thèmes</p><div class="tags">${themes.map((t) => `<button type="button" class="tag" data-act="fp-theme" data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div>` : ""}
      ${rang.length ? `<details class="fp-rep ag-rang"><summary>À ranger<em>${rang.length}</em></summary><ul>${rang.map((x) => `<li>${esc(rangTexte(x))}</li>`).join("")}</ul></details>` : ""}</div>
    <div class="ag-lecture" data-sc="ag-lecture">${agLecture(a, c)}</div></div>`;
}
/** charge le texte d'une note perso à la demande (comme la vue Cerveau), puis le met en place s'il est toujours à l'écran */
async function agCharger(a) {
  const c = CERV()[a.id], key = fpNote; if (!c || !key?.startsWith("p:") || fpTout !== key) return;
  const n = (c.notes ?? []).find((x) => x.f === key.slice(2)); if (!n?.chemin) return;
  const k = c.empreinte + n.chemin; let t = cvTextes.get(k);
  if (t == null) { try { t = await lireTexte(n.chemin); cvTextes.set(k, t); } catch { t = null; } }
  if (ouvert !== a || fpOnglet !== "cerveau" || fpNote !== key) return;
  const z = $("#ag-texte"); if (!z) return; z.innerHTML = t != null ? md(cvSplit({ t }).corps) : `<p class="fine">Impossible de charger cette note pour l'instant.</p>`;
  const l = grand() ? null : P.querySelector(".ag-lecture"); if (l) P.scrollTop = l.offsetTop - 12; // téléphone : le texte vient d'arriver, on se place au début de la note
}
function onglet(v, silencieux) {
  vue = v; fermerMenus(); document.querySelectorAll(".onglets button").forEach((b) => b.classList.toggle("on", b.dataset.vue === v));
  // téléphone : la rangée d'onglets défile ; l'onglet ouvert revient à l'écran (sinon Lucas ne voit pas où il est)
  const on = document.querySelector(".onglets button.on"), bande = on?.parentElement; if (on && bande && bande.scrollWidth > bande.clientWidth) bande.scrollTo({ left: bande.scrollLeft + on.getBoundingClientRect().left - bande.getBoundingClientRect().left - (bande.clientWidth - on.offsetWidth) / 2, behavior: calme ? "auto" : "smooth" });
  if (silencieux) return;
  if (v === "taches") panneauTaches(); else if (v === "plan") panneauPlan(); else if (v === "messages") panneauMessages(); else if (v === "emails") panneauEmails(); else if (v === "prospection") panneauProspection(); else if (v === "cerveau") panneauCerveau(); else { P.hidden = true; ouvert = null; suivi = null; viser(new THREE.Vector3(0, 0, 6), 185); }
}
// la caméra glisse vers un point ; « suivi » : elle accompagne un agent qui marche
let vol = null, suivi = null;
function viser(point, dist) { const dir = cam.position.clone().sub(ctrl.target).normalize(); if (dir.y < 0.45) { dir.y = 0.55; dir.normalize(); } vol = { t: 0, c0: ctrl.target.clone(), c1: point.clone().setY(0.8), p0: cam.position.clone(), p1: point.clone().setY(0.8).add(dir.multiplyScalar(dist)) }; }

const bati = POLES.filter((p) => !p.vide), libres = POLES.filter((p) => p.vide);
// menu déroulant « Ville » (en haut à gauche) : la ville, le cerveau, les pôles, les terrains libres
$("#poles").innerHTML = `<button type="button" class="ville-bt" id="ville-bt" data-act="ville-menu" aria-expanded="false" aria-controls="ville-menu">Ville</button><div class="ville-menu" id="ville-menu" hidden>` +
  `<button type="button" data-act="vue" style="--c:#F4F4F2"><i></i>Toute la ville</button><button type="button" data-act="cerveau" style="--c:#F4F4F2"><i></i>Cerveau<small>${NOTES.length}</small></button>` +
  bati.map((p) => `<button type="button" data-act="pole" data-id="${p.id}" style="--c:${p.couleur}"><i></i>${esc(p.nom)}${p.cafe ? "" : `<small>${AGENTS.filter((a) => a.pole === p.id).length}</small>`}</button>`).join("") +
  `<button type="button" data-act="libre" class="vide" style="--c:#6B6B71"><i></i>Terrains libres<small>${libres.length}</small></button></div>`;
const basculer = (bt, menu, ouvrirIt) => { if (menu.id === "ville-menu") menu.hidden = !ouvrirIt; bt.setAttribute("aria-expanded", String(ouvrirIt)); menu.classList.toggle("ouvert", ouvrirIt); };
const fermerMenus = () => { basculer($("#ville-bt"), $("#ville-menu"), false); basculer($("#voy-bt"), $("#voyants"), false); };
let tourLibre = 0;
document.addEventListener("click", (e) => {
  const vb = e.target.closest("#voy-bt"), vm = e.target.closest("#ville-bt");
  if (vb) { const o = $("#voyants").classList.contains("ouvert"); fermerMenus(); basculer(vb, $("#voyants"), !o); return; }
  if (vm) { const o = !$("#ville-menu").hidden; fermerMenus(); basculer(vm, $("#ville-menu"), !o); return; }
  if (!e.target.closest("#voyants")) fermerMenus();
  const o = e.target.closest("[data-vue]"); if (o) return onglet(o.dataset.vue);
  const el = e.target.closest("[data-act]"); if (!el) return;
  const a = el.dataset.act;
  // Relancer : Lucas voit tout de suite si la tâche repart (remise en file) ou si elle attend le retour des crédits
  if (a === "relancer") { el.disabled = true; boiter({ type: "relance", id: el.dataset.id }).then(() => { relancees.add(el.dataset.id); const l = limiteActive(); infoBulle(l ? `Relance notée : elle attend le retour des crédits${l.jusqua ? ` (${retourTxt(l.jusqua)})` : ""}.` : "Remise en file : elle repart toute seule."); if (vue === "taches") panneauTaches(); }).catch(() => { el.disabled = false; }); }
  // Supprimer un échec : double appui (le 1er arme le bouton 4 s), puis la ligne disparaît tout de suite ; le serveur revérifie
  if (a === "retirer") { const id = el.dataset.id; if (retirerArme !== id) { retirerArme = id; setTimeout(() => { if (retirerArme === id) { retirerArme = null; if (vue === "taches") panneauTaches(); } }, 4000); if (vue === "taches") panneauTaches(); return; } retirerArme = null; el.disabled = true; boiter({ type: "retirer", id }).then(() => { retirees.add(id); infoBulle("Tâche retirée des échecs."); if (vue === "taches") panneauTaches(); }).catch(() => { el.disabled = false; }); }
  if (a === "ranger") { el.disabled = true; boiter({ type: "ranger", id: el.dataset.id }).then(() => { rangees.add(el.dataset.id); infoBulle("Demande envoyée à Max"); if (vue === "taches") panneauTaches(); }).catch(() => { el.disabled = false; }); }
  if (a === "filtre") { filtrePole = el.dataset.p; panneauTaches(); }
  if (a === "statut") { filtreSt = el.dataset.s; panneauTaches(); }
  if (a === "phase") { phaseSel = el.dataset.id; panneauPlan(); }
  if (a === "filtre-etape") { filtreEt = el.dataset.f; panneauPlan(); }
  if (a === "fp-onglet") { fpOnglet = el.dataset.t; fpNote = null; fpTout = null; if (ouvert?.obj) ficheAgent(ouvert, true, "profil"); }
  if (a === "fp-tout") { fpTout = fpNote; if (ouvert?.obj) ficheAgent(ouvert, true, "profil"); }
  if (a === "fp-note") { fpOnglet = "cerveau"; fpNote = el.dataset.k; fpTout = null; if (ouvert?.obj) ficheAgent(ouvert, true, "profil"); }
  if (a === "fp-retour") { fpNote = null; fpTout = null; if (ouvert?.obj) ficheAgent(ouvert, true, "profil"); }
  if (a === "fp-theme") { cvTheme = el.dataset.t; cvQ = ""; cvLire = false; onglet("cerveau"); }
  if (a === "cv-retour") { cvLire = false; panneauCerveau(); }
  if (a === "cv-theme") { cvTheme = el.dataset.t; cvQ = ""; cvLire = false; panneauCerveau(); }
  if (a === "msg") { const ag = agentDe(el.dataset.id); if (ag && !(vue === "messages" && vueA === "conv" && ouvert?.obj && !P.hidden && changerConv(ag))) { onglet("messages", true); ficheAgent(ag, true, "conv"); } }
  if (a === "msgs-retour") { onglet("messages"); }
  if (a === "fermer") fermer();
  if (a === "vue") onglet("bureau");
  if (a === "cerveau") onglet("cerveau");
  if (a === "pole") { onglet("bureau", true); fichePole(POLES.find((p) => p.id === el.dataset.id)); }
  if (a === "libre") { onglet("bureau", true); fichePole(libres[tourLibre++ % libres.length]); }
  if (a === "agent") { onglet("bureau", true); ficheAgent(agentDe(el.dataset.id), false, "conv"); }
  if (a === "profil-fermer") { // la croix du profil ramène d'où on venait (jamais de boucle : l'origine est effacée avant de rouvrir)
    const [k, id] = (retourA ?? "carte").split(":"), ag = agentDe(id); retourA = null;
    if (k === "messages" && ag) { onglet("messages", true); ficheAgent(ag, true, "conv"); } else if (k === "conv" && ag) { onglet("bureau", true); ficheAgent(ag, true, "conv"); } else fermer();
  }
  if (a === "conv" || a === "profil") {
    const ag = agentDe(el.dataset.id); if (!ag) return; if (el.classList.contains("notif")) el.remove();
    const deConv = ouvert === ag && vueA === "conv" && !P.hidden, origine = deConv ? (vue === "messages" ? "messages:" : "conv:") + ag.id : "carte"; // calculé avant de changer d'onglet
    onglet("bureau", true); ficheAgent(ag, a === "profil" || ouvert === ag, a, a === "profil" ? origine : undefined);
  }
  if (a === "note") { const dedans = vue === "cerveau" && P.contains(el); onglet("cerveau", true); panneauCerveau(el.dataset.n, dedans); }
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
// un clic dans le vide ne ferme jamais un panneau où Lucas a commencé à écrire
canvas.addEventListener("pointerup", (e) => { if (!bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 6) return; const h = toucher(e); if (!h) { if (!P.hidden && ![...P.querySelectorAll("textarea")].some((z) => z.value.trim())) fermer(); return; } if (h.agent) { onglet("bureau", true); ficheAgent(h.agent, false, "conv"); } else if (h.pole) { onglet("bureau", true); fichePole(h.pole); } else onglet("cerveau"); });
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

// ---------- Place de départ : déduite de l'état réel (Maj+R ne mélange plus personne) ----------
// Tâche « en cours » → bureau. Sinon : la place gardée dans cet onglet (sessionStorage), sinon un lieu stable tiré de l'id + dernière ligne du journal.
const CLE_POS = "adsmove-qg-pos";
function placerAuDepart() {
  majActivite();
  const lots = [...POLES.map((p) => p.lot), ville.C], parId = (id) => lots.find((L) => L.id === id);
  let gardees = {}; try { gardees = JSON.parse(sessionStorage.getItem(CLE_POS) || "{}"); } catch {}
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const libres = AGENTS.filter((a) => !auTravail(a));
  for (const a of libres) pris.delete(a.chezLui.s);
  for (const a of libres) {
    const g = gardees[a.id], dernierJ = ETAT.journal.findLast?.((x) => x.de === a.id)?.date ?? "", h = hash(a.id + "|" + dernierJ);
    let L = g && parId(g[0]), s = L && L.spots[g[1]];
    if (!s || pris.has(s)) { L = h % 100 < 60 ? cafe : h % 100 < 80 ? ville.C : a.chezLui.L; const n = L.spots.length; s = null; for (let k = 0; k < n && !s; k++) { const c = L.spots[(h + k) % n]; if (!pris.has(c)) s = c; } if (!s) { L = a.chezLui.L; s = a.chezLui.s; } }
    pris.add(s); a.ici = { L, s }; a.chemin = []; a.appele = a.rappel = false;
    a.etat = L === ville.C ? "consulte le cerveau" : "en pause"; a.minuteur = 20 + (h % 1000) / 1000 * 100;
    a.obj.position.copy(pos(L, s.x, s.z, 0.22 + (s.y || 0))); a.obj.rotation.y = s.rot;
  }
  const sauver = () => { try { const o = {}; for (const a of AGENTS) { const L = a.ici.L, i = L.spots.indexOf(a.ici.s); if (i >= 0) o[a.id] = [L.id, i]; } sessionStorage.setItem(CLE_POS, JSON.stringify(o)); } catch {} };
  addEventListener("pagehide", sauver); setInterval(sauver, 3000); sauver();
}
placerAuDepart();

// ---------- Boucle ----------
let compo = null;
try { compo = new EffectComposer(rendu); compo.addPass(new RenderPass(scene, cam)); compo.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.14, 0.5, 0.93)); compo.addPass(new OutputPass()); } catch { compo = null; }
function taille() { const w = canvas.clientWidth || innerWidth, h = innerHeight; rendu.setSize(w, h, false); compo?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener("resize", taille); taille();
const horloge = new THREE.Clock(), decal = new THREE.Vector3(); let compteVu = "";
function boucle() {
  const dt = Math.min(horloge.getDelta(), 0.05), t = horloge.elapsedTime;  if (!calme) { noyau.rotation.y = t * 0.35; noyau.rotation.x = t * 0.18; cage.rotation.y = -t * 0.12; noyau.position.y = cage.position.y = 2.9 + Math.sin(t * 1.1) * 0.12; }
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
  if (txt !== compteVu) { $("#compte").textContent = compteVu = txt; $("#voy-n").textContent = actifs; $("#voy-bt").title = txt; if (ouvert?.cafe) fichePole(ouvert); }
  if (ouvert?.obj) { const e = $("#etat-a"), v = `${ouvert.titre} · ${lieu(ouvert)}`; if (e && e.textContent !== v) e.textContent = v; }
  if (pleinTel) { /* téléphone, section en plein écran : la ville est cachée, on ne la dessine pas */ } else if (compo) compo.render(); else rendu.render(scene, cam);
  requestAnimationFrame(boucle);
}
boucle();
window.__qg = { AGENTS, ETAT, partir, ville, cam, ctrl, libre, cafe, retenus, files, enFile, ecritA, auTravail, auBureau, appeler, rafraichir, recalculer, pas: (n) => { let t = horloge.elapsedTime; for (let i = 0; i < n; i++) { t += 0.05; for (const a of AGENTS) vivre(a, 0.05, t); ville.circuler(0.05, AGENTS); } } };
// ---------- Garder sa place quand on rafraîchit (demande de Lucas, 2026-12-05) ----------
// Gardé dans cet onglet (sessionStorage) : onglet, panneau ouvert (profil, conversation, pôle), sous-onglets, filtres, défilements,
// et tout ce qu'il a commencé à écrire. Remis UNE fois au chargement ; un élément qui n'existe plus = retour au bureau.
// Rien ne prend le focus sur téléphone (le clavier ne s'ouvre pas seul) ; la caméra 3D n'est pas touchée.
const CLE_PLACE = "adsmove-qg-place";
let placePrete = false;
const cleRep = (t) => { const f = t.closest("form"); return f ? (f.classList.contains("refus") ? "refus:" : "q:") + (f.dataset.a ?? "") + "/" + (f.dataset.q ?? "") : null; };
function photoPlace() {
  const sc = {}; for (const x of P.querySelectorAll("[data-sc]")) if (x.scrollTop > 0) sc[x.dataset.sc] = Math.round(x.scrollTop);
  const f = $("#fil"), rep = {}; for (const t of P.querySelectorAll("form textarea[name=r]")) { const k = cleRep(t); if (k && t.value && !t.disabled) rep[k] = t.value; } // grisée = déjà envoyée
  const pan = P.hidden || !ouvert ? null : ouvert.obj ? { k: "agent", id: ouvert.id, mode: vueA } : ouvert.lot ? { k: "pole", id: ouvert.id } : null;
  return { v: 1, vue, pan, retourA, fpOnglet, fpNote, fpTout, cvTheme, cvNote, cvQ, cvLire, phaseSel, filtreEt, filtrePole, filtreSt, echecsOuvert, rangOuvert,
    pr: { sous: PR.sous, filtre: PR.filtre, sel: PR.sel },
    ml: { dossier: ML.dossier, filtre: ML.filtreChoisi ? ML.filtre : null, adr: ML.adr, sel: ML.sel ?? ML.nouv?.id ?? null },
    haut: Math.round(P.scrollTop), sc, fil: f && f.scrollHeight - f.scrollTop - f.clientHeight > 40 ? Math.round(f.scrollTop) : null,
    max: $("#m-texte")?.value ?? "", br: Object.fromEntries([...brouillons].filter(([, v]) => v)), rep };
}
// Copie durable (localStorage, demande de Lucas, 2026-12-05) : le lancement du QG ouvre un NOUVEL onglet, qui n'a rien gardé.
// Même photo, datée ; reprise seulement si l'onglet n'a rien et qu'elle a moins d'1 h. Seul l'onglet visible l'écrit
// (un vieil onglet caché ne l'écrase pas). Que des repères de navigation + ce que Lucas tapait, jamais un texte déjà envoyé.
const CLE_PLACE_D = "adsmove-qg-place-d", CLE_ENVOYES = "adsmove-qg-envoyes", PLACE_MAX = 3600000;
// empreinte d'un texte envoyé (pas le texte lui-même) : sert seulement à ne jamais le remettre
const empreinte = (s) => { let h = 5381; const t = String(s ?? "").trim(); for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return t ? h.toString(36) + ":" + t.length : ""; };
const envoyesRecents = () => { try { const L = JSON.parse(localStorage.getItem(CLE_ENVOYES) || "[]"); return Array.isArray(L) ? L.filter((x) => x && typeof x.h === "string" && Date.now() - x.t < PLACE_MAX) : []; } catch { return []; } };
function retirerEnvoyes(o, L = envoyesRecents()) {
  const deja = new Set(L.map((x) => x.h)), pris = (v) => typeof v === "string" && v && deja.has(empreinte(v));
  if (pris(o.max)) o.max = ""; for (const k of Object.keys(o.br ?? {})) if (pris(o.br[k])) delete o.br[k]; for (const k of Object.keys(o.rep ?? {})) if (pris(o.rep[k])) delete o.rep[k];
  return o;
}
function noterEnvoi(t) {
  const h = empreinte(t); if (!h) return;
  try { const L = envoyesRecents(); L.push({ h, t: Date.now() }); localStorage.setItem(CLE_ENVOYES, JSON.stringify(L.slice(-50))); const d = JSON.parse(localStorage.getItem(CLE_PLACE_D) || "null"); if (d && typeof d === "object") localStorage.setItem(CLE_PLACE_D, JSON.stringify(retirerEnvoyes(d, L))); } catch {}
}
// tout envoi (agent, Max, réponse, petit mot de refus) : son texte ne reviendra jamais par la copie durable
addEventListener("submit", (e) => { const f = e.target, t = f.querySelector?.("#msg, #m-texte, textarea[name=r]")?.value; if (t && t.trim()) noterEnvoi(t); setTimeout(sauverPlace, 0); }, true);
// quitter :  l'onglet qui passe de visible à caché écrit une dernière fois la copie durable (force) ; un onglet déjà caché, jamais
function sauverPlace(force) {
  if (!placePrete) return; let p; try { p = photoPlace(); sessionStorage.setItem(CLE_PLACE, JSON.stringify(p)); } catch {}
  if (p && (force === true || !document.hidden)) try { localStorage.setItem(CLE_PLACE_D, JSON.stringify({ ...retirerEnvoyes(p), t: Date.now() })); } catch {}
}
// copie de l'onglet d'abord ; sinon la copie durable si elle a moins d'1 h ; abîmée = ignorée
function lirePlace() {
  try { const o = JSON.parse(sessionStorage.getItem(CLE_PLACE) || "null"); if (o && typeof o === "object" && o.v === 1) return retirerEnvoyes(o); } catch {}
  try { const d = JSON.parse(localStorage.getItem(CLE_PLACE_D) || "null"); if (d && typeof d === "object" && !Array.isArray(d) && d.v === 1 && typeof d.t === "number" && Date.now() - d.t >= 0 && Date.now() - d.t < PLACE_MAX) return retirerEnvoyes(d); } catch {}
  return null;
}
addEventListener("pagehide", sauverPlace); addEventListener("beforeunload", sauverPlace);
document.addEventListener("visibilitychange", () => { if (document.hidden) sauverPlace(true); });
document.addEventListener("click", () => setTimeout(sauverPlace, 0)); document.addEventListener("input", sauverPlace);
document.addEventListener("scroll", () => { clearTimeout(sauverPlace.t); sauverPlace.t = setTimeout(sauverPlace, 250); }, true);
setInterval(sauverPlace, 1000);
function remettrePlace() {
  const o = lirePlace();
  if (!o) { placePrete = true; return; }
  try {
    // 1. ce qu'il avait écrit (avant tout : ne jamais le perdre, même si le reste échoue)
    for (const [k, v] of Object.entries(o.br ?? {})) if (typeof v === "string" && v && !brouillons.get(k)) brouillons.set(k, v);
    const mt = $("#m-texte"); if (mt && !mt.value && typeof o.max === "string" && o.max) { mt.value = o.max; mt.dispatchEvent(new Event("input", { bubbles: true })); }
    // 2. sous-onglets et filtres (seulement des valeurs qui existent encore)
    const PH = ETAT.plan?.phases ?? [];
    if (PH.some((p) => p.id === o.phaseSel)) phaseSel = o.phaseSel;
    if (["afaire", "fait", "tout"].includes(o.filtreEt)) filtreEt = o.filtreEt;
    if (o.filtrePole === "tous" || POLES.some((p) => p.id === o.filtrePole)) filtrePole = o.filtrePole;
    if (["cours", "bloque", "fait", "tous"].includes(o.filtreSt)) filtreSt = o.filtreSt;
    if (typeof o.echecsOuvert === "boolean") echecsOuvert = o.echecsOuvert; if (typeof o.rangOuvert === "boolean") rangOuvert = o.rangOuvert;
    if (typeof o.cvTheme === "string") cvTheme = o.cvTheme; if (NOTES.some((n) => n.f === o.cvNote)) { cvNote = o.cvNote; cvLire = !!o.cvLire; }
    if (typeof o.cvQ === "string") cvQ = o.cvQ;
    if (["reception", "envoyes", "brouillons", "prospection"].includes(o.ml?.dossier) && (LOCAL || o.ml.dossier === "prospection")) ML.dossier = o.ml.dossier;
    if (["tout", "prete", "question"].includes(o.ml?.filtre)) { ML.filtre = o.ml.filtre; ML.filtreChoisi = true; }
    if (typeof o.ml?.adr === "string" && /@/.test(o.ml.adr)) ML.adr = o.ml.adr;
    // Prospection : sous-onglet, filtres et fiche ouverte (seulement des valeurs connues)
    if (["annonceurs", "conducteurs"].includes(o.pr?.sous)) PR.sous = o.pr.sous;
    if (PR_GROUPES.some((x) => x[0] === o.pr?.filtre)) PR.filtre = o.pr.filtre;
    if (LOCAL && typeof o.pr?.sel === "string" && PR_ID.test(o.pr.sel)) PR.sel = o.pr.sel;
    // 3. le panneau ouvert
    const VUES = ["plan", "taches", "cerveau", "messages", "emails", "prospection"], v = VUES.includes(o.vue) ? o.vue : "bureau", pan = o.pan;
    const ag = pan?.k === "agent" ? agentDe(pan.id) : null, po = pan?.k === "pole" ? POLES.find((p) => p.id === pan.id) : null;
    if (ag && pan.mode === "profil") {
      const r = /^(messages|conv):/.test(o.retourA ?? "") && agentDe(o.retourA.split(":")[1]) ? o.retourA : "carte";
      onglet(v === "messages" ? "messages" : "bureau", true); ficheAgent(ag, true, "profil", r);
      const cv = o.fpOnglet === "cerveau" && CERV()[ag.id], k = typeof o.fpNote === "string" ? o.fpNote : null;
      const noteOk = !k || (k.startsWith("p:") ? (CERV()[ag.id]?.notes ?? []).some((n) => n.f === k.slice(2)) : NOTES.some((n) => "g:" + n.f === k));
      if (cv) { fpOnglet = "cerveau"; fpNote = noteOk ? k : null; fpTout = fpNote && o.fpTout === fpNote ? fpNote : null; ficheAgent(ag, true, "profil"); }
    } else if (ag) { onglet(v === "messages" ? "messages" : "bureau", true); ficheAgent(ag, true, "conv"); }
    else if (po) { onglet("bureau", true); fichePole(po); }
    else if (!pan && v !== "bureau") onglet(v);
    else if (pan) onglet("bureau", true);
    vol = null; suivi = null; // la caméra reste où elle est
  } catch (err) { console.warn("QG : place non remise", err); placePrete = true; return; }
  // 4. défilements et réponses en cours : remis dès que leur bloc est là (les listes d'e-mails arrivent un peu après)
  const sc = { ...(o.sc ?? {}) }, rep = { ...(o.rep ?? {}) }, mlSel = typeof o.ml?.sel === "string" ? o.ml.sel : null; let haut = o.haut ?? 0, fil = o.fil, mxFait = !(LOCAL && o.vue === "emails" && mlSel), n = 0;
  const fin = () => { clearInterval(tm); removeEventListener("pointerdown", fin, true); removeEventListener("keydown", fin, true); placePrete = true; sauverPlace(); };
  const pas = () => {
    n++;
    // l'e-mail qui était ouvert : rouvert dès que sa liste est arrivée (s'il existe encore)
    if (!mxFait && vue === "emails" && !P.hidden) {
      const L = mlSel.startsWith("n-") ? ML.brs : /^[sb]-/.test(mlSel) ? ML.env : ML.rec;
      if (L) { mxFait = true; if (L.some((m) => m.id === mlSel)) mlOuvrir(mlSel); }
    }
    for (const [k, y] of Object.entries(sc)) { const x = [...P.querySelectorAll("[data-sc]")].find((e) => e.dataset.sc === k); if (x && x.scrollHeight - x.clientHeight >= y - 2) { x.scrollTop = y; delete sc[k]; } }
    for (const [k, t] of Object.entries(rep)) { const z = [...P.querySelectorAll("form textarea[name=r]")].find((e) => cleRep(e) === k); if (z) { if (!z.value) { const fr = z.closest("form.refus"); if (fr) fr.hidden = false; z.value = t; z.dispatchEvent(new Event("input", { bubbles: true })); } delete rep[k]; } }
    if (fil != null) { const f = $("#fil"); if (f && f.scrollHeight - f.clientHeight >= fil - 2) { f.scrollTop = fil; fil = null; } }
    if (haut > 0 && P.scrollHeight - P.clientHeight >= haut - 2) { P.scrollTop = haut; haut = 0; }
    if ((mxFait && !Object.keys(sc).length && !Object.keys(rep).length && fil == null && !haut) || n >= 40) fin();
  };
  // un geste de Lucas pendant la remise en place : on arrête tout de suite (on ne lui reprend jamais la main)
  addEventListener("pointerdown", fin, true); addEventListener("keydown", fin, true);
  const tm = setInterval(pas, 200); pas();
}
remettrePlace(); majLimite();
// le QG a démarré : le garde-fou de index.html (retour à l'ancienne version si écran noir après une mise à jour) peut se taire
window.__qgPret = true;
try { sessionStorage.removeItem("qg-applique"); if (sessionStorage.getItem("qg-revenu")) { sessionStorage.removeItem("qg-revenu"); infoBulle("La nouvelle version ne démarrait pas : je suis revenu à l'ancienne. La Technique est prévenue.", false); } } catch {}
