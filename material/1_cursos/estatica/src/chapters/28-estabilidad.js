/* Capítulo 28 — Estabilidad */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd, g = st.g;
  EM.defineSim('est-bloque', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'h', 'Altura del bloque', 0.2, 2, 0.02, 0.6, 'm');
    EM.sl(sim, 'R', 'Radio del cilindro', 0.2, 1, 0.02, 0.5, 'm');
    EM.sl(sim, 'th', 'Ángulo', -45, 45, 1, 12, '°');
    sim.out('s', 'Posición θ = 0', { hl: true });
    sim.out('d', 'V″(0) / mg = R − h/2');
    sim.onDraw(() => {
      const p = sim.p, R = p.R, h = p.h, th = st.rad(p.th);
      const V = (t) => (R + h / 2) * Math.cos(t) + R * t * Math.sin(t);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.8, x1: 1.8, y0: -0.2, y1: 3.2, box: { x: 0, y: 0, w: cv.w * 0.45, h: cv.h } });
      cd.circle(v, [0, 0.9], R, {});
      /* punto de contacto y centro del bloque al rodar */
      const n = [Math.sin(th), Math.cos(th)], t = [Math.cos(th), -Math.sin(th)];
      const C = [n[0] * (R + h / 2) - t[0] * R * th, 0.9 + n[1] * (R + h / 2) - t[1] * R * th];
      cd.block(v, C, 1.1 * R + 0.2, h, -th, { color: '--accent', alpha: 0.35 });
      cd.joint(v, C, { r: 4.5, fill: '--c2' });
      cd.force(v, C, [0, -0.45], 1, {});
      cd.joint(v, [n[0] * R, 0.9 + n[1] * R], { r: 4, fill: '--c3' });
      const v0 = V(0), span = 0.12;
      const pl = new EM.Plot(cv.ctx, { x: cv.w * 0.47, y: 0, w: cv.w * 0.53, h: cv.h, xmin: -45, xmax: 45, ymin: -span, ymax: span, xlabel: 'θ (°)', ylabel: 'ΔV / mg (m)' });
      pl.frame().fn((a) => V(st.rad(a)) - v0, { color: '--c1' }).dot(p.th, V(th) - v0, { color: '--c2' });
      const q = R - h / 2;
      sim.set('s', Math.abs(q) < 1e-9 ? 'caso límite h = 2R: lo deciden los términos de orden superior' : q > 0 ? 'estable' : 'inestable');
      sim.set('d', EM.fix(q, 3) + ' m');
    });
  });

  EM.defineSim('est-pandeo', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'k', 'Rigidez del resorte de torsión', 2, 35, 0.1, 25, 'N·m/rad');
    EM.sl(sim, 'e', 'Imperfección (inclinación sin carga)', 0, 8, 0.5, 0, '°');
    sim.out('c', 'Rigidez crítica mgL', { hl: true });
    sim.out('eq', 'Equilibrios (• estable, ○ inestable)');
    sim.onDraw(() => {
      const p = sim.p, m = 2, L = 1, e0 = st.rad(p.e);
      const V = (t, k = p.k) => 0.5 * k * (t - e0) ** 2 + m * g * L * Math.cos(t);
      const eq = st.equilibria((t) => V(t), -2.8, 2.8);
      EM.draw.clear(cv);
      const v0 = V(0);
      const pl = new EM.Plot(cv.ctx, { x: 0, y: 0, w: cv.w * 0.5, h: cv.h, xmin: -160, xmax: 160, ymin: -15, ymax: 20, xlabel: 'θ (°)', ylabel: 'V − V(0) (J)' });
      pl.frame().fn((a) => V(st.rad(a)) - v0, { color: '--c1' });
      for (const q of eq) pl.dot(st.deg(q.x), q.V - v0, { color: q.stable ? '--c3' : '--pos' });
      const bf = new EM.Plot(cv.ctx, { x: cv.w * 0.52, y: 0, w: cv.w * 0.48, h: cv.h, xmin: 2, xmax: 35, ymin: -160, ymax: 160, xlabel: 'k (N·m/rad)', ylabel: 'θ de equilibrio (°)' });
      bf.frame();
      for (let k = 2; k <= 35; k += 0.35) for (const q of st.equilibria((t) => V(t, k), -2.8, 2.8, 120)) bf.dot(k, st.deg(q.x), { color: q.stable ? '--c3' : '--pos', r: 1.8 });
      bf.vline(p.k, {});
      sim.set('c', EM.fix(m * g * L, 2) + ' N·m/rad');
      sim.set('eq', eq.map((q) => (q.stable ? '• ' : '○ ') + EM.fix(st.deg(q.x), 1) + '°').join('  '));
    });
  });
})();
