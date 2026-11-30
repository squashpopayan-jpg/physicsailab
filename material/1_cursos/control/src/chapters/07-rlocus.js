/* Capítulo 7 — El lugar de las raíces */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cd = EM.cd;
  const PI = Math.PI;
  const cstr = (z, d = 2) => EM.fix(z[0], d) + (Math.abs(z[1]) > 1e-9 ? (z[1] > 0 ? ' + ' : ' − ') + EM.fix(Math.abs(z[1]), d) + 'j' : '');

  const PRE = {
    A: { num: [1], den: [1, 3, 2, 0], x: [-4.2, 1.6], y: [-3.4, 3.4], Kmax: 60, name: '1/(s(s+1)(s+2))' },
    B: { num: [1, 3], den: [1, 3, 2, 0], x: [-5, 1.2], y: [-3.4, 3.4], Kmax: 200, name: '(s+3)/(s(s+1)(s+2))' },
    C: { num: [1], den: poly.mul([1, 0], [1, 4, 5]), x: [-4.5, 2], y: [-4, 4], Kmax: 80, name: '1/(s(s²+4s+5))' },
    D: { num: [1], den: poly.mul(poly.mul([1, 1], [1, 2]), [1, 3]), x: [-6, 2], y: [-5, 5], Kmax: 150, name: '1/((s+1)(s+2)(s+3))' },
    E: { num: [1, -1], den: poly.mul([1, 1], [1, 2]), x: [-4.5, 3], y: [-3.6, 3.6], Kmax: 60, name: '(s−1)/((s+1)(s+2))' }
  };
  const dominantZeta = (rts) => {
    const c = rts.filter((r) => r[1] > 1e-6).sort((a, b) => b[0] - a[0])[0];
    return c ? -c[0] / Math.hypot(c[0], c[1]) : 1;
  };

  /* 7.1 Lugar de las raíces interactivo */
  EM.defineSim('rlocus', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.seg('pre', { label: 'Planta G(s)', options: [['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'E']], value: 'A' });
    sim.slider('K', { label: 'Ganancia K (lazo cerrado: 1 + K G(s) = 0)', min: 0.01, max: 200, step: 0.01, value: 1.5, log: true, fmt: (v) => EM.sci(v, 3) });
    sim.slider('zt', { label: 'ζ buscado para el botón «K para ζ»', min: 0.1, max: 0.95, step: 0.01, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.check('asy', { label: 'Mostrar asíntotas y centroide', value: true });
    sim.check('brk', { label: 'Mostrar puntos de ruptura', value: true });
    sim.button('K para ζ buscado', () => {
      const P = PRE[sim.p.pre], Ks = ct.logspace(-3, Math.log10(P.Kmax), 4000);
      let lo = null;
      for (const K of Ks) { const rts = poly.roots(poly.add(P.den, poly.scale(P.num, K))); if (dominantZeta(rts) <= sim.p.zt && rts.some((r) => r[1] > 1e-6)) { lo = K; break; } }
      if (lo) sim.ctl.K.set(lo);
    });
    sim.out('G', 'G(s)', { hl: true });
    sim.out('poles', 'Polos del lazo cerrado con la K elegida');
    sim.out('zeta', 'ζ del par dominante · estabilidad');
    sim.out('geo', 'Asíntotas · centroide · ruptura');
    const cache = {};
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, P = PRE[p.pre];
      const G = ct.tf(P.num, P.den);
      if (!cache[p.pre]) cache[p.pre] = ct.rlocus(G, { Kmax: P.Kmax, extent: 3 });
      const loc = cache[p.pre];
      EM.draw.clear(cv);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.6, h: H, xmin: P.x[0], xmax: P.x[1], ymin: P.y[0], ymax: P.y[1], xlabel: 'Re s', ylabel: 'Im s', ml: 44, mr: 6 });
      cd.splane(pl, { zetas: [0.5, 0.707] });
      const cols = ['--c1', '--c3', '--c4', '--c5', '--c2'];
      loc.br.forEach((b, i) => pl.xy(b.map((q) => q[0]), b.map((q) => q[1]), { color: cols[i % cols.length], width: 2.2 }));
      const as = ct.asymptotes(G);
      if (p.asy && as.count > 0) {
        const L = 40;
        as.angles.forEach((a) => { const r = (a * PI) / 180; pl.path([[as.centroid, 0], [as.centroid + L * Math.cos(r), L * Math.sin(r)]], { color: '--ink-3', width: 1.2, dash: [4, 4] }); });
        pl.dot(as.centroid, 0, { color: '--ink-3', r: 3.5 });
      }
      const bk = ct.breakaway(G);
      if (p.brk) bk.forEach((b) => pl.dot(b.s, 0, { color: '--c4', r: 4, label: 'ruptura', dy: -9, dx: -2 }));
      for (const z of ct.zeros(G)) cd.zero(pl, z);
      for (const q of ct.poles(G)) cd.pole(pl, q, { color: '--ink-2' });
      const rts = poly.roots(poly.add(P.den, poly.scale(P.num, p.K)));
      for (const r of rts) cd.pole(pl, r, { color: '--c2', r: 7, lw: 2.8 });
      const T = ct.feedback(ct.tf(P.num.map((c) => c * p.K), P.den)), stable = rts.every((r) => r[0] < -1e-9);
      const tf = stable ? Math.min(60, Math.max(4, 5 / Math.min(...rts.map((r) => -r[0])))) : 6;
      const st = ss.stepTF(T, tf, 800), dc = ct.dcgain(T);
      const mx = stable ? Math.max(1.3 * Math.abs(dc), ...st.y) * 1.05 : Math.min(6, Math.max(...st.y.map(Math.abs)) * 1.05);
      const pt = new EM.Plot(ctx, { x: W * 0.62, y: 0, w: W * 0.38, h: H, xmin: 0, xmax: tf, ymin: Math.min(0, ...st.y) * 1.05, ymax: Math.max(mx, 0.2), xlabel: 't (s)', ylabel: 'respuesta al escalón de T(s)', ml: 46, mr: 6 });
      pt.frame(); if (isFinite(dc)) pt.hline(dc, { color: '--ink-3', dash: [5, 4], width: 1 }); pt.xy(st.t, st.y, { color: '--c1', width: 2.5 });
      sim.set('G', P.name);
      sim.set('poles', rts.map((r) => cstr(r)).join(' ; '));
      sim.set('zeta', (rts.some((r) => r[1] > 1e-6) ? EM.fix(dominantZeta(rts), 3) : '— (polos reales)') + ' · ' + (stable ? 'estable' : 'inestable'));
      sim.set('geo', (as.count ? as.angles.map((a) => EM.fix(a, 0) + '°').join(', ') : 'ninguna') + ' · ' + (as.count ? EM.fix(as.centroid, 3) : '—') + ' · ' + (bk.length ? bk.map((b) => EM.fix(b.s, 3) + ' (K=' + EM.fix(b.K, 3) + ')').join(' ; ') : 'ninguno'));
    });
  });

  /* 7.2 Efecto de añadir un cero o un polo al lazo */
  EM.defineSim('rlocus-efecto', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.seg('mode', { label: 'Modificación de 1/(s(s+1)(s+2)) (la ganancia estática no cambia)', options: [['cero', 'Añadir un cero en −z'], ['polo', 'Añadir un polo en −p']], value: 'cero' });
    sim.slider('v', { label: 'Posición (z o p)', min: 0.3, max: 8, step: 0.05, value: 3, log: true, fmt: (v) => v.toFixed(2) });
    sim.out('G', 'G(s)', { hl: true });
    sim.out('cr', 'Ganancia crítica (cruce del eje imaginario) · ω del cruce');
    sim.out('as', 'Asíntotas y centroide');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, v = p.v;
      const base = poly.mul([1, 3, 2], [1, 0]);
      const num = p.mode === 'cero' ? [1 / v, 1] : [v], den = p.mode === 'polo' ? poly.mul(base, [1, v]) : base;
      const G = ct.tf(num, den);
      EM.draw.clear(cv);
      const loc = ct.rlocus(G, { Kmax: 800, extent: 3 });
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W, h: H, xmin: -9, xmax: 3, ymin: -5, ymax: 5, xlabel: 'Re s', ylabel: 'Im s', ml: 44 });
      cd.splane(pl, {});
      const cols = ['--c1', '--c3', '--c4', '--c5', '--c2'];
      loc.br.forEach((b, i) => pl.xy(b.map((q) => q[0]), b.map((q) => q[1]), { color: cols[i % 5], width: 2.2 }));
      const as = ct.asymptotes(G);
      if (as.count) as.angles.forEach((a) => { const r = (a * PI) / 180; pl.path([[as.centroid, 0], [as.centroid + 40 * Math.cos(r), 40 * Math.sin(r)]], { color: '--ink-3', width: 1.1, dash: [4, 4] }); });
      for (const z of ct.zeros(G)) cd.zero(pl, z);
      for (const q of ct.poles(G)) cd.pole(pl, q, { color: '--ink-2' });
      const kc = ct.kcrit(G, 1e5);
      sim.set('G', p.mode === 'cero' ? '(1 + s/' + EM.fix(v, 2) + ')/(s(s+1)(s+2))' : EM.fix(v, 2) + '/(s(s+1)(s+2)(s + ' + EM.fix(v, 2) + '))');
      sim.set('cr', kc.length ? kc.map((q) => (q.toUnstable ? 'a K = ' : 'vuelve estable en K = ') + EM.fix(q.K, 2) + ' (ω = ' + EM.fix(q.w, 3) + ' rad/s)').join(' ; ') : 'ninguna: estable para toda K > 0');
      sim.set('as', as.count ? as.angles.map((a) => EM.fix(a, 0) + '°').join(', ') + ' · centroide ' + EM.fix(as.centroid, 3) : 'ninguna');
    });
  });
})();
