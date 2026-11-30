/* Captura todas las simulaciones (una imagen por sim) en shots/all/. Con --mobile revisa además desbordes. */
const puppeteer = require('../../laboratorio/tools/node_modules/puppeteer-core');
const path = require('path'), fs = require('fs');
(async () => {
  const mobile = process.argv.includes('--mobile');
  const out = path.resolve(__dirname, mobile ? '../shots/mobile' : '../shots/all');
  fs.mkdirSync(out, { recursive: true });
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const pg = await b.newPage();
  await pg.setViewport(mobile ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1200, height: 900 });
  const url = 'file:///' + path.resolve(__dirname, '../dist/index.html').replace(/\\/g, '/');
  await pg.goto(url, { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 2500));
  const ids = await pg.evaluate(() => EM.app.chapters.map((c) => c.id));
  let n = 0;
  for (const id of ids) {
    await pg.evaluate((id) => { location.hash = id; }, id);
    await new Promise((r) => setTimeout(r, 900));
    const sims = await pg.$$('#cap-' + id + ' .sim[data-sim]');
    for (const s of sims) {
      await s.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await new Promise((r) => setTimeout(r, 450));
      const name = await s.evaluate((e) => e.dataset.sim);
      await s.screenshot({ path: path.join(out, String(n++).padStart(2, '0') + '-' + name + '.png') });
    }
    if (mobile) {
      const w = await pg.evaluate(() => document.documentElement.scrollWidth);
      if (w > 392) console.log('desborde horizontal en', id, w);
    }
  }
  console.log(n, 'capturas');
  await b.close();
})();
