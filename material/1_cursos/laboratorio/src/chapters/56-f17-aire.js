/* Práctica F17 · El peso del aire */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const G = MC.K.gPop, RG = 8.314, MM = 0.028965, PV = 2339, VB = 2.05e-3, VS = 0.35e-3, DH = 0.1;
  MC.defineSim('f17-aire', function (sim) {
    sim.cols2('1fr 1.1fr');
    const cs = sim.canvas({ aspect: 0.85, label: 'Botella, balanza y jarra' });
    const cg = sim.canvas({ aspect: 1.1, label: 'Balanza y ajuste' });
    const tab = MC.results(sim, ['Δ<i>V</i> leído (mL)', 'Niveles igualados', 'Δ<i>m</i> (g)', '<i>p</i><sub>man</sub> antes (bar)'], { decimals: [0, 0, 3, 2], title: 'Descargas' });
    const pA = MC.K.pPop + M.gauss(0, 120), TK = 293.15 + M.gauss(0, 0.4), rho0 = (pA * MM) / (RG * TK);
    const hist = new MC.History(['m'], { minDt: 0, max: 600 });
    let mAir = 0, rel = 0, relTot = 0, relM = 0, m1 = 0, pg1 = 0, nS = -1, heat = 0;
    const pg = () => (mAir / 1000 / (rho0 * VB)) * pA;   /* presión manométrica en Pa */
    const read = () => mAir + 0.004 * heat * M.gauss(0, 1) + M.gauss(0, 0.006);
    sim.group('Inflar');
    sim.button('Bombear 5 veces', () => {
      if (rel > 0) return;
      if (pg() > 3.0e5) { sim.set('warn', '¡Ya pasó de 3 bar! No infle más.'); return; }
      mAir += 5 * VS * rho0 * 1000; heat = 1; sim.set('warn', 'espere a que la botella se enfríe y la lectura se estabilice');
    });
    sim.group('Descargar a la jarra');
    sim.slider('dV', { label: 'Volumen que va a recoger', min: 200, max: 1500, step: 50, value: 500, unit: 'mL', fmt: (v) => String(Math.round(v)) });
    sim.check('lev', { label: 'Igualar los niveles de la jarra y el platón antes de leer', value: true });
    sim.button('Soltar y anotar', () => {
      if (rel > 0) return;
      const f = (pA - PV - (sim.p.lev ? 0 : 1000 * G * DH)) / pA;
      relM = sim.p.dV * 1e-6 * f * rho0 * 1000;
      if (relM > mAir - 0.05) { sim.set('warn', 'no queda tanto aire: elija un volumen menor'); return; }
      m1 = read(); pg1 = pg(); rel = 3; relTot = 3; sim.set('warn', '');
    }, { primary: true });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('m', 'Lectura de la balanza', { hl: true });
    sim.out('pg', 'Manómetro del inflador');
    sim.out('warn', 'Aviso');
    sim.out('raw', 'ρ sin corregir (pendiente)', { hl: true });
    sim.out('cor', 'ρ del aire seco (corregida)');
    sim.out('id', 'Gas ideal con el BMP280');
    sim.run({
      h: 0.05, autoplay: true, speeds: false,
      reset() { },
      step(h) {
        heat *= Math.exp(-h / 40);
        if (rel > 0) {
          const d = Math.min(rel, h);
          mAir -= (relM * d) / relTot; rel -= d;
          if (rel <= 1e-9) { rel = 0; const m2 = read(); tab.add([sim.p.dV, sim.p.lev ? 'sí' : 'no', m1 - m2, pg1 / 1e5]); }
        }
        const k = Math.floor(sim.t / 2);
        if (k !== nS) { nS = k; hist.push(sim.t, { m: read() }, true); }
      },
      timeFmt: (t) => 't = ' + MC.fix(t, 0) + ' s'
    });
    sim.onDraw(() => {
      sim.set('m', MC.fix(hist.n ? hist.last('m') : 0, 3) + ' g');
      sim.set('pg', MC.fix(pg() / 1e5, 2) + ' bar = ' + MC.fix(pg() / 6895, 0) + ' psi');
      /* escena */
      const ctx = cs.ctx;
      D.clear(cs);
      const W = cs.w, H = cs.h;
      /* botella acostada sobre la balanza */
      const bx = W * 0.06, by = H * 0.18, bl = W * 0.5, bh = H * 0.16;
      ctx.fillStyle = MC.alpha('--glass', 0.5 + 0.4 * Math.min(1, pg() / 3e5)); ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(bx, by, bl, bh, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = MC.col('--lego-red'); ctx.fillRect(bx + bl, by + bh * 0.3, 14, bh * 0.4);
      ctx.fillStyle = MC.col('--metal'); ctx.fillRect(bx + bl + 14, by + bh * 0.42, 10, bh * 0.16);
      ctx.fillStyle = MC.col('--metal'); ctx.fillRect(bx - 4, by + bh + 4, bl + 30, 6);
      D.module(ctx, bx + bl * 0.3, by + bh + 14, bl * 0.4, 20, 'celda + HX711', { fill: '--pcb-2', size: 9 });
      D.gauge(ctx, bx + bl * 0.5, by - 36, 26, pg() / 1e5, 4, { label: 'bar' });
      /* jarra invertida en el platón */
      const jx = W * 0.62, jw = W * 0.26, jy = H * 0.4, jh = H * 0.45, py = H * 0.82;
      D.fluid(ctx, W * 0.55, py, W * 0.42, H * 0.95 - py, {});
      ctx.strokeStyle = MC.col('--ink-2'); ctx.strokeRect(W * 0.55, py - 10, W * 0.42, H * 0.95 - py + 10);
      const air = rel > 0 ? (sim.p.dV * (1 - rel / relTot)) / 2000 : 0;
      D.fluid(ctx, jx, jy + air * jh, jw, jh - air * jh + (py - jy - jh), {});
      ctx.strokeStyle = MC.col('--ink-2'); ctx.lineWidth = 2; ctx.strokeRect(jx, jy, jw, jh + 8);
      for (let k = 0; k <= 4; k++) { const yy = jy + (k / 4) * jh; D.line(ctx, jx, yy, jx + 10, yy, { color: '--ink-2' }); MC.text(ctx, String(k * 500), jx + 13, yy + 4, { size: 9, mono: true, color: '--ink-3' }); }
      MC.text(ctx, 'mL', jx + jw - 18, jy - 6, { size: 10, color: '--ink-3' });
      D.line(ctx, bx + bl + 24, by + bh / 2, jx + jw / 2, by + bh / 2, { color: '--ink-3', width: 2 });
      D.line(ctx, jx + jw / 2, by + bh / 2, jx + jw / 2, jy + jh + 4, { color: '--ink-3', width: 2 });
      if (rel > 0) for (let k = 0; k < 6; k++) { const yy = jy + jh - (((sim.t * 90 + k * 30) % (jh * (1 - air) + 1))); D.circle(ctx, jx + jw / 2 + (k % 2 ? 6 : -6), yy, 3.5, { fill: '--paper', color: '--ink-3' }); }
      MC.text(ctx, `BMP280: ${MC.fix(pA / 100, 1)} hPa · ${MC.fix(TK - 273.15, 1)} °C`, 10, H - 10, { size: 11.5, mono: true, color: '--ink-2' });
      /* gráficas */
      const c2 = cg.ctx;
      D.clear(cg);
      const h1 = cg.h * 0.36, tN = hist.n ? hist.d.t[hist.n - 1] : 0;
      const P = new MC.Plot(c2, { x: 0, y: 0, w: cg.w, h: h1, xmin: Math.max(0, tN - 120), xmax: Math.max(120, tN), ymin: -0.2, ymax: Math.max(4, ...hist.d.m) * 1.15, xlabel: ['t', 's'], ylabel: ['m', 'g'], mt: 22, title: 'Balanza (tarada con la botella sin inflar)' });
      P.frame();
      P.xy(hist.d.t, hist.d.m, { color: '--c5', width: 1.4 });
      const xs = tab.rows.map((r) => r[0] / 1000), ys = tab.rows.map((r) => r[2]);
      const { f } = MC.fitPlot(c2, { x: 0, y: h1, w: cg.w, h: cg.h - h1 }, xs, ys, { prop: true, zeroX: true, zeroY: true, xlabel: ['ΔV', 'L'], ylabel: ['Δm', 'g'], title: 'Masa perdida contra volumen recogido (gris: nivel del mar)', curve: (x) => 1.204 * x });
      if (f && xs.length >= 2) {
        sim.set('raw', L.pm(f.m, f.sm, 'kg/m³'));
        const lev = tab.rows.every((r) => r[1] === 'sí');
        sim.set('cor', lev ? L.pm((f.m * pA) / (pA - PV), (f.sm * pA) / (pA - PV), 'kg/m³') + ' (vapor de agua)' : 'iguale los niveles en todas las descargas para corregir');
      } else { sim.set('raw', 'haga al menos 2 descargas'); sim.set('cor', '—'); }
      sim.set('id', MC.fix(rho0, 3) + ' kg/m³ (nivel del mar: 1.204)');
    });
  });
})();
