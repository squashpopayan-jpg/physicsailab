/* Práctica F12 · Botella de Mariotte */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab, LG = MC.lego;
  const { B, P, BOX } = LG;
  const G = MC.K.gPop;
  {
    const col = [];
    for (let k = 0; k < 8; k++) col.push(B(2, 1, 1 + 3 * k, 4, 2, k % 2 ? '--lego-yellow' : '--lego-red'), B(2, 5, 1 + 3 * k, 4, 2, k % 2 ? '--lego-yellow' : '--lego-red'));
    const jet = [];
    for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6; jet.push(MC.legoLine([4, 8 + 13 * t0, 29 * (1 - t0 * t0) + 1], [4, 8 + 13 * t1, 29 * (1 - t1 * t1) + 1], '--water', { lw: 2.5 })); }
    LG.def('mariotte', {
      name: 'Botella de Mariotte', rot: 0, aspect: 1.1,
      dims: [{ a: [0, 8, 0], b: [0, 8, 30], label: 'y', off: 0 }],
      steps: [
        { note: 'Base de 8×24 y una torre de dos columnas de ladrillos 2×4 (aquí 8 ladrillos = 76.8 mm).', parts: [P(0, 0, 0, 8, 24, '--lego-dkgray', { name: 'Placa 8×24' })].concat(col) },
        { note: 'Plataforma de 8×8 arriba de la torre.', parts: [P(0, 0, 25, 8, 8, '--lego-gray', { name: 'Placa 8×8' })] },
        { note: 'La botella tapada, con el orificio hacia la bandeja. El pitillo atraviesa la tapa sellada con plastilina.', parts: [BOX(1, 1, 26, 6, 6, 60, '--lego-trans', { name: 'Botella de 1.5 L con orificio de 3 mm' }), BOX(3.5, 3.5, 86, 1, 1, 4, '--lego-blue', { name: 'Tapa con plastilina' }), MC.legoLine([4, 4, 96], [4, 4, 52], '--lego-white', { lw: 3, name: 'Pitillo rígido (se desliza)' })] },
        { note: 'El chorro cae en la bandeja con la regla; para pesar, el recipiente sobre la celda de carga se pone donde cae el chorro.', parts: jet.concat([BOX(2, 12, 1, 4, 12, 2, '--lego-azure', { name: 'Bandeja con regla' }), BOX(2.5, 19, 3, 3, 3, 8, '--lego-trans', { name: 'Recipiente sobre la celda' })]) }
      ]
    });
  }
  const ORI = { 2: 2.0, 3: 3.0, 4: 4.0 };
  MC.defineSim('f12-mariotte', function (sim) {
    sim.cols2('1fr 1.05fr');
    const cs = sim.canvas({ aspect: 0.9, label: 'Botella y chorro' });
    const cg = sim.canvas({ aspect: 1.15, label: 'Coeficientes' });
    const tab = MC.results(sim, ['<i>d</i> (mm)', '<i>h</i> (cm)', '<i>y</i> (cm)', '<i>R</i> (cm)', '<i>Q</i> (mL/s)', '4<i>hy</i> (cm²)', '<i>A</i>√(2<i>gh</i>) (mL/s)'], { decimals: [0, 1, 1, 1, 2, 0, 2], title: 'Alcances y caudales' });
    const Cv = 0.972 + M.gauss(0, 0.004), Cc = { 2: 0.63 + M.gauss(0, 0.01), 3: 0.625 + M.gauss(0, 0.01), 4: 0.62 + M.gauss(0, 0.01) };
    const hist = new MC.History(['m'], { minDt: 0, max: 200 });
    let nS = -1, fitQ = null, Rread = NaN;
    sim.group('Montaje');
    sim.slider('h', { label: 'Profundidad del orificio bajo el pitillo <i>h</i>', min: 2, max: 24, step: 0.5, value: 12, unit: 'cm', fmt: (v) => MC.fix(v, 1), reset: true });
    sim.slider('y', { label: 'Altura del orificio sobre la mesa <i>y</i>', min: 10, max: 40, step: 0.96, value: 20.2, unit: 'cm', fmt: (v) => MC.fix(v, 1), reset: true });
    sim.select('d', { label: 'Orificio', options: [[2, '2 mm'], [3, '3 mm'], [4, '4 mm']], value: 3, reset: true });
    sim.group('Registro');
    sim.button('Agregar a la tabla', () => {
      if (!fitQ) return;
      const d = +sim.p.d, A = (Math.PI * d * d) / 4 / 1e6, h = sim.p.h / 100;
      tab.add([d, sim.p.h, sim.p.y, Rread, fitQ.m, 4 * sim.p.h * sim.p.y, A * Math.sqrt(2 * G * h) * 1e6]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('R', 'Alcance leído en la regla', { hl: true });
    sim.out('Q', 'Caudal (pendiente de la masa)', { hl: true });
    sim.out('cv', 'C<sub>v</sub> (de R² contra 4hy)');
    sim.out('cd', 'C<sub>d</sub> y C<sub>c</sub> (este orificio)');
    const phys = () => {
      const d = +sim.p.d, A = (Math.PI * d * d) / 4 / 1e6, h = sim.p.h / 100, v = Cv * Math.sqrt(2 * G * h);
      return { v, Q: Cc[d] * A * v, R: v * Math.sqrt((2 * sim.p.y) / 100 / G) };
    };
    sim.run({
      h: 0.01, startLabel: 'Medir 10 s',
      reset() { hist.clear(); nS = -1; fitQ = null; Rread = NaN; },
      step() {
        const k = Math.floor(sim.t * 10), ph = phys();
        if (k !== nS) { nS = k; hist.push(sim.t, { m: ph.Q * 1e6 * sim.t + M.gauss(0, 0.25) }, true); }
        if (sim.t >= 10) { fitQ = L.fitLine(hist.d.t, hist.d.m); Rread = Math.round((ph.R * 100 + M.gauss(0, 0.25)) * 10) / 10; sim.end(); }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 1) + ' s'
    });
    sim.onDraw(() => {
      const ph = phys();
      sim.set('R', isFinite(Rread) ? MC.fix(Rread, 1) + ' cm' : 'pulse «Medir 10 s»');
      sim.set('Q', fitQ ? L.pm(fitQ.m, fitQ.sm, 'mL/s') : sim.t > 0 ? 'midiendo…' : '—');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const yT = H - 24, s = (H * 0.86) / 0.72;
      const yo = yT - (sim.p.y / 100) * s, xb = W * 0.08, bw = 0.09 * s;
      /* torre */
      for (let k = 0; (k + 1) * 0.0096 * s <= yT - yo - 0.03 * s; k++) D.brick2d(ctx, xb + bw * 0.25, yT - (k + 1) * 0.0096 * s, 2, 3, (bw * 0.5) / 2, k % 2 ? '--lego-yellow' : '--lego-red', { studs: false });
      const yBot = yo + 0.03 * s, yTop = yBot - 0.26 * s, yW = yTop + 0.03 * s;
      ctx.fillStyle = MC.col('--lego-gray'); ctx.fillRect(xb - 4, yBot, bw + 8, 4);
      D.fluid(ctx, xb, yW, bw, yBot - yW, {});
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 2; ctx.strokeRect(xb, yTop, bw, yBot - yTop);
      ctx.fillStyle = MC.col('--lego-blue'); ctx.fillRect(xb + bw * 0.3, yTop - 8, bw * 0.4, 8);
      /* pitillo: su extremo está h por encima del orificio */
      const ytube = yo - (sim.p.h / 100) * s;
      ctx.strokeStyle = MC.col('--ink-3'); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(xb + bw * 0.5, yTop - 30); ctx.lineTo(xb + bw * 0.5, Math.max(yW + 4, ytube)); ctx.stroke();
      if (ytube < yW) MC.text(ctx, 'el pitillo quedó fuera del agua', xb, yTop - 40, { size: 11, color: '--warn-ink' });
      else {
        ctx.fillStyle = MC.alpha('--paper', 0.9);
        for (let k = 0; k < 4; k++) { const yy = ytube - ((sim.t * 60 + k * 25) % Math.max(10, ytube - yW)); ctx.beginPath(); ctx.arc(xb + bw * 0.5 + (k % 2 ? 3 : -3), yy, 3, 0, 7); ctx.fill(); }
      }
      D.dim(ctx, xb - 12, ytube, xb - 12, yo, 'h', { size: 12 });
      /* chorro */
      const xo = xb + bw, tf = Math.sqrt((2 * sim.p.y) / 100 / G), pts = [];
      for (let k = 0; k <= 30; k++) { const t = (k / 30) * tf; pts.push([xo + ph.v * t * s, yo + 0.5 * G * t * t * s]); }
      ctx.strokeStyle = MC.alpha('--water', 0.9); ctx.lineWidth = 2 + +sim.p.d * 0.6;
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      /* mesa, regla y recipiente sobre la celda */
      D.ground(ctx, 0, yT, W, {});
      for (let c = 0; c <= 60; c += 5) { const x = xo + (c / 100) * s; if (x > W - 4) break; D.line(ctx, x, yT, x, yT - (c % 10 ? 4 : 8), { color: '--ink-2' }); if (c % 10 === 0) MC.text(ctx, String(c), x, yT + 14, { size: 9.5, align: 'center', mono: true, color: '--ink-3' }); }
      const xr = xo + ph.R * s;
      const fill = hist.n ? Math.min(1, hist.last('m') / 120) : 0;
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 1.5; ctx.strokeRect(xr - 16, yT - 30, 32, 26);
      ctx.fillStyle = MC.alpha('--water', 0.55); ctx.fillRect(xr - 15, yT - 5 - 24 * fill, 30, 24 * fill);
      ctx.fillStyle = MC.col('--metal'); ctx.fillRect(xr - 22, yT - 4, 44, 4);
      D.dim(ctx, xo, yo - 14, xr, yo - 14, `R ≈ ${MC.fix(ph.R * 100, 0)} cm`, { size: 11 });
      D.dim(ctx, W - 14, yo, W - 14, yT, 'y', { size: 12 });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.5;
      const { f: fv } = MC.fitPlot(c2, { x: 0, y: 0, w: cg.w, h: h1 }, tab.col(5), tab.rows.map((r) => r[3] * r[3]), { prop: true, zeroX: true, zeroY: true, xlabel: ['4hy', 'cm²'], ylabel: ['R²', 'cm²'], title: 'R² contra 4hy: pendiente C_v²', curve: (x) => x });
      const rows = tab.rows.filter((r) => r[0] === +sim.p.d);
      const { f: fd } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, rows.map((r) => r[6]), rows.map((r) => r[4]), { prop: true, zeroX: true, zeroY: true, xlabel: ['A√(2gh)', 'mL/s'], ylabel: ['Q', 'mL/s'], title: `Q contra el caudal ideal (orificio de ${sim.p.d} mm)`, curve: (x) => x });
      const cv = fv && tab.rows.length >= 2 ? Math.sqrt(fv.m) : NaN;
      sim.set('cv', isFinite(cv) ? L.pm(cv, fv.sm / (2 * cv)) : 'agregue al menos 2 puntos');
      sim.set('cd', fd && rows.length >= 2 ? `C<sub>d</sub> = ${L.pm(fd.m, fd.sm)}` + (isFinite(cv) ? ` · C<sub>c</sub> = ${MC.fix(fd.m / cv, 3)}` : '') : 'agregue al menos 2 puntos con este orificio');
    });
  });
})();
