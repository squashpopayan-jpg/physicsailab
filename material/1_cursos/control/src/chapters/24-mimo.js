/* Capítulo 24 — Sistemas multivariables */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, la = EM.la, poly = EM.poly, cd = EM.cd;
  const WB = [[{ K: 12.8, T: 16.7, L: 1 }, { K: -18.9, T: 21, L: 3 }], [{ K: 6.6, T: 10.9, L: 7 }, { K: -19.4, T: 14.4, L: 3 }]];
  const WB0 = [[12.8, -18.9], [6.6, -19.4]];
  const rga = (g) => { const d = g[0][0] * g[1][1] - g[0][1] * g[1][0], l = (g[0][0] * g[1][1]) / d; return { l11: l, d }; };

  /* 24.1 Matriz de ganancias relativas */
  EM.defineSim('rga', function (sim) {
    const cv = sim.canvas({ aspect: 2.1 });
    sim.slider('g11', { label: 'g₁₁ (u₁ → y₁)', min: -30, max: 30, step: 0.1, value: 12.8, fmt: (v) => v.toFixed(1) });
    sim.slider('g12', { label: 'g₁₂ (u₂ → y₁)', min: -30, max: 30, step: 0.1, value: -18.9, fmt: (v) => v.toFixed(1) });
    sim.slider('g21', { label: 'g₂₁ (u₁ → y₂)', min: -30, max: 30, step: 0.1, value: 6.6, fmt: (v) => v.toFixed(1) });
    sim.slider('g22', { label: 'g₂₂ (u₂ → y₂)', min: -30, max: 30, step: 0.1, value: -19.4, fmt: (v) => v.toFixed(1) });
    sim.button('Wood–Berry', () => { sim.ctl.g11.set(12.8, true); sim.ctl.g12.set(-18.9, true); sim.ctl.g21.set(6.6, true); sim.ctl.g22.set(-19.4); }, { newRow: true });
    sim.button('Casi diagonal', () => { sim.ctl.g11.set(10, true); sim.ctl.g12.set(1, true); sim.ctl.g21.set(0.5, true); sim.ctl.g22.set(8); });
    sim.button('Mal emparejado', () => { sim.ctl.g11.set(2, true); sim.ctl.g12.set(10, true); sim.ctl.g21.set(9, true); sim.ctl.g22.set(1); });
    sim.out('R', 'Matriz de ganancias relativas Λ (RGA)', { hl: true });
    sim.out('c', 'Número de condición de G(0) · determinante');
    sim.out('v', 'Lectura');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, g = [[p.g11, p.g12], [p.g21, p.g22]], r = rga(g), L = isFinite(r.l11) ? r.l11 : 0;
      const R = [[L, 1 - L], [1 - L, L]], sv = la.svdvals(g);
      EM.draw.clear(cv);
      /* mapa de calor 2×2 */
      const cw = Math.min(W * 0.26, H * 0.4), x0 = W * 0.08, y0 = H * 0.18;
      EM.text(ctx, 'RGA', x0 + cw, y0 - 14, { size: 13, weight: 700, align: 'center' });
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const v = R[i][j], t = Math.max(-1, Math.min(1, (v - 1) / 1.5)), col = v >= 0 ? EM.mix('--surface-2', v > 1.6 ? '--c4' : '--c3', Math.min(1, Math.abs(v) * 0.7)) : EM.mix('--surface-2', '--c2', Math.min(1, Math.abs(v) * 0.9 + 0.3));
        ctx.fillStyle = col; ctx.fillRect(x0 + j * cw, y0 + i * cw, cw - 3, cw - 3);
        EM.text(ctx, EM.fix(v, 2), x0 + j * cw + cw / 2, y0 + i * cw + cw / 2, { size: 16, weight: 700, align: 'center', baseline: 'middle', mono: true });
        EM.text(ctx, 'u' + (j + 1) + ' → y' + (i + 1), x0 + j * cw + cw / 2, y0 + i * cw + cw - 10, { size: 10.5, align: 'center', color: '--ink-2' });
      }
      /* barras de valores singulares */
      const bx = W * 0.5, bw = W * 0.4, mx = Math.max(sv[0], 1);
      EM.text(ctx, 'Valores singulares de G(0)', bx, y0 - 14, { size: 13, weight: 700 });
      sv.forEach((s, i) => { ctx.fillStyle = EM.col(i ? '--c3' : '--c1'); ctx.fillRect(bx, y0 + i * 40, (s / mx) * bw, 26); EM.text(ctx, 'σ' + (i + 1) + ' = ' + EM.fix(s, 2), bx + 8, y0 + i * 40 + 13, { size: 12, baseline: 'middle', color: '--surface', weight: 600 }); });
      const cond = sv[1] > 1e-12 ? sv[0] / sv[1] : Infinity;
      sim.set('R', '[[' + EM.fix(R[0][0], 3) + ', ' + EM.fix(R[0][1], 3) + '], [' + EM.fix(R[1][0], 3) + ', ' + EM.fix(R[1][1], 3) + ']]  (λ₁₁ = g₁₁g₂₂/det G)');
      sim.set('c', (isFinite(cond) ? EM.fix(cond, 2) : '∞') + ' · ' + EM.fix(r.d, 2));
      sim.set('v', !isFinite(r.l11) ? 'G singular: no se puede controlar de forma independiente' : r.l11 < 0 ? 'λ₁₁ < 0: emparejar y₁–u₁ es inestable en algún orden de cierre; pruebe el otro emparejamiento' : Math.abs(r.l11 - 1) < 0.15 ? 'λ₁₁ ≈ 1: casi sin interacción; control descentralizado sin problema' : r.l11 > 1.5 ? 'λ₁₁ = ' + EM.fix(r.l11, 2) + ': al cerrar el otro lazo, la ganancia del lazo 1 se multiplica por ' + EM.fix(r.l11, 2) + ' (fuerte interacción); se puede desacoplar' : r.l11 < 0.5 ? 'λ₁₁ < 0.5: el otro lazo ayuda poco; considere el emparejamiento cruzado y₁–u₂' : 'interacción moderada');
    });
  });

  /* 24.2 Valores singulares de la columna Wood–Berry */
  EM.defineSim('sigma-mimo', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.check('delay', { label: 'Incluir los retardos de la columna (1, 3, 7 y 3 min)', value: true });
    sim.out('dc', 'En ω → 0: σ̄ · σ_ · número de condición', { hl: true });
    sim.out('pk', 'Pico de σ̄(G(jω)): ‖G‖∞ en la banda mostrada');
    sim.out('cr', 'Frecuencia donde σ̄ cruza 1 (ancho de banda MIMO aproximado)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, ws = ct.logspace(-3, 0.7, 300);
      const mat = (w) => { const Re = [[0, 0], [0, 0]], Im = [[0, 0], [0, 0]]; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const e = WB[i][j], f = ct.fr(ct.tf([e.K], [e.T, 1], p.delay ? e.L : 0), w); Re[i][j] = f[0]; Im[i][j] = f[1]; } return la.svdvalsC(Re, Im); };
      const sv = ws.map(mat), up = sv.map((s) => s[0]), lo = sv.map((s) => s[1]);
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: ws[0], xmax: ws[ws.length - 1], xlog: true, ymin: 1e-2, ymax: 60, ylog: true, xlabel: 'ω (rad/min)', ylabel: 'valores singulares de G(jω)', ml: 54 });
      pl.frame(); pl.hline(1, { color: '--ink-3', width: 1.2, dash: [4, 4], label: '1 (0 dB)' });
      pl.xy(ws, up, { color: '--c1', width: 2.6 }); pl.xy(ws, lo, { color: '--c3', width: 2.4 });
      pl.legend([{ label: 'σ̄ (máximo)', color: '--c1' }, { label: 'σ_ (mínimo)', color: '--c3' }], 'tr');
      let wc = NaN; for (let k = 1; k < ws.length; k++) if (up[k - 1] > 1 && up[k] <= 1) { wc = ws[k]; break; }
      sim.set('dc', EM.fix(up[0], 2) + ' · ' + EM.fix(lo[0], 2) + ' · ' + EM.fix(up[0] / lo[0], 2));
      sim.set('pk', EM.fix(Math.max(...up), 2) + ' (en ω = ' + EM.fix(ws[up.indexOf(Math.max(...up))], 4) + ')');
      sim.set('cr', isFinite(wc) ? EM.fix(wc, 3) + ' rad/min' : 'más allá de la banda mostrada');
    });
  });

  /* 24.3 Control descentralizado y desacoplador estático en la columna de destilación */
  EM.defineSim('wood-berry', function (sim) {
    const cv = sim.canvas({ aspect: 1.55 });
    sim.seg('mode', { label: 'Estructura de control', options: [['dec', 'Dos lazos PI independientes'], ['decop', 'Con desacoplador estático G(0)⁻¹']], value: 'dec' });
    sim.slider('f', { label: 'Factor de ganancia de los dos controladores', min: 0.2, max: 2.5, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.out('i', 'Interacción: desviación máxima de y₂ cuando y₁ sigue su escalón (t = 5 min)', { hl: true });
    sim.out('t', 'Asentamiento de y₁ (5 %) · valores finales de y₁ y y₂');
    sim.out('k', 'Controladores usados');
    const h = 0.05;
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, dec = p.mode === 'decop', f = p.f;
      const pi1 = dec ? { Kc: 0.8 * f, Ti: 10 } : { Kc: 0.652 * f, Ti: 8 }, pi2 = dec ? { Kc: 0.8 * f, Ti: 12 } : { Kc: -0.124 * f, Ti: 14.4 };
      const mk = (g) => ({ a: Math.exp(-h / g.T), b: g.K * (1 - Math.exp(-h / g.T)), n: Math.round(g.L / h), x: 0, buf: [] });
      const E = [[mk(WB[0][0]), mk(WB[0][1])], [mk(WB[1][0]), mk(WB[1][1])]], Dm = dec ? la.inv(WB0) : [[1, 0], [0, 1]];
      let I1 = 0, I2 = 0; const T = 300, out = { t: [], y1: [], y2: [], u1: [], u2: [] };
      for (let k = 0; k < T / h; k++) {
        const t = k * h, y1 = E[0][0].x + E[0][1].x, y2 = E[1][0].x + E[1][1].x, e1 = (t >= 5 ? 1 : 0) - y1, e2 = (t >= 150 ? 1 : 0) - y2;
        I1 += (pi1.Kc / pi1.Ti) * e1 * h; I2 += (pi2.Kc / pi2.Ti) * e2 * h;
        const v1 = pi1.Kc * e1 + I1, v2 = pi2.Kc * e2 + I2, inp = [Dm[0][0] * v1 + Dm[0][1] * v2, Dm[1][0] * v1 + Dm[1][1] * v2];
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const e = E[i][j]; e.buf.push(inp[j]); const uu = e.buf.length > e.n ? e.buf.shift() : 0; e.x = e.a * e.x + e.b * uu; }
        if (k % 4 === 0) { out.t.push(t); out.y1.push(Math.max(-5, Math.min(5, y1))); out.y2.push(Math.max(-5, Math.min(5, y2))); out.u1.push(inp[0]); out.u2.push(inp[1]); }
      }
      EM.draw.clear(cv);
      const h1 = cv.h * 0.6;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: T, ymin: -1.2, ymax: 1.6, ylabel: 'y₁ (azul), y₂ (rojo)', ml: 50, mb: 6, mt: 8 });
      pl.frame(); pl.hline(0, { color: '--ink-3', width: 1, dash: [] }); pl.hline(1, { color: '--ink-3', width: 1, dash: [5, 4] });
      pl.xy(out.t, out.y1, { color: '--c1', width: 2.6 }); pl.xy(out.t, out.y2, { color: '--c2', width: 2.2 });
      pl.vline(5, { color: '--c4', label: 'r₁: 0 → 1', labelY: 14 }); pl.vline(150, { color: '--c4', label: 'r₂: 0 → 1', labelY: 14 });
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: T, ymin: Math.min(-0.3, ...out.u1, ...out.u2), ymax: Math.max(0.3, ...out.u1, ...out.u2), xlabel: 't (min)', ylabel: 'u₁, u₂', ml: 50, mt: 6 });
      pu.frame(); pu.xy(out.t, out.u1, { color: '--c1', width: 1.6 }); pu.xy(out.t, out.u2, { color: '--c2', width: 1.6 });
      const i5 = Math.round(5 / (h * 4)), i150 = Math.round(150 / (h * 4));
      const dev = Math.max(...out.y2.slice(i5, i150).map(Math.abs)); let ts = NaN; for (let k = i150 - 1; k >= i5; k--) if (Math.abs(out.y1[k] - 1) > 0.05) { ts = (k - i5) * h * 4; break; }
      const bad = Math.max(...out.y1.map(Math.abs)) > 4;
      sim.set('i', bad ? 'inestable' : EM.fix(dev, 3) + ' (por unidad de cambio de r₁)');
      sim.set('t', bad ? '—' : (isFinite(ts) ? EM.fix(ts, 0) + ' min' : '< 1 min') + ' · ' + EM.fix(out.y1[i150 - 1], 3) + ' · ' + EM.fix(out.y2[out.y2.length - 1], 3));
      sim.set('k', 'K_c1 = ' + EM.fix(pi1.Kc, 3) + ' (T_i = ' + pi1.Ti + ') · K_c2 = ' + EM.fix(pi2.Kc, 3) + ' (T_i = ' + pi2.Ti + ')');
    });
  });
})();
