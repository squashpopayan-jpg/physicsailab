/* Parte VIII — De la señal al dato */
(function () {
  'use strict';
  const EM = window.EM, T = EM.tr, PI = Math.PI, fx = EM.fix;

  EM.defineSim('ac-cmrr', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 'vd', 'Señal diferencial (pico)', 0, 20, 0.5, 5, 'mV');
    EM.sl(sim, 'vcm', 'Interferencia de modo común, 60 Hz (pico)', 0, 5, 0.1, 1, 'V');
    EM.sl(sim, 'cmrr', 'CMRR', 30, 140, 1, 60, 'dB');
    EM.sl(sim, 'Rg', 'R_g (R = 10 kΩ)', 20, 2000, 10, 200, 'Ω');
    sim.out('g', 'Ganancia', { hl: true });
    sim.out('e', 'Interferencia referida a la entrada');
    sim.out('s', 'Señal / interferencia');
    sim.onDraw(() => {
      const p = sim.p, G = T.inamp(10000, p.Rg), acm = G / Math.pow(10, p.cmrr / 20);
      const sig = (t) => G * p.vd * 1e-3 * Math.sin(2 * PI * 8 * t);
      const out = (t) => sig(t) + acm * p.vcm * Math.sin(2 * PI * 60 * t);
      const m = Math.max(G * p.vd * 1e-3 + acm * p.vcm, 0.1) * 1.15;
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 0.25, ymin: -m, ymax: m, xlabel: 't (s)', ylabel: 'salida (V)' });
      pl.fn(out, { color: '--accent', n: 900 }).fn(sig, { color: '--ink', width: 1.2 });
      pl.legend([{ label: 'salida', color: '--accent' }, { label: 'solo señal', color: '--ink' }]);
      const eq = p.vcm / Math.pow(10, p.cmrr / 20);
      sim.set('g', fx(G, 1));
      sim.set('e', EM.si(eq, 'V'));
      sim.set('s', eq > 0 ? fx(20 * Math.log10((p.vd * 1e-3) / eq), 1) + ' dB' : '∞');
    });
  });

  EM.defineSim('ac-filtro', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'n', 'Orden', 1, 8, 1, 2);
    sim.slider('fc', { label: 'Frecuencia de corte', min: 1, max: 10000, value: 100, log: true, fmt: (x) => EM.si(x, 'Hz') });
    sim.slider('f', { label: 'Frecuencia a evaluar', min: 1, max: 100000, value: 400, log: true, fmt: (x) => EM.si(x, 'Hz') });
    sim.out('a', 'Atenuación', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, db = (f) => 20 * Math.log10(T.butter(f, p.fc, p.n));
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 1, xmax: 1e5, ymin: -100, ymax: 5, xlog: true, xlabel: 'f (Hz)', ylabel: '|H| (dB)' });
      pl.hline(-3.01, { label: '−3 dB' }).vline(p.fc).fn(db, { color: '--accent' }).dot(p.f, db(p.f));
      sim.set('a', fx(db(p.f), 2) + ' dB');
    });
  });

  EM.defineSim('ad-alias', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'f', 'Frecuencia de la señal', 0.5, 30, 0.1, 9, 'Hz');
    EM.sl(sim, 'fs', 'Frecuencia de muestreo', 2, 60, 0.5, 10, 'Hz');
    sim.out('a', 'Frecuencia aparente', { hl: true });
    sim.out('n', '¿Cumple Nyquist?');
    sim.onDraw(() => {
      const p = sim.p, fa = T.alias(p.f, p.fs);
      const x = (t) => Math.sin(2 * PI * p.f * t);
      /* la senoide de frecuencia aparente que pasa por las mismas muestras */
      const k = Math.round(p.f / p.fs), sg = p.f - k * p.fs >= 0 ? 1 : -1;
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 2, ymin: -1.3, ymax: 1.6, xlabel: 't (s)', ylabel: 'amplitud' });
      pl.fn(x, { color: '--ink-3', width: 1, n: 1500 }).fn((t) => sg * Math.sin(2 * PI * fa * t), { color: '--accent', n: 900 });
      for (let i = 0; i / p.fs <= 2; i++) pl.dot(i / p.fs, x(i / p.fs), { color: '--c2', r: 3.5 });
      pl.legend([{ label: 'señal', color: '--ink-3' }, { label: 'reconstrucción aparente', color: '--accent' }, { label: 'muestras', color: '--c2', kind: 'dot' }]);
      sim.set('a', fx(fa, 2) + ' Hz');
      sim.set('n', p.fs > 2 * p.f ? 'sí' : 'no: aliasing');
    });
  });

  EM.defineSim('ad-cuant', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    EM.sl(sim, 'bits', 'Bits (rango 0–1 V)', 2, 10, 1, 4);
    EM.sl(sim, 'v', 'Valor constante de entrada', 0, 0.999, 0.001, 0.4, 'V');
    EM.sl(sim, 'd', 'Ruido añadido (rms, en LSB)', 0, 2, 0.05, 0);
    EM.sl(sim, 'N', 'Muestras promediadas', 1, 2000, 1, 200);
    sim.out('q', 'Una sola lectura');
    sim.out('m', 'Promedio', { hl: true });
    sim.out('e', 'Error del promedio (LSB)');
    sim.onDraw(() => {
      const p = sim.p, lsb = 1 / 2 ** p.bits, r = T.rng(12), xs = [], ys = [];
      let s = 0;
      for (let i = 1; i <= p.N; i++) {
        s += T.quantize(p.v + p.d * lsb * r.n(), p.bits, 0, 1).v;
        xs.push(i); ys.push((s / i - p.v) / lsb);
      }
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: Math.max(10, p.N), ymin: -1, ymax: 1, xlabel: 'muestras acumuladas', ylabel: 'error (LSB)' });
      pl.hline(0).xy(xs, ys, { color: '--accent' });
      sim.set('q', fx(T.quantize(p.v, p.bits, 0, 1).v, 5) + ' V');
      sim.set('m', fx(s / p.N, 5) + ' V');
      sim.set('e', fx(ys[ys.length - 1], 3));
    });
  });

  EM.defineSim('ad-sigma', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'A', 'Amplitud de entrada', 0, 0.9, 0.05, 0.6);
    EM.sl(sim, 'M', 'Longitud del filtro promediador', 4, 128, 4, 32);
    sim.out('e', 'Error rms tras filtrar', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, n = 1024, u = Array.from({ length: n }, (_, i) => p.A * Math.sin((2 * PI * i) / 512));
      const y = T.sigmaDelta(u), f = [], idx = [];
      let s = 0, e = 0, c = 0;
      for (let i = 0; i < n; i++) {
        s += y[i];
        if (i >= p.M) s -= y[i - p.M];
        f.push(s / Math.min(i + 1, p.M)); idx.push(i);
        /* el promediador retrasa (M−1)/2 muestras */
        if (i >= p.M) { const ref = p.A * Math.sin((2 * PI * (i - (p.M - 1) / 2)) / 512); e += (f[i] - ref) ** 2; c++; }
      }
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 0, xmax: 160, ymin: -1.3, ymax: 1.3, ylabel: 'bits', mb: 20 }, 0, 2);
      a.xy(idx, u, { color: '--ink' }).xy(idx.flatMap((i) => [i, i + 1]).slice(0, 322), y.flatMap((v) => [v, v]).slice(0, 322), { color: '--c1', width: 1 });
      const b = EM.pl(cv, { xmin: 0, xmax: n, ymin: -1.3, ymax: 1.3, ylabel: 'filtrada', xlabel: 'muestra' }, 1, 2);
      b.xy(idx, u, { color: '--ink', width: 1 }).xy(idx, f, { color: '--accent', width: 1.4 });
      sim.set('e', fx(Math.sqrt(e / c), 4));
    });
  });

  EM.defineSim('di-presupuesto', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'tol', 'Tolerancia del sensor (±, rectangular)', 0, 2, 0.01, 0.35, '°C');
    EM.sl(sim, 'el', 'Electrónica (u)', 0, 0.5, 0.01, 0.05, '°C');
    EM.sl(sim, 'sh', 'Autocalentamiento (u)', 0, 0.5, 0.01, 0.01, '°C');
    EM.sl(sim, 'bath', 'Uniformidad del baño (u)', 0, 0.5, 0.01, 0.1, '°C');
    EM.sl(sim, 'goal', 'Objetivo U (k = 2)', 0.1, 3, 0.05, 0.5, '°C');
    sim.out('U', 'U expandida', { hl: true });
    sim.out('d', 'Contribución dominante');
    sim.onDraw(() => {
      const p = sim.p, u = [p.tol / Math.sqrt(3), p.el, p.sh, p.bath], names = ['sensor', 'electrónica', 'autocalent.', 'baño'];
      const uc = T.rss(u), tot = uc * uc || 1;
      EM.draw.clear(cv);
      const ctx = cv.ctx, W = cv.w - 190;
      u.forEach((ui, i) => {
        const y = 28 + (i * (cv.h - 40)) / 4, f = (ui * ui) / tot;
        EM.text(ctx, names[i], 96, y + 6, { align: 'right' });
        ctx.fillStyle = EM.col('--accent');
        ctx.fillRect(106, y - 6, Math.max(1, W * f), 18);
        EM.text(ctx, fx(100 * f, 1) + ' %', 112 + W * f, y + 6, { size: 11.5 });
      });
      EM.text(ctx, 'peso en la varianza', 106, 12, { size: 11.5, color: '--ink-3' });
      sim.set('U', fx(2 * uc, 3) + ' °C — ' + (2 * uc <= p.goal ? 'cumple' : 'no cumple'));
      sim.set('d', names[u.indexOf(Math.max(...u))]);
    });
  });
})();
