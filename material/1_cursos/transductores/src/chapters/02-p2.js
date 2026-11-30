/* Parte II — Resistivos */
(function () {
  'use strict';
  const EM = window.EM, T = EM.tr, cd = EM.cd, PI = Math.PI, fx = EM.fix;

  EM.defineSim('pt-carga', function (sim) {
    const cv = sim.canvas({ aspect: 1.25 });
    EM.sl(sim, 'r', 'r = R_pot / R_carga', 0, 5, 0.05, 0.5);
    EM.sl(sim, 'N', 'Espiras (resolución)', 10, 500, 10, 500);
    EM.sl(sim, 'x', 'Posición del cursor', 0, 1, 0.005, 0.6);
    sim.out('v', 'V_o / V_s', { hl: true });
    sim.out('e', 'Error máximo de carga');
    sim.onDraw(() => {
      const p = sim.p, q = (x) => Math.round(x * p.N) / p.N, f = (x) => T.pot(q(x), p.r);
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 0, xmax: 1, ymin: 0, ymax: 1, ylabel: 'V_o / V_s', mb: 20 }, 0, 2);
      a.fn((x) => x, { color: '--ink-3', dash: [5, 4] }).fn(f, { color: '--accent', n: 1500 }).dot(p.x, f(p.x));
      let m = 0, at = 0;
      for (let i = 0; i <= 1000; i++) { const x = i / 1000, e = T.pot(x, p.r) - x; if (Math.abs(e) > Math.abs(m)) { m = e; at = x; } }
      const lim = Math.max(0.5, Math.abs(m) * 130);
      const b = EM.pl(cv, { xmin: 0, xmax: 1, ymin: -lim, ymax: 0.2 * lim, xlabel: 'posición x', ylabel: 'error (% FSO)' }, 1, 2);
      b.fn((x) => 100 * (T.pot(x, p.r) - x), { color: '--c2' });
      if (m) b.dot(at, 100 * m);
      sim.set('v', fx(f(p.x), 4));
      sim.set('e', fx(100 * m, 3) + ' % en x = ' + fx(at, 2));
    });
  });

  EM.defineSim('g-voladizo', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 'F', 'Fuerza en el extremo', -10, 10, 0.5, 5, 'N');
    EM.sl(sim, 'x', 'Posición de las galgas', 10, 180, 5, 30, 'mm');
    EM.sl(sim, 'G', 'Factor de galga', 1.8, 150, 0.1, 2.1);
    EM.sl(sim, 'dT', 'Cambio de temperatura', -30, 30, 1, 0, '°C');
    sim.seg('cfg', { label: 'Puente', options: [['quarter', '1/4'], ['half', '1/2'], ['full', 'Completo']], value: 'quarter' });
    sim.out('e', 'Deformación');
    sim.out('r', 'ΔR/R');
    sim.out('v', 'Salida con 5 V', { hl: true });
    sim.out('f', 'Fuerza que se leería');
    sim.onDraw(() => {
      const p = sim.p, L = 0.2, b = 0.02, h = 0.002, E = 70e9, xg = p.x / 1000;
      const eps = T.cantStrain(p.F, L, xg, b, h, E), d = p.G * eps;
      /* deformación térmica aparente común a todas las galgas: 11 µε/°C */
      const dT = p.G * 11e-6 * p.dT;
      const arm = (s) => 1 + s * d + dT;
      const vo = p.cfg === 'quarter' ? T.bridge(1, arm(1), 1, 1) : p.cfg === 'half' ? T.bridge(arm(-1), arm(1), 1, 1) : T.bridge(arm(-1), arm(1), arm(1), arm(-1));
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -30, x1: 230, y0: -60, y1: 60 });
      const w = (xm) => { const s = xm / 1000; return -1000 * (p.F * s * s * (3 * L - s)) / (6 * E * (b * h ** 3) / 12); };
      const xs = EM.range(41, 0, 200);
      const top = xs.map((x) => [x, w(x) + 3]), bot = xs.map((x) => [x, w(x) - 3]).reverse();
      cd.fill(v, [[-20, -30], [0, -30], [0, 30], [-20, 30]], { color: '--surface-3' });
      cd.fill(v, top.concat(bot), { color: '--surface-3' });
      const col = (e) => (e > 0 ? '--c1' : '--c2');
      const gauge = (side) => cd.path(v, EM.range(9, p.x - 12, p.x + 12).map((x) => [x, w(x) + side * 4.6]), { color: col(side * eps), width: 5 });
      gauge(1);
      if (p.cfg !== 'quarter') gauge(-1);
      const tip = [200, w(200)];
      if (p.F) EM.draw.arrow(cv.ctx, v.X(200), v.Y(tip[1] + Math.sign(p.F) * (12 + 2.5 * Math.abs(p.F))), v.X(200), v.Y(tip[1] + Math.sign(p.F) * 4), { color: '--accent', width: 2.5 });
      cd.text(v, [p.x, 48], 'galga (azul: tracción, rojo: compresión)', { size: 11.5 });
      const n = p.cfg === 'quarter' ? 1 : p.cfg === 'half' ? 2 : 4;
      const read = (vo * 4) / (n * p.G) / (T.cantStrain(1, L, xg, b, h, E));
      sim.set('e', fx(eps * 1e6, 0) + ' µε');
      sim.set('r', fx(d * 100, 3) + ' %');
      sim.set('v', fx(5000 * vo, 3) + ' mV');
      sim.set('f', fx(read, 2) + ' N');
    });
  });

  EM.defineSim('g-roseta', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 'a', 'ε a 0°', -1000, 1000, 10, 800, 'µε');
    EM.sl(sim, 'b', 'ε a 45°', -1000, 1000, 10, 300, 'µε');
    EM.sl(sim, 'c', 'ε a 90°', -1000, 1000, 10, -200, 'µε');
    sim.out('p', 'ε₁ · ε₂', { hl: true });
    sim.out('t', 'Dirección de ε₁ desde la galga a');
    sim.onDraw(() => {
      const p = sim.p, C = (p.a + p.c) / 2, ex = (p.a - p.c) / 2, ey = p.b - C, R = Math.hypot(ex, ey);
      const m = Math.max(Math.abs(C) + R, 100) * 1.25;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -m, x1: m, y0: -m / 1.6, y1: m / 1.6 });
      cd.line(v, [-m, 0], [m, 0], { color: '--axis' });
      cd.line(v, [0, -m], [0, m], { color: '--axis' });
      cd.circle(v, [C, 0], R, { fill: 'none', color: '--accent', width: 2 });
      const A = [p.a, -ey], Cc = [p.c, ey];
      cd.line(v, A, Cc, { color: '--ink-3', dash: [4, 4] });
      cd.circle(v, A, 4, { px: true, fill: '--c1' }); cd.circle(v, Cc, 4, { px: true, fill: '--c2' });
      cd.text(v, A, 'a', { dy: 14 }); cd.text(v, Cc, 'c', { dy: -14 });
      cd.text(v, [C + R, 0], 'ε_1', { dx: 12, dy: -10 }); cd.text(v, [C - R, 0], 'ε_2', { dx: -12, dy: -10 });
      cd.text(v, [m * 0.8, 0], 'ε (µε)', { dy: 14, color: '--ink-3' });
      sim.set('p', fx(C + R, 0) + ' · ' + fx(C - R, 0) + ' µε');
      sim.set('t', fx((0.5 * Math.atan2(ey, ex) * 180) / PI, 1) + '°');
    });
  });

  EM.defineSim('p-puente', function (sim) {
    const cv = sim.canvas({ aspect: 1.25 });
    EM.sl(sim, 'd', 'δ máximo = ΔR/R', 0.002, 1, 0.002, 0.2);
    sim.out('q', 'Salida en δ máximo: 1/4 · 1/2 · completo');
    sim.out('nl', 'Error del cuarto de puente respecto de δ/4', { hl: true });
    sim.onDraw(() => {
      const D = sim.p.d;
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: -D, xmax: D, ymin: -D, ymax: D, ylabel: 'V_o / V_s', mb: 20 }, 0, 2);
      const cfg = [['quarter', '--c1', '1/4'], ['half', '--c3', '1/2'], ['full', '--accent', 'completo']];
      cfg.forEach(([c, col]) => a.fn((d) => T.bridgeCfg(c, d), { color: col }));
      a.legend(cfg.map(([, color, label]) => ({ color, label })), 'tl');
      const err = (d) => (d === 0 ? 0 : 100 * (T.bridgeCfg('quarter', d) / (d / 4) - 1));
      const m = Math.max(Math.abs(err(D)), Math.abs(err(-D === -1 ? -0.99 : -D))) * 1.1 || 1;
      const b = EM.pl(cv, { xmin: -D, xmax: D, ymin: -m, ymax: m, xlabel: 'δ', ylabel: 'error 1/4 (%)' }, 1, 2);
      b.fn(err, { color: '--c2', from: -0.99 * Math.min(D, 1) });
      sim.set('q', ['quarter', 'half', 'full'].map((c) => fx(T.bridgeCfg(c, D), 4)).join(' · '));
      sim.set('nl', fx(err(D), 2) + ' %');
    });
  });

  EM.defineSim('p-hilos', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'L', 'Longitud del cable', 1, 200, 1, 20, 'm');
    EM.sl(sim, 'S', 'Sección del conductor', 0.14, 2.5, 0.02, 0.5, 'mm²');
    EM.sl(sim, 'dr', 'Desajuste entre hilos (3 hilos)', 0, 5, 0.1, 1, '%');
    EM.sl(sim, 't', 'Temperatura medida', -50, 400, 1, 100, '°C');
    sim.out('r', 'Resistencia por hilo');
    sim.out('e2', 'Error a 2 hilos', { hl: true });
    sim.out('e3', 'Error a 3 hilos');
    sim.out('e4', 'Error a 4 hilos');
    sim.onDraw(() => {
      const p = sim.p, rl = (1.72e-8 * p.L) / (p.S * 1e-6), dr = (rl * p.dr) / 100;
      const e = (w, L) => T.rtdWires(p.t, w, (1.72e-8 * L) / (p.S * 1e-6), (1.72e-8 * L * p.dr) / 100 / (p.S * 1e-6)) - p.t;
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0.5, xmax: 200, ymin: 0.001, ymax: 100, xlog: true, ylog: true, xlabel: 'longitud del cable (m)', ylabel: 'error (°C)' });
      pl.fn((L) => e(2, L), { color: '--c2' }).fn((L) => e(3, L), { color: '--accent' }).vline(p.L);
      pl.legend([{ label: '2 hilos', color: '--c2' }, { label: '3 hilos', color: '--accent' }], 'tl');
      sim.set('r', fx(rl, 3) + ' Ω');
      sim.set('e2', fx(e(2, p.L), 2) + ' °C');
      sim.set('e3', fx(T.rtdWires(p.t, 3, rl, dr) - p.t, 3) + ' °C');
      sim.set('e4', '0 °C (la corriente y la medida van por pares separados)');
    });
  });

  EM.defineSim('rt-curva', function (sim) {
    const cv = sim.canvas({ aspect: 1.2 });
    EM.sl(sim, 't', 'Temperatura', -200, 850, 1, 100, '°C');
    sim.seg('cl', { label: 'Clase', options: [['AA', 'AA'], ['A', 'A'], ['B', 'B'], ['C', 'C']], value: 'A' });
    sim.out('R', 'R de la Pt100', { hl: true });
    sim.out('S', 'Sensibilidad local');
    sim.out('lin', 'Error de usar R = R₀(1 + αt)');
    sim.out('tol', 'Tolerancia de la clase');
    sim.onDraw(() => {
      const t = sim.p.t, alpha = (T.rtd(100) - 100) / 10000;
      const tol = { AA: [0.1, 0.0017], A: [0.15, 0.002], B: [0.3, 0.005], C: [0.6, 0.01] }[sim.p.cl];
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: -200, xmax: 850, ymin: 0, ymax: 420, ylabel: 'R (Ω)', mb: 20 }, 0, 2);
      a.fn((x) => 100 * (1 + alpha * x), { color: '--ink-3', dash: [5, 4] }).fn((x) => T.rtd(x), { color: '--accent' }).dot(t, T.rtd(t));
      const err = (x) => (T.rtd(x) - 100) / (100 * alpha) - x;
      const b = EM.pl(cv, { xmin: -200, xmax: 850, ymin: -45, ymax: 10, xlabel: 't (°C)', ylabel: 'error (°C)' }, 1, 2);
      b.fn(err, { color: '--c2' }).fn((x) => tol[0] + tol[1] * Math.abs(x), { color: '--c3' }).fn((x) => -tol[0] - tol[1] * Math.abs(x), { color: '--c3' }).vline(t);
      b.legend([{ label: 'error lineal', color: '--c2' }, { label: '± tolerancia', color: '--c3' }], 'bl');
      sim.set('R', fx(T.rtd(t), 3) + ' Ω');
      sim.set('S', fx(T.rtd(t + 0.5) - T.rtd(t - 0.5), 4) + ' Ω/°C');
      sim.set('lin', fx(err(t), 2) + ' °C');
      sim.set('tol', '± ' + fx(tol[0] + tol[1] * Math.abs(t), 2) + ' °C');
    });
  });

  EM.defineSim('rt-auto', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'I', 'Corriente', 0.1, 10, 0.1, 1, 'mA');
    EM.sl(sim, 'd', 'Factor de disipación δ', 1, 100, 1, 2, 'mW/K');
    EM.sl(sim, 'vn', 'Ruido de la electrónica (rms)', 0.1, 20, 0.1, 2, 'µV');
    sim.out('dt', 'Autocalentamiento', { hl: true });
    sim.out('n', 'Ruido en temperatura');
    sim.out('o', 'Corriente que minimiza la suma');
    sim.onDraw(() => {
      const p = sim.p;
      const heat = (mA) => T.selfHeat((x) => T.rtd(x), 100, mA / 1000, p.d / 1000);
      const noise = (mA) => (p.vn * 1e-6) / ((mA / 1000) * 0.379);
      const tot = (mA) => Math.hypot(heat(mA), noise(mA));
      let best = 0.1;
      for (let i = 1; i <= 600; i++) { const I = 0.1 * Math.pow(100, i / 600); if (tot(I) < tot(best)) best = I; }
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0.1, xmax: 10, ymin: 1e-4, ymax: 10, xlog: true, ylog: true, xlabel: 'corriente (mA)', ylabel: 'error (°C)' });
      pl.fn(heat, { color: '--c2' }).fn(noise, { color: '--c1' }).fn(tot, { color: '--accent' }).vline(p.I).dot(best, tot(best));
      pl.legend([{ label: 'autocalentamiento', color: '--c2' }, { label: 'ruido', color: '--c1' }, { label: 'total (cuadrático)', color: '--accent' }], 'tl');
      sim.set('dt', fx(heat(p.I), 3) + ' °C');
      sim.set('n', EM.si(noise(p.I), '°C') + ' rms');
      sim.set('o', fx(best, 2) + ' mA');
    });
  });

  EM.defineSim('tm-sh', function (sim) {
    const cv = sim.canvas({ aspect: 1.25 });
    EM.sl(sim, 'Bc', 'Variación de B con 1/T del sensor «real»', 0, 3, 0.1, 1.5);
    EM.sl(sim, 't1', 'Punto de calibración bajo', -40, 10, 1, 0, '°C');
    EM.sl(sim, 't3', 'Punto de calibración alto', 40, 125, 1, 70, '°C');
    sim.out('b', 'Error máximo modelo beta', { hl: true });
    sim.out('s', 'Error máximo Steinhart–Hart');
    sim.onDraw(() => {
      const p = sim.p;
      /* sensor simulado: 1/T cuadrática y cúbica en ln R, con término que beta no puede seguir */
      const real = (t) => {
        const u = 1 / (t + 273.15) - 1 / 298.15;
        return 10000 * Math.exp(3950 * u - p.Bc * 1e5 * u * u);
      };
      const pts = [p.t1, 25, p.t3].map((t) => [t, real(t)]);
      const c = T.shFit(pts);
      const Bfit = Math.log(pts[2][1] / pts[1][1]) / (1 / (p.t3 + 273.15) - 1 / 298.15);
      const eb = (t) => T.ntcInv(real(t), 10000, Bfit) - t, es = (t) => T.shTemp(real(t), c) - t;
      let mb = 0, ms = 0;
      for (let t = -40; t <= 125; t++) { mb = Math.max(mb, Math.abs(eb(t))); ms = Math.max(ms, Math.abs(es(t))); }
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: -40, xmax: 125, ymin: 100, ymax: 1e6, ylog: true, ylabel: 'R (Ω)', mb: 20 }, 0, 2);
      a.fn(real, { color: '--accent' });
      pts.forEach(([t, R]) => a.dot(t, R, { color: '--ink' }));
      const lim = Math.max(mb, ms, 0.05) * 1.15;
      const b = EM.pl(cv, { xmin: -40, xmax: 125, ymin: -lim, ymax: lim, xlabel: 't (°C)', ylabel: 'error (°C)' }, 1, 2);
      b.fn(eb, { color: '--c2' }).fn(es, { color: '--c3' });
      b.legend([{ label: 'beta', color: '--c2' }, { label: 'Steinhart–Hart', color: '--c3' }], 'tl');
      sim.set('b', fx(mb, 3) + ' °C');
      sim.set('s', fx(ms, 3) + ' °C');
    });
  });

  EM.defineSim('tm-lin', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'R', 'Resistencia fija del divisor', 0.5, 50, 0.1, 7.4, 'kΩ');
    EM.sl(sim, 'a', 'Rango: desde', -20, 30, 1, 0, '°C');
    EM.sl(sim, 'b', 'hasta', 40, 120, 1, 50, '°C');
    sim.out('nl', 'No linealidad (mejor recta)', { hl: true });
    sim.out('s', 'Sensibilidad media');
    sim.out('o', 'R que pone la inflexión en el centro');
    sim.onDraw(() => {
      const p = sim.p, v = (t) => (p.R * 1000) / (p.R * 1000 + T.ntc(t, 10000, 3950));
      const xs = EM.range(80, p.a, p.b), ys = xs.map(v), r = T.linearity(xs, ys, 'best');
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: -20, xmax: 120, ymin: 0, ymax: 1, xlabel: 't (°C)', ylabel: 'V_o / V_s' });
      pl.band(p.a, p.b).fn(v, { color: '--accent' }).fn((t) => r.a + r.b * t, { color: '--ink-3', dash: [5, 4], from: p.a, to: p.b });
      sim.set('nl', fx(r.pct, 2) + ' % del FSO');
      sim.set('s', fx((1000 * (v(p.b) - v(p.a))) / (p.b - p.a), 3) + ' mV/V por °C');
      sim.set('o', fx(T.ntcLinR((p.a + p.b) / 2, 10000, 3950) / 1000, 2) + ' kΩ');
    });
  });
})();
