/* Capítulo 7 — Eje y pares */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd, D = EM.draw;
  const L = { size: 12.5, color: '--ink', weight: 600, halo: true, align: 'center' };
  EM.defineSim('eje-puerta', function (sim) {
    const cv = sim.canvas({ aspect: 1.4 });
    const view = new EM.View3D(sim, cv, { radius: 2.6, target: [0.5, 0, 1] });
    EM.sl(sim, 'x', 'Punto de aplicación: distancia a las bisagras', 0, 1, 0.02, 0.9, 'm');
    EM.sl(sim, 'az', 'Dirección de la fuerza (planta)', 0, 360, 1, 90, '°');
    EM.sl(sim, 'el', 'Elevación de la fuerza', -90, 90, 1, 0, '°');
    EM.sl(sim, 'F', 'Fuerza', 10, 200, 5, 80, 'N');
    sim.out('Mz', 'Momento respecto del eje de las bisagras', { hl: true });
    sim.out('M', 'Momento respecto de la base O');
    sim.onDraw(() => {
      const p = sim.p, a = st.rad(p.az), e = st.rad(p.el), P = [p.x, 0, 1];
      const F = [p.F * Math.cos(e) * Math.cos(a), p.F * Math.cos(e) * Math.sin(a), p.F * Math.sin(e)], M = st.cross(P, F);
      view.begin();
      view.poly([[0, 0, 0], [1, 0, 0], [1, 0, 2], [0, 0, 2]], { fill: '--accent', alpha: 0.22, stroke: '--accent' });
      view.line([0, 0, -0.3], [0, 0, 2.4], { color: '--c5', width: 2.6, dash: [7, 4], seg: 8 });
      view.arrow(st.sub(P, st.scale(F, 0.006)), P, { color: '--c2', width: 3 });
      view.point(P, { color: '--c2', r: 4 }).point([0, 0, 0], { color: '--ink', r: 4 });
      view.text([0, 0, 2.45], 'eje', Object.assign({}, L, { color: '--c5' })).text([0, 0, 0], 'O', Object.assign({ dy: 14 }, L));
      view.render();
      sim.set('Mz', EM.fix(M[2], 1) + ' N·m');
      sim.set('M', '(' + M.map((q) => EM.fix(q, 1)).join(', ') + ') N·m');
    });
  });

  EM.defineSim('eje-par', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    let O = [-1.2, -0.7], v;
    EM.sl(sim, 'F', 'Fuerza de cada lado', 20, 300, 5, 120, 'N');
    EM.sl(sim, 'd', 'Separación', 0.3, 3, 0.05, 1.5, 'm');
    sim.out('m', 'Momentos individuales respecto de O');
    sim.out('C', 'Suma (el par)', { hl: true });
    EM.pointer(cv, { down: () => 'O', move: (_, px, py) => { O = v.inv(px, py); sim.redraw(); }, hover: () => true });
    sim.onDraw(() => {
      const p = sim.p, A = [p.d / 2, 0], B = [-p.d / 2, 0];
      const m1 = st.cross2(st.sub(A, O), [0, p.F]), m2 = st.cross2(st.sub(B, O), [0, -p.F]);
      EM.draw.clear(cv);
      v = cd.view(cv, { x0: -3.2, x1: 3.2, y0: -1.8, y1: 1.8 });
      cd.circle(v, [0, 0], p.d / 2, { fill: 'none', color: '--ink-3', width: 6 });
      cd.line(v, B, A, { color: '--ink-2', width: 3 });
      cd.force(v, A, [0, p.F], 1.1 / 300, { label: 'F' });
      cd.force(v, B, [0, -p.F], 1.1 / 300, { label: '−F' });
      cd.line(v, O, A, { color: '--ink-3', dash: [4, 4] }); cd.line(v, O, B, { color: '--ink-3', dash: [4, 4] });
      cd.joint(v, O, { r: 6, fill: '--accent' }); cd.text(v, O, 'O', { dy: 17 });
      cd.dim(v, B, A, 'd', 18);
      sim.set('m', EM.fix(m1, 1) + ' y ' + EM.fix(m2, 1) + ' N·m');
      sim.set('C', EM.fix(m1 + m2, 1) + ' N·m = F·d');
    });
  });

  EM.defineSim('eje-traslado', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'P', 'Carga', 50, 500, 10, 300, 'kN');
    EM.sl(sim, 'e', 'Excentricidad', -0.2, 0.2, 0.005, 0.08, 'm', 3);
    const b = 0.4, t = 0.4;
    sim.out('M', 'Par equivalente en el eje', { hl: true });
    sim.out('s', 'Esfuerzos en la base (compresión +)');
    sim.onDraw(() => {
      const p = sim.p, A = b * t, I = (t * b ** 3) / 12;
      const s1 = (p.P / A + (p.P * p.e * (b / 2)) / I) / 1000, s2 = (p.P / A - (p.P * p.e * (b / 2)) / I) / 1000;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -0.8, x1: 0.8, y0: -0.35, y1: 1.15 });
      cd.fill(v, [[-b / 2, 0], [b / 2, 0], [b / 2, 0.8], [-b / 2, 0.8]]);
      cd.line(v, [0, -0.02], [0, 0.95], { color: '--ink-3', dash: [8, 4, 2, 4] });
      cd.ground(v, [-0.35, 0], [0.35, 0], 1);
      cd.force(v, [p.e, 0.8], [0, -p.P], 0.28 / 500, { into: true, label: 'P' });
      cd.dim(v, [0, 0.86], [p.e, 0.86], 'e', -2);
      cd.moment(v, [0, 0.55], -p.P * p.e, { r: 18 });
      const k = 0.18 / Math.max(2.5, Math.abs(s1), Math.abs(s2));
      const y = -0.04, qs = [[-b / 2, y], [-b / 2, y - s2 * k], [b / 2, y - s1 * k], [b / 2, y]];
      cd.fill(v, qs, { color: Math.min(s1, s2) < 0 ? '--pos' : '--c1', alpha: 0.28 });
      cd.text(v, [-0.42, -0.26], EM.fix(s2, 2) + ' MPa', { size: 11, mono: true });
      cd.text(v, [0.42, -0.26], EM.fix(s1, 2) + ' MPa', { size: 11, mono: true });
      sim.set('M', EM.fix(p.P * p.e, 2) + ' kN·m');
      sim.set('s', EM.fix(s2, 2) + ' (izq.) · ' + EM.fix(s1, 2) + ' (der.) MPa' + (Math.min(s1, s2) < 0 ? ' · hay tracción' : ''));
    });
  });
})();
