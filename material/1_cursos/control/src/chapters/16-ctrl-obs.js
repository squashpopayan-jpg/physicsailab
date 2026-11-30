/* Capítulo 16 — Controlabilidad y observabilidad */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, nl = EM.nl, poly = EM.poly, cd = EM.cd;

  /* 16.1 Modos no controlables y no observables */
  EM.defineSim('ctrb-modos', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('b2', { label: 'Acoplamiento de la entrada con el modo 2: b₂', min: 0, max: 1, step: 0.01, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.slider('c2', { label: 'Acoplamiento del modo 2 con la salida: c₂', min: 0, max: 1, step: 0.01, value: 1, fmt: (v) => v.toFixed(2) });
    sim.out('G', 'Planta: ẋ = diag(−1, −3)x + (1, b₂)ᵀu, y = (1, c₂)x → G(s) = 1/(s+1) + b₂c₂/(s+3)', { hl: true });
    sim.out('r', 'Valores singulares de la matriz de controlabilidad [B AB] · de la de observabilidad [C; CA]');
    sim.out('v', 'Veredicto');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, A = la.diag([-1, -3]), B = [[1], [p.b2]], C = [[1, p.c2]], S = ss.make(A, B, C);
      const sc = la.svdvals(ss.ctrb(A, B)), so = la.svdvals(ss.obsv(A, C)), tf = 6, N = 600, dt = tf / (N - 1);
      const forced = ss.lsim(S, dt, N, 1), free = ss.lsim(S, dt, N, 0, [0, 1]);
      const t = forced.y.map((_, k) => k * dt);
      EM.draw.clear(cv);
      const w = cv.w / 2;
      const p1 = new EM.Plot(ctx, { x: 0, y: 0, w, h: cv.h, xmin: 0, xmax: tf, ymin: -0.1, ymax: Math.max(1.3, ...forced.y.map((q) => q[0])) + 0.05, xlabel: 't (s)', ylabel: 'y(t)', title: 'Escalón de entrada, x(0) = 0', ml: 48, mr: 6 });
      p1.frame(); p1.xy(t, forced.y.map((q) => q[0]), { color: '--c1', width: 2.6 }); p1.xy(t, forced.x.map((q) => q[0]), { color: '--c3', width: 1.5, dash: [5, 3] }); p1.xy(t, forced.x.map((q) => q[1]), { color: '--c4', width: 1.5, dash: [5, 3] });
      p1.legend([{ label: 'salida y', color: '--c1' }, { label: 'x₁', color: '--c3', dash: [5, 3] }, { label: 'x₂', color: '--c4', dash: [5, 3] }], 'br');
      const p2 = new EM.Plot(ctx, { x: w, y: 0, w, h: cv.h, xmin: 0, xmax: tf, ymin: -0.05, ymax: 1.1, xlabel: 't (s)', ylabel: 'y(t)', title: 'Sin entrada, x(0) = (0, 1)', ml: 48, mr: 6 });
      p2.frame(); p2.xy(t, free.y.map((q) => q[0]), { color: '--c1', width: 2.6 }); p2.xy(t, free.x.map((q) => q[1]), { color: '--c4', width: 1.5, dash: [5, 3] });
      const uc = sc[1] < 1e-9, uo = so[1] < 1e-9;
      sim.set('G', EM.fix(p.b2 * p.c2, 3) + (p.b2 * p.c2 < 1e-9 ? ' → el modo −3 desaparece de G(s): G = 1/(s+1)' : ' = residuo del modo −3'));
      sim.set('r', sc.map((v) => EM.fix(v, 4)).join(' ; ') + ' · ' + so.map((v) => EM.fix(v, 4)).join(' ; '));
      sim.set('v', (uc ? 'NO controlable: la entrada no puede mover x₂' : 'controlable') + ' · ' + (uo ? 'NO observable: x₂ no aparece en la salida' : 'observable') + (!uc && !uo && sc[1] < 0.2 ? ' (pero débilmente: σ_min = ' + EM.fix(sc[1], 3) + ')' : ''));
    });
  });

  /* 16.2 Control de mínima energía y gramiano de controlabilidad */
  EM.defineSim('min-energia', function (sim) {
    const cv = sim.canvas({ aspect: 1.8 });
    sim.seg('sys', { label: 'Sistema', options: [['di', 'Doble integrador'], ['osc', 'Oscilador ω = 2'], ['weak', 'Dos modos, el 2.º casi no controlable']], value: 'di' });
    sim.slider('T', { label: 'Tiempo para alcanzar el objetivo T', min: 0.5, max: 8, step: 0.1, value: 2, unit: 's', fmt: (v) => v.toFixed(1) });
    sim.slider('xf', { label: 'Estado final deseado x₁(T) (x₂(T) = 0)', min: -2, max: 2, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.out('E', 'Energía mínima ∫u² dt = x_fᵀ W_c(T)⁻¹ x_f', { hl: true });
    sim.out('W', 'Número de condición del gramiano W_c(T) (un valor alto indica una dirección costosa)');
    sim.out('chk', 'Verificación: estado alcanzado en t = T');
    const SYS = {
      di: { A: [[0, 1], [0, 0]], B: [[0], [1]] },
      osc: { A: [[0, 1], [-4, 0]], B: [[0], [1]] },
      weak: { A: [[-1, 0], [0, -3]], B: [[1], [0.05]] }
    };
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, { A, B } = SYS[p.sys], T = p.T, n = 400, h = T / n;
      const E1 = la.expm(la.scale(A, h)), BBt = la.mul(B, la.T(B));
      /* gramiano por la regla del trapecio: W = ∫ e^{At} B Bᵀ e^{Aᵀt} dt */
      let Et = la.eye(2), W = la.zeros(2, 2);
      const terms = [];
      for (let k = 0; k <= n; k++) { terms.push(la.mul(la.mul(Et, BBt), la.T(Et))); Et = la.mul(E1, Et); }
      for (let k = 0; k <= n; k++) W = la.add(W, la.scale(terms[k], k === 0 || k === n ? h / 2 : h));
      const xf = p.sys === 'weak' ? [p.xf, p.xf] : [p.xf, 0], Wi = la.inv(W);
      const eta = la.mulv(Wi, xf), En = xf[0] * eta[0] + xf[1] * eta[1];
      /* u*(t) = Bᵀ e^{Aᵀ(T−t)} η, evaluada en el punto medio de cada paso */
      const u = [];
      let Ea = la.expm(la.scale(la.T(A), T - h / 2));
      const Ed = la.expm(la.scale(la.T(A), -h));
      for (let k = 0; k < n; k++) { const v = la.mulv(Ea, eta); u.push(B[0][0] * v[0] + B[1][0] * v[1]); Ea = la.mul(Ea, Ed); }
      const S = ss.make(A, B, [[1, 0], [0, 1]]), r = ss.lsim(S, h, n + 1, (k) => (k < n ? u[k] : 0)), t = u.map((_, k) => k * h);
      const xTn = r.x[n];
      EM.draw.clear(cv);
      const h1 = cv.h * 0.5;
      const p1 = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: T, ymin: Math.min(...u) * 1.15 - 0.05, ymax: Math.max(...u) * 1.15 + 0.05, ylabel: 'u*(t)', ml: 52, mb: 6, mt: 8 });
      p1.frame(); p1.xy(t, u, { color: '--c2', width: 2.6 });
      const p2 = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: T, ymin: Math.min(...r.x.map((q) => Math.min(...q))) * 1.15 - 0.05, ymax: Math.max(...r.x.map((q) => Math.max(...q))) * 1.15 + 0.05, xlabel: 't (s)', ylabel: 'estados', ml: 52, mt: 6 });
      p2.frame(); p2.xy(t, r.x.slice(0, n).map((q) => q[0]), { color: '--c1', width: 2.4 }); p2.xy(t, r.x.slice(0, n).map((q) => q[1]), { color: '--c4', width: 2, dash: [5, 3] });
      p2.legend([{ label: 'x₁', color: '--c1' }, { label: 'x₂', color: '--c4', dash: [5, 3] }], 'tr');
      sim.set('E', EM.fix(En, 4) + (p.sys === 'di' ? ' (fórmula cerrada para x_f = (1, 0): 12/T³ = ' + EM.fix(12 / (T * T * T), 4) + ')' : ''));
      sim.set('W', EM.fix(la.cond(W), 1));
      sim.set('chk', '(' + EM.fix(xTn[0], 3) + ', ' + EM.fix(xTn[1], 3) + ') frente a (' + EM.fix(xf[0], 3) + ', ' + EM.fix(xf[1], 3) + ')');
    });
  });

  /* 16.3 Péndulo invertido: qué sensores bastan */
  EM.defineSim('pendulo-sensores', function (sim) {
    const cv = sim.canvas({ aspect: 2.0 });
    sim.check('s1', { label: 'Posición del carro x', value: true });
    sim.check('s2', { label: 'Velocidad del carro ẋ', value: false });
    sim.check('s3', { label: 'Ángulo del péndulo θ', value: false });
    sim.check('s4', { label: 'Velocidad angular θ̇', value: false });
    sim.out('r', 'Rango de la matriz de observabilidad (n = 4)', { hl: true });
    sim.out('sv', 'Valores singulares de la matriz de observabilidad');
    sim.out('v', 'Conclusión');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, lin = nl.plants.cartpole.lin(), rows = [];
      [[p.s1, [1, 0, 0, 0]], [p.s2, [0, 1, 0, 0]], [p.s3, [0, 0, 1, 0]], [p.s4, [0, 0, 0, 1]]].forEach(([on, r]) => { if (on) rows.push(r); });
      EM.draw.clear(cv);
      const names = ['x', 'ẋ', 'θ', 'θ̇'];
      if (!rows.length) { EM.text(ctx, 'Elija al menos un sensor', cv.w / 2, cv.h / 2, { size: 14, align: 'center', color: '--ink-2' }); sim.set('r', '0'); sim.set('sv', '—'); sim.set('v', 'sin sensores, nada es observable'); return; }
      const O = ss.obsv(lin.A, rows), sv = la.svdvals(O), rk = la.rank(O);
      const bars = sv.slice(0, 4), mx = Math.max(...bars), W = cv.w, H = cv.h;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.56, h: H, xmin: 0.5, xmax: 4.5, ymin: 1e-6, ymax: Math.max(mx * 2, 10), ylog: true, xlabel: 'valor singular σᵢ de la matriz de observabilidad', ylabel: 'σᵢ (escala log)', ml: 56, xticks: [1, 2, 3, 4], xfmt: (v) => 'σ' + v });
      pl.frame();
      bars.forEach((s, i) => { const x0 = i + 1, top = Math.max(s, 1e-6), px = pl.X(x0 - 0.3), pw = pl.X(x0 + 0.3) - px, py = pl.Y(top), ph = pl.Y(1e-6) - py; ctx.fillStyle = s < 1e-8 ? EM.col('--c2') : EM.col('--c1'); ctx.fillRect(px, py, pw, ph); });
      const sx = W * 0.6, tx = (W - sx) / 2;
      EM.text(ctx, 'Sensores: ' + rows.map((r) => names[r.indexOf(1)]).join(', '), sx, 24, { size: 13, weight: 600, color: '--ink' });
      EM.text(ctx, rk === 4 ? 'Observable: el estado completo se' : 'No observable: queda un subespacio', sx, 50, { size: 13, color: rk === 4 ? '--c3' : '--c2' });
      EM.text(ctx, rk === 4 ? 'reconstruye a partir de las medidas.' : 'del estado que no se ve (' + (4 - rk) + ' dimensión).', sx, 68, { size: 13, color: rk === 4 ? '--c3' : '--c2' });
      if (rk < 4) EM.text(ctx, 'Falta distinguir un desplazamiento del carro:', sx, 100, { size: 12, color: '--ink-2' });
      if (rk < 4) EM.text(ctx, 'la dinámica no depende de la posición absoluta x.', sx, 117, { size: 12, color: '--ink-2' });
      sim.set('r', rk + ' de 4');
      sim.set('sv', sv.map((v) => EM.sci(v, 3)).join(' ; '));
      sim.set('v', rk === 4 ? 'observable (σ_min = ' + EM.sci(sv[3], 3) + ', condición ' + EM.sci(sv[0] / sv[3], 2) + ')' : 'no observable (rango ' + rk + ')');
    });
  });
})();
