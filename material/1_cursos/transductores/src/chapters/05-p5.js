/* Parte V — Ópticos y acústicos */
(function () {
  'use strict';
  const EM = window.EM, T = EM.tr, cd = EM.cd, PI = Math.PI, fx = EM.fix;

  EM.defineSim('fd-iv', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'P', 'Potencia óptica', 0, 100, 1, 40, 'µW');
    EM.sl(sim, 'T', 'Temperatura', -20, 80, 1, 25, '°C');
    sim.out('i', 'Corriente en cortocircuito', { hl: true });
    sim.out('v', 'Tensión de circuito abierto');
    sim.onDraw(() => {
      const TK = sim.p.T + 273.15, R = T.responsivity(850e-9, 0.8);
      /* corriente de saturación que se duplica cada 8 K (modelo orientativo) */
      const Is = 1e-12 * Math.pow(2, (sim.p.T - 25) / 8), I = (V, P) => T.diodeI(V, R * P * 1e-6, Is, 1.1, TK) * 1e6;
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: -0.6, xmax: 0.7, ymin: -70, ymax: 30, xlabel: 'V (V)', ylabel: 'I (µA)' });
      for (const P of [0, 25, 50, 75, 100]) pl.fn((V) => I(V, P), { color: '--ink-3', width: 1 });
      pl.fn((V) => I(V, sim.p.P), { color: '--accent' });
      const voc = T.voc(R * sim.p.P * 1e-6, Is, 1.1, TK);
      pl.dot(0, I(0, sim.p.P)).dot(voc, 0, { color: '--c2' });
      sim.set('i', fx(-I(0, sim.p.P), 2) + ' µA');
      sim.set('v', fx(voc, 3) + ' V');
    });
  });

  EM.defineSim('fd-tia', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    sim.slider('Rf', { label: 'R_f', min: 1e3, max: 1e9, value: 1e6, log: true, fmt: (x) => EM.si(x, 'Ω') });
    sim.slider('I', { label: 'Fotocorriente', min: 1e-10, max: 1e-4, value: 1e-7, log: true, fmt: (x) => EM.si(x, 'A') });
    EM.sl(sim, 'C', 'Capacidad de entrada', 5, 500, 5, 50, 'pF');
    sim.out('v', 'Salida (satura en 5 V)');
    sim.out('bw', 'Ancho de banda (GBW 10 MHz)');
    sim.out('snr', 'SNR en ese ancho de banda', { hl: true });
    sim.out('n', 'Ruido: disparo · térmico');
    sim.onDraw(() => {
      const p = sim.p, bw = (R) => T.tiaBW(1e7, R, p.C * 1e-12);
      const n = (R) => T.tiaNoise(p.I, 0, R, 300, 1);
      EM.draw.clear(cv);
      const a = EM.pl(cv, { xmin: 1e3, xmax: 1e9, ymin: 1e-16, ymax: 1e-10, xlog: true, ylog: true, ylabel: 'ruido (A/√Hz)', mb: 22 }, 0, 2);
      a.fn((R) => n(R).johnson, { color: '--c1' }).hline(n(1).shot, { color: '--c2' }).fn((R) => n(R).total, { color: '--accent' }).vline(p.Rf);
      a.legend([{ label: 'térmico de R_f', color: '--c1' }, { label: 'disparo', color: '--c2' }, { label: 'total', color: '--accent' }], 'bl');
      const b = EM.pl(cv, { xmin: 1e3, xmax: 1e9, ymin: 1e3, ymax: 1e7, xlog: true, ylog: true, ylabel: 'banda (Hz)', xlabel: 'R_f (Ω)' }, 1, 2);
      b.fn(bw, { color: '--accent' }).vline(p.Rf);
      const nt = T.tiaNoise(p.I, 0, p.Rf, 300, bw(p.Rf)), v = p.I * p.Rf;
      sim.set('v', EM.si(Math.min(v, 5), 'V') + (v > 5 ? ' (saturado)' : ''));
      sim.set('bw', EM.si(bw(p.Rf), 'Hz'));
      sim.set('snr', fx(20 * Math.log10(p.I / nt.total), 1) + ' dB');
      sim.set('n', EM.si(nt.shot, 'A') + ' · ' + EM.si(nt.johnson, 'A'));
    });
  });

  EM.defineSim('en-cuad', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'v', 'Velocidad', -60, 60, 1, 10, 'estados/s');
    EM.sl(sim, 'fs', 'Muestreo del decodificador', 5, 100, 1, 40, 'Hz');
    sim.out('r', 'Posición real (estados)');
    sim.out('c', 'Cuenta decodificada', { hl: true });
    sim.out('e', 'Saltos inválidos');
    const seq = [0, 1, 3, 2];
    let pos = 0, cnt = 0, bad = 0, last = 0, acc = 0, t = 0;
    const hist = [];
    sim.resetButton(() => { pos = cnt = bad = last = acc = 0; hist.length = 0; });
    sim.animate((dt) => {
      t += dt; acc += dt;
      pos += sim.p.v * dt;
      if (acc >= 1 / sim.p.fs) {
        acc %= 1 / sim.p.fs;
        const cur = seq[((Math.floor(pos) % 4) + 4) % 4], d = T.quad(last, cur);
        if (d === null) bad++; else cnt += d;
        last = cur;
      }
      hist.push({ t, s: ((Math.floor(pos) % 4) + 4) % 4 });
      while (hist.length && hist[0].t < t - 2) hist.shift();
    });
    sim.onDraw(() => {
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: t - 2, xmax: t, ymin: -0.2, ymax: 3.4, ylabel: 'canales B · A', xlabel: 't (s)', yticks: [0, 1, 2, 3], yfmt: () => '' });
      const ts = hist.map((h) => h.t);
      pl.xy(ts, hist.map((h) => 2 + (seq[h.s] & 1)), { color: '--accent' }).xy(ts, hist.map((h) => seq[h.s] >> 1), { color: '--c1' });
      pl.legend([{ label: 'A', color: '--accent' }, { label: 'B', color: '--c1' }], 'tl');
      sim.set('r', String(Math.floor(pos)));
      sim.set('c', String(cnt));
      sim.set('e', String(bad));
    });
  });

  EM.defineSim('en-gray', function (sim) {
    const cv = sim.canvas({ aspect: 1.4 });
    EM.sl(sim, 'n', 'Bits', 3, 7, 1, 4);
    EM.sl(sim, 'th', 'Ángulo', 0, 359.5, 0.5, 179.5, '°');
    EM.sl(sim, 'mis', 'Desalineación del sensor del bit alto', -8, 8, 0.5, 2, '°');
    sim.out('b', 'Binario: lectura · error', { hl: false });
    sim.out('g', 'Gray: lectura · error', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, N = 2 ** p.n, sec = (th) => Math.floor(((((th % 360) + 360) % 360) / 360) * N);
      const read = (gray) => {
        let code = 0;
        for (let b = 0; b < p.n; b++) {
          const s = sec(p.th + (b === p.n - 1 ? p.mis : 0));
          code |= ((gray ? T.gray(s) : s) >> b & 1) << b;
        }
        return gray ? T.grayInv(code) : code;
      };
      EM.draw.clear(cv);
      const ctx = cv.ctx, R = Math.min(cv.w / 4.4, cv.h / 2.4);
      [[cv.w * 0.27, false, 'binario'], [cv.w * 0.73, true, 'Gray']].forEach(([cx, gray, name]) => {
        const cy = cv.h / 2 + 8;
        for (let b = 0; b < p.n; b++) {
          const r0 = R * (0.25 + (0.75 * b) / p.n), r1 = R * (0.25 + (0.75 * (b + 1)) / p.n);
          for (let s = 0; s < N; s++) {
            const on = ((gray ? T.gray(s) : s) >> (p.n - 1 - b)) & 1;
            const a0 = (s / N) * 2 * PI - PI / 2, a1 = ((s + 1) / N) * 2 * PI - PI / 2;
            ctx.beginPath(); ctx.arc(cx, cy, r1, a0, a1); ctx.arc(cx, cy, r0, a1, a0, true); ctx.closePath();
            ctx.fillStyle = on ? EM.col('--ink') : EM.col('--surface'); ctx.fill();
          }
        }
        ctx.strokeStyle = EM.col('--ink-3'); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.stroke();
        const a = (p.th * PI) / 180 - PI / 2;
        EM.draw.arrow(ctx, cx, cy, cx + 1.1 * R * Math.cos(a), cy + 1.1 * R * Math.sin(a), { color: '--accent', width: 2 });
        EM.text(ctx, name, cx, 14, { align: 'center', weight: 650 });
      });
      const real = sec(p.th), fmt = (r) => { let e = r - real; e = ((e + N * 1.5) % N) - N / 2; return r + ' (real ' + real + ') · ' + e + ' sectores'; };
      sim.set('b', fmt(read(false)));
      sim.set('g', fmt(read(true)));
    });
  });

  EM.defineSim('if-michelson', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'd', 'Desplazamiento del espejo', 0, 2000, 5, 400, 'nm');
    EM.sl(sim, 'V', 'Visibilidad de las franjas', 0.1, 1, 0.05, 0.9);
    sim.select('l', { label: 'Fuente', options: [[632.8, 'He–Ne 632,8 nm'], [532, 'Verde 532 nm'], [1550, 'IR 1550 nm']], value: 632.8 });
    sim.out('n', 'Franjas recorridas', { hl: true });
    sim.out('i', 'Intensidad');
    sim.onDraw(() => {
      const p = sim.p, l = +p.l, I = (d) => T.michelson(d, l, p.V);
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 2000, ymin: 0, ymax: 1.15, xlabel: 'desplazamiento d (nm)', ylabel: 'intensidad relativa' });
      pl.fn(I, { color: '--accent', n: 900 }).fn((d) => (1 + p.V * Math.sin((4 * PI * d) / l)) / 2, { color: '--c1', width: 1, dash: [5, 4], n: 900 }).dot(p.d, I(p.d)).vline(p.d);
      pl.legend([{ label: 'salida', color: '--accent' }, { label: 'segunda salida en cuadratura', color: '--c1', dash: [5, 4] }], 'bl');
      sim.set('n', fx((2 * p.d) / l, 3));
      sim.set('i', fx(I(p.d), 3));
    });
  });

  EM.defineSim('if-fbg', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'e', 'Deformación', -1000, 2000, 10, 500, 'µε');
    EM.sl(sim, 'dT', 'Cambio de temperatura', -40, 80, 1, 10, '°C');
    sim.out('l', 'Desplazamiento de λ_B', { hl: true });
    sim.out('a', 'ε leída sin compensar');
    sim.out('b', 'ε con rejilla de referencia térmica');
    sim.onDraw(() => {
      const p = sim.p, l0 = 1550, ke = 0.78 * 1e-6, kt = 6.7e-6;
      const dl = l0 * (ke * p.e + kt * p.dT), ref = l0 * kt * p.dT;
      const peak = (l, c) => Math.exp(-(((l - c) / 0.12) ** 2));
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 1548, xmax: 1553, ymin: 0, ymax: 1.2, xlabel: 'λ (nm)', ylabel: 'reflexión' });
      pl.vline(l0).fn((l) => peak(l, l0 + dl), { color: '--accent', n: 900 }).fn((l) => peak(l, l0 + ref), { color: '--c1', n: 900 });
      pl.legend([{ label: 'rejilla de medida', color: '--accent' }, { label: 'rejilla libre (solo T)', color: '--c1' }]);
      sim.set('l', fx(dl * 1000, 0) + ' pm');
      sim.set('a', fx(dl / (l0 * ke), 0) + ' µε');
      sim.set('b', fx((dl - ref) / (l0 * ke), 0) + ' µε');
    });
  });

  EM.defineSim('us-eco', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'd', 'Distancia al blanco', 0.1, 2, 0.01, 0.8, 'm');
    EM.sl(sim, 'sep', 'Segundo blanco detrás, a', 0, 0.2, 0.005, 0, 'm');
    EM.sl(sim, 'T', 'Temperatura real del aire', -10, 45, 1, 30, '°C');
    EM.sl(sim, 'th', 'Umbral de detección', 0.05, 0.8, 0.01, 0.2);
    EM.sl(sim, 'n', 'Ruido', 0, 0.2, 0.01, 0.03);
    sim.out('m', 'Distancia medida suponiendo 20 °C', { hl: true });
    sim.out('e', 'Error');
    sim.onDraw(() => {
      const p = sim.p, c = T.soundAir(p.T), f = 40000, tp = 8 / f, r = T.rng(9);
      const burst = (t, t0, A) => { const u = (t - t0) / tp; return u < 0 || u > 2.5 ? 0 : A * Math.min(1, u * 2) * (u < 1 ? 1 : Math.exp(-(u - 1) * 3)) * Math.sin(2 * PI * f * (t - t0)); };
      const t1 = (2 * p.d) / c, t2 = (2 * (p.d + p.sep)) / c, A = 0.9 / (1 + p.d);
      const v = (t) => burst(t, t1, A) + (p.sep ? burst(t, t2, 0.8 * A) : 0);
      const tmax = 0.0135, n = 5000, ts = [], ys = [];
      let det = null;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * tmax, y = v(t) + p.n * r.n();
        ts.push(t * 1000); ys.push(y);
        if (det === null && t > 3e-4 && y > p.th) det = t;
      }
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 13.5, ymin: -1, ymax: 1, xlabel: 't desde la emisión (ms)', ylabel: 'eco recibido' });
      pl.xy(ts, ys, { color: '--accent', width: 1 }).hline(p.th, { color: '--c2', label: 'umbral' });
      if (det !== null) pl.vline(det * 1000, { color: '--c3', label: 'detección' });
      const dm = det === null ? NaN : (T.soundAir(20) * det) / 2;
      sim.set('m', det === null ? 'sin eco sobre el umbral' : fx(dm, 4) + ' m');
      sim.set('e', det === null ? '—' : fx((dm - p.d) * 1000, 1) + ' mm');
    });
  });

  EM.defineSim('us-doppler', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'v', 'Velocidad del flujo', 0, 2, 0.05, 0.5, 'm/s');
    EM.sl(sim, 'th', 'Ángulo haz–flujo', 0, 90, 1, 60, '°');
    EM.sl(sim, 'f', 'Frecuencia emitida', 1, 10, 0.5, 5, 'MHz');
    sim.out('fd', 'Desplazamiento Doppler', { hl: true });
    sim.out('e', 'Error de v por ±3° de ángulo');
    sim.onDraw(() => {
      const p = sim.p, fd = (th) => T.doppler(p.v, p.f * 1e6, (th * PI) / 180, 1540);
      EM.draw.clear(cv);
      const pl = EM.pl(cv, { xmin: 0, xmax: 90, ymin: 0, ymax: Math.max(100, fd(0) * 1.15), xlabel: 'ángulo (°)', ylabel: 'f_d (Hz)' });
      pl.band(p.th - 3, p.th + 3).fn(fd, { color: '--accent' }).dot(p.th, fd(p.th));
      sim.set('fd', fx(fd(p.th), 0) + ' Hz');
      const c = Math.cos((p.th * PI) / 180);
      sim.set('e', c < 0.02 ? 'indefinido cerca de 90°' : '± ' + fx(100 * Math.abs(Math.tan((p.th * PI) / 180)) * ((3 * PI) / 180), 1) + ' %');
    });
  });
})();
