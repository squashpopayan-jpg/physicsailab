/* Práctica F18 · Capilaridad en una cuña */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop, LW = 0.1, HG = 0.15;
  /* [nombre, γ (N/m), cos θ real, ρ] */
  const LIQ = { agua: ['Agua limpia', 0.072, 0.96 + M.gauss(0, 0.01), 997], jabon: ['Agua con detergente', 0.031, 0.99, 997], alcohol: ['Alcohol al 96 %', 0.023, 1, 800] };
  MC.defineSim('f18-cuna', function (sim) {
    sim.cols2('1.1fr 1fr');
    const cs = sim.canvas({ aspect: 0.95, label: 'Cuña vista de frente' });
    const cg = sim.canvas({ aspect: 1.0, label: 'Linealización' });
    const tab = MC.results(sim, ['Líquido', '<i>s</i> (mm)', '<i>x</i> (cm)', '<i>h</i> (cm)', '1/<i>x</i> (1/cm)'], { decimals: [0, 1, 2, 2, 3], title: 'Puntos marcados en la foto' });
    sim.group('Cuña');
    sim.select('liq', { label: 'Líquido', options: Object.keys(LIQ).map((k) => [k, LIQ[k][0]]), value: 'agua' });
    sim.select('s', { label: 'Separador en x = 10 cm', options: [[0.8, 'Tarjeta (0.8 mm)'], [1, 'Clip (1.0 mm)'], [3.2, 'Placa LEGO (3.2 mm)']], value: 1 });
    sim.group('Marcar la foto');
    sim.slider('x', { label: 'Posición del cursor <i>x</i>', min: 0.3, max: 10, step: 0.1, value: 4, unit: 'cm', fmt: (v) => MC.fix(v, 1) });
    sim.button('Agregar el punto', () => {
      const h = hOf(sim.p.x / 100);
      if (h >= HG - 0.01) return;
      tab.add([LIQ[sim.p.liq][0], +sim.p.s, sim.p.x, Math.round((h * 100 + M.gauss(0, 0.04)) * 20) / 20, 1 / sim.p.x]);
    }, { primary: true });
    sim.button('Borrar el último', () => tab.undo());
    sim.out('h', 'Altura en el cursor', { hl: true });
    sim.out('K', 'Constante K = h·x esperada');
    sim.out('g', 'γ cos θ del ajuste', { hl: true });
    const Kof = () => { const [, g, c, rho] = LIQ[sim.p.liq]; return (2 * g * c * LW) / (rho * G * (sim.p.s / 1000)); };
    const hOf = (x) => Math.min(HG, Kof() / Math.max(x, 1e-4));
    sim.onDraw(() => {
      const K = Kof(), hx = hOf(sim.p.x / 100);
      sim.set('h', hx >= HG ? 'el menisco sale del vidrio' : MC.fix(hx * 100, 2) + ' cm');
      sim.set('K', MC.fix(K * 1e4, 1) + ' cm²');
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const x0 = W * 0.1, s = (W * 0.82) / LW, yb = H * 0.86, gh = Math.min(HG * s, H * 0.8);
      const sy = gh / HG;
      D.fluid(ctx, 0, yb, W, H - yb, { color: sim.p.liq === 'agua' ? '--c1' : '--c3' });
      ctx.fillStyle = MC.alpha(sim.p.liq === 'agua' ? '--c1' : '--c3', 0.55);
      ctx.beginPath(); ctx.moveTo(x0, yb);
      for (let k = 0; k <= 200; k++) { const x = (0.002 + (k / 200) * (LW - 0.002)); ctx.lineTo(x0 + x * s, yb - hOf(x) * sy); }
      ctx.lineTo(x0 + LW * s, yb); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 2; ctx.strokeRect(x0, yb - gh, LW * s, gh + 8);
      ctx.fillStyle = MC.col('--lego-red'); ctx.fillRect(x0 + LW * s - 4, yb - gh * 0.6, 8, 20);
      MC.text(ctx, 'arista', x0 - 4, yb - gh - 8, { size: 10.5, color: '--ink-3' });
      MC.text(ctx, 'separador', x0 + LW * s - 48, yb - gh - 8, { size: 10.5, color: '--ink-3' });
      for (let c = 0; c <= 10; c++) { const xx = x0 + (c / 100) * s; D.line(ctx, xx, yb + 8, xx, yb + 14, { color: '--ink-2' }); if (c % 2 === 0) MC.text(ctx, String(c), xx, yb + 26, { size: 9.5, align: 'center', mono: true, color: '--ink-3' }); }
      const xc = x0 + (sim.p.x / 100) * s;
      D.line(ctx, xc, yb, xc, yb - gh, { color: '--accent', dash: [4, 3] });
      if (hx < HG) { D.circle(ctx, xc, yb - hx * sy, 4, { fill: '--accent', color: 'none' }); MC.text(ctx, `h = ${MC.fix(hx * 100, 2)} cm`, Math.min(xc + 8, W - 90), yb - hx * sy - 8, { size: 11.5, mono: true, color: '--ink', halo: true }); }
      const c2 = cg.ctx;
      D.clear(cg);
      const rows = tab.rows.filter((r) => r[0] === LIQ[sim.p.liq][0] && r[1] === +sim.p.s);
      const { f } = MC.fitPlot(c2, { x: 0, y: 0, w: cg.w, h: cg.h }, rows.map((r) => r[4]), rows.map((r) => r[3]), { zeroX: true, zeroY: true, xlabel: ['1/x', '1/cm'], ylabel: ['h', 'cm'], title: `h contra 1/x · ${LIQ[sim.p.liq][0].toLowerCase()} · s = ${sim.p.s} mm` });
      if (f && rows.length >= 3) {
        const gc = (f.m * 1e-4 * LIQ[sim.p.liq][3] * G * (sim.p.s / 1000)) / (2 * LW);
        sim.set('g', `${L.pm(gc, (gc * f.sm) / f.m, 'N/m')} (corte ${MC.fix(f.b, 2)} cm)`);
      } else sim.set('g', 'marque al menos 3 puntos con este líquido y separador');
    });
  });
})();
