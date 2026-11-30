/* Capítulo 8 — Sistemas equivalentes */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  const L = { size: 12.5, color: '--ink', weight: 600, halo: true, align: 'center' };
  EM.defineSim('eq-camion', function (sim) {
    const cv = sim.canvas({ aspect: 2.1 });
    const def = [[0, 4], [3, 6], [6, 2]];
    def.forEach(([x, P], i) => {
      EM.sl(sim, 'x' + i, 'Posición ' + (i + 1), 0, 8, 0.1, x, 'm');
      EM.sl(sim, 'P' + i, 'Carga ' + (i + 1) + ' (hacia abajo +)', -8, 8, 0.5, P, 'kN');
    });
    sim.out('R', 'Resultante', { hl: true });
    sim.out('x', 'Posición de la línea de acción');
    sim.onDraw(() => {
      const p = sim.p, fs = def.map((_, i) => ({ r: [p['x' + i], 0], F: [0, -p['P' + i]] }));
      const R = st.reduce2(fs);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1, x1: 9, y0: -2.4, y1: 2.4 });
      cd.beam(v, [0, 0], [8, 0]);
      fs.forEach((f, i) => cd.force(v, f.r, f.F, 1.3 / 8, { into: true, color: '--c4', label: String(i + 1) }));
      const x = Math.abs(R.R[1]) > 1e-9 ? R.M / R.R[1] : null;
      if (x !== null && x > -3 && x < 11) {
        cd.force(v, [x, -0.1], [0, R.R[1]], 1.8 / 24, { color: '--c2', label: 'R', width: 3.6 });
        cd.line(v, [x, -2.2], [x, 2], { color: '--c2', width: 1, dash: [5, 5] });
        cd.dim(v, [0, -2], [x, -2], EM.fix(x, 2) + ' m', 0);
      }
      sim.set('R', x === null ? 'par puro de ' + EM.fix(R.M, 2) + ' kN·m' : EM.fix(Math.abs(R.R[1]), 1) + ' kN hacia ' + (R.R[1] < 0 ? 'abajo' : 'arriba'));
      sim.set('x', x === null ? 'no hay resultante' : EM.fix(x, 3) + ' m');
    });
  });

  EM.defineSim('eq-plano', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    const fs = [{ r: [-2, 0.8], F: [1.5, 0.5] }, { r: [0.5, -1], F: [-0.4, 1.4] }, { r: [2, 0.6], F: [0.6, -0.9] }];
    let v;
    sim.button('Convertir en par', () => { fs[2].F = [-fs[0].F[0] - fs[1].F[0], -fs[0].F[1] - fs[1].F[1]]; });
    sim.out('R', 'Resultante (kN)', { hl: true });
    sim.out('M', 'Momento respecto del origen');
    const hit = (px, py) => {
      for (let i = 0; i < fs.length; i++) {
        if (Math.hypot(v.X(fs[i].r[0]) - px, v.Y(fs[i].r[1]) - py) < 16) return { i, k: 'r' };
        const t = st.add(fs[i].r, fs[i].F);
        if (Math.hypot(v.X(t[0]) - px, v.Y(t[1]) - py) < 16) return { i, k: 'F' };
      }
      return null;
    };
    EM.pointer(cv, {
      down: hit,
      move: (a, px, py) => { const q = v.inv(px, py); if (a.k === 'r') fs[a.i].r = q; else fs[a.i].F = st.sub(q, fs[a.i].r); sim.redraw(); },
      hover: (px, py) => !!hit(px, py)
    });
    sim.onDraw(() => {
      const R = st.reduce2(fs);
      EM.draw.clear(cv);
      v = cd.view(cv, { x0: -5, x1: 5, y0: -3.2, y1: 3.8 });
      cd.line(v, [-4, 0], [4, 0], { color: '--grid-2' }); cd.line(v, [0, -2.4], [0, 2.4], { color: '--grid-2' });
      fs.forEach((f, i) => {
        cd.force(v, f.r, f.F, 1, { color: '--c1', label: 'F' + '₁₂₃'[i] });
        cd.joint(v, f.r, { r: 5 }); cd.circle(v, st.add(f.r, f.F), 5, { px: true, fill: '--surface', color: '--c1' });
      });
      if (R.mag > 0.02) {
        const u = st.unit(R.R);
        cd.line(v, st.sub(R.p, st.scale(u, 12)), st.add(R.p, st.scale(u, 12)), { color: '--c2', dash: [6, 5], width: 1.2 });
        cd.force(v, R.p, R.R, 1, { color: '--c2', width: 3.6, label: 'R' });
        cd.line(v, [0, 0], R.p, { color: '--c3', width: 1.6 });
      } else cd.moment(v, [0, 0], R.M, { r: 36, label: 'par' });
      cd.joint(v, [0, 0], { r: 4, fill: '--ink' });
      sim.set('R', '(' + EM.fix(R.R[0], 2) + ', ' + EM.fix(R.R[1], 2) + ')');
      sim.set('M', EM.fix(R.M, 2) + ' kN·m' + (R.mag > 0.02 ? ' · distancia de la línea de acción ' + EM.fix(Math.abs(R.M) / R.mag, 2) + ' m' : ' (par puro)'));
    });
  });

  EM.defineSim('eq-wrench', function (sim) {
    const cv = sim.canvas({ aspect: 1.4 });
    const view = new EM.View3D(sim, cv, { radius: 3.4 });
    EM.sl(sim, 'C', 'Par en x', -120, 120, 5, 40, 'N·m');
    EM.sl(sim, 'F2', 'Segunda fuerza (en y)', -100, 100, 5, 60, 'N');
    sim.out('R', 'R y M_O');
    sim.out('p', 'Paso de la llave de torsión', { hl: true });
    sim.out('r', 'Punto del eje central');
    sim.onDraw(() => {
      const fs = [{ r: [0, 0, 0], F: [0, 0, 100] }, { r: [2, 0, 0], F: [0, sim.p.F2, 0] }];
      const q = st.reduce3(fs, [[sim.p.C, 0, 0]]);
      view.begin().axes({ len: 2.4 });
      for (const f of fs) { view.arrow(f.r, st.add(f.r, st.scale(f.F, 0.012)), { color: '--c1', width: 2.6 }); view.point(f.r, { color: '--ink', r: 3.5 }); }
      if (q.p) {
        const u = st.unit(q.R);
        view.line(st.sub(q.p, st.scale(u, 3)), st.add(q.p, st.scale(u, 3)), { color: '--c2', width: 1.4, dash: [7, 4], seg: 10 });
        view.arrow(q.p, st.add(q.p, st.scale(q.R, 0.012)), { color: '--c2', width: 3.6 });
        view.arrow(q.p, st.add(q.p, st.scale(q.Mpar, 0.016)), { color: '--c5', width: 3 });
        view.line([0, 0, 0], q.p, { color: '--c3', width: 1.6 });
        view.point(q.p, { color: '--c3', r: 5 });
        view.text(st.add(q.p, st.scale(q.R, 0.0135)), 'R', Object.assign({}, L, { color: '--c2' })).text(st.add(q.p, st.scale(q.Mpar, 0.019)), 'C', Object.assign({}, L, { color: '--c5' }));
      }
      view.render();
      sim.set('R', '(' + q.R.map((x) => EM.fix(x, 0)).join(', ') + ') N · (' + q.M.map((x) => EM.fix(x, 0)).join(', ') + ') N·m');
      sim.set('p', q.p ? EM.fix(q.pitch, 3) + ' m (par axial ' + EM.fix(st.norm(q.Mpar), 1) + ' N·m)' : 'resultante nula: par puro');
      sim.set('r', q.p ? '(' + q.p.map((x) => EM.fix(x, 3)).join(', ') + ') m' : '—');
    });
  });
})();
