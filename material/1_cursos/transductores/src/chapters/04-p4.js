/* Parte IV — Generadores */
(function () {
  'use strict';
  const EM = window.EM, T = EM.tr, cd = EM.cd, PI = Math.PI, fx = EM.fix;
  const RANGE = { J: [-210, 760], K: [-270, 1372], T: [-270, 400] };
  const TYPES = { label: 'Tipo', options: [['K', 'K'], ['J', 'J'], ['T', 'T']], value: 'K' };

  EM.defineSim('tc-tabla', function (sim) {
    const cv = sim.canvas({ aspect: 1.15 });
    sim.seg('ty', TYPES);
    EM.sl(sim, 't', 'Temperatura', -200, 1200, 1, 100, '°C');
    sim.out('E', 'E (referencia a 0 °C)', { hl: true });
    sim.out('S', 'Coeficiente Seebeck');
    sim.onDraw(() => {
      const ty = sim.p.ty, [lo, hi] = RANGE[ty], t = EM.M.clamp(sim.p.t, lo, hi);
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: -270, xmax: 1372, ymin: -10, ymax: 70, ylabel: 'E (mV)', mb: 20 }, 0, 2);
      const cols = { K: '--accent', J: '--c2', T: '--c3' };
      for (const k of ['K', 'J', 'T']) a.fn((x) => T.tcEmf(k, x), { color: cols[k], width: k === ty ? 2.4 : 1, from: RANGE[k][0], to: RANGE[k][1] });
      a.dot(t, T.tcEmf(ty, t)).legend([{ label: 'J', color: '--c2' }, { label: 'K', color: '--accent' }, { label: 'T', color: '--c3' }], 'tl');
      const b = EM.pl(cv, { xmin: -270, xmax: 1372, ymin: 0, ymax: 75, ylabel: 'S (µV/K)', xlabel: 't (°C)' }, 1, 2);
      for (const k of ['K', 'J', 'T']) b.fn((x) => T.seebeck(k, x), { color: cols[k], width: k === ty ? 2.4 : 1, from: RANGE[k][0] + 1, to: RANGE[k][1] - 1 });
      b.vline(t);
      sim.set('E', fx(T.tcEmf(ty, t), 3) + ' mV' + (t !== sim.p.t ? ' (en ' + t + ' °C, límite del tipo)' : ''));
      sim.set('S', fx(T.seebeck(ty, EM.M.clamp(t, lo + 1, hi - 1)), 1) + ' µV/K');
    });
  });

  EM.defineSim('tc-comp', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    sim.seg('ty', Object.assign({}, TYPES, { value: 'T' }));
    EM.sl(sim, 'tm', 'Temperatura de la unión de medida', 0, 400, 1, 267, '°C');
    EM.sl(sim, 'tr', 'Temperatura de los bornes', -10, 60, 1, 25, '°C');
    EM.sl(sim, 'er', 'Error del sensor de bornes', -3, 3, 0.1, 0, '°C');
    sim.out('v', 'Voltímetro');
    sim.out('ok', 'Compensada', { hl: true });
    sim.out('no', 'Sin compensar');
    sim.out('sum', 'Sumando temperaturas');
    sim.onDraw(() => {
      const p = sim.p, ty = p.ty;
      const V = T.tcEmf(ty, p.tm) - T.tcEmf(ty, p.tr);
      const ok = T.tcCompensate(ty, V, p.tr + p.er), no = T.tcTemp(ty, V), sum = T.tcTemp(ty, V) + p.tr + p.er;
      const err = (tm) => { const v = T.tcEmf(ty, tm) - T.tcEmf(ty, p.tr); return T.tcTemp(ty, v) + p.tr - tm; };
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 400, ymin: -4, ymax: 12, xlabel: 'temperatura real de medida (°C)', ylabel: 'error (°C)' });
      pl.fn(err, { color: '--c2' }).fn((tm) => T.tcCompensate(ty, T.tcEmf(ty, tm) - T.tcEmf(ty, p.tr), p.tr + p.er) - tm, { color: '--accent' }).vline(p.tm);
      pl.legend([{ label: 'sumar temperaturas', color: '--c2' }, { label: 'sumar tensiones', color: '--accent' }]);
      sim.set('v', fx(V, 3) + ' mV');
      sim.set('ok', fx(ok, 2) + ' °C');
      sim.set('no', fx(no, 1) + ' °C');
      sim.set('sum', fx(sum, 2) + ' °C');
    });
  });

  EM.defineSim('pz-escalon', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.select('m', { label: 'Material', options: [['pzt', 'PZT-5A'], ['cuarzo', 'Cuarzo'], ['pvdf', 'PVDF']], value: 'pzt' });
    EM.sl(sim, 'F', 'Escalón de fuerza', 1, 100, 1, 10, 'N');
    sim.slider('R', { label: 'Resistencia total de fuga', min: 1e6, max: 1e11, value: 1e8, log: true, fmt: (x) => EM.si(x, 'Ω') });
    EM.sl(sim, 'C', 'Capacidad total (sensor + cable)', 0.2, 10, 0.1, 1, 'nF');
    sim.out('v', 'Tensión inicial', { hl: true });
    sim.out('t', 'τ = RC');
    sim.onDraw(() => {
      const p = sim.p, d = T.PIEZO[p.m].d, C = p.C * 1e-9, tau = p.R * C, v0 = (d * p.F) / C;
      const v = (t) => (t < 0.2 ? 0 : t < 1.2 ? v0 * Math.exp(-(t - 0.2) / tau) : v0 * Math.exp(-(t - 0.2) / tau) - v0 * Math.exp(-(t - 1.2) / tau));
      const m = Math.abs(v0) * 1.2;
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 2, ymin: -m, ymax: m, xlabel: 't (s)   —   fuerza aplicada de 0,2 a 1,2 s', ylabel: 'V (V)', ml: 64 });
      pl.band(0.2, 1.2).fn(v, { color: '--accent', n: 1200 });
      sim.set('v', EM.si(v0, 'V'));
      sim.set('t', EM.si(tau, 's') + ' → corte en ' + EM.si(1 / (2 * PI * tau), 'Hz'));
    });
  });

  EM.defineSim('pz-bode', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    sim.seg('modo', { label: 'Acondicionamiento', options: [['v', 'Modo tensión'], ['q', 'Amplificador de carga']], value: 'v' });
    EM.sl(sim, 'L', 'Longitud de cable (100 pF/m)', 0, 50, 1, 2, 'm');
    sim.slider('R', { label: 'R de entrada o R_f', min: 1e6, max: 1e10, value: 1e8, log: true, fmt: (x) => EM.si(x, 'Ω') });
    EM.sl(sim, 'Cf', 'C_f (modo carga)', 0.1, 20, 0.1, 1, 'nF');
    sim.out('s', 'Sensibilidad en la banda', { hl: true });
    sim.out('b', 'Banda a −3 dB (eléctrica)');
    sim.onDraw(() => {
      const p = sim.p, Cs = 1e-9, C = p.modo === 'v' ? Cs + p.L * 1e-10 : p.Cf * 1e-9;
      const S = T.PIEZO.pzt.d / C, tau = p.R * C, fr = 30000;
      const H = (f) => S * T.highpass(2 * PI * f, tau).mag * T.freq2(f, fr, 0.02).mag;
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0.01, xmax: 1e6, ymin: S * 1000 * 0.01, ymax: S * 1000 * 40, xlog: true, ylog: true, xlabel: 'f (Hz)', ylabel: '|H| (mV/N)' });
      pl.fn((f) => H(f) * 1000, { color: '--accent', n: 1200 }).hline(S * 1000).vline(1 / (2 * PI * tau), { label: 'f_L' }).vline(fr, { label: 'resonancia' });
      sim.set('s', fx(S * 1000, 1) + ' mV/N');
      sim.set('b', EM.si(1 / (2 * PI * tau), 'Hz') + ' hacia arriba');
    });
  });

  EM.defineSim('ed-iman', function (sim) {
    const cv = sim.canvas({ aspect: 1.2 });
    EM.sl(sim, 'h', 'Altura inicial sobre la bobina', 3, 60, 1, 15, 'cm');
    EM.sl(sim, 'a', 'Radio de la bobina', 6, 30, 1, 12, 'mm');
    EM.sl(sim, 'N', 'Espiras', 50, 1000, 50, 200);
    sim.out('v', 'Velocidad al pasar', { hl: true });
    sim.out('p', 'Picos');
    sim.out('A', 'Áreas ∫|ℰ|dt (antes · después)');
    sim.onDraw(() => {
      const p = sim.p, h = p.h / 100, a = p.a / 1000, g = T.K.g, t0 = Math.sqrt((2 * h) / g);
      const z = (t) => 0.5 * g * t * t - h;
      const e = (t) => T.dipoleEmf(z(t), g * t, a, 0.8, p.N) * 1000;
      const t1 = Math.sqrt((2 * Math.max(0, h - 6 * a)) / g), t2 = Math.sqrt((2 * (h + 6 * a)) / g);
      let lo = 0, hi = 0, A1 = 0, A2 = 0;
      const n = 3000, dt = (t2 - t1) / n;
      for (let i = 0; i < n; i++) { const t = t1 + (i + 0.5) * dt, v = e(t); lo = Math.min(lo, v); hi = Math.max(hi, v); if (t < t0) A1 += Math.abs(v) * dt; else A2 += Math.abs(v) * dt; }
      const m = Math.max(-lo, hi) * 1.15;
      EM.draw.clear(cv);
      const A = EM.pl(cv, { xmin: t1 * 1000, xmax: t2 * 1000, ymin: -m, ymax: m, ylabel: 'ℰ (mV)', xlabel: 't (ms)' }, 0, 1);
      A.fn((t) => e(t / 1000), { color: '--accent', n: 900 }).vline(t0 * 1000, { label: 'centro' });
      sim.set('v', fx(g * t0, 2) + ' m/s');
      sim.set('p', fx(lo, 1) + ' mV y +' + fx(hi, 1) + ' mV');
      sim.set('A', fx(A1 * 1000, 1) + ' · ' + fx(A2 * 1000, 1) + ' µV·s');
    });
  });

  EM.defineSim('ed-geofono', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'fn', 'Frecuencia natural', 1, 30, 0.5, 4.5, 'Hz');
    EM.sl(sim, 'z', 'Amortiguamiento ζ', 0.1, 2, 0.05, 0.7);
    sim.slider('f', { label: 'Frecuencia del suelo', min: 0.2, max: 500, value: 20, log: true, fmt: (x) => fx(x, 1) + ' Hz' });
    sim.out('h', 'Respuesta relativa', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, H = (f) => T.geophone(f, p.fn, p.z);
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0.2, xmax: 500, ymin: 0.002, ymax: 6, xlog: true, ylog: true, xlabel: 'f (Hz)', ylabel: '|e / v| / G' });
      pl.hline(1).vline(p.fn, { label: 'f_n' }).fn(H, { color: '--accent' }).dot(p.f, H(p.f));
      sim.set('h', fx(H(p.f), 3));
    });
  });

  EM.defineSim('h-hall', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    EM.sl(sim, 'B', 'Campo magnético', -1, 1, 0.01, 0.1, 'T');
    EM.sl(sim, 'I', 'Corriente', 0, 10, 0.1, 1, 'mA');
    sim.select('m', { label: 'Material', options: [['1e22', 'Semiconductor (n = 10²² m⁻³)'], ['8.5e28', 'Cobre (n = 8,5×10²⁸ m⁻³)']], value: '1e22' });
    sim.out('v', 'Tensión Hall (t = 1 µm)', { hl: true });
    let phase = 0;
    sim.animate((dt) => { phase += dt; });
    sim.onDraw(() => {
      const p = sim.p, n = +p.m, V = T.hallV(p.I / 1000, p.B, n, 1e-6);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -6, x1: 6, y0: -3.2, y1: 3.2 });
      cd.fill(v, [[-5, -2], [5, -2], [5, 2], [-5, 2]], { color: '--surface-2' });
      for (let x = -4; x <= 4; x += 2) for (let y = -1; y <= 1; y += 2) cd.text(v, [x, y], p.B > 0 ? '⊙' : p.B < 0 ? '⊗' : '·', { color: '--ink-3', size: 14, halo: false });
      /* electrones: derivan hacia −x y se curvan según el signo de B */
      for (let k = 0; k < 24; k++) {
        const u = (k / 24 + phase * 0.03 * p.I) % 1, x = 5 - 10 * u;
        const y0 = ((k * 7) % 11) / 11 * 3 - 1.5;
        const y = EM.M.clamp(y0 - 1.5 * p.B * Math.sin(PI * u), -1.9, 1.9);
        cd.circle(v, [x, y], 3.5, { px: true, fill: '--c1', color: '--c1' });
      }
      const s = Math.sign(p.B * p.I);
      if (s) for (let x = -4.5; x <= 4.5; x += 1) { cd.text(v, [x, -s * 2.35], '−', { color: '--c1', size: 16 }); cd.text(v, [x, s * 2.35], '+', { color: '--c2', size: 16 }); }
      cd.text(v, [-5.2, 0], '→ I', { dx: -6 });
      cd.text(v, [0, -3], 'V_H = ' + EM.si(V, 'V'), { size: 13 });
      sim.set('v', EM.si(V, 'V'));
    });
  });

  EM.defineSim('h-angulo', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'o1', 'Offset del canal seno', -5, 5, 0.1, 1, '%');
    EM.sl(sim, 'o2', 'Offset del canal coseno', -5, 5, 0.1, 0, '%');
    EM.sl(sim, 'g', 'Desajuste de ganancia', -5, 5, 0.1, 0, '%');
    EM.sl(sim, 'phi', 'Error de cuadratura', -3, 3, 0.1, 0, '°');
    sim.out('m', 'Error máximo', { hl: true });
    sim.onDraw(() => {
      const p = sim.p;
      const err = (deg) => {
        const th = (deg * PI) / 180;
        let e = T.sinCos(th, p.o1 / 100, p.o2 / 100, 1 + p.g / 100, (p.phi * PI) / 180) - th;
        e = Math.atan2(Math.sin(e), Math.cos(e));
        return (e * 180) / PI;
      };
      let m = 0;
      for (let d = 0; d <= 360; d++) m = Math.max(m, Math.abs(err(d)));
      EM.draw.clear(cv);
      const lim = Math.max(m * 1.2, 0.1);
      const pl = EM.pl(cv, { xmin: 0, xmax: 360, ymin: -lim, ymax: lim, xlabel: 'ángulo real (°)', ylabel: 'error (°)', xticks: [0, 90, 180, 270, 360] });
      pl.fn(err, { color: '--accent', n: 720 });
      sim.set('m', fx(m, 3) + '°');
    });
  });
})();
