import os
os.chdir('/Users/lucas/Desktop/adsmove')
p = 'qg/qg.js'
s = open(p, encoding='utf8').read()

def rep(a, b, count=-1):
    global s
    assert a in s, a[:60]
    s = s.replace(a, b, count)

old = s[s.index("async function fichiersA(a, liste, id) {"):s.index("// notifications : au chargement")]
new = r'''// Pièces jointes en attente : un fichier choisi s'ajoute à la zone d'écriture (aperçu + croix) et ne part qu'avec le texte, au clic sur envoyer
const PJ = new Map(), URLS = new WeakMap(); // clé de la zone → [File]
const cleForm = (f) => f.id === "ecrire" ? "ecrire:" + ouvert?.id : f.id || `q:${f.dataset.a}/${f.dataset.q}`;
const apercu = (f) => { if (!URLS.has(f)) URLS.set(f, URL.createObjectURL(f)); return URLS.get(f); };
const liberer = (l) => l.forEach((f) => { if (URLS.has(f)) URL.revokeObjectURL(URLS.get(f)); });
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
  const f = b.closest("form"), k = cleForm(f), l = PJ.get(k) ?? [], [x] = l.splice(+b.dataset.pjNon, 1); if (x) liberer([x]); PJ.set(k, l); peindrePj(f);
});
/** fichier(s) + texte dans le même envoi : le texte est collé au premier fichier (une ligne « fichier » du journal par fichier) */
async function fichiersA(a, liste, id, texte = "", extra = {}) {
  let ok = false;
  for (const f of liste) {
    try { const c = await envoyerFichier(f); if (c) { await boiter({ type: "fichier", a: a.id, id, texte: !ok && texte ? texte : f.name, nom: f.name, fichier: c, ...(ok ? {} : extra) }); ok = true; } } catch {}
  }
  liberer(liste);
  if (!ok && texte) { try { await boiter({ type: id ? "reponse" : "message", a: a.id, id, texte, ...extra }); } catch {} }
  rafraichirVue();
  if (ok) infoBulle(a.id === "max" ? "Max le lira dans quelques minutes." : `Envoyé à ${a.nom}.`);
}
'''
s = s.replace(old, new)
rep('''  if (e.target.name === "f") { const f = e.target.closest("form.repondre"); await fichiersA(agentDe(f.dataset.a), [...e.target.files], f.dataset.q); }
  if (e.target.id === "fichiers") { await fichiersA(ouvert, [...e.target.files]); e.target.value = ""; }''',
'''  if (e.target.name === "f") { ajouterPj(e.target.closest("form.repondre"), [...e.target.files]); e.target.value = ""; }
  if (e.target.id === "fichiers") { ajouterPj(e.target.closest("form"), [...e.target.files]); e.target.value = ""; }''')
rep('''    majCite();
    const f = $("#fil");''', '''    majCite(); peindrePj($("#ecrire"));
    const f = $("#fil");''')
rep("  P.scrollTop = haut;\n", "  P.scrollTop = haut; P.querySelectorAll(\"form.repondre\").forEach(peindrePj);\n", 1)
rep('''    const t = $("#msg").value.trim(); if (!t) return; $("#msg").value = "";
    const extra = citation && citation.a === ouvert.id ? { reponse_a: citation.date, citation: citation.texte } : {};
    citation = null; majCite(); await ecrireA(ouvert, t, extra);''',
'''    const t = $("#msg").value.trim(), a = ouvert; if (!t && !(PJ.get(cleForm(e.target))?.length)) return; $("#msg").value = "";
    const extra = citation && citation.a === a.id ? { reponse_a: citation.date, citation: citation.texte } : {}, pj = prendrePj(e.target);
    citation = null; majCite(); if (pj.length) await fichiersA(a, pj, undefined, t, extra); else await ecrireA(a, t, extra);''')
rep('''  if (e.target.matches("form.repondre")) { const t = e.target.r.value.trim(); if (!t) return; e.target.r.disabled = true; try {''',
'''  if (e.target.matches("form.repondre")) { const t = e.target.r.value.trim(), nb = PJ.get(cleForm(e.target))?.length; if (!t && !nb) return; e.target.r.disabled = true; if (nb) { await fichiersA(agentDe(e.target.dataset.a), prendrePj(e.target), e.target.dataset.q, t); return; } try {''')
rep("fichiersA(ouvert, [...e.dataTransfer.files]); });", 'ajouterPj($("#ecrire"), [...e.dataTransfer.files]); });')
i = s.index('$("#mission").addEventListener("submit"')
j = s.index("\n", i)
s = s[:i] + '''$("#mission").addEventListener("submit", async (e) => {
  e.preventDefault(); const t = $("#m-texte").value.trim(); if (!t && !(PJ.get("mission")?.length)) return; $("#m-texte").value = "";
  const pj = prendrePj(e.currentTarget), m = agentDe("max"); onglet("bureau", true); ficheAgent(m, false, "conv");
  if (pj.length) await fichiersA(m, pj, undefined, t); else await ecrireA(m, t);
});
$("#m-fichiers").addEventListener("change", (e) => { ajouterPj($("#mission"), [...e.target.files]); e.target.value = ""; });''' + s[j:]
rep('''${x.type === "fichier" ? `<p>${esc(x.texte)}</p>${lien(x.fichier)}` : ""}''',
    '''${x.type === "fichier" ? `${x.texte && x.texte !== x.nom ? `<p>${esc(x.texte)}</p>` : ""}${lien(x.fichier)}` : ""}''')
open(p, 'w', encoding='utf8').write(s)

h = 'qg/index.html'
t = open(h, encoding='utf8').read()
t = t.replace('  <textarea id="m-texte"', '  <label class="plus" title="Ajouter une photo, une vidéo ou un fichier"><input type="file" id="m-fichiers" multiple hidden>+</label>\n  <textarea id="m-texte"')
t = t.replace("20261204b", "20261204c")
open(h, 'w', encoding='utf8').write(t)
c = open('qg/qg.css', encoding='utf8').read()
c += '''
/* pièces jointes en attente */
.mission, .repondre { flex-wrap: wrap; }
.mission.avec-pj { border-radius: 22px; }
.mission .plus { width: 42px; height: 42px; border-radius: 50%; font-size: 18px; flex: none; }
.pj { flex: 0 0 100%; display: flex; gap: 10px; overflow-x: auto; padding: 8px 6px 4px; }
.pj-i { position: relative; flex: none; width: 72px; display: grid; gap: 3px; }
.pj-i img, .pj-i video, .pj-i .ic { width: 72px; height: 72px; object-fit: cover; border-radius: 12px; background: rgba(244, 244, 242, 0.1); display: grid; place-items: center; font-size: 12px; font-weight: 800; }
.pj-i small { font-size: 10px; color: var(--mut); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pj button.pj-x { position: absolute; top: -6px; right: -6px; width: 22px; height: 22px; min-width: 22px; min-height: 22px; padding: 0; border-radius: 50%; background: var(--fg); color: var(--bg); font-size: 14px; line-height: 1; display: grid; place-items: center; cursor: pointer; }
'''
open('qg/qg.css', 'w', encoding='utf8').write(c)
print("ok")
