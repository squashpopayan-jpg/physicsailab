/* Práctica M12 · Choque rotacional en la plataforma */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const MB = 0.05, TD = 3, FS = 100;
  MC.defineSim('m12-choque-rot', function (sim) {
    sim.cols2('0.85fr 1.2fr');
    const cs = sim.canvas({ aspect: 1.0, label: 'Plataforma vista desde arriba' });
    const cg = sim.canvas({ aspect: 1.05, label: 'Giroscopio y ajuste' });
    const tab = MC.results(sim, ['<i>r</i> (cm)', 'ω<sub>i</sub> (rad/s)', 'ω<sub>f</sub> (rad/s)', 'ω<sub>i</sub>/ω<sub>f</sub> − 1', '<i>r</i>² (cm²)', '<i>K</i><sub>f</sub>/<i>K</i><sub>i</sub>'], { decimals: [1, 3, 3, 4, 2, 3], title: 'Choques' });
    const I0 = 3.6e-3 * (1 + M.gauss(0, 0.03)), TF = 0.15 * 3.6e-3;
    const hist = new MC.History(['w'], { minDt: 0, max: 900 });
    let w = 0, th = 0, nS = -1, fi = null, ff = null, w0 = 6;
    sim.group('Choque');
    sim.slider('r', { label: 'Distancia de las bolsitas al eje <i>r</i>', min: 1.6, max: 7.2, step: 0.8, value: 4.8, unit: 'cm', fmt: (v) => MC.fix(v, 1), reset: true });
    sim.button('Agregar a la tabla', () => {
      if (!fi || !ff) return;
      const wi = fi.f(TD), wf = ff.f(TD), r = sim.p.r;
      tab.add([r, wi, wf, wi / wf - 1, r * r, (((I0 + 2 * MB * (r / 100) ** 2) * wf * wf) / (I0 * wi * wi))]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('wi', 'ω antes y después (en t = 3 s)', { hl: true });
    sim.out('fr', 'Frenado por fricción');
    sim.out('I', 'Momento de inercia (pendiente)', { hl: true });
    const Itot = () => I0 + (sim.t >= TD ? 2 * MB * (sim.p.r / 100) ** 2 : 0);
    sim.run({
      h: 0.001, startLabel: 'Girar y soltar',
      reset() { w0 = 6 + M.gauss(0, 0.2); w = w0; th = 0; nS = -1; hist.clear(); fi = null; ff = null; },
      step(h) {
        /* choque: se conserva I·ω en el instante en que caen las bolsitas */
        if (sim.t < TD && sim.t + h >= TD) w = (I0 * w) / (I0 + 2 * MB * (sim.p.r / 100) ** 2);
        w -= (TF / Itot()) * h;
        th += w * h;
        const k = Math.floor(sim.t * FS);
        if (k !== nS) { nS = k; hist.push(sim.t, { w: w + M.gauss(0, 0.01) }, true); }
        if (sim.t >= 7) {
          const pre = [], post = [];
          hist.d.t.forEach((t, i) => { if (t > 0.5 && t < TD - 0.05) pre.push(i); if (t > TD + 0.15) post.push(i); });
          fi = L.fitLine(pre.map((i) => hist.d.t[i]), pre.map((i) => hist.d.w[i]));
          ff = L.fitLine(post.map((i) => hist.d.t[i]), post.map((i) => hist.d.w[i]));
          sim.end();
        }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 2) + ' s'
    });
    sim.onDraw(() => {
      sim.set('wi', fi && ff ? `${MC.fix(fi.f(TD), 3)} → ${MC.fix(ff.f(TD), 3)} rad/s` : sim.t > 0 ? 'registrando…' : 'pulse «Girar y soltar»');
      sim.set('fr', fi ? `${MC.fix(-fi.m, 3)} rad/s² antes · ${MC.fix(-ff.m, 3)} rad/s² después` : '—');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h, cx = W / 2, cy = H / 2, s = (W * 0.33) / 0.064;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-th);
      ctx.fillStyle = MC.col('--lego-gray'); ctx.fillRect(-0.064 * s, -0.064 * s, 0.128 * s, 0.128 * s);
      ctx.fillStyle = MC.shade(MC.col('--lego-gray'), 0.82);
      for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { ctx.beginPath(); ctx.arc((-0.06 + i * 0.008) * s, (-0.06 + j * 0.008) * s, 0.0024 * s, 0, 7); ctx.fill(); }
      for (let k = 1; k <= 8; k++) { ctx.fillStyle = MC.col('--lego-yellow'); ctx.fillRect(k * 0.008 * s - 1, -4, 2, 8); ctx.fillRect(-k * 0.008 * s - 1, -4, 2, 8); }
      D.phone(ctx, 0, 0, 0.075 * s * 0.55, 0.155 * s * 0.55, {});
      ctx.restore();
      const r = (sim.p.r / 100) * s;
      if (sim.t >= TD) {
        for (const sg of [-1, 1]) { const x = cx + sg * r * Math.cos(th), y = cy - sg * r * Math.sin(th); D.circle(ctx, x, y, 11, { fill: '--c3', color: '--ink-2' }); }
      } else {
        const fall = sim.t > TD - 0.3 ? (TD - sim.t) / 0.3 : 1;
        for (const sg of [-1, 1]) { D.circle(ctx, cx + sg * r, cy, 11 + 6 * fall, { fill: MC.alpha('--c3', 0.35 + 0.4 * (1 - fall)), color: '--ink-3', dash: [3, 3] }); }
        if (sim.t === 0) MC.text(ctx, 'bolsitas en el aire', cx, cy - r - 24, { size: 11, align: 'center', color: '--ink-3' });
      }
      MC.text(ctx, `r = ${MC.fix(sim.p.r, 1)} cm · 2 × 50 g`, 10, H - 10, { size: 11.5, mono: true, color: '--ink-2' });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.45;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: 0, xmax: 7, ymin: 3, ymax: 7, xlabel: ['t', 's'], ylabel: ['ω', 'rad/s'], mt: 22, title: 'Giroscopio (eje z) y rectas extrapoladas' });
      P.frame();
      P.xy(hist.d.t, hist.d.w, { color: '--c2', width: 1 });
      if (fi && ff) { P.fn((t) => (t < TD + 0.6 ? fi.f(t) : NaN), { color: '--accent', width: 1.6, dash: [5, 3] }); P.fn((t) => (t > TD - 0.6 ? ff.f(t) : NaN), { color: '--accent', width: 1.6, dash: [5, 3] }); P.vline(TD, { color: '--ink-3' }); }
      const { f } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, tab.col(4), tab.col(3), { prop: true, zeroX: true, zeroY: true, xlabel: ['r²', 'cm²'], ylabel: ['ω_i/ω_f − 1', ''], title: 'ω_i/ω_f − 1 contra r²' });
      sim.set('I', f && tab.rows.length >= 3 ? L.pm((2 * MB * 1e-4) / f.m, (2 * MB * 1e-4 * f.sm) / (f.m * f.m), 'kg·m²') : 'agregue al menos 3 radios');
    });
  });
})();
