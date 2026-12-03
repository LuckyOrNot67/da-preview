// Exporte les BAT vierges en PDF A4 paysage + capture PNG de contrôle.
// Avant : à la racine du dépôt, python3 -m http.server 4400. Usage : node livrables/identite/2026-12-03-bat/pdf.cjs [port]
const { chromium } = require('playwright'); const path = require('path');
const port = process.argv[2] || 4400;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 1000 } });
  for (const f of ['bat-voiture', 'bat-camionnette']) {
    await p.goto(`http://localhost:${port}/livrables/identite/2026-12-03-bat/${f}.html`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const debord = await p.evaluate(() => { const pg = document.querySelector('.page'); const r = pg.getBoundingClientRect();
      return [...pg.querySelectorAll('aside, section, .pied')].map(e => Math.round(e.getBoundingClientRect().bottom - r.bottom)); });
    console.log(f, 'débord (doit être ≤ 0) :', debord.join(' '));
    await p.locator('.page').screenshot({ path: path.join(__dirname, `${f}-apercu.png`) });
    await p.pdf({ path: path.join(__dirname, `${f}-modele.pdf`), preferCSSPageSize: true, printBackground: true });
    console.log('ok', f);
  }
  await b.close();
})();
