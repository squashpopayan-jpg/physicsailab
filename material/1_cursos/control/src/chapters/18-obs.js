/* Capítulo 18 — Observadores y compensadores dinámicos */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, nl = EM.nl, poly = EM.poly, cd = EM.cd;
  const D2R = Math.PI / 180;
  const hash = (i, seed) => { const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  const A = [[0, 1], [-4, -0.4]], B = [[0], [1]], C = [[1, 0]];
  const cstr = (z, d = 2) => EM.fix(z[0], d) + (Math.abs(z[1]) > 1e-9 ? ' ± ' + EM.fix(Math.abs(z[1]), d) + 'j' : '');
  const uniq = (ev) => ev.filter((q) => q[1] >= -1e-9);

  /* 18.1 Observador de Luenberger: estimar la velocidad midiendo solo la posición */
  EM.defineSim('observador', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.slider('wo', { label: 'Velocidad del observador: polo doble en −ω_o', min: 1.5, max: 40, step: 0.1, value: 6, log: true, unit: 'rad/s', fmt: (v) => v.toFixed(1) });
    sim.slider('sg', { label: 'Ruido del sensor de posición (desviación)', min: 0, max: 0.05, step: 0.001, value: 0.02, fmt: (v) => v.toFixed(3) });
    sim.out('L', 'Ganancia del observador L = [l₁ l₂]ᵀ (plano masa–resorte, solo se mide x)', { hl: true });
    sim.out('t', 'Tiempo de convergencia del error (2 %) sin ruido');
    sim.out('r', 'Error eficaz de la velocidad estimada con el ruido elegido');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, L = ss.observerGain(A, C, [[-p.wo, 0], [-p.wo, 0]]);
      const h = 0.001, T = 8, n = T / h;
      const run = (sg) => {
        let x = [1, 0], xh = [0, 0]; const t = [], v = [], vh = [], x1 = [], xh1 = [], ev = [];
        for (let k = 0; k < n; k++) {
          const y = x[0] + sg * hash(k, 3) * 1.7, innov = y - xh[0];
          const dxh = [xh[1] + L[0][0] * innov, -4 * xh[0] - 0.4 * xh[1] + L[1][0] * innov];
          if (k % 10 === 0) { t.push(k * h); v.push(x[1]); vh.push(xh[1]); x1.push(x[0]); xh1.push(xh[0]); ev.push(x[1] - xh[1]); }
          x = [x[0] + x[1] * h, x[1] + (-4 * x[0] - 0.4 * x[1]) * h]; xh = [xh[0] + dxh[0] * h, xh[1] + dxh[1] * h];
        }
        return { t, v, vh, x1, xh1, ev };
      };
      const r = run(p.sg), r0 = run(0);
      EM.draw.clear(cv);
      const h1 = cv.h * 0.58;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: T, ymin: -2.2, ymax: 2.2, ylabel: 'velocidad ẋ', ml: 50, mb: 6, mt: 8 });
      pl.frame(); pl.xy(r.t, r.v, { color: '--ink-3', width: 2.4 }); pl.xy(r.t, r.vh, { color: '--c2', width: 1.8 });
      pl.legend([{ label: 'verdadera', color: '--ink-3' }, { label: 'estimada', color: '--c2' }], 'tr');
      const pe = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: T, ymin: -1.2, ymax: 1.2, xlabel: 't (s)', ylabel: 'error de ẋ', ml: 50, mt: 6 });
      pe.frame(); pe.xy(r0.t, r0.ev, { color: '--c3', width: 1.6, dash: [5, 3] }); pe.xy(r.t, r.ev, { color: '--c1', width: 1.6 });
      pe.legend([{ label: 'sin ruido', color: '--c3', dash: [5, 3] }, { label: 'con ruido', color: '--c1' }], 'tr');
      let tc = 0; for (let k = 0; k < r0.ev.length; k++) if (Math.abs(r0.ev[k]) > 0.02) tc = r0.t[k];
      const rms = Math.sqrt(r.ev.slice(400).reduce((s, v) => s + v * v, 0) / r.ev.slice(400).length);
      sim.set('L', EM.fix(L[0][0], 2) + ' · ' + EM.fix(L[1][0], 2));
      sim.set('t', EM.fix(tc, 2) + ' s');
      sim.set('r', EM.fix(rms, 4) + ' (ruido de medida: ' + EM.fix(p.sg, 3) + ')');
    });
  });

  /* 18.2 Principio de separación y compensador dinámico */
  EM.defineSim('separacion', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('wc', { label: 'Controlador: ω_n de los polos de A − BK (ζ = 0.707)', min: 1, max: 6, step: 0.1, value: 3, unit: 'rad/s', fmt: (v) => v.toFixed(1) });
    sim.slider('ratio', { label: 'Razón de velocidades observador / controlador', min: 1, max: 15, step: 0.1, value: 4, fmt: (v) => v.toFixed(1) });
    sim.out('K', 'K · L', { hl: true });
    sim.out('p', 'Polos del lazo cerrado completo = polos de A − BK ∪ polos de A − LC');
    sim.out('c', 'Compensador C(s) = K(sI − A + BK + LC)⁻¹L: polos');
    sim.out('m', 'Márgenes del lazo C(s)P(s): ganancia · fase · M_s');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, wc = p.wc, wo = wc * p.ratio;
      const pc = [[-0.7071 * wc, 0.7071 * wc], [-0.7071 * wc, -0.7071 * wc]], po = [[-wo, 0], [-wo, 0]];
      const K = ss.acker(A, B, pc)[0], L = ss.observerGain(A, C, po);
      const Ac = la.sub(la.add(la.sub(A, la.mul(B, [K])), la.scale(la.mul(L, C), -1)), la.zeros(2, 2));
      const Sc = ss.make(Ac, L, [K], [[0]]), Gc = ss.ss2tf(Sc), Lp = ct.series(Gc, ct.tf([1], [1, 0.4, 4])), m = ct.margins(Lp, [1e-2, 1e3]);
      const Ms = ct.peak((w) => { const l = ct.fr(Lp, w); return 1 / Math.hypot(1 + l[0], l[1]); }, 1e-2, 1e3).v;
      /* simulación: x(0) = (1, 0), estimación inicial nula */
      const h = 0.002, T = 5, n = T / h;
      const Nn = 1 / la.mul(C, la.solve(la.scale(la.sub(A, la.mul(B, [K])), -1), B))[0][0];
      const simu = (obs) => {
        let x = [1, 0], xh = [0, 0]; const t = [], y = [], u = [];
        for (let k = 0; k < n; k++) {
          const est = obs ? xh : x, uk = -K[0] * est[0] - K[1] * est[1];
          if (k % 5 === 0) { t.push(k * h); y.push(x[0]); u.push(uk); }
          const innov = x[0] - xh[0], dxh = [xh[1] + L[0][0] * innov, -4 * xh[0] - 0.4 * xh[1] + uk + L[1][0] * innov];
          x = [x[0] + x[1] * h, x[1] + (-4 * x[0] - 0.4 * x[1] + uk) * h]; xh = [xh[0] + dxh[0] * h, xh[1] + dxh[1] * h];
        }
        return { t, y, u };
      };
      const a = simu(false), b = simu(true);
      EM.draw.clear(cv);
      const pz = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w * 0.4, h: cv.h, xmin: -Math.max(wo * 1.2, 8), xmax: 2, ymin: -Math.max(wo * 0.6, 6), ymax: Math.max(wo * 0.6, 6), xlabel: 'Re s', ylabel: 'Im s', ml: 44, mr: 6 });
      cd.splane(pz, {}); for (const q of pc) cd.pole(pz, q, { color: '--c1', r: 6, lw: 2.6 }); for (const q of po) cd.pole(pz, q, { color: '--c2', r: 6, lw: 2.6 });
      pz.label(-wc * 1.6, wc * 1.0, 'control', { color: '--c1', size: 11 }); pz.label(-wo, 1, 'observador', { color: '--c2', size: 11, dy: -10 });
      const w = cv.w * 0.6, h1 = cv.h * 0.58;
      const p1 = new EM.Plot(ctx, { x: cv.w * 0.42, y: 0, w: w - 6, h: h1, xmin: 0, xmax: T, ymin: -0.3, ymax: 1.1, ylabel: 'posición x(t)', ml: 46, mr: 6, mb: 6, mt: 8 });
      p1.frame(); p1.xy(a.t, a.y, { color: '--ink-3', width: 2.2, dash: [6, 4] }); p1.xy(b.t, b.y, { color: '--c1', width: 2.6 });
      p1.legend([{ label: 'con el estado real', color: '--ink-3', dash: [6, 4] }, { label: 'con el observador', color: '--c1' }], 'tr');
      const p2 = new EM.Plot(ctx, { x: cv.w * 0.42, y: h1, w: w - 6, h: cv.h - h1, xmin: 0, xmax: T, ymin: Math.min(...a.u, ...b.u) * 1.1 - 0.1, ymax: Math.max(...a.u, ...b.u) * 1.1 + 0.1, xlabel: 't (s)', ylabel: 'u(t)', ml: 46, mr: 6, mt: 6 });
      p2.frame(); p2.xy(a.t, a.u, { color: '--ink-3', width: 1.6, dash: [6, 4] }); p2.xy(b.t, b.u, { color: '--c2', width: 2 });
      sim.set('K', '[' + EM.fix(K[0], 3) + ', ' + EM.fix(K[1], 3) + '] · [' + EM.fix(L[0][0], 2) + ', ' + EM.fix(L[1][0], 2) + ']ᵀ');
      sim.set('p', uniq(la.eig(la.sub(A, la.mul(B, [K])))).map((q) => cstr(q)).join(' ; ') + '   ∪   ' + EM.fix(-wo, 2) + ' (doble)');
      sim.set('c', ct.poles(Gc).filter((q) => q[1] >= -1e-9).map((q) => cstr(q)).join(' ; ') + (ct.poles(Gc).every((q) => q[0] < 0) ? ' (compensador estable)' : ' (¡compensador inestable!)'));
      sim.set('m', (isFinite(m.gmdb) ? EM.fix(m.gmdb, 1) + ' dB' : '∞') + ' · ' + EM.fix(m.pm, 1) + '° · ' + EM.fix(Ms, 2));
    });
  });

  /* 18.3 Péndulo invertido con observador: control con solo posición y ángulo medidos */
  EM.defineSim('pendulo-obs', function (sim) {
    const cv = sim.canvas({ aspect: 1.55 });
    const Pl = nl.plants.cartpole, lin = Pl.lin(), C2 = [[1, 0, 0, 0], [0, 0, 1, 0]];
    const butter4 = (w0) => [[-w0 * Math.cos(22.5 * D2R), w0 * Math.sin(22.5 * D2R)], [-w0 * Math.cos(22.5 * D2R), -w0 * Math.sin(22.5 * D2R)], [-w0 * Math.cos(67.5 * D2R), w0 * Math.sin(67.5 * D2R)], [-w0 * Math.cos(67.5 * D2R), -w0 * Math.sin(67.5 * D2R)]];
    const K = ss.acker(lin.A, lin.B, butter4(5))[0];
    sim.slider('q', { label: 'Velocidad del observador (intensidad q del ruido de proceso en las velocidades)', min: 1, max: 10000, step: 1, value: 100, log: true, fmt: (v) => EM.sci(v, 2) });
    sim.slider('sg', { label: 'Ruido de los sensores x y θ (desviación en m y rad)', min: 0, max: 0.01, step: 0.0005, value: 0.002, fmt: (v) => v.toFixed(4) });
    sim.slider('th0', { label: 'Ángulo inicial real (el observador parte de cero)', min: 2, max: 25, step: 0.5, value: 10, unit: '°', fmt: (v) => v.toFixed(1) });
    sim.out('p', 'Polos del observador A − LC', { hl: true });
    sim.out('e', 'Error de estimación del ángulo (eficaz, últimos 3 s) · desviación del ángulo real');
    sim.out('u', 'Pico de fuerza · desviación típica de la fuerza (por el ruido)');
    let x, xh, t, hist, L = null, key = '', k = 0;
    const getL = () => { const kk = sim.p.q.toFixed(1); if (kk !== key) { L = ss.lqe(lin.A, C2, la.diag([0, sim.p.q, 0, sim.p.q]), la.diag([1e-4, 1e-4])).L; key = kk; } return L; };
    const reset = () => { x = [0, 0, sim.p.th0 * D2R, 0]; xh = [0, 0, 0, 0]; t = 0; k = 0; hist = []; };
    sim.resetButton(reset); sim.onChange = reset; reset();
    sim.animate((dt) => {
      const p = sim.p, h = 0.002, n = Math.max(1, Math.round(dt / h)), Lo = getL();
      for (let i = 0; i < n; i++) {
        const y = [x[0] + p.sg * hash(k, 5) * 1.7, x[2] + p.sg * hash(k, 6) * 1.7]; k++;
        let u = -(K[0] * xh[0] + K[1] * xh[1] + K[2] * xh[2] + K[3] * xh[3]); u = Math.max(-30, Math.min(30, u));
        const f = (s) => { const inn = [y[0] - s[0], y[1] - s[2]]; return la.mulv(lin.A, s).map((v, j) => v + lin.B[j][0] * u + Lo[j][0] * inn[0] + Lo[j][1] * inn[1]); };
        const k1 = f(xh), k2 = f(xh.map((v, j) => v + (h / 2) * k1[j])), k3 = f(xh.map((v, j) => v + (h / 2) * k2[j])), k4 = f(xh.map((v, j) => v + h * k3[j]));
        xh = xh.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
        x = nl.rk4((s, ff) => Pl.f(s, ff, 0), x, u, t, h); t += h;
        if (Math.abs(x[0]) > 2.3) { x[0] = Math.sign(x[0]) * 2.3; x[1] = 0; }
        if (i === 0) { hist.push([t, x[2] / D2R, xh[2] / D2R, u, x[0]]); if (hist.length > 900) hist.shift(); }
      }
    });
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, Lo = getL();
      EM.draw.clear(cv);
      const h1 = H * 0.55, sc = (W * 0.4) / 2.4, gy = h1 * 0.8, len = 0.5 * sc * 1.9;
      cd.ground(ctx, W * 0.04, W * 0.96, gy + 9);
      cd.cart(ctx, W / 2 + x[0] * sc, gy, 64, 26, x[2], len, {});
      const px = W / 2 + x[0] * sc + len * Math.sin(xh[2]), py = gy - 26 - len * Math.cos(xh[2]);
      ctx.save(); ctx.strokeStyle = EM.col('--c1'); ctx.lineWidth = 2; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(W / 2 + x[0] * sc, gy - 26); ctx.lineTo(px, py); ctx.stroke(); ctx.restore();
      EM.text(ctx, 'rojo: péndulo real · azul punteado: estimado', 12, 18, { size: 11.5, color: '--ink-2' });
      const tm = hist.length ? hist[hist.length - 1][0] : 1, t0 = Math.max(0, tm - 4);
      const pl = new EM.Plot(ctx, { x: 0, y: h1, w: W, h: H - h1, xmin: t0, xmax: t0 + 4, ymin: -25, ymax: 25, ylabel: 'θ real y estimado (°)', xlabel: 't (s)', ml: 52, mt: 6 });
      pl.frame(); pl.xy(hist.map((q) => q[0]), hist.map((q) => q[1]), { color: '--c2', width: 2.2 }); pl.xy(hist.map((q) => q[0]), hist.map((q) => q[2]), { color: '--c1', width: 1.8, dash: [5, 3] });
      const tail = hist.slice(-450), rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / Math.max(a.length, 1));
      const Ao = la.sub(lin.A, la.mul(Lo, C2));
      sim.set('p', uniq(la.eig(Ao)).map((q) => cstr(q, 1)).join(' ; '));
      sim.set('e', EM.fix(rms(tail.map((q) => q[1] - q[2])), 3) + '° · ' + EM.fix(rms(tail.map((q) => q[1])), 3) + '°');
      const sd = (a) => { const m = a.reduce((s, v) => s + v, 0) / Math.max(a.length, 1); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / Math.max(a.length, 1)); };
      sim.set('u', EM.fix(hist.reduce((m, q) => Math.max(m, Math.abs(q[3])), 0), 1) + ' N · ' + EM.fix(sd(tail.map((q) => q[3])), 2) + ' N');
    });
  });
})();
