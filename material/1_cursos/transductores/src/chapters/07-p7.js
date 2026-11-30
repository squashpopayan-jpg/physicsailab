/* Parte VII — Actuadores */
(function () {
  'use strict';
  const EM = window.EM, T = EM.tr, PI = Math.PI, fx = EM.fix;

  EM.defineSim('act-motor', function (sim) {
    const cv = sim.canvas({ aspect: 1.3 });
    EM.sl(sim, 'V', 'Tensión', 1, 24, 0.5, 12, 'V');
    EM.sl(sim, 'tl', 'Par de carga', 0, 0.3, 0.005, 0.04, 'N·m');
    sim.out('w', 'Velocidad', { hl: true });
    sim.out('i', 'Corriente');
    sim.out('p', 'Potencia útil · eficiencia');
    sim.onDraw(() => {
      const p = sim.p, q = { R: 2, k: 0.05, b: 1e-5 }, m = (tl) => T.motor(p.V, tl, q);
      const stall = (q.k * p.V) / q.R, o = m(p.tl);
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 0, xmax: stall, ymin: 0, ymax: m(0).w * 1.1, ylabel: 'ω (rad/s)', mb: 20 }, 0, 2);
      a.fn((t) => m(t).w, { color: '--accent' }).dot(p.tl, o.w);
      let pm = 0;
      for (let i = 0; i <= 100; i++) pm = Math.max(pm, m((stall * i) / 100).Pout);
      const b = EM.pl(cv, { xmin: 0, xmax: stall, ymin: 0, ymax: 1.1, ylabel: 'relativo', xlabel: 'par de carga (N·m)' }, 1, 2);
      b.fn((t) => m(t).Pout / pm, { color: '--c1' }).fn((t) => m(t).eta, { color: '--c3' }).vline(p.tl);
      b.legend([{ label: 'potencia / máxima', color: '--c1' }, { label: 'eficiencia', color: '--c3' }]);
      const stop = o.w <= 0;
      sim.set('w', stop ? 'bloqueado' : fx((o.w * 60) / (2 * PI), 0) + ' rpm');
      sim.set('i', fx(stop ? p.V / q.R : o.I, 2) + ' A');
      sim.set('p', stop ? '0 W' : fx(o.Pout, 2) + ' W · ' + fx(100 * o.eta, 1) + ' %');
    });
  });

  EM.defineSim('act-altavoz', function (sim) {
    const cv = sim.canvas({ aspect: 1.3 });
    EM.sl(sim, 'M', 'Masa móvil', 5, 80, 1, 15, 'g');
    EM.sl(sim, 'C', 'Compliancia', 0.1, 3, 0.05, 0.8, 'mm/N');
    EM.sl(sim, 'Bl', 'Bl', 2, 14, 0.5, 7, 'T·m');
    sim.out('f', 'f_s', { hl: true });
    sim.out('q', 'Q_ms · Q_es · Q_ts');
    sim.onDraw(() => {
      const p = sim.p, q = { Re: 6, Bl: p.Bl, Mms: p.M / 1000, Cms: p.C / 1000, Rms: 1.2 }, ts = T.thiele(q);
      const co = { Re: 6, Le: 5e-4, Bl: p.Bl, m: q.Mms, c: q.Rms, k: 1 / q.Cms };
      const Z = (f) => T.cx.abs(T.coilZ(2 * PI * f, co).Z);
      /* desplazamiento por voltio: x = Bl·I/(jω·Zm), I = V/Z */
      const X = (f) => { const w = 2 * PI * f, r = T.coilZ(w, co); return (p.Bl / (T.cx.abs(r.Z) * T.cx.abs(r.Zm) * w)) * 1000; };
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 10, xmax: 5000, ymin: 0, ymax: Z(ts.fs) * 1.15, xlog: true, ylabel: '|Z| (Ω)', mb: 20 }, 0, 2);
      a.fn(Z, { color: '--accent', n: 900 }).vline(ts.fs, { label: 'f_s' });
      const b = EM.pl(cv, { xmin: 10, xmax: 5000, ymin: 1e-5, ymax: 3, xlog: true, ylog: true, ylabel: 'x (mm/V)', xlabel: 'f (Hz)', ml: 70 }, 1, 2);
      b.fn(X, { color: '--c1', n: 900 }).vline(ts.fs);
      sim.set('f', fx(ts.fs, 1) + ' Hz');
      sim.set('q', fx(ts.Qms, 2) + ' · ' + fx(ts.Qes, 2) + ' · ' + fx(ts.Qts, 2));
    });
  });

  EM.defineSim('act-solenoide', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'NI', 'Amperios-vuelta', 100, 2000, 50, 600, 'A');
    EM.sl(sim, 'x', 'Entrehierro', 0, 10, 0.1, 3, 'mm');
    EM.sl(sim, 'A', 'Área del polo', 0.5, 5, 0.1, 2, 'cm²');
    sim.out('F', 'Fuerza', { hl: true });
    sim.out('r', 'Fuerza cerrado / abierto 3 mm');
    sim.onDraw(() => {
      const p = sim.p, F = (mm) => T.solenoid(1, p.NI, p.A * 1e-4, mm / 1000, 0.15, 1500);
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 10, ymin: 0.1, ymax: 20000, ylog: true, xlabel: 'entrehierro (mm)', ylabel: 'fuerza (N)' });
      pl.fn(F, { color: '--accent' }).dot(p.x, F(p.x));
      sim.set('F', EM.sci(F(p.x), 3) + ' N');
      sim.set('r', fx(F(0) / F(3), 0) + ' veces');
    });
  });
})();
