/* Práctica M11 · Péndulos acoplados */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop, LP = 0.5, MP = 0.2, FS = 100;
  MC.defineSim('m11-acoplados', function (sim) {
    sim.cols2('0.8fr 1.3fr');
    const cs = sim.canvas({ aspect: 0.95, label: 'Péndulos' });
    const cg = sim.canvas({ aspect: 1.15, label: 'Giroscopio, espectro y ajuste' });
    const tab = MC.results(sim, ['<i>h</i> (m)', '<i>f</i><sub>1</sub> (Hz)', '<i>f</i><sub>2</sub> (Hz)', '<i>f</i><sub>2</sub>² − <i>f</i><sub>1</sub>² (Hz²)', '<i>h</i>² (m²)', '1/(<i>f</i><sub>2</sub>−<i>f</i><sub>1</sub>) (s)'], { decimals: [3, 4, 4, 5, 4, 2], title: 'Modos normales' });
    const K = 2.5 * (1 + M.gauss(0, 0.05));   /* banda elástica delgada */
    const hist = new MC.History(['w'], { minDt: 0, max: 7000 });
    let y = [0, 0, 0, 0], nS = -1, spec = null, pk = [];
    sim.group('Acople');
    sim.slider('h', { label: 'Altura de la banda bajo el pivote <i>h</i>', min: 0.2, max: 0.45, step: 0.05, value: 0.35, unit: 'm', fmt: (v) => MC.fix(v, 2), reset: true });
    sim.seg('ini', { label: 'Al soltar', options: [['uno', 'Sólo el celular'], ['fase', 'En fase'], ['contra', 'En contrafase']], value: 'uno', reset: true });
    sim.button('Agregar a la tabla', () => { if (pk.length === 2) { const [a, b] = pk, h = sim.p.h; tab.add([h, a, b, b * b - a * a, h * h, 1 / (b - a)]); } }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('pk', 'Picos del espectro', { hl: true });
    sim.out('th', 'Modelo f₁ y f₂');
    sim.out('k', 'Constante de la banda (pendiente)', { hl: true });
    const rhs = (t, s) => {
      const c = (K * sim.p.h * sim.p.h) / (MP * LP * LP), w0 = G / LP, gm = 0.015;
      return [s[1], -w0 * Math.sin(s[0]) - c * (s[0] - s[2]) - 2 * gm * s[1], s[3], -w0 * Math.sin(s[2]) - c * (s[2] - s[0]) - 2 * gm * s[3]];
    };
    const findPeaks = () => {
      const a = spec.a, f = spec.f, top = Math.max(...a), out = [];
      for (let i = 2; i < a.length - 2; i++) if (f[i] > 0.3 && f[i] < 2 && a[i] > 0.15 * top && a[i] >= a[i - 1] && a[i] > a[i + 1]) {
        const d = (a[i - 1] - a[i + 1]) / (2 * (a[i - 1] - 2 * a[i] + a[i + 1]));
        out.push([f[i] + (isFinite(d) ? d : 0) * (f[1] - f[0]), a[i]]);
      }
      out.sort((p, q) => q[1] - p[1]);
      return out.slice(0, 2).map((p) => p[0]).sort((p, q) => p - q);
    };
    sim.run({
      h: 0.002, startLabel: 'Soltar', speed: 2,
      reset() {
        const a = M.rad(10);
        y = sim.p.ini === 'uno' ? [a, 0, 0, 0] : sim.p.ini === 'fase' ? [a, 0, a, 0] : [a, 0, -a, 0];
        nS = -1; hist.clear(); spec = null; pk = [];
      },
      step(h) {
        y = M.rk4(rhs, y, sim.t, h);
        const k = Math.floor(sim.t * FS);
        if (k !== nS) { nS = k; hist.push(sim.t, { w: y[1] + M.gauss(0, 0.004) }, true); }
        if (sim.t >= 60) { spec = L.spectrum(hist.d.w, 1 / FS, { pad: 8 }); pk = findPeaks(); sim.end(); }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 1) + ' s'
    });
    sim.onDraw(() => {
      const c = (K * sim.p.h * sim.p.h) / (MP * LP * LP), f1 = Math.sqrt(G / LP) / (2 * Math.PI), f2 = Math.sqrt(G / LP + 2 * c) / (2 * Math.PI);
      sim.set('pk', pk.length ? pk.map((f) => MC.fix(f, 4) + ' Hz').join(' y ') + (pk.length < 2 ? ' (un solo modo)' : '') : sim.t > 0 ? 'registrando 60 s…' : 'pulse «Soltar»');
      sim.set('th', `${MC.fix(f1, 4)} Hz y ${MC.fix(f2, 4)} Hz (con g, L = 0.50 m y la k real)`);
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const sc = (H * 0.78) / LP, xa = W * 0.32, xb = W * 0.68, y0 = H * 0.08;
      ctx.fillStyle = MC.col('--lego-gray'); ctx.fillRect(W * 0.12, y0 - 10, W * 0.76, 10);
      const bob = (x, th) => [x + Math.sin(th) * LP * sc, y0 + Math.cos(th) * LP * sc];
      const pa = bob(xa, y[0]), pb = bob(xb, y[2]);
      const ha = [xa + Math.sin(y[0]) * sim.p.h * sc, y0 + Math.cos(y[0]) * sim.p.h * sc], hb = [xb + Math.sin(y[2]) * sim.p.h * sc, y0 + Math.cos(y[2]) * sim.p.h * sc];
      D.line(ctx, xa, y0, pa[0], pa[1], { color: '--rope', width: 1.4 });
      D.line(ctx, xb, y0, pb[0], pb[1], { color: '--rope', width: 1.4 });
      D.spring(ctx, ha[0], ha[1], hb[0], hb[1], { color: '--lego-orange', coils: 8, width: 1.6, amp: 4 });
      D.phone(ctx, pa[0], pa[1] + 22, 26, 50, { ang: y[0] });
      ctx.fillStyle = MC.col('--c3'); ctx.beginPath(); ctx.ellipse(pb[0], pb[1] + 18, 16, 20, 0, 0, 7); ctx.fill();
      D.dim(ctx, W * 0.08, y0, W * 0.08, y0 + sim.p.h * sc, 'h', { size: 12 });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.3, h2 = cg.h * 0.24;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: 0, xmax: 60, ymin: -0.8, ymax: 0.8, xlabel: ['t', 's'], ylabel: ['ω', 'rad/s'], mt: 20, title: 'Giroscopio del celular' });
      P.frame();
      P.xy(hist.d.t, hist.d.w, { color: '--c2', width: 0.9 });
      const P2 = new MC.Plot(c2, { x: 0, y: h1, w: cg.w, h: h2, xmin: 0.5, xmax: 1.2, ymin: 0, ymax: spec ? Math.max(...spec.a) * 1.15 : 1, xlabel: ['f', 'Hz'], ylabel: ['|A|', ''], mt: 20, title: 'Espectro' });
      P2.frame();
      if (spec) { P2.xy(spec.f, spec.a, { color: '--c5', width: 1.3 }); for (const f of pk) P2.vline(f, { color: '--accent', dash: [4, 3] }); }
      const { f } = MC.fitPlot(c2, { x: 0, y: h1 + h2, w: cg.w, h: cg.h - h1 - h2 }, tab.col(4), tab.col(3), { prop: true, zeroX: true, zeroY: true, xr: [0, 0.21], xlabel: ['h²', 'm²'], ylabel: ['f₂² − f₁²', 'Hz²'], title: 'Separación de los modos contra h²' });
      sim.set('k', f && tab.rows.length >= 3 ? L.pm((f.m * 4 * Math.PI * Math.PI * MP * LP * LP) / 2, (f.sm * 4 * Math.PI * Math.PI * MP * LP * LP) / 2, 'N/m') + ' (m = 0.20 kg, L = 0.50 m)' : 'agregue al menos 3 alturas');
    });
  });
})();
