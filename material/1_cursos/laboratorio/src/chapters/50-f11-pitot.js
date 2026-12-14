/* Práctica F11 · Tubo de Pitot y manómetro inclinado */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop, RA = 0.98, DN = 0.04, B = 5.0, X0 = 0.006;
  const LIQ = { alcohol: ['Alcohol (789 kg/m³)', 789], agua: ['Agua (997 kg/m³)', 997] };
  const vc = (x, U0) => U0 * Math.min(1, (B * DN) / Math.max(1e-3, x - X0));
  MC.defineSim('f11-pitot', function (sim) {
    sim.cols2('1.2fr 1fr');
    const cs = sim.canvas({ aspect: 0.8, label: 'Chorro, Pitot y manómetro' });
    const cg = sim.canvas({ aspect: 1.05, label: 'Velocidad en el eje' });
    const tab = MC.results(sim, ['<i>x</i> (cm)', 'θ (°)', '<i>L</i> (mm)', '<i>v</i> (m/s)', '1/<i>v</i> (s/m)'], { decimals: [1, 0, 1, 2, 4], title: 'Recorrido por el eje del chorro' });
    const U0 = { baja: 8.5 + M.gauss(0, 0.2), alta: 13.5 + M.gauss(0, 0.3) };
    let Lm = 0, turb = 0;
    sim.group('Montaje');
    sim.slider('x', { label: 'Distancia a la boquilla <i>x</i>', min: 2, max: 60, step: 1, value: 10, unit: 'cm', fmt: (v) => String(Math.round(v)) });
    sim.slider('th', { label: 'Ángulo del manómetro θ', min: 5, max: 60, step: 1, value: 12, unit: '°', fmt: (v) => String(Math.round(v)) });
    sim.select('liq', { label: 'Líquido del manómetro', options: Object.keys(LIQ).map((k) => [k, LIQ[k][0]]), value: 'alcohol' });
    sim.seg('vel', { label: 'Secador', options: [['baja', 'Velocidad baja'], ['alta', 'Velocidad alta']], value: 'alta' });
    sim.button('Agregar a la tabla', () => {
      if (Lm > 295) return;
      const Lr = Math.round(Lm * 2) / 2, v = Math.sqrt((2 * LIQ[sim.p.liq][1] * G * (Lr / 1000) * Math.sin(M.rad(sim.p.th))) / RA);
      tab.add([sim.p.x, sim.p.th, Lr, v, 1 / v]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('L', 'Lectura del menisco', { hl: true });
    sim.out('v', 'Velocidad calculada (ρ = 0.98 kg/m³)');
    sim.out('fit', 'Ajuste lejano (x ≥ 25 cm)');
    const target = () => { const v = vc(sim.p.x / 100, U0[sim.p.vel]); return (0.5 * RA * v * v) / (LIQ[sim.p.liq][1] * G * Math.sin(M.rad(sim.p.th))) * 1000; };
    sim.run({
      h: 0.02, autoplay: true, speeds: false,
      reset() { Lm = target(); },
      step(h) {
        /* turbulencia más fuerte fuera del núcleo; la manguera amortigua con τ ≈ 0.4 s */
        turb += (M.gauss(0, 1) * (sim.p.x > 20 ? 0.12 : 0.04) - turb) * Math.min(1, h / 0.3);
        Lm += (target() * (1 + turb) - Lm) * Math.min(1, h / 0.4);
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 0) + ' s'
    });
    sim.onDraw(() => {
      const rl = LIQ[sim.p.liq][1], sth = Math.sin(M.rad(sim.p.th));
      const v = Math.sqrt(Math.max(0, (2 * rl * G * (Lm / 1000) * sth) / RA));
      sim.set('L', Lm > 295 ? 'fuera de la regla: aumente el ángulo' : MC.fix(Lm, 1) + ' mm');
      sim.set('v', MC.fix(v, 2) + ' m/s');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const ya = H * 0.28, xb = Math.max(64, W * 0.14), s = (W * 0.97 - xb) / 0.62;
      /* cono del chorro */
      ctx.fillStyle = MC.alpha('--c1', 0.12);
      ctx.beginPath(); ctx.moveTo(xb, ya - (DN / 2) * s); ctx.lineTo(xb + 0.62 * s, ya - 0.11 * 0.62 * s - (DN / 2) * s); ctx.lineTo(xb + 0.62 * s, ya + 0.11 * 0.62 * s + (DN / 2) * s); ctx.lineTo(xb, ya + (DN / 2) * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = MC.alpha('--c1', 0.18);
      ctx.beginPath(); ctx.moveTo(xb, ya - (DN / 2) * s); ctx.lineTo(xb + B * DN * s, ya); ctx.lineTo(xb, ya + (DN / 2) * s); ctx.closePath(); ctx.fill();
      for (let k = 0; k < 10; k++) {
        const u = (k / 10 + sim.t * 0.6) % 1, xx = u * 0.6, vv = vc(xx, U0[sim.p.vel]) / U0[sim.p.vel];
        D.arrow(ctx, xb + xx * s, ya + ((k % 3) - 1) * 6, xb + xx * s + 18 * vv, ya + ((k % 3) - 1) * 6, { color: '--c1', width: 1.2, head: 5 });
      }
      /* secador */
      ctx.fillStyle = MC.col('--lego-dkgray');
      ctx.fillRect(xb - 56, ya - 20, 56, 40); ctx.fillRect(xb - 42, ya + 20, 16, 36);
      MC.text(ctx, 'secador', xb - 54, ya - 26, { size: 10.5, color: '--ink-3' });
      /* Pitot */
      const xp = xb + (sim.p.x / 100) * s;
      ctx.strokeStyle = MC.col('--ink'); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(xp, ya); ctx.lineTo(xp + 26, ya); ctx.lineTo(xp + 26, H * 0.5); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xp + 8, ya - 4); ctx.lineTo(xp + 32, ya - 4); ctx.lineTo(xp + 32, H * 0.5); ctx.stroke();
      D.circle(ctx, xp + 16, ya - 4, 1.6, { fill: '--paper', color: '--ink' });
      D.dim(ctx, xb, ya + 40, xp, ya + 40, `x = ${sim.p.x} cm`, { size: 11 });
      /* manómetro inclinado sobre la rampa */
      const th = M.rad(sim.p.th), x1 = W * 0.18, y1 = H * 0.9, len = W * 0.68;
      const ex = x1 + len * Math.cos(th), ey = y1 - len * Math.sin(th);
      ctx.fillStyle = MC.col('--lego-blue');
      ctx.beginPath(); ctx.moveTo(x1, y1 + 6); ctx.lineTo(ex, ey + 6); ctx.lineTo(ex, y1 + 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = MC.alpha('--glass', 0.9); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(ex, ey); ctx.stroke();
      const frac = Math.min(1, (40 + Math.min(Lm, 300)) / 340);
      ctx.strokeStyle = MC.col('--c4'); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + frac * len * Math.cos(th), y1 - frac * len * Math.sin(th)); ctx.stroke();
      const z0 = 40 / 340;
      D.line(ctx, x1 + z0 * len * Math.cos(th) - 6 * Math.sin(th), y1 - z0 * len * Math.sin(th) - 6 * Math.cos(th), x1 + z0 * len * Math.cos(th) + 6 * Math.sin(th), y1 - z0 * len * Math.sin(th) + 6 * Math.cos(th), { color: '--ink-2', width: 1.5 });
      ctx.fillStyle = MC.alpha('--c4', 0.6); ctx.fillRect(x1 - 26, y1 - 12, 24, 18);
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 1; ctx.strokeRect(x1 - 26, y1 - 16, 24, 22);
      D.line(ctx, xp + 26, H * 0.5, x1 - 14, y1 - 16, { color: '--ink-3', width: 1.5 });
      D.line(ctx, xp + 32, H * 0.5, ex + 4, ey - 4, { color: '--ink-3', width: 1.5, dash: [4, 3] });
      D.angle(ctx, x1, y1 + 6, 34, 0, th, { label: `${sim.p.th}°`, math: false, size: 11 });
      MC.text(ctx, `L = ${Lm > 295 ? '> 300' : MC.fix(Lm, 0)} mm`, x1 - 26, y1 - 30, { size: 12, mono: true, color: '--ink' });
      /* gráfica */
      const c2 = cg.ctx;
      D.clear(cg);
      const far = tab.rows.filter((r) => r[0] >= 25), near = tab.rows.filter((r) => r[0] < 25);
      const { P, f } = MC.fitPlot(c2, { x: 0, y: 0, w: cg.w, h: cg.h }, far.map((r) => r[0]), far.map((r) => r[4]), { xlabel: ['x', 'cm'], ylabel: ['1/v', 's/m'], title: '1/v contra x (azul: ajuste; gris: núcleo)', xr: [0, 60], yr: [0, 0.4], emptyText: tab.rows.length ? '' : 'Agregue mediciones a la tabla' });
      P.scatter(near.map((r) => r[0]), near.map((r) => r[4]), { color: '--ink-3', r: 4 });
      if (f && far.length >= 3) {
        const BUD = 1 / (100 * f.m);   /* pendiente en (s/m)/cm → B·U₀·D en m²/s */
        sim.set('fit', `B·U₀·D = ${MC.fix(BUD, 3)} m²/s · x₀ = ${MC.fix(-f.b / f.m, 1)} cm`);
      } else sim.set('fit', 'agregue al menos 3 puntos con x ≥ 25 cm');
    });
  });
})();
