/* Capítulo 27 — Casos de estudio: levitador magnético y servo de posición */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, la = EM.la, nl = EM.nl, pid = EM.pid;

  /* 27.1 Levitador magnético: planta no lineal, linealización, LQR y saturación de corriente */
  const Pm = nl.plants.maglev, Y0 = 0.01, EQ = Pm.equil(Y0), LIN = Pm.lin(Y0);
  const mcache = new Map();
  function maglev(q, imax, dmm) {
    const key = [q, imax, dmm].join('|');
    if (mcache.has(key)) return mcache.get(key);
    const K = ss.lqr(LIN.A, LIN.B, [[q, 0], [0, 1]], [[1]]).K[0], d = dmm / 1000, T = 0.5, h = 0.0002;
    const f = (x, i) => (x[0] <= 0.0002 ? [0, 0] : Pm.f(x, i, 0));
    const real = nl.simulate(f, [Y0 + d, 0], T, h, (t, x) => Math.max(0, Math.min(imax, EQ.i0 - (K[0] * (x[0] - Y0) + K[1] * x[1]))), 2);
    const lin = nl.simulate((x, u) => la.mulv(LIN.A, x).map((v, i) => v + LIN.B[i][0] * u), [d, 0], T, h, (t, x) => -(K[0] * x[0] + K[1] * x[1]), 2);
    const ys = real.x.map((v) => v[0]);
    let res = 'ok'; if (ys.some((v) => v > 0.04)) res = 'cae'; else if (ys.some((v) => v < 0.0002)) res = 'pega';
    const pol = la.eig(LIN.A.map((row, i) => row.map((v, j) => v - LIN.B[i][0] * K[j])));
    const out = { K, real, lin, ys, res, pol, ilin: lin.u.map((u) => EQ.i0 + u) };
    if (mcache.size > 80) mcache.clear();
    mcache.set(key, out);
    return out;
  }
  EM.defineSim('maglev-lqr', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    sim.slider('q', { label: 'Peso de la posición q en el LQR (R = 1)', min: 1e3, max: 1e7, step: 1, value: 1e4, log: true, fmt: (v) => EM.sci(v, 2) });
    sim.slider('im', { label: 'Corriente máxima de la fuente', min: 0.5, max: 1.5, step: 0.05, value: 0.8, unit: 'A', fmt: (v) => v.toFixed(2) });
    sim.slider('d', { label: 'Perturbación inicial del entrehierro (respecto a 10 mm)', min: -9, max: 9, step: 0.1, value: 5, unit: 'mm', fmt: (v) => v.toFixed(1) });
    sim.out('res', 'Resultado del lazo no lineal', { hl: true });
    sim.out('lim', 'Entrehierro máximo que el imán puede sostener con la corriente máxima');
    sim.out('pk', 'Corriente pico: no lineal (saturada) · pedida por el modelo lineal');
    sim.out('pol', 'Polos del lazo lineal (el polo abierto es +44.3 s⁻¹)');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, r = maglev(p.q, p.im, Math.round(p.d * 10) / 10);
      const ts = r.real.t.map((t) => t * 1000), W = cv.w;
      EM.draw.clear(cv);
      const h1 = cv.h * 0.6, ymax = Math.max(14, Math.min(24, Math.max(...r.ys) * 1000 * 1.05)), ymin = Math.min(0, Math.min(...r.ys) * 1000);
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W, h: h1, xmin: 0, xmax: 500, ymin: Math.min(Math.min(...r.ys) * 1000 - 0.5, 8), ymax: ymax, ylabel: 'entrehierro y (mm)', ml: 54, mb: 6, mt: 8 });
      pl.frame(); pl.hline(10, { color: '--ink-3', width: 1, dash: [4, 4] });
      pl.xy(ts, r.lin.x.map((v) => (Y0 + v[0]) * 1000), { color: '--c2', width: 2, dash: [6, 4] });
      pl.xy(ts, r.ys.map((v) => v * 1000), { color: '--c1', width: 2.8 });
      pl.legend([{ label: 'no lineal con saturación', color: '--c1' }, { label: 'modelo lineal sin saturación', color: '--c2', dash: [6, 4] }], 'tr');
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: W, h: cv.h - h1, xmin: 0, xmax: 500, ymin: 0, ymax: Math.max(1.6, p.im * 1.15), xlabel: 't (ms)', ylabel: 'corriente i (A)', ml: 54, mt: 8 });
      pu.frame(); pu.hline(p.im, { color: '--c4', width: 1.5, dash: [3, 3] }); pu.hline(EQ.i0, { color: '--ink-3', width: 1, dash: [4, 4] });
      pu.xy(ts, r.ilin, { color: '--c2', width: 1.8, dash: [6, 4] }); pu.xy(ts, r.real.u, { color: '--c1', width: 2.6 });
      const pk = Math.max(...r.real.u), pl2 = Math.max(...r.ilin), ylim = p.im * 22.1;
      const msg = { ok: 'estable: el entrehierro vuelve a 10 mm', cae: 'la bola CAE (el imán no alcanza a sostenerla)', pega: 'la bola SE PEGA al imán' };
      sim.set('res', msg[r.res]);
      sim.set('lim', EM.fix(ylim, 1) + ' mm → perturbación máxima recuperable ≈ +' + EM.fix(ylim - 10, 1) + ' mm (más allá, ningún controlador la sostiene)');
      sim.set('pk', EM.fix(pk, 2) + ' A · ' + EM.fix(pl2, 2) + ' A');
      sim.set('pol', EM.fix(r.pol[0][0], 1) + (Math.abs(r.pol[0][1]) > 1e-6 ? ' ± ' + EM.fix(Math.abs(r.pol[0][1]), 1) + 'j' : ' y ' + EM.fix(r.pol[1][0], 1)));
    });
  });

  /* 27.2 Servo de posición con cuatro controladores */
  const GM = nl.plants.motor.tfPos();
  const DES = {
    P: { name: 'P', ctrl: { Kp: 20, Ti: Infinity, Td: 0 }, color: '--c2' },
    PD: { name: 'PD (adelanto)', ctrl: { Kp: 20, Ti: Infinity, Td: 0.475, N: 19 }, color: '--c3' },
    PID: { name: 'PID, b = 1', ctrl: { Kp: 40, Ti: 2.5, Td: 0.4, N: 10, b: 1 }, color: '--c4' },
    PID2: { name: 'PID, b = 0.5', ctrl: { Kp: 40, Ti: 2.5, Td: 0.4, N: 10, b: 0.5 }, color: '--c1' }
  };
  const scache = new Map();
  function servo(k, r, umax, gain, delay) {
    const key = [k, r, umax, gain, delay].join('|');
    if (scache.has(key)) return scache.get(key);
    const G = ct.tf(GM.num.map((v) => v * gain), GM.den), h = 0.005, T = 22;
    const o = pid.simulate({ G, delay, h, T, r: () => r, du: (t) => (t >= 11 ? 1 : 0), ctrl: Object.assign({ umin: -umax, umax, c: 0 }, DES[k].ctrl) });
    const i11 = Math.round(11 / h); let pk = -Infinity, ts = 0, dpk = 0, upk = 0;
    for (let i = 0; i < i11; i++) { if (o.y[i] > pk) pk = o.y[i]; if (Math.abs(o.u[i]) > upk) upk = Math.abs(o.u[i]); }
    for (let i = i11 - 1; i >= 0; i--) if (Math.abs(o.y[i] - r) > 0.02 * r) { ts = o.t[i]; break; }
    for (let i = i11; i < o.y.length; i++) dpk = Math.max(dpk, Math.abs(o.y[i] - r));
    const unstable = Math.abs(o.y[o.y.length - 1]) > 5 * r + 1;
    const res = { o, Mp: (100 * (pk - r)) / r, ts, upk, dpk, yend: o.y[o.y.length - 1], unstable };
    if (scache.size > 150) scache.clear();
    scache.set(key, res);
    return res;
  }
  EM.defineSim('servo-comparacion', function (sim) {
    const cv = sim.canvas({ aspect: 1.55 });
    sim.slider('r', { label: 'Escalón de posición pedido', min: 0.05, max: 1, step: 0.01, value: 0.1, unit: 'rad', fmt: (v) => v.toFixed(2) });
    sim.slider('um', { label: 'Tensión máxima del amplificador', min: 2, max: 24, step: 0.5, value: 12, unit: 'V', fmt: (v) => v.toFixed(1) });
    sim.slider('g', { label: 'Error de modelo: ganancia real de la planta / ganancia del modelo', min: 0.5, max: 3, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) });
    sim.slider('dl', { label: 'Retardo no modelado (comunicación, muestreo)', min: 0, max: 0.1, step: 0.005, value: 0, unit: 's', fmt: (v) => v.toFixed(3) });
    for (const k of Object.keys(DES)) sim.out(k, DES[k].name + ': rebase · asentamiento · V pico · desvío por la carga');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, W = cv.w;
      EM.draw.clear(cv);
      const h1 = cv.h * 0.62;
      const rs = Object.keys(DES).map((k) => servo(k, p.r, p.um, p.g, p.dl));
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W, h: h1, xmin: 0, xmax: 22, ymin: -0.1 * p.r, ymax: Math.max(1.6 * p.r, 0.001), ylabel: 'posición θ (rad)', ml: 54, mb: 6, mt: 8 });
      pl.frame(); pl.hline(p.r, { color: '--ink-3', width: 1, dash: [4, 4] }); pl.vline(11, { color: '--ink-3', width: 1.2, dash: [3, 4], label: 'carga +1 V', labelY: 14 });
      Object.keys(DES).forEach((k, i) => { const o = rs[i].o; pl.xy(o.t, o.y, { color: DES[k].color, width: k === 'PID2' ? 2.8 : 2 }); });
      pl.legend(Object.keys(DES).map((k) => ({ label: DES[k].name, color: DES[k].color })), 'tr');
      const pu = new EM.Plot(ctx, { x: 0, y: h1, w: W, h: cv.h - h1, xmin: 0, xmax: 22, ymin: -p.um * 1.1, ymax: p.um * 1.1, xlabel: 't (s)', ylabel: 'u (V)', ml: 54, mt: 8 });
      pu.frame(); pu.hline(p.um, { color: '--c4', width: 1.4, dash: [3, 3] }); pu.hline(-p.um, { color: '--c4', width: 1.4, dash: [3, 3] }); pu.vline(11, { color: '--ink-3', width: 1.2, dash: [3, 4] });
      Object.keys(DES).forEach((k, i) => { const o = rs[i].o; pu.xy(o.t, o.u, { color: DES[k].color, width: k === 'PID2' ? 2.4 : 1.6 }); });
      Object.keys(DES).forEach((k, i) => {
        const s = rs[i];
        sim.set(k, s.unstable ? 'INESTABLE con este error de modelo' : EM.fix(s.Mp, 1) + ' % · ' + (s.ts > 10.9 ? '> 11 s' : EM.fix(s.ts, 2) + ' s') + ' · ' + EM.fix(s.upk, 1) + ' · ' + EM.fix(s.dpk, 3) + ' rad (' + (s.dpk > 0.02 * p.r && Math.abs(s.yend - p.r) > 0.02 * p.r ? 'queda un error de ' + EM.fix(s.yend - p.r, 3) + ' rad' : 'vuelve al valor pedido') + ')');
      });
    });
  });
})();
