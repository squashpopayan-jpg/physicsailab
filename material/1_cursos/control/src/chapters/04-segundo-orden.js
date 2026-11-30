/* Capítulo 4 — Respuesta transitoria: primer y segundo orden */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd;
  const PI = Math.PI;

  /* 4.1 Sistema de primer orden */
  EM.defineSim('primer-orden', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.seg('inp', { label: 'Entrada', options: [['step', 'Escalón unitario'], ['ramp', 'Rampa unitaria']], value: 'step' });
    sim.slider('tau', { label: 'Constante de tiempo τ', min: 0.1, max: 5, step: 0.05, value: 1, unit: 's', fmt: (v) => v.toFixed(2), log: true });
    sim.slider('K', { label: 'Ganancia estática K', min: 0.5, max: 3, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.out('r', 'Tiempo de subida (10–90 %) = 2.197 τ · asentamiento 2 % = 3.912 τ', { hl: true });
    sim.out('v', 'Valor en t = τ, 2τ, 3τ, 4τ (en % del final)');
    sim.out('e', 'Error frente a K·r(t) en régimen permanente');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, tau = p.tau, K = p.K, tmax = 6 * tau, ramp = p.inp === 'ramp';
      EM.draw.clear(cv);
      const y = (t) => (ramp ? K * (t - tau * (1 - Math.exp(-t / tau))) : K * (1 - Math.exp(-t / tau)));
      const hi = ramp ? K * tmax : K * 1.12;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: tmax, ymin: 0, ymax: hi * 1.05, xlabel: 't (s)', ylabel: ramp ? 'salida y(t)' : 'salida y(t)', ml: 52 });
      pl.frame();
      if (ramp) { pl.fn((t) => K * t, { color: '--ink-3', dash: [6, 4], width: 1.3 }); pl.fn((t) => K * (t - tau), { color: '--c3', dash: [4, 4], width: 1.3 }); }
      else {
        pl.hline(K, { color: '--ink-3', dash: [6, 4], width: 1.2 });
        pl.path([[0, 0], [tau, K]], { color: '--c4', width: 1.8, dash: [5, 4] });
        for (const m of [1, 2, 3, 4]) pl.dot(m * tau, y(m * tau), { color: '--c3', r: 4, label: m + 'τ', dy: 16, dx: 0, align: 'center' });
      }
      pl.fn(y, { color: '--c1', width: 2.8 });
      if (!ramp) pl.legend([{ label: 'tangente en t = 0: llega a K en t = τ', color: '--c4', dash: [5, 4] }, { label: 'respuesta', color: '--c1' }], 'br');
      else pl.legend([{ label: 'K·r(t)', color: '--ink-3', dash: [6, 4] }, { label: 'K·(t − τ): asíntota', color: '--c3', dash: [4, 4] }, { label: 'respuesta', color: '--c1' }], 'tl');
      sim.set('r', EM.fix(2.197 * tau, 3) + ' s · ' + EM.fix(3.912 * tau, 3) + ' s');
      sim.set('v', [1, 2, 3, 4].map((m) => EM.fix(100 * (1 - Math.exp(-m)), 1) + '%').join(' · '));
      sim.set('e', ramp ? 'K·r − y → K τ = ' + EM.fix(K * tau, 3) + ' (la salida se retrasa τ)' : 'cero (la salida alcanza K)');
    });
  });

  /* 4.2 Sistema de segundo orden */
  EM.defineSim('segundo-orden', function (sim) {
    const cv = sim.canvas({ aspect: 2.1 });
    sim.slider('z', { label: 'Razón de amortiguamiento ζ', min: 0.05, max: 2, step: 0.01, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.slider('wn', { label: 'Frecuencia natural ω_n', min: 0.5, max: 6, step: 0.05, value: 2, unit: 'rad/s', fmt: (v) => v.toFixed(2) });
    sim.out('mp', 'Sobreimpulso exp(−πζ/√(1−ζ²)) · tiempo de pico π/(ω_n√(1−ζ²))', { hl: true });
    sim.out('tr', 'Tiempo de subida 10–90 % · asentamiento 2 % (numérico)');
    sim.out('ts', 'Estimaciones: 4/(ζω_n) · polos');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, z = p.z, wn = p.wn;
      EM.draw.clear(cv);
      const tmax = Math.min(60, Math.max(3, z < 1 ? 6 / (z * wn) : 6 * z / wn));
      const t = EM.M.linspace(0, tmax, 900), y = t.map((q) => ct.so.step(z, wn, q)), si = ct.stepInfo(t, y, 1);
      const ymax = Math.max(1.2, 1 + ct.so.overshoot(z) + 0.1);
      const pt = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.62, h: H, xmin: 0, xmax: tmax, ymin: 0, ymax, xlabel: 't (s)', ylabel: 'y(t)', ml: 50 });
      pt.frame(); pt.hline(1.02, { color: '--c3', dash: [4, 4], width: 1 }); pt.hline(0.98, { color: '--c3', dash: [4, 4], width: 1 });
      pt.xy(t, y, { color: '--c1', width: 2.8 });
      if (z < 1) { pt.dot(si.tp, si.peak, { color: '--c2', r: 5, label: EM.fix(si.overshoot, 1) + ' %', dy: -9, dx: 4 }); pt.vline(si.tp, { color: '--c2', dash: [3, 4], width: 1 }); }
      pt.vline(si.settling, { color: '--c3', label: 'ts', dash: [3, 4], width: 1.1 });
      pt.path([[si.t10, 0.1], [si.t90, 0.9]], { color: '--c4', width: 0 });
      pt.dot(si.t10, 0.1, { color: '--c4', r: 3.5 }); pt.dot(si.t90, 0.9, { color: '--c4', r: 3.5 });
      const pp = new EM.Plot(ctx, { x: W * 0.64, y: 0, w: W * 0.36, h: H, xmin: -wn * 1.4 - 0.5, xmax: wn * 0.5, ymin: -wn * 1.2 - 0.5, ymax: wn * 1.2 + 0.5, xlabel: 'Re s', ylabel: 'Im s', ml: 44, mr: 6 });
      cd.splane(pp, { zetas: [0.5, 0.707] });
      const wd = wn * Math.sqrt(Math.max(0, 1 - z * z));
      if (z < 1) { cd.pole(pp, [-z * wn, wd]); cd.pole(pp, [-z * wn, -wd]); pp.path([[0, 0], [-z * wn, wd]], { color: '--c2', width: 1.4, dash: [3, 3] }); }
      else { const s = wn * Math.sqrt(z * z - 1); cd.pole(pp, [-wn * (z - s), 0]); cd.pole(pp, [-wn * (z + s), 0]); }
      sim.set('mp', z < 1 ? EM.fix(ct.so.overshoot(z) * 100, 2) + ' % · ' + EM.fix(ct.so.peakTime(z, wn), 3) + ' s' : 'sin sobreimpulso (ζ ≥ 1)');
      sim.set('tr', EM.fix(si.rise, 3) + ' s · ' + EM.fix(si.settling, 2) + ' s');
      sim.set('ts', EM.fix(4 / (z * wn), 2) + ' s · ' + (z < 1 ? EM.fix(-z * wn, 2) + ' ± ' + EM.fix(wd, 2) + ' j' : 'reales ' + EM.fix(-wn * (z - Math.sqrt(z * z - 1)), 2) + ' y ' + EM.fix(-wn * (z + Math.sqrt(z * z - 1)), 2)));
    });
  });

  /* 4.3 Región de polos admisibles según las especificaciones */
  EM.defineSim('region', function (sim) {
    const cv = sim.canvas({ aspect: 2.1 });
    sim.slider('Mp', { label: 'Sobreimpulso máximo permitido', min: 2, max: 60, step: 1, value: 15, unit: '%', fmt: (v) => v.toFixed(0) });
    sim.slider('ts', { label: 'Tiempo de asentamiento máximo (2 %)', min: 0.5, max: 10, step: 0.1, value: 2, unit: 's', fmt: (v) => v.toFixed(1) });
    sim.slider('tr', { label: 'Tiempo de subida máximo (10–90 %)', min: 0.1, max: 3, step: 0.05, value: 0.6, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.slider('sg', { label: 'Posición del polo: parte real σ', min: -8, max: -0.3, step: 0.05, value: -2.6, fmt: (v) => v.toFixed(2) });
    sim.slider('wd', { label: 'Posición del polo: parte imaginaria ω_d', min: 0, max: 10, step: 0.05, value: 3.5, fmt: (v) => v.toFixed(2) });
    sim.out('lim', 'Condiciones: ζ ≥ · σ ≥ · ω_n ≥ (regla 1.8/t_r)', { hl: true });
    sim.out('act', 'Respuesta del polo elegido: Mp · ts · tr');
    sim.out('ok', 'Veredicto');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h;
      EM.draw.clear(cv);
      const zmin = ct.so.zetaFromMp(p.Mp / 100), smin = 4 / p.ts, wmin = 1.8 / p.tr;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.55, h: H, xmin: -10, xmax: 1, ymin: -10, ymax: 10, xlabel: 'Re s', ylabel: 'Im s', ml: 44, mr: 6 });
      cd.splane(pl, {});
      /* región admisible: σ ≤ −smin, |s| ≥ wmin, ángulo con el eje real ≤ acos(zmin) */
      ctx.save();
      ctx.beginPath(); ctx.rect(pl.ix, pl.iy, pl.iw, pl.ih); ctx.clip();
      ctx.beginPath();
      const slope = zmin / Math.sqrt(1 - zmin * zmin);
      const xb = (yy) => Math.min(-smin, -Math.abs(yy) * slope, -Math.sqrt(Math.max(0, wmin * wmin - yy * yy)));
      ctx.moveTo(pl.X(pl.o.xmin), pl.Y(pl.o.ymax));
      for (let k = 0; k <= 200; k++) { const yy = pl.o.ymax - ((pl.o.ymax - pl.o.ymin) * k) / 200; ctx.lineTo(pl.X(xb(yy)), pl.Y(yy)); }
      ctx.lineTo(pl.X(pl.o.xmin), pl.Y(pl.o.ymin)); ctx.closePath();
      ctx.fillStyle = EM.alpha('--c3', 0.2); ctx.fill();
      ctx.restore();
      pl.vline(-smin, { color: '--c3', dash: [5, 4], label: 'σ ≥ ' + EM.fix(smin, 1) });
      const L = 20;
      for (const sg of [1, -1]) pl.path([[0, 0], [-L * zmin, sg * L * Math.sqrt(1 - zmin * zmin)]], { color: '--c4', width: 1.6, dash: [5, 4] });
      const arc = []; for (let k = 0; k <= 120; k++) { const th = PI / 2 + (PI * k) / 120; arc.push([wmin * Math.cos(th), wmin * Math.sin(th)]); }
      pl.path(arc, { color: '--c5', width: 1.6, dash: [5, 4] });
      cd.pole(pl, [p.sg, p.wd]); if (p.wd > 0.02) cd.pole(pl, [p.sg, -p.wd]);
      /* respuesta */
      const sg = p.sg, wd = p.wd, w2 = sg * sg + wd * wd, wn = Math.sqrt(w2), z = -sg / wn;
      const tmax = Math.max(p.ts * 1.6, 3), t = EM.M.linspace(0, tmax, 600), y = t.map((q) => ct.so.step(z, wn, q)), si = ct.stepInfo(t, y, 1);
      const pt = new EM.Plot(ctx, { x: W * 0.57, y: 0, w: W * 0.43, h: H, xmin: 0, xmax: tmax, ymin: 0, ymax: Math.max(1.3, 1 + ct.so.overshoot(z) + 0.1), xlabel: 't (s)', ylabel: 'y(t)', ml: 44, mr: 6 });
      pt.frame(); pt.hline(1 + p.Mp / 100, { color: '--c4', dash: [4, 4], width: 1.2 }); pt.hline(0.98, { color: '--ink-3', dash: [3, 4], width: 1 }); pt.hline(1.02, { color: '--ink-3', dash: [3, 4], width: 1 });
      pt.vline(p.ts, { color: '--c3', dash: [4, 4], width: 1.2 }); pt.vline(p.tr, { color: '--c5', dash: [4, 4], width: 1.2 });
      pt.xy(t, y, { color: '--c1', width: 2.6 });
      const ok = si.overshoot <= p.Mp + 1e-9 && si.settling <= p.ts && si.rise <= p.tr;
      sim.set('lim', EM.fix(zmin, 3) + ' · ' + EM.fix(smin, 2) + ' · ' + EM.fix(wmin, 2) + ' rad/s');
      sim.set('act', EM.fix(si.overshoot, 1) + ' % · ' + EM.fix(si.settling, 2) + ' s · ' + EM.fix(si.rise, 2) + ' s');
      sim.set('ok', ok ? 'cumple las tres especificaciones' : 'no cumple: ' + [si.overshoot > p.Mp ? 'sobreimpulso' : '', si.settling > p.ts ? 'asentamiento' : '', si.rise > p.tr ? 'subida' : ''].filter(Boolean).join(', '));
    });
  });

  /* 4.4 Efecto de un cero */
  EM.defineSim('ceros', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.seg('side', { label: 'Posición del cero', options: [['L', 'Semiplano izquierdo (s = −z)'], ['R', 'Semiplano derecho (s = +z)']], value: 'L' });
    sim.slider('z', { label: 'Distancia del cero al origen z', min: 0.3, max: 20, step: 0.05, value: 2, log: true, fmt: (v) => v.toFixed(2) });
    sim.out('mp', 'Sobreimpulso · tiempo de pico (para ζ = 0.5, ω_n = 1: 16.3 % · 3.63 s sin cero)', { hl: true });
    sim.out('un', 'Hundimiento inicial (subimpulso)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, z = p.z, sg = p.side === 'L' ? 1 : -1;
      const G = ct.tf([sg / z, 1], [1, 1, 1]), G0 = ct.tf([1], [1, 1, 1]);
      EM.draw.clear(cv);
      const r = ss.stepTF(G, 14, 1200), r0 = ss.stepTF(G0, 14, 1200), si = ct.stepInfo(r.t, r.y, 1);
      const lo = Math.min(0, ...r.y) - 0.05, hi = Math.max(1.3, ...r.y) + 0.05;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: 14, ymin: lo, ymax: hi, xlabel: 't (s)', ylabel: 'y(t)', ml: 50 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      pl.xy(r0.t, r0.y, { color: '--ink-3', width: 1.8, dash: [6, 4] }); pl.xy(r.t, r.y, { color: '--c1', width: 2.8 });
      pl.legend([{ label: 'sin cero', color: '--ink-3', dash: [6, 4] }, { label: 'con el cero', color: '--c1' }], 'br');
      const mn = Math.min(...r.y);
      sim.set('mp', EM.fix(si.overshoot, 1) + ' % · ' + EM.fix(si.tp, 2) + ' s');
      sim.set('un', mn < -1e-4 ? EM.fix(-mn * 100, 1) + ' % (en t = ' + EM.fix(r.t[r.y.indexOf(mn)], 2) + ' s): fase no mínima' : 'ninguno');
    });
  });

  /* 4.5 Polos dominantes */
  EM.defineSim('dominantes', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('ratio', { label: 'Razón entre el polo extra y la parte real del par: p/(ζω_n)', min: 0.8, max: 40, step: 0.1, value: 6, log: true, fmt: (v) => v.toFixed(1) });
    sim.out('mp', 'Sobreimpulso: tercer orden · segundo orden', { hl: true });
    sim.out('ts', 'Asentamiento (2 %): tercer orden · segundo orden');
    sim.out('er', 'Máxima diferencia entre ambas respuestas');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, z = 0.5, wn = 1, pp = p.ratio * z * wn;
      const G3 = ct.tf([pp], poly.mul([1, pp], [1, 1, 1])), G2 = ct.tf([1], [1, 1, 1]);
      EM.draw.clear(cv);
      const tmax = 18, r3 = ss.stepTF(G3, tmax, 1200), r2 = ss.stepTF(G2, tmax, 1200), s3 = ct.stepInfo(r3.t, r3.y, 1), s2 = ct.stepInfo(r2.t, r2.y, 1);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w * 0.66, h: cv.h, xmin: 0, xmax: tmax, ymin: 0, ymax: 1.3, xlabel: 't (s)', ylabel: 'y(t)', ml: 50 });
      pl.frame(); pl.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      pl.xy(r2.t, r2.y, { color: '--c2', width: 2.2, dash: [7, 4] }); pl.xy(r3.t, r3.y, { color: '--c1', width: 2.8 });
      pl.legend([{ label: 'tercer orden con el polo extra', color: '--c1' }, { label: 'segundo orden (par dominante)', color: '--c2', dash: [7, 4] }], 'br');
      const pz = new EM.Plot(ctx, { x: cv.w * 0.68, y: 0, w: cv.w * 0.32, h: cv.h, xmin: -Math.max(pp * 1.15, 2), xmax: 0.6, ymin: -1.5, ymax: 1.5, xlabel: 'Re s', ylabel: 'Im s', ml: 40, mr: 6 });
      cd.splane(pz, {}); cd.pole(pz, [-0.5, Math.sqrt(0.75)]); cd.pole(pz, [-0.5, -Math.sqrt(0.75)]); cd.pole(pz, [-pp, 0]);
      sim.set('mp', EM.fix(s3.overshoot, 1) + ' % · ' + EM.fix(s2.overshoot, 1) + ' %');
      sim.set('ts', EM.fix(s3.settling, 2) + ' s · ' + EM.fix(s2.settling, 2) + ' s');
      sim.set('er', EM.fix(Math.max(...r3.y.map((v, i) => Math.abs(v - r2.y[i]))), 3) + ' (en unidades de la salida final)');
    });
  });
})();
