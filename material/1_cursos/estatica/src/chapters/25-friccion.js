/* Capítulo 25 — Fricción */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('fri-plano', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'th', 'Inclinación', 0, 50, 0.5, 20, '°');
    EM.sl(sim, 'P', 'Fuerza paralela hacia arriba', 0, 1000, 5, 0, 'N');
    EM.sl(sim, 'ms', 'μ estático', 0.05, 1, 0.01, 0.3);
    EM.sl(sim, 'mk', 'μ cinético', 0.05, 1, 0.01, 0.25);
    sim.out('s', 'Estado', { hl: true });
    sim.out('f', 'Fricción · límite μsN');
    sim.out('P', 'Rango de P sin movimiento');
    sim.onDraw(() => {
      const p = sim.p, th = st.rad(p.th), W = 1000, mk = Math.min(p.mk, p.ms), r = st.incline(W, th, p.ms, mk, p.P);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -0.3, x1: 5, y0: -1.1, y1: 3.4, box: { x: 0, y: 0, w: cv.w * 0.58, h: cv.h } });
      const u = [Math.cos(th), Math.sin(th)], n = [-u[1], u[0]], L = 4.2;
      cd.fill(v, [[0, 0], [L * u[0], 0], [L * u[0], L * u[1]]], { color: '--surface-3' });
      const C = [2.2 * u[0] + n[0] * 0.35, 2.2 * u[1] + n[1] * 0.35];
      cd.block(v, C, 1, 0.7, th, { color: '--accent', alpha: 0.4 });
      const k = 1.4 / 1000;
      cd.force(v, C, [0, -W], k, { label: 'W' });
      cd.force(v, C, st.scale(n, r.N), k, { color: '--c1', label: 'N' });
      if (Math.abs(r.f) > 5) cd.force(v, [C[0] - n[0] * 0.35, C[1] - n[1] * 0.35], st.scale(u, r.f), k, { color: '--c3', label: 'f' });
      if (p.P) cd.force(v, C, st.scale(u, p.P), k, { color: '--c5', label: 'P' });
      cd.angle(v, [0, 0], 0, th, 36, 'θ');
      const pl = new EM.Plot(cv.ctx, { x: cv.w * 0.6, y: 0, w: cv.w * 0.4, h: cv.h, xmin: 0, xmax: 50, ymin: 0, ymax: 800, xlabel: 'θ (°)', ylabel: '|f| (N)' });
      pl.frame().fn((a) => { const q = st.incline(W, st.rad(a), p.ms, mk, p.P); return Math.abs(q.f); }, { color: '--c3', breakJumps: true, n: 500 });
      pl.fn((a) => p.ms * W * Math.cos(st.rad(a)), { color: '--ink-3', dash: [5, 4] });
      pl.dot(p.th, Math.abs(r.f), { color: '--c2' });
      pl.legend([{ label: 'fricción', color: '--c3' }, { label: 'μs N', color: '--ink-3', dash: [5, 4] }], 'tl');
      sim.set('s', r.state === 'reposo' ? 'en reposo' : (r.state === 'baja' ? 'se desliza hacia abajo' : 'se desliza hacia arriba') + ', a = ' + EM.fix(Math.abs(r.a), 2) + ' m/s²');
      sim.set('f', EM.fix(Math.abs(r.f), 1) + ' N · ' + EM.fix(p.ms * r.N, 1) + ' N');
      sim.set('P', EM.fix(Math.max(0, W * (Math.sin(th) - p.ms * Math.cos(th))), 1) + ' a ' + EM.fix(W * (Math.sin(th) + p.ms * Math.cos(th)), 1) + ' N');
    });
  });

  EM.defineSim('fri-vuelco', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'P', 'Fuerza horizontal', 0, 400, 1, 80, 'N');
    EM.sl(sim, 'h', 'Altura donde se empuja', 0.1, 1.8, 0.02, 1.2, 'm');
    EM.sl(sim, 'b', 'Ancho', 0.2, 1.5, 0.02, 0.6, 'm');
    EM.sl(sim, 'mu', 'μ estático', 0.05, 1, 0.01, 0.4);
    sim.out('l', 'Para deslizar · para volcar', { hl: true });
    sim.out('s', 'Estado');
    sim.out('x', 'Posición de N desde el centro');
    sim.onDraw(() => {
      const p = sim.p, W = 500, r = st.slipTip(W, p.b, p.h, p.mu);
      const moving = p.P > r.P + 1e-9;
      const x = Math.min(p.b / 2, (p.P * p.h) / W);
      const tip = moving && r.first === 'vuelca', th = tip ? st.rad(-10) : 0, dx = moving && !tip ? 0.15 : 0;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.8, x1: 1.8, y0: -1, y1: 2.2 });
      cd.ground(v, [-1.6, 0], [1.6, 0], 1);
      const pivot = [p.b / 2 + dx, 0];
      const rot = (q) => { const a = q[0] + dx - pivot[0], b = q[1]; return [pivot[0] + a * Math.cos(th) - b * Math.sin(th), a * Math.sin(th) + b * Math.cos(th)]; };
      cd.fill(v, [[-p.b / 2, 0], [p.b / 2, 0], [p.b / 2, 1.8], [-p.b / 2, 1.8]].map(rot), { color: '--accent', alpha: 0.3 });
      const k = 0.7 / 500;
      if (p.P) cd.force(v, rot([-p.b / 2, p.h]), [p.P, 0], k, { into: true, label: 'P' });
      cd.force(v, rot([0, 0.9]), [0, -W], k, { color: '--c4', label: 'W' });
      if (!tip) {
        cd.force(v, [x + dx, 0], [0, W], k, { into: true, color: '--c1', label: 'N' });
        const f = Math.min(p.P, p.mu * W);
        if (f) cd.force(v, [x + dx, 0.02], [-f, 0], k, { color: '--c3', label: 'f' });
      }
      sim.set('l', EM.fix(r.Pslip, 0) + ' N · ' + EM.fix(r.Ptip, 0) + ' N');
      sim.set('s', !moving ? 'en reposo' : tip ? 'vuelca' : 'desliza');
      sim.set('x', EM.fix(x, 3) + ' m (borde en ' + EM.fix(p.b / 2, 3) + ')');
    });
  });

  EM.defineSim('fri-escalera', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 'th', 'Ángulo con la horizontal', 30, 85, 0.5, 65, '°');
    EM.sl(sim, 'd', 'Posición de la persona (a lo largo)', 0, 5, 0.1, 4, 'm');
    EM.sl(sim, 'mu', 'μ en el piso', 0.1, 0.9, 0.01, 0.4);
    sim.out('s', 'Estado', { hl: true });
    sim.out('f', 'Fricción requerida / disponible');
    sim.out('m', 'Ángulo mínimo para esta posición');
    sim.onDraw(() => {
      const p = sim.p, L = 5, W = 200, Wp = 700, th = st.rad(p.th);
      const Nf = W + Wp, Nw = ((W * L) / 2 + Wp * p.d) * Math.cos(th) / (L * Math.sin(th));
      const ok = Nw <= p.mu * Nf + 1e-9;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.4, x1: 6, y0: -1.8, y1: 5.4 });
      const A = [L * Math.cos(th), 0], B = [0, L * Math.sin(th)];
      cd.ground(v, [0, 0], [5.6, 0], 1); cd.ground(v, [0, 5.2], [0, 0], 1);
      cd.beam(v, A, B, { width: 8, color: ok ? '--surface-3' : '--pos' });
      const P = [A[0] - p.d * Math.cos(th), p.d * Math.sin(th)];
      cd.circle(v, [P[0], P[1] + 0.75], 0.16, { fill: '--accent' }); cd.line(v, P, [P[0], P[1] + 0.6], { color: '--accent', width: 4 });
      const k = 1.3 / 900;
      cd.force(v, P, [0, -Wp], k, { label: '700' });
      cd.force(v, [A[0] / 2, B[1] / 2], [0, -W], k, { color: '--c4', label: '200' });
      cd.force(v, A, [0, Nf], k, { into: true, color: '--c1', label: 'N' });
      cd.force(v, A, [-Math.min(Nw, p.mu * Nf), 0], k, { color: '--c3', label: 'f' });
      cd.force(v, B, [Nw, 0], k, { into: true, color: '--c1', label: 'N_p' });
      sim.set('s', ok ? 'en equilibrio' : 'el pie de la escalera resbala');
      sim.set('f', EM.fix(Nw, 1) + ' / ' + EM.fix(p.mu * Nf, 1) + ' N');
      sim.set('m', EM.fix(st.deg(st.ladderMin(L, W, Wp, p.d, p.mu)), 1) + '°');
    });
  });
})();
