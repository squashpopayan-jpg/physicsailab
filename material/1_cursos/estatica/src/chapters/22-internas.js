/* Capítulo 22 — Fuerzas internas */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('int-corte', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'x', 'Sección de corte', 0.05, 5.95, 0.05, 4, 'm');
    EM.sl(sim, 'P', 'Carga puntual (en x = 2 m)', 0, 30, 1, 12, 'kN');
    EM.sl(sim, 'w', 'Carga distribuida (3 a 6 m)', 0, 10, 0.5, 4, 'kN/m');
    sim.out('V', 'Cortante V', { hl: true });
    sim.out('M', 'Momento flector M', { hl: true });
    sim.out('R', 'R_A · R_B');
    sim.onDraw(() => {
      const p = sim.p, loads = [{ t: 'P', x: 2, P: p.P }, { t: 'w', a: 3, b: 6, w1: p.w, w2: p.w }];
      const spec = { L: 6, loads }, B = st.beam(spec), q = B.at(p.x);
      EM.draw.clear(cv);
      const top = cd.view(cv, { x0: -0.8, x1: 6.8, y0: -1.5, y1: 1.5, box: { x: 0, y: 0, w: cv.w, h: cv.h * 0.5 } });
      cd.beamSpec(top, spec, B, { fh: 0.9, wh: 0.5 });
      cd.line(top, [p.x, -0.6], [p.x, 1], { color: '--c5', width: 2.2, dash: [6, 4] });
      const bot = cd.view(cv, { x0: -0.8, x1: 6.8, y0: -1.7, y1: 1.5, box: { x: 0, y: cv.h * 0.5, w: cv.w, h: cv.h * 0.5 } });
      cd.beam(bot, [0, 0], [p.x, 0], { width: 10, cap: 'butt' });
      cd.force(bot, [0, -0.08], [0, B.re.RA], 0.03, { into: B.re.RA > 0, color: '--c1', label: 'R_A' });
      if (p.x > 2 && p.P) cd.force(bot, [2, 0.08], [0, -p.P], 0.03, { into: true, label: 'P' });
      if (p.x > 3 && p.w) cd.dist(bot, 3, p.x, 0.08, p.w, p.w, 0.06, {});
      if (Math.abs(q.V) > 0.05) cd.force(bot, [p.x + 0.45, q.V > 0 ? 0.55 : -0.55], [0, q.V > 0 ? -1.1 : 1.1], 1, { color: '--c3', label: 'V' });
      cd.moment(bot, [p.x, 0], q.M, { r: 24, label: 'M', color: '--c5' });
      cd.text(bot, [0.2, -1.45], 'trozo izquierdo', { size: 11, color: '--ink-3', align: 'left' });
      sim.set('V', EM.fix(q.V, 2) + ' kN');
      sim.set('M', EM.fix(q.M, 2) + ' kN·m');
      sim.set('R', EM.fix(B.re.RA, 2) + ' · ' + EM.fix(B.re.RB, 2) + ' kN');
    });
  });

  EM.defineSim('int-escuadra', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 'P', 'Carga', 1, 20, 0.5, 10, 'kN');
    EM.sl(sim, 'a', 'Brazo', 0.5, 3, 0.1, 2, 'm');
    EM.sl(sim, 'g', 'Inclinación de la carga', -60, 60, 5, 0, '°');
    EM.sl(sim, 's', 'Sección (0 = base del poste, 1 = punta)', 0, 0.999, 0.001, 0.3);
    sim.out('t', 'Tramo');
    sim.out('f', 'N · V · M', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, h = 3, a = p.a, g = st.rad(p.g), F = [p.P * Math.sin(g), -p.P * Math.cos(g)], tip = [a, h];
      const total = h + a, d = p.s * total, onPost = d < h, S = onPost ? [0, d] : [d - h, h];
      /* esfuerzos desde el lado de la punta: fuerza F y su momento respecto de la sección */
      const M = st.cross2(st.sub(tip, S), F), N = onPost ? F[1] : F[0], V = onPost ? F[0] : -F[1];
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -2.2, x1: 4.2, y0: -0.6, y1: 4.4 });
      cd.ground(v, [-0.6, 0], [0.6, 0], 1);
      cd.beam(v, [0, 0], [0, h], { width: 12 }); cd.beam(v, [0, h], tip, { width: 12 });
      cd.force(v, tip, F, 0.05, { label: 'P' });
      cd.line(v, onPost ? [-0.35, S[1]] : [S[0], h - 0.35], onPost ? [0.35, S[1]] : [S[0], h + 0.35], { color: '--c5', width: 3 });
      cd.moment(v, S, M, { r: 22, color: '--c5' });
      sim.set('t', onPost ? 'poste' : 'brazo');
      sim.set('f', EM.fix(N, 2) + ' kN · ' + EM.fix(V, 2) + ' kN · ' + EM.fix(Math.abs(M), 2) + ' kN·m');
    });
  });
})();
