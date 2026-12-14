/* Práctica F13 · Vasos comunicantes que oscilan */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop, NU = 1.0e-6;
  MC.defineSim('f13-tubo-u', function (sim) {
    sim.cols2('0.8fr 1.3fr');
    const cs = sim.canvas({ aspect: 1.0, label: 'Manguera en U' });
    const cg = sim.canvas({ aspect: 1.05, label: 'Video y ajuste' });
    const tab = MC.results(sim, ['<i>L</i><sub>c</sub> (m)', '<i>D</i> (mm)', '<i>T</i> (s)', '<i>T</i>² (s²)', 'β (1/s)'], { decimals: [2, 0, 4, 4, 3], title: 'Periodos y amortiguamientos' });
    const hist = new MC.History(['y'], { minDt: 0, max: 4000 });
    let y = 0, v = 0, nF = -1, T = NaN, beta = NaN;
    sim.group('Manguera');
    sim.slider('Lc', { label: 'Largo de la columna de agua <i>L</i><sub>c</sub>', min: 0.4, max: 2, step: 0.05, value: 1, unit: 'm', fmt: (q) => MC.fix(q, 2), reset: true });
    sim.select('D', { label: 'Diámetro interno', options: [[6, '6 mm'], [10, '10 mm'], [16, '16 mm']], value: 10, reset: true });
    sim.slider('y0', { label: 'Desnivel inicial (soplando)', min: 1, max: 8, step: 0.5, value: 5, unit: 'cm', fmt: (q) => MC.fix(q, 1), reset: true });
    sim.seg('fps', { label: 'Video', options: [[30, '30 fps'], [60, '60 fps'], [240, '240 fps']], value: 60, reset: true });
    sim.button('Agregar a la tabla', () => { if (isFinite(T)) tab.add([sim.p.Lc, +sim.p.D, T, T * T, beta]); }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('T', 'Periodo medido', { hl: true });
    sim.out('Tth', 'Modelo 2π√(L<sub>c</sub>/2g)');
    sim.out('b', 'Amortiguamiento β');
    sim.out('g', 'g de la pendiente');
    const analyze = () => {
      const t = hist.d.t, Te = 2 * Math.PI * Math.sqrt(sim.p.Lc / (2 * G));
      /* suavizado de ~Te/20, cruces de subida separados al menos 0.6 Te y un pico por lóbulo */
      const Y = L.movAvg(hist.d.y, Math.max(1, Math.round((sim.p.fps * Te) / 20))), cr = [];
      for (let i = 1; i < Y.length; i++) {
        if (Y[i - 1] < 0 && Y[i] >= 0) {
          const c = t[i - 1] + ((t[i] - t[i - 1]) * -Y[i - 1]) / (Y[i] - Y[i - 1]);
          if (!cr.length || c - cr[cr.length - 1] > Te * 0.6) cr.push(c);
        }
      }
      const pk = [];
      for (let j = 0; j + 1 < cr.length; j++) {
        let best = -1, tb = 0;
        for (let i = 0; i < Y.length; i++) if (t[i] > cr[j] && t[i] < cr[j + 1] && Y[i] > best) { best = Y[i]; tb = t[i]; }
        if (best < 5) break;   /* por debajo de 5 mm el menisco ya se confunde con el ruido */
        pk.push([tb, Math.log(best)]);
      }
      T = pk.length >= 2 ? (cr[pk.length] - cr[0]) / pk.length : NaN;
      const fp = pk.length >= 3 ? L.fitLine(pk.map((p) => p[0]), pk.map((p) => p[1])) : null;
      beta = fp ? -fp.m : NaN;
    };
    sim.run({
      h: 1 / 2000, startLabel: 'Soltar',
      reset() { y = sim.p.y0 * 10; v = 0; nF = -1; hist.clear(); T = NaN; beta = NaN; },
      step(h) {
        const r = sim.p.D / 2000, w0 = Math.sqrt((2 * G) / sim.p.Lc), b = Math.sqrt((NU * w0) / 2) / r;
        v += (-w0 * w0 * y - 2 * b * v) * h;
        y += v * h;
        const k = Math.floor(sim.t * sim.p.fps);
        if (k !== nF) { nF = k; hist.push(sim.t, { y: Math.round((y + M.gauss(0, 0.5)) * 2) / 2 }, true); }
        if (sim.t >= 15) { analyze(); sim.end(); }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 2) + ' s'
    });
    sim.onDraw(() => {
      const Tth = 2 * Math.PI * Math.sqrt(sim.p.Lc / (2 * G));
      sim.set('T', isFinite(T) ? MC.fix(T, 4) + ' s' : sim.t > 0 ? 'registrando 15 s…' : 'pulse «Soltar»');
      sim.set('Tth', MC.fix(Tth, 4) + ' s');
      sim.set('b', isFinite(beta) ? MC.fix(beta, 3) + ' s⁻¹' : '—');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const arm = (sim.p.Lc - 0.12) / 2, s = (H * 0.6) / 1.0, R0 = 0.06 * s, tw = Math.max(5, sim.p.D * 0.9);
      const xl = W / 2 - R0, xr = W / 2 + R0, yb = H * 0.88, ytop = H * 0.06;
      const yrest = yb - R0 - Math.min(arm, 0.95) * s, dy = (y / 1000) * s;
      ctx.lineCap = 'round';
      ctx.strokeStyle = MC.alpha('--glass', 0.9); ctx.lineWidth = tw + 4;
      ctx.beginPath(); ctx.moveTo(xl, ytop); ctx.lineTo(xl, yb - R0); ctx.arc(W / 2, yb - R0, R0, Math.PI, 0, true); ctx.lineTo(xr, ytop); ctx.stroke();
      ctx.strokeStyle = MC.alpha('--water', 0.85); ctx.lineWidth = tw;
      ctx.beginPath(); ctx.moveTo(xl, Math.max(ytop, yrest - dy)); ctx.lineTo(xl, yb - R0); ctx.arc(W / 2, yb - R0, R0, Math.PI, 0, true); ctx.lineTo(xr, Math.max(ytop, yrest + dy)); ctx.stroke();
      ctx.lineCap = 'butt';
      D.line(ctx, xl - 30, yrest, xr + 30, yrest, { color: '--ink-3', dash: [4, 4] });
      for (let c = -10; c <= 10; c += 2) { const yy = yrest - (c / 100) * s; D.line(ctx, xr + 18, yy, xr + (c % 10 ? 24 : 30), yy, { color: '--ink-2' }); if (c % 10 === 0) MC.text(ctx, String(c), xr + 34, yy + 4, { size: 10, mono: true, color: '--ink-3' }); }
      MC.text(ctx, 'cm', xr + 34, yrest - 0.13 * s, { size: 10, color: '--ink-3' });
      MC.text(ctx, `L_c = ${MC.fix(sim.p.Lc, 2)} m`, 10, H - 10, { size: 12, color: '--ink-2' });
      if (sim.p.Lc > 1.95) MC.text(ctx, '(ramas recortadas en el dibujo)', 10, H - 26, { size: 10, color: '--ink-3' });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.45;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: 0, xmax: 15, ymin: -85, ymax: 85, xlabel: ['t', 's'], ylabel: ['y', 'mm'], mt: 22, title: `Menisco en el video (${sim.p.fps} cuadros por segundo)` });
      P.frame();
      P.hline(0, { color: '--ink-3' });
      P.xy(hist.d.t, hist.d.y, { color: '--c1', width: 1.2 });
      if (sim.p.fps <= 60) P.scatter(hist.d.t, hist.d.y, { color: '--c1', r: 1.4 });
      const { f } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, tab.col(0), tab.col(3), { prop: true, zeroX: true, zeroY: true, xlabel: ['L_c', 'm'], ylabel: ['T²', 's²'], title: 'T² contra L_c (gris: g = 9.777 m/s²)', curve: (x) => (2 * Math.PI * Math.PI * x) / G });
      sim.set('g', f && tab.rows.length >= 3 ? L.pm((2 * Math.PI * Math.PI) / f.m, (2 * Math.PI * Math.PI * f.sm) / (f.m * f.m), 'm/s²') : 'agregue al menos 3 largos');
    });
  });
})();
