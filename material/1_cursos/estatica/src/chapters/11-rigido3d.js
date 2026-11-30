/* Capítulo 11 — Cuerpo rígido en el espacio */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st;
  const L = { size: 12.5, color: '--ink', weight: 600, halo: true, align: 'center' };
  EM.defineSim('r3-tapa', function (sim) {
    const cv = sim.canvas({ aspect: 1.4 });
    const view = new EM.View3D(sim, cv, { radius: 2.4, target: [0.3, 1, 0.4], az: st.rad(25) });
    EM.sl(sim, 'x', 'Carga: distancia al eje de bisagras', 0, 1, 0.05, 0.5, 'm');
    EM.sl(sim, 'y', 'Carga: posición a lo largo', 0, 2, 0.05, 1, 'm');
    EM.sl(sim, 'h', 'Altura del anclaje', 0.1, 2.5, 0.05, 1, 'm');
    EM.sl(sim, 'W', 'Carga', 50, 600, 10, 200, 'N');
    sim.out('T', 'Tensión del cable', { hl: true });
    sim.out('A', 'Bisagra 1 (x, y, z)');
    sim.out('B', 'Bisagra 2 (x, z)');
    sim.onDraw(() => {
      const p = sim.p, A = [0, 0, 0], B = [0, 2, 0], C = [1, 2, 0], D = [0, 0, p.h];
      const u = [...[[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((f) => ({ r: A, f })), { r: B, f: [1, 0, 0] }, { r: B, f: [0, 0, 1] }, { r: C, f: st.unit(st.sub(D, C)) }];
      const e = st.equilibrium(3, u, [{ r: [p.x, p.y, 0], F: [0, 0, -p.W] }]);
      view.begin().axes({ len: 1.6, neg: 0 });
      view.poly([[0, 0, 0], [1, 0, 0], [1, 2, 0], [0, 2, 0]], { fill: '--accent', alpha: 0.22, stroke: '--accent' });
      view.line(C, D, { color: '--ink-2', width: 2, seg: 8 });
      view.line([0, 0, 0], D, { color: '--ink-3', width: 4 });
      const k = 0.9 / Math.max(p.W, e.x ? st.norm([e.x[0], e.x[1], e.x[2]]) : 1);
      view.arrow([p.x, p.y, 0.001], [p.x, p.y, -p.W * k], { color: '--c2', width: 3 });
      if (e.x) {
        const Ra = [e.x[0], e.x[1], e.x[2]], Rb = [e.x[3], 0, e.x[4]];
        view.arrow(A, st.scale(Ra, k), { color: '--c1', width: 3 });
        if (st.norm(Rb) > 1) view.arrow(B, st.add(B, st.scale(Rb, k)), { color: '--c1', width: 3 });
        view.arrow(C, st.add(C, st.scale(u[5].f, e.x[5] * k)), { color: '--c3', width: 3 });
      }
      view.point(A, { color: '--ink', r: 5 }).point(B, { color: '--ink', r: 5 }).point(D, { color: '--c3', r: 4 });
      view.text(A, '1', Object.assign({ dy: 14 }, L)).text(B, '2', Object.assign({ dy: 14 }, L));
      view.render();
      sim.set('T', e.x ? EM.fix(e.x[5], 1) + ' N' : 'sin solución');
      sim.set('A', e.x ? '(' + e.x.slice(0, 3).map((q) => EM.fix(q, 1)).join(', ') + ') N' : '—');
      sim.set('B', e.x ? '(' + EM.fix(e.x[3], 1) + ', ' + EM.fix(e.x[4], 1) + ') N' : '—');
    });
  });
})();
