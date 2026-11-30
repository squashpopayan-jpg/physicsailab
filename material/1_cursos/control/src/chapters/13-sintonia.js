/* Capítulo 13 — Sintonía de PID e identificación */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd, pid = EM.pid;
  const PI = Math.PI;
  const hash = (i, seed) => { const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  const ultFO = (K, T, L) => { let lo = 1e-3, hi = 50; for (let i = 0; i < 200; i++) { const w = Math.sqrt(lo * hi); if (Math.atan(w * T) + w * L < PI) lo = w; else hi = w; } const w = Math.sqrt(lo * hi); return { wu: w, Ku: Math.sqrt(1 + (w * T) * (w * T)) / K, Pu: (2 * PI) / w }; };

  /* 13.1 Identificación de un modelo FOPDT a partir de la respuesta al escalón */
  EM.defineSim('identificacion', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    const Gr = ct.tf([2], poly.mul(poly.mul([2, 1], [0.5, 1]), [0.2, 1]));
    sim.slider('sg', { label: 'Ruido de medida (desviación)', min: 0, max: 0.08, step: 0.002, value: 0.02, fmt: (v) => v.toFixed(3) });
    sim.button('Ajuste de dos puntos (28.3 % y 63.2 %)', () => {
      const d = data(sim.p.sg), f = pid.fopdtFit(d.t, d.y, 1);
      sim.ctl.K.set(Math.min(4, Math.max(0.5, f.K)), true); sim.ctl.T.set(Math.min(10, Math.max(0.2, f.T)), true); sim.ctl.L.set(Math.min(3, Math.max(0, f.L)));
    });
    sim.button('Ajuste por mínimos cuadrados', () => {
      const d = data(sim.p.sg);
      let x = [sim.p.K, sim.p.T, sim.p.L], st = [0.2, 0.3, 0.1];
      const J = (q) => d.t.reduce((s, t, i) => s + Math.pow(d.y[i] - model(q[0], q[1], q[2], t), 2), 0);
      let best = J(x);
      for (let it = 0; it < 400; it++) {
        let imp = false;
        for (let k = 0; k < 3; k++) for (const sg of [1, -1]) { const y = x.slice(); y[k] = Math.max(k === 2 ? 0 : 0.05, y[k] + sg * st[k]); const v = J(y); if (v < best) { best = v; x = y; imp = true; } }
        if (!imp) st = st.map((s) => s * 0.6);
      }
      sim.ctl.K.set(x[0], true); sim.ctl.T.set(x[1], true); sim.ctl.L.set(x[2]);
    });
    sim.slider('K', { label: 'Modelo: ganancia K', min: 0.5, max: 4, step: 0.01, value: 1.5, fmt: (v) => v.toFixed(2) });
    sim.slider('T', { label: 'Modelo: constante de tiempo T', min: 0.2, max: 10, step: 0.01, value: 3, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.slider('L', { label: 'Modelo: retardo L', min: 0, max: 3, step: 0.01, value: 0.3, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.out('e', 'Error cuadrático medio del modelo frente a los datos', { hl: true });
    sim.out('fit', 'Ajuste de dos puntos: t₂₈ · t₆₃ → T = 1.5(t₆₃ − t₂₈), L = t₆₃ − T');
    sim.out('z', 'La planta real (oculta): 2/((2s+1)(0.5s+1)(0.2s+1))');
    const model = (K, T, L, t) => (t < L ? 0 : K * (1 - Math.exp(-(t - L) / T)));
    const N = 90, tf = 18, cache = {};
    function data(sg) {
      const key = sg.toFixed(4);
      if (cache[key]) return cache[key];
      const st = ss.stepTF(Gr, tf, 2000), t = [], y = [];
      for (let i = 0; i < N; i++) { const k = Math.round((i / (N - 1)) * 1999); t.push(st.t[k]); y.push(st.y[k] + sg * hash(i, 11) * 1.7); }
      cache[key] = { t, y, st };
      return cache[key];
    }
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, d = data(p.sg);
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: tf, ymin: -0.1, ymax: 2.4, xlabel: 't (s)', ylabel: 'salida y(t)', ml: 50 });
      pl.frame(); pl.hline(2, { color: '--ink-3', dash: [5, 4], width: 1 });
      pl.fn((t) => model(p.K, p.T, p.L, t), { color: '--c1', width: 2.8, n: 600 });
      d.t.forEach((t, i) => pl.dot(t, d.y[i], { color: '--c2', r: 2.6 }));
      pl.legend([{ label: 'datos del experimento', color: '--c2', kind: 'dot' }, { label: 'modelo K e^(−Ls)/(Ts+1)', color: '--c1' }], 'br');
      const mse = Math.sqrt(d.t.reduce((s, t, i) => s + Math.pow(d.y[i] - model(p.K, p.T, p.L, t), 2), 0) / d.t.length);
      const f = pid.fopdtFit(d.t, d.y, 1), yss = d.y[d.y.length - 1];
      const t28 = d.t.find((t, i) => d.y[i] >= 0.283 * yss), t63 = d.t.find((t, i) => d.y[i] >= 0.632 * yss);
      sim.set('e', EM.fix(mse, 4) + ' (nivel de ruido ≈ ' + EM.fix(p.sg, 3) + ')');
      sim.set('fit', EM.fix(t28, 2) + ' · ' + EM.fix(t63, 2) + ' → T = ' + EM.fix(f.T, 2) + ', L = ' + EM.fix(f.L, 2) + ', K = ' + EM.fix(f.K, 2));
      sim.set('z', 'a una planta de orden 3 la aproxima un FOPDT con T ≈ 2.1 s y L ≈ 0.64 s: los polos rápidos se agrupan en el retardo');
    });
  });

  /* 13.2 Reglas de sintonía sobre un modelo FOPDT */
  EM.defineSim('sintonia', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.seg('rule', { label: 'Regla', options: [['zn', 'ZN curva'], ['zu', 'ZN gan. última'], ['cc', 'Cohen–Coon'], ['imc', 'IMC (λ)'], ['simc', 'SIMC (τ_c, solo PI)']], value: 'simc' });
    sim.seg('type', { label: 'Controlador', options: [['PI', 'PI'], ['PID', 'PID']], value: 'PI' });
    sim.slider('K', { label: 'Ganancia K', min: 0.5, max: 4, step: 0.05, value: 2, fmt: (v) => v.toFixed(2) });
    sim.slider('T', { label: 'Constante de tiempo T', min: 1, max: 15, step: 0.1, value: 5, unit: 's', fmt: (v) => v.toFixed(1) });
    sim.slider('L', { label: 'Retardo L', min: 0.2, max: 6, step: 0.05, value: 1, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.slider('lam', { label: 'λ o τ_c (IMC y SIMC), en unidades de L', min: 0.5, max: 5, step: 0.1, value: 1, fmt: (v) => v.toFixed(1) });
    sim.out('par', 'Parámetros: K_p · T_i · T_d', { hl: true });
    sim.out('sp', 'Seguimiento: sobreimpulso · asentamiento (2 %) · IAE');
    sim.out('ld', 'Perturbación de carga en t = 40 s (−0.2 a la entrada): desviación máxima · IAE');
    sim.out('rb', 'Robustez: margen de fase · de ganancia · M_s');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, K = p.K, T = p.T, L = p.L, lam = p.lam * L;
      const pi = p.type === 'PID';
      let par;
      if (p.rule === 'zn') { const r = pid.znStep({ K, L, T }); par = pi ? r.PID : r.PI; }
      else if (p.rule === 'zu') { const u = ultFO(K, T, L), r = pid.znUlt(u); par = pi ? r.PID : r.PI; }
      else if (p.rule === 'cc') { const r = pid.cohenCoon({ K, L, T }); par = pi ? r.PID : r.PI; }
      else if (p.rule === 'imc') { const r = pid.imc({ K, L, T }, lam); par = pi ? r.PID : r.PI; }
      else { par = pid.simc({ K, L, T }, lam).PI; }
      const Ti = par.Ti === undefined ? Infinity : par.Ti, Td = par.Td || 0;
      const rec = pid.simulate({ G: ct.tf([K], [T, 1]), delay: L, h: 0.01, T: 80, r: () => 1, du: (t) => (t < 40 ? 0 : -0.2), ctrl: { Kp: par.Kp, Ti, Td, N: 10, aw: 'none', b: 1, c: 0 } });
      const C = pid.tf(par.Kp, Ti, Td, 10), Lp = ct.series(C, ct.series(ct.tf([K], [T, 1]), ct.pade(L, 6))), m = ct.margins(Lp, [1e-3, 1e3]);
      const Ms = ct.peak((w) => { const l = ct.fr(Lp, w); return 1 / Math.hypot(1 + l[0], l[1]); }, 1e-3, 1e3).v;
      EM.draw.clear(cv);
      const h1 = cv.h * 0.66, stable = rec.y.every((v) => Math.abs(v) < 30);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: 80, ymin: 0, ymax: Math.min(3, Math.max(1.4, ...rec.y) + 0.05), ylabel: 'salida y(t)', ml: 50, mb: 8, mt: 10 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 }); pl.vline(40, { color: '--c4', label: 'carga', labelY: 14 });
      pl.xy(rec.t, rec.y, { color: '--c1', width: 2.6 });
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: 80, ymin: Math.min(0, ...rec.u) - 0.1, ymax: Math.min(8, Math.max(...rec.u)) + 0.2, xlabel: 't (s)', ylabel: 'u(t)', ml: 50, mt: 6 });
      pu.frame(); pu.xy(rec.t, rec.u, { color: '--c2', width: 1.8 });
      const si = ct.stepInfo(rec.t.slice(0, 4000), rec.y.slice(0, 4000), 1), iaeR = rec.e.slice(0, 4000).reduce((s, e) => s + Math.abs(e) * 0.01, 0);
      const dev = Math.max(...rec.y.slice(4000).map((v) => Math.abs(1 - v))), iaeD = rec.e.slice(4000).reduce((s, e) => s + Math.abs(e) * 0.01, 0);
      sim.set('par', EM.fix(par.Kp, 3) + ' · ' + (isFinite(Ti) ? EM.fix(Ti, 2) + ' s' : '∞') + ' · ' + EM.fix(Td, 2) + ' s');
      sim.set('sp', stable ? EM.fix(si.overshoot, 1) + ' % · ' + (isFinite(si.settling) ? EM.fix(si.settling, 1) + ' s' : '> 40 s') + ' · ' + EM.fix(iaeR, 2) : 'inestable');
      sim.set('ld', stable ? EM.fix(dev, 3) + ' · ' + EM.fix(iaeD, 2) : '—');
      sim.set('rb', EM.fix(m.pm, 1) + '° · ' + (isFinite(m.gmdb) ? EM.fix(m.gmdb, 1) + ' dB' : '∞') + ' · ' + EM.fix(Ms, 2));
    });
  });

  /* 13.3 Autosintonía con relé */
  EM.defineSim('rele', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.seg('pl', { label: 'Proceso', options: [['A', '1/(s+1)<sup>3</sup>'], ['B', '2e<sup>−s</sup>/(5s+1)'], ['C', '1/(s(s+1)(s+2))']], value: 'A' });
    sim.slider('d', { label: 'Amplitud del relé d', min: 0.1, max: 2, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.slider('eps', { label: 'Histéresis del relé (protege del ruido, pero sesga la medida)', min: 0, max: 0.1, step: 0.005, value: 0, fmt: (v) => v.toFixed(3) });
    sim.out('m', 'Medido: amplitud a · periodo P_u → K_u = 4d/(πa)', { hl: true });
    sim.out('t', 'Exacto (cruce de fase −180°): K_u · P_u');
    sim.out('zn', 'PID de Ziegler–Nichols (0.6 K_u, P_u/2, P_u/8)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx;
      const PL = { A: { G: ct.tf([1], [1, 3, 3, 1]), delay: 0, Gd: ct.tf([1], [1, 3, 3, 1]) }, B: { G: ct.tf([2], [5, 1]), delay: 1, Gd: ct.tf([2], [5, 1], 1) }, C: { G: ct.tf([1], [1, 3, 2, 0]), delay: 0, Gd: ct.tf([1], [1, 3, 2, 0]) } }[p.pl];
      const r = pid.relay(PL.G, p.d, { delay: PL.delay, eps: p.eps, h: 0.005, T: 120 });
      const m = ct.margins(PL.Gd, [1e-2, 1e2]);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.58, tmax = r.res.t[r.res.t.length - 1];
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: tmax, ymin: -Math.max(0.6, r.a * 1.6), ymax: Math.max(0.6, r.a * 1.6), ylabel: 'salida y(t)', ml: 50, mb: 8, mt: 10 });
      pl.frame(); pl.xy(r.res.t, r.res.y, { color: '--c1', width: 2.2 }); pl.hline(r.a, { color: '--c3', dash: [4, 4], width: 1.1 }); pl.hline(-r.a, { color: '--c3', dash: [4, 4], width: 1.1 });
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: tmax, ymin: -p.d * 1.5, ymax: p.d * 1.5, xlabel: 't (s)', ylabel: 'u (relé)', ml: 50, mt: 6, yticks: [-p.d, 0, p.d] });
      pu.frame(); pu.xy(r.res.t, r.res.u, { color: '--c2', width: 2 });
      const Ku = r.Ku, Pu = r.Pu;
      sim.set('m', 'a = ' + EM.fix(r.a, 3) + ' · P_u = ' + EM.fix(Pu, 3) + ' s → K_u = ' + EM.fix(Ku, 3));
      sim.set('t', EM.fix(m.gm, 3) + ' · ' + EM.fix((2 * PI) / m.wpc, 3) + ' s (error de la función descriptiva: ' + EM.fix(100 * (Ku / m.gm - 1), 1) + ' % en K_u)');
      sim.set('zn', 'K_p = ' + EM.fix(0.6 * Ku, 3) + ' · T_i = ' + EM.fix(Pu / 2, 3) + ' s · T_d = ' + EM.fix(Pu / 8, 3) + ' s');
    });
  });
})();
