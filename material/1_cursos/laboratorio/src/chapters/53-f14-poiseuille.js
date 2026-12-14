/* Práctica F14 · Ley de Poiseuille con agujas romas */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop, LN = 0.038, KIN = 2.2;
  const NEE = { 18: 0.84, 20: 0.6, 22: 0.41, 25: 0.26 };
  /* viscosidad del agua (Vogel) y de glicerina al 50 % en masa (6.0 mPa·s a 20 °C, −3.3 %/°C) */
  const LIQ = { agua: ['Agua', 998, (T) => 2.414e-5 * Math.pow(10, 247.8 / (T + 273.15 - 140))], glic: ['Glicerina al 50 %', 1126, (T) => 6.0e-3 * Math.exp(-0.033 * (T - 20))] };
  MC.defineSim('f14-poiseuille', function (sim) {
    sim.cols2('1fr 1.1fr');
    const cs = sim.canvas({ aspect: 0.85, label: 'Aguja y perfil de velocidades' });
    const cg = sim.canvas({ aspect: 1.1, label: 'Masa y caudal' });
    const tab = MC.results(sim, ['Aguja', 'Líquido', '<i>T</i> (°C)', '<i>h</i> (cm)', '<i>Q</i> (mL/s)', 'Re'], { decimals: [0, 0, 1, 1, 4, 0], title: 'Caudales' });
    /* diámetro real: tolerancia de fabricación oculta */
    const Dr = {}; for (const k in NEE) Dr[k] = NEE[k] * (1 + M.gauss(0, 0.02));
    const hist = new MC.History(['m'], { minDt: 0, max: 400 });
    let nS = -1, fitQ = null;
    sim.group('Montaje');
    sim.select('ag', { label: 'Aguja (38 mm)', options: Object.keys(NEE).map((k) => [k, `${k} G · ${NEE[k]} mm interno`]), value: '22', reset: true });
    sim.seg('liq', { label: 'Líquido', options: Object.keys(LIQ).map((k) => [k, LIQ[k][0]]), value: 'agua', reset: true });
    sim.slider('h', { label: 'Altura de presión <i>h</i>', min: 5, max: 40, step: 1, value: 20, unit: 'cm', fmt: (v) => String(Math.round(v)), reset: true });
    sim.slider('T', { label: 'Temperatura (DS18B20)', min: 15, max: 30, step: 0.5, value: 20, unit: '°C', fmt: (v) => MC.fix(v, 1), reset: true });
    sim.seg('dur', { label: 'Registro', options: [[30, '30 s'], [120, '2 min']], value: 30, reset: true });
    sim.group('Registro');
    sim.button('Agregar a la tabla', () => {
      if (!fitQ) return;
      const ph = phys();
      tab.add([+sim.p.ag, LIQ[sim.p.liq][0], sim.p.T, sim.p.h, fitQ.m / ph.rho * 1000, ph.Re]);
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('Q', 'Caudal medido', { hl: true });
    sim.out('Re', 'Número de Reynolds');
    sim.out('eta', 'Viscosidad del ajuste (Re < 300)', { hl: true });
    sim.out('ref', 'Valor de tabla a esta temperatura');
    const phys = () => {
      const r = Dr[sim.p.ag] / 2000, A = Math.PI * r * r, [, rho, etaF] = LIQ[sim.p.liq], eta = etaF(sim.p.T), h = sim.p.h / 100;
      const a = (8 * eta * LN) / (Math.PI * Math.pow(r, 4) * rho * G), b = KIN / (2 * G * A * A);
      const Q = (-a + Math.sqrt(a * a + 4 * b * h)) / (2 * b), v = Q / A;
      return { Q, v, rho, eta, Re: (rho * v * 2 * r) / eta };
    };
    sim.run({
      h: 0.05, startLabel: 'Registrar', speed: 4,
      reset() { hist.clear(); nS = -1; fitQ = null; },
      step() {
        const k = Math.floor(sim.t * 2), ph = phys();
        if (k !== nS) { nS = k; hist.push(sim.t, { m: ph.Q * ph.rho * 1000 * sim.t + M.gauss(0, 0.02) }, true); }
        if (sim.t >= +sim.p.dur) { fitQ = L.fitLine(hist.d.t, hist.d.m); sim.end(); }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 1) + ' s'
    });
    sim.onDraw(() => {
      const ph = phys();
      sim.set('Q', fitQ ? L.pm(fitQ.m / ph.rho * 1000, fitQ.sm / ph.rho * 1000, 'mL/s') : sim.t > 0 ? 'registrando…' : 'pulse «Registrar»');
      sim.set('Re', MC.fix(ph.Re, 0) + (ph.Re > 300 ? ' (la energía cinética ya pesa)' : ' (laminar)'));
      sim.set('ref', MC.fix(ph.eta * 1000, 3) + ' mPa·s');
      /* escena: aguja, perfil parabólico y gotas */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      const yc = H * 0.32, x0 = W * 0.08, x1 = W * 0.92, rp = 18 + (+NEE[sim.p.ag]) * 26;
      ctx.fillStyle = MC.alpha('--metal', 0.5); ctx.fillRect(x0, yc - rp - 6, x1 - x0, 2 * rp + 12);
      ctx.fillStyle = MC.alpha(sim.p.liq === 'agua' ? '--water' : '--c3', 0.35); ctx.fillRect(x0, yc - rp, x1 - x0, 2 * rp);
      const vmax = 2 * ph.v, ref = Math.max(0.05, vmax);
      ctx.strokeStyle = MC.col('--c1'); ctx.lineWidth = 1.6; ctx.beginPath();
      for (let k = -20; k <= 20; k++) { const u = k / 20, x = W * 0.3 + (1 - u * u) * (W * 0.45) * (vmax / ref); if (k === -20) ctx.moveTo(x, yc + u * rp); else ctx.lineTo(x, yc + u * rp); }
      ctx.stroke();
      for (let k = -16; k <= 16; k += 4) { const u = k / 20; D.arrow(ctx, W * 0.3, yc + u * rp, W * 0.3 + (1 - u * u) * W * 0.45 * (vmax / ref), yc + u * rp, { color: '--c1', width: 1, head: 5 }); }
      D.line(ctx, W * 0.3, yc - rp, W * 0.3, yc + rp, { color: '--ink-3' });
      MC.text(ctx, `perfil parabólico · v máx = ${MC.fix(vmax, 3)} m/s`, x0, yc + rp + 26, { size: 11.5, color: '--ink-2' });
      MC.text(ctx, `${sim.p.ag} G · Ø ${NEE[sim.p.ag]} mm (dibujo ampliado)`, x0, yc - rp - 14, { size: 11, color: '--ink-3' });
      /* goteo o chorro en el recipiente sobre la celda */
      const yr = H * 0.62, rate = ph.Q * 1e6;
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 1.5; ctx.strokeRect(W * 0.6, yr, W * 0.3, H * 0.28);
      const fill = hist.n ? Math.min(1, hist.last('m') / (+sim.p.dur * 0.8)) : 0;
      ctx.fillStyle = MC.alpha(sim.p.liq === 'agua' ? '--water' : '--c3', 0.45); ctx.fillRect(W * 0.6 + 1, yr + H * 0.28 * (1 - fill * 0.9), W * 0.3 - 2, H * 0.28 * fill * 0.9);
      ctx.fillStyle = MC.col('--metal'); ctx.fillRect(W * 0.57, yr + H * 0.28, W * 0.36, 6);
      if (sim.playing) {
        if (rate > 0.3) D.line(ctx, W * 0.75, yr - 40, W * 0.75, yr + 20, { color: '--water', width: 2 });
        else { const ph2 = (sim.t * rate * 20) % 1; D.circle(ctx, W * 0.75, yr - 40 + ph2 * 60, 3, { fill: '--water', color: 'none' }); }
      }
      D.module(ctx, W * 0.1, yr + H * 0.1, W * 0.3, H * 0.12, 'HX711', { fill: '--pcb-2', size: 10 });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.36;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: 0, xmax: +sim.p.dur, ymin: 0, ymax: Math.max(0.5, hist.n ? hist.last('m') * 1.15 : 0), xlabel: ['t', 's'], ylabel: ['m', 'g'], mt: 22, title: 'Masa en el recipiente (2 lecturas por segundo)' });
      P.frame();
      P.scatter(hist.d.t, hist.d.m, { color: '--c5', r: 2 });
      if (fitQ) P.fn(fitQ.f, { color: '--accent', width: 1.5 });
      const rows = tab.rows.filter((r) => r[0] === +sim.p.ag && r[1] === LIQ[sim.p.liq][0]);
      const lam = rows.filter((r) => r[5] < 300), turb = rows.filter((r) => r[5] >= 300);
      const r = NEE[sim.p.ag] / 2000;
      const { P: P2, f } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, lam.map((q) => q[3]), lam.map((q) => q[4]), { zeroX: true, zeroY: true, xr: [0, 40], xlabel: ['h', 'cm'], ylabel: ['Q', 'mL/s'], title: `Q contra h · ${sim.p.ag} G · ${LIQ[sim.p.liq][0]} (gris: Re ≥ 300)`, emptyText: rows.length ? '' : 'Agregue mediciones a la tabla', yr: [0, Math.max(0.01, ...rows.map((q) => q[4] * 1.15))] });
      P2.scatter(turb.map((q) => q[3]), turb.map((q) => q[4]), { color: '--ink-3', r: 4 });
      if (f && lam.length >= 3) {
        /* pendiente en (mL/s)/cm → (m³/s)/m con r nominal */
        const s = (f.m * 1e-6) / 0.01, eta = (Math.PI * Math.pow(r, 4) * ph.rho * G) / (8 * LN * s);
        sim.set('eta', `${L.pm(eta * 1000, (eta * 1000 * f.sm) / f.m, 'mPa·s')} (corte ${MC.fix(f.b * 1000, 2)} µL/s)`);
      } else sim.set('eta', 'agregue al menos 3 alturas con Re < 300');
    });
  });
})();
