/* Capítulo 6 — Error en estado estacionario y tipo de sistema */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd;

  /* 6.1 Tipo de sistema y constantes de error */
  EM.defineSim('tipo', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.seg('type', { label: 'Tipo del sistema (integradores en L)', options: [[0, 'Tipo 0'], [1, 'Tipo 1'], [2, 'Tipo 2']], value: 1 });
    sim.seg('inp', { label: 'Entrada de referencia', options: [['step', 'Escalón'], ['ramp', 'Rampa'], ['para', 'Parábola']], value: 'ramp' });
    sim.slider('K', { label: 'Ganancia K del lazo', min: 1, max: 40, step: 0.5, value: 10, fmt: (v) => v.toFixed(1) });
    sim.out('L', 'Función de lazo L(s)', { hl: true });
    sim.out('Kc', 'Constantes de error K_p · K_v · K_a');
    sim.out('ess', 'Error en régimen permanente: predicho · simulado a t = 20 s');
    const Ls = (type, K) => type === 0 ? ct.tf([K], [1, 3, 2]) : type === 1 ? ct.tf([K], [1, 2, 0]) : ct.tf([K, K], [1, 5, 0, 0]);
    const Lt = ['K/((s+1)(s+2))', 'K/(s(s+2))', 'K(s+1)/(s²(s+5))'];
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, K = p.K, type = +p.type, L = Ls(type, K), S = ct.sens(L), T = 20, N = 20001;
      const u = p.inp === 'step' ? (t) => 1 : p.inp === 'ramp' ? (t) => t : (t) => (t * t) / 2;
      const r = ss.lsimTF(S, u, T, N);
      /* constantes de error */
      const Kp = type === 0 ? K / 2 : Infinity, Kv = type === 0 ? 0 : type === 1 ? K / 2 : Infinity, Ka = type === 2 ? K / 5 : 0;
      let pred;
      if (p.inp === 'step') pred = type === 0 ? 1 / (1 + Kp) : 0;
      else if (p.inp === 'ramp') pred = type === 0 ? Infinity : type === 1 ? 1 / Kv : 0;
      else pred = type === 2 ? 1 / Ka : Infinity;
      EM.draw.clear(cv);
      const e = r.y, ymax = isFinite(pred) ? Math.max(pred * 1.4, ...e.map(Math.abs).slice(0, 400)) : Math.max(...e);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: T, ymin: Math.min(0, ...e) - 0.02 * ymax, ymax: ymax * 1.08 + 1e-3, xlabel: 't (s)', ylabel: 'error e(t) = r − y', ml: 54 });
      pl.frame();
      if (isFinite(pred)) pl.hline(pred, { color: '--c3', dash: [6, 4], width: 1.3, label: 'e_ss = ' + EM.fix(pred, 4), labelRight: true });
      pl.xy(r.t, e, { color: '--c2', width: 2.6 });
      sim.set('L', 'L(s) = ' + Lt[type].replace('K', EM.fix(K, 1)));
      sim.set('Kc', (isFinite(Kp) ? EM.fix(Kp, 3) : '∞') + ' · ' + (isFinite(Kv) ? EM.fix(Kv, 3) : '∞') + ' · ' + EM.fix(Ka, 3));
      sim.set('ess', (isFinite(pred) ? EM.fix(pred, 4) : '∞ (crece sin límite)') + ' · ' + EM.fix(e[N - 1], 4));
    });
  });

  /* 6.2 Rechazo de perturbaciones con P, PI y PID */
  EM.defineSim('perturbacion', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.seg('c', { label: 'Controlador', options: [['P', 'P'], ['PI', 'PI'], ['PID', 'PID']], value: 'PI' });
    sim.slider('Kp', { label: 'Ganancia proporcional K_p', min: 0.5, max: 20, step: 0.1, value: 3, log: true, fmt: (v) => v.toFixed(1) });
    sim.slider('Ti', { label: 'Tiempo integral T_i', min: 0.3, max: 20, step: 0.1, value: 3, log: true, unit: 's', fmt: (v) => v.toFixed(1) });
    sim.slider('Td', { label: 'Tiempo derivativo T_d', min: 0, max: 3, step: 0.05, value: 0.5, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.out('dev', 'Desviación máxima por la perturbación (en t = 15 s, escalón de −0.5)', { hl: true });
    sim.out('ss', 'Error permanente total (referencia más perturbación)');
    sim.out('rec', 'Tiempo de recuperación (a ±2 % de la referencia)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, P = ct.tf([2], [3, 1]);
      const C = p.c === 'P' ? ct.tf([p.Kp], [1]) : EM.pid.tf(p.Kp, p.c === 'PI' || p.c === 'PID' ? p.Ti : Infinity, p.c === 'PID' ? p.Td : 0, 10);
      const L = ct.series(C, P), T = ct.comp(L), PS = ct.tf(poly.mul(P.num, L.den), poly.mul(P.den, poly.add(L.den, L.num)));
      const N = 1601, tf = 40, st = ss.stepTF(T, tf, N), sd = ss.stepTF(PS, tf, N), dt = tf / (N - 1), k15 = Math.round(15 / dt);
      const y = st.y.map((v, k) => v - 0.5 * (k >= k15 ? sd.y[k - k15] : 0)), u = st.t;
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: tf, ymin: Math.min(0, ...y) - 0.05, ymax: Math.max(1.3, ...y) + 0.05, xlabel: 't (s)', ylabel: 'salida y(t)', ml: 52 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 }); pl.vline(15, { color: '--c4', label: 'perturbación d = −0.5', labelY: 14 });
      pl.xy(st.t, y, { color: '--c1', width: 2.7 });
      const ymin15 = Math.min(...y.slice(k15)), yss = y[N - 1];
      const L0 = ct.dcgain(L);
      let rec = NaN; for (let k = N - 1; k >= k15; k--) if (Math.abs(y[k] - 1) > 0.02) { rec = (k + 1 - k15) * dt; break; }
      sim.set('dev', EM.fix(Math.abs(ymin15 - y[k15 - 1]), 3) + ' (la salida cae a ' + EM.fix(ymin15, 3) + ')');
      sim.set('ss', EM.fix(1 - yss, 4) + (isFinite(L0) ? ' (de ellos, ' + EM.fix(0.5 * ct.dcgain(PS), 4) + ' vienen de la perturbación)' : ' (cero: el integrador los elimina)'));
      sim.set('rec', isFinite(rec) ? EM.fix(rec, 1) + ' s' : '> ' + EM.fix(tf - 15, 0) + ' s');
    });
  });

  /* 6.3 Modelo interno: seguir una referencia sinusoidal */
  EM.defineSim('modelo-interno', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.seg('c', { label: 'Controlador', options: [['PI', 'PI'], ['PIR', 'PI + resonante']], value: 'PIR' });
    sim.slider('w0', { label: 'Frecuencia de la referencia r(t) = sen ω₀t', min: 0.5, max: 4, step: 0.05, value: 2, unit: 'rad/s', fmt: (v) => v.toFixed(2) });
    sim.slider('Kr', { label: 'Ganancia del término resonante K_r (el controlador está sintonizado a 2 rad/s)', min: 0, max: 3, step: 0.05, value: 1.5, fmt: (v) => v.toFixed(2) });
    sim.out('st', 'Lazo cerrado con la planta 4/((s+1)(s+2))', { hl: true });
    sim.out('S', 'Sensibilidad |S(jω₀)| = amplitud del error / amplitud de r');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, P = ct.tf([4], [1, 3, 2]), Kp = 2, Ti = 2, wc = 2, Kr = p.c === 'PIR' ? p.Kr : 0;
      const num = poly.add(poly.mul([Kp * Ti, Kp], [1, 0, wc * wc]), poly.mul([Kr * Ti], [1, 0, 0])), den = poly.mul([Ti, 0], [1, 0, wc * wc]);
      const C = Kr > 0 ? ct.tf(num, den) : ct.tf([Kp * Ti, Kp], [Ti, 0]), L = ct.series(C, P), S = ct.sens(L);
      const stable = ct.poles(ct.comp(L)).every((q) => q[0] < 0);
      EM.draw.clear(cv);
      const T = 80, N = 8001, r = ss.lsimTF(S, (t) => Math.sin(p.w0 * t), T, N), ref = r.t.map((t) => Math.sin(p.w0 * t));
      const e = r.y, y = ref.map((v, i) => v - e[i]);
      const h1 = cv.h * 0.55;
      const lim = stable ? 1.3 : Math.min(10, Math.max(1.3, ...e.map(Math.abs)));
      const p1 = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: T, ymin: -lim, ymax: lim, ylabel: 'r (gris) y (azul)', ml: 52, mb: 6, mt: 8 });
      p1.frame(); p1.xy(r.t, ref, { color: '--ink-3', width: 1.4, dash: [5, 3] }); p1.xy(r.t, y, { color: '--c1', width: 2 });
      const p2 = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: T, ymin: -lim, ymax: lim, xlabel: 't (s)', ylabel: 'error e(t)', ml: 52, mt: 6 });
      p2.frame(); p2.xy(r.t, e, { color: '--c2', width: 1.8 });
      sim.set('st', stable ? 'estable' : 'inestable: el término resonante es demasiado grande (K_r ≳ 3.85)');
      sim.set('S', stable ? EM.sci(ct.mag(S, p.w0), 3) + (Kr > 0 && Math.abs(p.w0 - wc) < 0.03 ? ' (el controlador contiene un modelo de la entrada: S(jω₀) = 0)' : '') : '—');
    });
  });

  /* 6.4 El lazo es tan exacto como su sensor */
  EM.defineSim('sensor', function (sim) {
    const cv = sim.canvas({ aspect: 2.1 });
    sim.slider('K', { label: 'Ganancia de lazo K', min: 1, max: 200, step: 1, value: 50, log: true, fmt: (v) => v.toFixed(0) });
    sim.slider('dS', { label: 'Error de ganancia del sensor', min: -10, max: 10, step: 0.5, value: 5, unit: '%', fmt: (v) => (v > 0 ? '+' : '') + v.toFixed(1) });
    sim.out('y', 'Valor final de la salida para r = 1 (planta K/(s+1), sensor H = 1 + δ)', { hl: true });
    sim.out('er', 'Error de la salida frente a la referencia · del sensor');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, H = 1 + p.dS / 100, Ks = ct.logspace(0, 2.4, 100);
      EM.draw.clear(cv);
      const yss = (K) => K / (1 + K * H);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 1, xmax: 250, xlog: true, ymin: 0.5, ymax: 1.15, xlabel: 'ganancia de lazo K', ylabel: 'salida final y/r', ml: 54 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      pl.hline(1 / H, { color: '--c4', dash: [6, 4], width: 1.4, label: '1/H = ' + EM.fix(1 / H, 4), labelRight: true });
      pl.xy(Ks, Ks.map(yss), { color: '--c1', width: 2.6 });
      pl.dot(p.K, yss(p.K), { color: '--c2', r: 5 });
      sim.set('y', EM.fix(yss(p.K), 4) + ' (con un sensor perfecto: ' + EM.fix(p.K / (1 + p.K), 4) + ')');
      sim.set('er', EM.fix(100 * (1 - yss(p.K)), 2) + ' % · ' + EM.fix(p.dS, 1) + ' %');
    });
  });
})();
