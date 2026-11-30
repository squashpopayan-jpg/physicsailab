/* Capítulo 17 — Realimentación de estados y ubicación de polos */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, nl = EM.nl, poly = EM.poly, cd = EM.cd;
  const D2R = Math.PI / 180;
  const butter4 = (w0) => [[-w0 * Math.cos(22.5 * D2R), w0 * Math.sin(22.5 * D2R)], [-w0 * Math.cos(22.5 * D2R), -w0 * Math.sin(22.5 * D2R)], [-w0 * Math.cos(67.5 * D2R), w0 * Math.sin(67.5 * D2R)], [-w0 * Math.cos(67.5 * D2R), -w0 * Math.sin(67.5 * D2R)]];

  /* 17.1 Péndulo invertido con realimentación de estados por ubicación de polos */
  EM.defineSim('pendulo-polos', function (sim) {
    const cv = sim.canvas({ aspect: 1.55 });
    const Pl = nl.plants.cartpole, lin = Pl.lin();
    sim.slider('w0', { label: 'Radio ω₀ de los polos deseados (patrón de Butterworth de 4.º orden)', min: 2, max: 9, step: 0.1, value: 5, unit: 'rad/s', fmt: (v) => v.toFixed(1) });
    sim.slider('th0', { label: 'Ángulo inicial del péndulo', min: 2, max: 40, step: 0.5, value: 10, unit: '°', fmt: (v) => v.toFixed(1) });
    sim.slider('um', { label: 'Límite de la fuerza |u| ≤', min: 5, max: 60, step: 1, value: 20, unit: 'N', fmt: (v) => v.toFixed(0) });
    sim.check('sat', { label: 'Aplicar el límite de fuerza', value: true });
    sim.out('K', 'Ganancia K (u = −Kx): x · ẋ · θ · θ̇', { hl: true });
    sim.out('p', 'Polos del lazo cerrado lineal');
    sim.out('res', 'Resultado en el modelo no lineal');
    let K = null, x, t, hist, key = '';
    const reset = () => { x = [0, 0, sim.p.th0 * D2R, 0]; t = 0; hist = []; };
    sim.resetButton(reset);
    sim.onChange = () => { reset(); };
    reset();
    sim.animate((dt) => {
      const p = sim.p, h = 0.002, n = Math.max(1, Math.round(dt / h));
      const k2 = p.w0.toFixed(2); if (k2 !== key) { K = ss.acker(lin.A, lin.B, butter4(p.w0))[0]; key = k2; }
      for (let i = 0; i < n; i++) {
        let u = -(K[0] * x[0] + K[1] * x[1] + K[2] * x[2] + K[3] * x[3]);
        if (p.sat) u = Math.max(-p.um, Math.min(p.um, u));
        x = nl.rk4((s, f) => Pl.f(s, f, 0), x, u, t, h); t += h;
        if (i === 0) { hist.push([t, x[2] / D2R, x[0], u]); if (hist.length > 900) hist.shift(); }
        if (Math.abs(x[0]) > 2.3) { x[0] = Math.sign(x[0]) * 2.3; x[1] = 0; }
      }
    });
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h;
      const k2 = p.w0.toFixed(2); if (k2 !== key) { K = ss.acker(lin.A, lin.B, butter4(p.w0))[0]; key = k2; }
      EM.draw.clear(cv);
      const h1 = H * 0.55, sc = (W * 0.4) / 2.4, gy = h1 * 0.8, len = 0.5 * sc * 1.9, last = hist.length ? hist[hist.length - 1] : [0, 0, 0, 0];
      cd.ground(ctx, W * 0.04, W * 0.96, gy + 9);
      cd.cart(ctx, W / 2 + x[0] * sc, gy, 64, 26, x[2], len, {});
      const u = last[3];
      if (Math.abs(u) > 0.1) EM.draw.arrow(ctx, W / 2 + x[0] * sc, gy - 13, W / 2 + x[0] * sc + Math.sign(u) * Math.min(70, Math.abs(u) * 2), gy - 13, { color: '--c4', width: 3, head: 10 });
      const tm = hist.length ? hist[hist.length - 1][0] : 1, t0 = Math.max(0, tm - 4);
      const pl = new EM.Plot(ctx, { x: 0, y: h1, w: W, h: H - h1, xmin: t0, xmax: t0 + 4, ymin: -45, ymax: 45, ylabel: 'θ (°), u/2', xlabel: 't (s)', ml: 48, mt: 6, yticks: [-40, -20, 0, 20, 40] });
      pl.frame();
      pl.xy(hist.map((q) => q[0]), hist.map((q) => Math.max(-90, Math.min(90, q[1]))), { color: '--c2', width: 2.2 });
      pl.xy(hist.map((q) => q[0]), hist.map((q) => q[3] / 2), { color: '--c4', width: 1.5, dash: [5, 3] });
      const peak = hist.reduce((m, q) => Math.max(m, Math.abs(q[3])), 0);
      const fell = Math.abs(x[2]) > 1.2;
      sim.set('K', K.map((v) => EM.fix(v, 2)).join(' · '));
      sim.set('p', la.eig(la.sub(lin.A, la.mul(lin.B, [K]))).filter((q) => q[1] >= -1e-9).map((q) => EM.fix(q[0], 2) + (q[1] > 1e-9 ? ' ± ' + EM.fix(q[1], 2) + 'j' : '')).join(' ; '));
      sim.set('res', fell ? 'el péndulo cae: el control lineal no basta (sobrepasa el límite de fuerza o el ángulo no es pequeño)' : 'mantiene el péndulo · θ = ' + EM.fix(x[2] / D2R, 2) + '° · pico de fuerza ' + EM.fix(peak, 1) + ' N');
    });
  });

  /* 17.2 Servo de posición: prefiltro e integral */
  EM.defineSim('servo-estado', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('wn', { label: 'Frecuencia natural deseada ω_n', min: 1, max: 8, step: 0.1, value: 4, unit: 'rad/s', fmt: (v) => v.toFixed(1) });
    sim.slider('z', { label: 'Amortiguamiento deseado ζ', min: 0.3, max: 1.2, step: 0.01, value: 0.7, fmt: (v) => v.toFixed(2) });
    sim.slider('d', { label: 'Par de carga constante desde t = 10 s', min: 0, max: 4, step: 0.1, value: 2, fmt: (v) => v.toFixed(1) });
    sim.out('K', 'Realimentación de estados K = [k₁ k₂] · prefiltro N = 1/(C(−A_cl)⁻¹B)', { hl: true });
    sim.out('a', 'Sin integral: salida en régimen tras la perturbación · error');
    sim.out('b', 'Con integral: salida en régimen · sobreimpulso al escalón');
    const a = 2, b = 10, A = [[0, 1], [0, -a]], B = [[0], [b]], C = [[1, 0]];
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, w0 = p.wn, z = p.z, h = 0.005, T = 20;
      const poles = [[-z * w0, w0 * Math.sqrt(Math.max(1 - z * z, 0))], [-z * w0, -w0 * Math.sqrt(Math.max(1 - z * z, 0))]];
      if (z >= 1) { const s = w0 * Math.sqrt(z * z - 1); poles[0] = [-w0 * (z - s), 0]; poles[1] = [-w0 * (z + s), 0]; }
      const K = ss.acker(A, B, poles)[0], Acl = la.sub(A, la.mul(B, [K])), N = 1 / la.mul(C, la.solve(la.scale(Acl, -1), B))[0][0];
      const Aa = [[0, 1, 0], [0, -a, 0], [-1, 0, 0]], Ba = [[0], [b], [0]], Ka = ss.acker(Aa, Ba, poles.concat([[-1.5 * w0, 0]]))[0];
      const sim1 = (integral) => {
        let x = [0, 0], q = 0; const t = [], y = [], u = [];
        for (let k = 0; k < T / h; k++) {
          const tt = k * h, dist = tt >= 10 ? p.d : 0;
          const uk = integral ? -Ka[0] * x[0] - Ka[1] * x[1] - Ka[2] * q : -K[0] * x[0] - K[1] * x[1] + N;
          x = [x[0] + x[1] * h, x[1] + (-a * x[1] + b * uk - dist) * h];
          if (integral) q += (1 - x[0]) * h;
          if (k % 4 === 0) { t.push(tt); y.push(x[0]); u.push(uk); }
        }
        return { t, y, u };
      };
      const r0 = sim1(false), r1 = sim1(true);
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: T, ymin: 0, ymax: Math.max(1.3, ...r0.y, ...r1.y) + 0.05, xlabel: 't (s)', ylabel: 'posición y(t), referencia = 1', ml: 52 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 }); pl.vline(10, { color: '--c4', label: 'par de carga', labelY: 14 });
      pl.xy(r0.t, r0.y, { color: '--c2', width: 2.4 }); pl.xy(r1.t, r1.y, { color: '--c1', width: 2.6 });
      pl.legend([{ label: 'K y prefiltro N (sin integral)', color: '--c2' }, { label: 'con acción integral', color: '--c1' }], 'br');
      const yend0 = r0.y[r0.y.length - 1], yend1 = r1.y[r1.y.length - 1];
      sim.set('K', 'k₁ = ' + EM.fix(K[0], 3) + ', k₂ = ' + EM.fix(K[1], 3) + ' · N = ' + EM.fix(N, 3));
      sim.set('a', EM.fix(yend0, 4) + ' · ' + EM.fix(1 - yend0, 4) + (p.d > 0 ? '' : ' (sin perturbación no hay error)'));
      sim.set('b', EM.fix(yend1, 4) + ' · ' + EM.fix(Math.max(0, Math.max(...r1.y.slice(0, 1000)) - 1) * 100, 1) + ' %');
    });
  });

  /* 17.3 Rapidez frente a esfuerzo de control */
  EM.defineSim('esfuerzo', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('w0', { label: 'Radio ω₀ de los polos (Butterworth de 2.º orden) para ẍ = u', min: 0.5, max: 10, step: 0.1, value: 2, unit: 'rad/s', fmt: (v) => v.toFixed(1) });
    sim.slider('um', { label: 'Límite del actuador |u| ≤', min: 1, max: 40, step: 0.5, value: 10, fmt: (v) => v.toFixed(1) });
    sim.out('K', 'K = [ω₀², √2 ω₀] · esfuerzo inicial pedido u(0) = −ω₀² x₀', { hl: true });
    sim.out('ts', 'Asentamiento (2 %) sin límite · con el límite del actuador');
    sim.out('sat', 'Estado del actuador');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, w0 = p.w0, k1 = w0 * w0, k2 = Math.SQRT2 * w0, h = 0.002, T = 8;
      const run = (um) => { let x = [1, 0]; const t = [], y = [], u = []; for (let k = 0; k < T / h; k++) { let uk = -k1 * x[0] - k2 * x[1]; if (um) uk = Math.max(-um, Math.min(um, uk)); x = [x[0] + x[1] * h, x[1] + uk * h]; if (k % 10 === 0) { t.push(k * h); y.push(x[0]); u.push(uk); } } return { t, y, u }; };
      const a = run(0), b = run(p.um);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.55;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: T, ymin: -0.4, ymax: 1.1, ylabel: 'posición x(t), x₀ = 1', ml: 52, mb: 6, mt: 8 });
      pl.frame(); pl.xy(a.t, a.y, { color: '--ink-3', width: 1.8, dash: [6, 4] }); pl.xy(b.t, b.y, { color: '--c1', width: 2.6 });
      pl.legend([{ label: 'con el límite', color: '--c1' }, { label: 'lineal sin límite', color: '--ink-3', dash: [6, 4] }], 'tr');
      const um = Math.max(p.um * 1.3, 2), lo = Math.min(-k1 * 1.1, -um);
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: T, ymin: Math.max(-60, lo), ymax: 4, xlabel: 't (s)', ylabel: 'u(t)', ml: 52, mt: 6 });
      pu.frame(); pu.hline(-p.um, { color: '--c4', dash: [4, 4], width: 1.1 }); pu.xy(a.t, a.u.map((v) => Math.max(v, -60)), { color: '--ink-3', width: 1.6, dash: [6, 4] }); pu.xy(b.t, b.u, { color: '--c2', width: 2.2 });
      const ts = (r) => { for (let k = r.y.length - 1; k >= 0; k--) if (Math.abs(r.y[k]) > 0.02) return r.t[k]; return 0; };
      const tb = ts(b);
      sim.set('K', EM.fix(k1, 2) + ' · ' + EM.fix(k2, 2) + ' · ' + EM.fix(-k1, 1));
      sim.set('ts', EM.fix(ts(a), 2) + ' s · ' + (tb > 7.9 ? '> 8 s (no converge)' : EM.fix(tb, 2) + ' s'));
      sim.set('sat', k1 <= p.um ? 'sin saturar (pide ' + EM.fix(k1, 1) + ' ≤ ' + EM.fix(p.um, 1) + ')' : 'satura: pide ' + EM.fix(k1, 1) + ' y solo puede dar ' + EM.fix(p.um, 1) + ' (' + EM.fix(100 * (1 - p.um / k1), 0) + ' % menos)');
    });
  });
})();
