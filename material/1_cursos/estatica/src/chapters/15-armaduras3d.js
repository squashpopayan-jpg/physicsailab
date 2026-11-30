/* Capítulo 15 — Armaduras espaciales y rigidez */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('a3-torre', function (sim) {
    const cv = sim.canvas({ aspect: 1.3 });
    const view = new EM.View3D(sim, cv, { radius: 4, target: [0, 0, 2] });
    const nodes = [[1.5, 1.5, 0], [-1.5, 1.5, 0], [-1.5, -1.5, 0], [1.5, -1.5, 0], [0.8, 0.8, 2], [-0.8, 0.8, 2], [-0.8, -0.8, 2], [0.8, -0.8, 2], [0, 0, 4]];
    const mem = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      mem.push([i, i + 4], [i + 4, j + 4], [i, j + 4], [i + 4, 8]);
    }
    mem.push([4, 6]);
    const sup = [0, 1, 2, 3].flatMap((n) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((dir) => ({ n, dir })));
    EM.sl(sim, 'W', 'Carga vertical en la punta', 0, 50, 1, 20, 'kN');
    EM.sl(sim, 'H', 'Carga lateral (viento)', 0, 30, 1, 10, 'kN');
    EM.sl(sim, 'a', 'Dirección del viento', 0, 360, 5, 0, '°');
    sim.out('n', 'Máxima tracción · máxima compresión', { hl: true });
    sim.out('r', 'Reacciones verticales en las cuatro patas');
    sim.onDraw(() => {
      const p = sim.p, a = st.rad(p.a);
      const K = st.trussStiffness(nodes, mem, sup, [{ n: 8, F: [p.H * Math.cos(a), p.H * Math.sin(a), -p.W] }]);
      view.begin();
      view.poly(nodes.slice(0, 4), { fill: '--ink-3', alpha: 0.1, stroke: '--ink-3' });
      const mx = Math.max(1, ...K.N.map(Math.abs));
      mem.forEach(([i, j], k) => {
        const n = K.N[k], zero = Math.abs(n) < 1e-6;
        view.line(nodes[i], nodes[j], { color: zero ? '--ink-3' : n > 0 ? '--neg' : '--pos', width: zero ? 1 : 1.5 + (5 * Math.abs(n)) / mx, seg: 5 });
      });
      nodes.forEach((q) => view.point(q, { color: '--ink', r: 3 }));
      if (p.H) view.arrow([-Math.cos(a) * 1.5, -Math.sin(a) * 1.5, 4], [0, 0, 4], { color: '--c4', width: 3 });
      if (p.W) view.arrow([0, 0, 5.2], [0, 0, 4.05], { color: '--c2', width: 3 });
      view.render();
      sim.set('n', EM.fix(Math.max(0, ...K.N), 1) + ' kN · ' + EM.fix(Math.min(0, ...K.N), 1) + ' kN');
      sim.set('r', [2, 5, 8, 11].map((i) => EM.fix(K.R[i], 1)).join(' · ') + ' kN');
    });
  });

  EM.defineSim('a3-hiper', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    const nodes = [[0, 0], [4, 0], [0, 3], [4, 3]];
    const mem = [[0, 2], [1, 3], [2, 3], [0, 3], [1, 2], [0, 1]];
    const sup = [{ n: 0, dir: [1, 0] }, { n: 0, dir: [0, 1] }, { n: 1, dir: [0, 1] }];
    EM.sl(sim, 'H', 'Fuerza horizontal arriba', 0, 40, 1, 10, 'kN');
    EM.sl(sim, 'r1', 'Rigidez relativa de la diagonal ↗', 0.01, 5, 0.01, 1);
    EM.sl(sim, 'r2', 'Rigidez relativa de la diagonal ↖', 0.01, 5, 0.01, 1);
    sim.out('d', 'Diagonales ↗ · ↖', { hl: true });
    sim.out('u', 'Desplazamiento horizontal arriba (EA = 10⁵ kN)');
    sim.onDraw(() => {
      const p = sim.p, EA = [1, 1, 1, p.r1, p.r2, 1].map((r) => r * 1e5);
      const K = st.trussStiffness(nodes, mem, sup, [{ n: 2, F: [p.H, 0] }], EA);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -2, x1: 6, y0: -1.6, y1: 4.4 });
      const def = nodes.map((q, i) => [q[0] + K.U[i][0] * 600, q[1] + K.U[i][1] * 600]);
      mem.forEach(([i, j]) => cd.line(v, def[i], def[j], { color: '--ink-3', width: 1, dash: [4, 4] }));
      cd.truss(v, nodes, mem, K.N, { values: false });
      for (const k of [0, 1, 2, 3, 4, 5]) {
        const [i, j] = mem[k], t = k === 4 ? 0.3 : k === 3 ? 0.3 : 0.5;
        cd.tag(v, [nodes[i][0] + (nodes[j][0] - nodes[i][0]) * t, nodes[i][1] + (nodes[j][1] - nodes[i][1]) * t], EM.fix(K.N[k], 2));
      }
      cd.pin(v, [0, 0]); cd.roller(v, [4, 0]);
      if (p.H) cd.force(v, nodes[2], [p.H, 0], 1.2 / 40, { into: true, label: 'H' });
      cd.text(v, [2, -1.4], 'deformada ×600', { color: '--ink-3', size: 11 });
      sim.set('d', EM.fix(K.N[3], 2) + ' kN · ' + EM.fix(K.N[4], 2) + ' kN');
      sim.set('u', EM.fix(K.U[2][0] * 1000, 3) + ' mm');
    });
  });
})();
