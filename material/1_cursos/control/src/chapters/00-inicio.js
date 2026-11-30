/* Portada: péndulo invertido sobre un carro estabilizado por LQR (capítulos 17 y 19), integración RK4 del modelo no lineal */
(function () {
  'use strict';
  const EM = window.EM, nl = EM.nl, ss = EM.ss, la = EM.la;
  EM.defineSim('home-hero', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    const P = nl.plants.cartpole, lin = P.lin();
    const lq = ss.lqr(lin.A, lin.B, la.diag([10, 1, 100, 1]), [[0.1]]);
    const K = lq.K[0];
    sim.seg('mode', { label: 'Controlador', options: [['lqr', 'LQR activado'], ['off', 'Sin control']], value: 'lqr' });
    sim.slider('push', { label: 'Empujón al carro (N·s)', min: 0.5, max: 8, step: 0.1, value: 2.5, fmt: (v) => v.toFixed(1) });
    sim.out('th', 'Ángulo del péndulo · posición del carro', { hl: true });
    sim.out('u', 'Fuerza aplicada');
    let x, hist, t, side = 1;
    const reset = () => { x = [0, 0, 0.12, 0]; hist = []; t = 0; };
    reset();
    sim.resetButton(reset);
    sim.button('Empujar a la izquierda', () => { x[1] -= sim.p.push; }, { where: 'head' });
    sim.button('Empujar a la derecha', () => { x[1] += sim.p.push; }, { where: 'head' });
    let u = 0;
    sim.animate((dt) => {
      const h = 0.002, n = Math.max(1, Math.round(dt / h));
      for (let i = 0; i < n; i++) {
        u = sim.p.mode === 'lqr' ? Math.max(-40, Math.min(40, -(K[0] * x[0] + K[1] * x[1] + K[2] * x[2] + K[3] * x[3]))) : 0;
        x = nl.rk4((s, f) => P.f(s, f, 0), x, u, t, h);
        if (Math.abs(x[0]) > 2.3) { x[0] = Math.sign(x[0]) * 2.3; x[1] = 0; }
        t += h;
        if (i === 0) { hist.push([t, x[2], u]); if (hist.length > 700) hist.shift(); }
      }
    });
    sim.onDraw(() => {
      const ctx = cv.ctx, W = cv.w, H = cv.h;
      EM.draw.clear(cv);
      const h1 = H * 0.62, sc = (W * 0.42) / 2.4, x0 = W / 2, gy = h1 * 0.78, len = 0.5 * sc * 2.3;
      EM.cd.ground(ctx, W * 0.04, W * 0.96, gy + 9);
      ctx.save(); ctx.fillStyle = EM.alpha('--pos', 0.35); ctx.fillRect(W * 0.04, gy + 9, 3, -22); ctx.fillRect(W * 0.96 - 3, gy + 9, 3, -22); ctx.restore();
      EM.cd.cart(ctx, x0 + x[0] * sc, gy, 64, 26, x[2], len, {});
      if (Math.abs(u) > 0.1) EM.draw.arrow(ctx, x0 + x[0] * sc, gy - 13, x0 + x[0] * sc + Math.sign(u) * Math.min(60, Math.abs(u) * 2.2), gy - 13, { color: '--c4', width: 3, head: 10 });
      EM.text(ctx, sim.p.mode === 'lqr' ? 'u = −Kx  (LQR, capítulo 19)' : 'u = 0', 14, 20, { size: 12, color: '--ink-2', weight: 600 });
      const h2 = H - h1 - 6;
      const tmax = hist.length ? hist[hist.length - 1][0] : 1, t0 = Math.max(0, tmax - 6);
      const pl = new EM.Plot(ctx, { x: 0, y: h1 + 4, w: W, h: h2, xmin: t0, xmax: t0 + 6, ymin: -90, ymax: 90, ylabel: 'θ (°)', ml: 48, mt: 6, mb: 22, yticks: [-90, -45, 0, 45, 90] });
      pl.frame();
      pl.xy(hist.map((q) => q[0]), hist.map((q) => (q[1] * 180) / Math.PI), { color: '--c2', width: 2.2 });
      const wrap = (a) => ((a * 180) / Math.PI);
      sim.set('th', EM.fix(wrap(x[2]), 1) + '° · ' + EM.fix(x[0], 2) + ' m');
      sim.set('u', EM.fix(u, 1) + ' N');
    });
  });
})();
