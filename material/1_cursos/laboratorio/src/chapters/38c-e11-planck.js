/* Práctica E11 · Constante de Planck con LED */
(function () {
  'use strict';
  const MC = window.MC, M = MC.M, D = MC.draw, L = MC.lab;
  const HC = 1239.84, NVT = 0.0514, RS = 15, RSH = 1000, RP = 10000;
  const LED = {
    ir: ['Infrarrojo', 940, '#8a3b3b'], rojo: ['Rojo', 630, '#d62828'], ambar: ['Ámbar', 590, '#f4a300'],
    verde: ['Verde', 565, '#3aa655'], azul: ['Azul', 470, '#2456d6'], violeta: ['Violeta', 405, '#7b3fd1']
  };
  MC.defineSim('e11-planck', function (sim) {
    sim.cols2('1.1fr 1fr');
    const cs = sim.canvas({ aspect: 0.95, label: 'Curvas I–V' });
    const cg = sim.canvas({ aspect: 0.95, label: 'Voltaje de encendido contra 1/λ' });
    const tab = MC.results(sim, ['LED', 'λ (nm)', '1/λ (1/µm)', '<i>I</i><sub>u</sub> (mA)', '<i>V</i><sub>0</sub> (V)', '<i>hc</i>/λ (eV)', 'δ (eV)'], { decimals: [0, 0, 4, 2, 3, 3, 3], title: 'Encendido de los LED' });
    const V0 = {}; for (const k in LED) V0[k] = HC / LED[k][1] - (0.2 + M.gauss(0, 0.03));   /* voltaje a 0.1 mA */
    const curves = {};
    let cur = null;
    const solve = (k, p) => {
      const vt = 3.3 * p, rt = RP * p * (1 - p) + RSH;
      const f = (I) => vt - I * rt - (V0[k] + NVT * Math.log(I / 1e-4) + I * RS);
      let lo = -30, hi = Math.log(3.3 / rt + 1e-12);
      if (f(Math.exp(hi)) > 0) return Math.exp(hi);
      for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(Math.exp(m)) > 0) lo = m; else hi = m; }
      return Math.exp(lo);
    };
    const vAt = (c, ith) => {
      const vb = ith * RSH;
      for (let i = 1; i < c.vb.length; i++) if (c.vb[i] >= vb && c.vb[i - 1] < vb) { const u = (vb - c.vb[i - 1]) / (c.vb[i] - c.vb[i - 1]); return c.v[i - 1] + u * (c.v[i] - c.v[i - 1]); }
      return NaN;
    };
    sim.group('LED');
    sim.select('led', { label: 'Color', options: Object.keys(LED).map((k) => [k, LED[k][0]]), value: 'rojo' });
    sim.select('ith', { label: 'Corriente de encendido', options: [[0.05, '0.05 mA'], [0.1, '0.1 mA'], [0.2, '0.2 mA']], value: 0.1 });
    sim.group('Medición');
    sim.button('Barrer el potenciómetro', () => {
      const k = sim.p.led, c = { v: [], vb: [], i: [] };
      for (let j = 0; j <= 300; j++) {
        const p = j / 300, I = solve(k, p), vb = I * RSH + M.gauss(0, 0.003), va = 3.3 * p - I * RP * p * (1 - p) + M.gauss(0, 0.003);
        c.v.push(va - vb); c.vb.push(vb); c.i.push((vb / RSH) * 1000);
      }
      curves[k] = c; cur = k; sim.redraw();
    }, { primary: true });
    sim.button('Agregar el punto', () => {
      const k = sim.p.led, c = curves[k]; if (!c) return;
      const v = vAt(c, sim.p.ith / 1000); if (!isFinite(v)) return;
      const lam = LED[k][1];
      tab.add([LED[k][0], lam, 1000 / lam, sim.p.ith, v, HC / lam, HC / lam - v]);
    });
    sim.button('Borrar la última', () => tab.undo());
    sim.out('v0', 'Voltaje en la corriente de encendido', { hl: true });
    sim.out('h', 'Constante de Planck (pendiente)', { hl: true });
    sim.out('d', 'Ordenada');
    sim.onDraw(() => {
      const k = sim.p.led, c = curves[k], v = c ? vAt(c, sim.p.ith / 1000) : NaN;
      sim.set('v0', c ? (isFinite(v) ? `${MC.fix(v, 3)} V · hc/λ = ${MC.fix(HC / LED[k][1], 3)} eV` : 'no llega a esa corriente') : 'barra el potenciómetro');
      const ctx = cs.ctx;
      D.clear(cs);
      const P = new MC.Plot(ctx, { x: 0, y: 0, w: cs.w, h: cs.h, xmin: 0, xmax: 3.3, ymin: 0, ymax: 1.6, xlabel: ['V', 'V'], ylabel: ['I', 'mA'], mt: 22, title: 'Curvas I–V de los LED barridos' });
      P.frame();
      P.hline(sim.p.ith, { color: '--ink-3', dash: [4, 3], label: `${sim.p.ith} mA` });
      for (const kk in curves) P.xy(curves[kk].v, curves[kk].i, { color: LED[kk][2], width: kk === k ? 2.4 : 1.2 });
      if (isFinite(v)) P.vline(v, { color: LED[k][2], dash: [3, 3], label: MC.fix(v, 2) + ' V' });
      /* LED encendido según la corriente máxima */
      const imax = c ? Math.max(...c.i) : 0, gx = cs.w * 0.2, gy = cs.h * 0.3;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 40);
      g.addColorStop(0, MC.alpha(LED[k][2], Math.min(0.9, imax))); g.addColorStop(1, MC.alpha(LED[k][2], 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, 40, 0, 7); ctx.fill();
      ctx.fillStyle = MC.alpha(LED[k][2], 0.85); ctx.beginPath(); ctx.arc(gx, gy, 9, Math.PI, 0); ctx.lineTo(gx + 9, gy + 14); ctx.lineTo(gx - 9, gy + 14); ctx.fill();
      D.line(ctx, gx - 4, gy + 14, gx - 4, gy + 34, { color: '--metal', width: 1.5 }); D.line(ctx, gx + 4, gy + 14, gx + 4, gy + 28, { color: '--metal', width: 1.5 });
      MC.text(ctx, `${LED[k][0]} · ${LED[k][1]} nm`, gx, gy + 50, { size: 11, align: 'center', color: '--ink-2' });
      /* ajuste */
      const c2 = cg.ctx;
      D.clear(cg);
      const rows = tab.rows.filter((r) => Math.abs(r[3] - sim.p.ith) < 1e-9);
      const { f } = MC.fitPlot(c2, { x: 0, y: 0, w: cg.w, h: cg.h }, rows.map((r) => r[2]), rows.map((r) => r[4]), { xr: [0.9, 2.6], yr: [0.5, 3.2], xlabel: ['1/λ', '1/µm'], ylabel: ['V₀', 'V'], title: `V₀ contra 1/λ · ${sim.p.ith} mA` });
      if (f && rows.length >= 3) {
        const h = (1.602177e-19 * f.m * 1e-6) / 2.99792e8, sh = (h * f.sm) / f.m;
        sim.set('h', `${L.pm(h * 1e34, sh * 1e34, '×10⁻³⁴ J·s')} (${MC.fix((100 * (h - 6.62607e-34)) / 6.62607e-34, 1)} %)`);
        sim.set('d', `${L.pm(f.b, f.sb, 'V')}`);
      } else { sim.set('h', 'agregue al menos 3 colores con esta corriente'); sim.set('d', '—'); }
    });
  });
})();
