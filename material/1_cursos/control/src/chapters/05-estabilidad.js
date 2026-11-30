/* Capítulo 5 — Estabilidad y criterio de Routh–Hurwitz */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd;
  const cstr = (z, d = 2) => EM.fix(z[0], d) + (Math.abs(z[1]) > 1e-9 ? (z[1] > 0 ? ' + ' : ' − ') + EM.fix(Math.abs(z[1]), d) + 'j' : '');

  /* Dibuja una tabla de Routh en el lienzo (x0, y0, ancho w) y devuelve la altura usada */
  function drawRouth(ctx, R, x0, y0, w, n) {
    const rows = R.table, cols = rows[0].length, rh = 22, cw = (w - 46) / Math.max(cols, 2);
    EM.text(ctx, 'Tabla de Routh', x0, y0 + 2, { size: 12, color: '--ink-2', weight: 650 });
    rows.forEach((r, i) => {
      const y = y0 + 22 + i * rh, col0 = r[0];
      EM.text(ctx, 's' + EM.sup(n - i), x0 + 8, y + 4, { size: 12.5, mono: true, color: '--ink-3' });
      r.forEach((v, j) => {
        const txt = Math.abs(v) < 1e-12 ? '0' : Math.abs(v) < 1e-6 ? 'ε' : Math.abs(v) > 1e6 ? (v > 0 ? '+∞' : '−∞') : EM.fix(v, Math.abs(v) >= 100 ? 0 : 2);
        EM.text(ctx, txt, x0 + 46 + (j + 0.5) * cw, y + 4, { size: 13, mono: true, align: 'center', color: j === 0 ? (v < -1e-12 ? '--pos' : '--ink') : '--ink-2', weight: j === 0 ? 700 : 400 });
      });
    });
    ctx.save(); ctx.strokeStyle = EM.col('--rule-strong'); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0 + 40, y0 + 22 - 10); ctx.lineTo(x0 + 40, y0 + 22 + rows.length * rh - 10); ctx.stroke(); ctx.restore();
    return 22 + rows.length * rh;
  }
  function rootsPlot(ctx, x, y, w, h, roots, o = {}) {
    const m = Math.max(2, ...roots.map((r) => Math.hypot(r[0], r[1]))) * 1.25;
    const pl = new EM.Plot(ctx, { x, y, w, h, xmin: -m, xmax: m, ymin: -m, ymax: m, xlabel: 'Re s', ylabel: 'Im s', ml: 44, mr: 6, mt: 6 });
    cd.splane(pl, {});
    for (const r of roots) cd.pole(pl, r);
    return pl;
  }

  /* 5.1 Routh para un polinomio de cuarto grado */
  EM.defineSim('routh', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.slider('a3', { label: 'Coeficiente de s³', min: -2, max: 8, step: 0.1, value: 2, fmt: (v) => v.toFixed(1) });
    sim.slider('a2', { label: 'Coeficiente de s²', min: -2, max: 12, step: 0.1, value: 3, fmt: (v) => v.toFixed(1) });
    sim.slider('a1', { label: 'Coeficiente de s', min: -4, max: 12, step: 0.1, value: 4, fmt: (v) => v.toFixed(1) });
    sim.slider('a0', { label: 'Término independiente', min: -2, max: 12, step: 0.1, value: 5, fmt: (v) => v.toFixed(1) });
    sim.out('p', 'Polinomio característico', { hl: true });
    sim.out('r', 'Cambios de signo en la primera columna → raíces con parte real positiva');
    sim.out('roots', 'Raíces calculadas (comprobación)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h;
      const P = [1, p.a3, p.a2, p.a1, p.a0], R = ct.routh(P), rts = poly.roots(P), rhp = rts.filter((r) => r[0] > 1e-9).length;
      EM.draw.clear(cv);
      drawRouth(ctx, R, 14, 10, W * 0.46, 4);
      rootsPlot(ctx, W * 0.5, 0, W * 0.5, H, rts);
      const first = R.first.map((v) => EM.fix(v, 2)).join(' , ');
      sim.set('p', 's⁴ + ' + EM.fix(p.a3, 1) + ' s³ + ' + EM.fix(p.a2, 1) + ' s² + ' + EM.fix(p.a1, 1) + ' s + ' + EM.fix(p.a0, 1));
      sim.set('r', R.changes + ' (primera columna: ' + first + ')' + (R.imag ? ' · fila de ceros: hay raíces simétricas respecto al origen' : ''));
      sim.set('roots', rts.map((r) => cstr(r)).join(' ; ') + ' → ' + rhp + ' en el semiplano derecho');
    });
  });

  /* 5.2 Rango de ganancia estable */
  EM.defineSim('rango-k', function (sim) {
    const cv = sim.canvas({ aspect: 2.1 });
    sim.slider('K', { label: 'Ganancia K del lazo con realimentación unitaria de K/(s(s+2)(s+4))', min: 0.5, max: 90, step: 0.5, value: 20, fmt: (v) => v.toFixed(1) });
    sim.out('ch', 'Ecuación característica s³ + 6s² + 8s + K = 0', { hl: true });
    sim.out('rg', 'Criterio de Routh: s¹ → (48 − K)/6 y s⁰ → K');
    sim.out('pl', 'Polos del lazo cerrado');
    sim.out('st', 'Estado');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, K = p.K;
      const G = ct.tf([K], [1, 6, 8, 0]), T = ct.feedback(G), rts = ct.poles(T);
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.45, h: H, xmin: -7, xmax: 3, ymin: -6, ymax: 6, xlabel: 'Re s', ylabel: 'Im s', ml: 44, mr: 6 });
      cd.splane(pl, {});
      const loc = ct.rlocus(ct.tf([1], [1, 6, 8, 0]), { Kmax: 120, extent: 3 });
      loc.br.forEach((b, i) => pl.xy(b.map((q) => q[0]), b.map((q) => q[1]), { color: ['--c1', '--c3', '--c4'][i % 3], width: 1.4, alpha: 0.55 }));
      for (const r of [[0, 0], [-2, 0], [-4, 0]]) cd.pole(pl, r, { color: '--ink-3', r: 4 });
      for (const r of rts) cd.pole(pl, r, { color: K < 48 ? '--c3' : K === 48 ? '--c4' : '--c2' });
      pl.dot(0, Math.sqrt(8), { color: '--c4', r: 3.5, label: 'K = 48', dx: 6 }); pl.dot(0, -Math.sqrt(8), { color: '--c4', r: 3.5 });
      const t = ss.stepTF(T, 14, 700), s = ct.stepInfo(t.t, t.y, 1);
      const mx = Math.min(8, Math.max(1.3, ...t.y)) * 1.05;
      const pt = new EM.Plot(ctx, { x: W * 0.47, y: 0, w: W * 0.53, h: H, xmin: 0, xmax: 14, ymin: Math.min(0, ...t.y) * 1.1 - 0.02, ymax: mx, xlabel: 't (s)', ylabel: 'y(t), referencia = 1', ml: 50, mr: 6 });
      pt.frame(); pt.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 }); pt.xy(t.t, t.y, { color: '--c1', width: 2.6 });
      sim.set('ch', 's³ + 6s² + 8s + ' + EM.fix(K, 1) + ' = 0');
      sim.set('rg', 'estable si 0 < K < 48 (K = ' + EM.fix(K, 1) + ': ' + EM.fix((48 - K) / 6, 2) + ')');
      sim.set('pl', rts.map((r) => cstr(r)).join(' ; '));
      sim.set('st', K < 47.99 ? 'estable' + (isFinite(s.overshoot) ? ' (sobreimpulso ' + EM.fix(s.overshoot, 0) + ' %)' : '') : K > 48.01 ? 'inestable: oscilación creciente' : 'marginal: oscilación sostenida de ω = √8 = 2.83 rad/s');
    });
  });

  /* 5.3 Casos especiales del criterio */
  EM.defineSim('routh-especial', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.seg('ex', { label: 'Caso', options: [['eps', 'Cero en la primera columna'], ['aux', 'Fila de ceros'], ['mar', 'Marginal']], value: 'aux' });
    sim.out('p', 'Polinomio', { hl: true });
    sim.out('r', 'Lectura de la tabla');
    sim.out('roots', 'Raíces exactas');
    const CASES = {
      eps: { P: [1, 1, 2, 2, 3], note: 'Aparece un cero en la primera columna: se reemplaza por ε > 0 y se hace ε → 0. Dos cambios de signo: dos raíces inestables.' },
      aux: { P: [1, 2, 24, 48, -25, -50], note: 'La fila de s³ es de ceros: se forma el polinomio auxiliar con la fila anterior, A(s) = 2s⁴ + 48s² − 50, y su derivada reemplaza la fila. Hay un cambio de signo: una raíz real positiva; el auxiliar tiene las raíces ±1 y ±5j.' },
      mar: { P: [1, 2, 1, 2], note: 'Una fila de ceros en s¹ indica raíces simétricas; el polinomio auxiliar 2s² + 2 da s = ±j: el sistema es marginalmente estable (oscila).' }
    };
    sim.onDraw(() => {
      const c = CASES[sim.p.ex], ctx = cv.ctx, W = cv.w, H = cv.h, P = c.P, n = P.length - 1, R = ct.routh(P), rts = poly.roots(P);
      EM.draw.clear(cv);
      const hh = drawRouth(ctx, R, 14, 10, W * 0.46, n);
      /* nota */
      const words = c.note.split(' '); let line = '', y = 10 + hh + 10;
      for (const w of words) { if ((line + ' ' + w).length > 54) { EM.text(ctx, line, 14, y, { size: 12, color: '--ink-2' }); y += 16; line = w; } else line = line ? line + ' ' + w : w; }
      EM.text(ctx, line, 14, y, { size: 12, color: '--ink-2' });
      rootsPlot(ctx, W * 0.5, 0, W * 0.5, H, rts);
      const nm = P.map((a, i) => { const e = n - i; return (i && a >= 0 ? ' + ' : i ? ' − ' : '') + (i ? Math.abs(a) : a) + (e > 1 ? 's' + EM.sup(e) : e === 1 ? 's' : ''); }).join('');
      sim.set('p', nm);
      sim.set('r', 'cambios de signo = ' + R.changes + (R.special.some((s) => s.epsilon) ? ' (con ε)' : '') + (R.imag ? ' · fila de ceros' : ''));
      sim.set('roots', rts.map((r) => cstr(r)).join(' ; '));
    });
  });

  /* 5.4 Estabilidad relativa: desplazar el eje imaginario */
  EM.defineSim('relativa', function (sim) {
    const cv = sim.canvas({ aspect: 2.1 });
    sim.slider('K', { label: 'Ganancia K en s³ + 6s² + 8s + K', min: 2, max: 40, step: 0.5, value: 10, fmt: (v) => v.toFixed(1) });
    sim.slider('a', { label: 'Margen de decaimiento exigido α (todas las raíces con Re < −α)', min: 0, max: 1.5, step: 0.05, value: 0.4, fmt: (v) => v.toFixed(2) });
    sim.out('sh', 'Polinomio desplazado P(z − α)', { hl: true });
    sim.out('rh', 'Routh sobre P(z − α): cambios de signo');
    sim.out('real', 'Verificación: la raíz más lenta tiene Re s =');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, a = p.a;
      const P = [1, 6, 8, p.K];
      /* P(z − a) por expansión */
      const sh = [0]; let acc = [1]; const base = [1, -a];
      let out = [0];
      P.slice().reverse().forEach((c, k) => { out = poly.add(out, poly.scale(poly.pow(base, k), c)); });
      const R = ct.routh(out), rts = poly.roots(P), slow = Math.max(...rts.map((r) => r[0]));
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.5, h: H, xmin: -7, xmax: 2, ymin: -5, ymax: 5, xlabel: 'Re s', ylabel: 'Im s', ml: 44, mr: 6 });
      cd.splane(pl, {});
      pl.vline(-a, { color: '--c3', dash: [5, 4], label: '−α' });
      ctx.save(); ctx.fillStyle = EM.alpha('--c3', 0.1); ctx.fillRect(pl.ix, pl.iy, pl.X(-a) - pl.ix, pl.ih); ctx.restore();
      for (const r of rts) cd.pole(pl, r, { color: r[0] < -a ? '--c3' : '--c2' });
      drawRouth(ctx, R, W * 0.52, 8, W * 0.46, 3);
      sim.set('sh', out.map((c, i) => EM.fix(c, 2) + (i < 3 ? ' z' + (3 - i > 1 ? EM.sup(3 - i) : '') : '')).join(' + ').replace(/\+ -/g, '− '));
      sim.set('rh', R.changes + (R.changes === 0 && !R.imag ? ' → todas las raíces cumplen Re s < −α' : ' → alguna raíz está a la derecha de −α'));
      sim.set('real', EM.fix(slow, 3) + (slow < -a ? ' < ' : ' ≥ ') + EM.fix(-a, 2));
    });
  });
})();
