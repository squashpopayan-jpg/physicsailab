/* Práctica M13 · Monocordio */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab, LG = MC.lego;
  const { B, P, TX, BOX } = LG;
  const G = MC.K.gPop, FS = 8000, NA = 4096;
  {
    LG.def('monocordio', {
      name: 'Monocordio LEGO', rot: 0, aspect: 1.6,
      steps: [
        { note: 'Base larga: placas de 6×16 unidas (aquí tres, 48 módulos ≈ 38 cm; en el montaje real, unos 90 cm).', parts: [P(0, 0, 0, 6, 16, '--lego-dkgray', { name: 'Placa 6×16' }), P(0, 16, 0, 6, 16, '--lego-dkgray', { name: 'Placa 6×16' }), P(0, 32, 0, 6, 16, '--lego-dkgray', { name: 'Placa 6×16' })] },
        { note: 'Anclaje de la cuerda (ladrillos con un eje atravesado) y puente fijo: un ladrillo 1×6 con un eje encima.', parts: [B(1, 0, 1, 4, 2, '--lego-red', { name: 'Ladrillo 2×4' }), B(1, 0, 4, 4, 2, '--lego-red', { name: 'Ladrillo 2×4' }), B(0, 4, 1, 6, 1, '--lego-blue', { name: 'Ladrillo 1×6 (puente fijo)' }), MC.legoLine([0, 4.5, 4.4], [6, 4.5, 4.4], '--lego-dkgray', { lw: 3, name: 'Eje Technic 6' })] },
        { note: 'Puente móvil igual al fijo: se desliza a lo largo de la base para cambiar el largo vibrante.', parts: [B(0, 28, 1, 6, 1, '--lego-yellow', { name: 'Ladrillo 1×6 (puente móvil)' }), MC.legoLine([0, 28.5, 4.4], [6, 28.5, 4.4], '--lego-dkgray', { lw: 3, name: 'Eje Technic 6' })] },
        { note: 'Polea al final, sobre dos ladrillos Technic, y la cuerda que pasa por encima de los puentes y baja hacia la pesa.', parts: [TX(0, 45, 1, 6, 1, '--lego-gray', { name: 'Ladrillo Technic 1×6' }), TX(0, 45, 4, 6, 1, '--lego-gray', { name: 'Ladrillo Technic 1×6' }), BOX(2.3, 44.6, 5, 1.4, 1.8, 3, '--lego-black', { name: 'Rueda de polea Technic' }), MC.legoLine([3, 1, 5], [3, 45.5, 7.5], '--metal', { lw: 1.4, name: 'Cuerda de guitarra' }), MC.legoLine([3, 46.6, 6.5], [3, 47.5, -20], '--metal', { lw: 1.4 }), BOX(2, 47, -32, 2, 2, 12, '--lego-tan', { name: 'Bolsa con pesas' })] }
      ]
    });
  }
  const STR = { acero: ['Acero 0.40 mm', 9.86e-4], nailon: ['Nailon 0.50 mm', 2.24e-4] };
  MC.defineSim('m13-monocordio', function (sim) {
    sim.cols2('1.1fr 1fr');
    const cs = sim.canvas({ aspect: 0.62, label: 'Monocordio' });
    const cg = sim.canvas({ aspect: 1.0, label: 'Espectro y ajuste' });
    const tab = MC.results(sim, ['Cuerda', '<i>L</i> (m)', '<i>m</i> (kg)', '<i>T</i> = <i>mg</i> (N)', '<i>f</i><sub>1</sub> (Hz)', '1/<i>L</i> (1/m)', '<i>f</i><sub>1</sub>² (Hz²)'], { decimals: [0, 3, 1, 3, 2, 3, 0], title: 'Frecuencias fundamentales' });
    const MU = {}; for (const k in STR) MU[k] = STR[k][1] * (1 + M.gauss(0, 0.02));
    let spec = null, f1m = NaN, tP = -1;
    sim.group('Cuerda');
    sim.seg('str', { label: 'Cuerda', options: Object.keys(STR).map((k) => [k, STR[k][0]]), value: 'acero' });
    sim.slider('L', { label: 'Largo vibrante <i>L</i>', min: 0.2, max: 0.8, step: 0.05, value: 0.6, unit: 'm', fmt: (v) => MC.fix(v, 2) });
    sim.slider('m', { label: 'Masa colgada', min: 0.5, max: 3, step: 0.5, value: 2, unit: 'kg', fmt: (v) => MC.fix(v, 1) });
    sim.seg('pos', { label: 'Pulsar en', options: [['q', 'un cuarto del largo'], ['c', 'el centro']], value: 'q' });
    sim.group('Medición');
    sim.button('Pulsar y escuchar', () => pluck(), { primary: true });
    sim.button('Agregar a la tabla', () => { if (isFinite(f1m)) tab.add([STR[sim.p.str][0], sim.p.L, sim.p.m, sim.p.m * G, f1m, 1 / sim.p.L, f1m * f1m]); });
    sim.button('Borrar la última', () => tab.undo());
    sim.seg('graf', { label: 'Gráfica', options: [['L', 'f₁ contra 1/L'], ['T', 'f₁² contra T']], value: 'L' });
    sim.out('f', 'Primer pico del espectro', { hl: true });
    sim.out('mu', 'μ de la pendiente', { hl: true });
    sim.out('ref', 'μ pesada (referencia)');
    const f1 = () => Math.sqrt((sim.p.m * G * 0.99) / MU[sim.p.str]) / (2 * sim.p.L);
    const pluck = () => {
      const f = f1(), x0 = sim.p.pos === 'c' ? 0.5 : 0.25, y = new Array(NA);
      for (let i = 0; i < NA; i++) {
        const t = i / FS; let s = 0;
        for (let n = 1; n <= 8; n++) s += (Math.sin(n * Math.PI * x0) / (n * n)) * Math.cos(2 * Math.PI * n * f * t) * Math.exp(-t * (1.5 + 0.4 * n));
        y[i] = s + M.gauss(0, 0.01);
      }
      spec = L.spectrum(y, 1 / FS, { pad: 4 });
      /* primer pico grande por encima de 50 Hz */
      const top = Math.max(...spec.a);
      let i0 = -1;
      for (let i = 2; i < spec.a.length - 1; i++) if (spec.f[i] > 50 && spec.a[i] > 0.3 * top && spec.a[i] >= spec.a[i - 1] && spec.a[i] > spec.a[i + 1]) { i0 = i; break; }
      if (i0 > 0) { const a = spec.a, d = (a[i0 - 1] - a[i0 + 1]) / (2 * (a[i0 - 1] - 2 * a[i0] + a[i0 + 1])); f1m = spec.f[i0] + (isFinite(d) ? d : 0) * (spec.f[1] - spec.f[0]); }
      tP = performance.now();
      sim.redraw();
    };
    sim.onDraw(() => {
      sim.set('f', isFinite(f1m) ? MC.fix(f1m, 2) + ' Hz' : 'pulse la cuerda');
      sim.set('ref', `${STR[sim.p.str][0]}: ${MC.fix(STR[sim.p.str][1] * 1e4, 2)}×10⁻⁴ kg/m (nominal)`);
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const xa = W * 0.06, s = (W * 0.78) / 0.8, xb = xa + sim.p.L * s, ys = H * 0.42, xp = W * 0.9;
      ctx.fillStyle = MC.col('--lego-dkgray'); ctx.fillRect(xa - 14, ys + 14, xp - xa + 20, 12);
      ctx.fillStyle = MC.col('--lego-blue'); ctx.fillRect(xa - 6, ys, 12, 14);
      ctx.fillStyle = MC.col('--lego-yellow'); ctx.fillRect(xb - 6, ys, 12, 14);
      D.pulley(ctx, xp, ys + 6, 10, {});
      const age = tP > 0 ? (performance.now() - tP) / 1000 : 9;
      const amp = age < 3 ? 14 * Math.exp(-age * 1.5) : 0, x0 = sim.p.pos === 'c' ? 0.5 : 0.25;
      ctx.strokeStyle = MC.col('--metal'); ctx.lineWidth = sim.p.str === 'acero' ? 1.6 : 2.2;
      ctx.beginPath(); ctx.moveTo(xa - 14, ys);
      for (let k = 0; k <= 60; k++) { const u = k / 60; let yy = 0; for (let n = 1; n <= 4; n++) yy += (Math.sin(n * Math.PI * x0) / (n * n)) * Math.sin(n * Math.PI * u) * Math.cos(n * age * 40); ctx.lineTo(xa + u * (xb - xa), ys - amp * yy); }
      ctx.lineTo(xp, ys - 4); ctx.stroke();
      D.line(ctx, xp + 10, ys + 6, xp + 10, H * 0.82, { color: '--metal', width: 1.6 });
      ctx.fillStyle = MC.col('--lego-tan'); ctx.fillRect(xp - 2, H * 0.82, 24, 14 + sim.p.m * 8);
      MC.text(ctx, `${MC.fix(sim.p.m, 1)} kg`, xp - 6, H * 0.82 + 30 + sim.p.m * 8, { size: 11, align: 'right', color: '--ink-2' });
      D.dim(ctx, xa, ys - 30, xb, ys - 30, `L = ${MC.fix(sim.p.L * 100, 0)} cm`, { size: 11 });
      D.phone(ctx, (xa + xb) / 2, H * 0.78, 60, 26, {});
      if (age < 3) for (let k = 1; k <= 3; k++) { ctx.strokeStyle = MC.alpha('--c2', Math.max(0, 0.6 - k * 0.15 - age * 0.2)); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc((xa + xb) / 2, ys + 10, 12 + k * 14 + age * 20, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
      if (age < 3) requestAnimationFrame(() => sim.redraw());
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.42;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: 0, xmax: 2000, ymin: 0, ymax: spec ? Math.max(...spec.a) * 1.15 : 1, xlabel: ['f', 'Hz'], ylabel: ['|A|', ''], mt: 22, title: 'Espectro de audio (8 kHz, 0.5 s)' });
      P.frame();
      if (spec) { P.xy(spec.f, spec.a, { color: '--c5', width: 1.2 }); if (isFinite(f1m)) for (let n = 1; n <= 8; n++) P.vline(n * f1m, { color: n === 1 ? '--accent' : '--ink-3', dash: [3, 4] }); }
      const key = STR[sim.p.str][0];
      let rows, xs, ys2, opt;
      if (sim.p.graf === 'L') { rows = tab.rows.filter((r) => r[0] === key && r[2] === sim.p.m); xs = rows.map((r) => r[5]); ys2 = rows.map((r) => r[4]); opt = { xlabel: ['1/L', '1/m'], ylabel: ['f₁', 'Hz'], title: `f₁ contra 1/L · ${key} · ${MC.fix(sim.p.m, 1)} kg` }; }
      else { rows = tab.rows.filter((r) => r[0] === key && Math.abs(r[1] - sim.p.L) < 1e-6); xs = rows.map((r) => r[3]); ys2 = rows.map((r) => r[6]); opt = { xlabel: ['T', 'N'], ylabel: ['f₁²', 'Hz²'], title: `f₁² contra T · ${key} · L = ${MC.fix(sim.p.L, 2)} m` }; }
      const { f } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, xs, ys2, Object.assign({ prop: true, zeroX: true, zeroY: true }, opt));
      if (f && rows.length >= 3) {
        const mu = sim.p.graf === 'L' ? (sim.p.m * G) / (4 * f.m * f.m) : 1 / (4 * sim.p.L * sim.p.L * f.m);
        const smu = sim.p.graf === 'L' ? (2 * mu * f.sm) / f.m : (mu * f.sm) / f.m;
        sim.set('mu', L.pm(mu * 1e4, smu * 1e4, '×10⁻⁴ kg/m') + (sim.p.graf === 'L' ? ' (con T = mg)' : ''));
      } else sim.set('mu', sim.p.graf === 'L' ? 'agregue 3 largos con esta cuerda y esta masa' : 'agregue 3 masas con esta cuerda y este largo');
    });
  });
})();
