/* Práctica E10 · Condensador de papel aluminio */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab, LG = MC.lego;
  const { B, P, BOX } = LG;
  {
    const pil = (n, z0) => { const out = []; for (const [x, y] of [[0, 0], [19, 0], [0, 19], [19, 19]]) for (let k = 0; k < n; k++) out.push(P(x, y, z0 + k, 1, 1, '--lego-yellow', { name: 'Placa 1×1' })); return out; };
    LG.def('condensador', {
      name: 'Condensador de placas con separadores LEGO', rot: 0, aspect: 1.2,
      steps: [
        { note: 'Base de 20×20 y la placa de abajo: cartón con papel aluminio liso hacia arriba.', parts: [P(0, 0, 0, 20, 20, '--lego-dkgray', { name: 'Placa 20×20' }), BOX(1.3, 1.3, 1, 17.4, 17.4, 0.6, '--lego-tan', { name: 'Cartón de 15 cm' }), BOX(1.6, 1.6, 1.6, 16.8, 16.8, 0.1, '--metal', { name: 'Papel aluminio' })] },
        { note: 'Cuatro columnas de placas 1×1 en las esquinas, fuera del aluminio. Cada placa agrega 3.2 mm de separación (aquí, dos).', parts: pil(2, 1) },
        { note: 'La placa de arriba, con el aluminio hacia abajo, apoyada en las columnas. Un libro liviano encima evita que se arquee.', parts: [BOX(1.6, 1.6, 3, 16.8, 16.8, 0.1, '--metal', { name: 'Papel aluminio' }), BOX(1.3, 1.3, 3.1, 17.4, 17.4, 0.6, '--lego-tan', { name: 'Cartón de 15 cm' })] },
        { note: 'Caimanes: la placa de abajo a tierra y la de arriba al nodo entre la resistencia de 10 MΩ y el GPIO 34.', parts: [MC.legoLine([18.6, 10, 1.3], [24, 10, 1], '--wire-k', { lw: 2, name: 'Cable a tierra' }), MC.legoLine([18.6, 12, 3.6], [24, 12, 1], '--wire-y', { lw: 2, name: 'Cable al GPIO 34' }), BOX(24, 8, 0, 3, 6, 1, '--lego-black', { name: 'ESP32' })] }
      ]
    });
  }
  const E0 = 8.854e-12, PL = 0.0032;
  MC.defineSim('e10-condensador', function (sim) {
    sim.cols2('1fr 1.1fr');
    const cs = sim.canvas({ aspect: 0.9, label: 'Placas y circuito' });
    const cg = sim.canvas({ aspect: 0.95, label: 'Carga y ajuste' });
    const tab = MC.results(sim, ['Lado (cm)', 'Placas', '<i>d</i> (mm)', '1/<i>d</i> (1/m)', '<i>t</i> (µs)', '<i>C</i> (pF)'], { decimals: [0, 0, 1, 1, 1, 2], title: 'Capacidad contra separación' });
    const R = 10e6 * (1 + M.gauss(0, 0.01)), CP = 20e-12 * (1 + M.gauss(0, 0.1)), VU = 0.62 + M.gauss(0, 0.02), CREF = 100e-12 * (1 + M.gauss(0, 0.02));
    const KL = Math.log(1 / (1 - VU));
    let t0 = NaN, t100 = NaN, tl = NaN, cl = 'nada';
    const cPlates = (s, d) => { const a = s / Math.sqrt(Math.PI); return (E0 * s * s) / d + E0 * a * (Math.log((16 * Math.PI * a) / d) - 1); };
    const dReal = () => sim.p.n * PL + 0.00005 * Math.abs(M.gauss(0, 1));
    const meas = (c) => R * (c + CP) * KL * 1e6 * (1 + M.gauss(0, 0.002)) + M.gauss(0, 0.2);
    sim.group('Montaje');
    sim.select('lado', { label: 'Lado de las placas', options: [[0.10, '10 cm'], [0.15, '15 cm'], [0.20, '20 cm']], value: 0.15 });
    sim.slider('n', { label: 'Placas LEGO en cada columna', min: 1, max: 6, step: 1, value: 2, fmt: (v) => v + ' × 3.2 mm' });
    sim.group('Medición (100 ciclos)');
    sim.button('Medir sin nada', () => { cl = 'nada'; tl = t0 = meas(0); sim.redraw(); });
    sim.button('Medir con 100 pF', () => { cl = 'ref'; tl = t100 = meas(CREF); sim.redraw(); });
    sim.button('Medir las placas y agregar', () => {
      cl = 'placas'; const d = sim.p.n * PL; tl = meas(cPlates(sim.p.lado, dReal()));
      if (isFinite(t0) && isFinite(t100)) tab.add([sim.p.lado * 100, sim.p.n, d * 1000, 1 / d, tl, (100 * (tl - t0)) / (t100 - t0)]);
      sim.redraw();
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('cal', 'Calibración', { hl: true });
    sim.out('t', 'Última lectura');
    sim.out('e0', 'ε₀ = pendiente / A', { hl: true });
    sim.out('b', 'Ordenada (capacidad del borde)');
    sim.onDraw(() => {
      const s = sim.p.lado, d = sim.p.n * PL;
      sim.set('cal', isFinite(t0) && isFinite(t100) ? `t₀ = ${MC.fix(t0, 1)} µs · t₁₀₀ = ${MC.fix(t100, 1)} µs` : isFinite(t0) ? `t₀ = ${MC.fix(t0, 1)} µs · falta medir con 100 pF` : 'mida sin nada y con 100 pF');
      sim.set('t', isFinite(tl) ? `${MC.fix(tl, 1)} µs (${cl === 'nada' ? 'sin nada' : cl === 'ref' ? '100 pF' : 'placas'})` + (cl === 'placas' && !(isFinite(t0) && isFinite(t100)) ? ' · falta calibrar' : '') : '—');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h, wp = W * 0.34 + (s - 0.1) * W * 2.2, x0 = W * 0.06, yb = H * 0.72, sc = 3.2;
      const gap = sim.p.n * PL * 1000 * sc;
      ctx.fillStyle = MC.col('--lego-dkgray'); ctx.fillRect(x0 - 6, yb + 8, wp + 12, 8);
      ctx.fillStyle = MC.col('--lego-tan'); ctx.fillRect(x0, yb, wp, 8); ctx.fillRect(x0, yb - gap - 10, wp, 8);
      ctx.fillStyle = MC.col('--metal'); ctx.fillRect(x0 + 6, yb - 2, wp - 12, 2); ctx.fillRect(x0 + 6, yb - gap - 2, wp - 12, 2);
      for (const xx of [x0, x0 + wp - 8]) for (let k = 0; k < sim.p.n; k++) { ctx.fillStyle = MC.col(k % 2 ? '--lego-orange' : '--lego-yellow'); ctx.fillRect(xx, yb - (k + 1) * PL * 1000 * sc, 8, PL * 1000 * sc - 0.6); }
      for (let i = 1; i < 8; i++) { const xx = x0 + (wp * i) / 8; D.arrow(ctx, xx, yb - gap + 2, xx, yb - 4, { color: MC.alpha('--c1', 0.5), width: 1, head: 4 }); }
      D.dim(ctx, x0 + wp + 30, yb - gap, x0 + wp + 30, yb - 2, `d = ${MC.fix(d * 1000, 1)} mm`, { size: 11 });
      MC.text(ctx, `lado ${MC.fix(s * 100, 0)} cm · ε₀A/d = ${MC.fix((E0 * s * s) / d * 1e12, 1)} pF`, x0, H - 10, { size: 11, color: '--ink-2' });
      const ex = W * 0.7, ey = H * 0.06;
      ctx.fillStyle = MC.col('--lego-black'); ctx.fillRect(ex, ey, W * 0.26, H * 0.2);
      MC.text(ctx, 'ESP32', ex + W * 0.13, ey + H * 0.08, { size: 12, align: 'center', color: '#fff' });
      MC.text(ctx, 'GPIO 25 → 10 MΩ → GPIO 34', ex + W * 0.13, ey + H * 0.14, { size: 9, align: 'center', color: '#ddd' });
      D.resistor(ctx, ex + W * 0.03, ey + H * 0.2, ex + W * 0.03, yb - gap - 30, { label: '10 MΩ' });
      D.line(ctx, ex + W * 0.03, yb - gap - 30, x0 + wp * 0.8, yb - gap - 30, { color: '--wire-y', width: 1.6 });
      D.line(ctx, x0 + wp * 0.8, yb - gap - 30, x0 + wp * 0.8, yb - gap - 10, { color: '--wire-y', width: 1.6 });
      D.line(ctx, x0 + wp * 0.5, yb + 8, x0 + wp * 0.5, yb + 30, { color: '--wire-k', width: 1.6 });
      D.line(ctx, x0 + wp * 0.5, yb + 30, ex + W * 0.2, yb + 30, { color: '--wire-k', width: 1.6 });
      D.line(ctx, ex + W * 0.2, yb + 30, ex + W * 0.2, ey + H * 0.2, { color: '--wire-k', width: 1.6 });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.36, tau = isFinite(tl) ? tl / KL : 0;
      const P1 = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: 0, xmax: 1500, ymin: 0, ymax: 3.5, xlabel: ['t', 'µs'], ylabel: ['V', 'V'], mt: 22, title: 'Carga a través de 10 MΩ (umbral del GPIO 34)' });
      P1.frame();
      P1.hline(3.3 * VU, { color: '--ink-3', dash: [4, 3], label: 'umbral' });
      if (tau > 0) { P1.fn((t) => 3.3 * (1 - Math.exp(-t / tau)), { color: '--c2', width: 1.6 }); P1.vline(tl, { color: '--accent', dash: [3, 3], label: MC.fix(tl, 0) + ' µs' }); }
      const rows = tab.rows.filter((r) => Math.abs(r[0] - s * 100) < 0.01);
      const { f } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, rows.map((r) => r[3]), rows.map((r) => r[5]), { zeroX: true, zeroY: true, xr: [0, 340], xlabel: ['1/d', '1/m'], ylabel: ['C', 'pF'], title: `C contra 1/d · placas de ${MC.fix(s * 100, 0)} cm` });
      if (f && rows.length >= 3) {
        const a = s / Math.sqrt(Math.PI), kb = (dd) => E0 * a * (Math.log((16 * Math.PI * a) / dd) - 1) * 1e12;
        sim.set('e0', L.pm((f.m * 1e-12) / (s * s) * 1e12, (f.sm * 1e-12) / (s * s) * 1e12, '×10⁻¹² F/m'));
        sim.set('b', `${L.pm(f.b, f.sb, 'pF')} · Kirchhoff: ${MC.fix(kb(0.0192), 1)}–${MC.fix(kb(0.0032), 1)} pF`);
      } else { sim.set('e0', 'calibre y agregue al menos 3 separaciones'); sim.set('b', '—'); }
    });
  });
})();
