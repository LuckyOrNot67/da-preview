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
/** affiche le panneau. conv : une conversation ; vaste : true = panneau « large » (Messages, Profil, Cerveau, Plan, E-mails), "fin" = colonne fine (Tâches), sinon étroit */
function ouvrir(html, conv, vaste) {
  const sc = new Map([...P.querySelectorAll("[data-sc]")].map((x) => [x.dataset.sc, x.scrollTop])); // défilements internes gardés quand le même bloc revient
  P.classList.toggle("conv", !!conv); P.classList.toggle("large", vaste === true || (!!conv && vue === "messages")); P.classList.toggle("fin", vaste === "fin"); P.innerHTML = html; P.hidden = false;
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
  else if (vue === "plan") panneauPlan(); else if (vue === "taches") panneauTaches(); else if (vue === "messages") panneauMessages(); else if (vue === "emails") panneauEmails();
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
  ouvrir(`${tete("Messages")}<div class="m-cols"><div class="m-liste liste convs" data-sc="convs">${listeConvs()}</div></div>`, true);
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
    <div class="etapes">${L.length ? L.map((e) => etapeHtml(ph, e)).join("") : `<div class="vide-b">${vide}</div>`}</div></div></section></div>`, false, true);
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
      <div class="m-fil">${mFilHtml(a)}</div></div>`, true);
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

// ---------- E-mails : un seul onglet, en sous-parties Reçus, Envoyés, Brouillons, À valider (Lucas, 2026-12-05) ----------
// « À valider » = les e-mails préparés par les agents (entreprise/courriers/, visible aussi en ligne).
// Reçus, Envoyés, Brouillons, Écrire et Répondre = la messagerie du Mac (local.py, QG local seulement).
// Plan : livrables/technique/2026-12-05-messagerie/plan.md §7 ; routes : routes.md et envoi.md (Malo).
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

// Messagerie du Mac. Garde-fous : rien en ligne (4) ; jeton de session gardé en mémoire seulement (10).
// Un e-mail est un contenu étranger : TOUT ce qui en vient (et ce que Lucas tape) passe par textContent ou value, jamais innerHTML.
// L'écran d'écriture est construit UNE fois par brouillon : aucune mise à jour automatique ne réécrit un champ (rien de ce que Lucas tape ne se perd).
const MX = { jeton: null, liste: null, sig: "", filtre: "tout", sel: null, fiche: null, lire: false, panne: false, indispo: false,
  onglet: null, env: null, envSig: "", envSel: null, envFiche: null, brs: null, brsSig: "", compo: null, adr: null, aSauver: null, tSauve: 0, envoiEnCours: false };
