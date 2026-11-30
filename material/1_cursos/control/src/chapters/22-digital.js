/* Capítulo 22 — Diseño de controladores digitales */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, poly = EM.poly, dg = EM.dg, cd = EM.cd;

  /* 22.1 Emulación: discretizar un compensador continuo */
  EM.defineSim('emulacion', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.seg('m', { label: 'Método de discretización del compensador', options: [['forward', 'Euler adelante'], ['backward', 'Euler atrás'], ['tustin', 'Tustin'], ['zoh', 'Invariante al escalón']], value: 'tustin' });
    sim.slider('T', { label: 'Periodo de muestreo T', min: 0.005, max: 0.25, step: 0.001, value: 0.05, log: true, unit: 's', fmt: (v) => v.toFixed(3) });
    sim.out('c', 'Continuo (el diseño original): sobreimpulso · asentamiento', { hl: true });
    sim.out('d', 'Digital: sobreimpulso · radio del polo dominante del lazo');
    sim.out('cz', 'Compensador discreto C(z)');
    const C = ct.tf([20 / 2.96, 20], [1 / 15.1, 1]), P = ct.tf([1], [1, 1, 0]);
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, T = p.T, tf = 4;
      const Cd = p.m === 'zoh' ? dg.c2d(C, T, 'zoh') : dg.subst(C, T, p.m);
      const Pd = dg.c2d(P, T, 'zoh'), Lz = { num: poly.mul(Cd.num, Pd.num), den: poly.mul(Cd.den, Pd.den) }, cl = dg.tf(Lz.num, poly.add(Lz.den, Lz.num), T);
      const rad = Math.max(...poly.roots(cl.den).map((q) => Math.hypot(q[0], q[1])));
      /* simulación con planta continua entre muestras */
      const sub = 10, Sp = ss.tf2ss(P), Sd = ss.c2d(Sp, T / sub, 'zoh'), N = Math.round(tf / T);
      const b = Cd.num.slice(), a = Cd.den.slice(); while (b.length < a.length) b.unshift(0);
      const ev = [], uv = []; let x = [0, 0]; const t = [], y = [], ts = [], us = [];
      for (let k = 0; k < N; k++) {
        const yk = x[1], e = 1 - yk; ev.unshift(e); uv.unshift(0);
        let u = 0; for (let i = 0; i < b.length; i++) if (ev[i] !== undefined) u += b[i] * ev[i]; for (let j = 1; j < a.length; j++) if (uv[j] !== undefined) u -= a[j] * uv[j]; u /= a[0];
        uv[0] = u; if (ev.length > 6) { ev.pop(); uv.pop(); }
        ts.push(k * T); us.push(u);
        for (let s = 0; s < sub; s++) { t.push(k * T + (s * T) / sub); y.push(x[Sp.A.length - 1 >= 1 ? 1 : 0]); x = la.mulv(Sd.A, x).map((v, i) => v + Sd.B[i][0] * u); if (Math.abs(x[0]) > 1e6) break; }
        if (Math.abs(x[0]) > 1e6) break;
      }
      const Tc = ct.feedback(ct.series(C, P)), sc = ss.stepTF(Tc, tf, 1200), ic = ct.stepInfo(sc.t, sc.y, 1);
      EM.draw.clear(cv);
      const bad = rad >= 1 || y.some((v) => Math.abs(v) > 50), pk = Math.min(4, Math.max(1.5, ...y.filter(isFinite)));
      const h1 = cv.h * 0.62;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: tf, ymin: 0, ymax: bad ? 4 : pk * 1.05, ylabel: 'salida y(t)', ml: 50, mb: 6, mt: 8 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      pl.xy(sc.t, sc.y, { color: '--ink-3', width: 2, dash: [6, 4] }); pl.xy(t, y.map((v) => Math.max(-1, Math.min(4, v))), { color: '--c1', width: 2.4 });
      pl.legend([{ label: 'compensador continuo', color: '--ink-3', dash: [6, 4] }, { label: 'compensador discreto (planta continua)', color: '--c1' }], 'br');
      const um = Math.max(...us.filter(isFinite).map(Math.abs).concat([1]));
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: tf, ymin: -Math.min(um, 60) * 0.3, ymax: Math.min(um, 60) * 1.05, xlabel: 't (s)', ylabel: 'u[k]', ml: 50, mt: 6 });
      pu.frame(); us.forEach((v, k) => pu.dot(ts[k], Math.max(-60, Math.min(60, v)), { color: '--c2', r: 2.4 }));
      const os = bad ? NaN : (Math.max(...y) - 1) * 100;
      sim.set('c', EM.fix(ic.overshoot, 1) + ' % · ' + EM.fix(ic.settling, 2) + ' s');
      sim.set('d', bad ? 'inestable (radio ' + EM.fix(rad, 3) + ' ≥ 1)' : EM.fix(os, 1) + ' % · ' + EM.fix(rad, 3));
      const nz = Cd.num.map((v) => v / Cd.den[0]), dz = Cd.den.map((v) => v / Cd.den[0]);
      sim.set('cz', '(' + EM.fix(nz[0], 3) + ' z ' + (nz[1] < 0 ? '− ' : '+ ') + EM.fix(Math.abs(nz[1]), 3) + ') / (z ' + (dz[1] < 0 ? '− ' : '+ ') + EM.fix(Math.abs(dz[1]), 3) + ')');
    });
  });

  /* 22.2 Triángulo de estabilidad de un polinomio de segundo orden en z */
  EM.defineSim('jury-triangulo', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('a1', { label: 'Coeficiente a₁ de z² + a₁z + a₀', min: -2.4, max: 2.4, step: 0.01, value: -1.2, fmt: (v) => v.toFixed(2) });
    sim.slider('a0', { label: 'Coeficiente a₀', min: -1.4, max: 1.4, step: 0.01, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.out('j', 'Condiciones de Jury: P(1) > 0 · P(−1) > 0 · |a₀| < 1', { hl: true });
    sim.out('r', 'Raíces: módulos');
    sim.out('v', 'Veredicto');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, P = [1, p.a1, p.a0];
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.5, h: H, xmin: -2.4, xmax: 2.4, ymin: -1.4, ymax: 1.4, xlabel: 'a₁', ylabel: 'a₀', ml: 44, mr: 6 });
      pl.frame();
      ctx.save(); ctx.fillStyle = EM.alpha('--c3', 0.18); ctx.strokeStyle = EM.col('--c3'); ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(pl.X(-2), pl.Y(1)); ctx.lineTo(pl.X(2), pl.Y(1)); ctx.lineTo(pl.X(0), pl.Y(-1)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      pl.label(0, 0.55, 'estable', { color: '--c3', size: 12, align: 'center' });
      pl.dot(p.a1, p.a0, { color: '--c2', r: 6 });
      const rts = poly.roots(P), pz = new EM.Plot(ctx, { x: W * 0.52, y: 0, w: W * 0.48, h: H, xmin: -2, xmax: 2, ymin: -1.5, ymax: 1.5, xlabel: 'Re z', ylabel: 'Im z', ml: 44, mr: 6 });
      pz.frame(); const circ = []; for (let k = 0; k <= 200; k++) circ.push([Math.cos((2 * Math.PI * k) / 200), Math.sin((2 * Math.PI * k) / 200)]); pz.path(circ, { color: '--ink', width: 1.8 });
      rts.forEach((q) => cd.pole(pz, q, { color: Math.hypot(q[0], q[1]) < 1 ? '--c3' : '--c2', r: 6, lw: 2.6 }));
      const J = dg.jury(P), c1 = 1 + p.a1 + p.a0, c2 = 1 - p.a1 + p.a0;
      sim.set('j', EM.fix(c1, 3) + ' ' + (c1 > 0 ? '✓' : '✗') + ' · ' + EM.fix(c2, 3) + ' ' + (c2 > 0 ? '✓' : '✗') + ' · ' + EM.fix(Math.abs(p.a0), 3) + ' ' + (Math.abs(p.a0) < 1 ? '✓' : '✗'));
      sim.set('r', rts.map((q) => EM.fix(Math.hypot(q[0], q[1]), 3)).join(' ; '));
      sim.set('v', J.stable ? 'estable: dentro del triángulo' : 'inestable: fuera del triángulo');
    });
  });

  /* 22.3 Control de tiempo mínimo (deadbeat) del doble integrador */
  EM.defineSim('deadbeat', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('T', { label: 'Periodo de muestreo T', min: 0.05, max: 1, step: 0.01, value: 0.25, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.seg('m', { label: 'Ley de control', options: [['db', 'Deadbeat (polos en z = 0)'], ['lqr', 'LQR discreto (Q = diag(1, 0), R = 1)']], value: 'db' });
    sim.out('K', 'Ganancia K = [k₁ k₂]', { hl: true });
    sim.out('u', 'Primeras acciones de control u[0], u[1], u[2]');
    sim.out('n', 'Muestras para llegar al origen (x₁ < 1 % del inicial)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, T = p.T;
      const Sd = ss.c2d(ss.make([[0, 1], [0, 0]], [[0], [1]], [[1, 0]]), T, 'zoh');
      const K = p.m === 'db' ? dg.deadbeat(Sd.A, Sd.B)[0] : ss.dlqr(Sd.A, Sd.B, [[1, 0], [0, 0]], [[1]]).K[0];
      const N = Math.max(12, Math.round(6 / T)); let x = [1, 0]; const xs = [x.slice()], us = [];
      for (let k = 0; k < N; k++) { const u = -(K[0] * x[0] + K[1] * x[1]); us.push(u); x = la.mulv(Sd.A, x).map((v, i) => v + Sd.B[i][0] * u); xs.push(x.slice()); }
      EM.draw.clear(cv);
      const h1 = cv.h * 0.55;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: N * T, ymin: -0.6, ymax: 1.15, ylabel: 'x₁ (azul), x₂ (verde)', ml: 50, mb: 6, mt: 8 });
      pl.frame();
      xs.forEach((q, k) => { if (k < N) { pl.dot(k * T, q[0], { color: '--c1', r: 3.6 }); pl.dot(k * T, q[1], { color: '--c3', r: 3 }); } });
      pl.xy(xs.map((_, k) => k * T), xs.map((q) => q[0]), { color: '--c1', width: 1.4 }); pl.xy(xs.map((_, k) => k * T), xs.map((q) => q[1]), { color: '--c3', width: 1.2, dash: [4, 3] });
      const um = Math.max(...us.map(Math.abs)) * 1.15;
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: N * T, ymin: -um, ymax: um, xlabel: 't (s)', ylabel: 'u[k]', ml: 50, mt: 6 });
      pu.frame(); us.forEach((v, k) => { ctx.save(); ctx.strokeStyle = EM.col('--c2'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pu.X(k * T), pu.Y(0)); ctx.lineTo(pu.X(k * T), pu.Y(v)); ctx.stroke(); ctx.restore(); pu.dot(k * T, v, { color: '--c2', r: 3 }); });
      let nk = N; for (let k = N; k >= 0; k--) if (Math.abs(xs[k][0]) > 0.01) { nk = k + 1; break; }
      sim.set('K', EM.fix(K[0], 3) + ' · ' + EM.fix(K[1], 3) + (p.m === 'db' ? ' (= 1/T², 1.5/T = ' + EM.fix(1 / (T * T), 2) + ', ' + EM.fix(1.5 / T, 2) + ')' : ''));
      sim.set('u', us.slice(0, 3).map((v) => EM.fix(v, 2)).join(' · '));
      sim.set('n', nk + ' muestras = ' + EM.fix(nk * T, 2) + ' s');
    });
  });
})();
