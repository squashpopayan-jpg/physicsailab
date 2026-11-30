/* Capítulo 26 — Control predictivo basado en modelo (MPC) */
(function () {
  'use strict';
  const EM = window.EM, ss = EM.ss, la = EM.la, mpc = EM.mpc;

  /* Integrador doble muestreado cada Ts = 0.2 s (posición y velocidad): x⁺ = A x + B u */
  const Ts = 0.2, A2 = [[1, Ts], [0, 1]], B2 = [[(Ts * Ts) / 2], [Ts]], Q2 = [[1, 0], [0, 0.1]], R2 = [[0.1]];
  const cost = (o) => { let J = 0; for (let k = 0; k < o.x.length; k++) J += o.x[k][0] * o.x[k][0] * Q2[0][0] + o.x[k][1] * o.x[k][1] * Q2[1][1] + R2[0][0] * o.u[k] * o.u[k]; return J; };
  const cache = new Map();
  function runBoth(N, umax, x0, steps) {
    const key = [N, umax, x0, steps].join('|');
    if (cache.has(key)) return cache.get(key);
    const c = mpc.setup(A2, B2, Q2, R2, N, -umax, umax);
    const m = mpc.simulate(c, [x0, 0], steps), l = mpc.simulate(c, [x0, 0], steps, { unconstrained: true });
    const res = { m, l, Jm: cost(m), Jl: cost(l) };
    if (cache.size > 60) cache.clear();
    cache.set(key, res);
    return res;
  }
  const settle = (o, tol) => { let last = -1; for (let k = 0; k < o.x.length; k++) if (Math.abs(o.x[k][0]) > tol || Math.abs(o.x[k][1]) > tol) last = k; return (last + 1) * Ts; };
  const stairs = (ts, us) => { const X = [], Y = []; for (let k = 0; k < us.length; k++) { X.push(ts[k], ts[k] + Ts); Y.push(us[k], us[k]); } return [X, Y]; };

  /* 26.1 Horizonte y restricciones */
  EM.defineSim('mpc-horizonte', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    sim.slider('N', { label: 'Horizonte de predicción N (pasos de 0.2 s)', min: 1, max: 10, step: 1, value: 8, fmt: (v) => v.toFixed(0) });
    sim.slider('umax', { label: 'Límite de la señal de control |u| ≤ u_máx', min: 0.3, max: 3, step: 0.05, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.slider('x0', { label: 'Posición inicial (la velocidad inicial es 0)', min: 1, max: 8, step: 0.1, value: 5, fmt: (v) => v.toFixed(1) });
    sim.out('Jm', 'Costo acumulado en 15 s · MPC con restricciones', { hl: true });
    sim.out('Jl', 'Costo acumulado en 15 s · LQR (u = −Kx) recortado a ±u_máx');
    sim.out('os', 'Cruce por debajo de cero (rebase): mínimo de la posición · MPC / LQR recortado');
    sim.out('ts', 'Tiempo para quedar dentro de |x| < 0.05: MPC / LQR recortado');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, steps = 75, r = runBoth(Math.round(p.N), p.umax, p.x0, steps);
      const ts = r.m.x.map((_, k) => k * Ts);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.58;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: steps * Ts, ymin: Math.min(-2.5, -p.x0 * 0.45), ymax: p.x0 * 1.08, ylabel: 'posición x₁', ml: 50, mb: 6, mt: 8 });
      pl.frame(); pl.hline(0, { color: '--ink-3', width: 1, dash: [4, 4] });
      pl.xy(ts, r.l.x.map((q) => q[0]), { color: '--c2', width: 2, dash: [6, 4] });
      pl.xy(ts, r.m.x.map((q) => q[0]), { color: '--c1', width: 2.8 });
      pl.legend([{ label: 'MPC', color: '--c1' }, { label: 'LQR recortado', color: '--c2', dash: [6, 4] }], 'tr');
      const [sx, sm] = stairs(ts, r.m.u), [, sl] = stairs(ts, r.l.u);
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: steps * Ts, ymin: -p.umax * 1.5, ymax: p.umax * 1.5, xlabel: 't (s)', ylabel: 'u aplicada', ml: 50, mt: 8 });
      pu.frame(); pu.hline(p.umax, { color: '--c4', width: 1.4, dash: [3, 3] }); pu.hline(-p.umax, { color: '--c4', width: 1.4, dash: [3, 3] });
      pu.xy(sx, sl, { color: '--c2', width: 1.8, dash: [6, 4] }); pu.xy(sx, sm, { color: '--c1', width: 2.4 });
      const mn = (o) => Math.min(...o.x.map((q) => q[0]));
      sim.set('Jm', EM.fix(r.Jm, 1));
      sim.set('Jl', EM.fix(r.Jl, 1) + ' (' + (r.Jl >= r.Jm ? '+' : '') + EM.fix((100 * (r.Jl - r.Jm)) / r.Jm, 1) + ' % frente al MPC)');
      sim.set('os', EM.fix(mn(r.m), 2) + ' / ' + EM.fix(mn(r.l), 2));
      sim.set('ts', EM.fix(settle(r.m, 0.05), 1) + ' s / ' + EM.fix(settle(r.l, 0.05), 1) + ' s');
    });
  });

  /* 26.2 Horizonte deslizante: la predicción en cada instante */
  const cache2 = new Map();
  EM.defineSim('mpc-prediccion', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    sim.slider('k', { label: 'Instante k (paso de 0.2 s)', min: 0, max: 40, step: 1, value: 6, fmt: (v) => v.toFixed(0) + ' (t = ' + (v * Ts).toFixed(1) + ' s)' });
    sim.slider('N', { label: 'Horizonte de predicción N', min: 2, max: 10, step: 1, value: 6, fmt: (v) => v.toFixed(0) });
    sim.slider('umax', { label: 'Límite |u| ≤ u_máx', min: 0.3, max: 3, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.seg('mod', { label: 'Planta real', options: [['ok', 'Igual al modelo'], ['err', 'Masa +40 % (modelo equivocado)']], value: 'ok' });
    sim.out('now', 'Estado en k: posición · velocidad · u₀ aplicada', { hl: true });
    sim.out('pre', 'Plan: posición predicha al final del horizonte · cuántos pasos del plan están saturados');
    sim.out('err', 'Error de la predicción a un paso en la velocidad: x₂(k+1) real − predicho');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, N = Math.round(p.N), steps = 50, k = Math.round(p.k), err = p.mod === 'err';
      const Bt = err ? B2.map((r) => [r[0] / 1.4]) : B2, key = [N, p.umax, err].join('|');
      let run = cache2.get(key);
      if (!run) {
        const c = mpc.setup(A2, B2, Q2, R2, N, -p.umax, p.umax);
        run = { c, o: mpc.simulate(c, [5, 0], steps, { plant: (x, u) => la.mulv(A2, x).map((v, i) => v + Bt[i][0] * u) }) };
        if (cache2.size > 30) cache2.clear(); cache2.set(key, run);
      }
      const { c, o } = run, xk = o.x[k];
      c.warm = null;
      const U = mpc.solve(c, xk), { Sx, Su } = mpc.matrices(A2, B2, N);
      const xp = la.mulv(Sx, xk).map((v, i) => v + la.mulv(Su, U)[i]);
      const px = [k * Ts], py = [xk[0]]; for (let i = 0; i < N; i++) { px.push((k + i + 1) * Ts); py.push(xp[2 * i]); }
      const ts = o.x.map((_, j) => j * Ts), x1 = o.x.map((q) => q[0]);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.58;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: steps * Ts, ymin: -2.5, ymax: 5.6, ylabel: 'posición x₁', ml: 50, mb: 6, mt: 8 });
      pl.frame(); pl.hline(0, { color: '--ink-3', width: 1, dash: [4, 4] }); pl.vline(k * Ts, { color: '--ink-3', width: 1.2, dash: [3, 4] });
      pl.xy(ts, x1, { color: '--c1', width: 1.4, alpha: 0.35 });
      pl.xy(ts.slice(0, k + 1), x1.slice(0, k + 1), { color: '--c1', width: 2.8 });
      pl.xy(px, py, { color: '--c4', width: 2.2, dash: [5, 4] });
      for (let i = 1; i < px.length; i++) pl.dot(px[i], py[i], { color: '--c4', r: 3.5 });
      pl.dot(k * Ts, xk[0], { color: '--c1', r: 5.5 });
      pl.legend([{ label: 'trayectoria real hasta k', color: '--c1' }, { label: 'plan: predicción en k', color: '--c4', dash: [5, 4] }], 'tr');
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: steps * Ts, ymin: -p.umax * 1.5, ymax: p.umax * 1.5, xlabel: 't (s)', ylabel: 'u', ml: 50, mt: 8 });
      pu.frame(); pu.hline(p.umax, { color: '--c4', width: 1.4, dash: [3, 3] }); pu.hline(-p.umax, { color: '--c4', width: 1.4, dash: [3, 3] }); pu.vline(k * Ts, { color: '--ink-3', width: 1.2, dash: [3, 4] });
      const [ax, ay] = stairs(ts.slice(0, k), o.u.slice(0, k)); pu.xy(ax, ay, { color: '--c1', width: 2.4 });
      const [bx, by] = stairs(U.map((_, i) => (k + i) * Ts), U); pu.xy(bx, by, { color: '--c4', width: 2.4, dash: [5, 4] });
      const sat = U.filter((u) => Math.abs(u) > p.umax - 1e-6).length;
      const x2pred = la.mulv(A2, xk)[1] + B2[1][0] * U[0], x2true = la.mulv(A2, xk)[1] + Bt[1][0] * o.u[k];
      sim.set('now', EM.fix(xk[0], 2) + ' · ' + EM.fix(xk[1], 2) + ' · ' + EM.fix(o.u[k], 3));
      sim.set('pre', EM.fix(py[py.length - 1], 2) + ' · ' + sat + ' de ' + N);
      sim.set('err', err ? EM.fix(x2true - x2pred, 3) + ' (el modelo no coincide: el MPC se corrige en el paso siguiente, porque re-optimiza con el estado medido)' : EM.fix(x2true - x2pred, 3) + ' (modelo exacto)');
    });
  });

  /* 26.3 Región alcanzable con una señal acotada */
  EM.defineSim('mpc-region', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.slider('a', { label: 'Polo inestable a de x⁺ = a·x + u  (a > 1)', min: 1.02, max: 1.6, step: 0.01, value: 1.2, fmt: (v) => v.toFixed(2) });
    sim.slider('x0', { label: 'Estado inicial x(0)', min: -8, max: 8, step: 0.05, value: 4.5, fmt: (v) => v.toFixed(2) });
    sim.out('lim', 'Región recuperable con |u| ≤ 1: |x| ≤ 1/(a − 1)', { hl: true });
    sim.out('res', 'Resultado con MPC (N = 8) tras 30 pasos');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, a = p.a, lim = 1 / (a - 1), steps = 30;
      const c = mpc.setup([[a]], [[1]], [[1]], [[0.1]], 8, -1, 1), o = mpc.simulate(c, [p.x0], steps);
      const ks = o.x.map((_, i) => i), xs = o.x.map((q) => q[0]);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.62;
      const lm = Math.min(Math.max(lim * 1.6, 3), 25), pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: steps, ymin: -lm, ymax: lm, ylabel: 'x(k)', ml: 50, mb: 6, mt: 8 });
      pl.frame(); pl.hline(0, { color: '--ink-3', width: 1, dash: [4, 4] });
      pl.hline(lim, { color: '--c4', width: 1.6, dash: [6, 4], label: '+1/(a−1)' }); pl.hline(-lim, { color: '--c4', width: 1.6, dash: [6, 4], label: '−1/(a−1)', labelRight: true });
      pl.xy(ks, xs, { color: Math.abs(p.x0) <= lim ? '--c1' : '--c2', width: 2.6 }); pl.dot(0, p.x0, { color: '--c1', r: 5 });
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: steps, ymin: -1.4, ymax: 1.4, xlabel: 'k', ylabel: 'u', ml: 50, mt: 8 });
      pu.frame(); pu.hline(1, { color: '--c4', width: 1.4, dash: [3, 3] }); pu.hline(-1, { color: '--c4', width: 1.4, dash: [3, 3] });
      const [sx, sy] = [o.u.flatMap((_, k) => [k, k + 1]), o.u.flatMap((u) => [u, u])]; pu.xy(sx, sy, { color: '--c1', width: 2.4 });
      const xend = Math.abs(xs[xs.length - 1]);
      sim.set('lim', '|x| ≤ ' + EM.fix(lim, 2) + ' · ' + (Math.abs(p.x0) <= lim ? 'el estado inicial está dentro' : 'el estado inicial está FUERA: ningún controlador puede recuperarlo'));
      sim.set('res', xend < 0.01 ? '|x| = ' + EM.sci(xend, 2) + ' → regulado a cero' : '|x| = ' + EM.sci(xend, 2) + ' → diverge (la señal acotada no alcanza para contrarrestar el polo inestable)');
    });
  });
})();
