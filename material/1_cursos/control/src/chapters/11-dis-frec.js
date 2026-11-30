/* Capítulo 11 — Diseño en frecuencia: adelanto, atraso y formación del lazo */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd;
  const D = Math.PI / 180;

  /* Panel Bode + panel temporal comunes a las dos simulaciones */
  function draw(sim, cv, items, m, st1, st2, labels, tf) {
    const ctx = cv.ctx, W = cv.w, H = cv.h;
    EM.draw.clear(cv);
    ctx.save();
    cd.bode({ ctx, w: W * 0.62, h: H }, items, { wmin: 0.01, wmax: 200, dbmin: -80, dbmax: 60, phmin: -270, phmax: 0, margins: m });
    ctx.restore();
    ctx.save(); ctx.translate(W * 0.64, 0);
    const mx = Math.min(2.2, Math.max(1.3, ...st1.y, ...st2.y) * 1.05);
    const pt = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.36, h: H, xmin: 0, xmax: tf, ymin: 0, ymax: mx, xlabel: 't (s)', ylabel: 'respuesta al escalón', ml: 46, mr: 6 });
    pt.frame(); pt.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
    pt.xy(st1.t, st1.y.map((v) => Math.min(v, 3)), { color: '--ink-3', width: 1.8, dash: [6, 4] }); pt.xy(st2.t, st2.y, { color: '--c1', width: 2.6 });
    pt.legend(labels, 'br');
    ctx.restore();
  }

  /* 11.1 Compensador de adelanto en el dominio de la frecuencia: P = 1/(s(s+1)) */
  EM.defineSim('adelanto-bode', function (sim) {
    const cv = sim.canvas({ aspect: 1.75 });
    const P = ct.tf([1], [1, 1, 0]);
    sim.slider('Kv', { label: 'Constante de velocidad exigida K_v (= K)', min: 5, max: 60, step: 0.5, value: 20, fmt: (v) => v.toFixed(1) });
    sim.slider('pm', { label: 'Margen de fase deseado', min: 30, max: 75, step: 1, value: 50, unit: '°', fmt: (v) => v.toFixed(0) });
    sim.button('Diseñar el adelanto (con 5° de holgura)', () => {
      const K = sim.p.Kv, L0 = ct.series(ct.tf([K], [1]), P), m0 = ct.margins(L0, [1e-2, 1e3]);
      const phi = Math.min(70, sim.p.pm - m0.pm + 5), s = Math.sin(phi * D), alpha = (1 - s) / (1 + s);
      let lo = 1e-3, hi = 1e3; for (let i = 0; i < 200; i++) { const mid = Math.sqrt(lo * hi); if (ct.mag(L0, mid) > Math.sqrt(alpha)) lo = mid; else hi = mid; }
      const wm = Math.sqrt(lo * hi);
      sim.ctl.z.set(wm * Math.sqrt(alpha), true); sim.ctl.p.set(wm / Math.sqrt(alpha));
    });
    sim.slider('z', { label: 'Cero del adelanto z', min: 0.3, max: 40, step: 0.05, value: 2.96, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('p', { label: 'Polo del adelanto p', min: 1, max: 200, step: 0.05, value: 15.1, log: true, fmt: (v) => v.toFixed(2) });
    sim.out('al', 'α = z/p · adelanto máximo φ_máx · ω_m = √(zp)', { hl: true });
    sim.out('m0', 'Sin compensar (solo K): margen de fase · cruce · sobreimpulso');
    sim.out('m1', 'Con adelanto: margen de fase · cruce · margen de ganancia');
    sim.out('sp', 'Con adelanto: sobreimpulso · tiempo de subida · asentamiento');
    sim.onDraw(() => {
      const p = sim.p, K = p.Kv, ws = ct.logspace(-2, 2.3, 400);
      const L0 = ct.series(ct.tf([K], [1]), P), C = ct.tf([K / p.z, K], [1 / p.p, 1]), L1 = ct.series(C, P);
      const b0 = ct.bode(L0, ws), b1 = ct.bode(L1, ws), m = ct.margins(L1, [1e-2, 1e3]), m0 = ct.margins(L0, [1e-2, 1e3]);
      const T0 = ct.feedback(L0), T1 = ct.feedback(L1), tf = 4, s0 = ss.stepTF(T0, tf, 600), s1 = ss.stepTF(T1, tf, 600);
      draw(sim, cv, [{ w: ws, db: b0.db, ph: b0.ph, color: '--ink-3', dash: [6, 4], width: 1.8 }, { w: ws, db: b1.db, ph: b1.ph, color: '--c1', width: 2.6 }], m, s0, s1, [{ label: 'con adelanto', color: '--c1' }, { label: 'solo ganancia', color: '--ink-3', dash: [6, 4] }], tf);
      const si = ct.stepInfo(s1.t, s1.y, 1), alpha = p.z / p.p, phi = Math.asin((1 - alpha) / (1 + alpha)) / D;
      sim.set('al', EM.fix(alpha, 3) + ' · ' + EM.fix(phi, 1) + '° · ' + EM.fix(Math.sqrt(p.z * p.p), 2) + ' rad/s');
      sim.set('m0', EM.fix(m0.pm, 1) + '° · ' + EM.fix(m0.wgc, 2) + ' rad/s · ' + EM.fix(ct.stepInfo(s0.t, s0.y, 1).overshoot, 0) + ' %');
      sim.set('m1', EM.fix(m.pm, 1) + '° · ' + EM.fix(m.wgc, 2) + ' rad/s · ' + (isFinite(m.gmdb) ? EM.fix(m.gmdb, 1) + ' dB' : '∞'));
      sim.set('sp', EM.fix(si.overshoot, 1) + ' % · ' + EM.fix(si.rise, 3) + ' s · ' + EM.fix(si.settling, 2) + ' s');
    });
  });

  /* 11.2 Compensador de atraso: P = 1/((s+1)(s+2)(s+4)) */
  EM.defineSim('atraso-bode', function (sim) {
    const cv = sim.canvas({ aspect: 1.75 });
    const P = ct.tf([1], poly.mul(poly.mul([1, 1], [1, 2]), [1, 4]));
    sim.slider('ess', { label: 'Error estático permitido al escalón', min: 1, max: 20, step: 0.5, value: 5, unit: '%', fmt: (v) => v.toFixed(1) });
    sim.slider('pm', { label: 'Margen de fase deseado', min: 30, max: 70, step: 1, value: 50, unit: '°', fmt: (v) => v.toFixed(0) });
    sim.button('Diseñar el atraso (cero una década bajo el cruce)', () => {
      const Kn = 8 * (100 / sim.p.ess - 1), phf = ct.phaseFn(P);
      let lo = 1e-3, hi = 1e2; for (let i = 0; i < 100; i++) { const mid = Math.sqrt(lo * hi); if (phf(mid) > -180 + sim.p.pm + 5) lo = mid; else hi = mid; }
      const wc = Math.sqrt(lo * hi), K1 = 1 / ct.mag(P, wc), beta = Kn / K1;
      sim.ctl.beta.set(Math.max(1, Math.min(60, beta)), true); sim.ctl.z.set(wc / 10);
    });
    sim.slider('z', { label: 'Cero del atraso z', min: 0.02, max: 3, step: 0.005, value: 0.175, log: true, fmt: (v) => v.toFixed(3) });
    sim.slider('beta', { label: 'Razón β = z/p', min: 1, max: 60, step: 0.1, value: 6.5, fmt: (v) => v.toFixed(1) });
    sim.out('k', 'Ganancia a escala K₁ para el PM · ganancia necesaria K = 8(1/e − 1)', { hl: true });
    sim.out('m', 'Con atraso: margen de fase · margen de ganancia · error al escalón');
    sim.out('sp', 'Sobreimpulso · asentamiento (2 %) · sin atraso con K₁: error · sobreimpulso');
    sim.onDraw(() => {
      const p = sim.p, ws = ct.logspace(-2, 2.3, 400), Kn = 8 * (100 / p.ess - 1), phf = ct.phaseFn(P);
      let lo = 1e-3, hi = 1e2; for (let i = 0; i < 100; i++) { const mid = Math.sqrt(lo * hi); if (phf(mid) > -180 + p.pm + 5) lo = mid; else hi = mid; }
      const wc = Math.sqrt(lo * hi), K1 = 1 / ct.mag(P, wc);
      const C = ct.tf([Kn / p.z, Kn], [p.beta / p.z, 1]), L1 = ct.series(C, P), L0 = ct.series(ct.tf([K1], [1]), P);
      const b0 = ct.bode(L0, ws), b1 = ct.bode(L1, ws), m = ct.margins(L1, [1e-3, 1e3]), T1 = ct.feedback(L1), T0 = ct.feedback(L0), tf = 40;
      const s0 = ss.stepTF(T0, tf, 900), s1 = ss.stepTF(T1, tf, 900), stable = ct.poles(T1).every((q) => q[0] < -1e-9);
      draw(sim, cv, [{ w: ws, db: b0.db, ph: b0.ph, color: '--ink-3', dash: [6, 4], width: 1.8 }, { w: ws, db: b1.db, ph: b1.ph, color: '--c1', width: 2.6 }], m, s0, s1, [{ label: 'con atraso (K necesaria)', color: '--c1' }, { label: 'solo ganancia K₁', color: '--ink-3', dash: [6, 4] }], tf);
      const si = ct.stepInfo(s1.t, s1.y, ct.dcgain(T1)), sg = ct.stepInfo(s0.t, s0.y, ct.dcgain(T0));
      sim.set('k', EM.fix(K1, 2) + ' (cruce en ' + EM.fix(wc, 2) + ' rad/s) · ' + EM.fix(Kn, 1));
      sim.set('m', stable ? EM.fix(m.pm, 1) + '° · ' + (isFinite(m.gmdb) ? EM.fix(m.gmdb, 1) + ' dB' : '∞') + ' · ' + EM.fix(100 * (1 - ct.dcgain(T1)), 2) + ' %' : 'inestable');
      sim.set('sp', stable ? EM.fix(si.overshoot, 1) + ' % · ' + (isFinite(si.settling) ? EM.fix(si.settling, 1) + ' s' : '—') + ' · ' + EM.fix(100 * (1 - ct.dcgain(T0)), 1) + ' % · ' + EM.fix(sg.overshoot, 0) + ' %' : '—');
    });
  });
})();
