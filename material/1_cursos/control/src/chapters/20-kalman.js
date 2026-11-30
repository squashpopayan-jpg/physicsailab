/* Capítulo 20 — Filtro de Kalman y LQG */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, nl = EM.nl, poly = EM.poly, cd = EM.cd;
  const hash = (i, seed) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(seed, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); x ^= x >>> 16; x = Math.imul(x, 2246822519); x ^= x >>> 13; return ((x >>> 0) + 0.5) / 4294967296; };
  const gauss = (i, seed) => Math.sqrt(-2 * Math.log(Math.max(hash(i, seed), 1e-9))) * Math.cos(2 * Math.PI * hash(i, seed + 101));

  /* 20.1 Seguimiento de un objeto con el filtro de Kalman discreto */
  EM.defineSim('kalman-seguimiento', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    sim.slider('sa', { label: 'Aceleración aleatoria del objeto σ_a (verdadera)', min: 0.05, max: 3, step: 0.01, value: 0.5, log: true, unit: 'm/s²', fmt: (v) => v.toFixed(2) });
    sim.slider('sm', { label: 'Ruido de medida de posición σ_m', min: 0.2, max: 6, step: 0.05, value: 1.5, unit: 'm', fmt: (v) => v.toFixed(2) });
    sim.slider('f', { label: 'Confianza del filtro: Q asumida / Q verdadera', min: 0.01, max: 100, step: 0.01, value: 1, log: true, fmt: (v) => EM.sci(v, 2) });
    sim.check('man', { label: 'Incluir una maniobra no modelada (aceleración de 3 m/s² entre 15 y 16.5 s)', value: false });
    sim.out('K', 'Ganancia de Kalman en régimen: posición · velocidad', { hl: true });
    sim.out('e', 'Error eficaz de posición: medida cruda · filtro de Kalman');
    sim.out('v', 'Error eficaz de velocidad (el sensor no la mide) · desviación teórica de P');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, dt = 0.1, N = 300, A = [[1, dt], [0, 1]], Cm = [[1, 0]];
      const Gq = [[dt * dt / 2], [dt]];
      const Qd = (s) => la.scale(la.mul(Gq, la.T(Gq)), s * s), Rm = [[p.sm * p.sm]];
      /* verdad y medidas */
      let x = [0, 0]; const tr = [], ms = [];
      for (let k = 0; k < N; k++) {
        tr.push(x.slice()); ms.push(x[0] + p.sm * gauss(k, 3));
        const a = p.sa * gauss(k, 7) + (p.man && k >= 150 && k < 165 ? 3 : 0);
        x = [x[0] + dt * x[1] + (dt * dt / 2) * a, x[1] + dt * a];
      }
      const run = (f) => {
        const Q = Qd(p.sa * Math.sqrt(f)); let xh = [ms[0], 0], P = [[p.sm * p.sm, 0], [0, 1]]; const est = [], sd = [];
        for (let k = 0; k < N; k++) {
          if (k > 0) { xh = la.mulv(A, xh); P = la.add(la.mul(la.mul(A, P), la.T(A)), Q); }
          const S = P[0][0] + Rm[0][0], Kk = [P[0][0] / S, P[1][0] / S], inn = ms[k] - xh[0];
          xh = [xh[0] + Kk[0] * inn, xh[1] + Kk[1] * inn];
          P = la.mul(la.sub(la.eye(2), la.mul([[Kk[0]], [Kk[1]]], Cm)), P);
          est.push(xh.slice()); sd.push([Math.sqrt(P[0][0]), Math.sqrt(P[1][1])]);
        }
        return { est, sd };
      };
      const kf = run(p.f), opt = run(1), ss_ = ss.dlqe(A, Cm, Qd(p.sa), Rm);
      EM.draw.clear(cv);
      const t = tr.map((_, k) => k * dt), h1 = cv.h * 0.6;
      const pos = tr.map((q) => q[0]);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: N * dt, ymin: Math.min(...pos, ...ms) - 2, ymax: Math.max(...pos, ...ms) + 2, ylabel: 'posición (m)', ml: 50, mb: 6, mt: 8 });
      pl.frame(); ms.forEach((m, k) => { if (k % 2 === 0) pl.dot(t[k], m, { color: '--ink-3', r: 1.8 }); });
      pl.xy(t, pos, { color: '--c3', width: 2.2 }); pl.xy(t, kf.est.map((q) => q[0]), { color: '--c2', width: 2.4 });
      if (p.man) pl.vline(15, { color: '--c4', label: 'maniobra', labelY: 14 });
      pl.legend([{ label: 'verdad', color: '--c3' }, { label: 'filtro de Kalman', color: '--c2' }, { label: 'medidas', color: '--ink-3', kind: 'dot' }], 'tl');
      const pe = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: N * dt, ymin: -4.5, ymax: 4.5, xlabel: 't (s)', ylabel: 'error de posición', ml: 50, mt: 6 });
      pe.frame();
      pe.xy(t, kf.est.map((q, k) => q[0] - pos[k]), { color: '--c2', width: 1.6 });
      pe.xy(t, kf.sd.map((q) => 2 * q[0]), { color: '--c1', width: 1.2, dash: [5, 3] }); pe.xy(t, kf.sd.map((q) => -2 * q[0]), { color: '--c1', width: 1.2, dash: [5, 3] });
      const rms = (a) => Math.sqrt(a.slice(20).reduce((s, v) => s + v * v, 0) / (a.length - 20));
      sim.set('K', EM.fix(ss_.K[0][0], 4) + ' · ' + EM.fix(ss_.K[1][0], 4) + ' (con Q óptima)');
      sim.set('e', EM.fix(rms(ms.map((m, k) => m - pos[k])), 3) + ' m · ' + EM.fix(rms(kf.est.map((q, k) => q[0] - pos[k])), 3) + ' m (óptimo con f = 1: ' + EM.fix(rms(opt.est.map((q, k) => q[0] - pos[k])), 3) + ')');
      sim.set('v', EM.fix(rms(kf.est.map((q, k) => q[1] - tr[k][1])), 3) + ' m/s · ' + EM.fix(kf.sd[N - 1][1], 3) + ' m/s');
    });
  });

  /* 20.2 El contraejemplo de Doyle: LQG sin márgenes garantizados */
  EM.defineSim('lqg-doyle', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.slider('q', { label: 'Peso del LQR: Q = q·[[1, 1], [1, 1]], R = 1', min: 1, max: 10000, step: 1, value: 100, log: true, fmt: (v) => EM.sci(v, 2) });
    sim.seg('noise', { label: 'Canal por el que entra el ruido de proceso', options: [['doyle', 'Doyle: σ·[[1,1],[1,1]]'], ['ltr', 'Por la entrada: σ·[[0,0],[0,1]] (LTR)']], value: 'doyle' });
    sim.slider('sg', { label: 'Intensidad σ del ruido de proceso del filtro (R_v = 1)', min: 1, max: 10000, step: 1, value: 100, log: true, fmt: (v) => EM.sci(v, 2) });
    sim.out('K', 'LQR: K · filtro de Kalman: L', { hl: true });
    sim.out('r1', 'LQR con estado medido: factor de ganancia estable (mín · máx)');
    sim.out('r2', 'LQG (LQR + Kalman): factor de ganancia estable (mín · máx)');
    sim.out('d', 'Distancia mínima de la curva de Nyquist de LQG a −1');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, A = [[1, 1], [0, 1]], B = [[0], [1]], C = [[1, 0]];
      const K = ss.lqr(A, B, la.scale([[1, 1], [1, 1]], p.q), [[1]]).K[0], Lk = ss.lqe(A, C, la.scale(p.noise === 'doyle' ? [[1, 1], [1, 1]] : [[0, 0], [0, 1]], p.sg), [[1]]).L;
      const Ac = la.sub(la.sub(A, la.mul(B, [K])), la.mul(Lk, C)), Gc = ss.ss2tf(ss.make(Ac, Lk, [K], [[0]])), Lp = ct.series(Gc, ss.ss2tf(ss.make(A, B, C)));
      const stLQG = (g) => la.eig(la.vcat(la.hcat(A, la.scale(la.mul(B, [K]), -g)), la.hcat(la.mul(Lk, C), Ac))).every((r) => r[0] < -1e-9);
      const stLQR = (g) => la.eig(la.sub(A, la.scale(la.mul(B, [K]), g))).every((r) => r[0] < -1e-9);
      const range = (st) => { let lo = NaN, hi = NaN; if (!st(1)) return [NaN, NaN]; for (let g = 1; g > 0.05; g -= 0.002) if (!st(g)) { lo = g + 0.002; break; } if (isNaN(lo)) lo = 0.05; for (let g = 1; g < 60; g *= 1.003) if (!st(g)) { hi = g / 1.003; break; } if (isNaN(hi)) hi = Infinity; return [lo, hi]; };
      const r1 = range(stLQR), r2 = range(stLQG);
      EM.draw.clear(cv);
      const ws = ct.logspace(-3, 3.5, 3000), pts = ws.map((w) => ct.fr(Lp, w)), W = cv.w, H = cv.h;
      ctx.save();
      cd.nyq({ ctx, w: W * 0.6, h: H }, [{ pts, color: '--c1', width: 2.4 }], { lim: 2.4, circle: false, unit: false, xmin: -4, xmax: 2 });
      ctx.restore();
      const pg = new EM.Plot(ctx, { x: W * 0.62, y: 0, w: W * 0.38, h: H, xmin: 0, xmax: 1, ymin: 0, ymax: 4, ylabel: 'factor de ganancia g', ml: 40, mr: 6, mt: 40, mb: 12, xticks: [], yticks: [0, 0.5, 1, 1.5, 2, 3, 4] });
      pg.frame();
      const bar = (x0, lo, hi, col, lab) => { const top = isFinite(hi) ? Math.min(hi, 4) : 4, px = pg.X(x0 - 0.16), pw = pg.X(x0 + 0.16) - px; ctx.save(); ctx.fillStyle = EM.alpha(col, 0.5); ctx.fillRect(px, pg.Y(top), pw, pg.Y(lo) - pg.Y(top)); ctx.restore(); EM.text(ctx, lab, pg.X(x0), pg.iy - 8, { size: 11.5, align: 'center', color: col }); };
      if (isFinite(r1[0])) bar(0.27, r1[0], r1[1], '--c3', 'LQR'); if (isFinite(r2[0])) bar(0.73, r2[0], r2[1], '--c2', 'LQG');
      pg.hline(1, { color: '--ink', dash: [4, 4], width: 1.2 });
      let md = Infinity; pts.forEach((l) => { md = Math.min(md, Math.hypot(1 + l[0], l[1])); });
      const fmt = (r) => (isNaN(r[0]) ? 'inestable' : '×' + EM.fix(r[0], 3) + ' a ' + (isFinite(r[1]) ? '×' + EM.fix(r[1], 3) : '∞'));
      sim.set('K', '[' + K.map((v) => EM.fix(v, 2)).join(', ') + '] · [' + Lk.map((r) => EM.fix(r[0], 2)).join(', ') + ']ᵀ');
      sim.set('r1', fmt(r1) + ' (garantizado: de ×0.5 a ∞)');
      sim.set('r2', fmt(r2) + (isFinite(r2[1]) && r2[1] < 1.3 ? ' — ¡solo ' + EM.fix(100 * (r2[1] - 1), 0) + ' % de aumento!' : ''));
      sim.set('d', EM.fix(md, 3) + ' (equivale a M_s = ' + EM.fix(1 / md, 1) + ')');
    });
  });
})();
