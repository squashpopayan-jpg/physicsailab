/* Capítulo 17 — Centroides */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('cen-placa', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    let hole = [60, 50], add = [200, 20], v;
    EM.sl(sim, 'r', 'Radio del agujero', 0, 45, 1, 25, 'mm');
    EM.sl(sim, 'h', 'Alto del rectángulo añadido', 0, 80, 1, 40, 'mm');
    sim.out('c', 'Centroide (x̄, ȳ)', { hl: true });
    sim.out('A', 'Área neta');
    EM.pointer(cv, {
      down: (px, py) => {
        if (Math.hypot(v.X(hole[0]) - px, v.Y(hole[1]) - py) < Math.max(18, sim.p.r * v.s)) return 'h';
        const p = v.inv(px, py);
        return p[0] > 200 && p[0] < 260 && p[1] > add[1] && p[1] < add[1] + sim.p.h ? 'a' : null;
      },
      move: (k, px, py) => {
        const p = v.inv(px, py);
        if (k === 'h') hole = [Math.max(sim.p.r, Math.min(200 - sim.p.r, p[0])), Math.max(sim.p.r, Math.min(100 - sim.p.r, p[1]))];
        else add = [200, Math.max(-20, Math.min(100, p[1] - sim.p.h / 2))];
        sim.redraw();
      },
      hover: () => 'grab'
    });
    sim.onDraw(() => {
      const r = sim.p.r, h = sim.p.h;
      const parts = [st.rect(0, 0, 200, 100)];
      if (r) parts.push(Object.assign(st.circle(hole[0], hole[1], r), { sign: -1 }));
      if (h) parts.push(st.rect(200, add[1], 60, h));
      const c = st.composite(parts);
      EM.draw.clear(cv);
      v = cd.view(cv, { x0: -30, x1: 290, y0: -40, y1: 140 });
      cd.fill(v, [[0, 0], [200, 0], [200, 100], [0, 100]], { color: '--accent', alpha: 0.25 });
      if (h) cd.fill(v, [[200, add[1]], [260, add[1]], [260, add[1] + h], [200, add[1] + h]], { color: '--c3', alpha: 0.3 });
      if (r) cd.circle(v, hole, r, { fill: '--canvas' });
      cd.line(v, [c.cx, -25], [c.cx, 125], { color: '--c2', dash: [4, 4], width: 1 });
      cd.line(v, [-20, c.cy], [280, c.cy], { color: '--c2', dash: [4, 4], width: 1 });
      cd.joint(v, [c.cx, c.cy], { r: 6, fill: '--c2' });
      cd.text(v, [c.cx, c.cy], 'G', { dx: 12, dy: -12, weight: 700 });
      sim.set('c', '(' + EM.fix(c.cx, 2) + ', ' + EM.fix(c.cy, 2) + ') mm');
      sim.set('A', EM.fix(c.A, 0) + ' mm²');
    });
  });

  const SHAPE = [[0, 0], [5, 0.5], [6, 3], [4, 3.2], [3.5, 6], [1, 5], [0.8, 2.5]];
  EM.defineSim('cen-plomada', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    sim.select('p', { label: 'Colgar del vértice', options: SHAPE.map((_, i) => [i, 'vértice ' + (i + 1)]), value: 4 });
    sim.button('Marcar la plomada', () => { if (!marks.includes(sim.p.p)) marks.push(sim.p.p); });
    sim.button('Borrar marcas', () => { marks.length = 0; });
    const marks = [];
    sim.out('G', 'Centroide calculado', { hl: true });
    sim.onDraw(() => {
      const G = st.polygon(SHAPE), P = SHAPE[sim.p.p];
      /* giro que lleva PG a la vertical hacia abajo */
      const ang = -Math.PI / 2 - Math.atan2(G.cy - P[1], G.cx - P[0]);
      const rot = (q) => { const dx = q[0] - P[0], dy = q[1] - P[1]; return [dx * Math.cos(ang) - dy * Math.sin(ang), dx * Math.sin(ang) + dy * Math.cos(ang)]; };
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -6, x1: 6, y0: -7, y1: 1 });
      cd.fill(v, SHAPE.map(rot), { color: '--accent', alpha: 0.25 });
      for (const m of marks) {
        const Q = SHAPE[m], u = st.unit([G.cx - Q[0], G.cy - Q[1]]);
        cd.line(v, rot(Q), rot([Q[0] + u[0] * 5.5, Q[1] + u[1] * 5.5]), { color: '--c3', width: 1.8 });
      }
      cd.line(v, [0, 0], [0, -6.8], { color: '--ink-3', dash: [5, 4] });
      cd.ground(v, [-0.6, 0.35], [0.6, 0.35], -1);
      cd.line(v, [0, 0.35], [0, 0], { color: '--ink' });
      SHAPE.forEach((q, i) => cd.text(v, rot(q), String(i + 1), { size: 11, color: '--ink-3' }));
      cd.joint(v, rot([G.cx, G.cy]), { r: 5, fill: '--c2' });
      cd.joint(v, [0, 0], { r: 4, fill: '--ink' });
      sim.set('G', '(' + EM.fix(G.cx, 3) + ', ' + EM.fix(G.cy, 3) + ') · área ' + EM.fix(G.A, 2));
    });
  });

  EM.defineSim('cen-franjas', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'N', 'Número de franjas', 2, 60, 1, 8);
    EM.sl(sim, 'n', 'Exponente n', 1, 8, 0.5, 2);
    sim.out('a', 'Aproximado (x̄, ȳ) · área', { hl: true });
    sim.out('e', 'Exacto (x̄, ȳ) · área');
    sim.onDraw(() => {
      const b = 3, h = 2, n = sim.p.n, N = sim.p.N, f = (x) => h * (1 - Math.pow(x / b, n));
      const pl = new EM.Plot(cv.ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: 3.2, ymin: 0, ymax: 2.3, xlabel: 'x (m)', ylabel: 'y (m)' });
      EM.draw.clear(cv);
      pl.frame();
      let A = 0, Qy = 0, Qx = 0;
      const dx = b / N;
      for (let i = 0; i < N; i++) {
        const x = (i + 0.5) * dx, y = f(x);
        A += y * dx; Qy += x * y * dx; Qx += (y / 2) * y * dx;
        pl.xy([i * dx, i * dx, (i + 1) * dx, (i + 1) * dx], [0, y, y, 0], { color: '--c1', width: 1, fill: '--c1', base: 0 });
      }
      pl.fn(f, { color: '--ink', to: b });
      const Ax = (b * h * n) / (n + 1);
      const xe = (h * b * b * (0.5 - 1 / (n + 2))) / Ax;
      const ye = (h * h * b * (1 - 2 / (n + 1) + 1 / (2 * n + 1))) / (2 * Ax);
      pl.dot(Qy / A, Qx / A, { color: '--c2', label: 'G' });
      sim.set('a', '(' + EM.fix(Qy / A, 4) + ', ' + EM.fix(Qx / A, 4) + ') · ' + EM.fix(A, 4));
      sim.set('e', '(' + EM.fix(xe, 4) + ', ' + EM.fix(ye, 4) + ') · ' + EM.fix(Ax, 4));
    });
  });
})();
