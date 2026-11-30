/* Capítulo 12 — Determinación estática */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('det-rodillos', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'th', 'Inclinación del rodillo central', 0, 60, 1, 0, '°');
    EM.sl(sim, 'H', 'Fuerza horizontal aplicada', -5, 5, 0.5, 1, 'kN');
    EM.sl(sim, 'V', 'Fuerza vertical (en x = 1.5 m)', 0, 20, 1, 10, 'kN');
    sim.out('k', 'Rango · clasificación', { hl: true });
    sim.out('r', 'Reacciones');
    sim.onDraw(() => {
      const p = sim.p, a = Math.PI / 2 + st.rad(p.th);
      const u = [...st.sup.roller([0, 0], Math.PI / 2, 'A'), ...st.sup.roller([3, 0], a, 'B'), ...st.sup.roller([6, 0], Math.PI / 2, 'C')];
      const e = st.equilibrium(2, u, [{ r: [1.5, 0], F: [p.H, -p.V] }]);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1, x1: 7, y0: -2.2, y1: 2 });
      cd.beam(v, [0, 0], [6, 0]);
      cd.roller(v, [0, -0.08]); cd.roller(v, [3, -0.08], a); cd.roller(v, [6, -0.08]);
      cd.force(v, [1.5, 0.08], [p.H, -p.V], 0.07, { into: true });
      const k = e.x ? 1.1 / Math.max(5, ...e.x.map(Math.abs)) : 0;
      u.forEach((q, i) => {
        cd.line(v, st.sub(q.r, st.scale(q.f, 2)), st.add(q.r, st.scale(q.f, 2)), { color: '--ink-3', dash: [3, 5], width: 1 });
        if (e.x && Math.abs(e.x[i]) > 1e-6) cd.force(v, q.r, st.scale(q.f, e.x[i]), k, { into: e.x[i] > 0, color: '--c1', label: EM.fix(e.x[i], 1) });
      });
      sim.set('k', e.rank + ' · ' + (e.kind === 'isostatica' ? 'isostática' : 'restricciones impropias: la viga se desliza'));
      sim.set('r', e.x ? 'A = ' + EM.fix(e.x[0], 2) + ', B = ' + EM.fix(e.x[1], 2) + ', C = ' + EM.fix(e.x[2], 2) + ' kN' : 'no hay solución para estas cargas');
    });
  });

  EM.defineSim('det-asiento', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'w', 'Carga uniforme', 2, 30, 1, 10, 'kN/m');
    EM.sl(sim, 'd', 'Asiento del apoyo central', 0, 20, 0.5, 0, 'mm');
    EM.sl(sim, 'EI', 'Rigidez a flexión EI', 5000, 60000, 1000, 20000, 'kN·m²');
    const L = 5;
    sim.out('R', 'Reacciones: extremos · centro', { hl: true });
    sim.out('p', 'Parte de la carga en el centro');
    sim.onDraw(() => {
      const p = sim.p, d = p.d / 1000;
      let Rc = Math.max(0, (10 / 8) * p.w * L - (6 * p.EI * d) / L ** 3);
      const Re = (2 * p.w * L - Rc) / 2;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1, x1: 11, y0: -3.6, y1: 2.2 });
      /* deflexión: superposición de carga uniforme (luz 2L) y fuerza central Rc */
      const Lt = 2 * L;
      const y = (x) => {
        const s = x <= L ? x : Lt - x;
        const yw = (p.w * s * (Lt ** 3 - 2 * Lt * s * s + s ** 3)) / (24 * p.EI);
        const yr = (Rc * s * (3 * Lt * Lt - 4 * s * s)) / (48 * p.EI);
        return yw - yr;
      };
      const pts = [];
      for (let i = 0; i <= 100; i++) { const x = (Lt * i) / 100; pts.push([x, -y(x) * 60]); }
      cd.dist(v, 0, Lt, 0.5, p.w, p.w, 0.9 / 30, { label: 'w' });
      cd.line(v, [0, 0], [Lt, 0], { color: '--ink-3', dash: [4, 4], width: 1 });
      cd.path(v, pts, { color: '--ink', width: 5 });
      const yc = -d * 60;
      cd.pin(v, [0, 0]); cd.roller(v, [Lt, 0]); cd.roller(v, [L, yc - 0.02]);
      const k = 1.5 / Math.max(1, (10 / 8) * 30 * L);
      cd.force(v, [0, -0.9], [0, Re], k, { into: true, color: '--c1', label: EM.fix(Re, 1) });
      cd.force(v, [Lt, -0.9], [0, Re], k, { into: true, color: '--c1', label: EM.fix(Re, 1) });
      if (Rc > 0.01) cd.force(v, [L, yc - 0.9], [0, Rc], k, { into: true, color: '--c2', label: EM.fix(Rc, 1) });
      cd.text(v, [8.4, -3.3], 'deformada ×60', { color: '--ink-3', size: 11 });
      sim.set('R', EM.fix(Re, 2) + ' kN · ' + EM.fix(Rc, 2) + ' kN');
      sim.set('p', EM.fix((100 * Rc) / (2 * p.w * L), 1) + ' %' + (Rc === 0 ? ' (la viga se separa del apoyo)' : ''));
    });
  });
})();
