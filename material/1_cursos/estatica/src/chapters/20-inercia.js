/* Capítulo 20 — Momentos de inercia */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('ine-paralelo', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'd', 'Posición del eje (desde el centroide)', -150, 150, 1, 60, 'mm');
    EM.sl(sim, 'b', 'Base', 20, 120, 5, 60, 'mm');
    EM.sl(sim, 'h', 'Altura', 40, 160, 5, 120, 'mm');
    sim.out('I', 'I respecto del eje', { hl: true });
    sim.out('p', 'Ī + A d²');
    sim.onDraw(() => {
      const p = sim.p, Ic = (p.b * p.h ** 3) / 12, A = p.b * p.h, I = Ic + A * p.d * p.d;
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -110, x1: 110, y0: -165, y1: 165, box: { x: 0, y: 0, w: cv.w * 0.38, h: cv.h } });
      cd.fill(v, [[-p.b / 2, -p.h / 2], [p.b / 2, -p.h / 2], [p.b / 2, p.h / 2], [-p.b / 2, p.h / 2]], { color: '--accent', alpha: 0.28 });
      cd.line(v, [-100, 0], [100, 0], { color: '--ink-3', dash: [6, 4] });
      cd.line(v, [-100, p.d], [100, p.d], { color: '--c2', width: 2 });
      cd.text(v, [80, p.d], 'eje', { dy: -9, color: '--c2' });
      const mx = (Ic + A * 150 * 150) / 1e6;
      const pl = new EM.Plot(cv.ctx, { x: cv.w * 0.4, y: 0, w: cv.w * 0.6, h: cv.h, xmin: -150, xmax: 150, ymin: 0, ymax: mx, xlabel: 'd (mm)', ylabel: 'I (10⁶ mm⁴)' });
      pl.frame().fn((d) => (Ic + A * d * d) / 1e6, { color: '--c1' }).hline(Ic / 1e6, { label: 'Ī' }).dot(p.d, I / 1e6, { color: '--c2' });
      sim.set('I', EM.fix(I / 1e6, 3) + ' × 10⁶ mm⁴');
      sim.set('p', EM.fix(Ic / 1e6, 3) + ' + ' + EM.fix((A * p.d * p.d) / 1e6, 3) + ' × 10⁶');
    });
  });

  EM.defineSim('ine-seccion', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    sim.seg('f', { label: 'Forma', options: [['I', 'I'], ['T', 'T'], ['caja', 'Caja'], ['rect', 'Maciza']], value: 'I' });
    EM.sl(sim, 'h', 'Altura total', 60, 300, 5, 200, 'mm');
    EM.sl(sim, 'b', 'Ancho', 30, 200, 5, 100, 'mm');
    EM.sl(sim, 'tf', 'Espesor de aleta', 4, 30, 1, 10, 'mm');
    EM.sl(sim, 'tw', 'Espesor de alma', 4, 30, 1, 10, 'mm');
    sim.out('I', 'Ī_x', { hl: true });
    sim.out('A', 'Área · ȳ desde la base');
    sim.out('e', 'Eficiencia I/A² (cuadrado macizo = 0.083)');
    sim.onDraw(() => {
      const p = sim.p, h = p.h, b = p.b, tf = Math.min(p.tf, h / 2.5), tw = Math.min(p.tw, b / 2);
      let parts;
      if (p.f === 'I') parts = [[(-b) / 2, 0, b, tf], [-tw / 2, tf, tw, h - 2 * tf], [-b / 2, h - tf, b, tf]];
      else if (p.f === 'T') parts = [[-tw / 2, 0, tw, h - tf], [-b / 2, h - tf, b, tf]];
      else if (p.f === 'caja') parts = [[-b / 2, 0, b, tf], [-b / 2, tf, tw, h - 2 * tf], [b / 2 - tw, tf, tw, h - 2 * tf], [-b / 2, h - tf, b, tf]];
      else parts = [[-b / 2, 0, b, h]];
      const s = st.composite(parts.map((q) => st.rect(q[0], q[1], q[2], q[3])));
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -170, x1: 170, y0: -15, y1: 315 });
      for (const q of parts) cd.fill(v, [[q[0], q[1]], [q[0] + q[2], q[1]], [q[0] + q[2], q[1] + q[3]], [q[0], q[1] + q[3]]], { color: '--accent', alpha: 0.4, stroke: '--accent' });
      cd.line(v, [-150, s.cy], [150, s.cy], { color: '--c2', dash: [7, 4], width: 1.6 });
      cd.text(v, [130, s.cy], 'eje neutro', { dy: -9, size: 11, color: '--c2' });
      cd.dim(v, [-b / 2 - 5, 0], [-b / 2 - 5, h], h + ' mm', -18);
      sim.set('I', EM.fix(s.Ix / 1e6, 3) + ' × 10⁶ mm⁴');
      sim.set('A', EM.fix(s.A, 0) + ' mm² · ' + EM.fix(s.cy, 1) + ' mm');
      sim.set('e', EM.fix(s.Ix / (s.A * s.A), 3));
    });
  });
})();
