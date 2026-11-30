/* Capítulo 4 — Partícula en el plano */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd, D = EM.draw, g = st.g;
  EM.defineSim('part-cables', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'm', 'Masa', 10, 200, 1, 100, 'kg');
    EM.sl(sim, 'a', 'Ángulo α (izquierdo)', 3, 85, 1, 30, '°');
    EM.sl(sim, 'b', 'Ángulo β (derecho)', 3, 85, 1, 45, '°');
    sim.out('T', 'T₁ · T₂', { hl: true });
    sim.out('r', 'T₁/W · T₂/W');
    sim.onDraw(() => {
      const a = st.rad(sim.p.a), b = st.rad(sim.p.b), W = sim.p.m * g;
      const T1 = (W * Math.cos(b)) / Math.sin(a + b), T2 = (W * Math.cos(a)) / Math.sin(a + b);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -4, x1: 4, y0: -1.8, y1: 2.6, box: { x: 0, y: 0, w: cv.w * 0.62, h: cv.h } });
      const O = [0, 0];
      const end = (t, sg) => { const L = Math.min(2.2 / Math.max(Math.sin(t), 1e-3), 3.6 / Math.cos(t)); return [sg * L * Math.cos(t), L * Math.sin(t)]; };
      const A = end(a, -1), B = end(b, 1);
      cd.line(v, O, A, { color: '--ink-2', width: 2 }); cd.line(v, O, B, { color: '--ink-2', width: 2 });
      cd.ground(v, [A[0] - 0.35, A[1]], [A[0] + 0.35, A[1]], -1); cd.ground(v, [B[0] - 0.35, B[1]], [B[0] + 0.35, B[1]], -1);
      cd.line(v, O, [0, -0.6], { color: '--ink-2', width: 2 });
      cd.block(v, [0, -1], 0.9, 0.8, 0, { color: '--surface-3' });
      cd.text(v, [0, -1], sim.p.m + ' kg', { size: 12 });
      cd.angle(v, A, 0, -a, 26, 'α'); cd.angle(v, B, Math.PI, Math.PI + b, 26, 'β');
      /* polígono de fuerzas cerrado */
      const m = Math.max(T1, T2, W);
      const w = cd.view(cv, { x0: -1.2, x1: 1.2, y0: -1.2, y1: 1.2, box: { x: cv.w * 0.63, y: 0, w: cv.w * 0.36, h: cv.h } });
      const k = 1.6 / m, p0 = [0, 0.8], p1 = [0, 0.8 - W * k], p2 = [p1[0] + T2 * Math.cos(b) * k, p1[1] + T2 * Math.sin(b) * k];
      const off = [-(p2[0] / 2), (-(Math.min(p1[1], p2[1]) + Math.max(p0[1], p2[1])) / 2)];
      const q = [p0, p1, p2].map((z) => [z[0] + off[0], z[1] + off[1]]);
      const arrow = (a1, b1, c, t) => { const P = w.P(a1), Q = w.P(b1); D.arrow(cv.ctx, P[0], P[1], Q[0], Q[1], { color: c, width: 2.6, head: 11 }); cd.text(w, [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2], t, { color: c, weight: 600 }); };
      arrow(q[0], q[1], '--c2', 'W'); arrow(q[1], q[2], '--c3', 'T₂'); arrow(q[2], q[0], '--c1', 'T₁');
      cd.text(w, [0, -1.12], 'triángulo de fuerzas', { size: 11, color: '--ink-3' });
      sim.set('T', EM.fix(T1, 1) + ' N · ' + EM.fix(T2, 1) + ' N');
      sim.set('r', EM.fix(T1 / W, 2) + ' · ' + EM.fix(T2 / W, 2));
    });
  });

  EM.defineSim('part-poleas', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    sim.seg('n', { label: 'Tramos que sostienen la carga', options: [[1, '1'], [2, '2'], [3, '3'], [4, '4']], value: 2 });
    EM.sl(sim, 'W', 'Carga', 100, 2000, 10, 800, 'N');
    EM.sl(sim, 'eta', 'Rendimiento por polea', 0.8, 1, 0.01, 1);
    EM.sl(sim, 'h', 'Subir la carga', 0, 1.5, 0.05, 0.5, 'm');
    sim.out('F', 'Fuerza al halar', { hl: true });
    sim.out('s', 'Cuerda recogida · trabajo');
    sim.onDraw(() => {
      const p = sim.p, n = p.n;
      /* tensiones T, ηT, η²T… en los tramos que sostienen */
      let sum = 0;
      for (let i = 0; i < n; i++) sum += Math.pow(p.eta, n === 1 ? 0 : i + 1);
      const F = p.W / sum;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -3, x1: 3, y0: -3.2, y1: 1 });
      cd.ground(v, [-2, 0.6], [2, 0.6], -1);
      const yb = -2 + p.h * 0.7, xs = Array.from({ length: n }, (_, i) => -0.9 + (1.8 * (i + 0.5)) / n);
      xs.forEach((x, i) => {
        cd.line(v, [x, 0.3], [x, yb + 0.2], { color: '--c1', width: 2 });
        cd.circle(v, [x, i % 2 ? yb + 0.2 : 0.3], 0.14);
        cd.text(v, [x, (yb + 0.3) / 2], EM.fix(F * Math.pow(p.eta, n === 1 ? 0 : i + 1), 0), { size: 11, mono: true, color: '--c1' });
      });
      cd.line(v, [0, 0.6], [xs[0], 0.3], { color: '--ink-3' });
      cd.block(v, [0, yb], 2.2, 0.35, 0, {});
      cd.force(v, [0, yb - 0.18], [0, -p.W], 0.7 / 2000, { label: 'W' });
      cd.line(v, [xs[0], 0.3], [1.8, 0.3], { color: '--c1', width: 2 });
      cd.line(v, [1.8, 0.3], [1.8, -1.3], { color: '--c1', width: 2 });
      cd.force(v, [1.8, -1.3], [0, -F], 1.2 / 2000, { color: '--c3', label: 'F' });
      sim.set('F', EM.fix(F, 1) + ' N (ventaja ' + EM.fix(p.W / F, 2) + ')');
      sim.set('s', EM.fix(n * p.h, 2) + ' m · ' + EM.fix(F * n * p.h, 0) + ' J para dar ' + EM.fix(p.W * p.h, 0) + ' J');
    });
  });

  EM.defineSim('part-resortes', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'W', 'Peso', 0, 400, 5, 100, 'N');
    EM.sl(sim, 'k', 'Rigidez de cada resorte', 100, 2000, 50, 500, 'N/m');
    sim.out('y', 'Descenso del centro', { hl: true });
    sim.out('T', 'Fuerza en cada resorte · ángulo');
    const f = (y, k) => 2 * k * (Math.hypot(1, y) - 1) * (y / Math.hypot(1, y));
    sim.onDraw(() => {
      const p = sim.p, y = p.W > 0 ? EM.M.bisect((q) => f(q, p.k) - p.W, 0, 10) : 0;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.4, x1: 1.4, y0: -1.7, y1: 0.4, box: { x: 0, y: 0, w: cv.w * 0.45, h: cv.h } });
      for (const s of [-1, 1]) { const A = v.P([s, 0]), B = v.P([0, -y]); D.zigzag(cv.ctx, A[0], A[1], B[0], B[1], { n: 8 }); cd.joint(v, [s, 0]); }
      cd.line(v, [-1, 0], [1, 0], { color: '--ink-3', dash: [4, 4], width: 1 });
      cd.joint(v, [0, -y], { r: 5, fill: '--c2' });
      cd.force(v, [0, -y], [0, -p.W], 0.6 / 400, { label: 'W' });
      const pl = new EM.Plot(cv.ctx, { x: cv.w * 0.47, y: 0, w: cv.w * 0.53, h: cv.h, xmin: 0, xmax: 1.2, ymin: 0, ymax: 400, xlabel: 'descenso y/L₀', ylabel: 'W (N)' });
      pl.frame().fn((q) => f(q, p.k), { color: '--c1' }).fn((q) => p.k * q ** 3, { color: '--ink-3', dash: [5, 4] });
      pl.dot(y, p.W, { color: '--c2' });
      pl.legend([{ label: 'exacta', color: '--c1' }, { label: 'k y³/L₀²', color: '--ink-3', dash: [5, 4] }], 'tl');
      const L = Math.hypot(1, y);
      sim.set('y', EM.fix(y, 4) + ' m');
      sim.set('T', EM.fix(p.k * (L - 1), 1) + ' N · ' + EM.fix(st.deg(Math.atan(y)), 1) + '°');
    });
  });
})();
