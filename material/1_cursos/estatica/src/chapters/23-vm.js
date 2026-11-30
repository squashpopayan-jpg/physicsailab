/* Capítulo 23 — Diagramas V y M */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('vm-diagramas', function (sim) {
    const cv = sim.canvas({ aspect: 1 });
    sim.seg('t', { label: 'Apoyos', options: [['simple', 'Apoyada'], ['cantL', 'Voladizo']], value: 'simple' });
    EM.sl(sim, 'a', 'Apoyo A', 0, 4, 0.1, 0, 'm');
    EM.sl(sim, 'b', 'Apoyo B', 5, 10, 0.1, 8, 'm');
    EM.sl(sim, 'P', 'Carga puntual', -20, 20, 1, 0, 'kN');
    EM.sl(sim, 'xp', 'Posición de P', 0, 10, 0.1, 5, 'm');
    EM.sl(sim, 'w1', 'Distribuida: inicio', 0, 10, 0.5, 3, 'kN/m');
    EM.sl(sim, 'w2', 'Distribuida: final', 0, 10, 0.5, 3, 'kN/m');
    EM.sl(sim, 'M', 'Par aplicado (en x = 6 m)', -40, 40, 2, 0, 'kN·m');
    sim.out('R', 'Reacciones', { hl: true });
    sim.out('mx', 'M máximo · mínimo');
    sim.out('v', '|V| máximo');
    sim.onDraw(() => {
      const p = sim.p, loads = [];
      if (p.P) loads.push({ t: 'P', x: p.xp, P: p.P });
      if (p.w1 || p.w2) loads.push({ t: 'w', a: 0, b: 10, w1: p.w1, w2: p.w2 });
      if (p.M) loads.push({ t: 'M', x: 6, M: p.M });
      sim.ctl.a.show(p.t === 'simple'); sim.ctl.b.show(p.t === 'simple');
      const spec = { L: 10, type: p.t, a: p.a, b: p.b, loads }, B = st.beam(spec), s = B.sample(300);
      EM.draw.clear(cv);
      const h = cv.h;
      const v = cd.view(cv, { x0: -1, x1: 11, y0: -1.8, y1: 1.8, box: { x: 0, y: 0, w: cv.w, h: h * 0.3 } });
      cd.beamSpec(v, spec, B, { fh: 1, wh: 0.6, reactions: false });
      const xs = s.map((q) => q.x);
      const plot = (y, key, lab, color) => {
        const vals = s.map((q) => q[key]), mx = Math.max(1, ...vals.map(Math.abs)) * 1.2;
        const pl = new EM.Plot(cv.ctx, { x: 0, y, w: cv.w, h: h * 0.35, xmin: 0, xmax: 10, ymin: -mx, ymax: mx, ylabel: lab, mb: 26, mt: 8 });
        pl.frame().xy(xs, vals, { color, fill: color, base: 0 });
        return pl;
      };
      plot(h * 0.3, 'V', 'V (kN)', '--c1');
      const pm = plot(h * 0.65, 'M', 'M (kN·m)', '--c2');
      if (Math.abs(B.Mmax.M) > 0.05) pm.dot(B.Mmax.x, B.Mmax.M, { color: '--c2', label: EM.fix(B.Mmax.M, 1) });
      if (B.Mmin.M < -0.05) pm.dot(B.Mmin.x, B.Mmin.M, { color: '--c2', label: EM.fix(B.Mmin.M, 1), dy: 14 });
      sim.set('R', p.t === 'simple' ? 'R_A = ' + EM.fix(B.re.RA, 2) + ' · R_B = ' + EM.fix(B.re.RB, 2) + ' kN' : 'R = ' + EM.fix(B.re.R, 2) + ' kN · M = ' + EM.fix(B.re.M, 2) + ' kN·m');
      sim.set('mx', EM.fix(Math.max(0, B.Mmax.M), 2) + ' (x=' + EM.fix(B.Mmax.x, 2) + ') · ' + EM.fix(Math.min(0, B.Mmin.M), 2) + ' kN·m');
      sim.set('v', EM.fix(Math.abs(B.Vmax.V), 2) + ' kN');
    });
  });

  EM.defineSim('vm-optimo', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'a', 'Voladizo a / L', 0, 0.35, 0.001, 0.12);
    sim.out('m', 'M máx + · |M mín| (×wL²)', { hl: true });
    const m = (a) => {
      const B = st.beam({ L: 1, a, b: 1 - a, loads: [{ t: 'w', a: 0, b: 1, w1: 1, w2: 1 }] });
      return [Math.max(0, B.Mmax.M), Math.max(0, -B.Mmin.M)];
    };
    let curve = null;
    sim.onDraw(() => {
      if (!curve) curve = Array.from({ length: 71 }, (_, i) => [i * 0.005, ...m(i * 0.005)]);
      const a = sim.p.a, q = m(a);
      EM.draw.clear(cv);
      const pl = new EM.Plot(cv.ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: 0.35, ymin: 0, ymax: 0.13, xlabel: 'a / L', ylabel: '|M| / wL²' });
      pl.frame();
      pl.xy(curve.map((c) => c[0]), curve.map((c) => c[1]), { color: '--c1' });
      pl.xy(curve.map((c) => c[0]), curve.map((c) => c[2]), { color: '--c2' });
      pl.vline((Math.SQRT2 - 1) / 2, { label: '0.207' });
      pl.dot(a, q[0], { color: '--c1' }).dot(a, q[1], { color: '--c2' });
      pl.legend([{ label: 'positivo (centro)', color: '--c1' }, { label: 'negativo (apoyos)', color: '--c2' }]);
      sim.set('m', EM.fix(q[0], 4) + ' · ' + EM.fix(q[1], 4));
    });
  });
})();
