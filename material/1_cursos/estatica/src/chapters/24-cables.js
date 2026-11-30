/* Capítulo 24 — Cables y arcos */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('cab-puntual', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    EM.sl(sim, 'd', 'Profundidad bajo la carga central', 0.5, 4, 0.1, 2, 'm');
    EM.sl(sim, 'P1', 'Carga en x = 3 m', 0, 12, 0.5, 4, 'kN');
    EM.sl(sim, 'P2', 'Carga en x = 7 m', 0.5, 12, 0.5, 6, 'kN');
    EM.sl(sim, 'P3', 'Carga en x = 10 m', 0, 12, 0.5, 2, 'kN');
    EM.sl(sim, 'h', 'Desnivel del apoyo derecho', -3, 3, 0.1, 0, 'm');
    sim.out('H', 'Componente horizontal H', { hl: true });
    sim.out('T', 'Tensiones por tramo');
    sim.out('V', 'Verticales en los apoyos');
    sim.onDraw(() => {
      const p = sim.p, loads = [{ x: 3, P: p.P1 }, { x: 7, P: p.P2 }, { x: 10, P: p.P3 }];
      const c = st.cablePoint(12, p.h, loads, 7, p.d);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1, x1: 13, y0: -6, y1: 3.4 });
      cd.line(v, [0, 0], [12, p.h], { color: '--ink-3', dash: [4, 4], width: 1 });
      cd.path(v, c.xs.map((x) => [x, c.y(x)]), { color: '--ink', width: 2.6 });
      cd.ground(v, [-0.6, 0.15], [0.4, 0.15], -1); cd.ground(v, [11.6, p.h + 0.15], [12.6, p.h + 0.15], -1);
      for (const l of loads) if (l.P) cd.force(v, [l.x, c.y(l.x)], [0, -l.P], 0.17, { label: EM.fix(l.P, 1) });
      for (const x of [0, ...loads.map((l) => l.x), 12]) cd.joint(v, [x, c.y(x)], { r: 3.5 });
      cd.dim(v, [7, c.y(7)], [7, (p.h * 7) / 12], 'd', 8);
      sim.set('H', EM.fix(c.H, 2) + ' kN');
      sim.set('T', c.seg.map((s) => EM.fix(s.T, 2)).join(' · ') + ' kN');
      sim.set('V', 'A: ' + EM.fix(c.VA, 2) + ' · B: ' + EM.fix(c.VB, 2) + ' kN');
    });
  });

  EM.defineSim('cab-catenaria', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 'f', 'Flecha bajo la cuerda (catenaria)', 0.5, 15, 0.1, 3, 'm');
    EM.sl(sim, 'h', 'Desnivel', -8, 8, 0.5, 0, 'm');
    EM.sl(sim, 'w', 'Peso por metro de cable', 0.5, 10, 0.5, 2, 'kN/m');
    sim.out('c', 'Catenaria: H · T máx · longitud', { hl: true });
    sim.out('p', 'Parábola: H · T máx · longitud');
    sim.onDraw(() => {
      const q = sim.p, c = st.catenarySag(q.w, 30, q.f, q.h), par = st.parabola(q.w, 30, q.f, q.h);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -2, x1: 32, y0: -19, y1: 10 });
      const pts = (f) => Array.from({ length: 81 }, (_, i) => [(30 * i) / 80, f((30 * i) / 80)]);
      cd.line(v, [0, 0], [30, q.h], { color: '--ink-3', dash: [4, 4], width: 1 });
      cd.path(v, pts(c.y), { color: '--c1', width: 3 });
      cd.path(v, pts(par.y), { color: '--c2', width: 1.8, dash: [6, 4] });
      cd.joint(v, [0, 0]); cd.joint(v, [30, q.h]);
      cd.text(v, [3, 8], 'catenaria', { color: '--c1', weight: 700 }); cd.text(v, [3, 5.8], 'parábola (a trazos)', { color: '--c2' });
      sim.set('c', EM.fix(c.H, 2) + ' · ' + EM.fix(c.Tmax, 2) + ' kN · ' + EM.fix(c.len, 2) + ' m');
      sim.set('p', EM.fix(par.H, 2) + ' · ' + EM.fix(par.Tmax, 2) + ' kN · ' + EM.fix(par.len, 2) + ' m');
    });
  });

  EM.defineSim('cab-arco', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    EM.sl(sim, 't', 'Espesor del arco / radio', 0.02, 0.3, 0.005, 0.08);
    EM.sl(sim, 'P', 'Carga extra (a un tercio), en % del peso', 0, 50, 1, 0, '%');
    EM.sl(sim, 'r', 'Altura de la línea de presiones en la clave', 0.85, 1.15, 0.005, 1);
    sim.out('e', 'Máxima distancia de la línea al eje / semiespesor', { hl: true });
    sim.onDraw(() => {
      const p = sim.p, R = 1, N = 40, half = (60 * Math.PI) / 180;
      /* dovelas iguales de un arco de 120°; funicular que pasa por los apoyos y por la clave pedida */
      const ang = Array.from({ length: N }, (_, i) => -half + (2 * half * (i + 0.5)) / N);
      const loads = ang.map((a) => ({ x: R * Math.sin(a), P: 1 / N }));
      const x0 = -R * Math.sin(half), y0 = R * Math.cos(half), Lx = -2 * x0;
      if (p.P > 0) loads.push({ x: -0.29, P: p.P / 100 });
      const B = st.beam({ L: Lx, loads: loads.map((l) => ({ t: 'P', x: l.x - x0, P: l.P })) });
      const rise = p.r * R - y0, H = B.at(Lx / 2).M / rise;
      const line = Array.from({ length: 121 }, (_, i) => { const x = (Lx * i) / 120; return [x + x0, y0 + B.at(x).M / H]; });
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1.25, x1: 1.25, y0: 0.2, y1: 1.45 });
      const arc = (rr) => ang.map((a) => [rr * Math.sin(a), rr * Math.cos(a)]);
      const full = (rr) => [[rr * Math.sin(-half), rr * Math.cos(half)], ...arc(rr), [rr * Math.sin(half), rr * Math.cos(half)]];
      cd.fill(v, [...full(R + p.t / 2), ...full(R - p.t / 2).reverse()], { color: '--surface-3' });
      cd.path(v, full(R), { color: '--ink-3', width: 1, dash: [4, 4] });
      let worst = 0;
      for (const [x, y] of line) worst = Math.max(worst, Math.abs(Math.hypot(x, y) - R) / (p.t / 2));
      cd.path(v, line, { color: worst <= 1 ? '--c3' : '--pos', width: 2.6 });
      if (p.P > 0) { const x = -0.29; cd.force(v, [x, Math.sqrt(1 - x * x) + p.t / 2], [0, -0.18], 1, { into: true, label: 'P' }); }
      sim.set('e', EM.fix(worst, 2) + (worst <= 1 / 3 ? ' · dentro del tercio central' : worst <= 1 ? ' · dentro del arco, con tracciones' : ' · se sale del arco'));
    });
  });
})();
