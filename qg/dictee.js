// Zones d'écriture : sans limite de longueur, elles grandissent avec le texte. Entrée envoie, Maj+Entrée = ligne.
const grandir = (c) => {
  // data-lignes (écran d'écriture des e-mails) : la zone garde sa taille, Entrée va à la ligne
  if (c.tagName !== "TEXTAREA" || c.closest("[data-lignes]")) return;
  const fin = c.selectionStart >= c.value.length - 1 || c.scrollTop + c.clientHeight >= c.scrollHeight - 4 || document.activeElement !== c; // curseur en fin de texte ou zone déjà tout en bas
  c.style.height = "auto"; c.style.height = Math.min(c.scrollHeight, innerHeight * 0.4) + "px";
  if (fin) c.scrollTop = c.scrollHeight;
  c.parentElement?.classList.toggle("grand", c.scrollHeight > 60);
};
document.addEventListener("input", (e) => grandir(e.target));
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.target.tagName === "TEXTAREA" && !e.target.closest("[data-lignes]")) { e.preventDefault(); e.target.form?.requestSubmit(); }
});
document.addEventListener("submit", () => setTimeout(() => document.querySelectorAll("textarea").forEach(grandir), 50), true);

// Dictée vocale : un bouton micro à côté de chaque zone d'écriture (Web Speech API du navigateur, gratuite, sans clé).
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
{
  const ICONE = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`;
  const TYPES = new Set(["text", "search", ""]);
  let actif = null; // { rec, champ, bouton }

  const arreter = () => { const a = actif; if (!a) return; actif = null; a.bouton.classList.remove("ecoute"); a.bouton.setAttribute("aria-pressed", "false"); a.bouton.title = "Dicter avec la voix"; try { a.rec.stop(); } catch {} };

  function ecrire(champ, texte) {
    champ.value = texte;
    champ.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function info(texte) {
    let t = document.getElementById("micro-info");
    if (!t) { t = document.createElement("div"); t.id = "micro-info"; t.setAttribute("role", "status"); t.style.cssText = "position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:99;max-width:min(420px,calc(100vw - 28px));padding:12px 16px;border-radius:14px;background:#FFC24B;color:#0B0B0D;font:600 14px/1.4 Inter,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5)"; document.body.append(t); }
    t.textContent = texte; clearTimeout(t._t); t._t = setTimeout(() => t.remove(), 7000);
  }

  function demarrer(champ, bouton) {
    if (!SR) { info("Ce navigateur ne sait pas dicter. Ouvre le QG dans Chrome ou Safari, ou utilise la dictée du Mac (touche micro du clavier, ou Fn deux fois)."); return; }
    arreter();
    const rec = new SR();
    rec.lang = "fr-FR"; rec.continuous = true; rec.interimResults = true;
    const avant = champ.value, sep = avant && !/\s$/.test(avant) ? " " : "";
    let finals = "";
    rec.onresult = (e) => {
      let inter = "";
      for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) finals += r[0].transcript; else inter += r[0].transcript; }
      ecrire(champ, avant + sep + (finals + inter).trimStart());
    };
    rec.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { bouton.title = "Micro refusé : autorise-le dans le navigateur"; bouton.classList.add("refuse"); } if (actif?.rec === rec) arreter(); };
    rec.onend = () => { if (actif?.rec === rec) arreter(); };
    actif = { rec, champ, bouton };
    bouton.classList.remove("refuse"); bouton.classList.add("ecoute"); bouton.setAttribute("aria-pressed", "true"); bouton.title = "Arrêter la dictée";
    try { rec.start(); champ.focus(); } catch { arreter(); }
  }

  function equiper(champ) {
    if (champ.dataset.micro || champ.disabled || champ.readOnly || !TYPES.has(champ.getAttribute("type") ?? "")) return;
    champ.dataset.micro = "1";
    const b = document.createElement("button");
    b.type = "button"; b.className = "micro"; b.innerHTML = ICONE; b.title = "Dicter avec la voix"; b.setAttribute("aria-label", "Dicter avec la voix"); b.setAttribute("aria-pressed", "false");
    b.addEventListener("pointerdown", (e) => e.preventDefault()); // ne fait pas perdre le focus du champ
    b.addEventListener("click", () => (actif?.bouton === b ? arreter() : demarrer(champ, b)));
    const envoi = champ.form?.querySelector('button[type="submit"]');
    if (envoi && envoi.parentNode === champ.parentNode) envoi.before(b); else champ.after(b);
  }

  const balayer = (racine) => {
    if (racine.matches?.("input,textarea")) equiper(racine);
    racine.querySelectorAll?.("input,textarea").forEach(equiper);
  };
  new MutationObserver((ms) => { for (const m of ms) m.addedNodes.forEach((n) => n.nodeType === 1 && balayer(n)); if (actif && !actif.champ.isConnected) arreter(); }).observe(document.body, { childList: true, subtree: true });
  balayer(document.body);
  document.addEventListener("submit", arreter, true);
  document.addEventListener("barre-cachee", () => { if (actif?.champ.closest("#mission")) arreter(); }); // barre du milieu cachée : on coupe sa dictée
}
