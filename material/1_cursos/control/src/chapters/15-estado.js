/* Capítulo 15 — Modelos en espacio de estados */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, nl = EM.nl, poly = EM.poly, cd = EM.cd;
  const cstr = (z, d = 2) => EM.fix(z[0], d) + (Math.abs(z[1]) > 1e-9 ? (z[1] > 0 ? ' + ' : ' − ') + EM.fix(Math.abs(z[1]), d) + 'j' : '');
  const mat = (A, d = 2) => '[' + A.map((r) => r.map((v) => EM.fix(v, d)).join(', ')).join(' ; ') + ']';

  /* 15.1 Retrato de fase de un sistema de segundo orden */
  EM.defineSim('estado-fase', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('tr', { label: 'Traza de A (suma de los valores propios)', min: -6, max: 6, step: 0.05, value: -1.2, fmt: (v) => v.toFixed(2) });
    sim.slider('det', { label: 'Determinante de A (producto de los valores propios)', min: -4, max: 10, step: 0.05, value: 4, fmt: (v) => v.toFixed(2) });
    sim.out('A', 'A = [[0, 1], [−det, traza]] (forma compañera)', { hl: true });
    sim.out('ev', 'Valores propios');
    sim.out('cl', 'Tipo de punto de equilibrio en el origen');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, A = [[0, 1], [-p.det, p.tr]];
      const f = (x) => [A[0][0] * x[0] + A[0][1] * x[1], A[1][0] * x[0] + A[1][1] * x[1]];
      EM.draw.clear(cv);
      const L = 3;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.62, h: H, xmin: -L, xmax: L, ymin: -L, ymax: L, xlabel: 'x₁ (posición)', ylabel: 'x₂ (velocidad)', ml: 46, mr: 6 });
      pl.frame();
      const ev = la.eig(A), real = ev.every((q) => Math.abs(q[1]) < 1e-9);
      /* vectores propios (1, λ) */
      if (real) ev.forEach((q, i) => { pl.path([[-5, -5 * q[0]], [5, 5 * q[0]]], { color: i ? '--c4' : '--c3', width: 1.4, dash: [6, 4] }); });
      const dt = 0.01;
      for (let k = 0; k < 14; k++) {
        const th = (2 * Math.PI * k) / 14, r0 = k % 2 ? 1.4 : 2.4;
        let x = [r0 * Math.cos(th), r0 * Math.sin(th)];
        const pts = [x.slice()];
        for (let s = 0; s < 1500; s++) { x = nl.rk4((z) => f(z), x, 0, 0, dt); pts.push(x.slice()); if (Math.hypot(x[0], x[1]) > 40 || Math.hypot(x[0], x[1]) < 1e-3) break; }
        pl.path(pts, { color: '--c1', width: 1.6, alpha: 0.85 });
        const q = pts[Math.min(8, pts.length - 1)], q2 = pts[Math.min(20, pts.length - 1)];
        EM.draw.arrow(ctx, pl.X(q[0]), pl.Y(q[1]), pl.X(q2[0]), pl.Y(q2[1]), { color: '--c1', width: 1.6, head: 8 });
      }
      pl.dot(0, 0, { color: '--c2', r: 4 });
      /* plano traza–determinante */
      const pd = new EM.Plot(ctx, { x: W * 0.64, y: 0, w: W * 0.36, h: H, xmin: -6, xmax: 6, ymin: -4, ymax: 10, xlabel: 'traza', ylabel: 'determinante', ml: 44, mr: 6 });
      pd.frame();
      pd.fn((t) => (t * t) / 4, { color: '--c4', width: 1.8 }); pd.hline(0, { color: '--ink-3', width: 1, dash: [] }); pd.vline(0, { color: '--ink-3', width: 1, dash: [] });
      pd.label(-5.5, 8.5, 'foco', { size: 11, color: '--ink-2' }); pd.label(-5.5, 1.2, 'nodo', { size: 11, color: '--ink-2' }); pd.label(-2, -2.5, 'silla', { size: 11, color: '--ink-2' }); pd.label(1.2, 8.5, 'inestable', { size: 11, color: '--ink-2' });
      pd.dot(p.tr, p.det, { color: '--c2', r: 6 });
      sim.set('A', mat(A));
      sim.set('ev', ev.map((q) => cstr(q)).join(' ; '));
      sim.set('cl', nl.classify(A));
    });
  });

  /* 15.2 La misma función de transferencia, cuatro representaciones */
  EM.defineSim('formas-estado', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.seg('f', { label: 'Representación de G(s) = 2/((s+1)(s+2)(s+3))', options: [['ctrb', 'Canónica controlable'], ['obs', 'Canónica observable'], ['modal', 'Modal (diagonal)'], ['T', 'Transformada Tx']], value: 'modal' });
    sim.out('A', 'A', { hl: true });
    sim.out('B', 'B · C');
    sim.out('ev', 'Valores propios de A · ganancia estática C(−A)⁻¹B');
    sim.out('tf', 'Función de transferencia recuperada C(sI − A)⁻¹B');
    const G = ct.tf([2], poly.mul(poly.mul([1, 1], [1, 2]), [1, 3])), S0 = ss.tf2ss(G);
    const T = [[1, 1, 0], [0, 1, 1], [1, 0, 2]], Ti = la.inv(T);
    const forms = {
      ctrb: S0,
      obs: ss.make(la.T(S0.A), la.T(S0.C), la.T(S0.B), S0.D),
      modal: ss.make(la.diag([-1, -2, -3]), [[1], [1], [1]], [[1, -2, 1]], [[0]]),
      T: ss.make(la.mul(la.mul(T, S0.A), Ti), la.mul(T, S0.B), la.mul(S0.C, Ti), S0.D)
    };
    sim.onDraw(() => {
      const S = forms[sim.p.f], ctx = cv.ctx, tf = 6, N = 600;
      const r = ss.lsim(S, tf / (N - 1), N, 1), t = r.y.map((_, k) => (k * tf) / (N - 1));
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: tf, ymin: Math.min(0, ...r.x.map((q) => Math.min(...q))) * 1.1 - 0.02, ymax: Math.max(...r.y.map((q) => q[0]), ...r.x.map((q) => Math.max(...q))) * 1.1 + 0.02, xlabel: 't (s)', ylabel: 'estados xᵢ(t) y salida y(t)', ml: 50 });
      pl.frame();
      const cols = ['--c3', '--c4', '--c5'];
      for (let i = 0; i < 3; i++) pl.xy(t, r.x.map((q) => q[i]), { color: cols[i], width: 1.7, dash: [5, 3] });
      pl.xy(t, r.y.map((q) => q[0]), { color: '--c1', width: 3 });
      pl.legend([{ label: 'salida y (idéntica en las cuatro)', color: '--c1' }, { label: 'x₁', color: '--c3', dash: [5, 3] }, { label: 'x₂', color: '--c4', dash: [5, 3] }, { label: 'x₃', color: '--c5', dash: [5, 3] }], 'br');
      const Gr = ss.ss2tf(S);
      sim.set('A', mat(S.A));
      sim.set('B', 'B = ' + mat(S.B) + ' · C = ' + mat(S.C));
      sim.set('ev', la.eig(S.A).map((q) => cstr(q)).join(' ; ') + ' · ' + EM.fix(la.mul(S.C, la.solve(la.scale(S.A, -1), S.B))[0][0], 4));
      sim.set('tf', EM.fix(Gr.num[Gr.num.length - 1], 3) + ' / (s³ + ' + EM.fix(Gr.den[1], 3) + ' s² + ' + EM.fix(Gr.den[2], 3) + ' s + ' + EM.fix(Gr.den[3], 3) + ')');
    });
  });

  /* 15.3 Dos masas acopladas: modos normales */
  EM.defineSim('dos-masas', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.seg('ic', { label: 'Condición inicial', options: [['m1', 'Modo en fase'], ['m2', 'Modo en oposición'], ['x1', 'Solo desplaza la masa 1']], value: 'x1' });
    sim.slider('k', { label: 'Rigidez de cada resorte k (m = 1 kg)', min: 1, max: 12, step: 0.1, value: 4, unit: 'N/m', fmt: (v) => v.toFixed(1) });
    sim.slider('c', { label: 'Amortiguamiento c', min: 0, max: 0.6, step: 0.01, value: 0.05, unit: 'N·s/m', fmt: (v) => v.toFixed(2) });
    sim.out('ev', 'Valores propios de A (4 × 4)', { hl: true });
    sim.out('w', 'Frecuencias normales: √(k/m) y √(3k/m)');
    let t = 0; const cache = {};
    sim.resetButton(() => { t = 0; });
    sim.animate((dt) => { t += dt; });
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, k = p.k, c = p.c;
      const A = [[0, 1, 0, 0], [-2 * k, -c, k, 0], [0, 0, 0, 1], [k, 0, -2 * k, -c]];
      const x0 = p.ic === 'm1' ? [1, 0, 1, 0] : p.ic === 'm2' ? [1, 0, -1, 0] : [1, 0, 0, 0];
      const tt = t % 24, E = la.expm(la.scale(A, tt)), x = la.mulv(E, x0);
      EM.draw.clear(cv);
      const h1 = H * 0.36, y = h1 * 0.55, xw = W * 0.06, xe = W * 0.94, sc = (W * 0.12), c1 = W * 0.3 + x[0] * sc, c2 = W * 0.7 + x[2] * sc, bw = 46;
      cd.wall(ctx, xw, y - 30, y + 30, 1); cd.wall(ctx, xe, y - 30, y + 30, -1);
      cd.spring(ctx, xw, y, c1 - bw / 2, y, 8, 6); cd.spring(ctx, c1 + bw / 2, y, c2 - bw / 2, y, 8, 6); cd.spring(ctx, c2 + bw / 2, y, xe, y, 8, 6);
      for (const [cx_, lab] of [[c1, 'm₁'], [c2, 'm₂']]) { ctx.save(); ctx.fillStyle = EM.col('--surface-3'); ctx.strokeStyle = EM.col('--ink'); ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx_ - bw / 2, y - 22, bw, 44, 4); ctx.fill(); ctx.stroke(); ctx.restore(); EM.text(ctx, lab, cx_, y, { size: 14, italic: true, family: EM.FONT_MATH, align: 'center', baseline: 'middle' }); }
      const key = [k, c, p.ic].join('|');
      if (cache.key !== key) { const E1 = la.expm(la.scale(A, 24 / 479)); let xx = x0.slice(); const arr = []; for (let i = 0; i < 480; i++) { arr.push(xx); xx = la.mulv(E1, xx); } cache.key = key; cache.pts = arr; }
      const ts = EM.M.linspace(0, 24, 480), pts = cache.pts;
      const pl = new EM.Plot(ctx, { x: 0, y: h1 + 4, w: W, h: H - h1 - 4, xmin: 0, xmax: 24, ymin: -1.3, ymax: 1.3, xlabel: 't (s)', ylabel: 'posiciones x₁ (azul), x₂ (rojo)', ml: 50, mt: 6 });
      pl.frame(); pl.xy(ts, pts.map((q) => q[0]), { color: '--c1', width: 2.2 }); pl.xy(ts, pts.map((q) => q[2]), { color: '--c2', width: 2.2 }); pl.vline(tt, { color: '--ink-3', width: 1, dash: [3, 3] });
      const ev = la.eig(A).filter((q) => q[1] >= -1e-9);
      sim.set('ev', ev.map((q) => cstr(q, 3)).join(' ; '));
      sim.set('w', EM.fix(Math.sqrt(k), 3) + ' · ' + EM.fix(Math.sqrt(3 * k), 3) + ' rad/s');
    });
  });
})();
