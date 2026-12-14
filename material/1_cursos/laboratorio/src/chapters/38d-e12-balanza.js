/* Práctica E12 · Balanza de corriente */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab, LG = MC.lego;
  const { B, P, TX, BOX } = LG;
  {
    const col = [], tower = [];
    for (let k = 0; k < 4; k++) col.push(B(0, 4, 1 + 3 * k, 2, 4, k % 2 ? '--lego-yellow' : '--lego-red'));
    for (let k = 0; k < 8; k++) tower.push(B(5, 11, 1 + 3 * k, 2, 2, k % 2 ? '--lego-blue' : '--lego-azure'));
    const zt = 13;
    LG.def('balanza-corriente', {
      name: 'Balanza de corriente', rot: 1, aspect: 1.05,
      steps: [
        { note: 'Base de 12×16, columna baja para la celda y torre de ladrillos 2×2 para el brazo que sostiene el alambre.', parts: [P(0, 0, 0, 12, 16, '--lego-dkgray', { name: 'Placa 12×16' })].concat(col, tower) },
        { note: 'Celda de carga en voladizo sobre un ladrillo Technic. En su extremo, la U de acero con los imanes pegados en las caras internas (norte frente a sur).', parts: [TX(0, 5, zt, 1, 8, '--lego-gray', { name: 'Ladrillo Technic 1×8' }), BOX(0.2, 9, zt + 3, 0.8, 5, 2.5, '--metal', { name: 'Celda de carga 1 kg' }), BOX(-1.2, 10.5, zt + 5.5, 3.4, 3, 0.6, '--metal', { name: 'U de acero (base)' }), BOX(-1.2, 10.5, zt + 6.1, 0.6, 3, 4, '--metal', { name: 'U de acero (lado)' }), BOX(1.6, 10.5, zt + 6.1, 0.6, 3, 4, '--metal', { name: 'U de acero (lado)' }), BOX(-0.6, 10.5, zt + 6.6, 0.6, 3, 3, '--magN', { name: 'Imanes 10×10×5 mm (norte)' }), BOX(1.0, 10.5, zt + 6.6, 0.6, 3, 3, '--magS', { name: 'Imanes 10×10×5 mm (sur)' })] },
        { note: 'Brazo Technic sobre la torre, por encima de la U, sin tocarla.', parts: [TX(-0.5, 12, 25, 7.5, 1, '--lego-gray', { name: 'Ladrillo Technic 1×8' })] },
        { note: 'Alambre de cobre rígido en U colgado del brazo: el tramo horizontal atraviesa el hueco entre los imanes, a lo largo de la fila, sin tocar nada.', parts: [MC.legoLine([0.5, 12.5, 25], [0.5, 9.8, 25], '--copper', { lw: 3, name: 'Alambre de cobre de 1.5 mm' }), MC.legoLine([0.5, 9.8, 25], [0.5, 9.8, zt + 8], '--copper', { lw: 3 }), MC.legoLine([0.5, 9.8, zt + 8], [0.5, 14, zt + 8], '--copper', { lw: 3 }), MC.legoLine([0.5, 14, zt + 8], [0.5, 14, 25], '--copper', { lw: 3 })] }
      ]
    });
  }
  const G = MC.K.gPop, RES = [3.3, 4.7, 6.8, 10, 22];
  MC.defineSim('e12-balanza', function (sim) {
    sim.cols2('0.95fr 1.1fr');
    const cs = sim.canvas({ aspect: 0.9, label: 'Imanes, alambre y balanza' });
    const cg = sim.canvas({ aspect: 0.95, label: 'Fuerza contra corriente' });
    const tab = MC.results(sim, ['Pares', '<i>L</i> (cm)', '<i>R</i> (Ω)', '<i>I</i> (A)', '<i>m</i><sub>+</sub> (g)', '<i>m</i><sub>−</sub> (g)', '<i>F</i> (mN)', 'calor (g)'], { decimals: [0, 1, 1, 3, 3, 3, 3, 3], title: 'Fuerza magnética' });
    const BT = 0.25 * (1 + M.gauss(0, 0.05)), DL = 0.12 + M.gauss(0, 0.02), L1 = 1.0;
    let last = null;
    const curr = () => { let I = 0; for (let k = 0; k < 5; k++) I = (5.1 - 0.15 * I) / (sim.p.R + 0.35); return I; };
    sim.group('Montaje');
    sim.slider('n', { label: 'Pares de imanes en fila (10 mm cada uno)', min: 1, max: 4, step: 1, value: 2, fmt: (v) => v + ' → ' + MC.fix(v * L1, 1) + ' cm' });
    sim.select('R', { label: 'Resistencia en serie', options: RES.map((r) => [r, MC.fix(r, 1) + ' Ω']), value: 4.7 });
    sim.group('Medición');
    sim.button('Medir con +I y −I', () => {
      const I = curr() * (1 + M.gauss(0, 0.003)), Fm = BT * I * ((sim.p.n * L1 + DL) / 100) * 1000;   /* mN */
      const heat = 0.12 * I * I * (1 + M.gauss(0, 0.05));
      const mp = Fm / G + heat + M.gauss(0, 0.01), mm = -Fm / G + heat + M.gauss(0, 0.01);
      last = { I, mp, mm };
      tab.add([sim.p.n, sim.p.n * L1, sim.p.R, I, mp, mm, ((mp - mm) / 2) * G, (mp + mm) / 2]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.seg('graf', { label: 'Gráfica', options: [['I', 'F contra I'], ['L', 'pendiente contra L']], value: 'I' });
    sim.out('lec', 'Balanza (+I / −I) · INA219', { hl: true });
    sim.out('pend', 'Pendiente F/I');
    sim.out('B', 'Campo entre los imanes', { hl: true });
    const slopes = () => {
      const out = [];
      for (let n = 1; n <= 4; n++) { const r = tab.rows.filter((x) => x[0] === n); if (r.length >= 3) { const f = L.fitProp(r.map((x) => x[3]), r.map((x) => x[6])); out.push([n * L1, f.m, f.sm]); } }
      return out;
    };
    sim.onDraw(() => {
      sim.set('lec', last ? `${MC.fix(last.mp, 3)} g / ${MC.fix(last.mm, 3)} g · ${MC.fix(last.I, 3)} A` : `pulse «Medir» (I ≈ ${MC.fix(curr(), 2)} A)`);
      /* escena: vista de frente, el alambre sale del dibujo */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h, cx = W * 0.5, cy = H * 0.42, g = 26, hm = 64, wm = 34;
      ctx.fillStyle = MC.col('--metal');
      ctx.fillRect(cx - g / 2 - wm - 10, cy + hm / 2, 2 * wm + g + 20, 10);
      ctx.fillRect(cx - g / 2 - wm - 10, cy - hm / 2, 10, hm + 10); ctx.fillRect(cx + g / 2 + wm, cy - hm / 2, 10, hm + 10);
      ctx.fillStyle = MC.col('--magN'); ctx.fillRect(cx - g / 2 - wm, cy - hm / 2 + 6, wm, hm - 12);
      ctx.fillStyle = MC.col('--magS'); ctx.fillRect(cx + g / 2, cy - hm / 2 + 6, wm, hm - 12);
      MC.text(ctx, 'N', cx - g / 2 - wm / 2, cy + 4, { size: 14, align: 'center', color: '#fff' });
      MC.text(ctx, 'S', cx + g / 2 + wm / 2, cy + 4, { size: 14, align: 'center', color: '#fff' });
      for (const dy of [-18, 0, 18]) D.arrow(ctx, cx - g / 2 + 2, cy + dy, cx + g / 2 - 2, cy + dy, { color: MC.alpha('--c1', 0.6), width: 1, head: 4 });
      D.circle(ctx, cx, cy - 6, 6, { fill: '--copper', color: '--ink-2' });
      ctx.fillStyle = MC.col('--ink'); ctx.beginPath(); ctx.arc(cx, cy - 6, 1.8, 0, 7); ctx.fill();
      D.line(ctx, cx, cy - 12, cx, H * 0.06, { color: MC.alpha('--copper', 0.5), width: 3, dash: [4, 4] });
      MC.text(ctx, 'I sale del dibujo', cx + 10, H * 0.08, { size: 10.5, color: '--ink-3' });
      if (last) { const a = Math.min(40, 8 + 40 * (last.mp - last.mm)); D.arrow(ctx, cx, cy - 14, cx, cy - 14 - a, { color: '--accent', width: 2, head: 6 }); D.arrow(ctx, cx - g / 2 - wm - 26, cy, cx - g / 2 - wm - 26, cy + a, { color: '--accent', width: 2, head: 6 }); MC.text(ctx, 'F', cx + 8, cy - 18 - a / 2, { size: 12, color: '--accent' }); MC.text(ctx, '−F', cx - g / 2 - wm - 46, cy + a / 2, { size: 12, color: '--accent' }); }
      ctx.fillStyle = MC.col('--metal'); ctx.fillRect(W * 0.12, cy + hm / 2 + 10, W * 0.5, 14);
      ctx.fillStyle = MC.col('--lego-red'); ctx.fillRect(W * 0.06, cy + hm / 2 + 24, W * 0.14, H - cy - hm / 2 - 32);
      MC.text(ctx, last ? `${MC.fix(last.mp, 3)} g` : '0.000 g', W * 0.66, H * 0.82, { size: 18, mono: true, color: '--ink' });
      MC.text(ctx, `L = ${MC.fix(sim.p.n * L1, 1)} cm · R = ${MC.fix(sim.p.R, 1)} Ω`, W * 0.66, H * 0.82 + 20, { size: 11, color: '--ink-2' });
      /* gráfica */
      const c2 = cg.ctx;
      D.clear(cg);
      if (sim.p.graf === 'I') {
        const r = tab.rows.filter((x) => x[0] === sim.p.n);
        const { f } = MC.fitPlot(c2, { x: 0, y: 0, w: cg.w, h: cg.h }, r.map((x) => x[3]), r.map((x) => x[6]), { prop: true, zeroX: true, zeroY: true, xr: [0, 1.5], xlabel: ['I', 'A'], ylabel: ['F', 'mN'], title: `F contra I · ${sim.p.n} pares (${MC.fix(sim.p.n * L1, 1)} cm)` });
        sim.set('pend', f && r.length >= 3 ? L.pm(f.m, f.sm, 'mN/A') + ` → B(L+ΔL) ` : 'agregue al menos 3 corrientes');
      } else {
        const s = slopes();
        const { f } = MC.fitPlot(c2, { x: 0, y: 0, w: cg.w, h: cg.h }, s.map((x) => x[0]), s.map((x) => x[1]), { zeroX: true, zeroY: true, xr: [0, 4.5], xlabel: ['L', 'cm'], ylabel: ['F/I', 'mN/A'], title: 'Pendiente F/I contra el largo de los imanes', emptyText: 'mida al menos 3 corrientes con 2 o más largos' });
        sim.set('pend', s.length ? s.map((x) => `${MC.fix(x[0], 0)} cm: ${MC.fix(x[1], 2)}`).join(' · ') : '—');
      }
      const s = slopes();
      if (s.length >= 2) {
        const f = L.fitLine(s.map((x) => x[0]), s.map((x) => x[1]));
        sim.set('B', `${L.pm(f.m / 10, (f.sm || 0) / 10, 'T')} · ΔL = ${MC.fix(f.b / f.m, 2)} cm`);
      } else if (s.length === 1) sim.set('B', `≈ ${MC.fix(s[0][1] / (10 * s[0][0]), 3)} T (sin corregir el borde)`);
      else sim.set('B', '—');
    });
  });
})();
