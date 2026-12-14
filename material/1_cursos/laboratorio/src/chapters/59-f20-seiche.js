/* Práctica F20 · La ola que va y viene en una bandeja */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop, NU = 1.0e-6, FS = 25, A0 = 8, XS = 0.03;
  MC.defineSim('f20-seiche', function (sim) {
    sim.cols2('1.1fr 1fr');
    const cs = sim.canvas({ aspect: 0.75, label: 'Bandeja vista de lado' });
    const cg = sim.canvas({ aspect: 1.1, label: 'Sensor, espectro y ajuste' });
    const tab = MC.results(sim, ['<i>L</i> (cm)', '<i>h</i> (cm)', '<i>T</i> (s)', '<i>c</i> = 2<i>L</i>/<i>T</i> (m/s)', '<i>c</i>² (m²/s²)', '<i>g</i> con tanh (m/s²)'], { decimals: [0, 2, 4, 4, 5, 3], title: 'Periodos del modo fundamental' });
    const hist = new MC.History(['z'], { minDt: 0, max: 1000 });
    let nS = -1, fpk = NaN, spec = null, ph = 0;
    sim.group('Bandeja');
    sim.seg('L', { label: 'Largo interno (eje de oscilación)', options: [[40, '40 cm'], [28, '28 cm (a lo ancho)']], value: 40, reset: true });
    sim.slider('h', { label: 'Profundidad del agua <i>h</i>', min: 0.5, max: 6, step: 0.25, value: 1.5, unit: 'cm', fmt: (v) => MC.fix(v, 2), reset: true });
    sim.button('Agregar a la tabla', () => {
      if (!isFinite(fpk)) return;
      const Lm = sim.p.L / 100, T = 1 / fpk, c = (2 * Lm) / T, k = Math.PI / Lm, w = 2 * Math.PI * fpk;
      tab.add([sim.p.L, sim.p.h, T, c, c * c, (w * w) / (k * Math.tanh(k * sim.p.h / 100))]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('f', 'Frecuencia del pico', { hl: true });
    sim.out('T', 'Periodo: medido · somero · completo');
    sim.out('g', 'g del ajuste (h ≤ 2 cm)', { hl: true });
    const omega = () => { const Lm = sim.p.L / 100, k = Math.PI / Lm, h = sim.p.h / 100; return Math.sqrt(G * k * Math.tanh(k * h)); };
    sim.run({
      h: 0.01, startLabel: 'Inclinar y soltar',
      reset() { nS = -1; hist.clear(); fpk = NaN; spec = null; ph = 0; },
      step() {
        const w = omega(), beta = Math.sqrt((NU * w) / 2) / (sim.p.h / 100) + 0.02;
        ph = w * sim.t;
        const k = Math.floor(sim.t * FS);
        if (k !== nS) {
          nS = k;
          const zs = A0 * Math.exp(-beta * sim.t) * Math.cos(ph) * Math.cos((Math.PI * XS) / (sim.p.L / 100));
          hist.push(sim.t, { z: Math.round((zs + M.gauss(0, 1.2)) / 0.17) * 0.17 }, true);
        }
        if (sim.t >= 20) { spec = L.spectrum(hist.d.z, 1 / FS, { pad: 8 }); fpk = spec.peak; sim.end(); }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 2) + ' s'
    });
    sim.onDraw(() => {
      const Lm = sim.p.L / 100, h = sim.p.h / 100, w = omega();
      sim.set('f', isFinite(fpk) ? MC.fix(fpk, 4) + ' Hz' : sim.t > 0 ? 'registrando 20 s…' : 'pulse «Inclinar y soltar»');
      sim.set('T', `${isFinite(fpk) ? MC.fix(1 / fpk, 3) : '—'} · ${MC.fix((2 * Lm) / Math.sqrt(G * h), 3)} · ${MC.fix((2 * Math.PI) / w, 3)} s`);
      /* escena: superficie η = A cos(πx/L) cos(ωt) */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const x0 = W * 0.06, sx = (W * 0.88) / Lm, yb = H * 0.8, vs = (H * 0.4) / 7;   /* px por cm de profundidad */
      const beta = Math.sqrt((NU * w) / 2) / h + 0.02, amp = sim.t > 0 ? A0 * Math.exp(-beta * sim.t) : 0;
      const yw = yb - sim.p.h * vs;
      ctx.fillStyle = MC.alpha('--water', 0.55);
      ctx.beginPath(); ctx.moveTo(x0, yb);
      for (let k = 0; k <= 60; k++) { const x = (k / 60) * Lm, eta = amp * Math.cos((Math.PI * x) / Lm) * Math.cos(ph); ctx.lineTo(x0 + x * sx, yw - (eta / 10) * vs * 3); }
      ctx.lineTo(x0 + Lm * sx, yb); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x0, yb - 7.5 * vs); ctx.lineTo(x0, yb); ctx.lineTo(x0 + Lm * sx, yb); ctx.lineTo(x0 + Lm * sx, yb - 7.5 * vs); ctx.stroke();
      /* sensor sobre un extremo */
      const xsP = x0 + XS * sx;
      D.module(ctx, xsP - 22, yb - 7.5 * vs - 60, 44, 18, 'HC-SR04', { fill: '--pcb', size: 8.5 });
      for (let k = 1; k <= 3; k++) { ctx.strokeStyle = MC.alpha('--c2', 0.5 - k * 0.12); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(xsP, yb - 7.5 * vs - 42, k * 14, Math.PI * 0.3, Math.PI * 0.7); ctx.stroke(); }
      D.line(ctx, x0 + (Lm / 2) * sx, yw - 30, x0 + (Lm / 2) * sx, yb, { color: '--ink-3', dash: [3, 4] });
      MC.text(ctx, 'nodo', x0 + (Lm / 2) * sx + 4, yw - 34, { size: 10, color: '--ink-3' });
      MC.text(ctx, `L = ${sim.p.L} cm · h = ${MC.fix(sim.p.h, 2)} cm (altura del oleaje ×3)`, 10, H - 10, { size: 11, mono: true, color: '--ink-2' });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.27, h2 = cg.h * 0.22;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: 0, xmax: 20, ymin: -12, ymax: 12, xlabel: ['t', 's'], ylabel: ['η', 'mm'], mt: 20, title: 'HC-SR04 sobre un extremo (25 lecturas/s)' });
      P.frame();
      P.xy(hist.d.t, hist.d.z, { color: '--c2', width: 1 });
      const P2 = new MC.Plot(c2, { x: 0, y: h1, w: cg.w, h: h2, xmin: 0, xmax: 2.5, ymin: 0, ymax: spec ? Math.max(...spec.a) * 1.15 : 1, xlabel: ['f', 'Hz'], ylabel: ['|A|', ''], mt: 20, title: 'Espectro' });
      P2.frame();
      if (spec) { P2.xy(spec.f, spec.a, { color: '--c5', width: 1.3 }); P2.vline(fpk, { color: '--accent', dash: [4, 3] }); }
      const rows = tab.rows.filter((r) => r[0] === +sim.p.L), sh = rows.filter((r) => r[1] <= 2), dp = rows.filter((r) => r[1] > 2);
      const k = Math.PI / Lm;
      const { P: P3, f } = MC.fitPlot(c2, { x: 0, y: h1 + h2, w: cg.w, h: cg.h - h1 - h2 }, sh.map((r) => r[1] / 100), sh.map((r) => r[4]), { prop: true, xr: [0, 0.065], yr: [0, 0.65], xlabel: ['h', 'm'], ylabel: ['c²', 'm²/s²'], title: 'c² contra h (gris: fórmula con tanh)', curve: (x) => (G * Math.tanh(k * x)) / k, emptyText: rows.length ? '' : 'Agregue mediciones a la tabla' });
      P3.scatter(dp.map((r) => r[1] / 100), dp.map((r) => r[4]), { color: '--ink-3', r: 4 });
      sim.set('g', f && sh.length >= 3 ? L.pm(f.m, f.sm, 'm/s²') + (rows.length ? ` · con tanh: ${MC.fix(M.mean(rows.map((r) => r[5])), 3)}` : '') : 'agregue al menos 3 profundidades de 2 cm o menos');
    });
  });
})();
