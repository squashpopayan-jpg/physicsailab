/* Capítulo 10 — Criterio de Nyquist y márgenes de estabilidad */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd;
  const PI = Math.PI;

  const PRE = {
    A: { f: (K) => ct.tf([K], poly.mul(poly.mul([1, 1], [1, 2]), [1, 3])), name: 'K/((s+1)(s+2)(s+3))', K: [0.5, 100, 5], note: 'estable en abierto; K crítica = 60' },
    B: { f: (K) => ct.tf([K], [1, 3, 2, 0]), name: 'K/(s(s+1)(s+2))', K: [0.1, 30, 2], note: 'integrador: el contorno se sangra en el origen; K crítica = 6' },
    C: { f: (K) => ct.tf([K], [1, -1]), name: 'K/(s − 1)', K: [0.1, 10, 2], note: 'un polo inestable en abierto (P = 1): estable en cerrado solo si K > 1' },
    D: { f: (K) => ct.tf([K], [1, 1], 0.5), name: 'K e^{−0.5s}/(s + 1)', K: [0.2, 10, 2], note: 'retardo de 0.5 s: la espiral gira sin fin; K crítica = 3.81' },
    E: { f: (K) => ct.tf([K, 2 * K, K], [1, 0, 0, 0]), name: 'K(s+1)²/s³', K: [0.1, 10, 1], note: 'condicionalmente estable: inestable si K < 0.5' }
  };

  /* 10.1 Criterio de Nyquist */
  EM.defineSim('nyquist', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    sim.seg('pre', { label: 'Función de lazo L(s)', options: [['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'E']], value: 'B' });
    sim.slider('K', { label: 'Ganancia K', min: 0.1, max: 100, step: 0.01, value: 2, log: true, fmt: (v) => EM.sci(v, 3) });
    sim.slider('lim', { label: 'Escala del gráfico', min: 0.5, max: 12, step: 0.1, value: 2.5, log: true, fmt: (v) => v.toFixed(1) });
    sim.out('L', 'L(s) y nota', { hl: true });
    sim.out('cnt', 'Encierros horarios de −1 (N) · polos inestables de L (P) · Z = P + N');
    sim.out('ver', 'Veredicto de Nyquist');
    sim.out('chk', 'Verificación con los polos del lazo cerrado');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, P = PRE[p.pre], L = P.f(p.K);
      EM.draw.clear(cv);
      const ws = ct.logspace(-3, 3, 3000), pts = ws.map((w) => ct.fr(L, w));
      cd.nyq(cv, [{ pts, color: '--c1', width: 2.6 }], { lim: p.lim, circle: true, unit: false });
      const r = ct.nyquistCount(L), rts = p.pre === 'D' ? null : ct.poles(ct.feedback(L)), rh = rts ? rts.filter((q) => q[0] > 1e-9).length : null;
      sim.set('L', P.name.replace('K', EM.fix(p.K, 2)) + ' — ' + P.note);
      sim.set('cnt', r.marginal ? 'la curva pasa por −1: marginal' : r.N + ' · ' + r.P + ' · ' + r.Z);
      sim.set('ver', r.marginal ? 'marginalmente estable (polos sobre el eje imaginario)' : r.Z === 0 ? 'ESTABLE en lazo cerrado (Z = 0)' : 'INESTABLE: Z = ' + r.Z + ' polos en el semiplano derecho');
      sim.set('chk', rts ? rh + ' polos del lazo cerrado en el semiplano derecho' + (r.marginal || r.Z === rh ? ' ✓' : ' (en la frontera numérica)') : 'no hay polinomio: el retardo no es racional (se verifica con la simulación)');
    });
  });

  /* 10.2 Márgenes de ganancia, de fase y de retardo */
  EM.defineSim('margenes', function (sim) {
    const cv = sim.canvas({ aspect: 1.75 });
    sim.slider('K', { label: 'Ganancia K de L = K e<sup>−θs</sup>/(s(s+1)(s+2))', min: 0.2, max: 8, step: 0.05, value: 2, fmt: (v) => v.toFixed(2) });
    sim.slider('th', { label: 'Retardo θ', min: 0, max: 1.5, step: 0.02, value: 0, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.out('gm', 'Margen de ganancia · frecuencia de cruce de fase', { hl: true });
    sim.out('pm', 'Margen de fase · frecuencia de cruce de ganancia');
    sim.out('dm', 'Margen de retardo PM/ω_gc (retardo adicional que desestabiliza)');
    sim.out('ms', 'Pico de sensibilidad M_s = máx |S(jω)| (≥ 1/(2 sen(PM/2)))');
    sim.out('sp', 'Respuesta al escalón del lazo cerrado (Padé de orden 5 para el retardo)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h;
      const L = ct.tf([p.K], [1, 3, 2, 0], p.th), ws = ct.logspace(-2, 1.3, 400), bd = ct.bode(L, ws), m = ct.margins(L, [1e-2, 50]);
      EM.draw.clear(cv);
      ctx.save(); ctx.translate(0, 0);
      cd.bode({ ctx, w: W * 0.56, h: H }, [{ w: ws, db: bd.db, ph: bd.ph, color: '--c1', width: 2.6 }], { wmin: 0.01, wmax: 20, dbmin: -80, dbmax: 40, phmin: -360, phmax: 0, margins: m });
      ctx.restore();
      ctx.save(); ctx.translate(W * 0.58, 0);
      const pw = ct.logspace(-2, 1.5, 2000), pts = pw.map((w) => ct.fr(L, w));
      cd.nyq({ ctx, w: W * 0.42, h: H * 0.62 }, [{ pts, color: '--c1', width: 2.4 }], { lim: 2.2, circle: false, unit: true });
      ctx.restore();
      const Lp = ct.series(ct.tf([p.K], [1, 3, 2, 0]), ct.pade(p.th, 5)), T = ct.feedback(Lp), rts = ct.poles(T), stable = rts.every((q) => q[0] < -1e-9);
      const st = ss.stepTF(T, 30, 600), si = ct.stepInfo(st.t, st.y, 1);
      ctx.save(); ctx.translate(W * 0.58, H * 0.64);
      const pt = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.42, h: H * 0.36, xmin: 0, xmax: 30, ymin: 0, ymax: stable ? Math.max(1.5, Math.max(...st.y) * 1.05) : 4, xlabel: 't (s)', ylabel: 'y(t)', ml: 40, mr: 6, mt: 4, mb: 38 });
      pt.frame(); pt.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 }); pt.xy(st.t, st.y.map((v) => Math.min(v, 4)), { color: '--c1', width: 2.2 });
      ctx.restore();
      const Ms = ct.peak((w) => { const l = ct.fr(L, w), n = Math.hypot(1 + l[0], l[1]); return 1 / n; }, 1e-2, 50).v;
      sim.set('gm', isFinite(m.gmdb) ? EM.fix(m.gmdb, 2) + ' dB (×' + EM.fix(m.gm, 2) + ') · ' + EM.fix(m.wpc, 3) + ' rad/s' : '∞');
      sim.set('pm', isFinite(m.pm) ? EM.fix(m.pm, 1) + '° · ' + EM.fix(m.wgc, 3) + ' rad/s' : '—');
      sim.set('dm', isFinite(m.pm) && m.pm > 0 ? EM.fix((m.pm * PI) / 180 / m.wgc, 3) + ' s' : 'ya inestable');
      sim.set('ms', EM.fix(Ms, 2) + ' (' + (Ms < 1.5 ? 'robusto' : Ms < 2.5 ? 'aceptable' : 'frágil') + ')');
      sim.set('sp', stable ? 'estable · sobreimpulso ' + EM.fix(si.overshoot, 0) + ' %' : 'inestable');
    });
  });
})();
