/* Capítulo 19 — Hidrostática */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd, g = st.g;
  EM.defineSim('hid-compuerta', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'd', 'Profundidad del borde superior', 0, 5, 0.1, 1, 'm');
    EM.sl(sim, 'l', 'Largo de la compuerta', 0.5, 3, 0.1, 2, 'm');
    EM.sl(sim, 'th', 'Inclinación con la horizontal', 20, 90, 1, 90, '°');
    EM.sl(sim, 'b', 'Ancho', 0.5, 4, 0.1, 1.5, 'm');
    sim.out('F', 'Fuerza resultante', { hl: true });
    sim.out('c', 'Centro de presión bajo el borde superior (en el plano)');
    sim.onDraw(() => {
      const p = sim.p, th = st.rad(p.th), r = st.gate(1000, p.d, p.l, p.b, th);
      const A = [0, -p.d], u = [Math.cos(th), -Math.sin(th)], B = [A[0] + u[0] * p.l, A[1] + u[1] * p.l];
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -5, x1: 5, y0: -8.4, y1: 0.8 });
      cd.fill(v, [[-5, 0], [A[0], 0], A, B, [B[0], -8.4], [-5, -8.4]], { color: '--c1', alpha: 0.16, stroke: false });
      cd.line(v, [-5, 0], [0.5, 0], { color: '--c1', width: 2 });
      cd.line(v, A, B, { color: '--ink', width: 6 });
      /* presión: normal hacia la compuerta desde el lado del agua */
      const n = [Math.sin(th), Math.cos(th)];
      const tips = [];
      for (let i = 0; i <= 8; i++) {
        const s = (p.l * i) / 8, q = [A[0] + u[0] * s, A[1] + u[1] * s], h = -q[1], L = h * 0.35;
        const o = [q[0] - n[0] * L, q[1] - n[1] * L];
        tips.push(o);
        if (L > 0.1) cd.force(v, q, [n[0] * L, n[1] * L], 1, { into: true, color: '--c1', width: 1.2, head: 7 });
      }
      cd.path(v, tips, { color: '--c1', width: 1.4 });
      const s = r.fromTop, cp = [A[0] + u[0] * s, A[1] + u[1] * s], cg = [A[0] + u[0] * p.l / 2, A[1] + u[1] * p.l / 2];
      cd.force(v, cp, [n[0] * 2.4, n[1] * 2.4], 1, { into: false, color: '--c2', width: 3.4, label: 'F' });
      cd.joint(v, cg, { r: 4.5, fill: '--gold' }); cd.joint(v, cp, { r: 4.5, fill: '--c2' });
      cd.text(v, cg, 'centroide', { dx: -42, size: 11 });
      sim.set('F', EM.fix(r.F / 1000, 2) + ' kN');
      sim.set('c', EM.fix(r.fromTop, 3) + ' m (centroide a ' + EM.fix(p.l / 2, 3) + ' m)');
    });
  });

  EM.defineSim('hid-presa', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    EM.sl(sim, 'h', 'Nivel del agua', 0, 10, 0.1, 9, 'm');
    EM.sl(sim, 'B', 'Ancho de la base', 3, 14, 0.2, 8, 'm');
    EM.sl(sim, 'c', 'Ancho de la corona', 0.5, 3, 0.1, 2, 'm');
    EM.sl(sim, 'k', 'Subpresión k', 0, 1, 0.05, 0.5);
    EM.sl(sim, 'mu', 'Fricción base-roca μ', 0.4, 1, 0.01, 0.7);
    sim.out('o', 'Factor al vuelco', { hl: true });
    sim.out('s', 'Factor al deslizamiento');
    sim.out('e', 'Excentricidad · límite B/6');
    sim.out('q', 'Presión en pie · en talón');
    sim.onDraw(() => {
      const p = sim.p, H = 10, B = p.B, c = Math.min(p.c, B);
      const d = st.dam({ H, c, B, h: p.h, mu: p.mu, k: p.k });
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -4, x1: B + 9, y0: -4.5, y1: 11.5 });
      cd.fill(v, [[B, 0], [B + 9, 0], [B + 9, p.h], [B, p.h]], { color: '--c1', alpha: 0.18, stroke: false });
      cd.fill(v, [[0, 0], [B, 0], [B, H], [B - c, H]], { color: '--surface-3' });
      cd.ground(v, [-3, 0], [0, 0], 1);
      if (p.h > 0.2) {
        const L = p.h * 0.55;
        cd.fill(v, [[B, p.h], [B + L, 0], [B, 0]], { color: '--c1', alpha: 0.3, stroke: '--c1' });
        cd.force(v, [B, p.h / 3], [-3.5, 0], 1, { into: true, color: '--c2', label: EM.fix(d.F / 1000, 0) + ' kN' });
        if (p.k > 0) cd.fill(v, [[0, 0], [B, 0], [B, -p.k * p.h * 0.3]], { color: '--pos', alpha: 0.25, stroke: '--pos' });
      }
      const xg = d.Mr / d.W;
      cd.force(v, [xg, H * 0.45], [0, -3], 1, { color: '--c4', label: 'W' });
      /* tercio central y punto de la resultante */
      cd.line(v, [B / 3, -2.6], [(2 * B) / 3, -2.6], { color: '--c3', width: 6 });
      cd.line(v, [0, -2.6], [B, -2.6], { color: '--ink-3', width: 1 });
      const x = Math.max(-1, Math.min(B + 1, d.x));
      cd.force(v, [x, -3.9], [0, 1.1], 1, { color: d.middleThird ? '--c3' : '--pos' });
      cd.text(v, [x, -4.3], 'resultante', { size: 11 });
      cd.joint(v, [0, 0], { r: 4, fill: '--ink' }); cd.text(v, [0, 0], 'pie', { dx: -14, dy: 12, size: 11 });
      sim.set('o', p.h ? EM.fix(d.FSo, 2) + (d.FSo < 1 ? ' · ¡vuelca!' : '') : '∞');
      sim.set('s', p.h ? EM.fix(d.FSs, 2) + (d.FSs < 1 ? ' · ¡desliza!' : '') : '∞');
      sim.set('e', EM.fix(d.e, 3) + ' m · ' + EM.fix(B / 6, 3) + ' m' + (d.middleThird ? '' : ' · fuera: hay despegue'));
      sim.set('q', EM.fix(d.qToe / 1000, 1) + ' · ' + EM.fix(d.qHeel / 1000, 1) + ' kPa');
    });
  });

  EM.defineSim('hid-flota', function (sim) {
    const cv = sim.canvas({ aspect: 1.7 });
    EM.sl(sim, 'b', 'Manga', 2, 8, 0.1, 6, 'm');
    EM.sl(sim, 'T', 'Calado', 0.5, 3, 0.1, 2, 'm');
    EM.sl(sim, 'KG', 'Altura del centro de gravedad sobre la quilla', 0.5, 5, 0.05, 2, 'm');
    EM.sl(sim, 'phi', 'Escora', -12, 12, 0.5, 8, '°');
    sim.out('GM', 'GM', { hl: true });
    sim.out('r', 'Brazo adrizante GM·sen φ');
    sim.onDraw(() => {
      const p = sim.p, m = st.metacentric(p.b, p.T, p.KG), f = st.rad(p.phi), H = p.T * 1.8;
      /* pontón girado alrededor del punto central de la flotación */
      const rot = (q) => { const x = q[0], y = q[1] - p.T; return [x * Math.cos(f) - y * Math.sin(f), x * Math.sin(f) + y * Math.cos(f)]; };
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -6, x1: 6, y0: -3.8, y1: 4.2 });
      cd.fill(v, [[-6, 0], [6, 0], [6, -3.8], [-6, -3.8]], { color: '--c1', alpha: 0.16, stroke: false });
      cd.fill(v, [[-p.b / 2, 0], [p.b / 2, 0], [p.b / 2, H], [-p.b / 2, H]].map(rot), { color: '--accent', alpha: 0.25 });
      const G = rot([0, p.KG]), M = rot([0, m.KB + m.BM]), Bc = rot([m.BM * Math.tan(f), m.KB + (m.BM * Math.tan(f) ** 2) / 2]);
      cd.force(v, G, [0, -1.6], 1, { color: '--c2', label: 'W' });
      cd.force(v, [Bc[0], Bc[1] - 1.6], [0, 1.6], 1, { color: '--c1', label: 'E' });
      cd.line(v, Bc, [Bc[0], M[1]], { color: '--c1', dash: [4, 4] });
      for (const [q, n, c] of [[G, 'G', '--c2'], [Bc, 'B', '--c1'], [M, 'M', '--gold']]) { cd.joint(v, q, { r: 4.5, fill: c }); cd.text(v, q, n, { dx: -12, weight: 700 }); }
      sim.set('GM', EM.fix(m.GM, 3) + ' m ' + (m.GM > 0 ? '(estable)' : '(inestable)'));
      sim.set('r', EM.fix(m.GM * Math.sin(f), 4) + ' m');
    });
  });
})();
