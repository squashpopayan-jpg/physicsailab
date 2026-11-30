/* Capítulo 19 — Control óptimo cuadrático (LQR) */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, nl = EM.nl, poly = EM.poly, cd = EM.cd;
  const D2R = Math.PI / 180;
  const cstr = (z, d = 2) => EM.fix(z[0], d) + (Math.abs(z[1]) > 1e-9 ? ' ± ' + EM.fix(Math.abs(z[1]), d) + 'j' : '');
  const butter4 = (w0) => [[-w0 * Math.cos(22.5 * D2R), w0 * Math.sin(22.5 * D2R)], [-w0 * Math.cos(22.5 * D2R), -w0 * Math.sin(22.5 * D2R)], [-w0 * Math.cos(67.5 * D2R), w0 * Math.sin(67.5 * D2R)], [-w0 * Math.cos(67.5 * D2R), -w0 * Math.sin(67.5 * D2R)]];

  /* 19.1 El parámetro ρ: costo del control frente a costo del error */
  EM.defineSim('lqr-rho', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('rho', { label: 'Peso del control R = ρ (Q = diag(1, 0))', min: 0.001, max: 1000, step: 0.001, value: 1, log: true, fmt: (v) => EM.sci(v, 3) });
    sim.out('K', 'Ganancia K = R⁻¹BᵀP = [1/√ρ, √2 ρ^(−1/4)]', { hl: true });
    sim.out('p', 'Polos del lazo cerrado (ω_n = ρ^(−1/4), ζ = 0.707)');
    sim.out('J', 'Costo óptimo J = x₀ᵀPx₀ · parte del error · parte del control');
    sim.out('u', 'Fuerza inicial |u(0)| · asentamiento (2 %)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, A = [[0, 1], [0, 0]], B = [[0], [1]], rho = p.rho;
      const r = ss.lqr(A, B, [[1, 0], [0, 0]], [[rho]]), K = r.K[0];
      const wn = Math.pow(rho, -0.25), T = Math.max(8, 8 / wn), N = 3000, h = T / N;
      let x = [1, 0], Jx = 0, Ju = 0; const t = [], x1 = [], x2 = [], u = [];
      for (let k = 0; k < N; k++) { const uk = -K[0] * x[0] - K[1] * x[1]; if (k % 5 === 0) { t.push(k * h); x1.push(x[0]); x2.push(x[1]); u.push(uk); } Jx += x[0] * x[0] * h; Ju += rho * uk * uk * h; x = [x[0] + x[1] * h, x[1] + uk * h]; }
      EM.draw.clear(cv);
      const w = cv.w, pl = new EM.Plot(ctx, { x: 0, y: 0, w: w * 0.36, h: cv.h, xmin: -5, xmax: 1, ymin: -5, ymax: 5, xlabel: 'Re s', ylabel: 'Im s', ml: 42, mr: 6 });
      cd.splane(pl, { zetas: [0.707] });
      const rr = ct.logspace(-3, 3, 200).map((q) => Math.pow(q, -0.25)), cx = rr.map((m) => -m * 0.7071), cy = rr.map((m) => m * 0.7071);
      pl.xy(cx, cy, { color: '--c4', width: 1.6, dash: [5, 3] }); pl.xy(cx, cy.map((v) => -v), { color: '--c4', width: 1.6, dash: [5, 3] });
      for (const q of r.poles) cd.pole(pl, q, { color: '--c2', r: 7, lw: 2.8 });
      const h1 = cv.h * 0.55;
      const p1 = new EM.Plot(ctx, { x: w * 0.38, y: 0, w: w * 0.62, h: h1, xmin: 0, xmax: T, ymin: -0.6, ymax: 1.1, ylabel: 'x₁ (azul), x₂ (verde)', ml: 46, mr: 6, mb: 6, mt: 8 });
      p1.frame(); p1.xy(t, x1, { color: '--c1', width: 2.6 }); p1.xy(t, x2, { color: '--c3', width: 1.8, dash: [5, 3] });
      const um = Math.max(...u.map(Math.abs));
      const p2 = new EM.Plot(ctx, { x: w * 0.38, y: h1, w: w * 0.62, h: cv.h - h1, xmin: 0, xmax: T, ymin: -um * 1.1 - 0.05, ymax: 0.1 * um + 0.05, xlabel: 't (s)', ylabel: 'u(t)', ml: 46, mr: 6, mt: 6 });
      p2.frame(); p2.xy(t, u, { color: '--c2', width: 2.2 });
      let ts = 0; for (let k = x1.length - 1; k >= 0; k--) if (Math.abs(x1[k]) > 0.02) { ts = t[k]; break; }
      sim.set('K', EM.fix(K[0], 4) + ' · ' + EM.fix(K[1], 4));
      sim.set('p', cstr(r.poles.filter((q) => q[1] >= 0)[0], 3) + ' (|s| = ' + EM.fix(wn, 3) + ')');
      sim.set('J', EM.fix(r.P[0][0], 4) + ' · ' + EM.fix(Jx, 3) + ' · ' + EM.fix(Ju, 3) + ' (suma ' + EM.fix(Jx + Ju, 3) + ')');
      sim.set('u', EM.fix(Math.abs(u[0]), 3) + ' · ' + EM.fix(ts, 2) + ' s');
    });
  });

  /* 19.2 Márgenes garantizados del LQR frente a la ubicación de polos (péndulo invertido) */
  EM.defineSim('lqr-margenes', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    const lin = nl.plants.cartpole.lin();
    sim.seg('des', { label: 'Diseño', options: [['lqr', 'LQR'], ['place', 'Ubicación de polos (Butterworth)']], value: 'lqr' });
    sim.slider('qth', { label: 'LQR: peso del ángulo q_θ (Q = diag(10, 1, q_θ, 1))', min: 1, max: 5000, step: 1, value: 100, log: true, fmt: (v) => v.toFixed(0) });
    sim.slider('R', { label: 'LQR: peso del control R', min: 0.003, max: 10, step: 0.001, value: 0.1, log: true, fmt: (v) => v.toFixed(3) });
    sim.slider('w0', { label: 'Ubicación: radio ω₀ de los polos', min: 2, max: 9, step: 0.1, value: 5, fmt: (v) => v.toFixed(1) });
    sim.out('K', 'Ganancia K', { hl: true });
    sim.out('d', 'Distancia mínima de L(jω) al punto −1: min|1 + L| (LQR: siempre ≥ 1)');
    sim.out('m', 'Margen de fase · reducción máxima de ganancia · aumento máximo');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx;
      const K = p.des === 'lqr' ? ss.lqr(lin.A, lin.B, la.diag([10, 1, p.qth, 1]), [[p.R]]).K[0] : ss.acker(lin.A, lin.B, butter4(p.w0))[0];
      const G = ss.ss2tf(ss.make(lin.A, lin.B, [K])), ws = ct.logspace(-2, 3.5, 2500), pts = ws.map((w) => ct.fr(G, w));
      EM.draw.clear(cv);
      const W = cv.w, H = cv.h;
      ctx.save();
      cd.nyq({ ctx, w: W * 0.58, h: H }, [{ pts, color: '--c1', width: 2.4 }], { lim: 2.2, circle: true, unit: false });
      ctx.restore();
      const dmin = ws.map((w, i) => Math.hypot(1 + pts[i][0], pts[i][1]));
      const pl = new EM.Plot(ctx, { x: W * 0.6, y: 0, w: W * 0.4, h: H, xmin: 0.01, xmax: 3000, xlog: true, ymin: 0, ymax: Math.max(2.2, ...dmin.filter(isFinite).map((v) => Math.min(v, 3))), xlabel: 'ω (rad/s)', ylabel: '|1 + L(jω)|', ml: 44, mr: 6 });
      pl.frame(); pl.hline(1, { color: '--c2', width: 1.6, dash: [5, 4], label: 'desigualdad de Kalman: ≥ 1' }); pl.xy(ws, dmin.map((v) => Math.min(v, 3)), { color: '--c1', width: 2.4 });
      const m = ct.margins(G, [1e-3, 1e4]);
      const rng = (dir) => { let g = 1; for (let k = 0; k < 600; k++) { g = dir < 0 ? g * 0.98 : g * 1.03; const Acl = la.sub(lin.A, la.scale(la.mul(lin.B, [K]), g)); if (la.eig(Acl).some((q) => q[0] >= 0)) return dir < 0 ? g / 0.98 : g / 1.03; } return dir < 0 ? 0 : Infinity; };
      const lo = rng(-1), hi = rng(1), md = Math.min(...dmin);
      sim.set('K', K.map((v) => EM.fix(v, 2)).join(' · '));
      sim.set('d', EM.fix(md, 3) + (p.des === 'lqr' ? ' (cumple la desigualdad)' : md < 1 ? ' (la desigualdad no se cumple: M_s = ' + EM.fix(1 / md, 2) + ')' : ''));
      sim.set('m', EM.fix(m.pm, 1) + '° · ×' + EM.fix(lo, 2) + ' (' + EM.fix(20 * Math.log10(lo), 1) + ' dB) · ' + (hi > 5000 ? '∞' : '×' + EM.fix(hi, 1)));
    });
  });

  /* 19.3 Péndulo invertido con LQR en el modelo no lineal */
  EM.defineSim('lqr-pendulo', function (sim) {
    const cv = sim.canvas({ aspect: 1.55 });
    const Pl = nl.plants.cartpole, lin = Pl.lin();
    sim.slider('qx', { label: 'Peso de la posición del carro q_x', min: 0.1, max: 300, step: 0.1, value: 10, log: true, fmt: (v) => v.toFixed(1) });
    sim.slider('qth', { label: 'Peso del ángulo q_θ', min: 1, max: 3000, step: 1, value: 100, log: true, fmt: (v) => v.toFixed(0) });
    sim.slider('R', { label: 'Peso de la fuerza R', min: 0.003, max: 10, step: 0.001, value: 0.1, log: true, fmt: (v) => v.toFixed(3) });
    sim.slider('th0', { label: 'Ángulo inicial', min: 2, max: 45, step: 0.5, value: 15, unit: '°', fmt: (v) => v.toFixed(1) });
    sim.slider('um', { label: 'Límite de la fuerza |u| ≤', min: 5, max: 80, step: 1, value: 40, unit: 'N', fmt: (v) => v.toFixed(0) });
    sim.out('K', 'K = R⁻¹BᵀP', { hl: true });
    sim.out('p', 'Polos del lazo cerrado lineal');
    sim.out('r', 'Resultado en el modelo no lineal');
    let K = null, key = '', x, t, hist;
    const getK = () => { const kk = [sim.p.qx, sim.p.qth, sim.p.R].join('|'); if (kk !== key) { K = ss.lqr(lin.A, lin.B, la.diag([sim.p.qx, 1, sim.p.qth, 1]), [[sim.p.R]]); key = kk; } return K; };
    const reset = () => { x = [0, 0, sim.p.th0 * D2R, 0]; t = 0; hist = []; };
    sim.resetButton(reset); sim.onChange = reset; reset();
    sim.animate((dt) => {
      const p = sim.p, h = 0.002, n = Math.max(1, Math.round(dt / h)), Kk = getK().K[0];
      for (let i = 0; i < n; i++) {
        let u = -(Kk[0] * x[0] + Kk[1] * x[1] + Kk[2] * x[2] + Kk[3] * x[3]); u = Math.max(-p.um, Math.min(p.um, u));
        x = nl.rk4((s, f) => Pl.f(s, f, 0), x, u, t, h); t += h;
        if (Math.abs(x[0]) > 2.3) { x[0] = Math.sign(x[0]) * 2.3; x[1] = 0; }
        if (i === 0) { hist.push([t, x[2] / D2R, x[0], u]); if (hist.length > 900) hist.shift(); }
      }
    });
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, lq = getK();
      EM.draw.clear(cv);
      const h1 = H * 0.55, sc = (W * 0.4) / 2.4, gy = h1 * 0.8, len = 0.5 * sc * 1.9;
      cd.ground(ctx, W * 0.04, W * 0.96, gy + 9);
      cd.cart(ctx, W / 2 + x[0] * sc, gy, 64, 26, x[2], len, {});
      const last = hist.length ? hist[hist.length - 1] : [0, 0, 0, 0];
      if (Math.abs(last[3]) > 0.1) EM.draw.arrow(ctx, W / 2 + x[0] * sc, gy - 13, W / 2 + x[0] * sc + Math.sign(last[3]) * Math.min(70, Math.abs(last[3]) * 1.6), gy - 13, { color: '--c4', width: 3, head: 10 });
      const tm = hist.length ? hist[hist.length - 1][0] : 1, t0 = Math.max(0, tm - 5);
      const pl = new EM.Plot(ctx, { x: 0, y: h1, w: W, h: H - h1, xmin: t0, xmax: t0 + 5, ymin: -50, ymax: 50, ylabel: 'θ (°) y u (N)', xlabel: 't (s)', ml: 52, mt: 6, yticks: [-40, -20, 0, 20, 40] });
      pl.frame(); pl.xy(hist.map((q) => q[0]), hist.map((q) => Math.max(-90, Math.min(90, q[1]))), { color: '--c2', width: 2.2 }); pl.xy(hist.map((q) => q[0]), hist.map((q) => Math.max(-60, Math.min(60, q[3]))), { color: '--c4', width: 1.4, dash: [5, 3] });
      const fell = Math.abs(x[2]) > 1.2, peak = hist.reduce((m, q) => Math.max(m, Math.abs(q[3])), 0);
      sim.set('K', lq.K[0].map((v) => EM.fix(v, 1)).join(' · '));
      sim.set('p', lq.poles.filter((q) => q[1] >= -1e-9).map((q) => cstr(q)).join(' ; '));
      sim.set('r', fell ? 'el péndulo cae (ángulo o fuerza fuera de lo que el control lineal puede dar)' : 'mantiene el péndulo · θ = ' + EM.fix(x[2] / D2R, 2) + '° · x = ' + EM.fix(x[0], 2) + ' m · pico de fuerza ' + EM.fix(peak, 1) + ' N');
    });
  });
})();
