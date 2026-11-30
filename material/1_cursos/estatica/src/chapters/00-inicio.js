/* Portada: camión sobre una armadura Pratt (capítulos 13 y 14) */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  EM.defineSim('home-hero', function (sim) {
    const cv = sim.canvas({ aspect: 1.5 });
    sim.seg('tipo', { label: 'Tipo de armadura', options: [['pratt', 'Pratt'], ['howe', 'Howe'], ['warren', 'Warren']], value: 'pratt' });
    EM.sl(sim, 'W', 'Peso del camión', 20, 200, 5, 100, 'kN');
    sim.out('n', 'Barra más solicitada', { hl: true });
    sim.out('r', 'Reacciones A y B');
    let x = 0, dir = 1;
    sim.animate((dt) => { x += dir * dt * 4; if (x > 24) { x = 24; dir = -1; } if (x < 0) { x = 0; dir = 1; } });
    sim.onDraw(() => {
      const T = st.bridge(sim.p.tipo, 6, 24, 4);
      const loads = [];
      /* dos ejes separados 4 m, repartidos entre los nodos vecinos */
      for (const [xe, W] of [[x, sim.p.W * 0.6], [x - 4, sim.p.W * 0.4]]) {
        if (xe < 0 || xe > 24) continue;
        const i = Math.min(5, Math.floor(xe / 4)), t = xe / 4 - i;
        loads.push({ n: i, F: [0, -W * (1 - t)] }, { n: i + 1, F: [0, -W * t] });
      }
      const J = st.trussJoints(T.nodes, T.members, T.supports, loads);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -2, x1: 26, y0: -4, y1: 9 });
      cd.truss(v, T.nodes, T.members, J.N, { values: false, max: sim.p.W * 0.9 });
      cd.pin(v, [0, 0]); cd.roller(v, [24, 0]);
      for (const [xe, w] of [[x, 1], [x - 4, 0.8]]) if (xe >= 0 && xe <= 24) cd.circle(v, [xe, 0.55], 0.5 * w, { fill: '--ink-2' });
      cd.block(v, [x - 2, 1.9], 5.4, 1.7, 0, { color: '--accent', alpha: 0.35 });
      let k = 0;
      J.N.forEach((n, i) => { if (Math.abs(n) > Math.abs(J.N[k])) k = i; });
      cd.text(v, [12, -2.8], 'azul: tracción · rojo: compresión', { color: '--ink-3', size: 12 });
      sim.set('n', EM.fix(Math.abs(J.N[k]), 1) + ' kN en ' + (J.N[k] >= 0 ? 'tracción' : 'compresión'));
      sim.set('r', EM.fix(J.R[1], 1) + ' kN · ' + EM.fix(J.R[2], 1) + ' kN');
    });
  });
})();
