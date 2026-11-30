/* Capítulo 21 — Muestreo, retenedores y transformada z */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, poly = EM.poly, dg = EM.dg, cd = EM.cd;
  const PI = Math.PI;

  /* 21.1 Aliasing */
  EM.defineSim('aliasing', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('f', { label: 'Frecuencia de la señal f', min: 0.5, max: 30, step: 0.1, value: 9, unit: 'Hz', fmt: (v) => v.toFixed(1) });
    sim.slider('fs', { label: 'Frecuencia de muestreo f_s', min: 4, max: 40, step: 0.5, value: 10, unit: 'Hz', fmt: (v) => v.toFixed(1) });
    sim.out('ny', 'Frecuencia de Nyquist f_s/2', { hl: true });
    sim.out('al', 'Frecuencia aparente de la señal muestreada (alias)');
    sim.out('ok', 'Condición de Shannon (f < f_s/2)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, f = p.f, fs = p.fs;
      let fa = f % fs; if (fa > fs / 2) fa -= fs;
      EM.draw.clear(cv);
      const h1 = H * 0.6, T = 1.0;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W, h: h1, xmin: 0, xmax: T, ymin: -1.4, ymax: 1.4, ylabel: 'señal', ml: 46, mb: 6, mt: 8 });
      pl.frame();
      pl.fn((t) => Math.sin(2 * PI * f * t), { color: '--c1', width: 2, n: 1500 });
      pl.fn((t) => Math.sin(2 * PI * fa * t), { color: '--c2', width: 2, dash: [6, 4], n: 800 });
      for (let k = 0; k * (1 / fs) <= T; k++) pl.dot(k / fs, Math.sin(2 * PI * f * (k / fs)), { color: '--ink', r: 3.6 });
      pl.legend([{ label: 'señal verdadera', color: '--c1' }, { label: 'sinusoide aparente (alias)', color: '--c2', dash: [6, 4] }, { label: 'muestras', color: '--ink', kind: 'dot' }], 'br');
      const fmax = 60, ps = new EM.Plot(ctx, { x: 0, y: h1, w: W, h: H - h1, xmin: 0, xmax: fmax, ymin: 0, ymax: 1.2, xlabel: 'frecuencia (Hz)', ylabel: 'espectro', ml: 46, mt: 6, yticks: [0, 1] });
      ps.frame();
      for (let k = 0; k <= 4; k++) for (const sg of [1, -1]) { const x = Math.abs(sg * f + k * fs); if (x <= fmax && !(k === 0 && sg === -1)) { ctx.save(); ctx.strokeStyle = EM.col(k === 0 ? '--c1' : '--c2'); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(ps.X(x), ps.Y(0)); ctx.lineTo(ps.X(x), ps.Y(k === 0 ? 1 : 0.6)); ctx.stroke(); ctx.restore(); } }
      ps.vline(fs / 2, { color: '--c3', dash: [5, 4], label: 'f_s/2', labelY: 14 });
      sim.set('ny', EM.fix(fs / 2, 2) + ' Hz');
      sim.set('al', Math.abs(fa - f) < 1e-9 ? EM.fix(f, 2) + ' Hz (sin alias)' : EM.fix(Math.abs(fa), 2) + ' Hz' + (fa < 0 ? ' (con la fase invertida)' : ''));
      sim.set('ok', f < fs / 2 ? 'cumple: la señal se puede reconstruir' : 'NO cumple: se confunde con ' + EM.fix(Math.abs(fa), 2) + ' Hz');
    });
  });

  /* 21.2 Plano z: de la posición del polo a la respuesta */
  EM.defineSim('plano-z', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.slider('r', { label: 'Módulo del polo |z|', min: 0.2, max: 1.15, step: 0.01, value: 0.9, fmt: (v) => v.toFixed(2) });
    sim.slider('th', { label: 'Argumento del polo ∠z (rad), T = 0.1 s', min: 0, max: 3.14, step: 0.01, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.out('s', 'Polo equivalente en s: z = e^{sT}', { hl: true });
    sim.out('z', 'Frecuencia natural ω_n · razón de amortiguamiento ζ');
    sim.out('st', 'Estabilidad');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, T = 0.1;
      EM.draw.clear(cv);
      const pz = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.42, h: H, xmin: -1.4, xmax: 1.4, ymin: -1.4, ymax: 1.4, xlabel: 'Re z', ylabel: 'Im z', ml: 44, mr: 6 });
      pz.frame();
      const circ = []; for (let k = 0; k <= 200; k++) circ.push([Math.cos((2 * PI * k) / 200), Math.sin((2 * PI * k) / 200)]);
      pz.path(circ, { color: '--ink', width: 1.8 });
      ctx.save(); ctx.fillStyle = EM.alpha('--c3', 0.08); ctx.beginPath(); circ.forEach((q, i) => (i ? ctx.lineTo(pz.X(q[0]), pz.Y(q[1])) : ctx.moveTo(pz.X(q[0]), pz.Y(q[1])))); ctx.fill(); ctx.restore();
      for (const zt of [0.2, 0.5, 0.7]) { const pts = []; for (let w = 0.01; w <= PI / T / Math.sqrt(1 - zt * zt); w += 0.2) { const z = dg.sToZ([-zt * w, w * Math.sqrt(1 - zt * zt)], T); if (z[1] >= 0) pts.push(z); } pz.path(pts, { color: '--c4', width: 1, dash: [3, 4], alpha: 0.8 }); pz.path(pts.map((q) => [q[0], -q[1]]), { color: '--c4', width: 1, dash: [3, 4], alpha: 0.8 }); }
      const z = [p.r * Math.cos(p.th), p.r * Math.sin(p.th)];
      cd.pole(pz, z, { color: '--c2', r: 7, lw: 2.8 }); if (p.th > 0.01 && p.th < 3.13) cd.pole(pz, [z[0], -z[1]], { color: '--c2', r: 7, lw: 2.8 });
      const N = 60, y = [], k = []; for (let i = 0; i < N; i++) { k.push(i); y.push(Math.pow(p.r, i) * Math.cos(p.th * i)); }
      const pt = new EM.Plot(ctx, { x: W * 0.44, y: 0, w: W * 0.56, h: H, xmin: 0, xmax: N, ymin: -1.3, ymax: 1.3, xlabel: 'k (muestras)', ylabel: 'y[k] = |z|^k cos(k∠z)', ml: 50, mr: 6 });
      pt.frame();
      y.forEach((v, i) => { if (Math.abs(v) < 20) { ctx.save(); ctx.strokeStyle = EM.col('--c1'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(pt.X(i), pt.Y(0)); ctx.lineTo(pt.X(i), pt.Y(Math.max(-1.3, Math.min(1.3, v)))); ctx.stroke(); ctx.restore(); pt.dot(i, Math.max(-1.3, Math.min(1.3, v)), { color: '--c1', r: 2.8 }); } });
      const s = dg.zToS(z, T), wn = Math.hypot(s[0], s[1]), zeta = -s[0] / wn;
      sim.set('s', EM.fix(s[0], 3) + (s[1] > 1e-6 ? ' ± ' + EM.fix(s[1], 3) + 'j' : '') + ' (T = 0.1 s)');
      sim.set('z', EM.fix(wn, 2) + ' rad/s · ' + EM.fix(zeta, 3));
      sim.set('st', p.r < 1 - 1e-9 ? 'estable (dentro del círculo unidad)' : Math.abs(p.r - 1) <= 0.0099 ? 'marginal (sobre el círculo)' : 'inestable (fuera del círculo)');
    });
  });

  /* 21.3 Retenedor de orden cero: el costo del muestreo en un lazo */
  EM.defineSim('zoh-lazo', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('K', { label: 'Ganancia proporcional K del lazo con K/(s(s+1))', min: 0.5, max: 6, step: 0.05, value: 2, fmt: (v) => v.toFixed(2) });
    sim.slider('T', { label: 'Periodo de muestreo T', min: 0.02, max: 1.6, step: 0.01, value: 0.2, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.out('c', 'Continuo: sobreimpulso · polos', { hl: true });
    sim.out('d', 'Muestreado con retenedor: sobreimpulso · radio del polo dominante');
    sim.out('tc', 'Periodo máximo de muestreo para esta ganancia (estabilidad)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, K = p.K, T = p.T;
      const Gz = dg.c2d(ct.tf([K], [1, 1, 0]), T, 'zoh'), cl = dg.tf(Gz.num, poly.add(Gz.den, Gz.num), T), polesZ = poly.roots(cl.den), rad = Math.max(...polesZ.map((q) => Math.hypot(q[0], q[1])));
      const tmax = 14, N = Math.round(tmax / T), y = dg.step(cl, N), tk = y.map((_, k) => k * T);
      const Tc = ct.feedback(ct.tf([K], [1, 1, 0])), sc = ss.stepTF(Tc, tmax, 1500), ic = ct.stepInfo(sc.t, sc.y, 1);
      let Tcrit = NaN; for (let t = 0.01; t < 12; t += 0.01) { const g = dg.c2d(ct.tf([K], [1, 1, 0]), t, 'zoh'); if (poly.roots(poly.add(g.den, g.num)).some((q) => Math.hypot(q[0], q[1]) >= 1)) { Tcrit = t; break; } }
      EM.draw.clear(cv);
      const stable = rad < 1, pk = Math.min(4, Math.max(...y));
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: tmax, ymin: 0, ymax: stable ? Math.max(1.5, pk * 1.05) : 4, xlabel: 't (s)', ylabel: 'salida y(t)', ml: 50 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      pl.xy(sc.t, sc.y, { color: '--ink-3', width: 2, dash: [6, 4] });
      const xs = [], ys = []; y.forEach((v, k) => { xs.push(k * T, (k + 1) * T); ys.push(Math.min(v, 4), Math.min(v, 4)); }); pl.xy(xs, ys, { color: '--c1', width: 2.4 });
      pl.legend([{ label: 'continuo (sin muestreo)', color: '--ink-3', dash: [6, 4] }, { label: 'con muestreo y retenedor (T = ' + EM.fix(T, 2) + ' s)', color: '--c1' }], 'br');
      const pc = ct.poles(Tc), os = (Math.max(...y) - 1) * 100;
      sim.set('c', EM.fix(ic.overshoot, 1) + ' % · ' + pc.filter((q) => q[1] >= 0).map((q) => EM.fix(q[0], 2) + (q[1] > 1e-9 ? ' ± ' + EM.fix(q[1], 2) + 'j' : '')).join(' ; '));
      sim.set('d', stable ? EM.fix(os, 1) + ' % · ' + EM.fix(rad, 3) : 'inestable · ' + EM.fix(rad, 3) + ' > 1');
      sim.set('tc', isFinite(Tcrit) ? EM.fix(Tcrit, 2) + ' s' : '> 12 s');
    });
  });
})();
