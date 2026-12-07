/* Interfaz: estaciones, mandos, cronómetro, cuaderno, exportación y panel docente. */
(() => {
  const $ = (s) => document.querySelector(s);
  const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat().filter((k) => k != null)); return e; };
  const CLAVE = 'fluidos-unicauca'; // visible en el código: frena curiosos, no es seguridad
  const KEY = 'labfluidos-cuaderno-v1';
  const now = () => performance.now() / 1000;
  let nb = { banco: 1, grupo: '', datos: {} };
  try { nb = Object.assign(nb, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* sin almacenamiento */ }
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(nb)); $('#aviso').textContent = ''; } catch (e) { $('#aviso').textContent = 'Este navegador no guarda los datos: descargue el CSV antes de cerrar.'; } };

  let b = E.banco(nb.banco), st, s, ultimo = now();
  const estados = {};
  const canvas = $('#banco'), g = canvas.getContext('2d');

  // los colores se leen solo cuando cambia el tema, no en cada cuadro
  const osc = window.matchMedia('(prefers-color-scheme: dark)');
  function tema() {
    const css = getComputedStyle(document.documentElement);
    for (const k of ['bg', 'paper', 'ink', 'sub', 'line', 'metal', 'brass', 'signal', 'accent']) C[k] = css.getPropertyValue('--' + k).trim();
    const t = document.documentElement.dataset.theme;
    C.oscuro = t ? t === 'dark' : osc.matches;
    Object.assign(C, C.oscuro ? { pared1: '#141d26', pared2: '#1d2a35', madera1: '#4a3524', madera2: '#2a1d13' } : { pared1: '#f7f9fb', pared2: '#dfe7ed', madera1: '#c59664', madera2: '#98704a' });
    graficar();
  }

  /* ---------- mandos ---------- */
  const mostrar = [];
  function mandos() {
    const cont = $('#mandos'); cont.textContent = ''; mostrar.length = 0;
    for (const m of st.mandos) {
      let nodo;
      const aplicar = (v) => { s[m.id] = v; if (m.reset && st.cambio) st.cambio(s); };
      if (m.type === 'button') {
        nodo = h('button', { type: 'button', className: 'btn' + (m.primary ? ' primary' : ''), textContent: m.label, onclick: () => m.on(s, b, now()) });
      } else if (m.type === 'select') {
        const sel = h('select', { onchange: () => aplicar(sel.value) }, m.options.map(([v, t]) => h('option', { value: v, textContent: t })));
        sel.value = s[m.id];
        nodo = h('label', { className: 'mando' }, h('span', { textContent: m.label }), sel);
        mostrar.push(() => { if (sel.value !== String(s[m.id])) sel.value = s[m.id]; });
      } else {
        const dec = (String(m.step).split('.')[1] || '').length;
        const num = h('input', { type: 'number', min: m.min, max: m.max, step: m.step, value: s[m.id], ariaLabel: m.label });
        const ran = h('input', { type: 'range', min: m.min, max: m.max, step: m.step, value: s[m.id], ariaLabel: m.label });
        const poner = (v) => { v = Math.min(m.max, Math.max(m.min, +(+v).toFixed(dec))); aplicar(v); ran.value = v; num.value = v; };
        ran.oninput = () => poner(ran.value);
        num.onchange = () => poner(num.value);
        const paso = (k) => h('button', { type: 'button', className: 'btn small', textContent: k > 0 ? '+' : '−', ariaLabel: (k > 0 ? 'Subir ' : 'Bajar ') + m.label, onclick: () => poner(s[m.id] + k * m.step) });
        nodo = h('div', { className: 'mando' }, h('span', { textContent: m.label }), ran, h('div', { className: 'fila' }, paso(-1), num, paso(1)));
      }
      cont.append(nodo);
      if (m.si) mostrar.push(() => { nodo.hidden = !m.si(s); });
    }
  }

  /* ---------- cronómetro ---------- */
  const cr = { t0: null, acum: 0, n: 0 };
  const lectura = () => (cr.acum + (cr.t0 == null ? 0 : now() - cr.t0)).toFixed(2) + ' s';
  function cronoToggle(ev) {
    const t = ev && ev.timeStamp ? ev.timeStamp / 1000 : now(); // instante real del clic
    if (cr.t0 == null) cr.t0 = t; else { cr.acum += t - cr.t0; cr.t0 = null; $('#vueltas').prepend(h('li', { textContent: `#${++cr.n}: ${cr.acum.toFixed(2)} s` })); }
  }
  function cronoCero() { cr.t0 = null; cr.acum = 0; }
  $('#cr-go').addEventListener('pointerdown', cronoToggle);
  $('#cr-go').addEventListener('click', (e) => { if (e.detail === 0) cronoToggle(e); }); // teclado
  $('#cr-0').onclick = cronoCero;
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && st.crono && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); if (!e.repeat) cronoToggle(e); }
  });

  /* ---------- cuaderno ---------- */
  const clave = (id) => `${nb.banco}:${id}`; // cada banco tiene su propio cuaderno
  const celdas = (id) => (nb.datos[clave(id)] = nb.datos[clave(id)] || {});
  function cuaderno() {
    const cont = $('#tablas'); cont.textContent = '';
    const d = celdas(st.id);
    const campo = (clave, label, etiqueta = 'input') => {
      const e = h(etiqueta, { value: d[clave] || '', ariaLabel: label, oninput: () => { d[clave] = e.value; guardar(); graficar(); } });
      if (etiqueta === 'input') e.inputMode = 'text';
      return e;
    };
    for (const t of st.tablas) {
      cont.append(h('div', { className: 'tabla' }, h('h3', { textContent: t.titulo }), h('div', { className: 'scroll' }, h('table', {},
        h('thead', {}, h('tr', {}, t.cols.map((c) => h('th', { textContent: c })))),
        h('tbody', {}, t.filas.map((f, i) => h('tr', {}, t.cols.map((c, j) => f[j] != null
          ? h('th', { textContent: f[j] })
          : h('td', {}, campo(`${t.id}.${i}.${j}`, `${t.titulo}, fila ${i + 1}, ${c}`))))))))));
    }
    for (const [i, n] of st.notas.entries()) cont.append(h('label', { className: 'nota' }, h('b', { textContent: n }), campo('nota.' + i, n, 'textarea')));
  }
  /* ---------- gráfica de los datos del estudiante (solo puntos) ---------- */
  const numero = (v) => { const t = String(v ?? '').trim().replace(',', '.'); return t === '' ? NaN : Number(t); };
  const selT = $('#g-tabla'), selX = $('#g-x'), selY = $('#g-y'), lienzo = $('#g-lienzo');
  function columnas() {
    const t = st.tablas.find((x) => x.id === selT.value) || st.tablas[0];
    for (const [sel, def] of [[selX, 0], [selY, 1]]) { sel.replaceChildren(...t.cols.map((c, i) => h('option', { value: i, textContent: c }))); sel.value = Math.min(def, t.cols.length - 1); }
    // la primera columna suele ser un rótulo o un contador
    if (/^(Lectura|Sólido|Capilar|Balín|Varilla|Tubo|Líquido|Ensayo)/.test(t.cols[0]) && t.cols.length > 2) { selX.value = 1; selY.value = 2; }
    graficar();
  }
  function puntos() {
    const t = st.tablas.find((x) => x.id === selT.value) || st.tablas[0], d = nb.datos[clave(st.id)] || {};
    const val = (i, j) => numero(t.filas[i][j] != null ? t.filas[i][j] : d[`${t.id}.${i}.${j}`]);
    return { t, pts: t.filas.map((_, i) => [val(i, +selX.value), val(i, +selY.value)]).filter(([x, y]) => isFinite(x) && isFinite(y)) };
  }
  function graficar() {
    if (!st || !selT.options.length) return;
    const { t, pts } = puntos(), q = lienzo.getContext('2d'), k = Math.min(2, window.devicePixelRatio || 1), w = 820, a = 400;
    lienzo.width = w * k; lienzo.height = a * k; q.setTransform(k, 0, 0, k, 0, 0);
    box(q, 0, 0, w, a, C.paper);
    if (!pts.length) { txt(q, 'Anote datos numéricos en el cuaderno para ver los puntos.', w / 2, a / 2, { a: 'center', c: C.sub }); return; }
    const eje = (v) => { // marcas redondas
      let lo = Math.min(...v), hi = Math.max(...v);
      if (hi - lo < 1e-9) { lo -= Math.abs(lo) * 0.1 || 1; hi += Math.abs(hi) * 0.1 || 1; }
      const bruto = (hi - lo) / 5, m = 10 ** Math.floor(Math.log10(bruto)), paso = [1, 2, 5, 10].map((x) => x * m).find((x) => x >= bruto);
      const ini = Math.floor(lo / paso) * paso, n = Math.max(1, Math.ceil((hi - ini) / paso - 1e-9));
      return { ini, fin: ini + n * paso, marcas: Array.from({ length: n + 1 }, (_, i) => +(ini + i * paso).toPrecision(12)) };
    };
    const X = eje(pts.map((p) => p[0])), Y = eje(pts.map((p) => p[1]));
    const px = (x) => 70 + (x - X.ini) / (X.fin - X.ini) * (w - 100), py = (y) => a - 54 - (y - Y.ini) / (Y.fin - Y.ini) * (a - 80);
    for (const x of X.marcas) { line(q, px(x), py(Y.ini), px(x), py(Y.fin), C.line); txt(q, String(x), px(x), a - 38, { a: 'center', s: 12, c: C.sub }); }
    for (const y of Y.marcas) { line(q, px(X.ini), py(y), px(X.fin), py(y), C.line); txt(q, String(y), 62, py(y), { a: 'right', s: 12, c: C.sub }); }
    line(q, px(X.ini), py(Y.ini), px(X.fin), py(Y.ini), C.ink, 1.5); line(q, px(X.ini), py(Y.ini), px(X.ini), py(Y.fin), C.ink, 1.5);
    for (const [x, y] of pts) circ(q, px(x), py(y), 5, C.accent, C.paper, 1.5);
    txt(q, t.cols[+selX.value], w / 2, a - 14, { a: 'center', w: 700 });
    q.save(); q.translate(16, a / 2 - 14); q.rotate(-Math.PI / 2); txt(q, t.cols[+selY.value], 0, 0, { a: 'center', w: 700 }); q.restore();
  }
  selT.onchange = columnas; selX.onchange = graficar; selY.onchange = graficar;

  function csv() {
    const q = (v) => { v = String(v ?? ''); if (/^[=+@]/.test(v)) v = "'" + v; return /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
    const out = [['Laboratorio de Fluidos, Elasticidad y Calor'], ['Docente', 'Mg. Manuel Alejandro Obando · Departamento de Física, Universidad del Cauca'], ['Grupo', nb.grupo], ['Banco', nb.banco], ['Fecha', new Date().toLocaleString('es-CO')]];
    for (const e of STATIONS) {
      const d = nb.datos[clave(e.id)];
      if (!d || !Object.values(d).some(Boolean)) continue;
      out.push([], [e.titulo.toUpperCase()]);
      for (const t of e.tablas) {
        out.push([], [t.titulo], t.cols);
        t.filas.forEach((f, i) => out.push(t.cols.map((_, j) => f[j] != null ? f[j] : d[`${t.id}.${i}.${j}`])));
      }
      e.notas.forEach((n, i) => out.push([n, d['nota.' + i]]));
    }
    return '﻿' + out.map((r) => r.map(q).join(';')).join('\r\n');
  }
  async function descargar() {
    const nombre = `LabFluidos_banco${nb.banco}.csv`, texto = csv();
    if (window.claude) { // versión publicada: el enlace de descarga está bloqueado
      try {
        const d = await window.claude.use('downloads');
        if (!d) throw new Error('esta vista no permite descargas');
        await d.save({ filename: nombre, data: texto });
      } catch (e) { if (e.code !== 'declined') $('#aviso').textContent = 'No se pudo guardar el archivo: ' + e.message; }
      return;
    }
    const a = h('a', { href: URL.createObjectURL(new Blob([texto], { type: 'text/csv' })), download: nombre });
    document.body.append(a); a.click(); a.remove();
  }

  /* ---------- estaciones ---------- */
  function ir(id) {
    st = STATIONS.find((x) => x.id === id) || STATIONS[0];
    s = estados[st.id] = estados[st.id] || Object.assign(st.init(), { sem: Math.floor(Math.random() * 1e6) });
    cronoCero(); cr.n = 0; $('#vueltas').textContent = '';
    document.querySelectorAll('#nav a').forEach((a) => a.setAttribute('aria-current', a.hash === '#' + st.id ? 'page' : 'false'));
    $('#titulo').textContent = `${STATIONS.indexOf(st) + 1}. ${st.titulo}`;
    $('#grupo-tema').textContent = st.grupo;
    for (const [sel, lista] of [['#objetivos', st.objetivos], ['#pasos', st.pasos], ['#analisis', st.analisis]]) $(sel).replaceChildren(...lista.map((x) => h('li', { textContent: x })));
    $('#crono').hidden = !st.crono;
    canvas.setAttribute('aria-label', 'Montaje virtual: ' + st.titulo);
    $('#teoria').innerHTML = `<div class="texto">${TEORIA[st.id].texto}</div>${TEORIA[st.id].fig}`; // texto propio, no del usuario
    selT.replaceChildren(...st.tablas.map((t) => h('option', { value: t.id, textContent: t.titulo })));
    mandos(); cuaderno(); docente(); columnas();
  }

  /* ---------- docente ---------- */
  let abierto = false;
  function docente() {
    $('#doc-datos').hidden = !abierto; $('#doc-form').hidden = abierto;
    if (abierto) $('#doc-datos').replaceChildren(h('p', { textContent: `Valores de referencia · banco ${b.n}` }), h('ul', {}, st.docente(b).map((x) => h('li', { textContent: x }))));
  }
  $('#doc-form').onsubmit = (e) => { e.preventDefault(); abierto = $('#clave').value === CLAVE; $('#clave').value = ''; if (!abierto) $('#clave').placeholder = 'Clave incorrecta'; docente(); };

  /* ---------- arranque ---------- */
  let grupo = '';
  for (const e of STATIONS) {
    if (e.grupo !== grupo) { grupo = e.grupo; $('#nav').append(h('b', { textContent: grupo })); }
    $('#nav').append(h('a', { href: '#' + e.id, textContent: `${STATIONS.indexOf(e) + 1}. ${e.titulo.split(':')[0]}` }));
  }
  const selB = $('#n-banco');
  selB.append(...Array.from({ length: 24 }, (_, i) => h('option', { value: i + 1, textContent: i + 1 })));
  selB.value = nb.banco;
  selB.onchange = () => { nb.banco = +selB.value; b = E.banco(nb.banco); for (const k in estados) delete estados[k]; guardar(); ir(st.id); };
  $('#integrantes').value = nb.grupo;
  $('#integrantes').oninput = (e) => { nb.grupo = e.target.value; guardar(); };
  $('#csv').onclick = descargar;
  $('#imprimir').onclick = () => window.print();
  $('#imprimir').hidden = !!window.claude; // en la versión publicada no hay impresión
  let porBorrar = false;
  $('#borrar').onclick = () => { // confirmación en la propia página
    const btn = $('#borrar');
    if (!porBorrar) { porBorrar = true; btn.textContent = 'Pulse otra vez para borrar esta práctica'; setTimeout(() => { porBorrar = false; btn.textContent = 'Borrar práctica'; }, 4000); return; }
    porBorrar = false; btn.textContent = 'Borrar práctica'; delete nb.datos[clave(st.id)]; guardar(); cuaderno(); graficar();
  };
  osc.addEventListener('change', tema);
  new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  tema();
  window.addEventListener('hashchange', () => ir(location.hash.slice(1)));
  ir(location.hash.slice(1));

  function cuadro() {
    const t = now(), dt = Math.min(0.05, t - ultimo); ultimo = t;
    const esc = canvas.clientWidth ? canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1) : W;
    const w = Math.round(Math.min(1920, Math.max(W, esc))), alto = Math.round(w * H / W);
    if (canvas.width !== w) { canvas.width = w; canvas.height = alto; }
    g.setTransform(w / W, 0, 0, w / W, 0, 0);
    mostrar.forEach((f) => f());
    ESCENAS[st.id](g, s, b, t, dt);
    if (st.crono) $('#cr-lcd').textContent = lectura();
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
  window.__lab = { ir, estado: () => s, csv, banco: () => b, estaciones: STATIONS, puntos, coste: () => { const a = performance.now(); for (let i = 0; i < 60; i++) ESCENAS[st.id](g, s, b, a / 1000 + i / 60, 1 / 60); g.getImageData(0, 0, 1, 1); return (performance.now() - a) / 60; } };
})();
