/* Práctica M10 · Péndulo reversible con una viga Technic */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab, LG = MC.lego;
  const { B, P, TX, BOX } = LG;
  const G = MC.K.gPop;
  {
    const col = (y) => Array.from({ length: 16 }, (_, k) => B(3, y, 1 + 3 * k, 2, 2, k % 2 ? '--lego-yellow' : '--lego-red'));
    const zt = 49, zp = zt + 1.5;
    LG.def('viga-fisica', {
      name: 'Péndulo de viga Technic', rot: 0, aspect: 1.05,
      steps: [
        { note: 'Base de 8×16 y dos columnas de dieciséis ladrillos 2×2, como la torre de M3.', parts: [P(0, 0, 0, 8, 16, '--lego-dkgray', { name: 'Placa 8×16' })].concat(col(0), col(14)) },
        { note: 'Travesaño Technic 1×16 sobre las columnas y un eje horizontal por uno de sus agujeros centrales, con dos bujes.', parts: [TX(3.5, 0, zt, 1, 16, '--lego-gray', { name: 'Ladrillo Technic 1×16' }), MC.legoLine([1, 8, zp], [7, 8, zp], '--lego-dkgray', { lw: 4, name: 'Eje Technic 6' })] },
        { note: 'La viga 1×15 cuelga del eje por el agujero elegido (aquí el 1). El tornillo M3 va en el agujero 12.', parts: [BOX(4.6, 7.6, zp - 36.5, 0.9, 0.8, 37.5, '--lego-red', { name: 'Viga Technic 1×15' }), BOX(4.2, 7.5, zp - 11 * 2.5 - 0.6, 1.8, 1, 1.2, '--metal', { name: 'Tornillo M3 con dos tuercas' })] },
        { note: 'El marco de la fotocompuerta en la base: dos columnas de cuatro ladrillos 2×2; el extremo libre de la viga corta el haz en el punto más bajo.', parts: [3, 11].flatMap((y) => [1, 4, 7, 10].map((z) => B(4, y, z, 2, 2, '--lego-blue', { name: 'Ladrillo 2×2' }))).concat([BOX(4.6, 4.8, 13, 0.8, 0.8, 2, '--chip', { name: 'LED infrarrojo' }), BOX(4.6, 10.4, 13, 0.8, 0.8, 2, '--chip', { name: 'Fototransistor' }), MC.legoLine([5, 5.6, 14], [5, 10.4, 14], '--c2', { lw: 2 })]) }
      ]
    });
  }
  /* viga 1×15: agujeros cada 8 mm, 3.4 g, 120 mm; tornillo de 4 g en el agujero 12 */
  const MB = 3.4e-3, LB = 0.12, MT = 4.0e-3, XT = 0.088, XB = 0.056;
  const MTOT = MB + MT, XCM = (MB * XB + MT * XT) / MTOT;
  const ICM = MB * (LB * LB / 12 + (XB - XCM) ** 2) + MT * ((XT - XCM) ** 2 + 0.5 * 0.003 ** 2);
  const K2 = ICM / MTOT;
  const Tof = (x) => { const d = Math.abs(x - XCM); return 2 * Math.PI * Math.sqrt((K2 + d * d) / (G * d)); };
  MC.defineSim('m10-kater', function (sim) {
    sim.cols2('0.7fr 1.3fr');
    const cs = sim.canvas({ aspect: 0.62, label: 'Viga oscilando' });
    const cg = sim.canvas({ aspect: 1.0, label: 'Periodo y ajustes' });
    const tab = MC.results(sim, ['Agujero', '<i>x</i> (mm)', '<i>d</i> (mm)', '<i>T</i> (s)', '<i>T</i>²<i>d</i> (s²·m)', '<i>d</i>² (m²)'], { decimals: [0, 1, 1, 5, 6, 6], title: 'Periodos (promedio de 20)' });
    const xcmMed = XCM + M.gauss(0, 0.0004);
    let th = 0, T = NaN, nP = 0;
    sim.group('Pivote');
    sim.slider('n', { label: 'Agujero del eje', min: 1, max: 15, step: 1, value: 1, fmt: (v) => String(Math.round(v)), reset: true });
    sim.slider('A', { label: 'Amplitud', min: 2, max: 20, step: 1, value: 4, unit: '°', fmt: (v) => String(Math.round(v)), reset: true });
    sim.button('Agregar a la tabla', () => {
      if (!isFinite(T)) return;
      const x = 0.008 * (sim.p.n - 1), d = Math.abs(x - xcmMed);
      tab.add([sim.p.n, x * 1000, d * 1000, T, T * T * d, d * d]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('T', 'Periodo medido', { hl: true });
    sim.out('cm', 'Centro de masa (equilibrando)');
    sim.out('kat', 'g por Kater (par más parecido)', { hl: true });
    sim.out('lin', 'g y k por T²d contra d²');
    const busy = () => sim.p.n === 12;
    sim.run({
      h: 0.002, startLabel: 'Soltar',
      reset() { th = 0; T = NaN; nP = 0; },
      step() {
        if (busy()) { sim.end(); return; }
        const x = 0.008 * (sim.p.n - 1), T0 = Tof(x) * (1 + (M.rad(sim.p.A) ** 2) / 16);
        th = M.rad(sim.p.A) * Math.cos((2 * Math.PI * sim.t) / T0);
        nP = Math.floor(sim.t / T0);
        if (nP >= 20) { T = T0 * (1 + M.gauss(0, 3e-5)); sim.end(); }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 2) + ' s'
    });
    sim.onDraw(() => {
      sim.set('T', busy() ? 'ese agujero lo ocupa el tornillo' : isFinite(T) ? MC.fix(T, 5) + ' s' : sim.t > 0 ? `contando periodos: ${nP} de 20` : 'pulse «Soltar»');
      sim.set('cm', MC.fix(xcmMed * 1000, 1) + ' mm del agujero 1 (±0.5 mm)');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const sc = (H * 0.8) / 0.13, x0 = 0.008 * (sim.p.n - 1);
      const pv = [W / 2, 12 + (x0 + 0.004) * sc];
      ctx.save(); ctx.translate(pv[0], pv[1]); ctx.rotate(-th);
      /* la viga se dibuja desde el agujero 1 (x = 0) hacia abajo; el pivote está en x0 */
      const top = (-0.004 - x0) * sc, len = LB * sc, wd = 0.0072 * sc;
      ctx.fillStyle = MC.col('--lego-red'); ctx.beginPath(); ctx.roundRect(-wd / 2, top, wd, len, wd / 2); ctx.fill();
      ctx.fillStyle = MC.shade(MC.col('--lego-red'), 0.55);
      for (let k = 0; k < 15; k++) { ctx.beginPath(); ctx.arc(0, (0.008 * k - x0) * sc, wd * 0.25, 0, 7); ctx.fill(); }
      ctx.fillStyle = MC.col('--metal'); ctx.fillRect(-wd * 0.9, (XT - x0) * sc - 4, wd * 1.8, 8);
      D.circle(ctx, 0, (xcmMed - x0) * sc, 4, { fill: '--paper', color: '--ink' });
      ctx.restore();
      D.circle(ctx, pv[0], pv[1], 3.5, { fill: '--lego-dkgray', color: 'none' });
      const yg = pv[1] + (Math.max(LB - 0.004 - x0, x0 + 0.004)) * sc + 6;
      ctx.fillStyle = MC.col('--lego-blue'); ctx.fillRect(pv[0] - 34, yg - 6, 10, 14); ctx.fillRect(pv[0] + 24, yg - 6, 10, 14);
      D.line(ctx, pv[0] - 24, yg, pv[0] + 24, yg, { color: '--c2', width: 1.5, dash: [3, 2] });
      MC.text(ctx, `agujero ${sim.p.n} · ◯ = centro de masa`, 8, H - 8, { size: 11, color: '--ink-2' });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.5;
      const P1 = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: -5, xmax: 120, ymin: 0.4, ymax: 0.8, xlabel: ['x', 'mm'], ylabel: ['T', 's'], mt: 22, title: 'Periodo contra posición del agujero (gris: modelo)' });
      P1.frame();
      P1.vline(xcmMed * 1000, { color: '--ink-3', dash: [3, 3], label: 'c.m.' });
      P1.fn((x) => { const t = Tof(x / 1000); return t < 0.9 ? t : NaN; }, { color: '--ink-3', dash: [5, 4], width: 1.2 });
      P1.scatter(tab.col(1), tab.col(3), { color: '--c1', r: 4 });
      const { f } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, tab.col(5), tab.col(4), { zeroX: true, zeroY: true, xlabel: ['d²', 'm²'], ylabel: ['T²d', 's²·m'], title: 'T²d contra d²' });
      sim.set('lin', f && tab.rows.length >= 3 ? `g = ${L.pm((4 * Math.PI * Math.PI) / f.m, (4 * Math.PI * Math.PI * f.sm) / (f.m * f.m), 'm/s²')} · k = ${MC.fix(Math.sqrt(Math.max(0, f.b / f.m)) * 1000, 1)} mm` : 'agregue al menos 3 agujeros');
      /* Kater: el par (uno a cada lado) con periodos más parecidos */
      let best = null;
      const left = tab.rows.filter((r) => r[1] / 1000 < xcmMed), right = tab.rows.filter((r) => r[1] / 1000 > xcmMed);
      for (const a of left) for (const b of right) { const dT = Math.abs(a[3] - b[3]); if (!best || dT < best.dT) best = { a, b, dT }; }
      if (best) {
        const T1 = best.a[3], T2 = best.b[3], h1m = best.a[2] / 1000, h2m = best.b[2] / 1000;
        const q = (T1 * T1 + T2 * T2) / (2 * (h1m + h2m)) + (T1 * T1 - T2 * T2) / (2 * (h1m - h2m));
        sim.set('kat', `${MC.fix((4 * Math.PI * Math.PI) / q, 3)} m/s² (agujeros ${best.a[0]} y ${best.b[0]}, ΔT = ${MC.fix(best.dT * 1000, 1)} ms)`);
      } else sim.set('kat', 'mida agujeros a los dos lados del centro de masa');
    });
  });
})();
