/* Capítulo 13 — Armaduras: nodos */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('arm-editor', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    const nodes = [[0, 0], [4, 0], [8, 0], [2, 2.4], [6, 2.4]];
    const mem = [[0, 1], [1, 2], [0, 3], [3, 1], [1, 4], [4, 2], [3, 4]];
    const sup = [{ n: 0, dir: [1, 0] }, { n: 0, dir: [0, 1] }, { n: 2, dir: [0, 1] }];
    let v;
    EM.sl(sim, 'P', 'Carga en el nodo central inferior', 0, 100, 5, 40, 'kN');
    EM.sl(sim, 'a', 'Dirección de la carga (0 = abajo)', -90, 90, 5, 0, '°');
    EM.sl(sim, 'Q', 'Carga en el nodo superior izquierdo', 0, 100, 5, 20, 'kN');
    sim.out('n', 'Barra más solicitada', { hl: true });
    sim.out('r', 'Reacciones (A_x, A_y, C_y)');
    const hit = (px, py) => { const i = [3, 4].find((k) => Math.hypot(v.X(nodes[k][0]) - px, v.Y(nodes[k][1]) - py) < 18); return i === undefined ? null : { i }; };
    EM.pointer(cv, {
      down: hit,
      move: (h, px, py) => { const q = v.inv(px, py); nodes[h.i] = [Math.max(0.3, Math.min(7.7, q[0])), Math.max(0.4, Math.min(4, q[1]))]; sim.redraw(); },
      hover: (px, py) => !!hit(px, py)
    });
    sim.onDraw(() => {
      const a = st.rad(sim.p.a), F = [sim.p.P * Math.sin(a), -sim.p.P * Math.cos(a)];
      const J = st.trussJoints(nodes, mem, sup, [{ n: 1, F }, { n: 3, F: [0, -sim.p.Q] }]);
      EM.draw.clear(cv);
      v = cd.view(cv, { x0: -1.2, x1: 9.2, y0: -2, y1: 4.6 });
      cd.truss(v, nodes, mem, J.N);
      cd.pin(v, nodes[0]); cd.roller(v, nodes[2]);
      if (sim.p.P) cd.force(v, nodes[1], F, 1.2 / 100, { label: 'P' });
      if (sim.p.Q) cd.force(v, nodes[3], [0, -sim.p.Q], 1.2 / 100, { into: true, label: 'Q' });
      if (!J.N) { sim.set('n', 'geometría inestable'); return; }
      let k = 0;
      J.N.forEach((n, i) => { if (Math.abs(n) > Math.abs(J.N[k])) k = i; });
      sim.set('n', EM.fix(Math.abs(J.N[k]), 1) + ' kN ' + (J.N[k] > 0 ? 'en tracción' : 'en compresión'));
      sim.set('r', J.R.map((r) => EM.fix(r, 1)).join(', ') + ' kN');
    });
  });

  EM.defineSim('arm-ceros', function (sim) {
    const cv = sim.canvas({ aspect: 2.1 });
    const T = st.bridge('pratt', 6, 18, 3);
    sim.select('n', { label: 'Nodo cargado (10 kN)', options: [[1, 'inferior 1'], [2, 'inferior 2'], [3, 'inferior 3 (centro)'], [8, 'superior 2'], [9, 'superior 3 (centro)']], value: 3 });
    sim.out('c', 'Barras con fuerza nula', { hl: true });
    sim.onDraw(() => {
      const J = st.trussJoints(T.nodes, T.members, T.supports, [{ n: sim.p.n, F: [0, -10] }]);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.5, x1: 19.5, y0: -2.8, y1: 5 });
      cd.truss(v, T.nodes, T.members, J.N);
      cd.pin(v, [0, 0]); cd.roller(v, [18, 0]);
      cd.force(v, T.nodes[sim.p.n], [0, -10], 0.18, { into: sim.p.n > 6, label: '10' });
      sim.set('c', J.N.filter((n) => Math.abs(n) < 1e-9).length + ' de ' + J.N.length);
    });
  });
})();
