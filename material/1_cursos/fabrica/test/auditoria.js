/* node test/auditoria.js → abre dist/index.html en Chrome, recorre todos los pasos, mueve todos los controles y revisa que cada pieza y cada rótulo tengan su ficha. */
const path = require('path'), pp = require('../../laboratorio/tools/node_modules/puppeteer-core');
(async () => {
  const b = await pp.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', protocolTimeout: 600000, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run'] });
  const g = await b.newPage(), err = []; g.on('pageerror', (e) => err.push((e.stack || e.message).slice(0, 600)));
  await g.setRequestInterception(true); g.on('request', (q) => { if (!q.url().startsWith('https')) q.continue(); });   // Google Fonts queda colgado a propósito: la página debe arrancar igual
  await g.setViewport({ width: 1360, height: 820 }); await g.goto('file:///' + path.join(__dirname, '../dist/index.html').replace(/\\/g, '/'), { waitUntil: 'domcontentloaded' }); await g.waitForFunction('DATOS.E');
  const r = await g.evaluate(async () => {
    const D = DATOS, esp = (t) => new Promise((q) => setTimeout(q, t)), mal = [], enEl = new Set(); let comb = 0;
    const revisa = (donde) => { const m = document.querySelector('#taller').innerText.match(/.{0,40}(NaN|undefined|Infinity|\[object|null).{0,30}/); if (m) mal.push(`${donde}: ${m[0]}`); };
    for (const l of ['bola', 'raqueta']) for (let i = 0; i < D.PASOS[l].length; i++) {
      const s = D.PASOS[l][i], R = `${l}-${i + 1}`; location.hash = R; await esp(60);
      for (const k of ['t', 'et', 'txt', 'mide', 'el', ...(s.quieto ? [] : ['dur', 'reloj'])]) if (!s[k]) mal.push(`${R} sin ${k}`);
      s.el.forEach((id) => { enEl.add(id); if (!D.ELEM[id]) mal.push(`${R}: no hay ficha de ${id}`); });
      const fichas = (cuando) => [...Object.keys(D.E.piezas), ...[...document.querySelectorAll('.rot')].map((x) => x.dataset.id)].forEach((id) => { if (id && !id.includes('=') && !D.ELEM[D.ALIAS[id] || id]) mal.push(`${R} ${cuando}: pieza sin ficha ${id}`); });
      const mover = (p) => { const q = document.querySelector('#avance'); q.value = p * 1000; q.dispatchEvent(new Event('input', { bubbles: true })); };
      fichas('al abrir'); if (!s.quieto) for (const p of [0, 0.25, 0.5, 0.75, 1]) { mover(p); revisa(`${R} p=${p}`); }
      for (const c of s.ctl || []) {
        const antes = D.P[c.k]; if (c.si && !c.si(D.P)) continue;
        for (const v of c.op ? c.op.map((o) => o[0]) : c.a !== undefined ? [c.de, (c.de + c.a) / 2, c.a] : [true, false]) { D.fijar(c.k, v); await esp(20); for (const p of s.quieto ? [0] : [0, 0.5, 1]) { mover(p); revisa(`${R} ${c.k}=${v} p=${p}`); comb++; } fichas(`${c.k}=${v}`); }
        D.fijar(c.k, antes); await esp(20);
      }
      for (const id of s.el) for (const [a, , st] of D.ELEM[id][2]) if (st) { const [k, v] = st.split('='), c = (s.ctl || []).find((x) => x.k === k); if (c && (c.op ? !c.op.some((o) => o[0] === v) : +v < c.de || +v > c.a)) mal.push(`${R}: ${id}/${a} apunta a ${st}, que el control no tiene`); }
    }
    for (const id in D.ELEM) { if (!enEl.has(id)) mal.push(`${id} no aparece en ningún paso ni en el catálogo`); if (D.ELEM[id][2].length < 2) mal.push(`${id} tiene menos de dos tipos`); }
    return { mal: [...new Set(mal)], resumen: `${comb} combinaciones, ${enEl.size} elementos, ${[...enEl].reduce((s, k) => s + D.ELEM[k][2].length, 0)} tipos` };
  });
  await b.close(); const F = [...r.mal, ...new Set(err)]; console.log(F.join('\n') || 'sin hallazgos'); console.log(r.resumen); process.exit(F.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
