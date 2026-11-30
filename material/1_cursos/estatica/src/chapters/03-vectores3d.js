/* Capítulo 3 — Fuerzas en el espacio */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st;
  const L = { size: 12.5, color: '--ink', weight: 600, halo: true, align: 'center' };
  const box = (view, a, b) => {
    const st2 = { color: '--ink-3', width: 1, dash: [3, 4] };
    const P = (i, j, k) => [i ? b[0] : a[0], j ? b[1] : a[1], k ? b[2] : a[2]];
    for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) view.line(P(0, j, k), P(1, j, k), st2);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) view.line(P(i, 0, k), P(i, 1, k), st2);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) view.line(P(i, j, 0), P(i, j, 1), st2);
  };
  EM.defineSim('vec3-cable', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    const view = new EM.View3D(sim, cv, { radius: 4.6, target: [1, 1, 2] });
    EM.sl(sim, 'x', 'Anclaje B: x', -3, 4, 0.1, 2, 'm');
    EM.sl(sim, 'y', 'Anclaje B: y', -3, 4, 0.1, 3, 'm');
    EM.sl(sim, 'z', 'Anclaje B: z', 0, 6, 0.1, 0, 'm');
    EM.sl(sim, 'T', 'Tensión', 100, 1000, 10, 500, 'N');
    sim.out('F', 'F (x, y, z)', { hl: true });
    sim.out('a', 'θ_x, θ_y, θ_z');
    sim.out('d', 'Longitud del cable');
    sim.onDraw(() => {
      const p = sim.p, A = [0, 0, 4], B = [p.x, p.y, p.z], r = st.sub(B, A), d = st.norm(r);
      const F = d > 0.05 ? st.scale(r, p.T / d) : [0, 0, 0], k = 3 / 1000, tip = st.add(A, st.scale(F, k));
      view.begin().axes({ len: 3.6, ticks: false });
      view.line([0, 0, 0], A, { color: '--ink-2', width: 5 });
      view.line(A, B, { color: '--ink-3', width: 1.4 });
      box(view, A, tip);
      view.arrow(A, tip, { color: '--c2', width: 3 });
      view.point(A, { color: '--ink', r: 4 }).point(B, { color: '--c1', r: 5 });
      view.text(A, 'A', Object.assign({ dy: -10 }, L)).text(B, 'B', L).text(tip, 'F', Object.assign({}, L, { color: '--c2' }));
      view.render();
      const an = st.dirAngles(F);
      sim.set('F', '(' + F.map((q) => EM.fix(q, 1)).join(', ') + ') N');
      sim.set('a', an.map((q) => EM.fix(q, 1) + '°').join(' · '));
      sim.set('d', EM.fix(d, 3) + ' m');
    });
  });
  EM.defineSim('vec3-proy', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    const view = new EM.View3D(sim, cv, { radius: 3.6 });
    EM.sl(sim, 'az', 'Eje: azimut', 0, 360, 1, 45, '°');
    EM.sl(sim, 'el', 'Eje: elevación', -90, 90, 1, 0, '°');
    sim.out('par', 'Componente paralela F·u', { hl: true });
    sim.out('per', 'Componente perpendicular');
    sim.out('th', 'Ángulo entre F y el eje');
    sim.onDraw(() => {
      const a = st.rad(sim.p.az), e = st.rad(sim.p.el), F = [185.7, 278.5, -371.4], k = 2.6 / 500;
      const u = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
      const par = st.dot(F, u), Fp = st.scale(u, par), per = st.sub(F, Fp);
      view.begin().axes({ len: 2.6 });
      view.line(st.scale(u, -3), st.scale(u, 3), { color: '--ink-2', width: 1.6, dash: [7, 4], seg: 8 });
      view.arrow([0, 0, 0], st.scale(F, k), { color: '--c2', width: 3 });
      view.arrow([0, 0, 0], st.scale(Fp, k), { color: '--c1', width: 3 });
      view.arrow(st.scale(Fp, k), st.scale(F, k), { color: '--c3', width: 2.4 });
      view.text(st.scale(F, k * 1.12), 'F', Object.assign({}, L, { color: '--c2' })).text(st.scale(u, 3.15), 'u', L);
      view.render();
      sim.set('par', EM.fix(par, 1) + ' N');
      sim.set('per', EM.fix(st.norm(per), 1) + ' N');
      sim.set('th', EM.fix(st.deg(Math.acos(Math.max(-1, Math.min(1, par / st.norm(F))))), 1) + '°');
    });
  });
})();
