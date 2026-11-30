/* Capítulo 5 — Partícula en el espacio */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, g = st.g;
  const L = { size: 12.5, color: '--ink', weight: 600, halo: true, align: 'center' };
  const solve3 = (us, P) => st.solve([0, 1, 2].map((i) => us.map((u) => u[i])), st.scale(P, -1));

  EM.defineSim('p3-caja', function (sim) {
    const cv = sim.canvas({ aspect: 1.4 });
    const view = new EM.View3D(sim, cv, { radius: 4.2, target: [0, 0, 1.4] });
    const anc = [[-2, -1.5, 3], [2.5, -1, 3], [0, 2, 3]];
    EM.sl(sim, 'x', 'Carga: x', -3, 3, 0.1, 0, 'm');
    EM.sl(sim, 'y', 'Carga: y', -3, 3, 0.1, 0, 'm');
    EM.sl(sim, 'z', 'Carga: altura', -1, 2.8, 0.1, 0, 'm');
    EM.sl(sim, 'm', 'Masa', 20, 500, 10, 200, 'kg');
    sim.out('T', 'T_A · T_B · T_C', { hl: true });
    sim.out('s', 'Estado');
    sim.onDraw(() => {
      const p = sim.p, D = [p.x, p.y, p.z], W = [0, 0, -p.m * g];
      const us = anc.map((a) => st.unit(st.sub(a, D))), T = solve3(us, W);
      view.begin().axes({ len: 2.6 });
      view.poly(anc, { fill: '--accent', alpha: 0.12, stroke: '--accent' });
      anc.forEach((a, i) => {
        const neg = T && T[i] < 0;
        view.line(D, a, { color: neg ? '--pos' : '--ink-2', width: neg ? 3 : 2, dash: neg ? [6, 4] : null, seg: 6 });
        view.point(a, { color: '--c1', r: 4.5 }).text(a, 'ABC'[i], Object.assign({ dy: -10 }, L));
        if (T) view.arrow(D, st.add(D, st.scale(us[i], T[i] * 0.0012)), { color: neg ? '--pos' : '--c1', width: 3 });
      });
      view.arrow(D, st.add(D, [0, 0, -p.m * g * 0.0006]), { color: '--c2', width: 3 });
      view.point(D, { color: '--ink', r: 6 });
      view.render();
      sim.set('T', T ? T.map((t) => EM.fix(t, 0)).join(' · ') + ' N' : 'sin solución (cables coplanares)');
      sim.set('s', !T ? 'mecanismo' : T.some((t) => t < 0) ? 'un cable quedaría en compresión: imposible' : 'equilibrio con los tres cables tensos');
    });
  });

  EM.defineSim('p3-tripode', function (sim) {
    const cv = sim.canvas({ aspect: 1.4 });
    const view = new EM.View3D(sim, cv, { radius: 3.6, target: [0, 0, 1] });
    EM.sl(sim, 'a', 'Apertura de las patas (con la vertical)', 10, 70, 1, 30, '°');
    EM.sl(sim, 'W', 'Carga vertical', 0, 1000, 10, 500, 'N');
    EM.sl(sim, 'Fx', 'Fuerza horizontal', -600, 600, 10, 0, 'N');
    sim.out('N', 'Fuerza en las patas (+ compresión)', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, a = st.rad(p.a), H = 2.2, R = H * Math.tan(a), top = [0, 0, H];
      const feet = [0, 120, 240].map((d) => [R * Math.cos(st.rad(d)), R * Math.sin(st.rad(d)), 0]);
      /* fuerza de la pata sobre el nudo: empuja desde el pie hacia el nudo */
      const us = feet.map((f) => st.unit(st.sub(top, f))), N = solve3(us, [p.Fx, 0, -p.W]);
      view.begin();
      view.poly(feet, { fill: '--ink-3', alpha: 0.12, stroke: '--ink-3' });
      feet.forEach((f, i) => {
        view.line(f, top, { color: N[i] >= 0 ? '--pos' : '--neg', width: 2 + Math.min(5, Math.abs(N[i]) / 150), seg: 8 });
        view.point(f, { color: '--ink-2', r: 4 }).text(f, String(i + 1), Object.assign({ dy: 14 }, L));
      });
      view.arrow([0, 0, H + p.W * 0.001], top, { color: '--c2', width: 3 });
      if (p.Fx) view.arrow(st.sub(top, [p.Fx * 0.002, 0, 0]), top, { color: '--c4', width: 3 });
      view.point(top, { color: '--ink', r: 5 });
      view.render();
      sim.set('N', N.map((n, i) => 'pata ' + (i + 1) + ': ' + EM.fix(n, 0) + ' N').join(' · '));
    });
  });
})();
