/* Capítulo 25 — Sistemas no lineales: plano de fase, Lyapunov y función descriptiva */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, nl = EM.nl, cd = EM.cd;
  const PI = Math.PI;

  /* Periodo y amplitud de una oscilación a partir de una serie: máximos de la última parte */
  function cycleStats(t, y, frac) {
    const i0 = Math.floor(t.length * frac); let mx = -Infinity, mn = Infinity; const ups = [];
    for (let k = i0; k < y.length; k++) { if (y[k] > mx) mx = y[k]; if (y[k] < mn) mn = y[k]; if (k > i0 && y[k - 1] < 0 && y[k] >= 0) ups.push(t[k]); }
    const per = ups.length > 1 ? (ups[ups.length - 1] - ups[0]) / (ups.length - 1) : NaN;
    return { amp: (mx - mn) / 2, per, w: (2 * PI) / per };
  }

  /* 25.1 Plano de fase: oscilador de van der Pol */
  EM.defineSim('van-der-pol', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.slider('mu', { label: 'Parámetro de no linealidad μ  (x″ − μ(1 − x²)x′ + x = 0)', min: 0.05, max: 5, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.slider('x0', { label: 'Condición inicial de la trayectoria destacada: x(0)', min: 0.1, max: 5, step: 0.05, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.out('eq', 'Origen: autovalores del linealizado · clasificación', { hl: true });
    sim.out('cl', 'Ciclo límite: amplitud de x · periodo');
    sim.out('tr', 'Trayectoria destacada: cuándo alcanza el ciclo');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, mu = p.mu, f = nl.vdp(mu), W = cv.w;
      const J = nl.jacobian(f, [0, 0]), disc = mu * mu - 4;
      const ev = disc >= 0 ? [(mu + Math.sqrt(disc)) / 2, (mu - Math.sqrt(disc)) / 2] : null;
      const run = (x0, T) => nl.simulate(f, x0, T, 0.01, () => 0, 2);
      const long = run([2.5, 0], 160), tl = long.t, xl = long.x.map((q) => q[0]);
      const st = cycleStats(tl, xl, 0.5);
      const xlim = Math.max(2.8, p.x0 * 1.1), ylim = Math.max(3.5, mu * 1.9);
      EM.draw.clear(cv);
      const w1 = W * 0.56;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: w1, h: cv.h, xmin: -xlim, xmax: xlim, ymin: -ylim, ymax: ylim, xlabel: 'x', ylabel: "x′ = dx/dt", ml: 48, mr: 6, mb: 40 });
      pl.frame(); pl.hline(0, { color: '--ink-3', width: 1, dash: [3, 4] }); pl.vline(0, { color: '--ink-3', width: 1, dash: [3, 4] });
      /* ciclo límite: último periodo de la simulación larga */
      const nT = Math.round(st.per / 0.01), cyc = long.x.slice(long.x.length - nT - 1);
      pl.path(cyc.map((q) => [q[0], q[1]]), { color: '--c4', width: 3.2, alpha: 0.9 });
      const starts = [[0.1, 0], [4.5, 0], [-3, 2]];
      const cols = ['--c3', '--c5', '--c6'];
      starts.forEach((s0, i) => { const r = run(s0, 40); pl.path(r.x.map((q) => [q[0], q[1]]), { color: cols[i], width: 1.2, alpha: 0.7 }); });
      const hl = run([p.x0, 0], 60);
      pl.path(hl.x.map((q) => [q[0], q[1]]), { color: '--c1', width: 2.4 });
      pl.dot(p.x0, 0, { color: '--c1', r: 5 }); pl.dot(0, 0, { color: '--c2', r: 5, label: 'origen (inestable)', dy: -10 });
      pl.legend([{ label: 'ciclo límite', color: '--c4' }, { label: 'trayectoria destacada', color: '--c1' }, { label: 'otras condiciones iniciales', color: '--c3' }], 'tr');
      const pt = new EM.Plot(ctx, { x: w1, y: 0, w: W - w1, h: cv.h, xmin: 0, xmax: 40, ymin: -Math.max(2.4, p.x0 * 1.1), ymax: Math.max(2.4, p.x0 * 1.1), xlabel: 't', ylabel: 'x(t)', ml: 44, mr: 6, mb: 40 });
      pt.frame(); pt.hline(0, { color: '--ink-3', width: 1, dash: [3, 4] }); pt.hline(st.amp, { color: '--c4', width: 1, dash: [5, 4] }); pt.hline(-st.amp, { color: '--c4', width: 1, dash: [5, 4] });
      pt.xy(hl.t.filter((_, k) => hl.t[k] <= 40), hl.x.filter((_, k) => hl.t[k] <= 40).map((q) => q[0]), { color: '--c1', width: 2 });
      sim.set('eq', ev ? 'λ = ' + EM.fix(ev[0], 3) + ', ' + EM.fix(ev[1], 3) + ' · ' + nl.classify(J) : 'λ = ' + EM.fix(mu / 2, 3) + ' ± ' + EM.fix(Math.sqrt(-disc) / 2, 3) + 'j · ' + nl.classify(J));
      sim.set('cl', EM.fix(st.amp, 3) + ' · ' + EM.fix(st.per, 2) + ' (el oscilador lineal tendría 2π = ' + EM.fix(2 * PI, 2) + ')');
      const k95 = hl.x.findIndex((q) => Math.abs(q[0]) >= 0.95 * st.amp);
      sim.set('tr', k95 < 0 ? 'no alcanza el 95 % de la amplitud del ciclo en 60 s' : k95 === 0 ? 'parte ya sobre la amplitud del ciclo' : '|x| llega al 95 % de la amplitud del ciclo en t = ' + EM.fix(hl.t[k95], 1));
    });
  });

  /* 25.2 Lyapunov */
  const LY = {
    a: { name: 'Lineal estable: A = [[0, 1], [−2, −3]]', A: [[0, 1], [-2, -3]] },
    b: { name: 'Lineal, foco estable: A = [[−0.5, 3], [−3, −0.5]]', A: [[-0.5, 3], [-3, -0.5]] },
    c: { name: 'Lineal inestable (punto silla): A = [[0, 1], [2, −1]]', A: [[0, 1], [2, -1]] },
    d: { name: 'Péndulo amortiguado: V = energía', A: null }
  };
  EM.defineSim('lyapunov', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.seg('sys', { label: 'Sistema', options: [['a', 'Estable'], ['b', 'Foco'], ['c', 'Silla'], ['d', 'Péndulo']], value: 'a' });
    sim.slider('x0', { label: 'Condición inicial x₁(0)', min: -3, max: 3, step: 0.05, value: 2, fmt: (v) => v.toFixed(2) });
    sim.slider('y0', { label: 'Condición inicial x₂(0)', min: -3, max: 3, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.out('nom', 'Sistema', { hl: true });
    sim.out('P', 'P que resuelve AᵀP + PA = −I · autovalores de P');
    sim.out('V', 'V(x₀) · V̇(x₀) · máx V̇ en la trayectoria');
    sim.out('v', 'Veredicto de Lyapunov');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, S = LY[p.sys], W = cv.w, c = 0.3;
      const pend = p.sys === 'd', x0 = [p.x0, p.y0];
      let Vf, Vd, f, P = null, lamP = null, verdict;
      if (pend) {
        f = (x) => [x[1], -Math.sin(x[0]) - c * x[1]];
        Vf = (x) => 0.5 * x[1] * x[1] + (1 - Math.cos(x[0]));
        Vd = (x) => -c * x[1] * x[1];
        verdict = 'V̇ = −c·x₂² ≤ 0 (semidefinida): V no crece; por el principio de invariancia de LaSalle el origen es asintóticamente estable en la región V < 2';
      } else {
        const A = S.A; P = la.lyap(la.T(A), [[1, 0], [0, 1]]);
        lamP = la.eig(P).map((e) => e[0]).sort((a, b) => a - b);
        f = (x) => la.mulv(A, x);
        Vf = (x) => x[0] * (P[0][0] * x[0] + P[0][1] * x[1]) + x[1] * (P[1][0] * x[0] + P[1][1] * x[1]);
        Vd = (x) => -(x[0] * x[0] + x[1] * x[1]);
        verdict = lamP[0] > 1e-9 ? 'P definida positiva y V̇ = −‖x‖² < 0: el origen es asintóticamente estable (global)' : 'P no es definida positiva: V no sirve de función de Lyapunov (A tiene un autovalor con parte real positiva)';
      }
      const T = pend ? 30 : 12, r = nl.simulate(f, x0, T, 0.01, () => 0, 2);
      const Vs = r.x.map(Vf), Vds = r.x.map(Vd), V0 = Vs[0];
      let vdmax = -Infinity; for (const v of Vds) if (v > vdmax) vdmax = v;
      EM.draw.clear(cv);
      const w1 = W * 0.56, lim = 3.4;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: w1, h: cv.h, xmin: -lim, xmax: lim, ymin: -lim, ymax: lim, xlabel: 'x₁', ylabel: 'x₂', ml: 48, mr: 6, mb: 40 });
      pl.frame(); pl.hline(0, { color: '--ink-3', width: 1, dash: [3, 4] }); pl.vline(0, { color: '--ink-3', width: 1, dash: [3, 4] });
      const ref = Math.max(V0, 0.05), fr = [0.05, 0.25, 1, 2.5];
      if (pend) {
        for (const q of fr) {
          const cc = ref * q, up = [], lo = [];
          if (cc < 2) { const th0 = Math.acos(1 - cc); for (let i = 0; i <= 120; i++) { const th = th0 * Math.cos((PI * i) / 120), w = Math.sqrt(Math.max(0, 2 * (cc - (1 - Math.cos(th))))); up.push([th, w]); lo.push([th, -w]); } pl.path(up.concat(lo.reverse()), { color: '--c4', width: q === 1 ? 2 : 1, alpha: q === 1 ? 0.9 : 0.5 }); }
          else { for (let i = 0; i <= 160; i++) { const th = -4 + (8 * i) / 160, w = Math.sqrt(Math.max(0, 2 * (cc - (1 - Math.cos(th))))); up.push([th, w]); lo.push([th, -w]); } pl.path(up, { color: '--c4', width: 1, alpha: 0.5 }); pl.path(lo, { color: '--c4', width: 1, alpha: 0.5 }); }
        }
      } else if (lamP[0] > 1e-9) {
        for (const q of fr) {
          const cc = ref * q, pts = [];
          for (let i = 0; i <= 200; i++) { const a = (2 * PI * i) / 200, d = [Math.cos(a), Math.sin(a)], rr = Math.sqrt(cc / Vf(d)); pts.push([rr * d[0], rr * d[1]]); }
          pl.path(pts, { color: '--c4', width: q === 1 ? 2 : 1, alpha: q === 1 ? 0.9 : 0.5 });
        }
      }
      pl.path(r.x.map((q) => [q[0], q[1]]), { color: '--c1', width: 2.6 });
      pl.dot(x0[0], x0[1], { color: '--c1', r: 5 }); pl.dot(0, 0, { color: '--c2', r: 5 });
      const pt = new EM.Plot(ctx, { x: w1, y: 0, w: W - w1, h: cv.h, xmin: 0, xmax: T, ymin: Math.min(-0.1, ...Vds.map((v) => Math.max(v, -V0 * 1.2)).concat(0)) * 1.1, ymax: Math.min(V0 * 1.2 + 0.1, Math.max(...Vs.filter(isFinite)) * 1.1 + 0.1), xlabel: 't', ylabel: 'V, V̇', ml: 44, mr: 6, mb: 40 });
      pt.frame(); pt.hline(0, { color: '--ink-3', width: 1, dash: [3, 4] });
      pt.xy(r.t, Vs, { color: '--c4', width: 2.2 }); pt.xy(r.t, Vds, { color: '--c2', width: 2 });
      pt.legend([{ label: 'V(x(t))', color: '--c4' }, { label: 'V̇', color: '--c2' }], 'tr');
      sim.set('nom', S.name);
      sim.set('P', pend ? 'no hay matriz P: V = ½x₂² + (1 − cos x₁) no es cuadrática' : '[[' + EM.fix(P[0][0], 3) + ', ' + EM.fix(P[0][1], 3) + '], [' + EM.fix(P[1][0], 3) + ', ' + EM.fix(P[1][1], 3) + ']] · ' + EM.fix(lamP[0], 3) + ' y ' + EM.fix(lamP[1], 3));
      sim.set('V', EM.fix(V0, 3) + ' · ' + EM.fix(Vds[0], 3) + ' · ' + EM.fix(vdmax, 3));
      sim.set('v', verdict);
    });
  });

  /* 25.3 Función descriptiva */
  EM.defineSim('funcion-descriptiva', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.seg('nl', { label: 'No linealidad', options: [['relay', 'Relé'], ['hys', 'Relé con histéresis'], ['sat', 'Saturación']], value: 'relay' });
    sim.slider('K', { label: 'Ganancia K de la planta K/(s(s+1)²)', min: 0.5, max: 10, step: 0.05, value: 2.5, fmt: (v) => v.toFixed(2) });
    sim.slider('h', { label: 'Ancho de histéresis h (solo relé con histéresis)', min: 0.05, max: 0.6, step: 0.01, value: 0.2, fmt: (v) => v.toFixed(2) });
    sim.out('pred', 'Predicción de la función descriptiva: cruce de G(jω) con −1/N(A)', { hl: true });
    sim.out('meas', 'Simulación temporal del lazo no lineal: amplitud · frecuencia');
    sim.out('err', 'Diferencia entre predicción y simulación');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, K = p.K, h = p.h, W = cv.w, M = 1;
      const G = ct.tf([K], [1, 2, 1, 0]);
      /* locus -1/N(A) y predicción */
      const Nf = p.nl === 'relay' ? (A) => nl.df.relay(A, M) : p.nl === 'hys' ? (A) => nl.df.relayHys(A, M, h) : (A) => nl.df.sat(A, 1, 1);
      const As = ct.logspace(-2, 2, 400).filter((A) => p.nl !== 'hys' || A > h * 1.0005);
      const locus = As.map((A) => { const n = Nf(A), d = n[0] * n[0] + n[1] * n[1]; return [-n[0] / d, n[1] / d]; });
      let pred = null;
      if (p.nl === 'relay') { const m = ct.margins(G); pred = { w: m.wpc, A: (4 * M) / (PI * m.gm) }; }
      else if (p.nl === 'sat') { const lc = nl.df.limitCycle(G, (A) => nl.df.sat(A, 1, 1)); if (lc && lc.A.length) pred = { w: lc.w, A: lc.A[0] }; }
      else { let a = 0.3, b = 1.0; const fi = (w) => ct.fr(G, w)[1] + (PI * h) / (4 * M); if (fi(a) * fi(b) < 0) { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (fi(a) * fi(m) <= 0) b = m; else a = m; } const w = (a + b) / 2, re = ct.fr(G, w)[0]; pred = { w, A: Math.sqrt(Math.pow((-re * 4 * M) / PI, 2) + h * h) }; } }
      /* simulación */
      const S = ss.tf2ss(G); let s = 1;
      const f = (x, u) => la.mulv(S.A, x).map((v, i) => v + S.B[i][0] * u);
      const T = 100, dt = 0.01;
      const out = nl.simulate(f, [0, 0, 1], T, dt, (t, x) => {
        const e = -S.C[0].reduce((a, c, i) => a + c * x[i], 0);
        if (p.nl === 'relay') return e >= 0 ? M : -M;
        if (p.nl === 'hys') { if (e > h) s = 1; else if (e < -h) s = -1; return M * s; }
        return Math.max(-1, Math.min(1, e));
      }, 2);
      const ys = out.x.map((x) => S.C[0].reduce((a, c, i) => a + c * x[i], 0));
      const st = cycleStats(out.t, ys, 0.6), osc = isFinite(st.per) && st.amp > 0.02;
      EM.draw.clear(cv);
      const w1 = W * 0.5, lim = 0.45 * K + 0.6;
      const pl = cd.nyq({ ctx, w: w1, h: cv.h }, [{ pts: ct.logspace(-1.2, 1.8, 600).map((w) => ct.fr(G, w)), color: '--c1', width: 2.6 }], { lim, xmin: -0.85 * K - 0.4, xmax: 0.15 * K + 0.4 });
      pl.path(locus, { color: '--c2', width: 2.4, dash: [7, 4] });
      if (pred) { const g = ct.fr(G, pred.w); pl.dot(g[0], g[1], { color: '--c4', r: 6, label: 'ω = ' + EM.fix(pred.w, 2), dy: -12 }); }
      pl.legend([{ label: 'G(jω)', color: '--c1' }, { label: '−1/N(A)', color: '--c2', dash: [7, 4] }], 'bl');
      const pt = new EM.Plot(ctx, { x: w1, y: 0, w: W - w1, h: cv.h, xmin: T - 40, xmax: T, ymin: -(Math.max(st.amp, pred ? pred.A : 0, 0.5) * 1.35), ymax: Math.max(st.amp, pred ? pred.A : 0, 0.5) * 1.35, xlabel: 't (s)', ylabel: 'y(t)', ml: 48, mr: 6, mb: 40 });
      pt.frame(); pt.hline(0, { color: '--ink-3', width: 1, dash: [3, 4] });
      const i0 = Math.floor((out.t.length * (T - 40)) / T);
      pt.xy(out.t.slice(i0), ys.slice(i0), { color: '--c1', width: 2 });
      if (pred) { pt.hline(pred.A, { color: '--c4', width: 1.4, dash: [6, 4] }); pt.hline(-pred.A, { color: '--c4', width: 1.4, dash: [6, 4] }); }
      sim.set('pred', pred ? 'ω = ' + EM.fix(pred.w, 3) + ' rad/s · A = ' + EM.fix(pred.A, 3) : 'sin cruce: la curva G(jω) no toca −1/N(A) → no hay ciclo límite');
      sim.set('meas', osc ? EM.fix(st.amp, 3) + ' · ' + EM.fix(st.w, 3) + ' rad/s' : 'sin oscilación sostenida: el lazo se estabiliza (y → 0)');
      sim.set('err', pred && osc ? 'amplitud ' + EM.fix((100 * (st.amp - pred.A)) / pred.A, 1) + ' % · frecuencia ' + EM.fix((100 * (st.w - pred.w)) / pred.w, 1) + ' %' : pred || osc ? 'la predicción y la simulación NO coinciden aquí' : 'coinciden: no hay ciclo límite');
    });
  });
})();
