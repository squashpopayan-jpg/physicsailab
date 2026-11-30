/* ===================================================================
   35-nl.js — Sistemas no lineales y control predictivo (EM.nl, EM.mpc):
   integrador RK4, plantas físicas (péndulo invertido sobre carro, levitador magnético, tanque,
   motor de c.c., masa-resorte-amortiguador, cuarto térmico), plano de fase, función descriptiva,
   ciclos límite, MPC con restricciones de entrada. Sin DOM; validado en Node.
   =================================================================== */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EM = (root.EM = root.EM || {});
  if (typeof require !== 'undefined' && !EM.pid) require('./33-pid.js');
  const { la, poly, ct, ss, cx } = EM;
  const nl = (EM.nl = {});
  const PI = Math.PI;

  /* ---------- Integración ---------- */
  nl.rk4 = function (f, x, u, t, h) {
    const n = x.length, add = (a, b, s) => a.map((v, i) => v + s * b[i]);
    const k1 = f(x, u, t), k2 = f(add(x, k1, h / 2), u, t + h / 2), k3 = f(add(x, k2, h / 2), u, t + h / 2), k4 = f(add(x, k3, h), u, t + h);
    const out = new Array(n);
    for (let i = 0; i < n; i++) out[i] = x[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    return out;
  };
  /* Simula x' = f(x, u, t) con u = ufn(t, x, k) constante en cada paso (h) y subpasos internos */
  nl.simulate = function (f, x0, T, h, ufn, sub = 1) {
    const n = Math.round(T / h);
    let x = x0.slice();
    const out = { t: [], x: [], u: [] };
    for (let k = 0; k < n; k++) {
      const t = k * h, u = ufn ? ufn(t, x, k) : 0;
      out.t.push(t); out.x.push(x.slice()); out.u.push(u);
      for (let s = 0; s < sub; s++) x = nl.rk4(f, x, u, t + (s * h) / sub, h / sub);
    }
    return out;
  };
  /* Jacobiano numérico en x */
  nl.jacobian = function (f, x, u = 0, t = 0) {
    const n = x.length, J = la.zeros(n, n);
    for (let j = 0; j < n; j++) {
      const e = 1e-6 * Math.max(1, Math.abs(x[j])), xp = x.slice(), xm = x.slice();
      xp[j] += e; xm[j] -= e;
      const fp = f(xp, u, t), fm = f(xm, u, t);
      for (let i = 0; i < n; i++) J[i][j] = (fp[i] - fm[i]) / (2 * e);
    }
    return J;
  };
  /* Clasificación de un punto de equilibrio de segundo orden por la traza y el determinante */
  nl.classify = function (J) {
    const tr = J[0][0] + J[1][1], det = J[0][0] * J[1][1] - J[0][1] * J[1][0], disc = tr * tr - 4 * det;
    if (det < 0) return 'punto silla';
    if (det === 0) return 'degenerado';
    if (tr === 0) return 'centro';
    if (disc < 0) return tr < 0 ? 'foco estable' : 'foco inestable';
    return tr < 0 ? 'nodo estable' : 'nodo inestable';
  };

  /* ---------- Plantas ---------- */
  const P = (nl.plants = {});
  /* Péndulo invertido sobre carro, θ = 0 vertical hacia arriba; x = [pos, vel, θ, ω] */
  P.cartpole = {
    params: { M: 1.0, m: 0.2, l: 0.5, g: 9.81, b: 0.1 },
    f(x, F, t, p = P.cartpole.params) {
      const { M, m, l, g, b } = p, th = x[2], w = x[3], s = Math.sin(th), c = Math.cos(th);
      const xdd = (F - b * x[1] + m * l * w * w * s - m * g * s * c) / (M + m * s * s);
      const thdd = (g * s - xdd * c) / l;
      return [x[1], xdd, w, thdd];
    },
    lin(p = P.cartpole.params) {
      const { M, m, l, g, b } = p;
      return ss.make([[0, 1, 0, 0], [0, -b / M, -(m * g) / M, 0], [0, 0, 0, 1], [0, b / (M * l), ((M + m) * g) / (M * l), 0]], [[0], [1 / M], [0], [-1 / (M * l)]], [[1, 0, 0, 0], [0, 0, 1, 0]], [[0], [0]]);
    }
  };
  /* Levitador magnético: m y'' = m g − k (i/y)², y = entrefase (m), i = corriente (A); x = [y, v] */
  P.maglev = {
    params: { m: 0.05, k: 2.4e-4, g: 9.81 },
    f(x, i, t, p = P.maglev.params) { return [x[1], p.g - (p.k / p.m) * Math.pow(i / x[0], 2)]; },
    equil(y0, p = P.maglev.params) { return { y0, i0: y0 * Math.sqrt((p.m * p.g) / p.k) }; },
    lin(y0, p = P.maglev.params) {
      const e = P.maglev.equil(y0, p), a = (2 * p.k * e.i0 * e.i0) / (p.m * Math.pow(y0, 3)), b = (2 * p.k * e.i0) / (p.m * y0 * y0);
      return ss.make([[0, 1], [a, 0]], [[0], [-b]], [[1, 0]], [[0]]);
    }
  };
  /* Tanque con orificio: A h' = q − a√(2 g h) */
  P.tank = {
    params: { A: 0.5, a: 0.01, g: 9.81 },
    f(x, q, t, p = P.tank.params) { return [(q - p.a * Math.sqrt(2 * p.g * Math.max(x[0], 0))) / p.A]; },
    equil(h0, p = P.tank.params) { return { h0, q0: p.a * Math.sqrt(2 * p.g * h0) }; },
    lin(h0, p = P.tank.params) { const a = (-p.a * Math.sqrt(2 * p.g)) / (2 * Math.sqrt(h0) * p.A); return ss.make([[a]], [[1 / p.A]], [[1]], [[0]]); }
  };
  /* Motor de c.c. controlado por armadura: G_ω = K/((Js + b)(Ls + R) + K²) */
  P.motor = {
    params: { J: 0.01, b: 0.1, K: 0.01, R: 1, L: 0.5 },
    tfSpeed(p = P.motor.params) {
      const den = poly.add(poly.mul([p.J, p.b], [p.L, p.R]), [p.K * p.K]);
      return ct.tf([p.K], den);
    },
    tfPos(p = P.motor.params) { const G = P.motor.tfSpeed(p); return ct.tf(G.num, poly.mul(G.den, [1, 0])); }
  };
  /* Masa–resorte–amortiguador: G = 1/(m s² + c s + k) */
  P.msd = { tf: (m = 1, c = 0.4, k = 4) => ct.tf([1], [m, c, k]) };
  /* Cuarto térmico: C T' = Pw − (T − Ta)/R → G = R/(RC s + 1) */
  P.room = { tf: (R = 2, C = 50) => ct.tf([R], [R * C, 1]) };

  /* ---------- Función descriptiva ---------- */
  const df = (nl.df = {});
  df.sat = (A, d = 1, k = 1) => (A <= d ? [k, 0] : [(2 * k / PI) * (Math.asin(d / A) + (d / A) * Math.sqrt(1 - (d / A) * (d / A))), 0]);
  df.relay = (A, M = 1) => [(4 * M) / (PI * A), 0];
  df.relayHys = (A, M = 1, h = 0.2) => (A <= h ? [NaN, NaN] : [((4 * M) / (PI * A)) * Math.sqrt(1 - (h / A) * (h / A)), -((4 * M * h) / (PI * A * A))]);
  df.deadzone = (A, d = 1, k = 1) => (A <= d ? [0, 0] : [k - (2 * k / PI) * (Math.asin(d / A) + (d / A) * Math.sqrt(1 - (d / A) * (d / A))), 0]);
  /* Primer armónico por cuadratura numérica de una no linealidad estática y = φ(x) */
  df.numeric = function (phi, A, n = 4096) {
    let a1 = 0, b1 = 0;
    for (let k = 0; k < n; k++) { const th = (2 * PI * (k + 0.5)) / n, y = phi(A * Math.sin(th)); a1 += y * Math.cos(th); b1 += y * Math.sin(th); }
    return [(2 / n) * b1 / A, (2 / n) * a1 / A];
  };
  /* Ciclo límite de G(s) con no linealidad estática real: cruce de fase −180° y N(A) = −1/G(jω) */
  df.limitCycle = function (G, Nfn, Amin = 1e-3, Amax = 1e3) {
    const m = ct.margins(G);
    if (!isFinite(m.wpc)) return null;
    const Gj = ct.fr(G, m.wpc), target = -1 / Gj[0];
    const cands = [];
    const As = ct.logspace(Math.log10(Amin), Math.log10(Amax), 4000);
    for (let i = 1; i < As.length; i++) {
      const f0 = Nfn(As[i - 1])[0] - target, f1 = Nfn(As[i])[0] - target;
      if (f0 * f1 < 0) {
        let a = As[i - 1], b = As[i];
        for (let k = 0; k < 80; k++) { const mid = Math.sqrt(a * b); if ((Nfn(a)[0] - target) * (Nfn(mid)[0] - target) <= 0) b = mid; else a = mid; }
        cands.push(Math.sqrt(a * b));
      }
    }
    return { w: m.wpc, A: cands, Nneeded: target };
  };
  /* Van der Pol: x'' − μ(1 − x²) x' + x = 0 */
  nl.vdp = (mu) => (x) => [x[1], mu * (1 - x[0] * x[0]) * x[1] - x[0]];
  /* Péndulo simple: θ'' = −(g/l) sin θ − c θ' + u */
  nl.pendulum = (g = 9.81, l = 1, c = 0.1) => (x, u) => [x[1], -(g / l) * Math.sin(x[0]) - c * x[1] + (u || 0)];

  /* ---------- Control predictivo con restricciones de entrada ---------- */
  const mpc = (EM.mpc = {});
  mpc.matrices = function (A, B, N) {
    const n = A.length, m = B[0].length;
    const Sx = la.zeros(N * n, n), Su = la.zeros(N * n, N * m);
    let Ap = la.eye(n);
    for (let k = 0; k < N; k++) {
      Ap = la.mul(A, Ap);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) Sx[k * n + i][j] = Ap[i][j];
      let Apow = la.eye(n);
      for (let j = k; j >= 0; j--) {
        const blk = la.mul(Apow, B);
        for (let i = 0; i < n; i++) for (let q = 0; q < m; q++) Su[k * n + i][j * m + q] = blk[i][q];
        Apow = la.mul(A, Apow);
      }
    }
    return { Sx, Su };
  };
  /* Hessiano y término lineal del problema condensado. Costo: Σ_{k=0}^{N−1}(xₖᵀQxₖ + uₖᵀRuₖ) + x_NᵀPx_N */
  mpc.condense = function (A, B, Q, R, Pt, N) {
    const n = A.length, m = B[0].length, { Sx, Su } = mpc.matrices(A, B, N);
    const Qb = la.zeros(N * n, N * n), Rb = la.zeros(N * m, N * m);
    for (let k = 0; k < N; k++) {
      const Qk = k === N - 1 ? Pt : Q;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) Qb[k * n + i][k * n + j] = Qk[i][j];
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) Rb[k * m + i][k * m + j] = R[i][j];
    }
    const SuT = la.T(Su), H = la.scale(la.add(la.mul(la.mul(SuT, Qb), Su), Rb), 2);
    const G = la.scale(la.mul(la.mul(SuT, Qb), Sx), 2);
    return { H, G, Sx, Su, Qb, Rb };
  };
  /* min ½ UᵀHU + fᵀU  s.t.  lo ≤ U ≤ hi  (gradiente proyectado acelerado, FISTA) */
  mpc.qp = function (H, f, lo, hi, o = {}) {
    const n = f.length, clip = (v) => v.map((x, i) => Math.min(hi[i], Math.max(lo[i], x)));
    let v = new Array(n).fill(1);
    for (let i = 0; i < 80; i++) { const w = la.mulv(H, v), nr = Math.hypot(...w); v = w.map((x) => x / nr); }
    const L = Math.hypot(...la.mulv(H, v)) * 1.001;
    let u = clip(o.u0 || new Array(n).fill(0)), y = u.slice(), t = 1;
    const maxIt = o.maxIt || 20000;
    for (let it = 0; it < maxIt; it++) {
      const g = la.mulv(H, y).map((x, i) => x + f[i]);
      const un = clip(y.map((x, i) => x - g[i] / L));
      const tn = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
      const yn = un.map((x, i) => x + ((t - 1) / tn) * (x - u[i]));
      let d = 0; for (let i = 0; i < n; i++) d = Math.max(d, Math.abs(un[i] - u[i]));
      u = un; y = yn; t = tn;
      if (d < (o.tol || 1e-13)) break;
    }
    return u;
  };
  /* Un paso de MPC: devuelve la secuencia óptima U (N·m) */
  mpc.solve = function (c, x0, ref) {
    const { H, G } = c.cond;
    const f = la.mulv(G, x0);
    const m = c.B[0].length, N = c.N;
    const lo = new Array(N * m).fill(c.umin), hi = new Array(N * m).fill(c.umax);
    return mpc.qp(H, f, lo, hi, { u0: c.warm });
  };
  mpc.setup = function (A, B, Q, R, N, umin, umax) {
    const Pt = la.dare(A, B, Q, R);
    return { A, B, Q, R, N, umin, umax, Pt, cond: mpc.condense(A, B, Q, R, Pt, N), warm: null };
  };
  /* Simulación en lazo cerrado con el sistema discreto (Ad, Bd); plantf opcional para un modelo real distinto */
  mpc.simulate = function (c, x0, steps, o = {}) {
    let x = x0.slice();
    const out = { x: [], u: [], cost: [] };
    for (let k = 0; k < steps; k++) {
      let u;
      if (o.unconstrained) { const K = ss.dlqr(c.A, c.B, c.Q, c.R).K; u = -K[0].reduce((s, kj, j) => s + kj * x[j], 0); }
      else { const U = mpc.solve(c, x); c.warm = U.slice(1).concat([0]); u = U[0]; }
      if (o.clip !== false) u = Math.min(c.umax, Math.max(c.umin, u));
      out.x.push(x.slice()); out.u.push(u);
      x = o.plant ? o.plant(x, u, k) : la.mulv(c.A, x).map((v, i) => v + c.B[i][0] * u);
    }
    return out;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EM;
})();
