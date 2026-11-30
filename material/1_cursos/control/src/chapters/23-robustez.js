/* Capítulo 23 — Sensibilidad, robustez y límites fundamentales */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, poly = EM.poly, pid = EM.pid, cd = EM.cd;
  const PI = Math.PI;

  /* 23.1 El efecto cama de agua: integral de Bode de la sensibilidad */
  EM.defineSim('cama-agua', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.seg('pl', { label: 'Planta', options: [['st', 'Estable: K/(s(s+1)(s+2))'], ['un', 'Inestable: K/((s−1)(0.1s+1))']], value: 'st' });
    sim.slider('K', { label: 'Ganancia K del lazo', min: 0.3, max: 30, step: 0.1, value: 2, log: true, fmt: (v) => v.toFixed(1) });
    sim.out('pos', 'Área donde la sensibilidad empeora (|S| > 1): ∫ ln|S| dω', { hl: true });
    sim.out('neg', 'Área donde mejora (|S| < 1)');
    sim.out('net', 'Neto · valor del teorema (π·Σ polos inestables)');
    sim.out('ms', 'Pico M_s = máx |S| · estabilidad');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, K = p.K, un = p.pl === 'un';
      const L = un ? ct.tf([K], poly.mul([1, -1], [0.1, 1])) : ct.tf([K], [1, 3, 2, 0]), S = ct.sens(L);
      const stable = ct.poles(ct.comp(L)).every((q) => q[0] < -1e-9);
      let pos = 0, neg = 0, prev = null; const N = 60000, wlo = 1e-4, whi = 1e5;
      for (let k = 0; k <= N; k++) { const w = wlo * Math.pow(whi / wlo, k / N), v = Math.log(ct.mag(S, w)); if (prev) { const a = 0.5 * (v + prev.v) * (w - prev.w); if (a > 0) pos += a; else neg += a; } prev = { w, v }; }
      const wmax = un ? 30 : 10, ws = EM.M.linspace(0.001, wmax, 1200), vs = ws.map((w) => Math.log(ct.mag(S, w)));
      EM.draw.clear(cv);
      const lo = Math.min(-0.5, ...vs.filter(isFinite)) * 1.1, hi = Math.max(0.5, ...vs.filter(isFinite)) * 1.1;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: wmax, ymin: Math.max(lo, -4), ymax: Math.min(hi, 4), xlabel: 'ω (rad/s), escala lineal para que el área sea la integral', ylabel: 'ln|S(jω)|', ml: 54 });
      pl.frame();
      pl.xy(ws, vs.map((v) => Math.max(v, 0)), { color: '--c2', width: 1.5, fill: '--c2', fillAlpha: 0.35, base: 0 });
      pl.xy(ws, vs.map((v) => Math.min(v, 0)), { color: '--c1', width: 1.5, fill: '--c1', fillAlpha: 0.35, base: 0 });
      pl.xy(ws, vs, { color: '--ink', width: 1.8 });
      const Ms = ct.peak((w) => ct.mag(S, w), 1e-3, 1e3).v;
      sim.set('pos', EM.fix(pos, 4));
      sim.set('neg', EM.fix(neg, 4));
      sim.set('net', EM.fix(pos + neg, 4) + ' · ' + (un ? EM.fix(PI, 4) + ' (π, un polo en +1)' : '0 (la planta no tiene polos inestables)'));
      sim.set('ms', EM.fix(Ms, 3) + ' · ' + (stable ? 'lazo cerrado estable' : 'lazo cerrado inestable (el teorema no aplica)'));
    });
  });

  /* 23.2 Un cero en el semiplano derecho limita la ganancia */
  EM.defineSim('cero-rhp', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('z', { label: 'Cero de fase no mínima en s = +z (planta (1 − s/z)/(s + 1))', min: 0.5, max: 10, step: 0.05, value: 2, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('kz', { label: 'Ganancia proporcional como fracción de z: K/z', min: 0.05, max: 0.97, step: 0.01, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.out('a', 'Estabilidad: el lazo con control P es estable solo si K < z', { hl: true });
    sim.out('ms', 'Pico de sensibilidad M_s = 1/(1 − K/z) · ancho de banda');
    sim.out('u', 'Hundimiento inicial K/(z − K) del escalón');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, z = p.z, K = p.kz * z;
      const L = ct.tf([-K / z, K], [1, 1]), S = ct.sens(L), T = ct.comp(L), ws = ct.logspace(-2, 2.5, 500);
      const st = ss.stepTF(T, 6, 700), dc = ct.dcgain(T);
      EM.draw.clear(cv);
      const w = cv.w * 0.5;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w, h: cv.h, xmin: 0.01, xmax: 300, xlog: true, ymin: -40, ymax: 30, xlabel: 'ω (rad/s)', ylabel: '|S|, |T| (dB)', ml: 50, mr: 6, mb: 40 });
      pl.frame(); pl.hline(0, { color: '--ink-3', width: 1, dash: [4, 4] }); pl.vline(z, { color: '--c4', label: 'ω = z', labelY: 14 });
      pl.xy(ws, ws.map((q) => ct.db(ct.mag(S, q))), { color: '--c2', width: 2.4 }); pl.xy(ws, ws.map((q) => ct.db(ct.mag(T, q))), { color: '--c1', width: 2.4 });
      pl.legend([{ label: '|S| sensibilidad', color: '--c2' }, { label: '|T| complementaria', color: '--c1' }], 'bl');
      const pt = new EM.Plot(ctx, { x: w, y: 0, w: cv.w - w, h: cv.h, xmin: 0, xmax: 6, ymin: Math.min(-0.1, ...st.y) * 1.1, ymax: Math.max(...st.y, dc) * 1.2 + 0.05, xlabel: 't (s)', ylabel: 'respuesta al escalón', ml: 48, mr: 6, mb: 40 });
      pt.frame(); pt.hline(0, { color: '--ink-3', width: 1, dash: [] }); pt.hline(dc, { color: '--ink-3', dash: [5, 4], width: 1 }); pt.xy(st.t, st.y, { color: '--c1', width: 2.6 });
      const bw = ct.bandwidth(T, [1e-3, 1e3]), cl = ct.poles(T)[0];
      sim.set('a', 'K = ' + EM.fix(K, 3) + ' frente a z = ' + EM.fix(z, 3) + ' → polo en ' + EM.fix(cl[0], 2));
      sim.set('ms', EM.fix(1 / (1 - p.kz), 2) + ' · ' + (isFinite(bw) ? EM.fix(bw, 2) + ' rad/s' : '—'));
      sim.set('u', EM.fix(Math.abs(Math.min(...st.y)), 3) + ' (valor final ' + EM.fix(dc, 3) + ')');
    });
  });

  /* 23.3 Incertidumbre y estabilidad robusta */
  EM.defineSim('incertidumbre', function (sim) {
    const cv = sim.canvas({ aspect: 1.55 });
    sim.slider('dk', { label: 'Incertidumbre de la ganancia de la planta (± fracción)', min: 0.1, max: 0.9, step: 0.01, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.slider('th', { label: 'Retardo no modelado (hasta θ_máx)', min: 0, max: 0.8, step: 0.01, value: 0.3, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.slider('Kp', { label: 'Ganancia del controlador PI (T_i = 2 s) sobre P₀ = 1/(s+1)²', min: 0.5, max: 8, step: 0.05, value: 2, fmt: (v) => v.toFixed(2) });
    sim.out('h', 'Prueba de estabilidad robusta: ‖W·T‖∞ < 1 (suficiente)', { hl: true });
    sim.out('f', 'Miembros de la familia inestables (25 combinaciones de ganancia y retardo)');
    sim.out('n', 'Lazo nominal: margen de fase · M_s');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, P0 = ct.tf([1], [1, 2, 1]), C = pid.tf(p.Kp, 2, 0, 10), L0 = ct.series(C, P0), T = ct.comp(L0);
      const ws = ct.logspace(-2, 2.3, 500);
      const Wf = (w) => { let m = 0; for (const k of [1 - p.dk, 1 + p.dk]) for (let i = 0; i <= 12; i++) { const th = (p.th * i) / 12; m = Math.max(m, Math.hypot(k * Math.cos(w * th) - 1, k * Math.sin(w * th))); } return m; };
      const Wv = ws.map(Wf), Tv = ws.map((w) => ct.mag(T, w)), WT = ws.map((w, i) => Wv[i] * Tv[i]);
      const hinf = Math.max(...WT);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.5;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0.01, xmax: 200, xlog: true, ymin: -40, ymax: 15, ylabel: 'dB', ml: 50, mb: 6, mt: 8 });
      pl.frame(); pl.hline(0, { color: '--ink-3', width: 1, dash: [4, 4] });
      pl.xy(ws, ws.map((w, i) => ct.db(Math.max(Tv[i], 1e-6))), { color: '--c1', width: 2.2 });
      pl.xy(ws, ws.map((w, i) => -ct.db(Math.max(Wv[i], 1e-6))), { color: '--c4', width: 2, dash: [6, 4] });
      pl.xy(ws, ws.map((w, i) => ct.db(Math.max(WT[i], 1e-6))), { color: '--c2', width: 1.6 });
      pl.legend([{ label: '|T| nominal', color: '--c1' }, { label: '1/|W| (cota de robustez)', color: '--c4', dash: [6, 4] }, { label: '|W T| (debe quedar bajo 0 dB)', color: '--c2' }], 'bl');
      let unst = 0; const ks = [1 - p.dk, 1 - p.dk / 2, 1, 1 + p.dk / 2, 1 + p.dk], ths = [0, 0.25, 0.5, 0.75, 1];
      const pt = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: 20, ymin: 0, ymax: 2.2, xlabel: 't (s)', ylabel: 'y(t) de cada miembro', ml: 50, mt: 8 });
      pt.frame(); pt.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      for (const k of ks) for (const f of ths) {
        const th = Math.max(f * p.th, 1e-6), P = ct.series(ct.tf([k], [1, 2, 1]), ct.pade(th, 4)), cl = ct.feedback(ct.series(C, P));
        const stb = ct.poles(cl).every((q) => q[0] < -1e-9); if (!stb) unst++;
        const r = ss.stepTF(cl, 20, 300); pt.xy(r.t, r.y.map((v) => Math.max(-0.2, Math.min(2.2, v))), { color: stb ? '--c1' : '--c2', width: stb ? 1 : 1.6, alpha: stb ? 0.5 : 0.9 });
      }
      const m = ct.margins(L0, [1e-3, 1e3]), Ms = ct.peak((w) => ct.mag(ct.sens(L0), w), 1e-3, 1e3).v;
      sim.set('h', EM.fix(hinf, 3) + (hinf < 1 ? ' < 1: estable para toda la familia' : ' ≥ 1: la prueba suficiente no garantiza nada'));
      sim.set('f', unst + ' de 25' + (unst ? ' (curvas rojas)' : ''));
      sim.set('n', EM.fix(m.pm, 1) + '° · ' + EM.fix(Ms, 2));
    });
  });
})();
