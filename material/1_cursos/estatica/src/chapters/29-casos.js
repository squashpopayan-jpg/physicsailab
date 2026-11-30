/* Capítulo 29 — Casos */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('caso-grua', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'x', 'Alcance de la carga', 5, 45, 0.5, 40, 'm');
    EM.sl(sim, 'P', 'Carga', 0, 400, 1, 50, 'kN');
    EM.sl(sim, 'C', 'Contrapeso', 50, 200, 5, 100, 'kN');
    sim.out('m', 'Carga máxima a este alcance', { hl: true });
    sim.out('f', 'Factor al vuelco: adelante · atrás sin carga');
    sim.onDraw(() => {
      const p = sim.p, res = 400 * 3 + p.C * 15, over = 50 * 12 + p.P * (p.x - 3);
      const Pmax = (res - 50 * 12) / (p.x - 3), tip = over > res;
      const back = (400 * 3 + 50 * 18) / (p.C * 9);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -17, x1: 48, y0: -7, y1: 24 });
      cd.ground(v, [-12, 0], [16, 0], 1);
      cd.block(v, [0, 0.7], 6, 1.4, 0, {});
      cd.block(v, [0, 9], 1.4, 15.2, 0, { color: '--accent', alpha: 0.3 });
      cd.line(v, [-13, 17], [45, 17], { color: '--ink', width: 4 });
      cd.line(v, [0, 21], [-12, 17], { color: '--ink-3' }); cd.line(v, [0, 21], [30, 17], { color: '--ink-3' }); cd.line(v, [0, 17], [0, 21], { color: '--ink', width: 3 });
      cd.block(v, [-12, 15.6], 3, 2.4, 0, { color: '--ink-2', alpha: 0.7 });
      cd.line(v, [p.x, 17], [p.x, 8], { color: '--ink-2' });
      cd.block(v, [p.x, 7], 2.4, 2, 0, { color: tip ? '--pos' : '--c4', alpha: 0.7 });
      cd.force(v, [p.x, 6], [0, -p.P], 0.015, { label: EM.fix(p.P, 0) });
      cd.joint(v, [3, 0], { r: 5, fill: '--c2' });
      cd.text(v, [20, -4.5], tip ? 'LA GRÚA VUELCA' : 'arista de vuelco en x = +3 m', { color: tip ? '--pos' : '--ink-3', weight: tip ? 700 : 400 });
      sim.set('m', EM.fix(Pmax, 1) + ' kN');
      sim.set('f', EM.fix(res / over, 2) + ' · ' + EM.fix(back, 2));
    });
  });

  EM.defineSim('caso-muro', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'B', 'Base', 1.2, 4, 0.1, 2.4, 'm');
    EM.sl(sim, 'phi', 'Ángulo de fricción del suelo', 20, 45, 1, 30, '°');
    EM.sl(sim, 'mu', 'Fricción base-suelo', 0.3, 0.8, 0.01, 0.55);
    sim.out('o', 'Factor al vuelco', { hl: true });
    sim.out('s', 'Factor al deslizamiento');
    sim.out('e', 'Excentricidad · B/6');
    sim.onDraw(() => {
      const p = sim.p, H = 4, c = 0.4, B = p.B, f = st.rad(p.phi), Ka = (1 - Math.sin(f)) / (1 + Math.sin(f));
      const F = 0.5 * Ka * 18 * H * H, Mo = (F * H) / 3;
      const W1 = 24 * c * H, W2 = 24 * 0.5 * (B - c) * H, W = W1 + W2;
      const Mr = W1 * (B - c / 2) + W2 * (2 / 3) * (B - c);
      const x = (Mr - Mo) / W, e = B / 2 - x;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -2.4, x1: 7, y0: -1.2, y1: 4.6 });
      cd.fill(v, [[B, 0], [7, 0], [7, H], [B, H]], { color: '--c4', alpha: 0.22, stroke: false });
      cd.fill(v, [[0, 0], [B, 0], [B, H], [B - c, H]]);
      cd.ground(v, [-1.8, 0], [0, 0], 1);
      cd.fill(v, [[B, H], [B + Ka * H * 1.8, 0], [B, 0]], { color: '--c4', alpha: 0.35, stroke: '--c4' });
      cd.force(v, [B, H / 3], [-1.5, 0], 1, { into: true, color: '--c2', label: EM.fix(F, 0) + ' kN' });
      cd.force(v, [Mr / W, 1.9], [0, -1.2], 1, { color: '--c5', label: 'W' });
      cd.force(v, [Math.max(-0.5, x), -1], [0, 0.95], 1, { color: Math.abs(e) <= B / 6 ? '--c3' : '--pos' });
      sim.set('o', EM.fix(Mr / Mo, 2));
      sim.set('s', EM.fix((p.mu * W) / F, 2));
      sim.set('e', EM.fix(e, 3) + ' · ' + EM.fix(B / 6, 3) + ' m');
    });
  });

  EM.defineSim('caso-brazo', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'L', 'Carga en la mano', 0, 200, 5, 50, 'N');
    EM.sl(sim, 'x', 'Distancia de la carga al codo', 10, 38, 1, 35, 'cm');
    EM.sl(sim, 'b', 'Inserción del bíceps', 3, 7, 0.1, 5, 'cm');
    sim.out('F', 'Fuerza del bíceps', { hl: true });
    sim.out('R', 'Fuerza en el codo');
    sim.onDraw(() => {
      const p = sim.p, Fb = (15 * 15 + p.L * p.x) / p.b, R = Fb - 15 - p.L;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -10, x1: 46, y0: -14, y1: 22 });
      cd.beam(v, [0, 16], [0, 0], { width: 18 }); cd.beam(v, [0, 0], [38, 0], { width: 14 });
      cd.line(v, [p.b, 0], [1, 15], { color: '--pos', width: 7 });
      cd.joint(v, [0, 0], { r: 7 });
      const k = 12 / Math.max(300, Fb);
      cd.force(v, [p.b, 0], [0, Fb], k, { color: '--c3', label: 'F_b' });
      cd.force(v, [0, 0], [0, -R], k, { color: '--c1', label: 'R' });
      cd.force(v, [15, 0], [0, -15], 0.12, { color: '--c4', label: '15' });
      if (p.L) cd.force(v, [p.x, 0], [0, -p.L], Math.min(0.12, 12 / p.L), { label: EM.fix(p.L, 0) });
      sim.set('F', EM.fix(Fb, 0) + ' N');
      sim.set('R', EM.fix(R, 0) + ' N hacia abajo');
    });
  });

  EM.defineSim('caso-puente', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.seg('n', { label: 'Paneles', options: [[4, '4'], [6, '6'], [8, '8']], value: 6 });
    EM.sl(sim, 'h', 'Altura', 1, 7, 0.25, 3, 'm');
    sim.out('n', 'Máxima tracción · compresión', { hl: true });
    sim.out('v', 'Índice de material Σ|N|·L');
    const calc = (n, h) => {
      const T = st.bridge('pratt', n, 18, h);
      const J = st.trussJoints(T.nodes, T.members, T.supports, T.bottom.slice(1, -1).map((k) => ({ n: k, F: [0, -60 / n] })));
      const idx = T.members.reduce((s, [i, j], k) => s + Math.abs(J.N[k]) * Math.hypot(T.nodes[j][0] - T.nodes[i][0], T.nodes[j][1] - T.nodes[i][1]), 0);
      return { T, J, idx };
    };
    sim.onDraw(() => {
      const p = sim.p, c = calc(p.n, p.h);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1, x1: 19, y0: -2, y1: 8, box: { x: 0, y: 0, w: cv.w * 0.58, h: cv.h } });
      cd.truss(v, c.T.nodes, c.T.members, c.J.N, { values: false });
      cd.pin(v, [0, 0]); cd.roller(v, [18, 0]);
      const pl = new EM.Plot(cv.ctx, { x: cv.w * 0.6, y: 0, w: cv.w * 0.4, h: cv.h, xmin: 1, xmax: 7, ymin: 0, ymax: calc(p.n, 1).idx, xlabel: 'altura (m)', ylabel: 'Σ|N|L (kN·m)' });
      pl.frame().fn((h) => calc(p.n, h).idx, { color: '--c1', n: 80 }).dot(p.h, c.idx, { color: '--c2' });
      sim.set('n', EM.fix(Math.max(...c.J.N), 1) + ' · ' + EM.fix(Math.min(...c.J.N), 1) + ' kN');
      sim.set('v', EM.fix(c.idx, 0) + ' kN·m');
    });
  });
})();
