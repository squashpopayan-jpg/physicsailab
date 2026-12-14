/* Práctica F16 · El celular flotante */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop;
  /* [nombre, largo, ancho, masa con celular y tapa] */
  const BOX = { g: ['Caja de 15 × 20 cm', 0.2, 0.15, 0.35], p: ['Caja de 12 × 17 cm', 0.17, 0.12, 0.3] };
  const LIQ = { dulce: ['Agua dulce', 997], salada: ['Agua salada (3.5 %)', 1025] };
  MC.defineSim('f16-boya', function (sim) {
    sim.cols2('1fr 1.1fr');
    const cs = sim.canvas({ aspect: 0.8, label: 'Caja en la tina' });
    const cg = sim.canvas({ aspect: 1.15, label: 'Acelerómetro, espectro y ajuste' });
    const tab = MC.results(sim, ['Caja y líquido', 'Carga (g)', '<i>m</i> (kg)', '<i>f</i> (Hz)', '<i>T</i>² (s²)'], { decimals: [0, 0, 3, 3, 4], title: 'Frecuencias de oscilación vertical' });
    const hist = new MC.History(['a'], { minDt: 0, max: 1200 });
    let y = 0, v = 0, nS = -1, fpk = NaN, spec = null;
    sim.group('Caja');
    sim.seg('box', { label: 'Caja', options: Object.keys(BOX).map((k) => [k, BOX[k][0]]), value: 'g', reset: true });
    sim.slider('mc', { label: 'Carga de monedas', min: 0, max: 600, step: 100, value: 0, unit: 'g', fmt: (q) => String(Math.round(q)), reset: true });
    sim.seg('liq', { label: 'Tina con', options: Object.keys(LIQ).map((k) => [k, LIQ[k][0]]), value: 'dulce', reset: true });
    sim.button('Agregar a la tabla', () => { if (isFinite(fpk)) tab.add([key(), sim.p.mc, mass(), fpk, 1 / (fpk * fpk)]); }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('f', 'Pico del espectro', { hl: true });
    sim.out('d', 'Calado en equilibrio');
    sim.out('fit', 'Ajuste de T² contra m', { hl: true });
    const key = () => `${BOX[sim.p.box][0]} · ${LIQ[sim.p.liq][0].toLowerCase()}`;
    const mass = () => BOX[sim.p.box][3] + sim.p.mc / 1000;
    const pars = () => {
      const [, l, b] = BOX[sim.p.box], rho = LIQ[sim.p.liq][1];
      /* masa añadida: 0.25 ρ b² ℓ (≈ 64 % de medio cilindro de agua de diámetro b) */
      return { A: l * b, rho, k: rho * G * l * b, ma: 0.25 * rho * b * b * l, beta: 0.9 };
    };
    sim.run({
      h: 1 / 1000, startLabel: 'Hundir 1 cm y soltar',
      reset() { y = -0.01; v = 0; nS = -1; hist.clear(); fpk = NaN; spec = null; },
      step(h) {
        const p = pars(), mt = mass() + p.ma, w2 = p.k / mt;
        const a = -w2 * y - 2 * p.beta * v;
        v += a * h; y += v * h;
        const k = Math.floor(sim.t * 100);
        if (k !== nS) { nS = k; hist.push(sim.t, { a: a + M.gauss(0, 0.03) }, true); }
        if (sim.t >= 10) { spec = L.spectrum(hist.d.a, 0.01, { pad: 8 }); fpk = spec.peak; sim.end(); }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 2) + ' s'
    });
    sim.onDraw(() => {
      const p = pars(), m = mass(), dr = m / (p.rho * p.A);
      sim.set('f', isFinite(fpk) ? MC.fix(fpk, 3) + ' Hz' : sim.t > 0 ? 'registrando 10 s…' : 'pulse «Hundir 1 cm y soltar»');
      sim.set('d', MC.fix(dr * 1000, 1) + ' mm');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const yw = H * 0.45, s = (W * 0.7) / 0.3, bw = BOX[sim.p.box][2] * s, bh = 0.07 * s;
      const ytop = yw - bh + (dr - y) * s;
      D.fluid(ctx, 0, yw, W, H - yw, {});
      ctx.fillStyle = MC.alpha('--glass', 0.9); ctx.fillRect(W / 2 - bw / 2, ytop, bw, bh);
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 2; ctx.strokeRect(W / 2 - bw / 2, ytop, bw, bh);
      D.phone(ctx, W / 2, ytop + bh - 8, bw * 0.8, 9, {});
      const nb = Math.round(sim.p.mc / 100);
      for (let k = 0; k < nb; k++) { const x = W / 2 - bw / 2 + 8 + ((k % 2) ? bw - 28 : 0), yy = ytop + bh - 22 - Math.floor(k / 2) * 9; ctx.fillStyle = MC.col('--c3'); ctx.fillRect(x, yy, 20, 8); }
      /* ondas que se alejan */
      if (sim.playing || sim.t > 0) {
        ctx.strokeStyle = MC.alpha('--water', 0.9); ctx.lineWidth = 1.5;
        for (const side of [-1, 1]) { ctx.beginPath(); for (let x = 0; x <= W / 2 - bw / 2; x += 4) { const dist = x / s, amp = Math.exp(-p.beta * Math.max(0, sim.t - dist / 0.6)) * 0.006 * s * (sim.t > dist / 0.6 ? 1 : 0); const xx = W / 2 + side * (bw / 2 + x); const yy = yw - amp * Math.sin(2 * Math.PI * ((fpk || 2) * sim.t - dist * 4)); x ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
      }
      D.dim(ctx, W / 2 + bw / 2 + 16, yw, W / 2 + bw / 2 + 16, ytop + bh, 'd', { size: 11 });
      MC.text(ctx, `m = ${MC.fix(m, 2)} kg · A = ${MC.fix(p.A * 1e4, 0)} cm²`, 10, H - 10, { size: 11.5, mono: true, color: '--ink-2' });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.28, h2 = cg.h * 0.24;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: 0, xmax: 10, ymin: -4, ymax: 4, xlabel: ['t', 's'], ylabel: ['a_z', 'm/s²'], mt: 20, title: 'Acelerómetro (sin g, 100 Hz)' });
      P.frame();
      P.xy(hist.d.t, hist.d.a, { color: '--c2', width: 1 });
      const P2 = new MC.Plot(c2, { x: 0, y: h1, w: cg.w, h: h2, xmin: 0, xmax: 6, ymin: 0, ymax: spec ? Math.max(...spec.a) * 1.15 : 1, xlabel: ['f', 'Hz'], ylabel: ['|A|', ''], mt: 20, title: 'Espectro' });
      P2.frame();
      if (spec) { P2.xy(spec.f, spec.a, { color: '--c5', width: 1.3 }); P2.vline(fpk, { color: '--accent', dash: [4, 3] }); }
      const rows = tab.rows.filter((r) => r[0] === key());
      const { f } = MC.fitPlot(c2, { x: 0, y: h1 + h2, w: cg.w, h: cg.h - h1 - h2 }, rows.map((r) => r[2]), rows.map((r) => r[4]), { xlabel: ['m', 'kg'], ylabel: ['T²', 's²'], title: 'T² contra la masa de la caja', xr: [0, 1.2], yr: [0, 0.4] });
      if (f && rows.length >= 3) {
        const A = (4 * Math.PI * Math.PI) / (p.rho * G * f.m);
        sim.set('fit', `A = ${MC.fix(A * 1e4, 0)} cm² · m<sub>a</sub> = ${MC.fix(f.b / f.m, 2)} kg`);
      } else sim.set('fit', 'agregue al menos 3 cargas con esta caja y este líquido');
    });
  });
})();
