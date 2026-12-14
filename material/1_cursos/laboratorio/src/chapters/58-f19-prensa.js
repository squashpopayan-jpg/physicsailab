/* Práctica F19 · Prensa hidráulica de jeringas */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab, LG = MC.lego;
  const { B, P, TX, BOX } = LG;
  const G = MC.K.gPop;
  {
    const col = (x) => Array.from({ length: 12 }, (_, k) => B(x, 6, 1 + 3 * k, 2, 2, k % 2 ? '--lego-blue' : '--lego-azure'));
    LG.def('prensa', {
      name: 'Prensa hidráulica de jeringas', rot: 0, aspect: 1.15,
      steps: [
        { note: 'Base de 8×20. Dos columnas de doce ladrillos 2×2 a los lados de donde irá la jeringa grande.', parts: [P(0, 0, 0, 20, 8, '--lego-dkgray', { name: 'Placa 8×20' })].concat(col(8), col(14)) },
        { note: 'Las dos jeringas verticales, sujetas con ladrillos alrededor del cuerpo y unidas por la manguera llena de agua.', parts: [BOX(2, 3, 1, 1.5, 1.5, 22, '--lego-trans', { name: 'Jeringa de 5 mL' }), BOX(10.3, 2.3, 1, 3.4, 3.4, 22, '--lego-trans', { name: 'Jeringa de 60 mL' }), MC.legoLine([2.75, 3.75, 1], [12, 4, 1], '--water', { lw: 3, name: 'Manguera de 4 mm' })] },
        { note: 'Travesaño Technic sobre las columnas: sostiene la celda de carga en voladizo, justo sobre el émbolo grande.', parts: [TX(8, 6, 37, 8, 1, '--lego-gray', { name: 'Ladrillo Technic 1×8' }), BOX(10.5, 3, 33, 3, 0.8, 2.5, '--metal', { name: 'Celda de carga 1 kg' }), BOX(11.2, 3.2, 23, 1.6, 1.6, 10, '--lego-white', { name: 'Vástago del émbolo grande' })] },
        { note: 'Un vasito pegado al émbolo pequeño recibe las monedas.', parts: [BOX(2.1, 3.1, 23, 1.3, 1.3, 6, '--lego-white', { name: 'Vástago del émbolo pequeño' }), BOX(1.4, 2.4, 29, 2.7, 2.7, 4, '--lego-orange', { name: 'Vasito con monedas' })] }
      ]
    });
  }
  const SY1 = { 5: ['5 mL (12.0 mm)', 12.0], 10: ['10 mL (14.5 mm)', 14.5] };
  const SY2 = { 20: ['20 mL (19.1 mm)', 19.1], 60: ['60 mL (26.6 mm)', 26.6] };
  MC.defineSim('f19-prensa', function (sim) {
    sim.cols2('0.9fr 1.1fr');
    const cs = sim.canvas({ aspect: 0.9, label: 'Prensa de jeringas' });
    const cg = sim.canvas({ aspect: 0.95, label: 'Fuerza entregada contra aplicada' });
    const tab = MC.results(sim, ['Jeringas', '<i>m</i><sub>1</sub> (g)', '<i>F</i><sub>1</sub> (N)', 'Lectura (g)', '<i>F</i><sub>2</sub> (N)', 'Carga'], { decimals: [0, 0, 4, 1, 3, 0], title: 'Lecturas de la celda' });
    /* fricción de cada émbolo (N), oculta */
    const fr = { 5: 0.06, 10: 0.08, 20: 0.12, 60: 0.17 };
    let last = 20, dir = 1;
    sim.group('Jeringas');
    sim.select('s1', { label: 'Pequeña', options: Object.keys(SY1).map((k) => [k, SY1[k][0]]), value: '5', onInput: () => { last = 0; dir = 1; } });
    sim.select('s2', { label: 'Grande', options: Object.keys(SY2).map((k) => [k, SY2[k][0]]), value: '60', onInput: () => { last = 0; dir = 1; } });
    sim.group('Carga');
    sim.slider('m1', { label: 'Masa sobre el émbolo pequeño (con el vasito)', min: 0, max: 180, step: 10, value: 20, unit: 'g', fmt: (v) => String(Math.round(v)), onInput: (v) => { if (v !== last) { dir = v > last ? 1 : -1; last = v; } } });
    const calc = () => {
      const d1 = SY1[sim.p.s1][1], d2 = SY2[sim.p.s2][1], r = (d2 / d1) ** 2, F1 = (sim.p.m1 / 1000) * G;
      const fb = r * fr[sim.p.s1] + fr[sim.p.s2];
      return { d1, d2, r, F1, F2: Math.max(0, r * F1 - dir * fb) };
    };
    sim.button('Agregar la lectura', () => {
      const rd = calc().F2 / G * 1000 + M.gauss(0, 0.3);
      tab.add([`${sim.p.s1} → ${sim.p.s2} mL`, sim.p.m1, (sim.p.m1 / 1000) * G, rd, (rd / 1000) * G, dir > 0 ? 'subiendo' : 'bajando']);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('rd', 'Lectura de la celda', { hl: true });
    sim.out('id', 'Ideal (A₂/A₁)·F₁');
    sim.out('fit', 'Pendientes y fricción', { hl: true });
    sim.onDraw(() => {
      const { d1, d2, r, F1, F2 } = calc();
      const sat = F2 / G > 1;
      sim.set('rd', sat ? '> 1000 g: la celda se satura' : MC.fix((F2 / G) * 1000, 1) + ' g (' + (dir > 0 ? 'subiendo' : 'bajando') + ')');
      sim.set('id', MC.fix(r * F1, 3) + ' N = ' + MC.fix((r * F1 / G) * 1000, 0) + ' g (cociente ' + MC.fix(r, 2) + ')');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const yb = H * 0.86, s = (H * 0.55) / 0.1, w1 = (d1 / 1000) * s * 1.6, w2 = (d2 / 1000) * s * 1.6;
      const x1 = W * 0.22, x2 = W * 0.65, yl = yb - 0.06 * s;
      for (const [x, w] of [[x1, w1], [x2, w2]]) {
        ctx.fillStyle = MC.alpha('--glass', 0.7); ctx.fillRect(x - w / 2, yb - 0.09 * s, w, 0.09 * s);
        D.fluid(ctx, x - w / 2, yl, w, yb - yl, {});
        ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 2; ctx.strokeRect(x - w / 2, yb - 0.09 * s, w, 0.09 * s);
        ctx.fillStyle = MC.col('--lego-dkgray'); ctx.fillRect(x - w / 2 + 1, yl - 6, w - 2, 6);
        ctx.fillStyle = MC.col('--lego-white'); ctx.fillRect(x - 4, yl - 0.06 * s, 8, 0.06 * s - 6);
      }
      ctx.strokeStyle = MC.alpha('--water', 0.9); ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x1, yb); ctx.lineTo(x1, yb + 12); ctx.lineTo(x2, yb + 12); ctx.lineTo(x2, yb); ctx.stroke();
      /* vasito con monedas */
      const yc = yl - 0.06 * s;
      ctx.fillStyle = MC.col('--lego-orange'); ctx.fillRect(x1 - 18, yc - 26, 36, 26);
      for (let k = 0; k < Math.round(sim.p.m1 / 20); k++) { ctx.fillStyle = MC.col('--c3'); ctx.fillRect(x1 - 12, yc - 6 - k * 3, 24, 2.5); }
      D.arrow(ctx, x1, yc - 60, x1, yc - 30, { color: '--c4', width: 2 });
      MC.text(ctx, `F₁ = ${MC.fix(F1, 3)} N`, x1, yc - 66, { size: 11.5, align: 'center', mono: true, color: '--ink' });
      /* celda de carga sobre el émbolo grande */
      const ycell = yl - 0.06 * s - 4;
      ctx.fillStyle = MC.col('--metal'); ctx.fillRect(x2 - 50, ycell - 14, 100, 14);
      ctx.fillStyle = MC.col('--lego-gray'); ctx.fillRect(x2 + 40, ycell - 30, W * 0.95 - x2 - 40, 16);
      for (let k = 0; k < 8; k++) D.brick2d(ctx, W * 0.86, ycell - 14 + k * 12, 2, 3, 8, k % 2 ? '--lego-blue' : '--lego-azure', { studs: false });
      D.arrow(ctx, x2, ycell + 2, x2, ycell - 40, { color: '--c2', width: 2.4 });
      MC.text(ctx, `F₂ = ${MC.fix(F2, 3)} N`, x2, ycell - 46, { size: 11.5, align: 'center', mono: true, color: sat ? '--warn-ink' : '--ink' });
      /* gráfica */
      const c2 = cg.ctx;
      D.clear(cg);
      const key = `${sim.p.s1} → ${sim.p.s2} mL`, rows = tab.rows.filter((q) => q[0] === key);
      const up = rows.filter((q) => q[5] === 'subiendo'), dn = rows.filter((q) => q[5] === 'bajando');
      const xmax = 1.8, ymax = Math.min(10, r * 1.8 + 0.5);
      const { P: Pl } = MC.fitPlot(c2, { x: 0, y: 0, w: cg.w, h: cg.h }, up.map((q) => q[2]), up.map((q) => q[4]), { xr: [0, xmax], yr: [0, ymax], xlabel: ['F_1', 'N'], ylabel: ['F_2', 'N'], title: `F₂ contra F₁ · ${key} (rojo: subiendo, verde: bajando)`, curve: (x) => r * x, fitColor: '--accent' });
      const fd = dn.length >= 2 ? L.fitLine(dn.map((q) => q[2]), dn.map((q) => q[4])) : null;
      if (fd) Pl.fn(fd.f, { color: '--c3', width: 1.8 });
      Pl.scatter(dn.map((q) => q[2]), dn.map((q) => q[4]), { color: '--c3', r: 4.2 });
      const fu = up.length >= 2 ? L.fitLine(up.map((q) => q[2]), up.map((q) => q[4])) : null;
      if (fu && fd) {
        const mBar = (fu.m + fd.m) / 2, band = (fd.b - fu.b) / 2;
        sim.set('fit', `pendiente ${MC.fix(fu.m, 2)} y ${MC.fix(fd.m, 2)} (ideal ${MC.fix(r, 2)}) · fricción ≈ ${MC.fix(band, 2)} N en el émbolo grande · promedio ${MC.fix(mBar, 2)}`);
      } else sim.set('fit', 'agregue al menos 2 lecturas subiendo y 2 bajando');
    });
  });
})();
