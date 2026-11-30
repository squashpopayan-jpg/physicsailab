/* Capítulo 26 — Máquinas con fricción */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd, D = EM.draw;
  EM.defineSim('maq-cuna', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'a', 'Ángulo de la cuña', 2, 30, 0.5, 8, '°');
    EM.sl(sim, 'mu', 'Coeficiente de fricción', 0.02, 0.6, 0.01, 0.25);
    EM.sl(sim, 'W', 'Peso del bloque', 100, 5000, 100, 1000, 'N');
    sim.out('p', 'Para meterla', { hl: true });
    sim.out('s', 'Para sacarla');
    sim.onDraw(() => {
      const p = sim.p, al = st.rad(p.a), w = st.wedge(p.W, al, p.mu), t = Math.tan(al);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -0.6, x1: 4.6, y0: -0.4, y1: 2.8, box: { x: 0, y: 0, w: cv.w * 0.52, h: cv.h } });
      cd.ground(v, [-0.4, 0], [4.4, 0], 1); cd.ground(v, [0.9, 2.6], [0.9, 0.3], -1);
      cd.fill(v, [[0.4, 0], [3.6, 0], [3.6, 3.2 * t + 0.15], [0.4, 0.15]], { color: '--c4', alpha: 0.4 });
      const y = (x) => 0.15 + (x - 0.4) * t;
      cd.fill(v, [[0.95, y(0.95)], [2.4, y(2.4)], [2.4, y(2.4) + 0.9], [0.95, y(2.4) + 0.9]], { color: '--accent', alpha: 0.35 });
      cd.force(v, [1.7, y(1.7) + 0.6], [0, -0.9], 1, { label: 'W' });
      cd.force(v, [3.6, 0.25], [-0.9, 0], 1, { into: true, color: '--c5', label: 'P' });
      const pl = new EM.Plot(cv.ctx, { x: cv.w * 0.54, y: 0, w: cv.w * 0.46, h: cv.h, xmin: 2, xmax: 30, ymin: -1, ymax: 3, xlabel: 'α (°)', ylabel: 'P / W' });
      pl.frame().fn((a) => Math.tan(st.rad(a) + 2 * w.phi), { color: '--c1' }).fn((a) => Math.tan(2 * w.phi - st.rad(a)), { color: '--c2' });
      pl.dot(p.a, w.raise / p.W, { color: '--c1' }).dot(p.a, w.lower / p.W, { color: '--c2' });
      pl.legend([{ label: 'meter', color: '--c1' }, { label: 'sacar', color: '--c2' }], 'tl');
      sim.set('p', EM.fix(w.raise, 1) + ' N');
      sim.set('s', w.selfLock ? EM.fix(w.lower, 1) + ' N (autoblocante)' : 'se sale sola: hay que sujetarla con ' + EM.fix(-w.lower, 1) + ' N');
    });
  });

  EM.defineSim('maq-tornillo', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'lead', 'Avance por vuelta', 1, 30, 0.5, 5, 'mm');
    EM.sl(sim, 'r', 'Radio medio', 5, 30, 1, 12, 'mm');
    EM.sl(sim, 'mu', 'Coeficiente de fricción', 0.02, 0.4, 0.01, 0.15);
    EM.sl(sim, 'W', 'Carga', 1, 20, 0.5, 5, 'kN');
    sim.out('s', 'Par para subir · bajar', { hl: true });
    sim.out('e', 'Rendimiento · ¿autoblocante?');
    sim.onDraw(() => {
      const p = sim.p, q = st.screw(p.W * 1000, p.r / 1000, p.lead / 1000, p.mu);
      EM.draw.clear(cv);
      const f = (L) => st.screw(p.W * 1000, p.r / 1000, L / 1000, p.mu);
      const pl = new EM.Plot(cv.ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 1, xmax: 30, ymin: 0, ymax: 1, xlabel: 'avance (mm)', ylabel: 'rendimiento η' });
      pl.frame().fn((L) => f(L).eff, { color: '--c1' });
      const lim = 2 * Math.PI * p.r * p.mu;
      if (lim < 30) { pl.band(lim, 30, { color: '--pos' }); pl.vline(lim, { label: 'baja solo' }); }
      pl.dot(p.lead, q.eff, { color: '--c2' });
      sim.set('s', EM.fix(q.raise, 2) + ' N·m · ' + EM.fix(q.lower, 2) + ' N·m');
      sim.set('e', EM.fix(100 * q.eff, 1) + ' % · ' + (q.selfLock ? 'sí' : 'no'));
    });
  });

  EM.defineSim('maq-banda', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'n', 'Vueltas alrededor del noray', 0.25, 4, 0.25, 1);
    EM.sl(sim, 'mu', 'Coeficiente de fricción', 0.05, 0.5, 0.01, 0.3);
    EM.sl(sim, 'T1', 'Fuerza del marinero', 10, 500, 10, 100, 'N');
    sim.out('T', 'Tensión que puede sostener', { hl: true });
    sim.out('r', 'Relación T₂/T₁');
    sim.onDraw(() => {
      const p = sim.p, beta = p.n * 2 * Math.PI, T2 = st.belt(p.T1, p.mu, beta);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -2.2, x1: 2.2, y0: -2, y1: 2, box: { x: 0, y: 0, w: cv.w * 0.4, h: cv.h } });
      cd.circle(v, [0, 0], 0.8, {});
      const pts = [];
      for (let i = 0; i <= 200; i++) { const a = -Math.PI / 2 + (beta * i) / 200, r = 0.86 + (0.35 * i * p.n) / 800; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
      cd.path(v, pts, { color: '--c4', width: 3 });
      cd.force(v, pts[0], [-1.1, 0], 1, { color: '--c3', label: 'T₁' });
      const e = pts[200], a = -Math.PI / 2 + beta;
      cd.force(v, e, [-Math.sin(a) * 1.1, Math.cos(a) * 1.1], 1, { color: '--c2', label: 'T₂' });
      const pl = new EM.Plot(cv.ctx, { x: cv.w * 0.42, y: 0, w: cv.w * 0.58, h: cv.h, xmin: 0.25, xmax: 4, ymin: 1, ymax: Math.max(10, st.belt(1, p.mu, 8 * Math.PI)), ylog: true, xlabel: 'vueltas', ylabel: 'T₂ / T₁' });
      pl.frame().fn((n) => st.belt(1, p.mu, n * 2 * Math.PI), { color: '--c1' }).dot(p.n, T2 / p.T1, { color: '--c2' });
      sim.set('T', EM.si(T2, 'N'));
      sim.set('r', EM.fix(T2 / p.T1, 2));
    });
  });
})();
