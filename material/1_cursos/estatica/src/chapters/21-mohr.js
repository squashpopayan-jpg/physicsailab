/* Capítulo 21 — Mohr */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('mohr-circulo', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'b', 'Rama horizontal', 40, 150, 5, 100, 'mm');
    EM.sl(sim, 'h', 'Rama vertical (total)', 60, 160, 5, 150, 'mm');
    EM.sl(sim, 't', 'Espesor', 8, 30, 1, 20, 'mm');
    EM.sl(sim, 'th', 'Giro de los ejes θ', -90, 90, 0.5, 0, '°');
    let P = null;
    sim.button('Ir a los ejes principales', () => { sim.ctl.th.set(Math.round(st.deg(P.th) * 2) / 2); });
    sim.out('I', 'I_u · I_v · I_uv (10⁶ mm⁴)', { hl: true });
    sim.out('p', 'Principales I₁ · I₂ · θp');
    sim.onDraw(() => {
      const p = sim.p, t = p.t;
      const pts = [[0, 0], [p.b, 0], [p.b, t], [t, t], [t, p.h], [0, p.h]];
      const s = st.polygon(pts), k = 1e6;
      P = st.principal(s.Ix, s.Iy, s.Ixy);
      const th = st.rad(p.th), r = st.rotInertia(s.Ix, s.Iy, s.Ixy, th);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -110, x1: 160, y0: -80, y1: 190, box: { x: 0, y: 0, w: cv.w * 0.46, h: cv.h } });
      cd.fill(v, pts.map((q) => [q[0] - s.cx + 20, q[1] - s.cy + 55]), { color: '--accent', alpha: 0.3 });
      const O = [20, 55];
      for (const [a, c, n, w] of [[th, '--c2', 'u', 2], [th + Math.PI / 2, '--c1', 'v', 2], [P.th, '--ink-3', '1', 1]]) {
        const d = [Math.cos(a), Math.sin(a)];
        cd.line(v, [O[0] - d[0] * 100, O[1] - d[1] * 100], [O[0] + d[0] * 100, O[1] + d[1] * 100], { color: c, width: w, dash: w === 1 ? [5, 4] : null });
        cd.text(v, [O[0] + d[0] * 112, O[1] + d[1] * 112], n, { color: c, weight: 700 });
      }
      cd.joint(v, O, { r: 3.5, fill: '--ink' });
      const box = { x: cv.w * 0.47, y: 0, w: cv.w * 0.53, h: cv.h };
      const w = cd.view(cv, { x0: (P.C - P.R * 1.35) / k, x1: (P.C + P.R * 1.35) / k, y0: (-P.R * 1.35) / k, y1: (P.R * 1.35) / k, box });
      cd.line(w, [(P.C - P.R * 1.3) / k, 0], [(P.C + P.R * 1.3) / k, 0], { color: '--axis' });
      cd.circle(w, [P.C / k, 0], P.R / k, { fill: 'none', color: '--c4', width: 2 });
      const X = [r.Iu / k, r.Iuv / k], Y = [r.Iv / k, -r.Iuv / k];
      cd.line(w, X, Y, { color: '--ink-2' });
      cd.joint(w, X, { r: 5, fill: '--c2' }); cd.joint(w, Y, { r: 5, fill: '--c1' });
      cd.text(w, X, 'u', { dx: 12, dy: -10, weight: 700 }); cd.text(w, Y, 'v', { dx: -12, dy: 12, weight: 700 });
      cd.joint(w, [P.I1 / k, 0], { r: 3.5 }); cd.joint(w, [P.I2 / k, 0], { r: 3.5 });
      cd.text(w, [P.I1 / k, 0], 'I₁', { dx: 12, dy: 12 }); cd.text(w, [P.I2 / k, 0], 'I₂', { dx: -12, dy: 12 });
      cd.text(w, [P.C / k, (P.R * 1.25) / k], 'I_{uv} frente a I', { size: 11, color: '--ink-3' });
      sim.set('I', EM.fix(r.Iu / k, 3) + ' · ' + EM.fix(r.Iv / k, 3) + ' · ' + EM.fix(r.Iuv / k, 3));
      sim.set('p', EM.fix(P.I1 / k, 3) + ' · ' + EM.fix(P.I2 / k, 3) + ' · ' + EM.fix(st.deg(P.th), 2) + '°');
    });
  });
})();
