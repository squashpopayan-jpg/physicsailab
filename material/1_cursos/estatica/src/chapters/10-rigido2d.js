/* Capítulo 10 — Cuerpo rígido en el plano */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('r2-viga', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'P', 'Carga puntual', 0, 30, 1, 12, 'kN');
    EM.sl(sim, 'x', 'Posición de P', 0, 8, 0.1, 2, 'm');
    EM.sl(sim, 'w', 'Carga distribuida', 0, 10, 0.5, 4, 'kN/m');
    EM.sl(sim, 'w0', 'Inicio de w', 0, 7, 0.1, 3, 'm');
    EM.sl(sim, 'b', 'Posición del apoyo B', 3, 8, 0.1, 6, 'm');
    sim.out('R', 'R_A · R_B', { hl: true });
    sim.out('c', 'Comprobación ΣM respecto del centro');
    sim.onDraw(() => {
      const p = sim.p;
      const loads = [{ t: 'P', x: p.x, P: p.P }];
      if (p.w > 0) loads.push({ t: 'w', a: p.w0, b: 8, w1: p.w, w2: p.w });
      const spec = { L: 8, a: 0, b: p.b, loads }, r = st.beam(spec);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -0.8, x1: 8.8, y0: -2.4, y1: 2.2 });
      cd.beamSpec(v, spec, r, { fh: 1.3, wh: 0.6 });
      const W = p.w * (8 - p.w0), xw = (8 + p.w0) / 2;
      const sum = r.re.RA * (0 - 4) + r.re.RB * (p.b - 4) - p.P * (p.x - 4) - W * (xw - 4);
      sim.set('R', EM.fix(r.re.RA, 2) + ' kN · ' + EM.fix(r.re.RB, 2) + ' kN');
      sim.set('c', EM.fix(sum, 6) + ' kN·m (debe ser 0)');
    });
  });

  EM.defineSim('r2-grua', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'h', 'Altura del anclaje del cable', 0.8, 4, 0.1, 3, 'm');
    EM.sl(sim, 'W', 'Carga en la punta', 0, 20, 0.5, 8, 'kN');
    EM.sl(sim, 'x', 'Posición de la carga', 0.5, 4, 0.1, 4, 'm');
    EM.sl(sim, 'G', 'Peso del aguilón (en el centro)', 0, 5, 0.5, 2, 'kN');
    sim.out('T', 'Tensión del cable', { hl: true });
    sim.out('A', 'Reacción en A');
    sim.onDraw(() => {
      const p = sim.p, A = [0, 0], B = [4, 0], C = [0, p.h];
      const loads = [{ r: [2, 0], F: [0, -p.G] }, { r: [p.x, 0], F: [0, -p.W] }];
      const e = st.equilibrium(2, [...st.sup.pin(A), ...st.sup.cable(B, C)], loads);
      const [Ax, Ay, T] = e.x;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.4, x1: 5.4, y0: -1.8, y1: 4.4 });
      cd.ground(v, [-0.25, -0.8], [-0.25, 4.2], -1);
      cd.beam(v, A, B, { width: 11 });
      cd.line(v, B, C, { color: '--ink-2', width: 2.2 });
      cd.joint(v, A, { r: 6 }); cd.joint(v, C, { r: 4 });
      const mx = Math.max(p.W, T, Math.hypot(Ax, Ay), 5), k = 1.5 / mx;
      cd.force(v, [p.x, 0], [0, -p.W], k, { label: 'W' });
      cd.force(v, [2, 0], [0, -p.G], k, { label: 'G', color: '--c4' });
      cd.force(v, B, st.scale(st.unit(st.sub(C, B)), T), k, { color: '--c3', label: 'T' });
      cd.force(v, A, [Ax, Ay], k, { color: '--c1', label: 'A' });
      if (p.G === 0 && p.W > 0) {
        /* punto de concurrencia: cruce de la vertical de W con la línea del cable */
        const y = (p.h * (4 - p.x)) / 4;
        cd.line(v, [p.x, -1.2], [p.x, y], { color: '--ink-3', dash: [4, 4] });
        cd.line(v, A, [p.x, y], { color: '--c1', dash: [4, 4], width: 1.2 });
        cd.joint(v, [p.x, y], { r: 5, fill: '--gold' });
      }
      cd.text(v, A, 'A', { dx: -14 }); cd.text(v, B, 'B', { dx: 12, dy: 12 }); cd.text(v, C, 'C', { dx: 14 });
      sim.set('T', EM.fix(T, 2) + ' kN');
      sim.set('A', 'A_x = ' + EM.fix(Ax, 2) + ', A_y = ' + EM.fix(Ay, 2) + ' kN (|A| = ' + EM.fix(Math.hypot(Ax, Ay), 2) + ')');
    });
  });
})();
