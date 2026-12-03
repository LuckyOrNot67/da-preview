// Exporte devis.html et lettre.html en PDF A4 (exemples vierges).
// Avant : à la racine du dépôt, python3 -m http.server 4400. Usage : node livrables/identite/2026-12-03-modele-document/pdf.cjs [port]
const { chromium } = require('playwright'); const path = require('path');
const port = process.argv[2] || 4400;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const f of ['devis', 'lettre']) {
    await p.goto(`http://localhost:${port}/livrables/identite/2026-12-03-modele-document/${f}.html`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.pdf({ path: path.join(__dirname, `${f}-modele.pdf`), preferCSSPageSize: true, printBackground: true });
    console.log('ok', f);
  }
  await b.close();
})();
