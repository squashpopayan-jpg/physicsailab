/* Capítulo 14 — Estructuras de control: cascada, anticipación y tiempo muerto */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd;

  /* Bloque de primer orden en tiempo discreto exacto */
  const fo = (K, T, h) => { const a = Math.exp(-h / T), b = K * (1 - a); return (x, u) => a * x + b * u; };

  /* 14.1 Control en cascada */
  EM.defineSim('cascada', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('Kp', { label: 'Lazo externo: K_p (T_i = 10 s)', min: 1, max: 10, step: 0.1, value: 5, fmt: (v) => v.toFixed(1) });
    sim.slider('Kc', { label: 'Lazo interno: K_c (T_i = 1 s)', min: 1, max: 30, step: 0.5, value: 10, fmt: (v) => v.toFixed(1) });
    sim.slider('dd', { label: 'Perturbación en el actuador (en t = 60 s)', min: 0, max: 2, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.out('s', 'Un solo lazo PI (T_i = 10 s): sobreimpulso · desviación por la perturbación · IAE', { hl: true });
    sim.out('c', 'Cascada: sobreimpulso · desviación por la perturbación · IAE');
    sim.out('f', 'Mejora del IAE de la perturbación');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, h = 0.01, N = 12000, P1 = fo(1, 1, h), P2 = fo(1, 10, h), Ti = 10, Ti1 = 1;
      const run = (casc) => {
        let x1 = 0, x2 = 0, I1 = 0, I2 = 0; const t = [], y = [], u = [];
        for (let k = 0; k < N; k++) {
          const tt = k * h, d = tt >= 60 ? p.dd : 0, e2 = 1 - x2; let uk;
          I2 += (p.Kp / Ti) * e2 * h;
          if (!casc) uk = p.Kp * e2 + I2;
          else { const r1 = p.Kp * e2 + I2, e1 = r1 - x1; I1 += (p.Kc / Ti1) * e1 * h; uk = p.Kc * e1 + I1; }
          const x1n = P1(x1, uk + d), x2n = P2(x2, x1); x1 = x1n; x2 = x2n;
          if (k % 5 === 0) { t.push(tt); y.push(x2); u.push(uk); }
        }
        return { t, y, u };
      };
      const a = run(false), b = run(true);
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h * 0.7, xmin: 0, xmax: 120, ymin: 0, ymax: Math.max(1.4, ...a.y, ...b.y) + 0.05, ylabel: 'salida y(t)', ml: 50, mb: 8, mt: 10 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 }); pl.vline(60, { color: '--c4', label: 'perturbación', labelY: 14 });
      pl.xy(a.t, a.y, { color: '--ink-3', width: 2, dash: [6, 4] }); pl.xy(b.t, b.y, { color: '--c1', width: 2.7 });
      pl.legend([{ label: 'cascada', color: '--c1' }, { label: 'un solo lazo', color: '--ink-3', dash: [6, 4] }], 'br');
      /* esquema */
      const y0 = cv.h * 0.72, hh = cv.h * 0.28, mid = y0 + hh / 2;
      const bw = 62, bh = 30, xs = [cv.w * 0.1, cv.w * 0.3, cv.w * 0.5, cv.w * 0.7, cv.w * 0.9];
      cd.arrow(cv.ctx, 6, mid, xs[0] - 22, mid, { width: 1.4 });
      cd.block(ctx, xs[0], mid, bw, bh, 'PI ext', { size: 12 }); cd.arrow(ctx, xs[0] + bw / 2, mid, xs[1] - bw / 2, mid, { width: 1.4 });
      cd.block(ctx, xs[1], mid, bw, bh, 'PI int', { size: 12, color: '--c1' }); cd.arrow(ctx, xs[1] + bw / 2, mid, xs[2] - bw / 2, mid, { width: 1.4 });
      cd.block(ctx, xs[2], mid, bw + 14, bh, 'actuador', { size: 12 }); cd.arrow(ctx, xs[2] + (bw + 14) / 2, mid, xs[3] - bw / 2, mid, { width: 1.4 });
      cd.block(ctx, xs[3], mid, bw + 14, bh, 'proceso', { size: 12 }); cd.arrow(ctx, xs[3] + (bw + 14) / 2, mid, xs[4] - 12, mid, { width: 1.4 });
      EM.text(ctx, 'x₁ (medida interna) vuelve al PI interno · y vuelve al PI externo', cv.w / 2, y0 + hh - 4, { size: 11.5, align: 'center', color: '--ink-2' });
      EM.draw.arrow(ctx, xs[2] + 4, mid - 38 + 12, xs[2] + 4, mid - 17, { color: '--c4', width: 1.6, head: 7 });
      const se = (r) => ct.stepInfo(r.t.slice(0, 1200), r.y.slice(0, 1200), 1), dv = (r) => Math.max(...r.y.slice(1200).map((v) => Math.abs(1 - v))), ia = (r) => r.y.slice(1200).reduce((s, v) => s + Math.abs(1 - v) * 0.05, 0);
      sim.set('s', EM.fix(se(a).overshoot, 1) + ' % · ' + EM.fix(dv(a), 4) + ' · ' + EM.fix(ia(a), 3));
      sim.set('c', EM.fix(se(b).overshoot, 1) + ' % · ' + EM.fix(dv(b), 4) + ' · ' + EM.fix(ia(b), 3));
      sim.set('f', EM.fix(ia(a) / Math.max(ia(b), 1e-9), 0) + ' veces menor con cascada');
    });
  });

  /* 14.2 Anticipación (feedforward) */
  EM.defineSim('anticipacion', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('eg', { label: 'Error de ganancia del modelo de la perturbación', min: -50, max: 50, step: 1, value: 20, unit: '%', fmt: (v) => (v > 0 ? '+' : '') + v.toFixed(0) });
    sim.slider('et', { label: 'Error de la constante de tiempo del modelo', min: -50, max: 100, step: 1, value: 0, unit: '%', fmt: (v) => (v > 0 ? '+' : '') + v.toFixed(0) });
    sim.out('fb', 'Sin anticipación (solo PI): desviación máxima · IAE', { hl: true });
    sim.out('ff', 'Solo anticipación: desviación máxima · error permanente');
    sim.out('both', 'Anticipación + PI: desviación máxima · IAE');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, P = ct.tf([1], [5, 1]), Pd = ct.tf([0.8], [3, 1]), C = ct.tf([10, 2], [5, 0]), L = ct.series(C, P), S = ct.sens(L), eg = 1 + p.eg / 100, et = 1 + p.et / 100;
      const Gff = ct.tf([-0.8 * eg * 5, -0.8 * eg], [3 * et, 1]);
      const Gd = ct.parallel(Pd, ct.series(P, Gff));
      const tf = 40, N = 1200;
      const sNo = ss.stepTF(Pd, tf, N), sFb = ss.stepTF(ct.series(Pd, S), tf, N), sFf = ss.stepTF(Gd, tf, N), sBo = ss.stepTF(ct.series(Gd, S), tf, N);
      const sh = (s) => ({ t: s.t.map((t) => t + 5), y: s.y });
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: 45, ymin: -Math.max(0.2, ...sFf.y.map(Math.abs)) * 1.1, ymax: 0.9, xlabel: 't (s): escalón de perturbación de amplitud 1 en t = 5 s', ylabel: 'desviación de la salida', ml: 52 });
      pl.frame(); pl.vline(5, { color: '--c4', label: 'perturbación', labelY: 14 });
      const add0 = (s) => ({ t: [0].concat(sh(s).t), y: [0].concat(s.y) });
      const A = add0(sNo), B = add0(sFb), Cc = add0(sFf), D = add0(sBo);
      pl.xy(A.t, A.y, { color: '--ink-3', width: 1.6, dash: [4, 4] }); pl.xy(B.t, B.y, { color: '--c2', width: 2.4 }); pl.xy(Cc.t, Cc.y, { color: '--c4', width: 2, dash: [7, 4] }); pl.xy(D.t, D.y, { color: '--c1', width: 2.8 });
      pl.legend([{ label: 'sin control', color: '--ink-3', dash: [4, 4] }, { label: 'solo PI', color: '--c2' }, { label: 'solo anticipación', color: '--c4', dash: [7, 4] }, { label: 'anticipación + PI', color: '--c1' }], 'br');
      const pk = (s) => Math.max(...s.y.map(Math.abs)), ia = (s) => s.y.reduce((q, v) => q + Math.abs(v) * (tf / (N - 1)), 0);
      sim.set('fb', EM.fix(pk(sFb), 3) + ' · ' + EM.fix(ia(sFb), 2) + ' (sin control: 0.800 y ' + EM.fix(ia(sNo), 1) + ' en 40 s)');
      sim.set('ff', EM.fix(pk(sFf), 3) + ' · ' + EM.fix(Math.abs(sFf.y[N - 1]), 3));
      sim.set('both', EM.fix(pk(sBo), 4) + ' · ' + EM.fix(ia(sBo), 3));
    });
  });

  /* 14.3 Predictor de Smith */
  EM.defineSim('smith', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('tc', { label: 'Constante de tiempo deseada del lazo con predictor τ_c', min: 0.5, max: 8, step: 0.1, value: 1.5, fmt: (v) => v.toFixed(1), unit: 's' });
    sim.slider('em', { label: 'Error del retardo en el modelo del predictor (retardo real = 10 s)', min: -40, max: 40, step: 1, value: 0, unit: '%', fmt: (v) => (v > 0 ? '+' : '') + v.toFixed(0) });
    sim.slider('Lr', { label: 'Retardo real de la planta', min: 6, max: 16, step: 0.5, value: 10, unit: 's', fmt: (v) => v.toFixed(1) });
    sim.out('pi', 'PI convencional (SIMC con τ_c = L): tiempo de subida · asentamiento', { hl: true });
    sim.out('sm', 'Con predictor de Smith: tiempo de subida · sobreimpulso · asentamiento');
    sim.out('rb', 'Estabilidad del predictor con el error de retardo elegido');
    const K = 1, T = 5, Lnom = 10, h = 0.01, N = 14000;
    function run(mode, Kp, Ti, Lr, Lm) {
      const a = Math.exp(-h / T), b = K * (1 - a), nP = Math.round(Lr / h), nM = Math.round(Lm / h);
      let xp = 0, xm = 0, I = 0; const ub = new Array(N).fill(0), xmh = new Array(N + 1).fill(0), t = [], y = [];
      for (let k = 0; k < N; k++) {
        const r = k * h >= 1 ? 1 : 0; let fb = xp;
        if (mode === 'smith') fb = xp + xm - (k - nM >= 0 ? xmh[k - nM] : 0);
        const e = r - fb; I += (Kp / Ti) * e * h; const u = Kp * e + I; ub[k] = u;
        const up = k - nP >= 0 ? ub[k - nP] : 0; xmh[k] = xm;
        const xmn = a * xm + b * u, xpn = a * xp + b * up; const yv = xp; xp = xpn; xm = xmn;
        if (k % 5 === 0) { t.push(k * h); y.push(Math.max(-8, Math.min(8, yv))); }
      }
      return { t, y };
    }
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, Lm = Lnom * (1 + p.em / 100);
      const a = run('pi', T / (K * (Lnom + Lnom)), T, p.Lr, Lm), b = run('smith', T / (K * p.tc), T, p.Lr, Lm);
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: 70, ymin: -0.1, ymax: Math.min(3, Math.max(1.5, ...b.y, ...a.y) + 0.05), xlabel: 't (s)', ylabel: 'salida y(t)', ml: 50 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      pl.xy(a.t, a.y, { color: '--c2', width: 2.4 }); pl.xy(b.t, b.y, { color: '--c1', width: 2.8 });
      pl.legend([{ label: 'con predictor de Smith', color: '--c1' }, { label: 'PI convencional (τ_c = L)', color: '--c2' }], 'br');
      const ia = ct.stepInfo(a.t, a.y, 1), ib = ct.stepInfo(b.t, b.y, 1);
      const unst = Math.max(...b.y.map(Math.abs)) > 5;
      const f = (x) => (isFinite(x) ? EM.fix(x, 1) + ' s' : '> 70 s');
      sim.set('pi', f(ia.rise) + ' · ' + f(ia.settling));
      sim.set('sm', unst ? 'inestable' : f(ib.rise) + ' · ' + EM.fix(ib.overshoot, 0) + ' % · ' + f(ib.settling));
      sim.set('rb', unst ? 'inestable: el predictor es muy sensible al error de retardo' : Math.abs(p.em) < 1 && Math.abs(p.Lr - Lnom) < 0.1 ? 'modelo exacto: respuesta de primer orden retrasada L' : 'modelo inexacto: sobreimpulso y oscilación lenta');
    });
  });
})();
