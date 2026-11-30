/* Capítulo 18 — Cargas distribuidas y Pappus */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('dist-trap', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'w1', 'Intensidad inicial', 0, 10, 0.5, 2, 'kN/m');
    EM.sl(sim, 'w2', 'Intensidad final', 0, 10, 0.5, 8, 'kN/m');
    EM.sl(sim, 'a', 'Inicio', 0, 5, 0.25, 1, 'm');
    EM.sl(sim, 'l', 'Longitud cargada', 0.5, 8, 0.25, 6, 'm');
    sim.out('R', 'Resultante y posición', { hl: true });
    sim.out('r', 'R_A · R_B');
    sim.onDraw(() => {
      const p = sim.p, b = Math.min(8, p.a + p.l);
      const q = { t: 'w', a: p.a, b, w1: p.w1, w2: p.w2 }, res = st.distResultant([q]), spec = { L: 8, loads: [q] }, B = st.beam(spec);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -0.8, x1: 8.8, y0: -2.4, y1: 2.2 });
      cd.beamSpec(v, spec, B, { wh: 1.2 });
      if (res.R > 0) {
        cd.line(v, [res.x, -1.9], [res.x, 1.7], { color: '--c2', dash: [5, 4], width: 1.2 });
        cd.joint(v, [res.x, 0], { r: 5, fill: '--c2' });
        cd.dim(v, [0, -1.9], [res.x, -1.9], EM.fix(res.x, 2) + ' m', 0);
      }
      sim.set('R', EM.fix(res.R, 2) + ' kN' + (res.R > 0 ? ' en x = ' + EM.fix(res.x, 3) + ' m' : ''));
      sim.set('r', EM.fix(B.re.RA, 2) + ' · ' + EM.fix(B.re.RB, 2) + ' kN');
    });
  });

  EM.defineSim('dist-pappus', function (sim) {
    const cv = sim.canvas({ aspect: 1.4 });
    const view = new EM.View3D(sim, cv, { radius: 3.4, el: st.rad(35) });
    sim.seg('s', { label: 'Sección', options: [['c', 'Círculo'], ['r', 'Cuadrado'], ['t', 'Triángulo']], value: 'c' });
    EM.sl(sim, 'd', 'Distancia del centroide al eje', 0.8, 2.2, 0.05, 1.5, 'm');
    EM.sl(sim, 'a', 'Tamaño (radio o semilado)', 0.2, 0.7, 0.02, 0.4, 'm');
    EM.sl(sim, 'g', 'Ángulo girado', 30, 360, 5, 270, '°');
    sim.out('V', 'Volumen = ángulo · ȳ · A', { hl: true });
    sim.out('A', 'Superficie = ángulo · ȳ · L');
    sim.onDraw(() => {
      const p = sim.p, a = p.a;
      const sec = p.s === 'c' ? Array.from({ length: 16 }, (_, i) => [a * Math.cos((i * Math.PI) / 8), a * Math.sin((i * Math.PI) / 8)])
        : p.s === 'r' ? [[-a, -a], [a, -a], [a, a], [-a, a]]
          : [[-a, -a * 0.577], [a, -a * 0.577], [0, a * 1.155]];
      const A = p.s === 'c' ? Math.PI * a * a : p.s === 'r' ? 4 * a * a : Math.sqrt(3) * a * a;
      const L = p.s === 'c' ? 2 * Math.PI * a : p.s === 'r' ? 8 * a : 6 * a;
      const g = st.rad(p.g), pt = (q, t) => [(p.d + q[0]) * Math.cos(t), (p.d + q[0]) * Math.sin(t), q[1]];
      view.begin().axes({ len: 1.4, neg: 0 });
      const n = Math.max(4, Math.round(p.g / 15));
      for (let i = 0; i < n; i++) {
        const t0 = (g * i) / n, t1 = (g * (i + 1)) / n;
        for (let k = 0; k < sec.length; k++) {
          const q = sec[k], r = sec[(k + 1) % sec.length];
          view.poly([pt(q, t0), pt(r, t0), pt(r, t1), pt(q, t1)], { fill: '--accent', alpha: 0.55 });
        }
      }
      view.poly(sec.map((q) => pt(q, 0)), { fill: '--c2', alpha: 0.8, stroke: '--c2' });
      view.poly(sec.map((q) => pt(q, g)), { fill: '--c2', alpha: 0.8, stroke: '--c2' });
      view.arc([0, 0, 0], [1, 0, 0], [0, 1, 0], p.d, 0, g, { color: '--c5', width: 2.4 });
      view.render();
      sim.set('V', EM.fix(g * p.d * A, 4) + ' m³');
      sim.set('A', EM.fix(g * p.d * L, 4) + ' m²');
    });
  });
})();
