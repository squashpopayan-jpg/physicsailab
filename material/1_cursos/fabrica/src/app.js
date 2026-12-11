/* Interfaz: rutas, panel del paso, chapa de avance, escala y catálogo */
(function () {
  'use strict';
  const D = window.DATOS, { PASOS, ELEM, ALIAS, n } = D, P = (D.P = { ...D.P0 }), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const LIN = { inicio: [D.INICIO], bola: PASOS.bola, raqueta: PASOS.raqueta }, NOM = { bola: 'bola', raqueta: 'raqueta' }, calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lin = '', i = 0, corre = false, seguido = false, fin = 0, resAnt = '';
  const paso = () => LIN[lin][i], nota = () => { const q = paso().nota; return typeof q === 'function' ? q(P) : q || ''; };

  const junta = (h) => h.replace(/(\d) (?=(?:%|°C|[nµmck]?m[²³]?|k?g|k?N|[GM]?Pa|bar|min|k?Hz|t|s|psi)(?![a-záéíóúñ]))/g, '$1\u00a0');   // la cifra no se separa de su unidad

  /* ───────── escena ───────── El texto sale primero, con esta escena vacía; el 3D tarda más y se prepara enseguida, en arranca(). */
  let E = { piezas: {}, p: 0, montar() {}, avance(p) { this.p = p; }, resalta() {}, centrar() {}, acercar() {}, tema() {} };
  function tema() {
    const r = document.documentElement.dataset.theme, os = r ? r === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    E.tema(os ? { oscuro: true, pared1: '#2b2e33', pared2: '#17191c', linea: '#8f1526', cielo: ['#46525a', '#1c2327'], piso: '#8b7c6b', exp: 0.9 } : { pared1: '#fbfbf8', pared2: '#e6e7e1', linea: '#c8102e', cielo: ['#e3eaec', '#a7b7bf'], piso: '#ffffff', exp: 1.02 });
  }
  new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema);

  function monta(conserva) { const s = paso(); if (s.esc.preparar) s.esc.preparar(P); E.montar(s.esc, P, conserva); $$('#nota, .nota').forEach((q) => { q.textContent = nota(); }); escala(); }
  function avanza(dt) {
    const s = paso(); if (s.quieto) { if (seguido && (fin += dt) > 9) siguiente(); return; }
    if (corre) { const p = Math.min(1, E.p + dt / s.dur); E.p = p; pinta(); if (p >= 1) { corre = false; fin = 0; botones(); } } else if (seguido && E.p >= 1 && (fin += dt) > 2.2) siguiente();
  }
  const ultimo = () => lin === 'raqueta' && i + 1 >= LIN.raqueta.length;
  function siguiente() { fin = 0; if (ultimo()) { seguido = false; botones(); } else location.hash = lin === 'inicio' ? 'bola-1' : i + 1 < LIN[lin].length ? `${lin}-${i + 2}` : 'raqueta-1'; }
  function pinta() { const s = paso(); $('#avance').value = Math.round(E.p * 1000); $('#reloj').textContent = s.reloj ? s.reloj(E.p, P) : s.t; $('#avance').setAttribute('aria-valuetext', $('#reloj').textContent); resultados(); }
  function botones() {
    const fi = !corre && !paso().quieto && E.p >= 1, anda = corre || (paso().quieto && E.jugando); $('#icono').setAttribute('d', fi ? 'M12 5V1.5L6.5 6.5 12 11V7.4a5.6 5.6 0 1 1-5.6 5.6H4a8 8 0 1 0 8-8z' : anda ? 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z' : 'M8 4.6v14.8L19.4 12z'); $('#toca').setAttribute('aria-label', fi ? 'Repetir' : anda ? 'Pausar' : 'Reproducir');
    $('#ant').disabled = i === 0; $('#sig').disabled = ultimo(); $('#seguido').setAttribute('aria-pressed', seguido);
  }
  function toca(v) { const s = paso(), on = v === undefined ? !(corre || (s.quieto && E.jugando)) : v; if (on && !s.quieto && E.p >= 1) E.avance(0); corre = on && !s.quieto; E.jugando = on; fin = 0; if (!on) seguido = false; botones(); pinta(); }

  /* ───────── controles ───────── */
  const val = (c) => n(P[c.k], c.d || 0) + (c.u ? ' ' + c.u : '');
  const control = (c) => c.op ? `<fieldset class="ctl op" data-k="${c.k}"><legend>${c.n}</legend><div>${c.op.map(([v, t, col]) => `<label><input type="radio" name="${c.k}" value="${v}"${P[c.k] === v ? ' checked' : ''}><span>${col ? `<i style="background:${col}"></i>` : ''}${t}</span></label>`).join('')}</div></fieldset>`
    : c.a !== undefined ? `<label class="ctl ran" data-k="${c.k}"><span>${c.n}</span><output>${val(c)}</output><input type="range" name="${c.k}" min="${c.de}" max="${c.a}" step="${c.paso}" value="${P[c.k]}"></label>` : `<label class="ctl si" data-k="${c.k}"><input type="checkbox" name="${c.k}"${P[c.k] ? ' checked' : ''}><span>${c.n}</span></label>`;
  function fijar(k, v) {
    const c = (paso().ctl || []).find((x) => x.k === k); P[k] = c && c.a !== undefined ? +v : v; seguido = false;
    (paso().ctl || []).forEach((x) => { const q = $(`.ctl[data-k="${x.k}"]`); if (!q) return; q.hidden = !!x.si && !x.si(P); if (x.op) $$('input', q).forEach((r) => { r.checked = r.value === P[x.k]; }); else if (x.a !== undefined) { $('output', q).textContent = val(x); $('input', q).value = P[x.k]; } else $('input', q).checked = P[x.k]; });
    $$('#panel [data-set]').forEach((b) => { const [a, w] = b.dataset.set.split('='); b.setAttribute('aria-pressed', String(P[a]) === w); });
    const r = paso().esc.rehacer; if (r && r.includes(k)) {   // en el acto: la escena vieja no debe dibujarse con el valor nuevo
      monta(!paso().esc.preparar || !['ensayo', 'miles', 'vistaPre', 'vistaCuerda'].includes(k)); if (!paso().quieto && E.p >= 1 && ['ensayo', 'polimero', 'puente', 'fibra', 'vistaPre', 'vistaCuerda'].includes(k)) toca(true);
    } else E.avance(E.p); pinta(); botones();
  }
  function resultados() {
    const s = paso(), q = $('#res'); if (!q || !s.res) return; const h = s.res(P, E.p).map(([a, b, cl, nota]) => `<div${cl ? ` class="${cl}"` : ''}><dt>${a}</dt><dd${String(b).length > 24 ? ' class="largo"' : ''}>${b}</dd>${nota ? `<small>${nota}</small>` : ''}</div>`).join(''); if (h !== resAnt) q.innerHTML = junta(resAnt = h);
  }

  /* ───────── panel del paso ───────── */
  const tipos = (id, botonera) => `<ul class="tipos">${ELEM[id][2].map(([a, b, set]) => { const k = set && set.split('=')[0]; return `<li>${set && botonera(k) ? `<button data-set="${set}" aria-pressed="${String(P[k]) === set.split('=')[1]}">${a}</button>` : `<b>${a}.</b> `}${b}</li>`; }).join('')}</ul>`;
  const elementos = () => { const s = paso(); return [...new Set([...(s.el || []), ...Object.keys(E.piezas).map((x) => ALIAS[x] || x)])].filter((x) => ELEM[x]); };
  const indice = (l) => `<ol class="indice">${LIN[l].map((s, k) => `<li><a href="#${l}-${k + 1}"${l === lin && k === i ? ' aria-current="step"' : ''}>${s.t}</a></li>`).join('')}</ol>`;
  function panel() {
    const s = paso(), el = elementos(), tiene = (k) => (s.ctl || []).some((c) => c.k === k); resAnt = '';
    $('#panel').innerHTML = junta((lin === 'inicio' ? '' : `<p class="donde">Paso ${i + 1} de ${LIN[lin].length}. ${s.et}</p>`) + `<h2>${s.t}</h2>${s.txt}<p class="nota">${nota()}</p>` +
      (s.ctl || s.res ? `<div class="mesa">${(s.ctl || []).map(control).join('')}${s.res ? '<dl id="res"></dl>' : ''}${s.pie ? `<p class="pie">${s.pie}</p>` : ''}</div>` : '') +
      (el.length ? `<h3>Piezas y tipos</h3>${el.map((id) => `<details class="el" data-id="${id}"><summary>${ELEM[id][0]}<small>${ELEM[id][2].length} tipos</small></summary><p>${ELEM[id][1]}</p>${tipos(id, tiene)}</details>`).join('')}` : '') +
      (lin === 'inicio' ? D.CREDITO : `<h3>Todos los pasos de la ${NOM[lin]}</h3>${indice(lin)}`));
    (s.ctl || []).forEach((c) => { if (c.si && !c.si(P)) $(`.ctl[data-k="${c.k}"]`).hidden = true; }); $('#panel').scrollTop = 0;
  }
  function elegir(id) {
    if (id && id.includes('=')) return fijar(...id.split('=')); const el = id && (ALIAS[id] || id); let abierto = null;
    $$('#panel .el').forEach((d) => { d.open = d.dataset.id === el; if (d.open) abierto = d; }); E.resalta(id ? [id] : null);
    if (abierto) { const pa = $('#panel'), alto = pa.scrollHeight > pa.clientHeight + 4 && getComputedStyle(pa).overflowY === 'auto'; if (alto) pa.scrollTo({ top: abierto.offsetTop - pa.offsetTop - 12, behavior: calma ? 'auto' : 'smooth' }); else { const y = abierto.getBoundingClientRect().top + scrollY - $('.escena').offsetHeight - 10; scrollTo({ top: y, behavior: calma ? 'auto' : 'smooth' }); } }
  }
  $('#panel').addEventListener('input', (e) => { const t = e.target; if (t.name) fijar(t.name, t.type === 'checkbox' ? t.checked : t.value); });
  $('#panel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-set]'); if (b) return fijar(...b.dataset.set.split('='));
    const s = e.target.closest('summary'); if (!s) return; const d = s.parentNode, id = d.dataset.id, abre = !d.open; $$('#panel .el').forEach((q) => { if (q !== d) q.open = false; }); E.resalta(abre ? Object.keys(E.piezas).filter((k) => k === id || ALIAS[k] === id) : null);
  });

  /* ───────── chapa, escala y vista ───────── */
  const cuanto = (m) => m < 1e-6 ? n(m * 1e9, m < 1e-8 ? 1 : 0) + ' nm' : m < 1e-3 ? n(m * 1e6, m < 1e-5 ? 0 : 0) + ' µm' : m < 1e-2 ? n(m * 1e3, 1) + ' mm' : m < 1 ? n(m * 100, m < 0.1 ? 1 : 0).replace(/,0$/, '') + ' cm' : n(m, m % 1 ? 1 : 0) + ' m';
  $('#escala').innerHTML = Array.from({ length: 11 }, (_, k) => `<i data-e="${k}"></i>`).join('') + [[0, '0,1 nm'], [1, '1 nm'], [4, '1 µm'], [7, '1 mm'], [8, '1 cm'], [10, '1 m']].map(([k, t]) => `<span data-e="${k}">${t}</span>`).join('') + '<b></b>';
  const lugar = (q, e) => { const f = 5 + 90 * e / 10; if (innerWidth < 900) { q.style.left = f + '%'; q.style.top = ''; } else { q.style.top = (100 - f) + '%'; q.style.left = ''; } };
  const escala = () => { const s = paso().mide, m = typeof s === 'function' ? s(P) : s, b = $('#escala b'); $$('#escala [data-e]').forEach((q) => lugar(q, +q.dataset.e)); b.textContent = cuanto(m); b.title = 'Tamaño de lo que se ve'; lugar(b, Math.log10(m) + 10); $$('#escala span').forEach((q) => { q.style.visibility = Math.abs(+q.dataset.e - Math.log10(m) - 10) < (innerWidth < 900 ? 1.3 : 0.5) ? 'hidden' : ''; }); };
  addEventListener('resize', () => { if (lin && lin !== 'catalogo') escala(); });
  function chapa() { $('#chapa').classList.toggle('quieto', !!paso().quieto); $('#puntos').innerHTML = lin === 'inicio' ? '' : LIN[lin].map((s, k) => `<a href="#${lin}-${k + 1}" class="${k < i ? 'hecho' : k === i ? 'aqui' : ''}"${k === i ? ' aria-current="step"' : ''} aria-label="Paso ${k + 1}: ${s.t}" data-n="${s.t}"></a>`).join(''); const a = $('#puntos .aqui'), c = $('#puntos'); if (a) c.scrollLeft = a.offsetLeft - c.offsetLeft - c.clientWidth / 2 + 20; }
  $('#ant').onclick = () => { location.hash = `${lin}-${i}`; }; $('#sig').onclick = siguiente; $('#toca').onclick = () => toca(); $('#seguido').onclick = () => { seguido = !seguido; if (seguido && lin === 'inicio') return siguiente(); if (seguido && !corre) toca(true); botones(); };
  $('#avance').addEventListener('input', (e) => { corre = false; seguido = false; E.jugando = false; E.avance(e.target.value / 1000); pinta(); botones(); });
  $('#verRot').onclick = (e) => { const v = $('#rotulos').classList.toggle('no'); e.target.setAttribute('aria-pressed', !v); }; $('#centro').onclick = () => E.centrar(); $('#mas').onclick = () => E.acercar(0.8); $('#menos').onclick = () => E.acercar(1.25);
  addEventListener('keydown', (e) => { if (lin === 'catalogo' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea')) return; if (e.key === 'ArrowRight' && !$('#sig').disabled) siguiente(); else if (e.key === 'ArrowLeft' && !$('#ant').disabled) $('#ant').click(); else if (e.key === ' ' && !e.target.closest('button, a, summary')) { e.preventDefault(); toca(); } });

  /* ───────── catálogo ───────── */
  function catalogo() {
    const c = $('#catalogo'); if (c.firstChild) return; const vistos = new Set(); let tot = 0, cuenta = 0, h = '';
    for (const l of ['bola', 'raqueta']) { const G = new Map(); LIN[l].forEach((s, k) => (s.el || []).forEach((id) => { if (vistos.has(id) || !ELEM[id]) return; vistos.add(id); tot++; cuenta += ELEM[id][2].length; if (!G.has(s.et)) G.set(s.et, []); G.get(s.et).push([id, k]); }));
      for (const [et, L] of G) h += `<section class="grupo" data-l="${l}"><h3>${l === 'bola' ? 'Bola' : 'Raqueta'}: ${et.toLowerCase()}</h3><div class="fichas">${L.map(([id, k]) => `<article class="ficha"><h4>${ELEM[id][0]}</h4><p>${ELEM[id][1]}</p>${tipos(id, () => false)}<a href="#${l}-${k + 1}">Ver en «${LIN[l][k].t}»</a></article>`).join('')}</div></section>`; }
    c.innerHTML = junta(`<h2>Catálogo de piezas y tipos</h2><p class="lead">${tot} elementos y ${cuenta} tipos: materiales, piezas, máquinas y procesos, en el orden en que aparecen en la fábrica.</p><div class="busca"><label>Buscar<input type="search" id="q" placeholder="azufre, ojal, sarga, N330" autocomplete="off"></label><fieldset class="op"><div>${[['', 'Todo'], ['bola', 'Bola'], ['raqueta', 'Raqueta']].map(([v, t], k) => `<label><input type="radio" name="cl" value="${v}"${k ? '' : ' checked'}><span>${t}</span></label>`).join('')}</div></fieldset></div><p id="cuantos" aria-live="polite"></p>${h}${D.FUENTES}${D.CREDITO}`);
    const pl = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), f = $$('.ficha', c).map((q) => [q, pl(q.textContent)]);
    c.addEventListener('input', () => { const q = pl($('#q').value.trim()), l = $('input[name="cl"]:checked', c).value; let k = 0; f.forEach(([a, t]) => { const ok = t.includes(q) && (!l || a.closest('.grupo').dataset.l === l); a.hidden = !ok; k += ok; }); $$('.grupo', c).forEach((g) => { g.hidden = !$('.ficha:not([hidden])', g); }); $('#cuantos').textContent = q || l ? (k ? (k === 1 ? '1 elemento' : k + ' elementos') : 'Nada coincide. Prueba con otra palabra.') : ''; });
  }

  /* ───────── rutas ───────── */
  function ruta() {
    const m = /^#(bola|raqueta)-(\d+)$/.exec(location.hash), l = m ? m[1] : location.hash === '#catalogo' ? 'catalogo' : 'inicio'; const cambia = l !== lin;
    lin = l; i = m ? Math.min(LIN[l].length, Math.max(1, +m[2])) - 1 : 0; $$('.cab nav a').forEach((a) => { if (a.dataset.l === l) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('#taller').hidden = l === 'catalogo'; $('#catalogo').hidden = l !== 'catalogo'; document.body.dataset.l = l; if (l === 'catalogo') { E.jugando = false; catalogo(); $('#catalogo').scrollTop = 0; scrollTo(0, 0); return; }
    E.p = 0; monta(); panel(); chapa(); if (cambia || innerWidth < 900) scrollTo(0, 0); fin = 0; if (calma) { corre = E.jugando = false; } else { corre = !paso().quieto && lin !== 'inicio'; E.jugando = true; } pinta(); botones();
  }
  function arranca() {
    try { E = KIT.escenario($('#lienzo'), $('#rotulos'), { elegir, paso: avanza }); $('.sin3d').remove(); } catch (e) { console.error(e); $('.sin3d').textContent = 'Este navegador no pudo iniciar el 3D (WebGL). Los textos, los cálculos y el catálogo siguen funcionando.'; }
    D.E = E; tema(); if (lin !== 'catalogo') ruta();
  }
  D.elegir = elegir; D.fijar = fijar; addEventListener('hashchange', ruta); ruta(); requestAnimationFrame(() => setTimeout(arranca));
})();
