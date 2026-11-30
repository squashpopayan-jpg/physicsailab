/* Capítulo 16 — Marcos y máquinas */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('mar-arco', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'h', 'Flecha del arco', 0.8, 5, 0.1, 3, 'm');
    EM.sl(sim, 'x', 'Posición horizontal de la carga', 0, 8, 0.1, 2, 'm');
    EM.sl(sim, 'P', 'Carga', 0, 30, 1, 12, 'kN');
    sim.out('A', 'Reacción en A', { hl: true });
    sim.out('B', 'Reacción en B');
    sim.out('C', 'Fuerza en la articulación C');
    sim.onDraw(() => {
      const p = sim.p, h = p.h, left = p.x <= 4, y = left ? (h * p.x) / 4 : (h * (8 - p.x)) / 4;
      const x = st.multibody(2, [
        { on: [[0, 1]], r: [0, 0], f: [1, 0] }, { on: [[0, 1]], r: [0, 0], f: [0, 1] },
        { on: [[1, 1]], r: [8, 0], f: [1, 0] }, { on: [[1, 1]], r: [8, 0], f: [0, 1] },
        { on: [[0, 1], [1, -1]], r: [4, h], f: [1, 0] }, { on: [[0, 1], [1, -1]], r: [4, h], f: [0, 1] }
      ], [{ body: left ? 0 : 1, r: [p.x, y], F: [0, -p.P] }]);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -2.4, x1: 10.4, y0: -2.4, y1: 6.4 });
      cd.beam(v, [0, 0], [4, h], { width: 10 }); cd.beam(v, [4, h], [8, 0], { width: 10 });
      cd.pin(v, [0, 0]); cd.pin(v, [8, 0]); cd.joint(v, [4, h], { r: 6 });
      cd.force(v, [p.x, y], [0, -p.P], 2 / 30, { into: true, label: 'P' });
      const k = 2.4 / Math.max(10, Math.hypot(x[0], x[1]), Math.hypot(x[2], x[3]));
      for (const [pt, R, n] of [[[0, 0], [x[0], x[1]], 'A'], [[8, 0], [x[2], x[3]], 'B']]) {
        if (st.norm(R) < 1e-9) continue;
        cd.force(v, pt, R, k, { into: true, color: '--c1', label: n });
        const u = st.unit(R);
        cd.line(v, pt, st.add(pt, st.scale(u, 9)), { color: '--c1', dash: [3, 6], width: 1 });
      }
      sim.set('A', '(' + EM.fix(x[0], 2) + ', ' + EM.fix(x[1], 2) + ') kN');
      sim.set('B', '(' + EM.fix(x[2], 2) + ', ' + EM.fix(x[3], 2) + ') kN');
      sim.set('C', EM.fix(Math.hypot(x[4], x[5]), 2) + ' kN');
    });
  });

  EM.defineSim('mar-alicate', function (sim) {
    const cv = sim.canvas({ aspect: 2.2 });
    EM.sl(sim, 'P', 'Fuerza de la mano', 10, 300, 5, 100, 'N');
    EM.sl(sim, 'a', 'Brazo de la mano', 80, 250, 5, 150, 'mm');
    EM.sl(sim, 'b', 'Distancia del objeto al pasador', 8, 60, 1, 30, 'mm');
    sim.out('Q', 'Fuerza sobre el objeto', { hl: true });
    sim.out('R', 'Fuerza en el pasador · ventaja mecánica');
    sim.onDraw(() => {
      const p = sim.p, Q = (p.P * p.a) / p.b;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -90, x1: 270, y0: -80, y1: 80 });
      for (const s of [1, -1]) {
        cd.beam(v, [-70, -10 * s], [0, 0], { width: 14 });
        cd.beam(v, [0, 0], [p.a, 22 * s], { width: 9 });
        cd.force(v, [p.a, 22 * s], [0, -s * p.P], 40 / 300, { into: true, label: 'P' });
        cd.force(v, [-p.b, (-10 * s * p.b) / 70], [0, -s * Math.min(Q, 3000)], 40 / 3000, { color: '--c1', into: false });
      }
      cd.circle(v, [-p.b, 0], 7, { fill: '--c4' });
      cd.joint(v, [0, 0], { r: 6, fill: '--ink' });
      cd.dim(v, [-p.b, -55], [0, -55], 'b', 0); cd.dim(v, [0, -55], [p.a, -55], 'a', 0);
      sim.set('Q', EM.fix(Q, 0) + ' N');
      sim.set('R', EM.fix(p.P + Q, 0) + ' N · ' + EM.fix(Q / p.P, 2));
    });
  });

  EM.defineSim('mar-marco', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 't', 'Altura relativa del travesaño', 0.1, 0.85, 0.01, 0.4);
    EM.sl(sim, 'x', 'Posición de la carga sobre la pata izquierda (relativa)', 0.05, 1, 0.01, 0.75);
    EM.sl(sim, 'P', 'Carga', 0, 1000, 10, 600, 'N');
    sim.out('T', 'Fuerza en el travesaño (+ tracción)', { hl: true });
    sim.out('N', 'Reacciones del piso: izq · der');
    sim.out('C', 'Fuerza en la articulación superior');
    sim.onDraw(() => {
      const p = sim.p, A = [0, 0], B = [4, 0], C = [2, 4];
      const D = [A[0] + (C[0] - A[0]) * p.t, C[1] * p.t], E = [4 - 2 * p.t, 4 * p.t];
      const L = [2 * p.x, 4 * p.x];
      const x = st.multibody(2, [
        { on: [[0, 1]], r: A, f: [0, 1] }, { on: [[1, 1]], r: B, f: [0, 1] },
        { on: [[0, 1], [1, -1]], r: C, f: [1, 0] }, { on: [[0, 1], [1, -1]], r: C, f: [0, 1] },
        { on: [[0, 1]], r: D, f: [1, 0] }, { on: [[1, -1]], r: E, f: [1, 0] }
      ], [{ body: 0, r: L, F: [0, -p.P] }]);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.2, x1: 5.2, y0: -1, y1: 4.7 });
      cd.ground(v, [-0.8, -0.05], [4.8, -0.05], 1);
      cd.beam(v, A, C, { width: 10 }); cd.beam(v, B, C, { width: 10 });
      cd.line(v, D, E, { color: '--ink', width: 4 });
      for (const q of [C, D, E]) cd.joint(v, q, { r: 5 });
      cd.force(v, L, [0, -p.P], 1 / 1000, { into: true, label: 'P' });
      cd.force(v, A, [0, x[0]], 0.9 / 1000, { into: true, color: '--c1', label: EM.fix(x[0], 0) });
      cd.force(v, B, [0, x[1]], 0.9 / 1000, { into: true, color: '--c1', label: EM.fix(x[1], 0) });
      sim.set('T', EM.fix(x[4], 1) + ' N');
      sim.set('N', EM.fix(x[0], 1) + ' · ' + EM.fix(x[1], 1) + ' N');
      sim.set('C', EM.fix(Math.hypot(x[2], x[3]), 1) + ' N');
    });
  });
})();
