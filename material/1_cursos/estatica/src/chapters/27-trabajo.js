/* Capítulo 27 — Trabajos virtuales */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('tv-tijera', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'th', 'Ángulo de las barras', 8, 75, 0.5, 30, '°');
    EM.sl(sim, 'W', 'Peso en la plataforma', 100, 5000, 100, 1000, 'N');
    EM.sl(sim, 'eta', 'Rendimiento del tornillo', 0.2, 1, 0.01, 1);
    sim.out('F', 'Fuerza horizontal necesaria', { hl: true });
    sim.out('t', 'Trabajo para subir 1 mm');
    sim.onDraw(() => {
      const p = sim.p, th = st.rad(p.th), L = 1, x = L * Math.cos(th), h = 2 * L * Math.sin(th);
      const F = p.W / Math.tan(th) / p.eta;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -2.2, x1: 2.2, y0: -0.5, y1: 2.7 });
      cd.ground(v, [-1.8, -0.06], [1.8, -0.06], 1);
      cd.beam(v, [-x, 0], [x, h], { width: 9 }); cd.beam(v, [x, 0], [-x, h], { width: 9 });
      cd.line(v, [-x - 0.2, h + 0.07], [x + 0.2, h + 0.07], { color: '--ink', width: 6 });
      cd.line(v, [-x, 0], [x, 0], { color: '--c4', width: 2, dash: [3, 3] });
      for (const q of [[-x, 0], [x, 0], [-x, h], [x, h], [0, h / 2]]) cd.joint(v, q);
      cd.force(v, [0, h + 0.1], [0, -0.4], 1, { into: true, label: 'W' });
      cd.force(v, [-x, 0], [0.45, 0], 1, { into: true, color: '--c5', label: 'F' });
      cd.force(v, [x, 0], [-0.45, 0], 1, { into: true, color: '--c5' });
      /* dh = 2L cosθ dθ ; acercamiento = 2L sinθ dθ */
      const dth = 0.001 / (2 * L * Math.cos(th)), dx = 2 * L * Math.sin(th) * dth;
      sim.set('F', EM.fix(F, 0) + ' N (' + EM.fix(F / p.W, 2) + ' W)');
      sim.set('t', 'tornillo: ' + EM.fix(F * dx, 4) + ' J · carga: ' + EM.fix(p.W * 0.001, 4) + ' J');
    });
  });

  EM.defineSim('tv-reaccion', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'b', 'Posición del apoyo B', 3, 8, 0.1, 6, 'm');
    EM.sl(sim, 'x1', 'Carga 10 kN en', 0, 8, 0.1, 2, 'm');
    EM.sl(sim, 'x2', 'Carga 5 kN en', 0, 8, 0.1, 7, 'm');
    EM.sl(sim, 'd', 'Desplazamiento virtual en B', 0, 1, 0.05, 0.6, 'm');
    sim.out('R', 'R_B', { hl: true });
    sim.out('w', 'Trabajos (R_B δ = Σ P δᵢ)');
    sim.onDraw(() => {
      const p = sim.p, d1 = (p.d * p.x1) / p.b, d2 = (p.d * p.x2) / p.b, RB = (10 * p.x1 + 5 * p.x2) / p.b;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -0.8, x1: 8.8, y0: -1.8, y1: 2.6 });
      cd.line(v, [0, 0], [8, 0], { color: '--ink-3', width: 1.4, dash: [5, 4] });
      const y = (x) => (p.d * x) / p.b;
      cd.beam(v, [0, 0], [8, y(8)], { width: 8 });
      cd.pin(v, [0, -0.08]);
      for (const [x, P] of [[p.x1, 10], [p.x2, 5]]) {
        cd.force(v, [x, y(x) + 0.1], [0, -P], 0.11, { into: true, label: P + ' kN' });
        cd.line(v, [x, 0], [x, y(x)], { color: '--c4', width: 2.4 });
      }
      cd.line(v, [p.b, 0], [p.b, p.d], { color: '--c1', width: 3 });
      cd.force(v, [p.b, p.d - 0.1], [0, RB], 0.11, { into: true, color: '--c1', label: 'R_B' });
      sim.set('R', EM.fix(RB, 3) + ' kN');
      sim.set('w', EM.fix(RB * p.d, 3) + ' = ' + EM.fix(10 * d1 + 5 * d2, 3) + ' kJ');
    });
  });
})();
