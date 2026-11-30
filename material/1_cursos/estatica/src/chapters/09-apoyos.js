/* Capítulo 9 — Apoyos */
(function () {
  'use strict';
  const EM = window.EM, st = EM.st, cd = EM.cd;
  const TIPOS = [['pin', 'Articulación'], ['roller', 'Rodillo'], ['fixed', 'Empotramiento'], ['none', 'Libre']];
  const unk = (t, x, tag) => (t === 'pin' ? st.sup.pin([x, 0], tag) : t === 'roller' ? st.sup.roller([x, 0], Math.PI / 2, tag + 'y') : t === 'fixed' ? st.sup.fixed([x, 0], tag) : []);
  const KIND = { isostatica: 'isostática: las 3 ecuaciones bastan', hiperestatica: 'hiperestática: sobran incógnitas', parcial: 'mecanismo: faltan restricciones', impropia: 'restricciones mal dispuestas: puede moverse' };
  function drawSup(v, t, x, left) {
    if (t === 'pin') cd.pin(v, [x, -0.08]);
    else if (t === 'roller') cd.roller(v, [x, -0.08]);
    else if (t === 'fixed') cd.wall(v, [x, 0], left ? 0 : Math.PI);
  }
  EM.defineSim('apo-taller', function (sim) {
    const cv = sim.canvas({ aspect: 2 });
    sim.select('A', { label: 'Apoyo izquierdo', options: TIPOS, value: 'pin' });
    sim.select('B', { label: 'Apoyo derecho', options: TIPOS, value: 'roller' });
    EM.sl(sim, 'ang', 'Inclinación de la carga', -80, 80, 5, 20, '°');
    EM.sl(sim, 'x', 'Posición de la carga', 0.2, 5.8, 0.1, 2, 'm');
    sim.out('n', 'Incógnitas / ecuaciones');
    sim.out('k', 'Clasificación', { hl: true });
    sim.out('r', 'Reacciones (kN, kN·m)');
    sim.onDraw(() => {
      const p = sim.p, a = st.rad(p.ang), F = [10 * Math.sin(a), -10 * Math.cos(a)];
      const u = [...unk(p.A, 0, 'A'), ...unk(p.B, 6, 'B')];
      const e = st.equilibrium(2, u, [{ r: [p.x, 0], F }]);
      EM.draw.clear(cv);
      const v = cd.view(cv, { x0: -1, x1: 7, y0: -2, y1: 2 });
      cd.beam(v, [0, 0], [6, 0], { cap: 'butt' });
      drawSup(v, p.A, 0, true); drawSup(v, p.B, 6, false);
      cd.force(v, [p.x, 0.07], F, 0.13, { into: true, label: '10 kN' });
      /* reacciones dibujadas como incógnitas (a trazos si no se pueden resolver) */
      u.forEach((q, i) => {
        const val = e.x ? e.x[i] : null;
        if (q.m) { cd.moment(v, q.r, val === null ? 1 : val, { r: 28, color: '--c1' }); return; }
        const mag = val === null ? 6 : Math.abs(val) < 1e-9 ? 0 : val;
        if (mag) cd.force(v, q.r, st.scale(q.f, mag), 0.11, { into: mag > 0, color: '--c1', dash: val === null ? [5, 4] : null });
      });
      sim.set('n', u.length + ' / 3');
      sim.set('k', KIND[e.kind]);
      sim.set('r', e.x ? u.map((q, i) => q.tag + ' = ' + EM.fix(e.x[i], 2)).join(', ') : 'no se pueden hallar solo con la estática');
    });
  });

  const Q = [
    { t: 'Un libro sobre una mesa. En el diagrama del libro, ¿qué fuerzas van?', o: ['Peso y normal de la mesa', 'Peso, normal y la fuerza que el libro hace sobre la mesa', 'Solo la normal'], c: 0, e: 'La fuerza del libro sobre la mesa actúa sobre la mesa, no sobre el libro.' },
    { t: 'Una escalera apoyada en una pared lisa. La fuerza de la pared sobre la escalera es…', o: ['Vertical hacia arriba', 'Perpendicular a la pared', 'A lo largo de la escalera'], c: 1, e: 'Superficie lisa: solo normal a la superficie de contacto.' },
    { t: 'Una barra articulada en ambos extremos y sin cargas intermedias ejerce fuerzas…', o: ['En cualquier dirección', 'Perpendiculares a la barra', 'A lo largo de la línea que une los pasadores'], c: 2, e: 'Es un miembro de dos fuerzas: para no girar, ambas deben ser colineales.' },
    { t: 'Dos bloques apilados en reposo. La fuerza del de arriba sobre el de abajo, comparada con la del de abajo sobre el de arriba, es…', o: ['Mayor, porque está arriba', 'Igual y opuesta', 'Menor'], c: 1, e: 'Tercera ley: siempre iguales y opuestas, con o sin equilibrio.' },
    { t: 'En un empotramiento aparecen…', o: ['Dos fuerzas', 'Dos fuerzas y un par', 'Una fuerza y un par'], c: 1, e: 'En el plano impide dos traslaciones y un giro.' }
  ];
  EM.defineSim('apo-quiz', function (sim) {
    sim.stage.classList.add('quiz');
    const box = EM.el('div', 'quiz-box');
    box.style.cssText = 'padding:14px 16px;display:grid;gap:8px';
    sim.stage.append(box);
    let i = 0, ok = 0, done = false;
    sim.out('p', 'Aciertos', { hl: true });
    const render = () => {
      box.innerHTML = '';
      const q = Q[i];
      box.append(EM.el('p', null, `<b>${i + 1} de ${Q.length}.</b> ${q.t}`));
      const fb = EM.el('p', 'ctrl-note');
      q.o.forEach((t, k) => {
        const b = EM.el('button', 'btn', t);
        b.type = 'button';
        b.style.textAlign = 'left';
        b.addEventListener('click', () => {
          if (done) return;
          done = true;
          if (k === q.c) ok++;
          b.textContent = (k === q.c ? '✓ ' : '✗ ') + t;
          fb.textContent = (k === q.c ? 'Correcto. ' : 'No: la respuesta es «' + q.o[q.c] + '». ') + q.e;
          sim.set('p', ok + ' de ' + (i + 1));
        });
        box.append(b);
      });
      const nx = EM.el('button', 'btn primary', i < Q.length - 1 ? 'Siguiente' : 'Volver a empezar');
      nx.type = 'button';
      nx.addEventListener('click', () => { if (i < Q.length - 1) i++; else { i = 0; ok = 0; sim.set('p', '0 de 0'); } done = false; render(); });
      box.append(fb, nx);
    };
    render();
    sim.set('p', '0 de 0');
  });
})();
