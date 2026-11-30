/* Parte I — Fundamentos */
(function () {
  'use strict';
  const EM = window.EM, T = EM.tr, PI = Math.PI, fx = EM.fix;

  EM.defineSim('q-mapa', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    const D = ['mecánico', 'térmico', 'eléctrico', 'magnético', 'radiante', 'químico'];
    const EX = [
      ['palanca, resorte', 'rozamiento', 'galga, piezoeléctrico', 'magnetoestrictivo', 'fotoelástico', 'mecanoquímico'],
      ['bimetal', 'aleta, disipador', 'termopar, RTD', 'termomagnético', 'cámara térmica', 'pirólisis'],
      ['motor, altavoz', 'calefactor, Peltier', 'amplificador', 'electroimán', 'LED', 'electrólisis'],
      ['solenoide, brújula', 'magnetocalórico', 'Hall, bobina captadora', 'transformador', 'Faraday (óptico)', 'separación magnética'],
      ['radiómetro', 'bolómetro', 'fotodiodo, célula solar', 'magnetoóptico', 'fibra, fósforo', 'fotografía'],
      ['músculo artificial', 'calorimétrico', 'pH, electroquímico', 'resonancia (RMN)', 'quimioluminiscencia', 'reactor']
    ];
    const opts = D.map((d, i) => [i, d]);
    sim.select('in', { label: 'Dominio de entrada', options: opts, value: 1 });
    sim.select('out', { label: 'Dominio de salida', options: opts, value: 2 });
    sim.out('ex', 'Ejemplos', { hl: true });
    sim.onDraw(() => {
      EM.draw.clear(cv);
      const i = +sim.p.in, j = +sim.p.out, w = cv.w, h = cv.h;
      D.forEach((d, k) => {
        const y = ((k + 0.5) * h) / 6;
        EM.box(cv.ctx, w * 0.16, y, w * 0.24, h / 7.5, d, { on: k === i });
        EM.box(cv.ctx, w * 0.84, y, w * 0.24, h / 7.5, d, { on: k === j });
      });
      EM.draw.arrow(cv.ctx, w * 0.29, ((i + 0.5) * h) / 6, w * 0.71, ((j + 0.5) * h) / 6, { color: '--accent', width: 3 });
      EM.text(cv.ctx, EX[i][j], w / 2, ((i + j + 1) * h) / 12 - 12, { align: 'center', size: 13, halo: true });
      sim.set('ex', EX[i][j]);
    });
  });

  EM.defineSim('q-cadena', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 't', 'Temperatura', -50, 400, 1, 100, '°C');
    EM.sl(sim, 'I', 'Corriente de excitación', 0.1, 5, 0.1, 1, 'mA');
    EM.sl(sim, 'G', 'Ganancia', 1, 100, 1, 20);
    EM.sl(sim, 'bits', 'Bits del conversor (0–3,3 V)', 8, 24, 1, 12);
    sim.out('v', 'Tensión al conversor');
    sim.out('n', 'Cuenta digital', { hl: true });
    sim.out('r', 'Resolución en temperatura');
    sim.onDraw(() => {
      const p = sim.p, V = (t) => T.rtd(t) * p.I * 1e-3 * p.G;
      const v = V(p.t), q = T.quantize(v, p.bits, 0, 3.3);
      EM.draw.clear(cv);
      const w = cv.w, names = ['T|' + p.t + ' °C', 'Pt100|' + fx(T.rtd(p.t), 1) + ' Ω', '×I|' + fx(T.rtd(p.t) * p.I, 1) + ' mV', '×G|' + fx(v, 3) + ' V', 'ADC|' + q.code];
      names.forEach((s, i) => {
        const x = ((i + 0.5) * w) / 5;
        EM.box(cv.ctx, x, 30, w / 6.2, 40, s, { on: i === 4 });
        if (i < 4) EM.draw.arrow(cv.ctx, x + w / 12.4, 30, x + w / 5 - w / 12.4, 30, {});
      });
      const pl = new EM.Plot(cv.ctx, { x: 0, y: 60, w, h: cv.h - 60, xmin: -50, xmax: 400, ymin: 0, ymax: 4.5, xlabel: 'T (°C)', ylabel: 'V al conversor' }).frame();
      pl.hline(3.3, { label: 'fondo de escala 3,3 V', color: '--c2' });
      pl.fn(V, { color: '--accent' }).dot(p.t, v);
      sim.set('v', fx(v, 4) + ' V' + (v > 3.3 ? ' (saturado)' : ''));
      sim.set('n', q.code + ' de ' + (2 ** p.bits - 1));
      const S = (V(p.t + 0.5) - V(p.t - 0.5));
      sim.set('r', EM.si(q.lsb / S, '°C') + ' por cuenta');
    });
  });

  EM.defineSim('e-lineal', function (sim) {
    const cv = sim.canvas({ aspect: 1.25 });
    sim.seg('m', { label: 'Recta de referencia', options: [['best', 'Mejor'], ['terminal', 'Terminal'], ['zero', 'Base cero']], value: 'terminal' });
    EM.sl(sim, 'c2', 'Curvatura cuadrática', -0.3, 0.3, 0.01, 0.15);
    EM.sl(sim, 'c3', 'Término en S (cúbico)', -0.6, 0.6, 0.02, 0);
    sim.out('p', 'No linealidad', { hl: true });
    sim.out('all', 'Mejor · terminal · base cero');
    sim.onDraw(() => {
      const p = sim.p, f = (x) => x + p.c2 * x * (1 - x) + p.c3 * x * (1 - x) * (x - 0.5);
      const xs = EM.range(101, 0, 1), ys = xs.map(f), r = T.linearity(xs, ys, p.m);
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 0, xmax: 1, ymin: -0.05, ymax: 1.1, ylabel: 'salida / FSO', mb: 20 }, 0, 2);
      a.fn(f, { color: '--ink' }).fn((x) => r.a + r.b * x, { color: '--accent', dash: [6, 4] });
      const dev = ys.map((y, i) => 100 * (y - r.a - r.b * xs[i]));
      const m = Math.max(1, ...dev.map(Math.abs)) * 1.15;
      const b = EM.pl(cv, { xmin: 0, xmax: 1, ymin: -m, ymax: m, ylabel: 'desviación (%)', xlabel: 'entrada / intervalo' }, 1, 2);
      b.xy(xs, dev, { color: '--c2', fill: '--c2' }).dot(r.at, (100 * r.max) / (Math.max(...ys) - Math.min(...ys)));
      sim.set('p', fx(r.pct, 2) + ' % del FSO');
      sim.set('all', ['best', 'terminal', 'zero'].map((k) => fx(T.linearity(xs, ys, k).pct, 2)).join(' · ') + ' %');
    });
  });

  EM.defineSim('e-hist', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'h', 'Ancho de histéresis (juego)', 0, 0.2, 0.01, 0.08);
    EM.sl(sim, 'dz', 'Zona muerta inicial', 0, 0.2, 0.01, 0.03);
    EM.sl(sim, 's', 'Ruido de repetibilidad', 0, 0.03, 0.001, 0.005);
    sim.out('h', 'Histéresis máxima', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, r = T.rng(5);
      let y = 0;
      /* operador de juego (backlash) tras una zona muerta */
      const go = (x) => { const u = Math.max(0, x - p.dz); y = Math.min(u + p.h / 2, Math.max(u - p.h / 2, y)); return y + p.s * r.n(); };
      const up = EM.range(81, 0, 1), down = up.slice().reverse();
      const yu = up.map(go), yd = down.map(go);
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 1, ymin: -0.1, ymax: 1.05, xlabel: 'entrada', ylabel: 'salida' });
      pl.xy(up, yu, { color: '--c1' }).xy(down, yd, { color: '--c2' });
      pl.legend([{ label: 'subiendo', color: '--c1' }, { label: 'bajando', color: '--c2' }], 'tl');
      let m = 0;
      for (let i = 0; i < 81; i++) m = Math.max(m, Math.abs(yd[80 - i] - yu[i]));
      const fso = Math.max(...yu) - Math.min(...yu);
      sim.set('h', fx((100 * m) / fso, 1) + ' % del FSO');
    });
  });

  EM.defineSim('d-primero', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.seg('f', { label: 'Entrada', options: [['step', 'Escalón'], ['ramp', 'Rampa'], ['sin', 'Seno']], value: 'step' });
    EM.sl(sim, 'tau', 'Constante de tiempo τ', 0.2, 10, 0.1, 2, 's');
    EM.sl(sim, 'f0', 'Frecuencia del seno', 0.01, 0.5, 0.01, 0.1, 'Hz');
    sim.check('comp', { label: 'Compensar (y + τ·dy/dt) con ruido', value: false });
    sim.out('e', 'Atenuación y retardo del seno', { hl: true });
    sim.onDraw(() => {
      const p = sim.p;
      const x = (t) => (p.f === 'step' ? (t < 2 ? 0 : 1) : p.f === 'ramp' ? t / 30 : Math.sin(2 * PI * p.f0 * t));
      const dt = 0.01, ts = [], xs = [], ys = [], cs = [], r = T.rng(2);
      let y = x(0), prev = y;
      for (let i = 0; i <= 3000; i++) {
        const t = i * dt;
        if (i) y += (x(t - dt / 2) - y) * (1 - Math.exp(-dt / p.tau));
        if (i % 5 === 0) {
          const m = y + 0.002 * r.n();
          ts.push(t); xs.push(x(t)); ys.push(y);
          cs.push(i ? m + (p.tau * (m - prev)) / 0.05 : m);
          prev = m;
        }
      }
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 30, ymin: -1.2, ymax: 1.4, xlabel: 't (s)', ylabel: 'valor' });
      if (p.comp) pl.xy(ts, cs, { color: '--c3', width: 1 });
      pl.xy(ts, xs, { color: '--ink' }).xy(ts, ys, { color: '--accent' });
      pl.legend([{ label: 'entrada', color: '--ink' }, { label: 'sensor', color: '--accent' }].concat(p.comp ? [{ label: 'compensada', color: '--c3' }] : []), 'tl');
      const h = T.freq1(2 * PI * p.f0, p.tau);
      sim.set('e', '|H| = ' + fx(h.mag, 3) + ' · retardo ' + fx(-h.ph / (2 * PI * p.f0), 2) + ' s');
    });
  });

  EM.defineSim('d-segundo', function (sim) {
    const cv = sim.canvas({ aspect: 1 });
    EM.sl(sim, 'z', 'Amortiguamiento ζ', 0.05, 2, 0.01, 0.2);
    EM.sl(sim, 'fn', 'Frecuencia natural f_n', 1, 100, 1, 10, 'Hz');
    EM.sl(sim, 'err', 'Tolerancia de banda plana', 1, 20, 1, 5, '%');
    sim.out('mp', 'Sobrepaso');
    sim.out('bw', 'Banda plana hasta', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, wn = 2 * PI * p.fn;
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 0, xmax: 6 / p.fn, ymin: 0, ymax: 2, xlabel: 't (s)', ylabel: 'escalón' }, 0, 3);
      a.hline(1).fn((t) => T.step2(t, wn, p.z), { color: '--accent' });
      const r = T.flatBand(p.z, p.err / 100);
      const b = EM.pl(cv, { xmin: 0.1, xmax: 10, ymin: 0.01, ymax: 12, xlog: true, ylog: true, ylabel: '|H|', mb: 24 }, 1, 3);
      b.band(0.1, Math.max(0.1, r), { color: '--c3' }).hline(1).fn((u) => T.freq2(u, 1, p.z).mag, { color: '--accent' });
      const c = EM.pl(cv, { xmin: 0.1, xmax: 10, ymin: -185, ymax: 5, xlog: true, ylabel: 'fase (°)', xlabel: 'f / f_n', yticks: [-180, -90, 0] }, 2, 3);
      c.fn((u) => (T.freq2(u, 1, p.z).ph * 180) / PI, { color: '--c1' });
      sim.set('mp', fx(100 * T.overshoot(p.z), 1) + ' %');
      sim.set('bw', fx(r * p.fn, 2) + ' Hz (' + fx(r, 3) + ' f_n)');
    });
  });

  EM.defineSim('i-ajuste', function (sim) {
    const cv = sim.canvas({ aspect: 1.2 });
    EM.sl(sim, 'n', 'Número de puntos', 3, 30, 1, 8);
    EM.sl(sim, 's', 'Ruido de las lecturas', 0.05, 3, 0.05, 0.8);
    EM.sl(sim, 'c', 'Curvatura real del sensor', 0, 8, 0.5, 0);
    EM.sl(sim, 'seed', 'Repetición del experimento', 1, 50, 1, 1);
    sim.out('b', 'Pendiente b ± u(b)', { hl: true });
    sim.out('a', 'Ordenada a ± u(a)');
    sim.out('r', 'R²');
    sim.onDraw(() => {
      const p = sim.p, rn = T.rng(p.seed * 97);
      const xs = EM.range(p.n, 5, 95);
      const ys = xs.map((x) => 2 + 0.4 * x + p.c * (4 * (x / 100) * (1 - x / 100) - 0.67) + p.s * rn.n());
      const f = T.linfit(xs, ys);
      const tq = T.tQuantile(p.n - 2, 0.95);
      const band = (x) => tq * f.s * Math.sqrt(1 / f.n + (x - f.mx) ** 2 / f.sxx);
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 0, xmax: 100, ymin: -5, ymax: 48, ylabel: 'lectura', mb: 20 }, 0, 2);
      a.fn((x) => f.a + f.b * x, { color: '--accent' });
      a.fn((x) => f.a + f.b * x + band(x), { color: '--accent', dash: [4, 4], width: 1 }).fn((x) => f.a + f.b * x - band(x), { color: '--accent', dash: [4, 4], width: 1 });
      xs.forEach((x, i) => a.dot(x, ys[i], { r: 3.5, color: '--ink' }));
      const res = xs.map((x, i) => ys[i] - f.a - f.b * x), m = Math.max(0.5, ...res.map(Math.abs)) * 1.2;
      const b = EM.pl(cv, { xmin: 0, xmax: 100, ymin: -m, ymax: m, ylabel: 'residuo', xlabel: 'valor del patrón' }, 1, 2);
      xs.forEach((x, i) => b.dot(x, res[i], { r: 3.5, color: '--c2' }));
      const my = T.mean(ys), sst = ys.reduce((s, y) => s + (y - my) ** 2, 0), sse = res.reduce((s, v) => s + v * v, 0);
      sim.set('b', fx(f.b, 4) + ' ± ' + fx(f.ub, 4));
      sim.set('a', fx(f.a, 2) + ' ± ' + fx(f.ua, 2));
      sim.set('r', fx(1 - sse / sst, 5));
    });
  });

  EM.defineSim('i-mc', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 'x', 'x medido', 0, 0.9, 0.01, 0.5);
    EM.sl(sim, 'ux', 'u(x)', 0.005, 0.1, 0.005, 0.03);
    sim.seg('d', { label: 'Distribución de x', options: [['n', 'Normal'], ['r', 'Uniforme']], value: 'n' });
    sim.out('l', 'GUM lineal');
    sim.out('m', 'Monte Carlo', { hl: true });
    sim.out('i', 'Intervalo 95 % (MC)');
    sim.onDraw(() => {
      const p = sim.p, f = (v) => 1 / (1 - v[0]);
      const g = T.gum(f, [p.x], [p.ux]), mc = T.monteCarlo(f, [p.x], [p.ux], [p.d], 20000);
      const lo = g.y - 4 * g.uc, hi = g.y + 5 * g.uc, nb = 60, h = new Array(nb).fill(0), dw = (hi - lo) / nb;
      for (const y of mc.ys) { const k = Math.floor((y - lo) / dw); if (k >= 0 && k < nb) h[k]++; }
      const dens = h.map((c) => c / (mc.ys.length * dw)), gauss = (y) => Math.exp(-0.5 * ((y - g.y) / g.uc) ** 2) / (g.uc * Math.sqrt(2 * PI));
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: lo, xmax: hi, ymin: 0, ymax: 1.25 * Math.max(...dens, gauss(g.y)), xlabel: 'y', ylabel: 'densidad' });
      dens.forEach((d, k) => { const x0 = pl.X(lo + k * dw), x1 = pl.X(lo + (k + 1) * dw); cv.ctx.fillStyle = EM.alpha('--accent', 0.4); cv.ctx.fillRect(x0, pl.Y(d), x1 - x0 - 1, pl.Y(0) - pl.Y(d)); });
      pl.fn(gauss, { color: '--ink' }).vline(mc.lo, { color: '--c2' }).vline(mc.hi, { color: '--c2' }).vline(g.y - 1.96 * g.uc, { color: '--c1' }).vline(g.y + 1.96 * g.uc, { color: '--c1' });
      pl.legend([{ label: 'Monte Carlo', color: '--accent', kind: 'sq' }, { label: 'normal de la GUM', color: '--ink' }, { label: '95 % MC', color: '--c2', dash: [5, 4] }, { label: '±1,96 u_c', color: '--c1', dash: [5, 4] }]);
      sim.set('l', fx(g.y, 3) + ', u = ' + fx(g.uc, 3));
      sim.set('m', fx(mc.y, 3) + ', u = ' + fx(mc.u, 3));
      sim.set('i', '[' + fx(mc.lo, 3) + ' ; ' + fx(mc.hi, 3) + ']');
    });
  });

  EM.defineSim('r-bobina', function (sim) {
    const cv = sim.canvas({ aspect: 1.25 });
    EM.sl(sim, 'Bl', 'Factor de fuerza Bl', 0, 12, 0.5, 7, 'T·m');
    EM.sl(sim, 'm', 'Masa móvil', 5, 60, 1, 14, 'g');
    EM.sl(sim, 'k', 'Rigidez', 300, 5000, 50, 1400, 'N/m');
    EM.sl(sim, 'c', 'Amortiguamiento mecánico', 0.2, 5, 0.1, 1.1, 'N·s/m');
    sim.out('f', 'Resonancia mecánica', { hl: true });
    sim.out('z', '|Z| en resonancia');
    sim.onDraw(() => {
      const p = sim.p, q = { Re: 6.2, Le: 4e-4, Bl: p.Bl, m: p.m / 1000, c: p.c, k: p.k };
      const f0 = Math.sqrt(q.k / q.m) / (2 * PI), Z = (f) => T.coilZ(2 * PI * f, q).Z;
      const zmax = Math.max(20, T.cx.abs(Z(f0)) * 1.2);
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 10, xmax: 5000, ymin: 0, ymax: zmax, xlog: true, ylabel: '|Z| (Ω)', mb: 22 }, 0, 2);
      a.fn((f) => T.cx.abs(Z(f)), { color: '--accent', n: 800 }).vline(f0, { label: 'f₀' });
      const b = EM.pl(cv, { xmin: 10, xmax: 5000, ymin: -90, ymax: 90, xlog: true, ylabel: 'fase (°)', xlabel: 'f (Hz)', yticks: [-90, -45, 0, 45, 90] }, 1, 2);
      b.fn((f) => (T.cx.arg(Z(f)) * 180) / PI, { color: '--c1', n: 800 }).vline(f0);
      sim.set('f', fx(f0, 1) + ' Hz');
      sim.set('z', fx(T.cx.abs(Z(f0)), 1) + ' Ω');
    });
  });

  EM.defineSim('n-filtro', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'N', 'Muestras promediadas (ventana)', 1, 200, 1, 10);
    EM.sl(sim, 's', 'Ruido rms', 0.05, 1, 0.05, 0.3);
    sim.out('sr', 'Ruido tras promediar', { hl: true });
    sim.out('d', 'Retardo del promedio');
    sim.onDraw(() => {
      const p = sim.p, r = T.rng(11), fs = 200, n = 1600;
      const sig = (t) => (t > 2 && t < 5 ? 1 : 0) + 0.3 * Math.sin(2 * PI * 0.3 * t);
      const t = [], x = [], y = [], noise = [], q = [];
      let sum = 0, sn = 0;
      for (let i = 0; i < n; i++) {
        const ti = i / fs, e = p.s * r.n(), v = sig(ti) + e;
        q.push([v, e]); sum += v; sn += e;
        if (q.length > p.N) { const o = q.shift(); sum -= o[0]; sn -= o[1]; }
        t.push(ti); x.push(v); y.push(sum / q.length); if (i >= p.N) noise.push(sn / q.length);
      }
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 8, ymin: -1.2, ymax: 2.2, xlabel: 't (s)', ylabel: 'señal' });
      pl.xy(t, x, { color: '--ink-3', width: 0.8, alpha: 0.6 }).fn(sig, { color: '--ink', width: 1.2, n: 800 }).xy(t, y, { color: '--accent' });
      sim.set('sr', fx(T.std(noise), 4) + ' (teoría σ/√N = ' + fx(p.s / Math.sqrt(p.N), 4) + ')');
      sim.set('d', EM.si((p.N - 1) / 2 / fs, 's'));
    });
  });

  EM.defineSim('n-lockin', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'A', 'Amplitud de la señal (mV)', 0, 5, 0.1, 1);
    EM.sl(sim, 's', 'Ruido rms (mV)', 0, 20, 0.5, 5);
    EM.sl(sim, 'drift', 'Deriva de continua (mV)', 0, 20, 0.5, 8);
    EM.sl(sim, 'tau', 'Constante de tiempo del filtro', 0.05, 2, 0.05, 0.5, 's');
    sim.out('li', 'Amplitud recuperada (síncrona)', { hl: true });
    sim.out('dc', 'Lectura en continua');
    sim.onDraw(() => {
      const p = sim.p, r = T.rng(23), fs = 2000, f = 137, n = 8000;
      const t = [], x = [], out = [], dc = [];
      let y = 0, z = p.drift * 0 + p.A;
      const a = 1 - Math.exp(-1 / (fs * p.tau));
      for (let i = 0; i < n; i++) {
        const ti = i / fs, ref = Math.sin(2 * PI * f * ti), off = p.drift * (0.6 + 0.4 * Math.sin(1.3 * ti));
        const v = p.A * ref + off + p.s * r.n();
        y += a * (2 * v * ref - y);
        /* la misma señal medida en continua (excitación constante) */
        z += a * (p.A + off + p.s * r.n() - z);
        if (i % 8 === 0) { t.push(ti); x.push(v); out.push(y); dc.push(z); }
      }
      EM.draw.clear(cv);
      const m = p.A + p.drift + 2.5 * p.s + 1;
      const u = EM.pl(cv, { xmin: 0, xmax: 4, ymin: -m, ymax: m, ylabel: 'entrada (mV)', mb: 20 }, 0, 2);
      u.xy(t, x, { color: '--ink-3', width: 0.8 });
      const m2 = Math.max(p.A, ...dc) * 1.2 + 0.5;
      const v = EM.pl(cv, { xmin: 0, xmax: 4, ymin: -0.2 * m2, ymax: m2, ylabel: 'salida (mV)', xlabel: 't (s)' }, 1, 2);
      v.hline(p.A, { label: 'valor real' }).xy(t, out, { color: '--accent' }).xy(t, dc, { color: '--c2' });
      v.legend([{ label: 'síncrona', color: '--accent' }, { label: 'continua', color: '--c2' }], 'tr');
      sim.set('li', fx(out[out.length - 1], 2) + ' mV');
      sim.set('dc', fx(dc[dc.length - 1], 2) + ' mV');
    });
  });
})();
