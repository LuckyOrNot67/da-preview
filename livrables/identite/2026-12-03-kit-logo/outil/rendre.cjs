// Rend les SVG du kit en PNG transparents (512, 1024, 2048 px de large) et en PDF vectoriels.
// Usage : node livrables/identite/2026-12-03-kit-logo/outil/rendre.cjs   (Chromium via Playwright)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const KIT = path.resolve(__dirname, '..');
const LARGEURS = [512, 1024, 2048];
(async () => {
  const nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 2200, height: 2200 } });
  fs.mkdirSync(path.join(KIT, 'png'), { recursive: true });
  fs.mkdirSync(path.join(KIT, 'pdf'), { recursive: true });
  for (const f of fs.readdirSync(path.join(KIT, 'svg')).filter(f => f.endsWith('.svg')).sort()) {
    const svg = fs.readFileSync(path.join(KIT, 'svg', f), 'utf8').replace(/<\?xml[^>]*>\s*/, '');
    const [, , , w, h] = svg.match(/viewBox="([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)"/).map(Number);
    const base = f.replace('.svg', '');
    for (const L of LARGEURS) {
      const H = Math.round(L * h / w);
      await page.setContent(`<html><body style="margin:0;background:transparent">
        <div id="l" style="width:${L}px;height:${H}px">${svg.replace('<svg ', `<svg width="${L}" height="${H}" style="display:block" `)}</div></body></html>`);
      await page.locator('#l').screenshot({ path: path.join(KIT, 'png', `${base}-${L}.png`), omitBackground: true });
    }
    // PDF : 1 unité du dessin = 1 point (le logo horizontal fait ~29 cm de large, à réduire librement : c'est vectoriel).
    await page.setContent(`<html><head><style>@page{size:${Math.ceil(w/0.75)}px ${Math.ceil(h/0.75)}px;margin:0}html,body{margin:0}</style></head><body>
      ${svg.replace('<svg ', `<svg width="${w}pt" height="${h}pt" style="display:block" `)}</body></html>`);
    await page.pdf({ path: path.join(KIT, 'pdf', `${base}.pdf`), preferCSSPageSize: true, printBackground: false });
    console.log('ok', base);
  }
  await nav.close();
})();
