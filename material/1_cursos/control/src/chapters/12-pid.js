/* Capítulo 12 — El controlador PID */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd, pid = EM.pid;
  const hash = (i, seed) => { const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  const G3 = ct.tf([1], [1, 3, 3, 1]);

  /* 12.1 Efecto de cada acción */
  EM.defineSim('pid-efectos', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.slider('Kp', { label: 'Ganancia proporcional K_p', min: 0.2, max: 6, step: 0.05, value: 1.5, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('Ti', { label: 'Tiempo integral T_i (∞ = sin integral)', min: 0.5, max: 41, step: 0.1, value: 3, log: true, unit: 's', fmt: (v) => (v > 40 ? '∞' : v.toFixed(1)) });
    sim.slider('Td', { label: 'Tiempo derivativo T_d', min: 0, max: 3, step: 0.05, value: 0, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.out('r', 'Seguimiento: sobreimpulso · asentamiento (2 %) · IAE', { hl: true });
    sim.out('d', 'Perturbación a la entrada (d = −0.4 en t = 30 s): desviación máxima · IAE');
    sim.out('u', 'Variación total de la señal de control (esfuerzo)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, Ti = p.Ti > 40 ? Infinity : p.Ti, Td = p.Td;
      const r = pid.simulate({ G: G3, h: 0.01, T: 60, r: (t) => (t < 30 ? 1 : 1), du: (t) => (t < 30 ? 0 : -0.4), ctrl: { Kp: p.Kp, Ti, Td, N: 10, b: 1, c: 0, aw: 'back' } });
      EM.draw.clear(cv);
      const h1 = cv.h * 0.64;
      const stable = r.y.every((v) => Math.abs(v) < 20);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: 60, ymin: Math.min(0.2, ...r.y) - 0.05, ymax: Math.min(Math.max(1.4, ...r.y) + 0.05, 5), ylabel: 'salida y(t)', ml: 50, mb: 8, mt: 10 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 }); pl.vline(30, { color: '--c4', label: 'perturbación', labelY: 14 });
      pl.xy(r.t, r.y, { color: '--c1', width: 2.6 });
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: 60, ymin: Math.max(-3, Math.min(0, ...r.u) - 0.2), ymax: Math.min(8, Math.max(2, ...r.u) + 0.2), xlabel: 't (s)', ylabel: 'u(t)', ml: 50, mt: 6 });
      pu.frame(); pu.xy(r.t, r.u, { color: '--c2', width: 2 });
      const k30 = 3000, ys = r.t.slice(0, k30), seg = { t: r.t.slice(0, k30), y: r.y.slice(0, k30), e: r.e.slice(0, k30) };
      const si = ct.stepInfo(seg.t, seg.y, 1), iaeR = seg.e.reduce((s, e) => s + Math.abs(e) * 0.01, 0);
      const dev = Math.max(...r.y.slice(k30).map((v) => Math.abs(1 - v))), iaeD = r.e.slice(k30).reduce((s, e) => s + Math.abs(e) * 0.01, 0);
      sim.set('r', stable ? EM.fix(si.overshoot, 1) + ' % · ' + (isFinite(si.settling) ? EM.fix(si.settling, 1) + ' s' : '> 30 s') + ' · ' + EM.fix(iaeR, 2) : 'inestable');
      sim.set('d', stable ? EM.fix(dev, 3) + ' · ' + EM.fix(iaeD, 2) : '—');
      sim.set('u', stable ? EM.fix(pid.indices(r).tv, 1) : '—');
    });
  });

  /* 12.2 Saturación y windup */
  EM.defineSim('windup', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.slider('umax', { label: 'Límite del actuador |u| ≤', min: 0.5, max: 3, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.slider('Ti', { label: 'Tiempo integral T_i', min: 1, max: 12, step: 0.1, value: 2, unit: 's', fmt: (v) => v.toFixed(1) });
    sim.out('o', 'Sobreimpulso (planta 2/(s+1)², K_p = 2, escalón a 1.5 y regreso a 0.3 en t = 40 s)', { hl: true });
    sim.out('t', 'Pico máximo de la salida con y sin antiwindup (referencia 1.5)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, G = ct.tf([2], [1, 2, 1]), rf = (t) => (t < 40 ? 1.5 : 0.3);
      const mk = (aw) => pid.simulate({ G, h: 0.01, T: 80, r: rf, ctrl: { Kp: 2, Ti: p.Ti, Td: 0, umin: -p.umax, umax: p.umax, aw } });
      const a = mk('none'), b = mk('back'), c = mk('clamp');
      EM.draw.clear(cv);
      const h1 = cv.h * 0.62;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: 80, ymin: 0, ymax: 2.6, ylabel: 'salida y', ml: 46, mb: 8, mt: 10 });
      pl.frame(); pl.xy(a.t, a.r, { color: '--ink-3', width: 1.2, dash: [5, 4] });
      pl.xy(a.t, a.y, { color: '--c2', width: 2.4 }); pl.xy(b.t, b.y, { color: '--c1', width: 2.6 }); pl.xy(c.t, c.y, { color: '--c3', width: 2, dash: [7, 4] });
      pl.legend([{ label: 'sin antiwindup', color: '--c2' }, { label: 'retrocálculo', color: '--c1' }, { label: 'recorte (clamping)', color: '--c3', dash: [7, 4] }], 'tr');
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: 80, ymin: -p.umax * 1.3, ymax: p.umax * 1.5, xlabel: 't (s)', ylabel: 'u (saturada)', ml: 46, mt: 6 });
      pu.frame(); pu.xy(a.t, a.u, { color: '--c2', width: 2 }); pu.xy(b.t, b.u, { color: '--c1', width: 2 });
      const os = (r) => Math.max(0, Math.max(...r.y.slice(0, 4000)) - 1.5) / 1.5 * 100;
      sim.set('o', EM.fix(os(a), 1) + ' % frente a ' + EM.fix(os(b), 1) + ' % (retrocálculo) y ' + EM.fix(os(c), 1) + ' % (recorte)');
      const pk = (r) => Math.max(...r.y.slice(0, 4000));
      sim.set('t', EM.fix(pk(a), 2) + ' frente a ' + EM.fix(pk(b), 2) + ' (retrocálculo) y ' + EM.fix(pk(c), 2) + ' (recorte)');
    });
  });

  /* 12.3 Ruido y filtro de la derivada */
  EM.defineSim('ruido-deriv', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.slider('sg', { label: 'Ruido del sensor (desviación)', min: 0, max: 0.05, step: 0.001, value: 0.01, fmt: (v) => v.toFixed(3) });
    sim.slider('Td', { label: 'Tiempo derivativo T_d', min: 0.2, max: 3, step: 0.05, value: 1, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.slider('N', { label: 'Filtro de la derivada N (polo en N/T_d)', min: 2, max: 100, step: 1, value: 10, log: true, fmt: (v) => v.toFixed(0) });
    sim.out('u', 'Desviación típica de la señal de control (por el ruido) · ganancia de alta frecuencia K_p(1 + N)', { hl: true });
    sim.out('y', 'Desviación típica de la salida');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx;
      const mk = (Td, N) => pid.simulate({ G: G3, h: 0.01, T: 60, r: () => 1, noise: (t, k) => p.sg * hash(k, 3) * 1.7, ctrl: { Kp: 2.5, Ti: 3, Td, N, aw: 'none' } });
      const a = mk(0, 10), b = mk(p.Td, p.N);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.55;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: 60, ymin: 0.4, ymax: 1.6, ylabel: 'salida y', ml: 46, mb: 8, mt: 10 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      pl.xy(a.t, a.y, { color: '--ink-3', width: 1.6, dash: [5, 4] }); pl.xy(b.t, b.y, { color: '--c1', width: 2.2 });
      const hi = Math.max(3, ...b.u.slice(3000).map(Math.abs));
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: 60, ymin: -Math.min(hi, 12), ymax: Math.min(hi, 12) + 2, xlabel: 't (s)', ylabel: 'u(t)', ml: 46, mt: 6 });
      pu.frame(); pu.xy(b.t, b.u, { color: '--c2', width: 1.2 });
      pl.legend([{ label: 'con derivada y filtro elegidos', color: '--c1' }, { label: 'PI (T_d = 0)', color: '--ink-3', dash: [5, 4] }], 'br');
      const sd = (r, f) => { const x = r.slice(3000), m = x.reduce((s, v) => s + v, 0) / x.length; return Math.sqrt(x.reduce((s, v) => s + (v - m) * (v - m), 0) / x.length); };
      sim.set('u', EM.fix(sd(b.u), 3) + ' (PI: ' + EM.fix(sd(a.u), 3) + ') · ' + EM.fix(2.5 * (1 + p.N), 0));
      sim.set('y', EM.fix(sd(b.y), 4) + ' (PI: ' + EM.fix(sd(a.y), 4) + ')');
    });
  });

  /* 12.4 Dos grados de libertad: ponderación del punto de consigna */
  EM.defineSim('dos-gdl', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('b', { label: 'Ponderación proporcional b (u_P = K_p(b r − y))', min: 0, max: 1.5, step: 0.05, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.slider('Kp', { label: 'K_p', min: 0.5, max: 5, step: 0.05, value: 3, fmt: (v) => v.toFixed(2) });
    sim.slider('Ti', { label: 'T_i', min: 1, max: 10, step: 0.1, value: 2.5, unit: 's', fmt: (v) => v.toFixed(1) });
    sim.out('r', 'Seguimiento: sobreimpulso · tiempo de subida (10–90 %) · pico de u', { hl: true });
    sim.out('d', 'Perturbación (d = −0.5 en t = 25 s): desviación máxima — igual para todo b');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx;
      const mk = (b) => pid.simulate({ G: G3, h: 0.01, T: 50, r: () => 1, du: (t) => (t < 25 ? 0 : -0.5), ctrl: { Kp: p.Kp, Ti: p.Ti, Td: 0, b, aw: 'none' } });
      const a = mk(1), c = mk(p.b);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.62;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: 50, ymin: 0, ymax: Math.max(1.5, ...a.y) + 0.05, ylabel: 'salida y', ml: 46, mb: 8, mt: 10 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 }); pl.vline(25, { color: '--c4', label: 'perturbación', labelY: 14 });
      pl.xy(a.t, a.y, { color: '--ink-3', width: 1.8, dash: [6, 4] }); pl.xy(c.t, c.y, { color: '--c1', width: 2.6 });
      pl.legend([{ label: 'b ajustado', color: '--c1' }, { label: 'b = 1 (PID estándar)', color: '--ink-3', dash: [6, 4] }], 'br');
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: 50, ymin: 0, ymax: Math.max(...a.u) * 1.1, xlabel: 't (s)', ylabel: 'u(t)', ml: 46, mt: 6 });
      pu.frame(); pu.xy(a.t, a.u, { color: '--ink-3', width: 1.6, dash: [6, 4] }); pu.xy(c.t, c.u, { color: '--c2', width: 2 });
      const si = ct.stepInfo(c.t.slice(0, 2500), c.y.slice(0, 2500), 1), dev = Math.max(...c.y.slice(2500).map((v) => Math.abs(1 - v)));
      sim.set('r', EM.fix(si.overshoot, 1) + ' % · ' + EM.fix(si.rise, 2) + ' s · ' + EM.fix(Math.max(...c.u.slice(0, 2500)), 2));
      sim.set('d', EM.fix(dev, 3));
    });
  });
})();
