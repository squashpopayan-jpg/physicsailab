/* Práctica F10 · Tubo de Venturi */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop, D1 = 0.02, H0 = 0.5, RHO = 997;
  const A = (d) => (Math.PI * d * d) / 4;
  /* resistencias hidráulicas (m de agua por (m³/s)²): llave+manguera y entrada aguas arriba */
  const RS = 4.0e7, RU = 4.0e6, KD = 0.15;
  MC.defineSim('f10-venturi', function (sim) {
    sim.cols2('1.25fr 1fr');
    const cs = sim.canvas({ aspect: 0.78, label: 'Venturi y piezómetros' });
    const cg = sim.canvas({ aspect: 1.15, label: 'Caudal y ajuste' });
    const tab = MC.results(sim, ['<i>D</i><sub>2</sub> (mm)', '<i>Q</i> (mL/s)', '<i>h</i><sub>1</sub> (mm)', '<i>h</i><sub>2</sub> (mm)', '<i>h</i><sub>3</sub> (mm)', 'Δ<i>h</i> (mm)', '<i>Q</i>² (10³ mL²/s²)'], { decimals: [0, 1, 0, 0, 0, 0, 2], title: 'Lecturas a nivel constante' });
    const Cd = 0.965 + M.gauss(0, 0.008);
    const hist = new MC.History(['m'], { minDt: 0, max: 200 });
    let nS = -1, fitQ = null, h = [0, 0, 0], Q = 0;
    sim.group('Montaje');
    sim.select('D2', { label: 'Diámetro de la garganta', options: [[8, '8 mm'], [10, '10 mm'], [12, '12 mm']], value: 10, reset: true });
    sim.slider('a', { label: 'Apertura de la llave', min: 0.1, max: 1, step: 0.05, value: 0.6, fmt: (v) => Math.round(v * 100) + ' %', reset: true });
    sim.group('Registro');
    sim.button('Agregar a la tabla', () => {
      if (!fitQ) return;
      const q = fitQ.m;   /* g/s → mL/s con ρ ≈ 1 g/mL */
      const r = h.map((v) => Math.round(v + M.gauss(0, 0.8)));
      tab.add([+sim.p.D2, q, r[0], r[1], r[2], r[0] - r[1], (q * q) / 1000]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('Q', 'Caudal medido con la celda', { hl: true });
    sim.out('h', 'Piezómetros h₁ · h₂ · h₃');
    sim.out('v', 'Velocidades v₁ y v₂');
    sim.out('fit', 'Coeficiente de descarga');
    const solve = () => {
      const d2 = sim.p.D2 / 1000, A2 = A(d2), A1 = A(D1), b4 = Math.pow(d2 / D1, 4);
      const Rv = KD / (2 * G * A2 * A2);
      Q = Math.sqrt(H0 / (RS / (sim.p.a * sim.p.a) + RU + Rv));
      const v1 = Q / A1, v2 = Q / A2;
      const h1 = H0 - RU * Q * Q - (v1 * v1) / (2 * G);
      const dh = (Q * Q * (1 - b4)) / (2 * G * Cd * Cd * A2 * A2);
      h = [h1 * 1000, (h1 - dh) * 1000, (h1 - Rv * Q * Q) * 1000];
      return { v1, v2, A2, b4 };
    };
    sim.run({
      h: 0.01, startLabel: 'Medir 6 s',
      reset() { hist.clear(); nS = -1; fitQ = null; solve(); },
      step() {
        const k = Math.floor(sim.t * 10);
        if (k !== nS) { nS = k; hist.push(sim.t, { m: Q * RHO * sim.t * 1000 * (1 + M.gauss(0, 0.004)) + M.gauss(0, 0.3) }, true); }
        if (sim.t >= 6) { fitQ = L.fitLine(hist.d.t, hist.d.m); sim.end(); }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 1) + ' s'
    });
    sim.onDraw(() => {
      const s = solve();
      sim.set('Q', fitQ ? L.pm(fitQ.m, fitQ.sm, 'mL/s') : sim.t > 0 ? 'midiendo…' : 'pulse «Medir 6 s»');
      sim.set('h', h.map((v) => Math.round(v)).join(' · ') + ' mm');
      sim.set('v', `${MC.fix(s.v1, 3)} m/s y ${MC.fix(s.v2, 3)} m/s (cociente ${MC.fix(s.v2 / s.v1, 2)})`);
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const yA = H * 0.78, sc = (H * 0.62) / 0.55, rr = (W * 0.03) / (D1 / 2);
      const x0 = W * 0.16, x1 = W * 0.9;
      const xs = [x0, W * 0.3, W * 0.42, W * 0.52, W * 0.72, x1];
      const rad = [D1 / 2, D1 / 2, sim.p.D2 / 2000, sim.p.D2 / 2000, D1 / 2, D1 / 2].map((r) => r * rr);
      const top = xs.map((x, i) => [x, yA - rad[i]]), bot = xs.map((x, i) => [x, yA + rad[i]]).reverse();
      ctx.fillStyle = MC.alpha('--water', 0.45);
      ctx.beginPath(); [...top, ...bot].forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 2;
      for (const ln of [top, bot]) { ctx.beginPath(); ln.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
      /* partículas: la rapidez local es Q/A */
      ctx.fillStyle = MC.col('--c1');
      for (let k = 0; k < 14; k++) {
        const u = (k / 14 + sim.t * 0.25 * (0.3 + sim.p.a)) % 1, xx = x0 + u * (x1 - x0);
        let j = 0; while (j < xs.length - 2 && xx > xs[j + 1]) j++;
        const r = rad[j] + ((rad[j + 1] - rad[j]) * (xx - xs[j])) / (xs[j + 1] - xs[j]);
        for (const f of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.arc(xx, yA + f * r, 1.8, 0, 7); ctx.fill(); }
      }
      /* tanque de nivel constante */
      const yH = yA - H0 * sc;
      D.fluid(ctx, 6, yH, x0 - 22, yA + 20 - yH, {});
      ctx.strokeStyle = MC.col('--ink-2'); ctx.strokeRect(6, yH - 14, x0 - 22, yA + 34 - yH);
      ctx.fillStyle = MC.alpha('--water', 0.45); ctx.fillRect(x0 - 16, yA - rad[0], 16, 2 * rad[0]);
      MC.text(ctx, 'nivel', 10, yH - 18, { size: 10.5, color: '--ink-3' });
      /* piezómetros */
      const px = [W * 0.24, W * 0.47, W * 0.8];
      for (let i = 0; i < 3; i++) {
        const yt = yA - rad[i === 1 ? 2 : 0];
        ctx.fillStyle = MC.alpha('--glass', 0.5); ctx.fillRect(px[i] - 4, yH - 10, 8, yt - yH + 10);
        const hy = yA - Math.max(0, h[i] / 1000) * sc;
        ctx.fillStyle = MC.alpha('--water', 0.8); ctx.fillRect(px[i] - 3, hy, 6, yt - hy);
        D.line(ctx, px[i] - 9, hy, px[i] + 9, hy, { color: '--accent', width: 1.6 });
        MC.text(ctx, `h${'₁₂₃'[i]}`, px[i], yH - 16, { size: 12, align: 'center', color: '--ink' });
      }
      D.line(ctx, px[0] + 12, yA - (h[1] / 1000) * sc, px[1] + 12, yA - (h[1] / 1000) * sc, { color: '--ink-3', dash: [3, 3] });
      D.dim(ctx, px[1] + 16, yA - (h[0] / 1000) * sc, px[1] + 16, yA - (h[1] / 1000) * sc, 'Δh', { size: 11 });
      for (let c = 0; c <= 50; c += 10) { const y = yA - (c / 100) * sc; D.line(ctx, W * 0.96, y, W * 0.985, y, { color: '--ink-3' }); MC.text(ctx, String(c), W * 0.955, y + 4, { size: 9.5, align: 'right', mono: true, color: '--ink-3' }); }
      MC.text(ctx, 'cm', W * 0.955, yH - 18, { size: 10, align: 'right', color: '--ink-3' });
      /* salida a la celda de carga */
      D.line(ctx, x1, yA, x1 + 6, yA, { color: '--ink-2', width: 3 });
      const fillF = Math.min(1, hist.n ? hist.last('m') / 900 : 0);
      ctx.strokeStyle = MC.col('--ink-2'); ctx.strokeRect(x1 - 30, H - 38, 40, 26);
      ctx.fillStyle = MC.alpha('--water', 0.6); ctx.fillRect(x1 - 29, H - 13 - 24 * fillF, 38, 24 * fillF);
      if (sim.playing) D.line(ctx, x1 + 6, yA, x1 - 6, H - 14 - 24 * fillF, { color: '--water', width: 2 });
      D.module(ctx, x1 - 36, H - 11, 52, 9, '', { fill: '--metal' });
      MC.text(ctx, `D₁ = 20 mm · D₂ = ${sim.p.D2} mm`, 10, H - 8, { size: 11.5, mono: true, color: '--ink-2' });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.38;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: 0, xmax: 6, ymin: 0, ymax: Math.max(200, ...(hist.n ? [hist.last('m') * 1.1] : [])), xlabel: ['t', 's'], ylabel: ['m', 'g'], mt: 22, title: 'Masa recogida (HX711 a 10 Hz)' });
      P.frame();
      P.scatter(hist.d.t, hist.d.m, { color: '--c5', r: 2.2 });
      if (fitQ) P.fn(fitQ.f, { color: '--accent', width: 1.6 });
      const rows = tab.rows.filter((r) => r[0] === +sim.p.D2);
      const kI = (1 - s.b4) / (2 * G * s.A2 * s.A2);
      const { f } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, rows.map((r) => r[6]), rows.map((r) => r[5]), { prop: true, zeroX: true, zeroY: true, xlabel: ['Q²', '10³ mL²/s²'], ylabel: ['Δh', 'mm'], title: `Δh contra Q² (garganta de ${sim.p.D2} mm)`, curve: (x) => kI * x * 1e-9 * 1000 });
      if (f && rows.length >= 3) {
        const sSI = (f.m * 1e-3) / 1e-9, c = Math.sqrt(kI / sSI);
        sim.set('fit', `C<sub>d</sub> = ${L.pm(c, (c * f.sm) / (2 * f.m))} (gris: C<sub>d</sub> = 1)`);
      } else sim.set('fit', 'agregue al menos 3 caudales con esta garganta');
    });
  });
})();
