/* Capítulo 2 — Modelado de sistemas dinámicos y linealización */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, nl = EM.nl, cd = EM.cd, la = EM.la;
  const PI = Math.PI;

  /* 2.1 Masa–resorte–amortiguador y su análogo eléctrico */
  EM.defineSim('msd', function (sim) {
    const cv = sim.canvas({ aspect: 1.75 });
    sim.slider('m', { label: 'Masa m', min: 0.2, max: 5, step: 0.05, value: 1, unit: 'kg', fmt: (v) => v.toFixed(2) });
    sim.slider('c', { label: 'Amortiguamiento c', min: 0.05, max: 8, step: 0.05, value: 0.4, unit: 'N·s/m', fmt: (v) => v.toFixed(2), log: true });
    sim.slider('k', { label: 'Rigidez k', min: 0.5, max: 40, step: 0.1, value: 4, unit: 'N/m', fmt: (v) => v.toFixed(1), log: true });
    sim.out('wn', 'Frecuencia natural ω_n = √(k/m) · razón de amortiguamiento ζ = c/(2√(km))', { hl: true });
    sim.out('mp', 'Sobreimpulso · tiempo de asentamiento (2 %, aprox. 4/(ζω_n))');
    sim.out('rlc', 'Circuito RLC serie análogo (L = m, R = c, 1/C = k), tensión ↔ fuerza');
    let t = 0;
    sim.animate((dt) => { t += dt; });
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, wn = Math.sqrt(p.k / p.m), z = p.c / (2 * Math.sqrt(p.k * p.m));
      EM.draw.clear(cv);
      const tmax = Math.min(60, Math.max(6, 5 / Math.max(z * wn, 0.05)));
      const tt = t % (tmax * 1.15), F = 1, xf = F / p.k;
      const xs = (tau) => (F / p.k) * ct.so.step(z, wn, tau);
      /* dibujo del sistema */
      const h1 = H * 0.36, y = h1 * 0.62, xw = W * 0.08, x0 = W * 0.34, sc = (W * 0.38) / (xf * 2.2);
      const xm = x0 + xs(tt) * sc * 1, bw = 56, bh = 40;
      cd.wall(ctx, xw, y - 34, y + 34, 1);
      cd.spring(ctx, xw, y - 14, xm - bw / 2, y - 14, 8, 6);
      cd.damper(ctx, xw, y + 14, xm - bw / 2);
      ctx.save(); ctx.fillStyle = EM.col('--surface-3'); ctx.strokeStyle = EM.col('--ink'); ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(xm - bw / 2, y - bh / 2, bw, bh, 4); ctx.fill(); ctx.stroke(); ctx.restore();
      EM.text(ctx, 'm', xm, y, { size: 15, italic: true, family: EM.FONT_MATH, align: 'center', baseline: 'middle' });
      EM.draw.arrow(ctx, xm + bw / 2 + 6, y, xm + bw / 2 + 46, y, { color: '--c4', width: 3, head: 10 });
      EM.text(ctx, 'F = 1 N', xm + bw / 2 + 52, y - 14, { size: 11.5, color: '--c4' });
      cd.ground(ctx, xw, W * 0.9, y + 34);
      EM.text(ctx, 'k', (xw + xm) / 2 - 28, y - 26, { size: 13, italic: true, family: EM.FONT_MATH, color: '--ink-2' });
      EM.text(ctx, 'c', (xw + xm) / 2 - 28, y + 30, { size: 13, italic: true, family: EM.FONT_MATH, color: '--ink-2' });
      /* respuesta */
      const pl = new EM.Plot(ctx, { x: 0, y: h1 + 6, w: W, h: H - h1 - 6, xmin: 0, xmax: tmax * 1.15, ymin: 0, ymax: Math.max(1.05, 1 + ct.so.overshoot(z) + 0.08) * xf, xlabel: 't (s)', ylabel: 'x (m)', ml: 52, mt: 6 });
      pl.frame(); pl.hline(xf, { color: '--ink-3', dash: [5, 4], width: 1 });
      pl.fn(xs, { color: '--c1', width: 2.4, n: 500 });
      pl.dot(tt, xs(tt), { color: '--c2', r: 5 });
      sim.set('wn', EM.fix(wn, 3) + ' rad/s · ' + EM.fix(z, 3));
      sim.set('mp', z < 1 ? EM.fix(ct.so.overshoot(z) * 100, 1) + ' % · ' + EM.fix(4 / (z * wn), 1) + ' s' : 'sin sobreimpulso (sobreamortiguado)');
      sim.set('rlc', 'L = ' + EM.fix(p.m, 2) + ' H · R = ' + EM.fix(p.c, 2) + ' Ω · C = ' + EM.fix(1 / p.k, 3) + ' F');
    });
  });

  /* 2.2 Motor de corriente continua */
  EM.defineSim('motor', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('K', { label: 'Constante del motor K (N·m/A = V·s/rad)', min: 0.01, max: 0.5, step: 0.005, value: 0.05, log: true, fmt: (v) => v.toFixed(3) });
    sim.slider('J', { label: 'Inercia J', min: 0.002, max: 0.1, step: 0.001, value: 0.01, log: true, unit: 'kg·m²', fmt: (v) => v.toFixed(3) });
    sim.slider('L', { label: 'Inductancia L', min: 0.005, max: 1, step: 0.005, value: 0.02, log: true, unit: 'H', fmt: (v) => v.toFixed(3) });
    sim.slider('Tl', { label: 'Par de carga que aparece en t = 0.6 s', min: 0, max: 0.2, step: 0.005, value: 0.05, unit: 'N·m', fmt: (v) => v.toFixed(3) });
    sim.out('tf', 'Función de transferencia ω/V', { hl: true });
    sim.out('poles', 'Polos · ganancia estática ω/V');
    sim.out('load', 'Caída de velocidad en régimen permanente por el par de carga R·T_L/(bR + K²)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, b = 0.1, R = 1, K = p.K, J = p.J, L = p.L;
      const den = [J * L, J * R + b * L, b * R + K * K];
      const G = ct.tf([K], den);
      const S = ss.make([[-R / L, -K / L], [K / J, -b / J]], [[1 / L, 0], [0, -1 / J]], [[0, 1], [1, 0]]);
      const pol = ct.poles(G), tf = 1.2, N = 1200, dt = tf / (N - 1);
      const r = ss.lsim(S, dt, N, (k) => [12, k * dt >= 0.6 ? p.Tl : 0]);
      const t = r.y.map((_, k) => k * dt), w = r.y.map((v) => v[0]), cur = r.y.map((v) => v[1]);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.58, wss = (12 * K) / den[2];
      const p1 = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: tf, ymin: 0, ymax: Math.max(...w) * 1.12, ylabel: 'ω (rad/s)', ml: 52, mb: 8, mt: 10 });
      p1.frame(); p1.xy(t, w, { color: '--c1', width: 2.6 }); p1.vline(0.6, { color: '--c4', label: 'par de carga', labelY: 14 });
      const p2 = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: tf, ymin: 0, ymax: Math.max(...cur) * 1.12, ylabel: 'i (A)', xlabel: 't (s)', ml: 52, mt: 8 });
      p2.frame(); p2.xy(t, cur, { color: '--c2', width: 2.2 });
      const tx = (q) => q.map((c) => EM.sci(c, 3)).join(', ');
      sim.set('tf', 'ω/V = ' + EM.sci(K, 3) + ' / (' + EM.sci(den[0], 3) + ' s² + ' + EM.sci(den[1], 3) + ' s + ' + EM.sci(den[2], 4) + ')');
      sim.set('poles', pol.map((q) => EM.fix(q[0], 2) + (q[1] ? (q[1] > 0 ? '+' : '−') + 'j' + EM.fix(Math.abs(q[1]), 2) : '')).join(' ; ') + ' · ' + EM.fix(K / den[2], 4) + ' rad/s por V');
      sim.set('load', EM.fix((R * p.Tl) / den[2], 3) + ' rad/s (' + EM.fix((100 * ((R * p.Tl) / den[2])) / wss, 1) + ' % de la velocidad sin carga)');
    });
  });

  /* 2.3 Tanque con orificio: modelo no lineal frente a modelo linealizado */
  EM.defineSim('tanque', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('h0', { label: 'Nivel de operación h₀', min: 0.2, max: 1.5, step: 0.05, value: 0.5, unit: 'm', fmt: (v) => v.toFixed(2) });
    sim.slider('dq', { label: 'Escalón de caudal de entrada (% del caudal nominal)', min: -60, max: 120, step: 5, value: 30, unit: '%', fmt: (v) => v.toFixed(0) });
    sim.out('lin', 'Modelo linealizado: ganancia K = 2√h₀/(a√2g) · constante de tiempo τ = A K', { hl: true });
    sim.out('fin', 'Nivel final: no lineal · linealizado');
    sim.out('err', 'Error del modelo lineal');
    const Pn = nl.plants.tank, pr = Pn.params;
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, e = Pn.equil(p.h0), q1 = e.q0 * (1 + p.dq / 100);
      const lin = Pn.lin(p.h0), a = lin.A[0][0], K = lin.B[0][0] / -a, tau = -1 / a;
      const T = 5 * tau, n = 400, hstep = T / n;
      const simu = nl.simulate((x, u) => Pn.f(x, u), [p.h0], T, hstep, () => q1, 4);
      const tt = simu.t, hn = simu.x.map((x) => x[0]), hl = tt.map((t) => p.h0 + (K * (q1 - e.q0)) * (1 - Math.exp(-t / tau)));
      EM.draw.clear(cv);
      const lo = Math.min(...hn, ...hl, p.h0), hi = Math.max(...hn, ...hl, p.h0);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: T, ymin: Math.max(0, lo - 0.1 * (hi - lo) - 0.02), ymax: hi + 0.1 * (hi - lo) + 0.02, xlabel: 't (s)', ylabel: 'nivel h (m)', ml: 54 });
      pl.frame(); pl.hline(p.h0, { color: '--ink-3', dash: [5, 4], width: 1.2 });
      pl.xy(tt, hn, { color: '--c1', width: 2.6 }); pl.xy(tt, hl, { color: '--c2', width: 2.2, dash: [7, 4] });
      pl.legend([{ label: 'modelo no lineal (√h)', color: '--c1' }, { label: 'linealizado en h₀', color: '--c2', dash: [7, 4] }], 'br');
      const hf = p.h0 * Math.pow(q1 / e.q0, 2);
      sim.set('lin', 'K = ' + EM.fix(K, 1) + ' s/m² · τ = ' + EM.fix(tau, 1) + ' s');
      sim.set('fin', EM.fix(hf, 3) + ' m · ' + EM.fix(hl[hl.length - 1], 3) + ' m');
      sim.set('err', EM.fix(Math.abs(hf - p.h0 - (hl[hl.length - 1] - p.h0)) / Math.abs(hf - p.h0 || 1) * 100, 1) + ' % del cambio de nivel');
    });
  });

  /* 2.4 Péndulo: linealización sen θ ≈ θ */
  EM.defineSim('pendulo-lin', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('th0', { label: 'Ángulo inicial θ₀', min: 5, max: 170, step: 1, value: 40, unit: '°', fmt: (v) => v.toFixed(0) });
    sim.out('T', 'Periodo del modelo no lineal frente a 2π√(l/g)', { hl: true });
    sim.out('err', 'Error del periodo del modelo lineal');
    sim.out('lim', 'Error relativo de sen θ ≈ θ en θ₀');
    const g = 9.81, l = 1, w0 = Math.sqrt(g / l);
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, th0 = (p.th0 * PI) / 180, T0 = (2 * PI) / w0;
      const m = Math.pow(Math.sin(th0 / 2), 2), Tnl = (4 / w0) * EM.M.ellipKE(m)[0];
      const tmax = 3 * T0, N = 1200, h = tmax / N;
      const f = nl.pendulum(g, l, 0), s = nl.simulate(f, [th0, 0], tmax, h, () => 0, 4);
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: tmax, ymin: (-th0 * 180) / PI * 1.15, ymax: (th0 * 180) / PI * 1.15, xlabel: 't (s)', ylabel: 'θ (°)', ml: 52 });
      pl.frame();
      pl.xy(s.t, s.x.map((x) => (x[0] * 180) / PI), { color: '--c1', width: 2.6 });
      pl.fn((t) => ((th0 * 180) / PI) * Math.cos(w0 * t), { color: '--c2', width: 2.2, dash: [7, 4] });
      pl.legend([{ label: 'no lineal  θ̈ = −(g/l) sen θ', color: '--c1' }, { label: 'lineal  θ̈ = −(g/l) θ', color: '--c2', dash: [7, 4] }], 'br');
      sim.set('T', EM.fix(Tnl, 4) + ' s frente a ' + EM.fix(T0, 4) + ' s');
      sim.set('err', EM.fix(((T0 - Tnl) / Tnl) * 100, 2) + ' %');
      sim.set('lim', EM.fix(((th0 - Math.sin(th0)) / Math.sin(th0)) * 100, 2) + ' %');
    });
  });

  /* 2.5 Levitador magnético: un equilibrio inestable */
  EM.defineSim('maglev', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('y0', { label: 'Entrehierro de equilibrio y₀', min: 5, max: 40, step: 1, value: 20, unit: 'mm', fmt: (v) => v.toFixed(0) });
    sim.slider('dy', { label: 'Perturbación inicial Δy', min: -2, max: 2, step: 0.05, value: 0.3, unit: 'mm', fmt: (v) => v.toFixed(2) });
    sim.out('pole', 'Polos del modelo linealizado ±√(2g/y₀)', { hl: true });
    sim.out('t', 'Tiempo hasta que el entrehierro se triplica o la esfera choca');
    const Pm = nl.plants.maglev, pr = Pm.params;
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, y0 = p.y0 / 1000, e = Pm.equil(y0), pole = Math.sqrt((2 * 9.81) / y0);
      const dy = p.dy / 1000, T = Math.min(0.5, 8.5 / pole), N = 1500, h = T / N;
      const s = nl.simulate((x, u) => Pm.f(x, u), [y0 + dy, 0], T, h, () => e.i0, 4);
      let tc = NaN; const yn = [], tn = [];
      for (let k = 0; k < s.t.length; k++) {
        const y = s.x[k][0];
        if (y <= 0.0005 || y > 3 * y0) { if (isNaN(tc)) tc = s.t[k]; break; }
        yn.push(y * 1000); tn.push(s.t[k]);
      }
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: T, ymin: 0, ymax: Math.max(3.2 * p.y0, 1), xlabel: 't (s)', ylabel: 'entrehierro y (mm)', ml: 56 });
      pl.frame(); pl.hline(p.y0, { color: '--ink-3', dash: [5, 4], width: 1.2, label: 'equilibrio', labelRight: true });
      pl.xy(tn, yn, { color: '--c1', width: 2.6 });
      pl.fn((t) => p.y0 + (p.dy * (Math.exp(pole * t) + Math.exp(-pole * t))) / 2, { color: '--c2', width: 2, dash: [7, 4] });
      pl.legend([{ label: 'modelo no lineal', color: '--c1' }, { label: 'linealizado: cosh(pt)', color: '--c2', dash: [7, 4] }], 'tl');
      sim.set('pole', '± ' + EM.fix(pole, 2) + ' s⁻¹ (constante de tiempo ' + EM.fix(1000 / pole, 1) + ' ms)');
      sim.set('t', isNaN(tc) ? 'no se triplica en ' + EM.fix(T * 1000, 0) + ' ms' : EM.fix(tc * 1000, 1) + ' ms');
    });
  });
})();
