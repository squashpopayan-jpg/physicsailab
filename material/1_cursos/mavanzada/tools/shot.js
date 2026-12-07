/* node tools/shot.js — recorre las 8 estaciones, acciona mandos, captura y lista errores de consola. */
const path = require('path');
const puppeteer = require(path.resolve(__dirname, '../../laboratorio/tools/node_modules/puppeteer-core'));
const PAGE = 'file:///' + path.resolve(__dirname, '../dist/Laboratorio_Mecanica_Avanzada.html').replace(/\\/g, '/');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const casos = {
  simple: [{}, 'Soltar'], fisico: [{ h: '2' }, 'Soltar'], torsion: [{ modo: 'dinamico' }, 'Girar y soltar'],
  cuerda: [{ f: 29.2, luz: 'estrobo', fs: 29, cursor: 40 }], mediciones: [{ topo: 'mixto', on: 'si', vf: 12, modo: 'mA' }],
  ohm: [{ conex: 'dentro', s1: 'cerrado', vf: 9, giro: 20 }], imanes: [{ ens: 'fuerza', n: 4 }], trafo: [{ on: 'si', vf: 9, nuc: 'cerrado' }],
};
(async () => {
  const br = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const p = await br.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.setViewport({ width: 1366, height: 900 });
  await p.goto(PAGE);
  for (const [id, [estado, boton]] of Object.entries(casos)) {
    await p.evaluate((id, e) => { location.hash = id; window.__lab.ir(id); Object.assign(window.__lab.estado(), e); }, id, estado);
    if (boton) await p.evaluate((t) => [...document.querySelectorAll('#mandos button')].find((b) => b.textContent === t).click(), boton);
    await sleep(2500);
    await (await p.$('.puesto')).screenshot({ path: path.resolve(__dirname, `../shots/${id}.png`) });
    console.log(id, 'dibujo:', (await p.evaluate(() => window.__lab.coste())).toFixed(2), 'ms por cuadro');
    await p.evaluate(() => { document.querySelector('.teoria').open = true; });
    await (await p.$('.teoria')).screenshot({ path: path.resolve(__dirname, `../shots/teoria-${id}.png`) });
    await p.evaluate(() => { document.querySelector('.teoria').open = false; });
  }
  // gráfica: lo anotado (con coma decimal) aparece como puntos
  await p.evaluate(() => { window.__lab.ir('ohm'); const c = document.querySelectorAll('#tablas table')[0].querySelectorAll('td input'); ['1,98', '', '4,02', '', '6,1', '', '7,95', ''].forEach((v, i) => { c[i].value = v; c[i].dispatchEvent(new Event('input')); }); document.querySelector('#g-x').value = 1; document.querySelector('#g-y').value = 0; document.querySelector('#g-y').onchange(); });
  const n = await p.evaluate(() => window.__lab.puntos().pts.length);
  console.log('puntos graficados:', n, n === 4 ? 'ok' : 'FALLA');
  await (await p.$('.grafica')).screenshot({ path: path.resolve(__dirname, '../shots/grafica.png') });
  await p.evaluate(() => localStorage.clear()); await p.reload();
  // humo: cada opción de cada lista, en las 8 estaciones, claro y oscuro
  for (const esquema of ['light', 'dark']) {
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: esquema }]);
    await p.evaluate(async () => {
      const cuadro = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (const e of window.__lab.estaciones) {
        window.__lab.ir(e.id);
        for (const sel of document.querySelectorAll('#mandos select')) for (const o of sel.options) { sel.value = o.value; sel.onchange(); await cuadro(); }
        for (const btn of document.querySelectorAll('#mandos button.btn:not(.small)')) { btn.click(); await cuadro(); }
      }
    });
  }
  await (await p.$('.puesto')).screenshot({ path: path.resolve(__dirname, '../shots/oscuro.png') });
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await p.evaluate(() => { window.__lab.ir('cuerda'); const v = Math.sqrt(0.2 * 9.7765 / 0.0016); Object.assign(window.__lab.estado(), { f: 3 * v / 2.4, fs: 3 * v / 2.4, luz: 'estrobo' }); });
  await sleep(600);
  await (await p.$('.puesto')).screenshot({ path: path.resolve(__dirname, '../shots/estrobo.png') });
  await p.evaluate(() => window.__lab.ir('simple'));
  // cuaderno: escribir, recargar, exportar
  await p.type('#tablas td input', '9,5');
  await p.reload();
  const ok = await p.evaluate(() => window.__lab.csv().includes('9,5'));
  // versión publicada: el CSV sale por la capacidad downloads (simulada)
  const pub = await p.evaluate(async () => {
    let r; window.claude = { use: async () => ({ save: async (x) => { r = x; } }) };
    document.querySelector('#csv').click(); await new Promise((s) => setTimeout(s, 100)); delete window.claude;
    return !!r && r.filename.endsWith('.csv') && r.data.includes('9,5');
  });
  console.log('descarga publicada:', pub);
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await sleep(800);
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
  await p.screenshot({ path: path.resolve(__dirname, '../shots/movil.png') });
  console.log('cuaderno persiste y exporta:', ok, '· ancho en móvil:', ancho, '· errores:', errs.length ? errs : 'ninguno');
  await br.close();
})();
