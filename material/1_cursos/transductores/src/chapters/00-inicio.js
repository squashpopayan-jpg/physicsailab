/* Portada: cadena de medida con una Pt100 */
(function () {
  'use strict';
  const EM = window.EM, T = EM.tr;
  EM.defineSim('home-hero', function (sim) {
    const cv = sim.canvas({ aspect: 1.35 });
    EM.sl(sim, 'noise', 'Ruido eléctrico (rms)', 0, 2, 0.05, 0.3, 'mV');
    EM.sl(sim, 'bits', 'Bits del conversor', 6, 16, 1, 10);
    sim.out('e', 'Error rms del dato', { hl: true });
    let t = 0;
    const N = 240, buf = [], r = T.rng(3);
    const temp = (x) => 40 + 18 * Math.sin(0.7 * x) + 7 * Math.sin(1.9 * x + 1);
    const sample = (x) => {
      const tr = temp(x);
      /* 1 mA por la Pt100, amplificador ×20, ADC de 0 a 3,3 V */
      const v = 1e-3 * T.rtd(tr) * 20 + (20 * sim.p.noise * 1e-3) * r.n();
      const q = T.quantize(v, sim.p.bits, 0, 3.3);
      return { tr, v, m: T.rtdInv(q.v / 20 / 1e-3) };
    };
    for (let i = 0; i < N; i++) buf.push(sample((i - N) * 0.05));
    sim.animate((dt) => {
      t += dt;
      while (buf.length && (sim._n || 0) < t / 0.05) { sim._n = (sim._n || 0) + 1; buf.push(sample(sim._n * 0.05)); buf.shift(); }
    });
    sim.onDraw(() => {
      EM.draw.clear(cv);
      const xs = buf.map((_, i) => i * 0.05);
      const a = EM.pl(cv, { xmin: 0, xmax: 12, ymin: 10, ymax: 70, ylabel: 'T (°C)', mb: 24 }, 0, 2);
      a.xy(xs, buf.map((b) => b.m), { color: '--accent', width: 1.4 }).xy(xs, buf.map((b) => b.tr), { color: '--ink', width: 1.6 });
      a.legend([{ label: 'magnitud real', color: '--ink' }, { label: 'dato', color: '--accent' }], 'tl');
      const b = EM.pl(cv, { xmin: 0, xmax: 12, ymin: 2, ymax: 2.6, ylabel: 'señal (V)', xlabel: 'tiempo (s)' }, 1, 2);
      b.xy(xs, buf.map((q) => q.v), { color: '--c1', width: 1.2 });
      const e = Math.sqrt(buf.reduce((s, q) => s + (q.m - q.tr) ** 2, 0) / buf.length);
      sim.set('e', EM.fix(e, 2) + ' °C');
    });
  });
})();
