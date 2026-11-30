/* Capítulo 14 — Secciones */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  const TIPOS = [['pratt', 'Pratt'], ['howe', 'Howe'], ['warren', 'Warren']];
  EM.defineSim('sec-corte', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    sim.seg('tipo', { label: 'Tipo', options: TIPOS, value: 'pratt' });
    EM.sl(sim, 'k', 'Panel cortado', 1, 6, 1, 3);
    EM.sl(sim, 'h', 'Altura', 2, 6, 0.5, 3, 'm');
    EM.sl(sim, 'P', 'Carga en cada nodo inferior', 0, 50, 1, 10, 'kN');
    sim.out('F', 'Barras cortadas (kN, + tracción)', { hl: true });
    sim.out('M', 'M y V en el corte');
    sim.onDraw(() => {
      const p = sim.p, T = st.bridge(p.tipo, 6, 18, p.h);
      const J = st.trussJoints(T.nodes, T.members, T.supports, T.bottom.slice(1, -1).map((n) => ({ n, F: [0, -p.P] })));
      const xc = (p.k - 0.5) * 3 + 0.2;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.5, x1: 19.5, y0: -4, y1: p.h + 2 });
      const cut = T.members.map((m, i) => i).filter((i) => { const [a, b] = T.members[i].map((n) => T.nodes[n][0]); return (a - xc) * (b - xc) < 0; });
      cd.truss(v, T.nodes, T.members, J.N, { values: false });
      cd.fill(v, [[-0.6, -0.6], [xc, -0.6], [xc, p.h + 0.6], [-0.6, p.h + 0.6]], { color: '--accent', alpha: 0.1, stroke: false });
      cd.line(v, [xc, -1], [xc, p.h + 1], { color: '--c5', width: 2, dash: [7, 4] });
      for (const i of cut) {
        const [a, b] = T.members[i].map((n) => T.nodes[n]);
        const t = (xc - a[0]) / (b[0] - a[0]), m = [xc + 0.2, a[1] + t * (b[1] - a[1])];
        cd.tag(v, [m[0] + 0.5, m[1]], EM.fix(J.N[i], 1));
      }
      cd.pin(v, [0, 0]); cd.roller(v, [18, 0]);
      for (let i = 1; i < 6; i++) if (p.P) cd.force(v, [3 * i, -0.2], [0, -p.P], 1.6 / 50, { width: 1.8, head: 8 });
      const R = 2.5 * p.P, n = Math.floor(xc / 3);
      const M = R * xc - Array.from({ length: n }, (_, i) => p.P * (xc - 3 * (i + 1))).reduce((s, q) => s + q, 0);
      sim.set('F', cut.map((i) => EM.fix(J.N[i], 1)).join(' · '));
      sim.set('M', 'M = ' + EM.fix(M, 1) + ' kN·m (M/h = ' + EM.fix(M / p.h, 1) + ') · V = ' + EM.fix(R - n * p.P, 1) + ' kN');
    });
  });

  EM.defineSim('sec-influencia', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    const T = st.bridge('pratt', 6, 18, 3);
    sim.select('m', { label: 'Barra', options: [[2, 'cordón inferior, panel 3'], [7, 'cordón superior central'], [19, 'diagonal central'], [10, 'diagonal extrema'], [13, 'montante 2']], value: 19 });
    EM.sl(sim, 'x', 'Posición de la carga unitaria', 0, 18, 0.1, 7, 'm');
    sim.out('v', 'Fuerza en la barra por unidad de carga', { hl: true });
    sim.out('ext', 'Máximo y mínimo de la línea');
    const force = (x, m) => {
      const i = Math.min(5, Math.floor(x / 3)), t = x / 3 - i;
      return st.trussJoints(T.nodes, T.members, T.supports, [{ n: i, F: [0, -(1 - t)] }, { n: i + 1, F: [0, -t] }]).N[m];
    };
    const cache = {};
    sim.onDraw(() => {
      const m = sim.p.m, x = sim.p.x;
      if (!cache[m]) cache[m] = Array.from({ length: 7 }, (_, i) => [3 * i, force(3 * i, m)]);
      const line = cache[m];
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.5, x1: 19.5, y0: -2, y1: 4.4, box: { x: 0, y: 0, w: cv.w, h: cv.h * 0.5 } });
      cd.truss(v, T.nodes, T.members, null);
      const [a, b] = T.members[m];
      cd.line(v, T.nodes[a], T.nodes[b], { color: '--accent', width: 7 });
      cd.pin(v, [0, 0]); cd.roller(v, [18, 0]);
      cd.force(v, [x, 0.1], [0, -1], 1.5, { into: true, label: '1' });
      const mx = Math.max(0.1, ...line.map((q) => Math.abs(q[1]))) * 1.2;
      const pl = new EM.Plot(cv.ctx, { x: 0, y: cv.h * 0.5, w: cv.w, h: cv.h * 0.5, xmin: 0, xmax: 18, ymin: -mx, ymax: mx, xlabel: 'posición de la carga (m)', ylabel: 'N / P' });
      pl.frame().path(line, { color: '--c1', fill: '--c1' }).dot(x, force(x, m), { color: '--c2' });
      sim.set('v', EM.fix(force(x, m), 3));
      sim.set('ext', EM.fix(Math.max(...line.map((q) => q[1])), 3) + ' · ' + EM.fix(Math.min(...line.map((q) => q[1])), 3));
    });
  });
})();
