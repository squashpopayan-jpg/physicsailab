/* Capítulo 1 — Introducción */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('intro-pesos', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 's', 'Punto de aplicación a lo largo de la línea', -1.5, 1.5, 0.05, 0, 'm');
    EM.sl(sim, 'd', 'Desplazamiento lateral de la línea', -2, 2, 0.05, 0, 'm');
    EM.sl(sim, 'ang', 'Inclinación de la fuerza (desde la vertical)', -60, 60, 1, 30, '°');
    EM.sl(sim, 'F', 'Fuerza', 100, 1000, 10, 500, 'N');
    sim.check('rig', { label: 'Solo a lo largo de la línea (sin desplazar)', value: false, onInput: (v) => { if (v) sim.ctl.d.set(0); } });
    sim.out('R', 'Reacciones A_x, A_y, B_y', { hl: true });
    sim.out('M', 'Momento de la fuerza respecto de A');
    sim.onDraw(() => {
      const p = sim.p, a = st.rad(p.ang), F = [p.F * Math.sin(a), -p.F * Math.cos(a)];
      const u = st.unit(F), base = [3 + (sim.p.rig ? 0 : p.d), 0.9];
      const P = [base[0] + u[0] * p.s, base[1] + u[1] * p.s];
      const e = st.equilibrium(2, [...st.sup.pin([0, 0]), ...st.sup.roller([6, 0])], [{ r: P, F }]);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.6, x1: 7.6, y0: -2.2, y1: 3.4 });
      cd.fill(v, [[0, -0.15], [6, -0.15], [6, 0.15], [4.8, 1.9], [1.2, 1.9], [0, 0.15]], { color: '--surface-3' });
      cd.line(v, [base[0] - u[0] * 3, base[1] - u[1] * 3], [base[0] + u[0] * 3, base[1] + u[1] * 3], { color: '--ink-3', dash: [5, 5], width: 1.2 });
      cd.pin(v, [0, -0.15]); cd.roller(v, [6, -0.15]);
      const k = 1.5 / 1000;
      cd.force(v, P, F, k, { label: 'F' });
      cd.joint(v, P, { fill: '--c2' });
      cd.force(v, [0, -0.15], [e.x[0], e.x[1]], k, { into: true, color: '--c1', label: 'A' });
      cd.force(v, [6, -0.15], [0, e.x[2]], k, { into: true, color: '--c1', label: 'B' });
      sim.set('R', EM.fix(e.x[0], 1) + ' · ' + EM.fix(e.x[1], 1) + ' · ' + EM.fix(e.x[2], 1) + ' N');
      sim.set('M', EM.fix(st.cross2(P, F), 1) + ' N·m');
    });
  });
})();
