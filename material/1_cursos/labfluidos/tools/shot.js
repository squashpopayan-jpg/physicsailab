/* node tools/shot.js — recorre las 8 estaciones, acciona mandos, captura y lista errores de consola. */
const path = require('path');
const puppeteer = require(path.resolve(__dirname, '../../laboratorio/tools/node_modules/puppeteer-core'));
const PAGE = 'file:///' + path.resolve(__dirname, '../dist/Laboratorio_Fluidos.html').replace(/\\/g, '/');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clic = (p, texto) => p.evaluate((t) => [...document.querySelectorAll('#mandos button')].find((b) => b.textContent === t).click(), texto);
const casos = {
  solidos: [{ metodo: 'geo', sol: '1' }], liquidos: [{ liq: '0', pos: 'sumergido', tara: 0 }], tension: [{ etapa: 'hg', L: 40, x0: 6 }],
  viscosidad: [{}, 'Soltar el balín', 4000], young: [{ el: 'res2', masa: 150 }], dilatacion: [{ estufa: 'si', vel: '60' }, null, 9000],
  calorimetro: [{}, 'Verter agua fría', 1500], joule: [{ etapa: 0 }, 'Verter agua fría'],
};
(async () => {
  const br = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const p = await br.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.setViewport({ width: 1366, height: 900 });
  await p.goto(PAGE);
  for (const [id, [estado, boton, espera = 1500]] of Object.entries(casos)) {
    await p.evaluate((id, e) => { location.hash = id; window.__lab.ir(id); Object.assign(window.__lab.estado(), e); }, id, estado);
    if (boton) await clic(p, boton);
    if (id === 'joule') await p.evaluate(() => Object.assign(window.__lab.estado(), { on: 'si', vel: '60' }));
    if (id === 'calorimetro') { await sleep(espera); await clic(p, 'Verter agua caliente y tapar'); }
    await sleep(espera);
    await (await p.$('.puesto')).screenshot({ path: path.resolve(__dirname, `../shots/${id}.png`) });
    console.log(id, 'dibujo:', (await p.evaluate(() => window.__lab.coste())).toFixed(2), 'ms por cuadro');
    await p.evaluate(() => { document.querySelector('.teoria').open = true; });
    await (await p.$('.teoria')).screenshot({ path: path.resolve(__dirname, `../shots/teoria-${id}.png`) });
    await p.evaluate(() => { document.querySelector('.teoria').open = false; });
  }
  // otras vistas
  const vistas = { 'solidos-probeta': ['solidos', { metodo: 'prob', dentro: 'si', sol: '0' }], 'solidos-arq': ['solidos', { metodo: 'arq', pos: 'sumergido', sol: '2' }], 'tension-agua': ['tension', { etapa: 'agua', fuera: 0.5, cap: '1' }], 'young-banda': ['young', { el: 'banda', masa: 200 }] };
  for (const [nom, [id, e]] of Object.entries(vistas)) {
    await p.evaluate((id, e) => { window.__lab.ir(id); Object.assign(window.__lab.estado(), e); }, id, e);
    await sleep(1200);
    await (await p.$('.puesto')).screenshot({ path: path.resolve(__dirname, `../shots/${nom}.png`) });
  }
  // gráfica: lo anotado (con coma decimal) aparece como puntos
  await p.evaluate(() => { window.__lab.ir('young'); const c = document.querySelectorAll('#tablas table')[0].querySelectorAll('td input'); for (const [i, m, L] of [[0, '50', '10,2'], [1, '100', '12,3'], [2, '150', '14,4'], [3, '200', '16,4']]) { c[i * 7].value = m; c[i * 7 + 2].value = L; c[i * 7].dispatchEvent(new Event('input')); c[i * 7 + 2].dispatchEvent(new Event('input')); } document.querySelector('#g-x').value = 0; document.querySelector('#g-y').value = 2; document.querySelector('#g-y').onchange(); });
  const n = await p.evaluate(() => window.__lab.puntos().pts.length);
  console.log('puntos graficados:', n, n === 4 ? 'ok' : 'FALLA');
  await (await p.$('.grafica')).screenshot({ path: path.resolve(__dirname, '../shots/grafica.png') });
  await p.evaluate(() => localStorage.clear()); await p.reload();
  // humo: cada opción de cada lista y cada botón, en las 8 estaciones, claro y oscuro
  for (const esquema of ['light', 'dark']) {
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: esquema }]);
    await p.evaluate(async () => {
      const cuadro = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (const e of window.__lab.estaciones) {
        window.__lab.ir(e.id);
        for (let vuelta = 0; vuelta < 2; vuelta++) {
          for (const sel of document.querySelectorAll('#mandos select')) for (const o of sel.options) { sel.value = o.value; sel.onchange(); await cuadro(); }
          for (const btn of document.querySelectorAll('#mandos button.btn:not(.small)')) { if (!btn.closest('[hidden]') && !btn.hidden) { btn.click(); await cuadro(); } }
        }
      }
    });
  }
  await (await p.$('.puesto')).screenshot({ path: path.resolve(__dirname, '../shots/oscuro.png') });
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await p.evaluate(() => window.__lab.ir('solidos'));
  // cuaderno: escribir, recargar, exportar
  await p.type('#tablas td input', '48,75');
  await p.reload();
  const ok = await p.evaluate(() => window.__lab.csv().includes('48,75'));
  const pub = await p.evaluate(async () => {
    let r; window.claude = { use: async () => ({ save: async (x) => { r = x; } }) };
    document.querySelector('#csv').click(); await new Promise((s) => setTimeout(s, 100)); delete window.claude;
    return !!r && r.filename.endsWith('.csv') && r.data.includes('48,75');
  });
  console.log('descarga publicada:', pub);
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await sleep(800);
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
  await p.screenshot({ path: path.resolve(__dirname, '../shots/movil.png') });
  console.log('cuaderno persiste y exporta:', ok, '· ancho en móvil:', ancho, '· errores:', errs.length ? errs : 'ninguno');
  await br.close();
})();
