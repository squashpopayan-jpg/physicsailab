/* Práctica F15 · La superficie de un líquido que gira */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop, NU = 1.0e-6, H0 = 0.05, HJ = 0.12;
  MC.defineSim('f15-rotacion', function (sim) {
    sim.cols2('1fr 1.1fr');
    const cs = sim.canvas({ aspect: 0.85, label: 'Frasco visto de lado' });
    const cg = sim.canvas({ aspect: 1.1, label: 'Giroscopio y ajuste' });
    const tab = MC.results(sim, ['<i>R</i> (cm)', 'ω (rad/s)', 'Δ<i>z</i> (mm)', 'ω² (rad²/s²)', '<i>t</i> desde el arranque (s)'], { decimals: [1, 3, 1, 2, 0], title: 'Fotos del remolino' });
    const hist = new MC.History(['w', 'l'], { minDt: 0.05, max: 4000 });
    let wp = 0, wl = 0, thl = 0;
    sim.group('Montaje');
    sim.slider('rpm', { label: 'Velocidad del motor', min: 30, max: 130, step: 5, value: 90, unit: 'rpm', fmt: (v) => String(Math.round(v)), reset: true });
    sim.select('R', { label: 'Radio interno del frasco', options: [[4, '4 cm'], [6, '6 cm'], [8, '8 cm']], value: 6, reset: true });
    sim.button('Tomar la foto', () => {
      if (sim.t < 0.5) return;
      const w = wp * (1 + M.gauss(0, 0.003)), dz = (wl * wl * Math.pow(sim.p.R / 100, 2)) / (2 * G) * 1000 + M.gauss(0, 0.5);
      tab.add([+sim.p.R, w, Math.round(dz * 2) / 2, w * w, sim.t]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('w', 'ω del giroscopio', { hl: true });
    sim.out('dz', 'Profundidad del remolino (foto)');
    sim.out('st', 'Estado del agua');
    sim.out('g', 'g de la pendiente');
    sim.run({
      h: 0.01, autoplay: false, startLabel: 'Encender el motor',
      reset() { wp = 0; wl = 0; thl = 0; hist.clear(); },
      step(h) {
        const w = (sim.p.rpm * 2 * Math.PI) / 60;
        wp += (w - wp) * Math.min(1, h / 0.6);   /* el motor arranca en ~1 s */
        const tau = H0 / Math.sqrt(NU * Math.max(1, wp));
        wl += (wp - wl) * Math.min(1, h / tau);
        thl += wl * h;
        hist.push(sim.t, { w: wp * (1 + M.gauss(0, 0.004)), l: wl });
        if (sim.t > 180) sim.end();
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 0) + ' s'
    });
    sim.onDraw(() => {
      const R = sim.p.R / 100, dz = (wl * wl * R * R) / (2 * G), z0 = H0 - dz / 2;
      sim.set('w', MC.fix(wp, 3) + ' rad/s');
      sim.set('dz', MC.fix(dz * 1000, 1) + ' mm');
      sim.set('st', wp < 0.1 ? 'en reposo' : Math.abs(wl - wp) / wp < 0.01 ? 'gira como un sólido: ya puede medir' : `arrastrado por la viscosidad (${MC.fix((100 * wl) / wp, 0)} %)`);
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const s = Math.min((W * 0.8) / (2 * 0.08), (H * 0.7) / HJ), xc = W / 2, yb = H * 0.82, rp = R * s;
      const zc = Math.max(0, z0), dry = z0 < 0;
      ctx.fillStyle = MC.alpha('--water', 0.55);
      ctx.beginPath(); ctx.moveTo(xc - rp, yb);
      for (let k = -40; k <= 40; k++) { const r = (k / 40) * R, z = Math.max(0, z0 + (wl * wl * r * r) / (2 * G)); ctx.lineTo(xc + r * s, yb - Math.min(HJ, z) * s); }
      ctx.lineTo(xc + rp, yb); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(xc - rp - 3, yb - HJ * s); ctx.lineTo(xc - rp - 3, yb + 3); ctx.lineTo(xc + rp + 3, yb + 3); ctx.lineTo(xc + rp + 3, yb - HJ * s); ctx.stroke();
      D.line(ctx, xc - rp, yb - H0 * s, xc + rp, yb - H0 * s, { color: '--ink-3', dash: [4, 4] });
      MC.text(ctx, 'reposo', xc - rp - 8, yb - H0 * s + 4, { size: 10, align: 'right', color: '--ink-3' });
      D.dim(ctx, xc + rp + 26, yb - (z0 + dz) * s, xc + rp + 26, yb - zc * s, 'Δz', { size: 11 });
      D.line(ctx, xc, yb - HJ * s - 10, xc, yb + 14, { color: '--ink-3', dash: [2, 3] });
      ctx.fillStyle = MC.col('--lego-gray'); ctx.fillRect(xc - rp - 30, yb + 6, 2 * rp + 60, 10);
      ctx.fillStyle = MC.col('--lego-black'); ctx.fillRect(xc - 28, yb + 16, 56, 18);
      /* marcas que giran con el agua (vista lateral: se mueven en coseno) */
      for (let k = 0; k < 6; k++) { const ang = (k * Math.PI) / 3 + thl; const x = xc + Math.cos(ang) * rp * 0.7; if (Math.sin(ang) > 0) D.circle(ctx, x, yb - 0.4 * H0 * s, 3, { fill: '--c3', color: 'none' }); }
      if (dry) MC.text(ctx, 'el centro quedó seco', xc - 50, yb - 8, { size: 11, color: '--warn-ink' });
      if (z0 + dz > HJ) MC.text(ctx, '¡se derrama!', xc - 30, yb - HJ * s - 14, { size: 12, color: '--warn-ink' });
      MC.text(ctx, `R = ${sim.p.R} cm · ${sim.p.rpm} rpm`, 10, H - 8, { size: 11.5, mono: true, color: '--ink-2' });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.36, tN = hist.n ? hist.d.t[hist.n - 1] : 0;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: Math.max(0, tN - 60), xmax: Math.max(60, tN), ymin: 0, ymax: 15, xlabel: ['t', 's'], ylabel: ['ω', 'rad/s'], mt: 22, title: 'Giroscopio (plataforma) y agua (línea punteada)' });
      P.frame();
      P.xy(hist.d.t, hist.d.w, { color: '--c2', width: 1.3 });
      P.xy(hist.d.t, hist.d.l, { color: '--c1', width: 1.6, dash: [5, 4] });
      const rows = tab.rows.filter((r) => r[0] === +sim.p.R);
      const { f } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, rows.map((r) => r[3]), rows.map((r) => r[2]), { prop: true, zeroX: true, zeroY: true, xlabel: ['ω²', 'rad²/s²'], ylabel: ['Δz', 'mm'], title: `Δz contra ω² (R = ${sim.p.R} cm; gris: g = 9.777)`, curve: (x) => (x * R * R) / (2 * G) * 1000 });
      sim.set('g', f && rows.length >= 3 ? L.pm((R * R * 1000) / (2 * f.m), (R * R * 1000 * f.sm) / (2 * f.m * f.m), 'm/s²') : 'tome al menos 3 fotos con este frasco');
    });
  });
})();
