/* Práctica E9 · La fuerza entre dos imanes */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab, LG = MC.lego;
  const { B, P, TX, BOX } = LG;
  {
    const col = [], tower = [];
    for (let k = 0; k < 4; k++) col.push(B(0, 4, 1 + 3 * k, 2, 4, k % 2 ? '--lego-yellow' : '--lego-red'));
    for (let k = 0; k < 7; k++) tower.push(B(4, 12, 1 + 3 * k, 2, 2, k % 2 ? '--lego-blue' : '--lego-azure'));
    const zt = 13;
    LG.def('imanes-celda', {
      name: 'Celda de carga con dos imanes', rot: 1, aspect: 1.05,
      steps: [
        { note: 'Base de 12×16, una columna baja de ladrillos 2×4 para la celda y una torre de ladrillos 2×2 para el brazo.', parts: [P(0, 0, 0, 12, 16, '--lego-dkgray', { name: 'Placa 12×16' })].concat(col, tower) },
        { note: 'Ladrillo Technic 1×8 en voladizo con la celda de carga atornillada; el imán de abajo va pegado a una placa redonda en el extremo libre, con el norte hacia arriba.', parts: [TX(0, 5, zt, 1, 8, '--lego-gray', { name: 'Ladrillo Technic 1×8' }), BOX(0.2, 9, zt + 3, 0.8, 5, 2.5, '--metal', { name: 'Celda de carga 1 kg' }), BOX(0.05, 12.9, zt + 5.5, 1.25, 1.25, 1, '--lego-dkgray', { name: 'Imán de neodimio Ø10 × 3 mm' })] },
        { note: 'Placas separadoras sobre la torre: cada una sube el brazo 3.2 mm. Se agregan o se quitan para cambiar la distancia.', parts: [P(4, 12, 22, 2, 2, '--lego-yellow', { name: 'Placa 2×2 (separador)' }), P(4, 12, 23, 2, 2, '--lego-yellow', { name: 'Placa 2×2 (separador)' }), P(4, 12, 24, 2, 2, '--lego-yellow', { name: 'Placa 2×2 (separador)' })] },
        { note: 'Brazo Technic sobre las placas, hasta quedar encima de la celda; el otro imán va pegado debajo, con el norte hacia abajo: los dos se repelen.', parts: [TX(-0.4, 13, 25, 7, 1, '--lego-gray', { name: 'Ladrillo Technic 1×8' }), BOX(0.05, 12.9, 24, 1.25, 1.25, 1, '--lego-dkgray', { name: 'Imán de neodimio Ø10 × 3 mm' })] }
      ]
    });
  }
  const MAG = { d8: ['Ø8 × 3 mm', 0.008], d10: ['Ø10 × 3 mm', 0.010], d12: ['Ø12 × 3 mm', 0.012] };
  const T = 0.003, MU0 = 4e-7 * Math.PI, G = MC.K.gPop, PL = 0.0032;
  MC.defineSim('e9-imanes', function (sim) {
    sim.cols2('0.8fr 1.2fr');
    const cs = sim.canvas({ aspect: 1.05, label: 'Imanes sobre la celda' });
    const cg = sim.canvas({ aspect: 0.95, label: 'Gráfica logarítmica' });
    const tab = MC.results(sim, ['Imanes', 'Placas', '<i>z</i> (mm)', '<i>r</i> = <i>z</i>+<i>t</i> (mm)', '<i>F</i> (g)', 'ln(<i>z</i>/m)', 'ln(<i>r</i>/m)', 'ln(<i>F</i>/N)'], { decimals: [0, 0, 1, 1, 2, 3, 3, 3], title: 'Fuerza contra separación' });
    const BR = {}; for (const k in MAG) BR[k] = 1.25 * (1 + M.gauss(0, 0.03));
    const force = (z) => { const D0 = MAG[sim.p.mag][1], q = (BR[sim.p.mag] / MU0) * (Math.PI * D0 * D0) / 4; return ((MU0 * q * q) / (4 * Math.PI)) * (1 / (z * z) - 2 / (z + T) ** 2 + 1 / (z + 2 * T) ** 2); };
    sim.group('Montaje');
    sim.seg('mag', { label: 'Par de imanes', options: Object.keys(MAG).map((k) => [k, MAG[k][0]]), value: 'd10' });
    sim.slider('n', { label: 'Placas de separación entre las caras', min: 2, max: 16, step: 1, value: 4, fmt: (v) => v + ' × 3.2 mm' });
    sim.group('Medición');
    sim.button('Leer la celda y agregar', () => {
      const z = sim.p.n * PL, g = read();
      if (g > 900) return;
      tab.add([MAG[sim.p.mag][0], sim.p.n, z * 1000, (z + T) * 1000, g, Math.log(z), Math.log(z + T), Math.log((g / 1000) * G)]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.seg('eje', { label: 'Eje horizontal', options: [['z', 'ln z (entre caras)'], ['r', 'ln r (entre centros)']], value: 'z' });
    sim.out('F', 'Lectura de la celda (promedio de 10)', { hl: true });
    sim.out('pend', 'Pendiente (puntos con z ≥ 2D)', { hl: true });
    sim.out('m', 'Momento magnético y remanencia');
    let last = NaN;
    const read = () => { last = ((force(sim.p.n * PL) / G) * 1000) * (1 + M.gauss(0, 0.004)) + M.gauss(0, 0.02); return last; };
    sim.onDraw(() => {
      const z = sim.p.n * PL, g = read(), D0 = MAG[sim.p.mag][1];
      sim.set('F', g > 900 ? '¡más de 900 g! quite el brazo: la celda se sobrecarga' : MC.fix(g, 2) + ' g');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h, s = (H * 0.5) / 0.06, cx = W * 0.42, yb = H * 0.72;
      ctx.fillStyle = MC.col('--lego-red'); ctx.fillRect(W * 0.04, yb, W * 0.12, H - yb - 8);
      ctx.fillStyle = MC.col('--lego-gray'); ctx.fillRect(W * 0.04, yb - 16, W * 0.2, 16);
      ctx.fillStyle = MC.col('--metal'); ctx.fillRect(W * 0.16, yb - 30, cx - W * 0.16 + D0 * s * 0.6, 14);
      const hm = T * s, wm = D0 * s, yl = yb - 30 - hm, yu = yl - z * s - hm;
      D.magnet(ctx, cx, yl + hm / 2, hm, wm, Math.PI / 2, { labels: false });
      D.magnet(ctx, cx, yu + hm / 2, hm, wm, -Math.PI / 2, { labels: false });
      MC.text(ctx, 'N', cx, yl + hm / 2 - 1, { size: 10, align: 'center', color: '#fff' });
      MC.text(ctx, 'N', cx, yu + hm / 2 + 3, { size: 10, align: 'center', color: '#fff' });
      const xt = W * 0.78;
      ctx.fillStyle = MC.col('--lego-blue'); ctx.fillRect(xt - 14, yu - 14 - sim.p.n * PL * 0 , 28, H - 8 - yu + 14);
      for (let k = 0; k < sim.p.n; k++) { ctx.fillStyle = MC.col(k % 2 ? '--lego-yellow' : '--lego-orange'); ctx.fillRect(xt - 14, yu - 14 - (k + 1) * PL * s, 28, PL * s - 0.6); }
      const ya = yu - 14 - sim.p.n * PL * s;
      ctx.fillStyle = MC.col('--lego-gray'); ctx.fillRect(cx - wm / 2 - 8, ya - 14, xt + 14 - (cx - wm / 2 - 8), 14);
      D.line(ctx, cx, ya, cx, yu, { color: '--lego-dkgray', width: 3 });
      D.dim(ctx, cx + wm / 2 + 18, yu + hm, cx + wm / 2 + 18, yl, `z = ${MC.fix(z * 1000, 1)} mm`, { size: 11 });
      if (g < 900) D.arrow(ctx, cx, yl + hm + 4, cx, yl + hm + 4 + Math.min(60, 8 + 12 * Math.log10(1 + g)), { color: '--accent', width: 2.2, head: 7 });
      MC.text(ctx, g > 900 ? '> 900 g' : `${MC.fix(g, 2)} g`, W * 0.06, H * 0.08, { size: 16, mono: true, color: g > 900 ? '--danger' : '--ink' });
      MC.text(ctx, `${MAG[sim.p.mag][0]} · placas: ${sim.p.n}`, W * 0.06, H * 0.08 + 20, { size: 11, color: '--ink-2' });
      /* gráfica */
      const c2 = cg.ctx;
      D.clear(cg);
      const key = MAG[sim.p.mag][0], rows = tab.rows.filter((r) => r[0] === key), ix = sim.p.eje === 'z' ? 5 : 6;
      const xs = rows.map((r) => r[ix]), ys = rows.map((r) => r[7]);
      const far = rows.filter((r) => r[2] / 1000 >= 2 * D0);
      const fl = far.length >= 3 ? L.fitLine(far.map((r) => r[ix]), far.map((r) => r[7])) : null;
      MC.fitPlot(c2, { x: 0, y: 0, w: cg.w, h: cg.h }, xs, ys, { xr: [-5.4, -2.8], yr: [-8, 2.5], xlabel: [sim.p.eje === 'z' ? 'ln(z/m)' : 'ln(r/m)', ''], ylabel: ['ln(F/N)', ''], title: `ln F contra ${sim.p.eje === 'z' ? 'ln z' : 'ln r'} · ${key}`, curve: fl ? fl.f : null, emptyText: 'agregue lecturas desde 16 placas hasta 2' });
      if (fl) {
        sim.set('pend', `${L.pm(fl.m, fl.sm, '')} (${far.length} puntos)`);
        const ms = far.map((r) => Math.sqrt((2 * Math.PI * Math.exp(r[7]) * (r[3] / 1000) ** 4) / (3 * MU0))), mm = M.mean(ms);
        const V = (Math.PI * D0 * D0 * T) / 4;
        sim.set('m', `m = ${MC.fix(mm, 3)} A·m² · B<sub>r</sub> = μ₀m/V = ${MC.fix((MU0 * mm) / V, 2)} T`);
      } else { sim.set('pend', 'agregue al menos 3 lecturas con z ≥ ' + MC.fix(2 * D0 * 1000, 0) + ' mm'); sim.set('m', '—'); }
    });
  });
})();
