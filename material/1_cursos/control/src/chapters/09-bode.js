/* Capítulo 9 — Respuesta en frecuencia y diagramas de Bode */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd;
  const PI = Math.PI, W0 = -2, W1 = 2;

  /* 9.1 Respuesta a una entrada sinusoidal */
  EM.defineSim('senoidal', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.slider('w', { label: 'Frecuencia de la entrada ω', min: 0.1, max: 5, step: 0.02, value: 0.8, log: true, unit: 'rad/s', fmt: (v) => v.toFixed(2) });
    sim.slider('z', { label: 'Amortiguamiento de la planta ζ (ω_n = 1)', min: 0.05, max: 1.5, step: 0.01, value: 0.25, fmt: (v) => v.toFixed(2) });
    sim.out('g', 'Ganancia |G(jω)| · en decibelios', { hl: true });
    sim.out('f', 'Fase ∠G(jω) · retraso temporal');
    let t = 0;
    sim.animate((dt) => { t += dt; });
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, G = ct.tf([1], [1, 2 * p.z, 1]);
      const g = ct.mag(G, p.w), ph = ct.phaseFn(G)(p.w), phr = (ph * PI) / 180, per = (2 * PI) / p.w;
      EM.draw.clear(cv);
      const ws = ct.logspace(-1.3, 0.8, 200), bd = ct.bode(G, ws);
      const tw = Math.min(per * 3, 40), t0 = t % per;
      const pt = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.58, h: H, xmin: 0, xmax: tw, ymin: -Math.max(1.2, g * 1.15), ymax: Math.max(1.2, g * 1.15), xlabel: 't (s)', ylabel: 'u (gris) e y (azul)', ml: 50, mr: 6 });
      pt.frame();
      const tc = EM.M.linspace(0, tw, 600);
      pt.xy(tc, tc.map((q) => Math.sin(p.w * (q + t0))), { color: '--ink-3', width: 1.8, dash: [5, 3] });
      pt.xy(tc, tc.map((q) => g * Math.sin(p.w * (q + t0) + phr)), { color: '--c1', width: 2.6 });
      const m = new EM.Plot(ctx, { x: W * 0.6, y: 0, w: W * 0.4, h: H * 0.5, xmin: ws[0], xmax: ws[ws.length - 1], xlog: true, ymin: -40, ymax: 20, ylabel: 'dB', ml: 40, mr: 6, mb: 4, mt: 8, yticks: [-40, -20, 0, 20] });
      m.frame(); m.xy(ws, bd.db, { color: '--c1', width: 2.2 }); m.dot(p.w, ct.db(g), { color: '--c2', r: 5 });
      const f = new EM.Plot(ctx, { x: W * 0.6, y: H * 0.5, w: W * 0.4, h: H * 0.5, xmin: ws[0], xmax: ws[ws.length - 1], xlog: true, ymin: -190, ymax: 10, ylabel: '°', xlabel: 'ω (rad/s)', ml: 40, mr: 6, mt: 6, yticks: [-180, -90, 0] });
      f.frame(); f.xy(ws, bd.ph, { color: '--c1', width: 2.2 }); f.dot(p.w, ph, { color: '--c2', r: 5 });
      sim.set('g', EM.fix(g, 3) + ' · ' + EM.fix(ct.db(g), 2) + ' dB');
      sim.set('f', EM.fix(ph, 1) + '° · ' + EM.fix((-ph * PI) / 180 / p.w, 3) + ' s de retraso');
    });
  });

  /* 9.2 Factores elementales de Bode: exacto frente a asintótico */
  EM.defineSim('bode-factores', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.seg('f', { label: 'Factor', options: [['int', '1/s'], ['pol', '1/(s/ω_c+1)'], ['cer', '(s/ω_c+1)'], ['par', 'par complejo'], ['ret', 'retardo']], value: 'pol' });
    sim.slider('wc', { label: 'Frecuencia de corte ω_c (o ω_n)', min: 0.2, max: 8, step: 0.05, value: 1, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('z', { label: 'Amortiguamiento ζ (par complejo)', min: 0.05, max: 1.5, step: 0.01, value: 0.2, fmt: (v) => v.toFixed(2) });
    sim.slider('th', { label: 'Retardo θ', min: 0.05, max: 2, step: 0.01, value: 0.4, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.out('as', 'Asíntotas', { hl: true });
    sim.out('er', 'Error de la asíntota en la frecuencia de corte');
    sim.onDraw(() => {
      const p = sim.p, wc = p.wc, ws = ct.logspace(-2, 2, 400);
      let G, asym, note, err;
      if (p.f === 'int') { G = ct.tf([1], [1, 0]); asym = (w) => -20 * Math.log10(w); note = 'pendiente −20 dB/dec que cruza 0 dB en ω = 1; fase constante −90°'; err = 'sin frecuencia de corte'; }
      else if (p.f === 'pol') { G = ct.tf([1], [1 / wc, 1]); asym = (w) => -20 * Math.log10(Math.max(1, w / wc)); note = '0 dB hasta ω_c, luego −20 dB/dec; fase de 0° a −90°, −45° en ω_c'; err = '3.01 dB (la curva real está por debajo) y fase −45°'; }
      else if (p.f === 'cer') { G = ct.tf([1 / wc, 1], [1]); asym = (w) => 20 * Math.log10(Math.max(1, w / wc)); note = '0 dB hasta ω_c, luego +20 dB/dec; fase de 0° a +90°, +45° en ω_c'; err = '3.01 dB (por encima) y fase +45°'; }
      else if (p.f === 'par') { G = ct.tf([1], [1 / (wc * wc), (2 * p.z) / wc, 1]); asym = (w) => -40 * Math.log10(Math.max(1, w / wc)); note = '0 dB hasta ω_n, luego −40 dB/dec; fase de 0° a −180°, −90° en ω_n'; err = (p.z < 0.7071 ? 'pico de resonancia ' + EM.fix(ct.db(ct.so.resPeak(p.z)), 1) + ' dB cerca de ω_r = ' + EM.fix(ct.so.resFreq(p.z, wc), 2) : 'sin pico') + ' · en ω_n el módulo real es 1/(2ζ) = ' + EM.fix(ct.db(1 / (2 * p.z)), 1) + ' dB'; }
      else { G = ct.tf([1], [1], p.th); asym = (w) => 0; note = '0 dB en todas las frecuencias; fase −ωθ (en grados), lineal en ω'; err = 'el retardo no atenúa; su fase crece sin límite'; }
      const bd = ct.bode(G, ws), asy = ws.map(asym);
      EM.draw.clear(cv);
      cd.bode(cv, [{ w: ws, db: asy, ph: bd.ph.map(() => NaN), color: '--ink-3', dash: [6, 4], width: 1.8 }, { w: ws, db: bd.db, ph: bd.ph, color: '--c1', width: 2.6 }], { wmin: 0.01, wmax: 100, dbmin: -60, dbmax: 40, phmin: p.f === 'ret' ? -400 : -200, phmax: p.f === 'cer' ? 100 : 20, legend: [{ label: 'exacto', color: '--c1' }, { label: 'asíntota', color: '--ink-3', dash: [6, 4] }], legendCorner: 'tr' });
      sim.set('as', note); sim.set('er', err);
    });
  });

  /* 9.3 Bode de un sistema compuesto */
  EM.defineSim('bode-compuesto', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    sim.slider('K', { label: 'Ganancia K', min: 0.1, max: 100, step: 0.1, value: 1, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('z', { label: 'Cero en −z', min: 0.2, max: 30, step: 0.05, value: 2, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('p', { label: 'Polo real en −p', min: 0.2, max: 30, step: 0.05, value: 5, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('wn', { label: 'Par complejo: frecuencia ω_n', min: 1, max: 40, step: 0.1, value: 12, log: true, fmt: (v) => v.toFixed(1) });
    sim.slider('zeta', { label: 'Par complejo: ζ', min: 0.05, max: 1, step: 0.01, value: 0.3, fmt: (v) => v.toFixed(2) });
    sim.check('asy', { label: 'Mostrar el diagrama asintótico del módulo', value: true });
    sim.out('G', 'G(s) = K(1 + s/z) / [s(1 + s/p)(s²/ω_n² + 2ζs/ω_n + 1)]', { hl: true });
    sim.out('sl', 'Pendientes asintóticas: ω → 0 · ω → ∞');
    sim.out('mg', 'Cruce de ganancia · margen de fase · margen de ganancia');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, ws = ct.logspace(-2, 2.5, 500);
      const den = poly.mul(poly.mul([1, 0], [1 / p.p, 1]), [1 / (p.wn * p.wn), (2 * p.zeta) / p.wn, 1]);
      const G = ct.tf(poly.scale([1 / p.z, 1], p.K), den);
      const bd = ct.bode(G, ws), m = ct.margins(G, [1e-2, 3e2]);
      EM.draw.clear(cv);
      const asym = (w) => 20 * Math.log10(p.K) - 20 * Math.log10(w) + 20 * Math.log10(Math.max(1, w / p.z)) - 20 * Math.log10(Math.max(1, w / p.p)) - 40 * Math.log10(Math.max(1, w / p.wn));
      const items = [{ w: ws, db: bd.db, ph: bd.ph, color: '--c1', width: 2.6 }];
      if (p.asy) items.push({ w: ws, db: ws.map(asym), ph: ws.map(() => NaN), color: '--ink-3', dash: [6, 4], width: 1.6 });
      cd.bode(cv, items, { wmin: 0.01, wmax: 316, dbmin: -100, dbmax: 60, margins: m });
      sim.set('G', EM.fix(p.K, 2) + '(1 + s/' + EM.fix(p.z, 2) + ') / [s(1 + s/' + EM.fix(p.p, 2) + ')(s²/' + EM.fix(p.wn * p.wn, 1) + ' + ' + EM.fix((2 * p.zeta) / p.wn, 3) + ' s + 1)]');
      sim.set('sl', '−20 dB/dec (un integrador) · −60 dB/dec (−20 − 40 + 20 − 20: integrador, par, cero, polo)');
      sim.set('mg', (isFinite(m.wgc) ? EM.fix(m.wgc, 2) + ' rad/s' : '—') + ' · ' + (isFinite(m.pm) ? EM.fix(m.pm, 1) + '°' : '—') + ' · ' + (isFinite(m.gmdb) && m.gmdb < 300 ? EM.fix(m.gmdb, 1) + ' dB' : '∞'));
    });
  });

  /* 9.4 Fase no mínima */
  EM.defineSim('fase-no-minima', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.slider('a', { label: 'Frecuencia del cero de fase no mínima a', min: 0.3, max: 20, step: 0.05, value: 2, log: true, fmt: (v) => v.toFixed(2) });
    sim.out('t', 'Planta de fase mínima 1/(s+1) frente a (1 − s/a)/((1 + s/a)(s+1))', { hl: true });
    sim.out('m', 'Los módulos son idénticos; diferencia de fase en ω = a');
    sim.out('u', 'Hundimiento inicial del escalón');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, a = p.a, ws = ct.logspace(-2, 2, 300);
      const Gm = ct.tf([1], [1, 1]), Gn = ct.tf(poly.mul([-1 / a, 1], [1]), poly.mul([1 / a, 1], [1, 1]));
      const bm = ct.bode(Gm, ws), bn = ct.bode(Gn, ws);
      EM.draw.clear(cv);
      cd.bode(cv, [{ w: ws, db: bm.db, ph: bm.ph, color: '--c1', width: 2.4 }, { w: ws, db: bn.db, ph: bn.ph, color: '--c2', width: 2.4, dash: [7, 4] }], { wmin: 0.01, wmax: 100, dbmin: -50, dbmax: 10, phmin: -280, phmax: 10, legend: [{ label: 'fase mínima', color: '--c1' }, { label: 'fase no mínima', color: '--c2', dash: [7, 4] }], legendCorner: 'tr' });
      const tf = 8, sn = ss.stepTF(Gn, tf, 800), mn = Math.min(...sn.y);
      const ph = (G, w) => ct.phaseFn(G)(w);
      sim.set('t', 'cero en +' + EM.fix(a, 2) + ' y polo en −' + EM.fix(a, 2) + ' extra (pasa-todo)');
      sim.set('m', EM.fix(ph(Gn, a) - ph(Gm, a), 1) + '° (el pasa-todo resta 2 arctan(ω/a))');
      sim.set('u', mn < -1e-4 ? EM.fix(-mn * 100, 1) + ' % del valor final' : 'ninguno');
    });
  });
})();
