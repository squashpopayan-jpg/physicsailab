/* Interfaz: controles, cuaderno de datos (se guarda en el navegador), gráfica, revisión y sonido. */
(function () {
  'use strict';
  const E = window.ROZ, C = E.C, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const CLAVE = 'rozamiento-unicauca', LS = 'rozamiento-cuaderno';
  const S = E.crear(1);
  let filas = [];
  try { const q = JSON.parse(localStorage.getItem(LS)); if (Array.isArray(q)) filas = q; } catch (e) { /* sin almacenamiento */ }
  const guardar = () => { try { localStorage.setItem(LS, JSON.stringify(filas)); } catch (e) { /* sin almacenamiento */ } };
  const num = (v, d) => v == null || !isFinite(v) ? '—' : v.toFixed(d).replace('.', ',');
  const leer = (s) => { const v = parseFloat(String(s).trim().replace(',', '.')); return isFinite(v) ? v : NaN; };
  let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); }

  let escena = null;
  try { escena = window.ESCENA.crear($('#gl')); } catch (e) { $('#sinwebgl').hidden = false; console.error(e); }

  /* ───── configuración ───── */
  let ceroPuesto = false;
  const opciones = (sel, pares) => { $(sel).innerHTML = pares.map(([v, t]) => `<option value="${v}">${t}</option>`).join(''); };
  opciones('#s-pista', Object.entries(E.PISTAS));
  opciones('#s-cara', Object.entries(E.CARAS));
  opciones('#s-orient', Object.entries(E.ORIENT).map(([k, o]) => [k, o.nombre]));
  opciones('#s-masa', E.MASAS.map((m) => [m, m ? `+ ${m} g` : 'ninguna']));
  const masa = () => { $('#r-m').textContent = num(E.masaTotal(S) * 1000, 1) + ' g'; };
  for (const k of ['pista', 'cara', 'orient', 'masa']) $('#s-' + k).addEventListener('change', (e) => {
    S[k] = k === 'masa' ? +e.target.value : e.target.value; E.colocar(S); masa(); $('#revision').textContent = '';
  });
  $('#s-banco').addEventListener('change', (e) => {
    const n = Math.max(1, Math.min(24, Math.round(+e.target.value || 1))); e.target.value = n;
    S.b = E.banco(n); S.zero = 0; ceroPuesto = false; E.colocar(S); masa(); $('#revision').textContent = ''; docente();
  });
  const POS = [['x0', 'Salida del bloque', 6, 60], ['g1', 'Fotocompuerta G1', 20, 80], ['g2', 'Fotocompuerta G2', 40, 112]];
  const valPos = (k) => Math.round(100 * (k === 'x0' ? S.x0 : S.gates[k === 'g1' ? 0 : 1]));
  $('#posiciones').innerHTML = POS.map(([k, t, a, b]) => `<div class="row"><div class="lab"><label for="p-${k}">${t}</label><span class="val" id="v-${k}"></span></div><input type="range" id="p-${k}" min="${a}" max="${b}" step="1" value="${valPos(k)}"></div>`).join('');
  function pintaPos() { for (const [k, , a, b] of POS) { const v = valPos(k), i = $('#p-' + k); i.value = v; i.style.setProperty('--p', (100 * (v - a) / (b - a)) + '%'); $('#v-' + k).textContent = v + ' cm'; } }
  for (const [k] of POS) $('#p-' + k).addEventListener('input', (e) => {
    const v = +e.target.value / 100;
    if (k === 'x0') S.x0 = v; else S.gates[k === 'g1' ? 0 : 1] = v;
    // G2 siempre al menos 10 cm después de G1
    if (S.gates[1] - S.gates[0] < 0.1) { if (k === 'g2') S.gates[0] = S.gates[1] - 0.1; else S.gates[1] = S.gates[0] + 0.1; }
    E.colocar(S); pintaPos();
  });

  /* ───── mandos ───── */
  const manivela = (d) => { S.dir = d; };
  $('#b-colocar').onclick = () => E.colocar(S);
  $('#b-soltar').onclick = () => { if (S.estado === 'sujeto') E.soltar(S); else if (S.estado === 'quieto' || S.estado === 'desliza') E.sujetar(S); else E.colocar(S); };
  $('#b-golpe').onclick = () => { if (S.estado === 'quieto') E.golpe(S); else toast('El golpecito es para un bloque suelto y quieto.'); };
  $('#b-subir').onclick = () => manivela(1); $('#b-bajar').onclick = () => manivela(-1); $('#b-parar').onclick = () => manivela(0);
  for (const b of $$('#manivela button')) b.onclick = () => { S.vel = b.dataset.v; $$('#manivela button').forEach((q) => q.setAttribute('aria-pressed', q === b)); };
  for (const b of $$('[data-fino]')) b.onclick = () => { S.dir = 0; S.th = Math.max(0, Math.min(E.rad(C.thMax), S.th + E.rad(+b.dataset.fino))); };
  $('#b-cero').onclick = () => { E.ponerCero(S); ceroPuesto = true; toast(S.th < 1e-4 ? 'Inclinómetro en cero.' : 'Ojo: puso el cero con la tabla inclinada.'); };
  for (const b of $$('#camaras button')) b.onclick = () => { if (escena) escena.irA(b.dataset.c); $$('#camaras button').forEach((q) => q.setAttribute('aria-pressed', q === b)); };
  document.addEventListener('keydown', (e) => {
    if (/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); if (S.dir) manivela(0); else $('#b-soltar').click(); }
    else if (k === 'arrowup') { e.preventDefault(); manivela(1); } else if (k === 'arrowdown') { e.preventDefault(); manivela(-1); }
    else if (k === 'r') E.colocar(S);
  });

  /* ───── cuaderno ───── */
  function base(tipo) {
    return { tipo, banco: S.b.n, pista: S.pista, cara: S.cara, orient: S.orient, masa: S.masa, th: E.inclinometro(S), cero: ceroPuesto };
  }
  function anotar(f) { filas.push(f); guardar(); tabla(); const w = $('.tabla-caja .tabla-w'); w.scrollTop = w.scrollHeight; }
  let manivelaUsada = 'lenta';   // con qué manivela se llegó al ángulo actual
  $('#b-ang').onclick = () => {
    if (S.estado === 'sujeto') return toast('Suelte el bloque antes: el ángulo crítico se mide con el bloque libre.');
    anotar(Object.assign(base('critico'), { manivela: manivelaUsada }));
    if (S.estado === 'quieto') toast('Anotado. Ojo: el bloque aún no se ha movido.');
  };
  $('#b-tim').onclick = () => {
    const c = E.cronometro(S);
    if (c.dt1 == null || c.dt2 == null) return toast('Faltan tiempos: el bloque debe cruzar las dos fotocompuertas.');
    anotar(Object.assign(base('cinetico'), { d: Math.round((S.gates[1] - S.gates[0]) * 100), dt1: c.dt1, dt2: c.dt2, t12: c.t12, a: '' }));
  };
  const etiqueta = (f) => `${f.banco} · ${E.CARAS[f.cara]} / ${E.PISTAS[f.pista]}`;
  function tabla() {
    $('#tb').innerHTML = filas.length ? filas.map((f, i) => {
      const k = f.tipo === 'cinetico';
      return `<tr><td>${i + 1}</td><td>${k ? 'desliza' : f.orient === 'punta' ? 'θ (de pie)' : f.orient === 'canto' ? 'θ (canto)' : 'θ crítico'}</td><td>${etiqueta(f)}</td><td>+${f.masa}</td><td>${num(f.th, 1)}</td>` +
        `<td>${k ? f.d : ''}</td><td>${k ? num(f.dt1 * 1000, 1) : ''}</td><td>${k ? num(f.dt2 * 1000, 1) : ''}</td>` +
        `<td>${k ? `<input data-i="${i}" inputmode="decimal" aria-label="Aceleración calculada, fila ${i + 1}" value="${String(f.a).replace(/[^0-9.,-]/g, '')}">` : ''}</td>` +
        `<td><button type="button" data-q="${i}" aria-label="Quitar fila ${i + 1}">✕</button></td></tr>`;
    }).join('') : '<tr><td class="vacio" colspan="10">Aún no hay datos. Use «Anotar ángulo» o «Anotar tiempos».</td></tr>';
    grafica();
  }
  $('#tb').addEventListener('change', (e) => { const i = e.target.dataset.i; if (i != null) { filas[i].a = e.target.value.trim(); guardar(); grafica(); } });
  $('#tb').addEventListener('click', (e) => { const i = e.target.dataset.q; if (i != null) { filas.splice(+i, 1); guardar(); tabla(); } });
  let armado = 0;
  $('#b-borrar').onclick = (e) => {   // confirmación en la página: dos toques
    if (!filas.length) return;
    if (Date.now() - armado < 3000) { filas = []; guardar(); tabla(); armado = 0; e.target.textContent = 'Borrar todo'; return; }
    armado = Date.now(); e.target.textContent = '¿Seguro? Toque otra vez'; setTimeout(() => { e.target.textContent = 'Borrar todo'; }, 3000);
  };
  $('#b-csv').onclick = () => {
    const txt = 'n;tipo;banco;lamina;cara;apoyo;masa_g;theta_deg;d_cm;dt1_ms;dt2_ms;t12_ms;a_m_s2;manivela;cero\n' + filas.map((f, i) =>
      [i + 1, f.tipo, f.banco, E.PISTAS[f.pista], E.CARAS[f.cara], f.orient, f.masa, num(f.th, 1), f.d || '', f.dt1 ? num(f.dt1 * 1000, 1) : '', f.dt2 ? num(f.dt2 * 1000, 1) : '', f.t12 ? num(f.t12 * 1000, 1) : '', f.a || '', f.manivela || '', f.cero ? 'sí' : 'no'].join(';')).join('\n');
    const alt = () => { const a = document.createElement('textarea'); a.value = txt; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); toast(ok ? 'Datos copiados.' : 'No se pudo copiar.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast('Datos copiados. Péguelos en una hoja de cálculo.'), alt); else alt();
  };

  /* ───── gráfica a/(g cos θ) contra tan θ, con las a que calculó el estudiante ───── */
  function puntos() {
    return filas.filter((f) => f.tipo === 'cinetico' && f.banco === S.b.n && f.pista === S.pista && f.cara === S.cara && isFinite(leer(f.a)))
      .map((f) => [Math.tan(E.rad(f.th)), leer(f.a) / (C.g * Math.cos(E.rad(f.th)))]);
  }
  function grafica() {
    const cv = $('#graf'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'), cs = getComputedStyle(document.documentElement), col = (n) => cs.getPropertyValue(n).trim();
    g.scale(dpr, dpr); g.font = '500 11px "IBM Plex Mono", monospace'; g.fillStyle = col('--mute');
    g.fillText('a / (g cos θ)  contra  tan θ', 10, 15);
    const p = puntos();
    if (!p.length) { g.fillText('Escriba sus aceleraciones en el cuaderno', 10, H / 2); g.fillText('(se grafica la pareja montada).', 10, H / 2 + 16); return; }
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    const x0 = Math.min(...xs) - 0.05, x1 = Math.max(...xs) + 0.05, y0 = Math.min(0, ...ys), y1 = Math.max(...ys) + 0.05;
    const px = (x) => 40 + (x - x0) / (x1 - x0) * (W - 52), py = (y) => H - 22 - (y - y0) / (y1 - y0) * (H - 66);
    g.strokeStyle = col('--grid'); g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const x = x0 + (x1 - x0) * i / 4, y = y0 + (y1 - y0) * i / 4;
      g.beginPath(); g.moveTo(px(x), py(y0)); g.lineTo(px(x), py(y1)); g.moveTo(px(x0), py(y)); g.lineTo(px(x1), py(y)); g.stroke();
      g.fillText(num(x, 2), px(x) - 12, H - 8); g.fillText(num(y, 2), 6, py(y) + 4);
    }
    const r = E.recta(p);
    if (r) {
      g.strokeStyle = col('--accent'); g.lineWidth = 2; g.beginPath(); g.moveTo(px(x0), py(r.m * x0 + r.b)); g.lineTo(px(x1), py(r.m * x1 + r.b)); g.stroke();
      g.fillStyle = col('--ink'); g.fillText(`pendiente ${num(r.m, 2)} · corte ${num(r.b, 3)}`, 10, 31);
    }
    g.fillStyle = col('--accent2'); for (const [x, y] of p) { g.beginPath(); g.arc(px(x), py(y), 4, 0, 7); g.fill(); }
  }
  for (const s of ['#s-pista', '#s-cara', '#s-banco']) $(s).addEventListener('change', grafica);

  /* ───── revisión y docente ───── */
  $('#b-revisar').onclick = () => {
    const s = leer($('#i-mus').value), k = leer($('#i-muk').value);
    const r = E.revisar(S, s, k, filas);
    $('#revision').innerHTML = r.length ? r.map((o) => `<p class="${o.ok ? 'ok' : ''}">${o.txt}</p>`).join('') : '<p>Escriba μs o μk.</p>';
  };
  function docente() {
    if ($('#i-clave').value !== CLAVE) { $('#docente').innerHTML = ''; return; }
    let h = `<table class="tabla"><thead><tr><th>Banco ${S.b.n}</th><th>μs</th><th>μk</th></tr></thead><tbody>`;
    for (const p in E.PISTAS) for (const c in E.CARAS) { const r = E.referencia(S.b, p, c); h += `<tr><td>${E.CARAS[c]} / ${E.PISTAS[p]}</td><td>${num(r.mus, 3)}</td><td>${num(r.muk, 3)}</td></tr>`; }
    $('#docente').innerHTML = h + `</tbody></table><p class="nota">Error de cero del inclinómetro: ${num(S.b.offset, 1)}°</p>`;
  }
  $('#i-clave').addEventListener('input', docente);

  /* ───── sonido: ruido filtrado cuyo volumen sigue la velocidad ───── */
  let audio = null;
  $('#tg-snd').addEventListener('change', (e) => {
    if (!e.target.checked || audio) { if (audio) audio.gain.gain.value = 0; return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = new AC(), buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(f).connect(gain).connect(ctx.destination); src.start(); audio = { ctx, gain, f };
  });

  /* ───── bucle ───── */
  const NOMBRE = { sujeto: 'Bloque sujeto', quieto: 'Libre y en reposo', desliza: 'Deslizando', tope: 'Llegó al tope', volcado: '¡El bloque se volcó!' };
  let antes = null, resto = 0, fuerzas = false;
  $('#tg-f').addEventListener('change', (e) => { fuerzas = e.target.checked; });
  const ms = (v) => v == null ? '—' : num(v * 1000, 1);
  function avanza(dt) {
    resto += dt;
    while (resto >= C.dt) { if (S.dir) manivelaUsada = S.vel; E.paso(S, C.dt); resto -= C.dt; }
  }
  function pinta(dt) {
    const c = E.cronometro(S);
    $('#r-th').textContent = num(E.inclinometro(S), 1); $('#r-1').textContent = ms(c.dt1); $('#r-2').textContent = ms(c.dt2); $('#r-12').textContent = ms(c.t12);
    const est = $('#estado'), txt = NOMBRE[S.estado] + (S.dir ? (S.dir > 0 ? ' · subiendo' : ' · bajando') : '');
    if (est.textContent !== txt) { est.textContent = txt; est.dataset.e = S.estado === 'desliza' ? 'corre' : S.estado === 'volcado' || S.estado === 'tope' ? 'fin' : 'listo'; }
    const bs = $('#b-soltar'), t = S.estado === 'sujeto' ? 'Soltar' : S.estado === 'quieto' || S.estado === 'desliza' ? 'Sujetar' : 'Recolocar';
    if (bs.textContent !== t) bs.textContent = t;
    $('#b-subir').setAttribute('aria-pressed', S.dir > 0); $('#b-bajar').setAttribute('aria-pressed', S.dir < 0);
    if (audio && $('#tg-snd').checked) { audio.gain.gain.value = S.estado === 'desliza' ? Math.min(0.25, S.v * 0.18) : 0; audio.f.frequency.value = S.pista === 'lija' ? 2200 : S.pista === 'aluminio' ? 1300 : 800; }
    if (escena) escena.render(S, { fuerzas }, dt);
  }
  function cuadro(t) {
    const dt = antes == null ? 0 : Math.min(0.05, (t - antes) / 1000); antes = t;
    avanza(dt); pinta(dt); requestAnimationFrame(cuadro);
  }
  masa(); pintaPos(); tabla();
  if (escena) new ResizeObserver(() => escena.redim()).observe($('#gl'));
  new ResizeObserver(grafica).observe($('#graf'));
  requestAnimationFrame(cuadro);
  window.__roz = { E, S, avanzar: (T) => { avanza(T); pinta(0.05); }, escena };
})();
