/* Capítulo 3 — Transformada de Laplace y funciones de transferencia */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, poly = EM.poly, cx = EM.cx, cd = EM.cd;
  const PI = Math.PI;
  const pstr = (p) => { const n = p.length; let out = ''; p.forEach((c, i) => { const e = n - 1 - i; if (Math.abs(c) < 1e-12) return; const a = Math.abs(c), cs = Math.abs(a - 1) < 1e-9 && e > 0 ? '' : EM.sci(a, 3); const t = cs + (e > 0 ? 's' + (e > 1 ? EM.sup(e) : '') : ''); out += (out ? (c < 0 ? ' − ' : ' + ') : (c < 0 ? '−' : '')) + t; }); return out || '0'; };
  const cstr = (z, d = 2) => EM.fix(z[0], d) + (Math.abs(z[1]) > 1e-9 ? (z[1] > 0 ? ' + ' : ' − ') + EM.fix(Math.abs(z[1]), d) + ' j' : '');

  /* 3.1 Mapa de polos y respuesta */
  EM.defineSim('pz', function (sim) {
    const cv = sim.canvas({ aspect: 2.15 });
    sim.slider('sg', { label: 'Parte real del par de polos σ', min: -4, max: 1.2, step: 0.05, value: -0.8, unit: 's⁻¹', fmt: (v) => v.toFixed(2) });
    sim.slider('wd', { label: 'Parte imaginaria ω_d', min: 0, max: 8, step: 0.05, value: 3, unit: 'rad/s', fmt: (v) => v.toFixed(2) });
    sim.check('zero', { label: 'Añadir un cero en s = −z (z = 2)', value: false });
    sim.out('cls', 'Estabilidad', { hl: true });
    sim.out('zw', 'ω_n = |polo| · ζ = −σ/ω_n');
    sim.out('mp', 'Sobreimpulso · tiempo de asentamiento (2 %)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w, H = cv.h, sg = p.sg, wd = p.wd;
      EM.draw.clear(cv);
      const w2 = sg * sg + wd * wd, wn = Math.sqrt(w2), z = wn > 0 ? -sg / wn : 0;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W * 0.42, h: H, xmin: -5, xmax: 2, ymin: -9, ymax: 9, xlabel: 'Re s', ylabel: 'Im s', ml: 44, mr: 6 });
      cd.splane(pl, { zetas: [0.3, 0.7] });
      const zr = 2, num = p.zero ? [w2 / zr, w2] : [w2];
      const G = ct.tf(num, [1, -2 * sg, w2]);
      if (p.zero) cd.zero(pl, [-zr, 0]);
      if (wd > 0.02) { cd.pole(pl, [sg, wd]); cd.pole(pl, [sg, -wd]); } else cd.pole(pl, [sg, 0]);
      const tmax = sg < -0.25 ? Math.min(40, 5 / -sg) : 12;
      const r = ss.stepTF(G, tmax, 700);
      const mx = Math.min(40, Math.max(2, ...r.y)), mn = Math.max(-40, Math.min(0, ...r.y));
      const pt = new EM.Plot(ctx, { x: W * 0.44, y: 0, w: W * 0.56, h: H, xmin: 0, xmax: tmax, ymin: mn * 1.1, ymax: mx * 1.1, xlabel: 't (s)', ylabel: 'y(t) a un escalón', ml: 50 });
      pt.frame(); pt.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      pt.xy(r.t, r.y, { color: '--c1', width: 2.6 });
      sim.set('cls', sg < -1e-6 ? 'estable (polos en el semiplano izquierdo)' : Math.abs(sg) <= 1e-6 ? 'marginal (polos sobre el eje imaginario)' : 'inestable (polos en el semiplano derecho)');
      sim.set('zw', EM.fix(wn, 3) + ' rad/s · ' + EM.fix(z, 3));
      const si = ct.stepInfo(r.t, r.y, 1);
      sim.set('mp', sg < -1e-6 ? EM.fix(si.overshoot, 1) + ' % · ' + (isFinite(si.settling) ? EM.fix(si.settling, 2) + ' s' : '—') : '—');
    });
  });

  /* 3.2 Fracciones parciales: la respuesta como suma de modos */
  EM.defineSim('parciales', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('p1', { label: 'Polo real en s = −p', min: 0.2, max: 8, step: 0.05, value: 2, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('sg', { label: 'Par complejo: parte real −σ', min: 0.1, max: 4, step: 0.05, value: 0.6, log: true, fmt: (v) => v.toFixed(2) });
    sim.slider('wd', { label: 'Par complejo: parte imaginaria ω', min: 0.5, max: 8, step: 0.05, value: 4, fmt: (v) => v.toFixed(2) });
    sim.out('G', 'G(s) = (σ² + ω²) p / ((s + p)((s + σ)² + ω²))', { hl: true });
    sim.out('res', 'Residuos de Y(s) = G(s)/s en cada polo');
    sim.out('dom', 'Modo dominante (el más lento)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, a = p.p1, s = p.sg, w = p.wd;
      const num = [(s * s + w * w) * a], den = poly.mul([1, a], [1, 2 * s, s * s + w * w]);
      const Yd = poly.mul(den, [1, 0]), dYd = poly.der(Yd), poles = poly.roots(Yd);
      const res = poles.map((q) => cx.div(poly.valC(num, q), poly.valC(dYd, q)));
      const tmax = 5 / Math.min(a, s);
      const t = EM.M.linspace(0, tmax, 600);
      const mode = (k) => t.map((tt) => { const e = cx.mul(res[k], cx.exp([poles[k][0] * tt, poles[k][1] * tt])); return e[0]; });
      /* agrupa conjugados: parte real de cada término ya suma; para el par se dibuja 2 Re(r e^{pt}) una vez */
      const items = [];
      poles.forEach((q, k) => {
        if (q[1] < -1e-9) return;
        const m = mode(k).map((v) => (q[1] > 1e-9 ? 2 * v : v));
        const nm = Math.abs(q[0]) < 1e-9 ? 'constante (polo en 0)' : q[1] > 1e-9 ? 'oscilación (par complejo)' : 'exponencial (polo real)';
        items.push({ y: m, name: nm, pole: q });
      });
      const total = t.map((_, i) => items.reduce((sm, it) => sm + it.y[i], 0));
      EM.draw.clear(cv);
      const cols = ['--c3', '--c4', '--c5'];
      const all = [].concat(...items.map((it) => it.y), total);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: 0, xmax: tmax, ymin: Math.min(...all) * 1.1 - 0.05, ymax: Math.max(...all) * 1.1 + 0.05, xlabel: 't (s)', ylabel: 'y(t)', ml: 52 });
      pl.frame();
      items.forEach((it, i) => pl.xy(t, it.y, { color: cols[i % 3], width: 1.7, dash: [6, 4] }));
      pl.xy(t, total, { color: '--c1', width: 2.8 });
      pl.legend([{ label: 'y(t) = suma de los modos', color: '--c1' }].concat(items.map((it, i) => ({ label: it.name, color: cols[i % 3], dash: [6, 4] }))), 'br');
      sim.set('G', 'polos ' + poles.filter((q) => q[1] >= -1e-9).map((q) => cstr(q)).join(' ; '));
      sim.set('res', poles.filter((q) => q[1] >= -1e-9).map((q, k) => cstr(res[poles.indexOf(q)], 3)).join(' ; '));
      sim.set('dom', 'τ = ' + EM.fix(1 / Math.min(a, s), 2) + ' s (' + (a < s ? 'el polo real' : 'la envolvente del par complejo') + ')');
    });
  });

  /* 3.3 Álgebra de bloques */
  EM.defineSim('bloques', function (sim) {
    const cv = sim.canvas({ aspect: 2.2 });
    sim.seg('cfg', { label: 'Conexión de G₁(s) = 2/(s + 1) y G₂(s) = 5/(s + 4)', options: [['ser', 'Serie'], ['par', 'Paralelo'], ['fb', 'Lazo cerrado'], ['fbH', 'Lazo con sensor H']], value: 'fb' });
    sim.slider('H', { label: 'Ganancia del sensor H (solo en «lazo con sensor»)', min: 0.2, max: 3, step: 0.05, value: 0.5, fmt: (v) => v.toFixed(2) });
    sim.out('tf', 'Función de transferencia equivalente', { hl: true });
    sim.out('pl', 'Polos · ceros · ganancia estática');
    sim.out('st', 'Estabilidad del resultado');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, G1 = ct.tf([2], [1, 1]), G2 = ct.tf([5], [1, 4]);
      let R, lab;
      if (p.cfg === 'ser') { R = ct.series(G1, G2); lab = 'G₁G₂'; }
      else if (p.cfg === 'par') { R = ct.parallel(G1, G2); lab = 'G₁ + G₂'; }
      else if (p.cfg === 'fb') { R = ct.feedback(G1, G2); lab = 'G₁ / (1 + G₁G₂)'; }
      else { R = ct.feedback(ct.series(G1, G2), ct.tf([p.H], [1])); lab = 'G₁G₂ / (1 + G₁G₂H)'; }
      EM.draw.clear(cv);
      const W = cv.w, H = cv.h, cy = H * 0.3;
      /* dibujo esquemático */
      const bw = Math.min(88, W * 0.13), bh = 38;
      if (p.cfg === 'ser') {
        cd.arrow(ctx, W * 0.06, cy, W * 0.24, cy); cd.block(ctx, W * 0.3, cy, bw, bh, 'G₁'); cd.arrow(ctx, W * 0.3 + bw / 2, cy, W * 0.5, cy); cd.block(ctx, W * 0.56, cy, bw, bh, 'G₂'); cd.arrow(ctx, W * 0.56 + bw / 2, cy, W * 0.78, cy);
      } else if (p.cfg === 'par') {
        const y1 = H * 0.16, y2 = H * 0.44;
        cd.line(ctx, [[W * 0.06, cy], [W * 0.14, cy], [W * 0.14, y1], [W * 0.22, y1]]); cd.line(ctx, [[W * 0.14, cy], [W * 0.14, y2], [W * 0.22, y2]]);
        cd.block(ctx, W * 0.3, y1, bw, bh * 0.85, 'G₁'); cd.block(ctx, W * 0.3, y2, bw, bh * 0.85, 'G₂');
        cd.sum(ctx, W * 0.52, cy, 10, ['+', '+']); cd.line(ctx, [[W * 0.3 + bw / 2, y1], [W * 0.52, y1], [W * 0.52, cy - 10]]); cd.line(ctx, [[W * 0.3 + bw / 2, y2], [W * 0.52, y2], [W * 0.52, cy + 10]]); cd.arrow(ctx, W * 0.52 + 10, cy, W * 0.72, cy);
      } else {
        cd.arrow(ctx, W * 0.06, cy, W * 0.2 - 11, cy); cd.sum(ctx, W * 0.2, cy); cd.arrow(ctx, W * 0.2 + 11, cy, W * 0.34, cy);
        cd.block(ctx, W * 0.4, cy, bw, bh, 'G₁'); if (p.cfg === 'fbH') { cd.arrow(ctx, W * 0.4 + bw / 2, cy, W * 0.52, cy); cd.block(ctx, W * 0.58, cy, bw, bh, 'G₂'); cd.arrow(ctx, W * 0.58 + bw / 2, cy, W * 0.8, cy); }
        else cd.arrow(ctx, W * 0.4 + bw / 2, cy, W * 0.8, cy);
        const xt = p.cfg === 'fbH' ? W * 0.72 : W * 0.62, by = H * 0.52;
        cd.dot(ctx, xt, cy); cd.line(ctx, [[xt, cy], [xt, by], [W * 0.2, by]]); cd.arrow(ctx, W * 0.2, by, W * 0.2, cy + 11);
        cd.block(ctx, (xt + W * 0.2) / 2, by, bw, bh * 0.85, p.cfg === 'fbH' ? 'H' : 'G₂');
      }
      const S = ss.stepTF(R, 5, 500);
      const pl = new EM.Plot(ctx, { x: W * 0.0, y: H * 0.6, w: W, h: H * 0.4, xmin: 0, xmax: 5, ymin: Math.min(0, ...S.y) * 1.1, ymax: Math.max(...S.y) * 1.15 + 0.01, xlabel: 't (s)', ylabel: 'respuesta al escalón', ml: 52, mt: 6 });
      pl.frame(); pl.xy(S.t, S.y, { color: '--c1', width: 2.6 });
      const pol = ct.poles(R), zer = ct.zeros(R), dc = ct.dcgain(R);
      sim.set('tf', lab + ' = (' + pstr(R.num) + ') / (' + pstr(R.den) + ')');
      sim.set('pl', pol.map((q) => cstr(q)).join(' ; ') + ' · ' + (zer.length ? zer.map((q) => cstr(q)).join(' ; ') : 'sin ceros') + ' · ' + EM.fix(dc, 3));
      sim.set('st', pol.every((q) => q[0] < 0) ? 'estable' : 'inestable');
    });
  });

  /* 3.4 Retardo puro y aproximación de Padé */
  EM.defineSim('pade', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.slider('th', { label: 'Retardo θ', min: 0.1, max: 3, step: 0.05, value: 1, unit: 's', fmt: (v) => v.toFixed(2) });
    sim.seg('n', { label: 'Orden de la aproximación de Padé', options: [[1, '1.º'], [2, '2.º'], [3, '3.º']], value: 2 });
    sim.out('ps', 'Polos de la aproximación', { hl: true });
    sim.out('zs', 'Ceros (en el semiplano derecho: fase no mínima)');
    sim.out('err', 'Error máximo de fase hasta ω = 1/θ y 2/θ');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, th = p.th, n = +p.n, Gp = ct.pade(th, n), base = ct.tf([1], [1, 1]);
      EM.draw.clear(cv);
      const tmax = th + 6, S0 = ss.stepTF(base, tmax, 800), S1 = ss.stepTF(ct.series(base, Gp), tmax, 800);
      const w = cv.w * 0.5;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: w, h: cv.h, xmin: 0, xmax: tmax, ymin: -0.35, ymax: 1.15, xlabel: 't (s)', ylabel: 'y', ml: 44, title: 'Escalón en 1/(s+1)' });
      pl.frame(); pl.xy(S0.t, S0.t.map((t, i) => { const q = (t - th) / (S0.t[1]); const j = Math.floor(q); return q <= 0 ? 0 : j + 1 < S0.y.length ? S0.y[j] * (1 - (q - j)) + S0.y[j + 1] * (q - j) : S0.y[S0.y.length - 1]; }), { color: '--c1', width: 2.6 });
      pl.xy(S1.t, S1.y, { color: '--c2', width: 2.2, dash: [7, 4] });
      pl.legend([{ label: 'retardo exacto e^(−θs)', color: '--c1' }, { label: 'Padé de orden ' + n, color: '--c2', dash: [7, 4] }], 'br');
      const ws = ct.logspace(-1.5, 1.5, 200).map((x) => x / th);
      const phE = ws.map((x) => -x * th * 180 / PI), phP = ct.bode(Gp, ws).ph;
      const pb = new EM.Plot(ctx, { x: w, y: 0, w: cv.w - w, h: cv.h, xmin: ws[0], xmax: ws[ws.length - 1], xlog: true, ymin: -540, ymax: 10, xlabel: 'ω (rad/s)', ylabel: 'fase (°)', ml: 52, mr: 8, title: 'Fase del retardo y de su aproximación', yticks: [-540, -360, -180, 0] });
      pb.frame(); pb.xy(ws, phE, { color: '--c1', width: 2.6 }); pb.xy(ws, phP, { color: '--c2', width: 2.2, dash: [7, 4] });
      pb.vline(1 / th, { color: '--ink-3', label: '1/θ' });
      const eMax = (m) => Math.max(...ct.logspace(-2, Math.log10(m), 200).map((x) => Math.abs(ct.bode(Gp, [x / th]).ph[0] + x * 180 / PI)));
      sim.set('ps', ct.poles(Gp).map((q) => cstr(q, 3)).join(' ; '));
      sim.set('zs', ct.zeros(Gp).map((q) => cstr(q, 3)).join(' ; '));
      sim.set('err', EM.fix(eMax(1), 2) + '° y ' + EM.fix(eMax(2), 2) + '°');
    });
  });
})();
