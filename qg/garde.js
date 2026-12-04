// Garde-fou (mode local) : juste après « appliquer la nouvelle version », si le QG n'a pas démarré en 25 s (écran noir),
// on remet l'ancienne version et on recharge. Fichier à part : la page interdit les scripts écrits dans le HTML.
(function () {
  try {
    var t = +sessionStorage.getItem("qg-applique");
    if (!t || Date.now() - t > 120000) return;
    setTimeout(function () {
      if (window.__qgPret) return;
      sessionStorage.removeItem("qg-applique");
      fetch("/api/revenir", { method: "POST" }).then(function (r) { if (r.ok) { sessionStorage.setItem("qg-revenu", "1"); location.reload(); } });
    }, 25000);
  } catch (e) {}
})();
