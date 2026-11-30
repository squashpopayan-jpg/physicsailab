/* Capítulo 2 — Fuerzas en el plano */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  const ang = (v) => EM.fix(st.deg(Math.atan2(v[1], v[0])), 1) + '°';
  EM.defineSim('vec-suma', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    const F = [[376, 137], [-104, 591], [-300, -150]];
    sim.seg('n', { label: 'Número de fuerzas', options: [[2, '2'], [3, '3']], value: 2 });
    sim.seg('modo', { label: 'Construcción', options: [['par', 'Paralelogramo'], ['pol', 'Polígono']], value: 'par' });
    sim.button('Cerrar el polígono (F₃)', () => { sim.ctl.n.set(3); F[2] = [-F[0][0] - F[1][0], -F[0][1] - F[1][1]]; });
    sim.out('R', 'Resultante', { hl: true });
    sim.out('c', 'Componentes');
    let v;
    EM.pointer(cv, {
      down: (px, py) => { const i = F.slice(0, sim.p.n).findIndex((f) => Math.hypot(v.X(f[0]) - px, v.Y(f[1]) - py) < 18); return i < 0 ? null : { i }; },
      move: (a, px, py) => { F[a.i] = v.inv(px, py).map((q) => Math.round(Math.max(-900, Math.min(900, q)))); sim.redraw(); },
      hover: (px, py) => F.slice(0, sim.p.n).some((f) => Math.hypot(v.X(f[0]) - px, v.Y(f[1]) - py) < 18)
    });
    sim.onDraw(() => {
      const fs = F.slice(0, sim.p.n), R = st.sum(fs);
      EM.draw.clear(cv);
      v = cd.view(cv, { x0: -1000, x1: 1000, y0: -700, y1: 900 });
      cd.line(v, [-1000, 0], [1000, 0], { color: '--grid-2' }); cd.line(v, [0, -700], [0, 900], { color: '--grid-2' });
      const cols = ['--c1', '--c3', '--c5'];
      if (sim.p.modo === 'pol') {
        let q = [0, 0];
        fs.forEach((f, i) => { cd.force(v, q, f, 1, { color: cols[i], dash: [6, 4], width: 1.6 }); q = st.add(q, f); });
      } else if (fs.length === 2) {
        cd.line(v, fs[0], R, { color: '--ink-3', dash: [5, 4] }); cd.line(v, fs[1], R, { color: '--ink-3', dash: [5, 4] });
      }
      fs.forEach((f, i) => { cd.force(v, [0, 0], f, 1, { color: cols[i], label: 'F' + '₁₂₃'[i] }); cd.circle(v, f, 5, { px: true, fill: '--surface', color: cols[i] }); });
      if (st.norm(R) > 5) cd.force(v, [0, 0], R, 1, { color: '--c2', width: 3.5, label: 'R' });
      sim.set('R', st.norm(R) < 5 ? '0 N (equilibrio)' : EM.fix(st.norm(R), 1) + ' N a ' + ang(R));
      sim.set('c', 'R_x = ' + EM.fix(R[0], 0) + ' N, R_y = ' + EM.fix(R[1], 0) + ' N');
    });
  });

  EM.defineSim('vec-oblicua', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 'F', 'Fuerza', 100, 1000, 10, 800, 'N');
    EM.sl(sim, 't', 'Dirección de F', -90, 90, 1, 0, '°');
    EM.sl(sim, 'a1', 'Eje 1', 0, 85, 1, 30, '°');
    EM.sl(sim, 'a2', 'Eje 2', -85, 0, 1, -45, '°');
    sim.out('c', 'Componentes oblicuas', { hl: true });
    sim.out('p', 'Proyecciones sobre los ejes');
    sim.onDraw(() => {
      const p = sim.p, F = st.polar(p.F, st.rad(p.t)), a1 = st.rad(p.a1), a2 = st.rad(p.a2);
      const c = Math.abs(p.a1 - p.a2) < 1 ? null : st.resolve(F, a1, a2);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -500, x1: 1500, y0: -800, y1: 800 });
      for (const a of [a1, a2]) cd.line(v, st.polar(-500, a), st.polar(1500, a), { color: '--ink-3', dash: [6, 5], width: 1.1 });
      if (c) {
        const A = st.polar(c[0], a1), B = st.polar(c[1], a2);
        cd.line(v, A, F, { color: '--ink-3', dash: [3, 4] }); cd.line(v, B, F, { color: '--ink-3', dash: [3, 4] });
        cd.force(v, [0, 0], A, 1, { color: '--c1', label: 'F₁' });
        cd.force(v, [0, 0], B, 1, { color: '--c3', label: 'F₂' });
      }
      cd.force(v, [0, 0], F, 1, { color: '--c2', width: 3.4, label: 'F' });
      const pr = [a1, a2].map((a) => st.dot(F, [Math.cos(a), Math.sin(a)]));
      pr.forEach((q, i) => { const P = st.polar(q, [a1, a2][i]); cd.line(v, F, P, { color: i ? '--c3' : '--c1', width: 1, dash: [1, 4] }); cd.joint(v, P, { r: 3.5 }); });
      sim.set('c', c ? 'F₁ = ' + EM.fix(c[0], 1) + ' N, F₂ = ' + EM.fix(c[1], 1) + ' N' : 'ejes casi paralelos: no hay solución');
      sim.set('p', EM.fix(pr[0], 1) + ' N, ' + EM.fix(pr[1], 1) + ' N');
    });
  });
})();
