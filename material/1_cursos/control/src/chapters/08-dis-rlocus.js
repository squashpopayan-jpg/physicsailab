/* Capítulo 8 — Diseño con el lugar de las raíces */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd;
  const D2R = Math.PI / 180;
  const cstr = (z, d = 2) => EM.fix(z[0], d) + (Math.abs(z[1]) > 1e-9 ? (z[1] > 0 ? ' + ' : ' − ') + EM.fix(Math.abs(z[1]), d) + 'j' : '');
  const ang = (a) => (Math.atan2(a[1], a[0]) * 180) / Math.PI;

  /* Diseño de adelanto para P(s) = 1/(s(s+2)): polo deseado s_d, cero en −z; devuelve el polo p y la ganancia */
  function leadDesign(zeta, wn, zc) {
    const sd = [-zeta * wn, wn * Math.sqrt(1 - zeta * zeta)];
    const angG = -(ang(sd) + ang([sd[0] + 2, sd[1]]));
    const comp = ((((-180 - angG) + 180) % 360) + 360) % 360 - 180;
    const angZ = ang([sd[0] + zc, sd[1]]), angP = angZ - comp;
    if (comp <= 0 || comp >= 180 || angP <= 0 || angP >= 180) return { ok: false, sd, comp };
    const p = sd[1] / Math.tan(angP * D2R) - sd[0];
    if (!(p > 0)) return { ok: false, sd, comp };
    const L1 = ct.tf([1, zc], poly.mul(poly.mul([1, 0], [1, 2]), [1, p]));
    const g = ct.eval(L1, sd), K = 1 / Math.hypot(g[0], g[1]);
    return { ok: true, sd, comp, p, K };
  }

  /* 8.1 Compensador de adelanto por el lugar de las raíces */
  EM.defineSim('lead', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.slider('zd', { label: 'Amortiguamiento deseado ζ', min: 0.3, max: 0.95, step: 0.01, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.slider('wd', { label: 'Frecuencia natural deseada ω_n', min: 2, max: 14, step: 0.1, value: 8, unit: 'rad/s', fmt: (v) => v.toFixed(1) });
    sim.slider('z', { label: 'Cero del compensador en s = −z', min: 0.5, max: 10, step: 0.1, value: 2, fmt: (v) => v.toFixed(1) });
    sim.button('Diseñar con las condiciones de ángulo y módulo', () => {
      const d = leadDesign(sim.p.zd, sim.p.wd, sim.p.z);
      if (d.ok) { sim.ctl.p.set(d.p, true); sim.ctl.K.set(d.K); }
    });
    sim.slider('p', { label: 'Polo del compensador en s = −p', min: 2, max: 40, step: 0.05, value: 8, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('K', { label: 'Ganancia K_c', min: 1, max: 300, step: 0.5, value: 64, log: true, fmt: (v) => v.toFixed(1) });
    sim.out('des', 'Diseño: ángulo faltante · polo p · ganancia K_c', { hl: true });
    sim.out('cl', 'Polos del lazo cerrado');
    sim.out('sp', 'Sobreimpulso · asentamiento (2 %) · K_v · error a la rampa');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h;
      const P = ct.tf([1], [1, 2, 0]), C = (K) => ct.tf([K, K * p.z], [1, p.p]);
      const L1 = ct.tf([1, p.z], poly.mul(poly.mul([1, 0], [1, 2]), [1, p.p]));
      const d = leadDesign(p.zd, p.wd, p.z);
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.6, h: H, xmin: -14, xmax: 2.5, ymin: -11, ymax: 11, xlabel: 'Re s', ylabel: 'Im s', ml: 44, mr: 6 });
      cd.splane(pl, { zetas: [p.zd] });
      const loc = ct.rlocus(L1, { Kmax: 500, extent: 4 });
      const cols = ['--c1', '--c3', '--c4', '--c5'];
      loc.br.forEach((b, i) => pl.xy(b.map((q) => q[0]), b.map((q) => q[1]), { color: cols[i % 4], width: 2 }));
      const sd = [-p.zd * p.wd, p.wd * Math.sqrt(1 - p.zd * p.zd)];
      pl.dot(sd[0], sd[1], { color: '--c3', r: 6, label: 'deseado', dy: -10, dx: 8 }); pl.dot(sd[0], -sd[1], { color: '--c3', r: 6 });
      cd.zero(pl, [-p.z, 0]); for (const q of [[0, 0], [-2, 0], [-p.p, 0]]) cd.pole(pl, q, { color: '--ink-2' });
      const L = ct.series(C(p.K), P), T = ct.feedback(L), rts = ct.poles(T);
      for (const r of rts) cd.pole(pl, r, { color: '--c2', r: 7, lw: 2.8 });
      const stable = rts.every((r) => r[0] < -1e-9);
      const tf = stable ? Math.min(30, Math.max(1.5, 6 / Math.min(...rts.map((r) => -r[0])))) : 3;
      const st = ss.stepTF(T, tf, 800), si = ct.stepInfo(st.t, st.y, 1);
      const pt = new EM.Plot(ctx, { x: W * 0.62, y: 0, w: W * 0.38, h: H, xmin: 0, xmax: tf, ymin: 0, ymax: Math.max(1.4, Math.min(3, ...[Math.max(...st.y) * 1.05])), xlabel: 't (s)', ylabel: 'respuesta al escalón', ml: 46, mr: 6 });
      pt.frame(); pt.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      /* referencia: ganancia pura con el mismo amortiguamiento */
      const K0 = Math.pow(1 / (2 * p.zd), 2) * 4 / 1;
      const T0 = ct.feedback(ct.tf([K0], [1, 2, 0])), s0 = ss.stepTF(T0, tf, 800);
      pt.xy(s0.t, s0.y, { color: '--ink-3', width: 1.6, dash: [6, 4] });
      pt.xy(st.t, st.y, { color: '--c1', width: 2.6 });
      pt.legend([{ label: 'con compensador', color: '--c1' }, { label: 'solo ganancia (mismo ζ)', color: '--ink-3', dash: [6, 4] }], 'br');
      const Kv = (p.K * p.z) / (2 * p.p);
      sim.set('des', d.ok ? EM.fix(d.comp, 1) + '° · p = ' + EM.fix(d.p, 2) + ' · K_c = ' + EM.fix(d.K, 2) : 'sin solución con un solo adelanto: mueva z o relaje ζ, ω_n');
      sim.set('cl', rts.map((r) => cstr(r)).join(' ; '));
      sim.set('sp', stable ? EM.fix(si.overshoot, 1) + ' % · ' + (isFinite(si.settling) ? EM.fix(si.settling, 2) + ' s' : '—') + ' · ' + EM.fix(Kv, 2) + ' · ' + EM.fix(1 / Kv, 3) : 'inestable');
    });
  });

  /* 8.2 Compensador de atraso: mejora el error sin cambiar el transitorio */
  EM.defineSim('lag', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.slider('z', { label: 'Cero del atraso en s = −z (polo en −z/β)', min: 0.03, max: 0.6, step: 0.01, value: 0.1, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('beta', { label: 'Razón β = z/p (aumento de K_v)', min: 1, max: 40, step: 0.5, value: 10, fmt: (v) => v.toFixed(1) });
    sim.out('kv', 'K_v sin atraso → con atraso · error a la rampa', { hl: true });
    sim.out('cl', 'Polos del lazo cerrado (par dominante · polo lento)');
    sim.out('sp', 'Sobreimpulso · asentamiento (2 %): sin atraso → con atraso');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, P = ct.tf([4], [1, 2, 0]), C = ct.tf([1, p.z], [1, p.z / p.beta]);
      const L = ct.series(C, P), T = ct.feedback(L), T0 = ct.feedback(P), rts = ct.poles(T);
      EM.draw.clear(cv);
      const tf = 40, st = ss.stepTF(T, tf, 1500), s0 = ss.stepTF(T0, tf, 1500);
      const pt = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.5, h: H, xmin: 0, xmax: tf, ymin: 0, ymax: 1.4, xlabel: 't (s)', ylabel: 'respuesta al escalón', ml: 48, mr: 6 });
      pt.frame(); pt.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      pt.xy(s0.t, s0.y, { color: '--ink-3', width: 1.8, dash: [6, 4] }); pt.xy(st.t, st.y, { color: '--c1', width: 2.6 });
      pt.legend([{ label: 'con atraso', color: '--c1' }, { label: 'sin atraso', color: '--ink-3', dash: [6, 4] }], 'br');
      const S1 = ct.sens(L), S0 = ct.sens(P);
      const e1 = ss.lsimTF(S1, (t) => t, tf, 8001), e0 = ss.lsimTF(S0, (t) => t, tf, 8001);
      const em = Math.max(...e0.y) * 1.1;
      const pe = new EM.Plot(ctx, { x: W * 0.52, y: 0, w: W * 0.48, h: H, xmin: 0, xmax: tf, ymin: 0, ymax: Math.max(em, 0.3), xlabel: 't (s)', ylabel: 'error a la rampa e(t)', ml: 48, mr: 6 });
      pe.frame(); pe.xy(e0.t, e0.y, { color: '--ink-3', width: 1.8, dash: [6, 4] }); pe.xy(e1.t, e1.y, { color: '--c2', width: 2.6 });
      const si = ct.stepInfo(st.t, st.y, 1), s00 = ct.stepInfo(s0.t, s0.y, 1), Kv0 = 2, Kv1 = 2 * p.beta;
      const dom = rts.filter((r) => r[1] > 1e-6).sort((a, b) => b[0] - a[0])[0], slow = rts.filter((r) => Math.abs(r[1]) < 1e-6).sort((a, b) => b[0] - a[0])[0];
      sim.set('kv', EM.fix(Kv0, 1) + ' → ' + EM.fix(Kv1, 1) + ' · ' + EM.fix(1 / Kv0, 3) + ' → ' + EM.fix(1 / Kv1, 3));
      sim.set('cl', (dom ? cstr(dom, 3) : '—') + ' ; ' + (slow ? EM.fix(slow[0], 3) : '—'));
      sim.set('sp', EM.fix(s00.overshoot, 1) + ' % · ' + EM.fix(s00.settling, 1) + ' s → ' + EM.fix(si.overshoot, 1) + ' % · ' + (isFinite(si.settling) ? EM.fix(si.settling, 1) : '> 40') + ' s');
    });
  });
})();
