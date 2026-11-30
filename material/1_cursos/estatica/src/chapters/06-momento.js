/* Capítulo 6 — Momento */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  const L = { size: 12.5, color: '--ink', weight: 600, halo: true, align: 'center' };
  EM.defineSim('mom-llave', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'r', 'Distancia del punto de aplicación', 0.05, 0.4, 0.01, 0.25, 'm');
    EM.sl(sim, 'F', 'Fuerza', 10, 400, 5, 160, 'N');
    EM.sl(sim, 'th', 'Ángulo entre la llave y la fuerza', -180, 180, 1, 90, '°');
    sim.out('M', 'Momento', { hl: true });
    sim.out('d', 'Brazo d · componente perpendicular');
    sim.onDraw(() => {
      const p = sim.p, th = st.rad(p.th), P = [p.r, 0], F = st.polar(p.F, th), M = st.cross2(P, F);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -0.15, x1: 0.6, y0: -0.25, y1: 0.25 });
      cd.beam(v, [0, 0], [0.42, 0], { width: 16 });
      cd.circle(v, [0, 0], 0.045); cd.circle(v, [0, 0], 0.022, { fill: '--canvas' });
      const u = st.unit(F), foot = st.sub(P, st.scale(u, st.dot(P, u)));
      cd.line(v, st.sub(P, st.scale(u, 0.6)), st.add(P, st.scale(u, 0.6)), { color: '--ink-3', dash: [5, 5], width: 1 });
      cd.line(v, [0, 0], foot, { color: '--c3', width: 2.4 });
      if (Math.hypot(foot[0], foot[1]) > 0.02) cd.text(v, st.scale(foot, 0.5), 'd', { color: '--c3', weight: 700 });
      cd.force(v, P, F, 0.16 / 400, { label: 'F' });
      cd.moment(v, [0, 0], Math.abs(M) < 0.05 ? 0 : M, { r: 30 });
      cd.angle(v, P, 0, th, 22, 'θ');
      sim.set('M', EM.fix(M, 2) + ' N·m ' + (M > 0.01 ? '(antihorario)' : M < -0.01 ? '(horario)' : ''));
      sim.set('d', EM.fix(Math.abs(M) / p.F, 3) + ' m · ' + EM.fix(Math.abs(p.F * Math.sin(th)), 1) + ' N');
    });
  });

  EM.defineSim('mom-varignon', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    let O = [0, 0];
    const A = [2.2, 1.2];
    EM.sl(sim, 'F1', 'F₁ (dirección x)', -300, 300, 10, 150, 'N');
    EM.sl(sim, 'F2', 'F₂ (dirección y)', -300, 300, 10, 260, 'N');
    sim.out('a', 'Σ momentos de las componentes', { hl: true });
    sim.out('b', 'Momento de la resultante (F·d)');
    let v;
    EM.pointer(cv, {
      down: () => 'O', move: (_, px, py) => { O = v.inv(px, py); sim.redraw(); }, hover: () => true
    });
    sim.onDraw(() => {
      const F = [sim.p.F1, sim.p.F2], r = st.sub(A, O), R = st.norm(F);
      EM.draw.clear(cv);
      v = cd.view(cv, { x0: -2, x1: 5, y0: -1.4, y1: 3.2 });
      const k = 1.5 / 300;
      if (R > 1) {
        const u = st.unit(F), foot = st.add(A, st.scale(u, st.dot(st.sub(O, A), u)));
        cd.line(v, st.sub(A, st.scale(u, 8)), st.add(A, st.scale(u, 8)), { color: '--ink-3', dash: [5, 5], width: 1 });
        cd.line(v, O, foot, { color: '--c3', width: 2 });
      }
      cd.line(v, O, A, { color: '--ink-2', width: 1.4 });
      cd.force(v, A, [F[0], 0], k, { color: '--c1', label: 'F₁' });
      cd.force(v, A, [0, F[1]], k, { color: '--c5', label: 'F₂' });
      cd.force(v, A, F, k, { label: 'R', width: 3.2 });
      cd.joint(v, O, { r: 6, fill: '--accent' }); cd.text(v, O, 'O (arrastre)', { dy: 17 });
      cd.joint(v, A); cd.text(v, A, 'A', { dy: 15, dx: 8 });
      const m1 = -r[1] * F[0], m2 = r[0] * F[1], u = st.unit(F);
      const d = R > 1 ? Math.abs(st.cross2(r, u)) : 0;
      sim.set('a', EM.fix(m1, 1) + ' + ' + EM.fix(m2, 1) + ' = ' + EM.fix(m1 + m2, 1) + ' N·m');
      sim.set('b', EM.fix(R, 1) + ' N × ' + EM.fix(d, 3) + ' m = ' + EM.fix(R * d, 1) + ' N·m');
    });
  });

  EM.defineSim('mom-3d', function (sim) {
    const cv = sim.canvas({ aspect: 1.4 });
    const view = new EM.View3D(sim, cv, { radius: 3.4 });
    EM.sl(sim, 'Fx', 'F_x', -200, 200, 5, 40, 'N');
    EM.sl(sim, 'Fy', 'F_y', -200, 200, 5, -60, 'N');
    EM.sl(sim, 'Fz', 'F_z', -200, 200, 5, 120, 'N');
    sim.out('M', 'M_O = r × F', { hl: true });
    sim.out('m', 'Módulo');
    sim.onDraw(() => {
      const r = [0.2, 0.35, 0.1], F = [sim.p.Fx, sim.p.Fy, sim.p.Fz], M = st.cross(r, F);
      const R = st.scale(r, 5), Fd = st.scale(F, 1.6 / 160), Md = st.scale(M, 1 / 30);
      view.begin().axes({ len: 2.4 });
      view.poly([[0, 0, 0], R, st.add(R, Fd), Fd], { fill: '--accent', alpha: 0.2, stroke: '--accent' });
      view.arrow([0, 0, 0], R, { color: '--ink', width: 2.6 }).arrow(R, st.add(R, Fd), { color: '--c2', width: 3 });
      view.arrow([0, 0, 0], Md, { color: '--c5', width: 3.4 });
      view.text(R, 'r', Object.assign({ dy: 14 }, L)).text(st.add(R, Fd), 'F', Object.assign({}, L, { color: '--c2' })).text(Md, 'M', Object.assign({}, L, { color: '--c5' }));
      view.render();
      sim.set('M', '(' + M.map((q) => EM.fix(q, 1)).join(', ') + ') N·m');
      sim.set('m', EM.fix(st.norm(M), 1) + ' N·m');
    });
  });
})();