const MX_ORDRE = ["contact", "info.annonceur", "info.conducteur", "partenaires", "nominative"];
async function mxApi(chemin, o = {}, encore = true) {
  if (!MX.jeton) { const r = await fetch("/api/messagerie/jeton", { cache: "no-store" }); if (!r.ok) throw new Error("messagerie"); MX.jeton = (await r.json()).jeton; }
  const r = await fetch(chemin, { ...o, cache: "no-store", headers: { ...o.headers, "X-Adsmove-Jeton": MX.jeton } });
  // le jeton change à chaque relance du QG local : on le redemande une fois
  if (r.status === 403 && encore && (await r.clone().json().catch(() => ({}))).erreur === "jeton") { MX.jeton = null; return mxApi(chemin, o, false); }
  // refus : le serveur rend {"erreur": "phrase à afficher"} (ou le brouillon avec son erreur)
  if (!r.ok) { const corps = await r.json().catch(() => ({})); throw Object.assign(new Error("messagerie"), { status: r.status, corps }); }
  return r.json();
}
const mxPost = (chemin, corps) => mxApi(chemin, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
const mxNonLus = (L = MX.liste?.messages ?? []) => L.filter((m) => !m.lu && !m.notre_envoi).length;
// nom affiché d'une adresse qui reçoit : tiré des e-mails eux-mêmes (rien d'inventé)
function mxNomBoite(b) {
  if (b === "a_trier") return "À trier";
  for (const m of MX.liste?.messages ?? []) if (m.boite === b) { const A = m.adresses_recues ?? []; const x = A.find((a) => a.startsWith(b + "@")) ?? A[0]; if (x) return x; }
  return b;
}
const mxEl = (tag, cls, texte) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texte != null) e.textContent = String(texte); return e; };
const mxTaille = (o) => (o >= 1e6 ? `${(o / 1e6).toFixed(1).replace(".", ",")} Mo` : `${Math.max(1, Math.round(o / 1e3))} Ko`);
const mxPersonne = (p) => (!p ? "" : typeof p === "string" ? p : p.nom && p.adresse ? `${p.nom} <${p.adresse}>` : p.nom || p.adresse || "");
const mxPersonnes = (v) => (Array.isArray(v) ? v.map(mxPersonne).filter(Boolean).join(", ") : String(v ?? ""));
const emVisible = () => vue === "emails" && !P.hidden && !!$("#em-zone");
const emRepeindre = () => { if (emVisible()) emPeindre(); };
async function envCharger() {
  let E; try { E = (await mxApi("/api/messagerie/envoyes")).envoyes; } catch { return false; }
  const sig = JSON.stringify(E); if (sig === MX.envSig) return false; MX.envSig = sig; MX.env = E; return true;
}
async function brCharger() {
  let B; try { B = (await mxApi("/api/messagerie/brouillons")).brouillons; } catch { return false; }
  const sig = JSON.stringify(B.map((b) => [b.id, b.modifie_le, b.erreur, b.etat])); if (sig === MX.brsSig) return false; MX.brsSig = sig; MX.brs = B; return true;
}
async function mxRafraichir() {
  if (!LOCAL) return;
  let L; try { L = await mxApi("/api/messagerie"); MX.panne = false; MX.indispo = false; } catch { if (MX.liste && !MX.panne) MX.panne = true; else if (!MX.liste) MX.indispo = true; emRepeindre(); return; }
  if (!MX.adr) MX.adr = await mxApi("/api/messagerie/adresses").catch(() => null);
  let change = false;
  const sig = JSON.stringify([L.active, L.erreur, L.en_cours, L.derniere_releve, L.envoi_actif, L.envoyes_aujourdhui, L.plafond_jour, L.messages.map((m) => [m.uid, m.lu, m.lu_sur_serveur, m.sur_serveur, m.repondu])]);
  if (sig !== MX.sig || !MX.liste) { MX.sig = sig; MX.liste = L; mxNb = mxNonLus(); majBadges(); change = true; }
  // Envoyés et Brouillons ne se relisent que quand on les regarde (le compteur des brouillons, lui, suit toujours)
  if (emVisible() && MX.onglet === "envoyes" && (await envCharger())) change = true;
  if (await brCharger()) change = true;
  if (change) emRepeindre();
}
function panneauEmails() {
  if (emVisible()) return emPeindre();
  ouvert = null; suivi = null;
  if (!MX.onglet || (!LOCAL && MX.onglet !== "valider")) MX.onglet = !LOCAL || aValider() ? "valider" : "recus";
  ouvrir(`${tete("E-mails", "…")}<div class="em-barre"><div class="filtres defile em-sous" id="em-sous" role="group" aria-label="Parties des e-mails"></div><button type="button" class="btn em-ecrire" data-mx="ecrire" hidden>Écrire</button></div><div class="em-zone" id="em-zone"></div>`, false, true);
  emPeindre();
  if (LOCAL) { mxRafraichir(); if (MX.onglet === "envoyes") envCharger().then((c) => c && emRepeindre()); }
}
function emPeindre() {
  const L = MX.liste, nv = aValider(), nl = L ? mxNonLus() : 0, nb = MX.brs?.length ?? 0, fine = P.querySelector(".p-haut .fine");
  if (fine) fine.textContent = [nl && `${nl} non lu${nl > 1 ? "s" : ""}`, nv && `${nv} à valider`].filter(Boolean).join(" · ") || (LOCAL && !L && !MX.indispo ? "chargement…" : "rien de neuf");
  // les sous-parties (en ligne : seulement « À valider », la messagerie reste sur le Mac)
  const S = $("#em-sous"); S.replaceChildren();
  const parts = LOCAL ? [["recus", "Reçus", nl, ""], ["envoyes", "Envoyés", 0, ""], ["brouillons", "Brouillons", nb, " neutre"], ["valider", "À valider", nv, ""]] : [["valider", "À valider", nv, ""]];
  for (const [o, nom, n, cl] of parts) {
    const bt = mxEl("button", o === MX.onglet ? "on" : "", nom); bt.type = "button"; bt.dataset.mx = "sous"; bt.dataset.o = o; bt.setAttribute("aria-pressed", String(o === MX.onglet));
    if (n) bt.append(mxEl("em", "pastille" + cl, n)); S.append(bt);
  }
  const ec = P.querySelector(".em-ecrire"); if (ec) ec.hidden = !LOCAL || !L;
  // la zone : reconstruite seulement quand on change de sous-partie
  const Z = $("#em-zone"), o = MX.onglet;
  if (Z.dataset.o !== o) {
    Z.dataset.o = o;
    Z.innerHTML = o === "valider" ? `<div class="p-corps" id="em-valider" data-sc="emails"></div>`
      : `<div class="mx-etat" id="mx-etat"></div>${o === "recus" ? `<div class="filtres defile" id="mx-filtres" role="group" aria-label="Filtrer par adresse qui a reçu"></div>` : ""}<div class="m-cols mx-cols" id="mx-cols"><div class="m-liste liste mx-liste" id="mx-liste" data-sc="mx-liste-${o}"></div><div class="m-fil mx-lecture" id="mx-lecture"></div></div>`;
  }
  if (o === "valider") valPeindre(); else if (o === "recus") mxPeindre(); else if (o === "envoyes") envPeindre(); else brPeindre();
}
function valPeindre() {
  const Z = $("#em-valider"), C = COURRIERS(), sig = JSON.stringify(C.map((c) => [c.id, c.etat, c.erreur, c.attente, c.mot, c.date_envoi]));
  if (Z.dataset.sig === sig) return; Z.dataset.sig = sig;
  const att = C.filter((c) => c.etat === "a_valider"), autres = C.filter((c) => c.etat !== "a_valider").sort((x, y) => new Date(y.date) - new Date(x.date));
  Z.innerHTML = `<p class="lead">Les e-mails préparés par les agents. Rien ne part sans ton OK, et tu en reçois une copie dans la boîte principale.${LOCAL ? "" : " Tes e-mails reçus, tes envoyés et le bouton Écrire sont dans le QG de ton Mac."}</p>
    <h3>À valider <em class="pastille" ${att.length ? "" : "hidden"}>${att.length}</em></h3>${att.length ? att.map(carteMail).join("") : `<div class="vide-b">Aucun e-mail n'attend ta validation.</div>`}
    ${autres.length ? `<h3>Déjà traités</h3>${autres.map(carteMail).join("")}` : ""}`;
}
// ---- Reçus ----
function mxPeindre() {
  const L = MX.liste, M = L?.messages ?? [];
  // état de la relève + interrupteur (garde-fou 8)
  const et = $("#mx-etat"); et.replaceChildren();
  if (MX.panne) et.append(mxEl("span", "rouge-t", "Le serveur local ne répond pas : la liste n'est plus à jour."));
  else if (L) {
    et.append(mxEl("span", "", !L.active ? "Relève coupée : le QG ne se connecte plus à ta boîte." : L.en_cours ? "Relève en cours…" : `Relevé ${L.derniere_releve ? jourHeure(L.derniere_releve) : "jamais"} · toutes les 5 min`));
    if (L.erreur) et.append(mxEl("span", "rouge-t", L.erreur));
    const bt = mxEl("button", "mx-bt", L.active ? "Couper la relève" : "Rallumer la relève"); bt.type = "button"; bt.dataset.mx = "releve"; et.append(bt);
  }
  // filtres : toutes, chaque adresse qui a reçu des e-mails, puis « À trier » à part
  const F = $("#mx-filtres"); F.replaceChildren();
  const vues = ["tout", ...MX_ORDRE.filter((b) => M.some((m) => m.boite === b)), "a_trier"];
  if (!vues.includes(MX.filtre)) MX.filtre = "tout";
  for (const b of vues) {
    const k = b === "tout" ? M.length : M.filter((m) => m.boite === b).length, bt = mxEl("button", b === MX.filtre ? "on" : "", `${b === "tout" ? "Toutes" : mxNomBoite(b)} · ${k}`);
    bt.type = "button"; bt.dataset.mx = "filtre"; bt.dataset.b = b; if (b === "a_trier") bt.classList.add("mx-trier"); bt.setAttribute("aria-pressed", String(b === MX.filtre)); F.append(bt);
  }
  // la liste
  const Z = $("#mx-liste"), haut = Z.scrollTop, V = MX.filtre === "tout" ? M : M.filter((m) => m.boite === MX.filtre); Z.replaceChildren();
  if (!L) Z.append(mxEl("div", "vide-b", MX.indispo ? "La messagerie de ton Mac ne répond pas pour l'instant." : "Chargement des e-mails…"));
  else if (!V.length) Z.append(mxEl("div", "vide-b", MX.filtre === "a_trier" ? "Rien à trier : chaque e-mail reçu est arrivé sur une de tes adresses." : M.length ? "Aucun e-mail reçu sur cette adresse." : "Aucun e-mail relevé pour l'instant."));
  for (const m of V) {
    const bt = mxEl("button", `mx-l${m.lu ? " lu" : ""}${m.uid === MX.sel ? " sel" : ""}`); bt.type = "button"; bt.dataset.mx = "ouvrir"; bt.dataset.uid = m.uid;
    const s = mxEl("span"), h = mxEl("span", "mx-h"); h.append(mxEl("b", "", m.de?.nom || m.de?.adresse || "(sans expéditeur)"), mxEl("em", "t", m.date ? jourHeure(m.date) : ""));
    s.append(h, mxEl("b", "mx-obj", m.objet || "(sans objet)"), mxEl("small", "", m.apercu || ""));
    if (MX.filtre === "tout") s.append(mxEl("em", "mx-boite", mxNomBoite(m.boite)));
    if (m.repondu) s.append(mxEl("em", "mx-boite em-rep", "Répondu"));
    bt.append(mxEl("i", "pt"), s); if (!m.lu) bt.setAttribute("aria-label", `Non lu : ${m.objet || "sans objet"}`); Z.append(bt);
  }
  Z.scrollTop = haut;
  $("#mx-cols").classList.toggle("ouvert", MX.lire && MX.sel != null);
  mxLecture();
}
function mxLecture() {
  const Z = $("#mx-lecture"); if (!Z) return;
  const f = MX.fiche, m = MX.liste?.messages.find((x) => x.uid === MX.sel);
  const pret = f ? "1" : f === false ? "x" : "0", c0 = Z.querySelector(".mx-corps"), defil = c0 ? [c0.dataset.sc, c0.scrollTop] : null;
  const cle = `${MX.sel ?? ""}|${m?.lu}|${m?.repondu}|${pret}`;
  // rien n'a changé : on ne touche pas à l'écran
  if (Z.dataset.cle === cle) return;
  Z.dataset.cle = cle; Z.replaceChildren();
  if (MX.sel == null) { const v = mxEl("div", "vide-b cv-vide"); v.append(mxEl("b", "", "Choisis un e-mail"), "Il s'affiche ici. Pour lui répondre : « Répondre », en haut de l'e-mail."); return Z.append(v); }
  const t = mxEl("div", "cv-tete"), r = mxEl("button", "fermer retour", "←"); r.type = "button"; r.dataset.mx = "retour"; r.setAttribute("aria-label", "Retour à la liste");
  const ti = mxEl("span"); ti.append(mxEl("b", "", (f ?? m)?.objet || "(sans objet)"), mxEl("small", "", (f ?? m)?.date ? jourHeure((f ?? m).date) : "")); t.append(r, ti);
  if (m) {
    const rp = mxEl("button", "mx-bt em-repondre", "Répondre"); rp.type = "button"; rp.dataset.mx = "repondre"; t.append(rp);
    const lu = mxEl("button", "mx-bt", m.lu ? "Marquer non lu" : "Marquer lu"); lu.type = "button"; lu.dataset.mx = "lu"; t.append(lu);
  }
  Z.append(t);
  if (!f) return Z.append(mxEl("p", "fine", MX.fiche === false ? "Impossible d'ouvrir cet e-mail pour l'instant." : "Chargement…"));
  // qui a écrit, à qui, et surtout l'adresse d'adsmove qui l'a reçu
  const dl = mxEl("dl", "mx-dl"), ligne = (k, v) => { if (v) dl.append(mxEl("dt", "", k), mxEl("dd", "", v)); };
  ligne("De", mxPersonne(f.de)); ligne("Reçu sur", (f.adresses_recues ?? []).join(", ") || "à trier (aucune de tes adresses en destinataire visible)");
  ligne("À", mxPersonnes(f.a)); ligne("Cc", mxPersonnes(f.cc));
  if ((f.repondre_a ?? []).length) ligne("Répondre à", mxPersonnes(f.repondre_a));
  Z.append(dl);
  const notes = [m?.repondu && "Tu as déjà répondu depuis le QG", f.lu_sur_serveur && "Déjà lu ailleurs (téléphone ou messagerie en ligne)", f.sur_serveur === false && "N'est plus dans ta boîte en ligne : copie gardée sur ton Mac", f.trop_gros && "Très gros e-mail : seul l'en-tête a été copié"].filter(Boolean);
  if (notes.length) { const tg = mxEl("div", "tags"); for (const x of notes) tg.append(mxEl("span", "tag", x)); Z.append(tg); }
  const c = mxEl("div", "mx-corps", f.texte || (f.trop_gros ? "" : "(e-mail sans texte)")); c.dataset.sc = `mx-${f.uid}`; Z.append(c); if (defil?.[0] === c.dataset.sc) c.scrollTop = defil[1];
  mxPieces(Z, f.pieces);
}
function mxPieces(Z, pieces) {
  if (!(pieces ?? []).length) return;
  const pj = mxEl("div", "mx-pj"); pj.append(mxEl("p", "eye", `${pieces.length} pièce${pieces.length > 1 ? "s" : ""} jointe${pieces.length > 1 ? "s" : ""} · à ouvrir dans ta messagerie habituelle`));
  for (const p of pieces) pj.append(mxEl("span", "tag mono", `${p.nom || "sans nom"} · ${mxTaille(p.taille || 0)}`));
  Z.append(pj);
}
async function mxOuvrir(uid) {
  MX.sel = uid; MX.lire = true; MX.fiche = null; mxPeindre();
  let f; try { f = await mxApi(`/api/messagerie/${uid}`); } catch { if (MX.sel === uid) { MX.fiche = false; mxLecture(); } return; }
  if (MX.sel !== uid) return; MX.fiche = f; mxLecture();
  const m = MX.liste?.messages.find((x) => x.uid === uid); if (m && !m.lu) mxMarquer(m, true);
}
async function mxMarquer(m, lu) {
  try { await mxPost("/api/messagerie/lu", { uid: m.uid, lu }); } catch { return infoBulle("Le serveur local ne répond pas : rien n'a changé.", false); }
  m.lu = lu; MX.sig = ""; mxNb = mxNonLus(); majBadges();
  emRepeindre();
}
// ---- Envoyés : la copie du dossier « Envoyés » de ta boîte, + ce qui vient de partir du QG ----
const envCle = (m) => (m.source === "serveur" ? `s${m.uid}` : `q${m.id}`);
function envPeindre() {
  const L = MX.liste, et = $("#mx-etat"); et.replaceChildren();
  if (L) {
    et.append(mxEl("span", "", `Aujourd'hui : ${L.envoyes_aujourdhui ?? 0} e-mail${(L.envoyes_aujourdhui ?? 0) > 1 ? "s" : ""} envoyé${(L.envoyes_aujourdhui ?? 0) > 1 ? "s" : ""} depuis le QG`));
    if (L.envoi_actif === false) et.append(mxEl("span", "rouge-t", "Envoi coupé : rien ne peut partir."));
    const bt = mxEl("button", "mx-bt", L.envoi_actif === false ? "Rallumer l'envoi" : "Couper l'envoi"); bt.type = "button"; bt.dataset.mx = "envoi"; et.append(bt);
  }
  const Z = $("#mx-liste"), haut = Z.scrollTop; Z.replaceChildren();
  if (!MX.env) Z.append(mxEl("div", "vide-b", MX.indispo ? "La messagerie de ton Mac ne répond pas pour l'instant." : "Chargement des e-mails envoyés…"));
  else if (!MX.env.length) Z.append(mxEl("div", "vide-b", "Aucun e-mail envoyé pour l'instant."));
  for (const m of MX.env ?? []) {
    const k = envCle(m), bt = mxEl("button", `mx-l lu${k === MX.envSel ? " sel" : ""}`); bt.type = "button"; bt.dataset.mx = "env"; bt.dataset.k = k;
    const s = mxEl("span"), h = mxEl("span", "mx-h"); h.append(mxEl("b", "", `À ${(m.a ?? []).join(", ") || "(personne)"}`), mxEl("em", "t", m.date ? jourHeure(m.date) : ""));
    s.append(h, mxEl("b", "mx-obj", m.objet || "(sans objet)"), mxEl("small", "", m.apercu || ""), mxEl("em", "mx-boite", `De ${m.de || "?"}`));
    if (m.erreur) s.append(mxEl("small", "rouge-t", m.erreur));
    bt.append(mxEl("i", "pt"), s); Z.append(bt);
  }
  Z.scrollTop = haut;
  $("#mx-cols").classList.toggle("ouvert", MX.lire && MX.envSel != null);
  envLecture();
}
function envLecture() {
  const Z = $("#mx-lecture"); if (!Z) return;
  const f = MX.envFiche, m = MX.env?.find((x) => envCle(x) === MX.envSel), pret = f ? "1" : f === false ? "x" : "0", cle = `${MX.envSel ?? ""}|${pret}|${m?.erreur ?? ""}`;
  if (Z.dataset.cle === cle) return;
  Z.dataset.cle = cle; Z.replaceChildren();
  if (MX.envSel == null) { const v = mxEl("div", "vide-b cv-vide"); v.append(mxEl("b", "", "Choisis un e-mail envoyé"), "Tout ce qui est parti de tes adresses adsmove, depuis le QG ou d'ailleurs."); return Z.append(v); }
  const t = mxEl("div", "cv-tete"), r = mxEl("button", "fermer retour", "←"); r.type = "button"; r.dataset.mx = "retour"; r.setAttribute("aria-label", "Retour à la liste");
  const ti = mxEl("span"), d = f?.date_envoi || f?.date || m?.date; ti.append(mxEl("b", "", (f ?? m)?.objet || "(sans objet)"), mxEl("small", "", d ? `Envoyé ${jourHeure(d)}` : "")); t.append(r, ti); Z.append(t);
  if (!f) return Z.append(mxEl("p", "fine", f === false ? "Impossible d'ouvrir cet e-mail pour l'instant." : "Chargement…"));
  const dl = mxEl("dl", "mx-dl"), ligne = (k, v) => { if (v) dl.append(mxEl("dt", "", k), mxEl("dd", "", v)); };
  ligne("De", mxPersonne(f.de)); ligne("À", mxPersonnes(f.a)); ligne("Cc", mxPersonnes(f.cc)); Z.append(dl);
  if (m?.source === "qg") { const tg = mxEl("div", "tags"); tg.append(mxEl("span", "tag", "Parti du QG · sa copie arrive dans « Envoyés » à la prochaine relève")); Z.append(tg); }
  if (m?.erreur) Z.append(mxEl("p", "rouge-t", m.erreur));
  Z.append(mxEl("div", "mx-corps", f.texte || "(e-mail sans texte)"));
  mxPieces(Z, f.pieces);
}
async function envOuvrir(k) {
  MX.envSel = k; MX.lire = true; MX.envFiche = null; emPeindre();
  let f; try { f = await mxApi(k[0] === "s" ? `/api/messagerie/envoyes/${k.slice(1)}` : `/api/messagerie/brouillons/${k.slice(1)}`); } catch { f = false; }
  if (MX.envSel !== k) return; MX.envFiche = f; envLecture();
}
// ---- Brouillons et écran d'écriture (Écrire, Répondre) ----
function brPeindre() {
  const L = MX.liste, et = $("#mx-etat"); et.replaceChildren();
  et.append(mxEl("span", "", "Gardés sur ton Mac pendant que tu écris. Rien ne part sans ton clic sur « Envoyer »."));
  if (L?.envoi_actif === false) et.append(mxEl("span", "rouge-t", "Envoi coupé (voir Envoyés)."));
  const Z = $("#mx-liste"), haut = Z.scrollTop; Z.replaceChildren();
  const B = [...(MX.brs ?? [])]; if (MX.compo && !B.some((b) => b.id === MX.compo.id)) B.unshift(MX.compo);
  if (!MX.brs && !MX.compo) Z.append(mxEl("div", "vide-b", "Chargement des brouillons…"));
  else if (!B.length) Z.append(mxEl("div", "vide-b", "Aucun brouillon. « Écrire » pour un nouvel e-mail, ou « Répondre » sur un e-mail reçu."));
  for (const b0 of B) {
    const b = MX.compo?.id === b0.id ? MX.compo : b0, bt = mxEl("button", `mx-l lu${b.id === MX.compo?.id ? " sel" : ""}`); bt.type = "button"; bt.dataset.mx = "br"; bt.dataset.id = b.id;
    const s = mxEl("span"), h = mxEl("span", "mx-h"); h.append(mxEl("b", "", b.a ? `À ${b.a}` : "(pas encore de destinataire)"), mxEl("em", "t", b.modifie_le ? jourHeure(b.modifie_le) : ""));
    s.append(h, mxEl("b", "mx-obj", b.objet || "(sans objet)"), mxEl("small", "", String(b.texte || "").slice(0, 140)), mxEl("em", "mx-boite", `De ${b.de || "?"}${b.reponse_a != null ? " · réponse" : ""}`));
    if (b.erreur) s.append(mxEl("small", "rouge-t", b.erreur));
    bt.append(mxEl("i", "pt"), s); Z.append(bt);
  }
  Z.scrollTop = haut;
  $("#mx-cols").classList.toggle("ouvert", MX.lire && !!MX.compo);
  compoPeindre();
}
const compoChamps = (f) => Object.fromEntries(["de", "a", "cc", "objet", "texte"].map((k) => [k, f.elements.namedItem(k)?.value ?? ""]));
function compoInfo() {
  const i = $("#em-info"), L = MX.liste; if (!i || !L) return;
  i.textContent = L.envoi_actif === false ? "Envoi coupé : rallume-le dans Envoyés pour pouvoir envoyer." : `Aujourd'hui : ${L.envoyes_aujourdhui ?? 0} envoyé${(L.envoyes_aujourdhui ?? 0) > 1 ? "s" : ""} depuis le QG.`;
}
function compoPeindre() {
  const Z = $("#mx-lecture"); if (!Z) return;
  const b = MX.compo, cle = b ? `compo:${b.id}` : "vide";
  // déjà à l'écran : on ne touche à aucun champ
  if (Z.dataset.cle === cle) return compoInfo();
  Z.dataset.cle = cle; Z.replaceChildren();
  if (!b) { const v = mxEl("div", "vide-b cv-vide"); v.append(mxEl("b", "", "Choisis un brouillon"), "Ou appuie sur « Écrire » pour un nouvel e-mail."); return Z.append(v); }
  const t = mxEl("div", "cv-tete"), r = mxEl("button", "fermer retour", "←"); r.type = "button"; r.dataset.mx = "retour"; r.setAttribute("aria-label", "Retour à la liste");
  const ti = mxEl("span"); ti.append(mxEl("b", "", b.reponse_a != null ? "Réponse" : "Nouvel e-mail"), mxEl("small", "", b.reponse_a != null ? "Dans le même fil que l'e-mail reçu" : "Brouillon gardé sur ton Mac"));
  t.append(r, ti, mxEl("small", "em-sauve", "")); Z.append(t);
  const f = mxEl("form", "em-form"); f.id = "em-form"; f.autocomplete = "off"; f.dataset.id = b.id; f.noValidate = true; f.dataset.lignes = "1";
  // jamais d'envoi par le formulaire lui-même (rechargerait la page) : seul le bouton « Envoyer » envoie
  f.addEventListener("submit", (e) => e.preventDefault());
  const champ = (nom, lab, el) => { const l = mxEl("label", "em-champ"); l.append(mxEl("span", "", lab), el); el.name = nom; f.append(l); return el; };
  const de = champ("de", "De", mxEl("select")), A = [...(MX.adr?.de ?? []).map((x) => x.adresse)];
  if (b.de && !A.includes(b.de)) A.unshift(b.de);
  for (const x of A) { const o = mxEl("option", "", x); o.value = x; de.append(o); }
  de.value = b.de || A[0] || "";
  for (const [nom, lab, ph] of [["a", "À", "adresse@exemple.be (plusieurs : sépare par une virgule)"], ["cc", "Cc", "facultatif"], ["objet", "Objet", ""]]) {
    const i = champ(nom, lab, mxEl("input")); i.type = "text"; if (nom !== "objet") i.inputMode = "email"; i.dataset.micro = "1"; i.value = b[nom] || ""; if (ph) i.placeholder = ph; i.spellcheck = nom === "objet";
  }
  const tx = mxEl("textarea"); tx.name = "texte"; tx.value = b.texte || ""; tx.placeholder = "Ton message…"; tx.setAttribute("aria-label", "Ton message"); f.append(tx);
  f.append(mxEl("p", "rouge-t em-err", b.erreur || ""));
  const ac = mxEl("div", "em-actions"), env = mxEl("button", "btn", "Envoyer"), sup = mxEl("button", "mx-bt", "Supprimer le brouillon");
  env.type = "button"; env.dataset.mx = "envoyer"; sup.type = "button"; sup.dataset.mx = "supprimer";
  const info = mxEl("p", "em-info"); info.id = "em-info"; ac.append(env, sup, info); f.append(ac);
  f.querySelector(".em-err").id = "em-err";
  Z.append(f); compoInfo();
}
// enregistrement pendant la frappe : on garde la dernière version tapée (même si le panneau se ferme entre-temps)
async function compoSauver() {
  clearTimeout(MX.tSauve); const s = MX.aSauver; if (!s) return; MX.aSauver = null;
  const st = () => P.querySelector(".em-sauve");
  try {
    const b = await mxPost("/api/messagerie/brouillon", { id: s.id, ...s.x }); if (MX.compo?.id === s.id) MX.compo = b;
    // la liste garde aussi la dernière version : rouvrir ce brouillon juste après ne montre jamais un ancien texte (relecture Léo, 2026-12-05)
    const i = MX.brs?.findIndex((x) => x.id === b.id) ?? -1; if (i >= 0) MX.brs[i] = b;
    if (st()) st().textContent = "Enregistré";
  }
  catch (e) { if (st()) st().textContent = e.status === 409 || e.status === 404 ? "" : "Pas enregistré : le serveur local ne répond pas"; }
}
function compoTape(e) {
  // seulement le brouillon ouvert (un champ qui disparaît après l'envoi ou la suppression peut encore lancer « change »)
  const f = e.target.closest?.("#em-form"); if (!f || MX.envoiEnCours || f.dataset.id !== MX.compo?.id) return;
  MX.aSauver = { id: f.dataset.id, x: compoChamps(f) };
  const st = P.querySelector(".em-sauve"); if (st) st.textContent = "…";
  clearTimeout(MX.tSauve); MX.tSauve = setTimeout(compoSauver, 700);
}
P.addEventListener("input", compoTape); P.addEventListener("change", compoTape);
// deux appuis pour un geste qui ne se rattrape pas (même principe que « OK, envoie »)
function deuxAppuis(bt, texte, normal) {
  if (bt.dataset.pret) return true;
  bt.dataset.pret = "1"; bt.textContent = texte;
  setTimeout(() => { if (bt.isConnected && !bt.disabled) { delete bt.dataset.pret; bt.textContent = normal; } }, 5000);
  return false;
}
async function compoEnvoyer(bt) {
  const f = $("#em-form"); if (!f || MX.envoiEnCours || !deuxAppuis(bt, "Sûr ? Appuie encore pour envoyer", "Envoyer")) return;
  clearTimeout(MX.tSauve); MX.aSauver = null; MX.envoiEnCours = true; bt.disabled = true; bt.textContent = "Envoi…";
  const id = f.dataset.id, err = $("#em-err"); err.textContent = "";
  let b;
  try { b = await mxPost("/api/messagerie/envoyer", { id, ...compoChamps(f) }); }
  catch (e) {
    MX.envoiEnCours = false; bt.disabled = false; delete bt.dataset.pret; bt.textContent = "Envoyer";
    // le serveur a gardé ce que Lucas voit (avec l'erreur) : la liste le montre aussi
    MX.compo = e.corps?.id === id ? e.corps : { ...MX.compo, ...compoChamps(f), erreur: e.corps?.erreur || "" };
    err.textContent = e.status ? `Pas envoyé : ${e.corps?.erreur || "refusé par le serveur"}.` : "Le serveur local ne répond pas. Regarde dans Envoyés avant de renvoyer.";
    MX.brsSig = ""; brCharger().then(emRepeindre);
    return;
  }
  MX.envoiEnCours = false; MX.compo = null; MX.lire = false;
  infoBulle(b.erreur ? `Ton e-mail est parti (${b.erreur}).` : "Ton e-mail est parti.");
  MX.onglet = "envoyes"; MX.envSel = null; MX.envFiche = null; MX.brsSig = ""; MX.envSig = "";
  await Promise.all([brCharger(), envCharger()]); emRepeindre(); mxRafraichir();
}
async function compoSupprimer(bt) {
  const f = $("#em-form"); if (!f || MX.envoiEnCours || !deuxAppuis(bt, "Sûr ? Appuie encore pour supprimer", "Supprimer le brouillon")) return;
  clearTimeout(MX.tSauve); MX.aSauver = null; bt.disabled = true;
  try { await mxPost("/api/messagerie/brouillon/supprimer", { id: f.dataset.id }); } catch (e) { bt.disabled = false; return infoBulle(e.corps?.erreur || "Le serveur local ne répond pas : rien n'a changé.", false); }
  MX.compo = null; MX.lire = false; MX.brsSig = ""; await brCharger(); emRepeindre();
}
async function emEcrire(corps = {}) {
  await compoSauver();
  let b; try { b = await mxPost("/api/messagerie/brouillon", corps); } catch (e) { return infoBulle(e.corps?.erreur || "Le serveur local ne répond pas : impossible d'ouvrir un brouillon.", false); }
  if (!MX.adr) MX.adr = await mxApi("/api/messagerie/adresses").catch(() => null);
  MX.compo = b; MX.lire = true; MX.onglet = "brouillons"; MX.brsSig = ""; await brCharger(); emRepeindre();
  const f = $("#em-form"); (corps.reponse_a != null ? f?.elements.namedItem("texte") : f?.elements.namedItem("a"))?.focus({ preventScroll: true });
}
P.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-mx]"); if (!el || !P.contains(el)) return;
  const k = el.dataset.mx;
  if (k === "sous") { if (MX.onglet === el.dataset.o) return; await compoSauver(); MX.onglet = el.dataset.o; MX.lire = false; emPeindre(); if (MX.onglet === "envoyes" && (await envCharger())) emRepeindre(); if (MX.onglet === "brouillons" && (await brCharger())) emRepeindre(); }
  else if (k === "ecrire") { el.disabled = true; await emEcrire(); el.disabled = false; }
  else if (k === "repondre") { if (MX.sel != null) { el.disabled = true; await emEcrire({ reponse_a: MX.sel }); el.disabled = false; } }
  else if (k === "ouvrir") mxOuvrir(+el.dataset.uid);
  else if (k === "env") envOuvrir(el.dataset.k);
  else if (k === "br") { await compoSauver(); const b = MX.brs?.find((x) => x.id === el.dataset.id) ?? (MX.compo?.id === el.dataset.id ? MX.compo : null); if (b) { if (MX.compo?.id !== b.id) MX.compo = b; MX.lire = true; emPeindre(); } }
  else if (k === "envoyer") compoEnvoyer(el);
  else if (k === "supprimer") compoSupprimer(el);
  else if (k === "filtre") { MX.filtre = el.dataset.b; mxPeindre(); $("#mx-liste").scrollTop = 0; }
  else if (k === "retour") { await compoSauver(); MX.lire = false; emPeindre(); }
  else if (k === "lu") { const m = MX.liste?.messages.find((x) => x.uid === MX.sel); if (m) mxMarquer(m, !m.lu); }
  else if (k === "releve" || k === "envoi") {
    const on = k === "releve" ? !MX.liste?.active : MX.liste?.envoi_actif === false; el.disabled = true;
    const dit = k === "releve" ? (on ? "Relève rallumée : tes e-mails arrivent." : "Relève coupée : le QG ne se connecte plus à ta boîte.") : (on ? "Envoi rallumé." : "Envoi coupé : plus rien ne peut partir du QG.");
    try { await mxPost("/api/messagerie/reglages", { [k]: on }); infoBulle(dit); } catch { infoBulle("Le serveur local ne répond pas : rien n'a changé.", false); }
    el.disabled = false; MX.sig = ""; mxRafraichir();
  }
});
if (LOCAL) { mxRafraichir(); setInterval(mxRafraichir, 10000); addEventListener("focus", mxRafraichir); }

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
const VERSION0 = ETAT.version_qg ?? null, relancees = new Set(), rangees = new Set();
window.__dbg = () => ({ v0: VERSION0, ch: AGENTS.filter((a) => a.pole === "technique" && tacheEnCours(a)).map((a) => [a.id, tacheEnCours(a).id, silence(a.id)]) });
const chantierQG = () => AGENTS.some((a) => a.pole === "technique" && tacheEnCours(a) && !silence(a.id));
function versionNouvelle(v) { const b = $("#maj-bt"); if (LOCAL || !b || !VERSION0 || !v) return; const montrer = v !== VERSION0 && !chantierQG(); if (b.hidden === montrer) b.hidden = !montrer; }
$("#maj-bt")?.addEventListener("click", async (ev) => {
  // mode local : on demande d'abord au serveur de servir le nouveau code (sinon recharger ne change rien), puis on recharge
  // 409 = le serveur dit « pas encore prête » : on éteint les flèches (elles reviendront quand tout sera fini), message court sans jargon
  if (LOCAL) { const bt = ev.currentTarget; bt.disabled = true; const r = await fetch("/api/appliquer", { method: "POST" }).catch(() => null); if (r?.status === 409) { bt.hidden = true; bt.disabled = false; return infoBulle("Pas encore prêt : les flèches reviendront quand tout sera fini.", false); } if (!r?.ok) { bt.disabled = false; return infoBulle("Mise à jour impossible : relance le QG (bash lancer.sh).", false); } try { sessionStorage.setItem("qg-applique", Date.now()); } catch {} }
  // Lucas a choisi de recharger : ce qu'il était en train d'écrire est gardé et revient après le rechargement
  // (un e-mail en cours d'écriture : dernière frappe enregistrée dans son brouillon avant de recharger)
  await compoSauver().catch(() => {});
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
    const sig = `${(e.echecs ?? []).map((f) => f.id + f.relances).join(",")}|${e.journal.length}|${e.journal.at(-1)?.date}|${e.journal.filter((x) => x.a_traiter).length}/${e.journal.filter((x) => x.vu).length}|${e.notes.length}|${maxOccupe}|${(e.courriers ?? []).map((c) => c.id + c.etat + (c.erreur ?? "")).join(",")}|${e.aRanger ?? 0}|${(Array.isArray(e.aRangerListe) ? e.aRangerListe : []).map((x) => x.id + x.oubliee).join(",")}|${Object.values(e.cerveaux ?? {}).map((c) => c.empreinte).join("")}|${e.savoir?.total ?? ""}`;
    if (sig === signature) return versionNouvelle(e.version_qg); // rien de neuf : on ne touche pas à l'écran
    signature = sig; ETAT.journal = e.journal; ETAT.notes = e.notes; ETAT.plan = e.plan; ETAT.courriers = e.courriers ?? []; for (const k of ["cerveaux", "savoir", "aRangerListe", "nonRanges", "erreursSansTrace", "rangesSansTrace"]) ETAT[k] = e[k]; recalculer();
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
  const E = (ETAT.echecs ?? []).filter((x) => filtrePole === "tous" || x.pole === filtrePole);
  const blocEchecs = E.length ? `<details class="echecs" ${echecsOuvert ?? grand() ? "open" : ""} aria-label="Échecs"><summary><h3>Échecs <em class="pastille">${E.length}</em></h3></summary><div class="e-liste">${E.map((x) => { const a = agentDe(x.agent); return `<div class="echec"><button type="button" data-act="conv" data-id="${esc(x.agent)}"><b>${esc(x.texte)}</b><small>${esc(a?.nom ?? x.agent)} · ${esc(x.etat)} · ${esc(new Date(x.date).toLocaleDateString("fr-BE", { day: "numeric", month: "short" }))}</small></button>${relancees.has(x.id) ? `<span class="ok-r">${limiteActive() ? "Attend le retour des crédits" : "Remise en file"}</span>` : (x.relances ?? 0) >= 2 ? "" : `<button type="button" class="relancer" data-act="relancer" data-id="${esc(x.id)}">Relancer</button>`}</div>`; }).join("")}</div></details>` : "";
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
  if (v === "taches") panneauTaches(); else if (v === "plan") panneauPlan(); else if (v === "messages") panneauMessages(); else if (v === "emails") panneauEmails(); else if (v === "cerveau") panneauCerveau(); else { P.hidden = true; ouvert = null; suivi = null; viser(new THREE.Vector3(0, 0, 6), 185); }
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
function taille() { const w = innerWidth, h = innerHeight; rendu.setSize(w, h, false); compo?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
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
  if (compo) compo.render(); else rendu.render(scene, cam);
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
    mx: { onglet: MX.onglet, filtre: MX.filtre, lire: MX.lire, sel: MX.sel, envSel: MX.envSel, compo: MX.compo?.id ?? null },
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
    if (["recus", "envoyes", "brouillons", "valider"].includes(o.mx?.onglet) && (LOCAL || o.mx.onglet === "valider")) MX.onglet = o.mx.onglet;
    if (typeof o.mx?.filtre === "string") MX.filtre = o.mx.filtre;
    // 3. le panneau ouvert
    const VUES = ["plan", "taches", "cerveau", "messages", "emails"], v = VUES.includes(o.vue) ? o.vue : "bureau", pan = o.pan;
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
  const sc = { ...(o.sc ?? {}) }, rep = { ...(o.rep ?? {}) }, mx = o.mx ?? {}; let haut = o.haut ?? 0, fil = o.fil, mxFait = !(LOCAL && v0Emails()), n = 0;
  function v0Emails() { return o.vue === "emails" && mx.lire && (mx.sel != null || mx.envSel || mx.compo); }
  const fin = () => { clearInterval(tm); removeEventListener("pointerdown", fin, true); removeEventListener("keydown", fin, true); placePrete = true; sauverPlace(); };
  const pas = () => {
    n++;
    if (!mxFait && vue === "emails" && !P.hidden) {
      if (MX.onglet === "recus" && mx.sel != null && MX.liste) { mxFait = true; if (MX.liste.messages.some((m) => m.uid === mx.sel)) mxOuvrir(mx.sel); }
      else if (MX.onglet === "envoyes" && mx.envSel && MX.env) { mxFait = true; if (MX.env.some((m) => envCle(m) === mx.envSel)) envOuvrir(mx.envSel); }
      else if (MX.onglet === "brouillons" && mx.compo && MX.brs) { mxFait = true; const b = MX.brs.find((x) => x.id === mx.compo); if (b) { MX.compo = b; MX.lire = true; emPeindre(); } }
      else if (!["recus", "envoyes", "brouillons"].includes(MX.onglet)) mxFait = true;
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
