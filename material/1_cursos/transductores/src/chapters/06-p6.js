/* Parte VI — Magnitudes mecánicas y químicas */
(function () {
  'use strict';
  const EM = window.EM, T = EM.tr, cd = EM.cd, PI = Math.PI, fx = EM.fix;

  EM.defineSim('ac-sismico', function (sim) {
    const cv = sim.canvas({ aspect: 1.2 });
    EM.sl(sim, 'r', 'Frecuencia de excitación f / f_n', 0.1, 4, 0.05, 0.3);
    EM.sl(sim, 'z', 'Amortiguamiento ζ', 0.05, 1.5, 0.05, 0.7);
    sim.out('a', 'Como acelerómetro |ω_n² z / a|', { hl: true });
    sim.out('d', 'Como sismómetro |z / y|');
    let t = 0;
    sim.animate((dt) => { t += dt; });
    sim.onDraw(() => {
      const p = sim.p, wn = 2 * PI * 0.8, w = p.r * wn, h = T.freq2(w, wn, p.z), zy = p.r * p.r * h.mag;
      const y = 0.35 * Math.sin(w * t), z = 0.35 * zy * Math.sin(w * t + h.ph);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -4, x1: 4, y0: -2.2, y1: 2.6, box: { x: 0, y: 0, w: cv.w * 0.4, h: cv.h } });
      const base = -1.6 + y, mass = base + 2 + z;
      cd.path(v, [[-1.8, base + 3.5], [-1.8, base], [1.8, base], [1.8, base + 3.5]], { color: '--ink', width: 3 });
      EM.draw.zigzag(cv.ctx, v.X(0), v.Y(base), v.X(0), v.Y(mass - 0.45), { amp: 8 });
      cd.fill(v, [[-1.1, mass - 0.45], [1.1, mass - 0.45], [1.1, mass + 0.45], [-1.1, mass + 0.45]], { color: '--accent-soft' });
      cd.text(v, [0, mass], 'm');
      const box = { x: cv.w * 0.4, w: cv.w * 0.6 };
      const a = new EM.Plot(cv.ctx, { x: box.x, y: 0, w: box.w, h: cv.h / 2, xmin: 0.1, xmax: 10, ymin: 0.01, ymax: 10, xlog: true, ylog: true, ylabel: 'ω_n² z / a' }).frame();
      a.fn((r) => T.freq2(r, 1, p.z).mag, { color: '--accent' }).vline(p.r);
      const b = new EM.Plot(cv.ctx, { x: box.x, y: cv.h / 2, w: box.w, h: cv.h / 2, xmin: 0.1, xmax: 10, ymin: 0.01, ymax: 10, xlog: true, ylog: true, ylabel: 'z / y', xlabel: 'f / f_n' }).frame();
      b.fn((r) => r * r * T.freq2(r, 1, p.z).mag, { color: '--c1' }).vline(p.r);
      sim.set('a', fx(h.mag, 3));
      sim.set('d', fx(zy, 3));
    });
  });

  EM.defineSim('ac-choque', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'T', 'Duración del pulso semiseno', 0.5, 20, 0.5, 5, 'ms');
    sim.slider('fn', { label: 'Resonancia del acelerómetro', min: 50, max: 20000, value: 500, log: true, fmt: (x) => EM.si(x, 'Hz') });
    EM.sl(sim, 'z', 'Amortiguamiento ζ', 0.01, 1, 0.01, 0.05);
    sim.out('p', 'Pico leído / pico real', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, Tp = p.T / 1000, wn = 2 * PI * p.fn, tmax = 3 * Tp;
      const a = (t) => (t < Tp ? Math.sin((PI * t) / Tp) : 0);
      const dt = Math.min(1 / (p.fn * 40), tmax / 1500), n = Math.ceil(tmax / dt);
      let y = [0, 0], peak = 0;
      const ts = [], ys = [], f = (t, s) => [s[1], wn * wn * (a(t) - s[0]) - 2 * p.z * wn * s[1]];
      for (let i = 0; i <= n; i++) {
        const t = i * dt;
        peak = Math.max(peak, y[0]);
        ts.push(t * 1000); ys.push(y[0]);
        y = T.rk4(f, t, y, dt);
      }
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: tmax * 1000, ymin: -1, ymax: 2, xlabel: 't (ms)', ylabel: 'a / a_pico' });
      pl.fn((t) => a(t / 1000), { color: '--ink' }).xy(ts, ys, { color: '--accent', width: 1.4 });
      pl.legend([{ label: 'aceleración real', color: '--ink' }, { label: 'lectura', color: '--accent' }]);
      sim.set('p', fx(peak, 3));
    });
  });

  EM.defineSim('ac-fusion', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'a', 'α del filtro complementario', 0.5, 1, 0.005, 0.98);
    EM.sl(sim, 'b', 'Sesgo del giróscopo', -5, 5, 0.1, 2, '°/s');
    EM.sl(sim, 'n', 'Ruido/vibración del acelerómetro', 0, 20, 0.5, 8, '°');
    sim.out('e', 'Error rms: giro · acelerómetro · fusión', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, r = T.rng(4), dt = 0.02;
      const th = (t) => 20 * Math.sin(0.5 * t) + (t > 8 ? 15 : 0);
      const ts = [], real = [], gy = [], ac = [], fu = [];
      let g = 0, f = 0, e1 = 0, e2 = 0, e3 = 0;
      for (let i = 0; i < 1000; i++) {
        const t = i * dt, w = (th(t + dt) - th(t)) / dt + p.b + 0.5 * r.n();
        const acc = th(t) + p.n * r.n();
        g += w * dt;
        f = p.a * (f + w * dt) + (1 - p.a) * acc;
        ts.push(t); real.push(th(t + dt)); gy.push(g); ac.push(acc); fu.push(f);
        e1 += (g - th(t + dt)) ** 2; e2 += (acc - th(t)) ** 2; e3 += (f - th(t + dt)) ** 2;
      }
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 20, ymin: -50, ymax: 70, xlabel: 't (s)', ylabel: 'ángulo (°)' });
      pl.xy(ts, ac, { color: '--ink-3', width: 0.8 }).xy(ts, gy, { color: '--c2' }).xy(ts, real, { color: '--ink' }).xy(ts, fu, { color: '--accent' });
      pl.legend([{ label: 'real', color: '--ink' }, { label: 'giróscopo integrado', color: '--c2' }, { label: 'acelerómetro', color: '--ink-3' }, { label: 'fusión', color: '--accent' }], 'tl');
      sim.set('e', [e1, e2, e3].map((e) => fx(Math.sqrt(e / 1000), 2) + '°').join(' · '));
    });
  });

  EM.defineSim('pr-diafragma', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'p', 'Presión', 0, 500, 5, 100, 'kPa');
    EM.sl(sim, 'a', 'Radio', 2, 20, 0.5, 10, 'mm');
    EM.sl(sim, 'h', 'Espesor', 0.1, 1.5, 0.05, 0.5, 'mm');
    sim.out('w', 'Flecha central', { hl: true });
    sim.out('e', 'ε centro · ε_r borde');
    sim.out('v', 'Puente completo (G = 2)');
    sim.out('ok', '¿Vale la placa delgada?');
    sim.onDraw(() => {
      const p = sim.p, a = p.a / 1000, h = p.h / 1000, q = T.plate(p.p * 1000, a, h, 200e9, 0.3);
      const m = Math.max(Math.abs(q.er(a)), 1e-9) * 1e6 * 1.15;
      EM.draw.clear(cv);
      const A = EM.pl(cv, { xmin: -p.a, xmax: p.a, ymin: -m, ymax: m, ylabel: 'deformación (µε)', xlabel: 'radio (mm)' }, 0, 1);
      A.fn((r) => q.er(Math.abs(r) / 1000) * 1e6, { color: '--accent' }).fn((r) => q.et(Math.abs(r) / 1000) * 1e6, { color: '--c1' }).vline(p.a / Math.sqrt(3)).vline(-p.a / Math.sqrt(3));
      A.legend([{ label: 'radial', color: '--accent' }, { label: 'tangencial', color: '--c1' }], 'bl');
      /* dos galgas centrales y dos radiales en el borde (promedio sobre r = 0,9a) */
      const v = (2 * (q.et(0) - q.er(0.9 * a))) / 4;
      sim.set('w', EM.si(q.w0, 'm'));
      sim.set('e', fx(q.er(0) * 1e6, 0) + ' · ' + fx(q.er(a) * 1e6, 0) + ' µε');
      sim.set('v', fx(v * 2 * 1000, 3) + ' mV/V');
      sim.set('ok', q.w0 < 0.2 * h ? 'sí (w₀ < 0,2 h)' : 'no: flecha grande, el modelo sobrestima');
    });
  });

  EM.defineSim('ca-comparar', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'v', 'Velocidad media del agua', 0.1, 6, 0.1, 2, 'm/s');
    sim.out('q', 'Caudal');
    sim.out('o', 'Orificio d = 30 mm: Δp', { hl: true });
    sim.out('m', 'Electromagnético (5 mT)');
    sim.out('x', 'Vórtices (d = 10 mm)');
    sim.out('t', 'Tránsito: Δt (45°)');
    sim.onDraw(() => {
      const p = sim.p, D = 0.05, d = 0.03, rho = 998;
      const Q = (v) => (v * PI * D * D) / 4;
      const dp = (v) => { const k = T.orifice(1, d, D, rho, 0.61); return (Q(v) / k) ** 2; };
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 6, ymin: 0, ymax: 1.05, xlabel: 'velocidad (m/s)', ylabel: 'señal / señal a 6 m/s' });
      pl.fn((v) => dp(v) / dp(6), { color: '--accent' }).fn((v) => v / 6, { color: '--c1' }).vline(p.v);
      pl.legend([{ label: 'Δp (cuadrática)', color: '--accent' }, { label: 'electromagnético, vórtices, tránsito (lineales)', color: '--c1' }], 'tl');
      const tt = T.transit(p.v, 1482, D * Math.SQRT2, PI / 4);
      sim.set('q', fx(Q(p.v) * 1000, 2) + ' L/s');
      sim.set('o', EM.si(dp(p.v), 'Pa'));
      sim.set('m', EM.si(T.magFlow(0.005, D, p.v), 'V'));
      sim.set('x', fx(T.vortex(p.v, 0.01), 1) + ' Hz');
      sim.set('t', EM.si(tt.up - tt.down, 's'));
    });
  });

  EM.defineSim('ca-nivel', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'h', 'Nivel real', 0, 5, 0.05, 3, 'm');
    EM.sl(sim, 'rho', 'Densidad real del líquido', 700, 1300, 5, 850, 'kg/m³');
    EM.sl(sim, 'rc', 'Densidad configurada', 700, 1300, 5, 1000, 'kg/m³');
    sim.out('p', 'Presión en el fondo');
    sim.out('hm', 'Nivel indicado', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, P = p.rho * T.K.g * p.h, hm = P / (p.rc * T.K.g);
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 5, ymin: 0, ymax: 9.5, xlabel: 'nivel real (m)', ylabel: 'nivel indicado (m)' });
      pl.fn((h) => h, { color: '--ink-3', dash: [5, 4] }).fn((h) => (p.rho * h) / p.rc, { color: '--accent' }).dot(p.h, hm);
      sim.set('p', fx(P / 1000, 2) + ' kPa');
      sim.set('hm', fx(hm, 3) + ' m (error ' + fx(hm - p.h, 3) + ' m)');
    });
  });

  EM.defineSim('qu-ph', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 'ph', 'pH real', 0, 14, 0.1, 4);
    EM.sl(sim, 't', 'Temperatura de la muestra', 0, 90, 1, 60, '°C');
    EM.sl(sim, 'off', 'Offset del electrodo', -30, 30, 1, 8, 'mV');
    EM.sl(sim, 'eff', 'Eficiencia de pendiente', 85, 105, 0.5, 97, '%');
    sim.check('atc', { label: 'Compensar temperatura (calibrado a 25 °C)', value: false });
    sim.out('v', 'Tensión del electrodo');
    sim.out('l', 'pH indicado', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, V = (ph, t) => T.phVolt(ph, t, p.off / 1000, p.eff / 100);
      /* calibración a 25 °C con tampones 4 y 7 */
      const v7 = V(7, 25), slope = (V(4, 25) - v7) / 3;
      const read = (v) => 7 - (v - v7) / (slope * (p.atc ? (p.t + 273.15) / 298.15 : 1));
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 14, ymin: -500, ymax: 500, xlabel: 'pH', ylabel: 'E (mV)' });
      pl.fn((x) => V(x, 25) * 1000, { color: '--ink-3' }).fn((x) => V(x, p.t) * 1000, { color: '--accent' }).dot(p.ph, V(p.ph, p.t) * 1000);
      pl.legend([{ label: '25 °C', color: '--ink-3' }, { label: p.t + ' °C', color: '--accent' }]);
      const v = V(p.ph, p.t);
      sim.set('v', fx(v * 1000, 1) + ' mV');
      sim.set('l', fx(read(v), 3) + ' (error ' + fx(read(v) - p.ph, 3) + ')');
    });
  });

  EM.defineSim('qu-ndir', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'c', 'Concentración', 0, 50000, 100, 1000, 'ppm');
    EM.sl(sim, 'L', 'Camino óptico', 1, 30, 1, 10, 'cm');
    sim.out('t', 'Transmisión I/I₀', { hl: true });
    sim.out('a', 'Absorbancia');
    sim.onDraw(() => {
      /* coeficiente efectivo de banda ancha, ilustrativo */
      const k = 2e-6, Tr = (c) => Math.exp(-k * c * sim.p.L);
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 50000, ymin: 0, ymax: 1.05, xlabel: 'concentración (ppm)', ylabel: 'I / I₀' });
      pl.fn(Tr, { color: '--accent' }).fn((c) => 1 - k * c * sim.p.L, { color: '--ink-3', dash: [5, 4] }).dot(sim.p.c, Tr(sim.p.c));
      pl.legend([{ label: 'Beer–Lambert', color: '--accent' }, { label: 'aproximación lineal', color: '--ink-3', dash: [5, 4] }], 'bl');
      sim.set('t', fx(Tr(sim.p.c), 4));
      sim.set('a', fx(k * sim.p.c * sim.p.L, 4));
    });
  });
})();
