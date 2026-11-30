/* Parte III — Capacitivos e inductivos */
(function () {
  'use strict';
  const EM = window.EM, T = EM.tr, cd = EM.cd, PI = Math.PI, fx = EM.fix;

  EM.defineSim('c-dif', function (sim) {
    const cv = sim.canvas({ aspect: 1.15 });
    EM.sl(sim, 'x', 'Desplazamiento x/d', -0.8, 0.8, 0.01, 0.3);
    EM.sl(sim, 'cp', 'Capacidad parásita C_p/C₀', 0, 2, 0.05, 0);
    sim.out('c', 'C₁ y C₂ (A = 1 cm², d = 0,1 mm)');
    sim.out('s', 'Lectura simple ΔC/C₀');
    sim.out('d', 'Lectura diferencial', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, C0 = T.cPlate(1e-4, 1e-4), c1 = (x) => 1 / (1 - x) + p.cp, c2 = (x) => 1 / (1 + x) + p.cp;
      const simple = (x) => (c1(x) - c1(0)), dif = (x) => (c1(x) - c2(x)) / (c1(x) + c2(x));
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -4, x1: 4, y0: -1.4, y1: 1.4, box: { x: 0, y: 0, w: cv.w, h: cv.h * 0.35 } });
      const plate = (y, col) => cd.fill(v, [[-2.4, y - 0.08], [2.4, y - 0.08], [2.4, y + 0.08], [-2.4, y + 0.08]], { color: col });
      plate(1, '--ink-3'); plate(-1, '--ink-3'); plate(p.x, '--accent');
      cd.text(v, [3.1, (1 + p.x) / 2], 'C_1'); cd.text(v, [3.1, (p.x - 1) / 2], 'C_2');
      const pl = new EM.Plot(cv.ctx, { x: 0, y: cv.h * 0.35, w: cv.w, h: cv.h * 0.65, xmin: -0.8, xmax: 0.8, ymin: -1.5, ymax: 2.5, xlabel: 'x / d', ylabel: 'lectura' }).frame();
      pl.fn((x) => x, { color: '--ink-3', dash: [5, 4] }).fn(simple, { color: '--c2' }).fn(dif, { color: '--accent' }).dot(p.x, dif(p.x)).dot(p.x, simple(p.x), { color: '--c2' });
      pl.legend([{ label: 'simple: (C₁−C₁₀)/C₀', color: '--c2' }, { label: 'diferencial', color: '--accent' }, { label: 'x/d ideal', color: '--ink-3', dash: [5, 4] }], 'tl');
      sim.set('c', fx((c1(p.x) - p.cp) * C0 * 1e12, 2) + ' pF · ' + fx((c2(p.x) - p.cp) * C0 * 1e12, 2) + ' pF');
      sim.set('s', fx(simple(p.x), 3) + ' (ideal ' + fx(p.x, 3) + ')');
      sim.set('d', fx(dif(p.x), 3) + ' (ideal ' + fx(p.x, 3) + ')');
    });
  });

  EM.defineSim('c-borde', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'a', 'Radio de los discos', 2, 100, 1, 20, 'mm');
    EM.sl(sim, 'd', 'Separación', 0.05, 2, 0.05, 0.5, 'mm');
    sim.out('i', 'Placas ideales');
    sim.out('k', 'Con bordes (Kirchhoff)', { hl: true });
    sim.out('e', 'El borde añade');
    sim.onDraw(() => {
      const a = sim.p.a / 1000, d = sim.p.d / 1000, extra = (u) => 100 * (T.cDisk(a, u * a) / T.cPlate(PI * a * a, u * a) - 1);
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0.001, xmax: 0.2, ymin: 0.1, ymax: 100, xlog: true, ylog: true, xlabel: 'd / a', ylabel: 'exceso por borde (%)' });
      pl.fn(extra, { color: '--accent' }).vline(d / a);
      const ci = T.cPlate(PI * a * a, d), ck = T.cDisk(a, d);
      sim.set('i', EM.si(ci, 'F'));
      sim.set('k', EM.si(ck, 'F'));
      sim.set('e', fx(100 * (ck / ci - 1), 2) + ' %');
    });
  });

  EM.defineSim('l-gap', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'x0', 'Entrehierro nominal', 0.1, 1, 0.05, 0.4, 'mm');
    EM.sl(sim, 'x', 'Desplazamiento (fracción del nominal)', -0.8, 0.8, 0.01, 0.2);
    EM.sl(sim, 'mur', 'Permeabilidad del hierro μ_r', 200, 8000, 100, 2000);
    sim.out('L', 'L (200 espiras, 1 cm², l = 0,2 m)', { hl: true });
    sim.out('n', 'No linealidad en ±40 %: simple · diferencial');
    sim.onDraw(() => {
      const p = sim.p, x0 = p.x0 / 1000, L = (u) => T.lGap(200, x0 * (1 + u), 1e-4, 0.2, p.mur);
      const s = (u) => (L(u) - L(0)) / L(0), d = (u) => (L(-u) - L(u)) / (L(-u) + L(u));
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: -0.8, xmax: 0.8, ymin: -1, ymax: 2, xlabel: 'Δx / x₀', ylabel: 'lectura normalizada' });
      pl.fn(s, { color: '--c2' }).fn(d, { color: '--accent' }).dot(p.x, d(p.x)).dot(p.x, s(p.x), { color: '--c2' });
      pl.legend([{ label: 'una bobina', color: '--c2' }, { label: 'diferencial', color: '--accent' }]);
      const xs = EM.range(81, -0.4, 0.4);
      sim.set('L', EM.si(L(p.x), 'H'));
      sim.set('n', fx(T.linearity(xs, xs.map(s), 'best').pct, 2) + ' % · ' + fx(T.linearity(xs, xs.map(d), 'best').pct, 2) + ' %');
    });
  });

  EM.defineSim('l-lvdt', function (sim) {
    const cv = sim.canvas({ aspect: 1.05 });
    EM.sl(sim, 'u', 'Posición del núcleo (fracción del recorrido)', -1.5, 1.5, 0.05, 0.5);
    EM.sl(sim, 'res', 'Residual en cuadratura', 0, 0.2, 0.01, 0.05);
    sim.out('a', 'Amplitud y fase de la salida');
    sim.out('dc', 'Salida demodulada', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, o = T.lvdt(p.u, 0.08, p.res);
      const vs = (t) => o.amp * Math.sin(t) + o.quad * Math.cos(t);
      const demod = (u) => { const q = T.lvdt(u, 0.08, p.res); let s = 0; for (let i = 0; i < 400; i++) { const t = ((i + 0.5) * 2 * PI) / 400; s += (q.amp * Math.sin(t) + q.quad * Math.cos(t)) * Math.sign(Math.sin(t)); } return s / 400 / (2 / PI); };
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 0, xmax: 4 * PI, ymin: -1.4, ymax: 1.4, ylabel: 'tensión', xlabel: 'fase del primario (rad)', xpi: true }, 0, 2);
      a.fn(Math.sin, { color: '--ink-3', width: 1 }).fn(vs, { color: '--accent' }).fn((t) => vs(t) * Math.sign(Math.sin(t)), { color: '--c3', width: 1.2, n: 800 }).hline((demod(p.u) * 2) / PI, { color: '--c2' });
      a.legend([{ label: 'primario', color: '--ink-3' }, { label: 'secundarios', color: '--accent' }, { label: 'rectificada en fase', color: '--c3' }]);
      const b = EM.pl(cv, { xmin: -1.5, xmax: 1.5, ymin: -1.2, ymax: 1.2, xlabel: 'posición', ylabel: 'salida' }, 1, 2);
      b.fn((u) => Math.hypot(T.lvdt(u).amp, p.res), { color: '--c1', dash: [5, 4] }).fn((u) => demod(u), { color: '--accent', n: 80 }).dot(p.u, demod(p.u));
      b.legend([{ label: 'amplitud (sin fase)', color: '--c1', dash: [5, 4] }, { label: 'demodulada', color: '--accent' }], 'tl');
      sim.set('a', fx(Math.hypot(o.amp, o.quad), 3) + ' · ' + fx((Math.atan2(o.quad, o.amp) * 180) / PI, 1) + '°');
      sim.set('dc', fx(demod(p.u), 4));
    });
  });

  EM.defineSim('f-eddy', function (sim) {
    const cv = sim.canvas({ aspect: 1.2 });
    EM.sl(sim, 'd', 'Distancia al blanco', 0.1, 8, 0.1, 2, 'mm');
    sim.slider('f', { label: 'Frecuencia', min: 1e4, max: 2e6, value: 3e5, log: true, fmt: (x) => EM.si(x, 'Hz') });
    sim.select('mat', { label: 'Blanco', options: [['cu', 'Cobre / aluminio (poca R₂)'], ['ni', 'Aleación resistiva (más R₂)']], value: 'cu' });
    sim.out('z', 'R y L aparentes', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, q = { R1: 2, L1: 100e-6, L2: 1e-6, R2: p.mat === 'cu' ? 0.05 : 1.5, k0: 0.6, d0: 3e-3 };
      const Z = (mm) => T.eddyZ(p.f, mm / 1000, q), w = 2 * PI * p.f;
      EM.draw.clear(cv);
      const L = (mm) => (Z(mm)[1] / w) * 1e6, R = (mm) => Z(mm)[0];
      const a = EM.pl(cv, { xmin: 0, xmax: 8, ymin: 50, ymax: 105, ylabel: 'L aparente (µH)', mb: 20 }, 0, 2);
      a.fn(L, { color: '--accent' }).dot(p.d, L(p.d));
      const b = EM.pl(cv, { xmin: 0, xmax: 8, ymin: 0, ymax: Math.max(4, R(0) * 1.1), ylabel: 'R aparente (Ω)', xlabel: 'distancia (mm)' }, 1, 2);
      b.fn(R, { color: '--c2' }).dot(p.d, R(p.d), { color: '--c2' });
      sim.set('z', fx(R(p.d), 2) + ' Ω · ' + fx(L(p.d), 2) + ' µH');
    });
  });
})();
