/* ===================================================================
   32-ss.js — Espacio de estados (EM.ss): conversiones, controlabilidad, ubicación de polos,
   LQR/LQG, Kalman, gramianos, normas, discretización y simulación exacta.
   Sin DOM. Se valida con tests/validar.js contra python-control y SciPy.
   sys = {A, B, C, D} con matrices como arreglos de filas.
   =================================================================== */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EM = (root.EM = root.EM || {});
  if (typeof require !== 'undefined' && !EM.ct) require('./31-ct.js');
  const { la, poly, cx, ct } = EM;
  const ss = (EM.ss = {});

  ss.make = (A, B, C, D) => ({ A, B, C, D: D || la.zeros(C.length, B[0].length) });
  /* Forma canónica controlable de G = N/D (propia) */
  ss.tf2ss = function (G) {
    const den = G.den.map((c) => c / G.den[0]), num0 = G.num.map((c) => c / G.den[0]);
    const n = den.length - 1;
    if (num0.length > den.length) throw new Error('tf2ss: función de transferencia impropia');
    if (n === 0) return ss.make([], [], [], [[num0[0]]]);
    const num = new Array(n + 1 - num0.length).fill(0).concat(num0);
    const A = la.zeros(n, n);
    for (let j = 0; j < n; j++) A[0][j] = -den[j + 1];
    for (let i = 1; i < n; i++) A[i][i - 1] = 1;
    const B = la.zeros(n, 1); B[0][0] = 1;
    const d = num[0], C = [num.slice(1).map((b, j) => b - d * den[j + 1])];
    return ss.make(A, B, C, [[d]]);
  };
  /* Sistema SISO → función de transferencia */
  ss.ss2tf = function (S) {
    const n = S.A.length;
    if (n === 0) return ct.tf([S.D[0][0]], [1]);
    const den = la.charpoly(S.A), BC = la.mul(S.B, S.C), d = S.D[0][0];
    const cp = la.charpoly(la.sub(S.A, BC));
    let num = cp.map((c, i) => c - den[i]);
    num = poly.add(num, poly.scale(den, d));
    return ct.tf(poly.trim(num, 1e-13), den);
  };
  ss.poles = (S) => la.eig(S.A);
  ss.ctrb = function (A, B) {
    const n = A.length;
    let blocks = [B], cur = B;
    for (let i = 1; i < n; i++) { cur = la.mul(A, cur); blocks.push(cur); }
    return la.hcat(...blocks);
  };
  ss.obsv = function (A, C) {
    const n = A.length;
    let blocks = [C], cur = C;
    for (let i = 1; i < n; i++) { cur = la.mul(cur, A); blocks.push(cur); }
    return la.vcat(...blocks);
  };
  ss.isCtrb = (A, B) => la.rank(ss.ctrb(A, B)) === A.length;
  ss.isObsv = (A, C) => la.rank(ss.obsv(A, C)) === A.length;
  /* Polinomio matricial p(A) por Horner */
  function polyvalM(p, A) {
    const n = A.length;
    let R = la.zeros(n, n);
    for (const c of p) { R = la.mul(R, A); for (let i = 0; i < n; i++) R[i][i] += c; }
    return R;
  }
  /* Fórmula de Ackermann (una entrada): u = −K x con eig(A − BK) = polos deseados */
  ss.acker = function (A, B, poles) {
    const n = A.length, phi = polyvalM(poly.fromRoots(poles), A);
    const Cc = ss.ctrb(A, B);
    const last = new Array(n).fill(0); last[n - 1] = 1;
    const row = la.solve(la.T(Cc), last);               // eᵀ_n C⁻¹ = (C⁻ᵀ e_n)ᵀ
    return [la.mulv(la.T(phi), row)];
  };
  /* Observador de Luenberger: L tal que eig(A − LC) = polos deseados (dualidad) */
  ss.observerGain = function (A, C, poles) {
    return la.T(ss.acker(la.T(A), la.T(C), poles));
  };
  ss.lqr = function (A, B, Q, R) {
    const P = la.care(A, B, Q, R), K = la.mul(la.inv(R), la.mul(la.T(B), P));
    return { K, P, poles: la.eig(la.sub(A, la.mul(B, K))) };
  };
  ss.dlqr = function (A, B, Q, R) {
    const P = la.dare(A, B, Q, R);
    const K = la.solve(la.add(R, la.mul(la.mul(la.T(B), P), B)), la.mul(la.mul(la.T(B), P), A));
    return { K, P, poles: la.eig(la.sub(A, la.mul(B, K))) };
  };
  /* Ganancia de Kalman continua (estimador): L = P Cᵀ R⁻¹ con A P + P Aᵀ − P Cᵀ R⁻¹ C P + Qw = 0 */
  ss.lqe = function (A, C, Qw, Rv) {
    const P = la.care(la.T(A), la.T(C), Qw, Rv), L = la.mul(la.mul(P, la.T(C)), la.inv(Rv));
    return { L, P, poles: la.eig(la.sub(A, la.mul(L, C))) };
  };
  /* Kalman discreto estacionario: P⁻ de predicción y ganancia de actualización K = P⁻Cᵀ(C P⁻ Cᵀ + R)⁻¹ */
  ss.dlqe = function (A, C, Qw, Rv) {
    const P = la.dare(la.T(A), la.T(C), Qw, Rv);
    const S = la.add(la.mul(la.mul(C, P), la.T(C)), Rv);
    const K = la.mul(la.mul(P, la.T(C)), la.inv(S));
    return { K, P, L: la.mul(A, K) };
  };
  ss.gramC = (A, B) => la.lyap(A, la.mul(B, la.T(B)));
  ss.gramO = (A, C) => la.lyap(la.T(A), la.mul(la.T(C), C));
  ss.h2 = function (S) { const W = ss.gramC(S.A, S.B); return Math.sqrt(la.trace(la.mul(la.mul(S.C, W), la.T(S.C)))); };
  /* Norma H∞ (valor singular máximo de G(jω)) por barrido + refinamiento */
  ss.freqresp = function (S, w) {
    const n = S.A.length, m = S.B[0].length, p = S.C.length;
    /* (jωI − A) X = B  con X compleja: se resuelve el sistema real equivalente 2n×2n */
    const Re = la.scale(S.A, -1), Im = la.scale(la.eye(n), w);
    const M = la.vcat(la.hcat(Re, la.scale(Im, -1)), la.hcat(Im, Re));
    const rhs = la.vcat(S.B, la.zeros(n, m));
    const X = la.solve(M, rhs), Xr = X.slice(0, n), Xi = X.slice(n);
    const Gr = la.add(la.mul(S.C, Xr), S.D), Gi = la.mul(S.C, Xi);
    return { re: Gr, im: Gi };
  };
  ss.sigma = function (S, w) {
    const g = ss.freqresp(S, w);
    return la.svdvalsC(g.re, g.im);
  };
  ss.hinf = function (S) {
    const f = (w) => ss.sigma(S, w)[0];
    const ev = S.A.map((_, i) => 0);
    const pr = la.eig(S.A).map((r) => cx.abs(r)).filter((x) => x > 1e-9);
    const lo = (pr.length ? Math.min(...pr) : 1) / 1000, hi = (pr.length ? Math.max(...pr) : 1) * 1000;
    const pk = ct.peak(f, lo, hi, 2000);
    return { norm: Math.max(pk.v, f(0.0), f(hi * 1e3)), w: pk.w };
  };

  /* ---------- Discretización y simulación ---------- */
  ss.c2d = function (S, T, method = 'zoh') {
    const n = S.A.length, m = S.B[0].length;
    if (method === 'zoh') {
      const M = la.zeros(n + m, n + m);
      for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = S.A[i][j] * T; for (let j = 0; j < m; j++) M[i][n + j] = S.B[i][j] * T; }
      const E = la.expm(M);
      return ss.make(E.slice(0, n).map((r) => r.slice(0, n)), E.slice(0, n).map((r) => r.slice(n)), S.C, S.D);
    }
    if (method === 'tustin') {
      const ima = la.sub(la.eye(n), la.scale(S.A, T / 2));
      const Ad = la.solve(ima, la.add(la.eye(n), la.scale(S.A, T / 2)));
      const Bd = la.solve(ima, la.scale(S.B, T));
      const Cd = la.T(la.solve(la.T(ima), la.T(S.C)));
      return ss.make(Ad, Bd, Cd, la.add(S.D, la.scale(la.mul(S.C, Bd), 0.5)));
    }
    if (method === 'euler') return ss.make(la.add(la.eye(n), la.scale(S.A, T)), la.scale(S.B, T), S.C, S.D);
    throw new Error('c2d: método desconocido');
  };
  /* Simulación en tiempo discreto x⁺ = Ad x + Bd u, y = C x + D u; u(k) puede ser número o función(k, x) */
  ss.dsim = function (Sd, N, u, x0) {
    const n = Sd.A.length;
    let x = x0 ? x0.slice() : new Array(n).fill(0);
    const xs = [], ys = [], us = [];
    for (let k = 0; k < N; k++) {
      const uk = typeof u === 'function' ? u(k, x) : (Array.isArray(u) ? u[k] : u);
      const uv = Array.isArray(uk) ? uk : [uk];
      const y = la.mulv(Sd.C, x).map((v, i) => v + Sd.D[i].reduce((s, d, j) => s + d * uv[j], 0));
      xs.push(x.slice()); ys.push(y); us.push(uv);
      const nx = la.mulv(Sd.A, x).map((v, i) => v + Sd.B[i].reduce((s, b, j) => s + b * uv[j], 0));
      x = nx;
    }
    return { x: xs, y: ys, u: us };
  };
  /* Respuesta exacta (entrada constante por tramos) de un sistema continuo en una malla uniforme */
  ss.lsim = function (S, T, N, u, x0) {
    return ss.dsim(ss.c2d(S, T, 'zoh'), N, u, x0);
  };
  /* Respuesta al escalón de una función de transferencia; retardo por desplazamiento temporal */
  ss.stepTF = function (G, tf, N = 800) {
    const S = ss.tf2ss(G), dt = tf / (N - 1);
    const r = ss.lsim(S, dt, N, 1);
    let y = r.y.map((v) => v[0]);
    const t = Array.from({ length: N }, (_, i) => i * dt);
    if (G.delay) {
      const th = G.delay;
      y = t.map((tt) => { const q = (tt - th) / dt; if (q <= 0) return 0; const i = Math.floor(q), f = q - i; return i + 1 < N ? y[i] * (1 - f) + y[i + 1] * f : y[N - 1]; });
    }
    return { t, y };
  };
  ss.impulseTF = function (G, tf, N = 800) {
    const S = ss.tf2ss(G), dt = tf / (N - 1), n = S.A.length;
    const E = la.expm(la.scale(S.A, dt));
    let x = S.B.map((r) => r[0]);
    const t = [], y = [];
    for (let k = 0; k < N; k++) { t.push(k * dt); y.push(la.mulv(S.C, x)[0]); x = la.mulv(E, x); }
    return { t, y };
  };
  /* Respuesta a una entrada arbitraria u(t) con paso dt (ZOH) */
  ss.lsimTF = function (G, ufn, tf, N = 800) {
    const S = ss.tf2ss(G), dt = tf / (N - 1);
    const t = Array.from({ length: N }, (_, i) => i * dt);
    const r = ss.lsim(S, dt, N, t.map(ufn));
    return { t, y: r.y.map((v) => v[0]) };
  };

  /* ---------- Realización balanceada (valores singulares de Hankel) ---------- */
  ss.hankel = function (S) {
    const Wc = ss.gramC(S.A, S.B), Wo = ss.gramO(S.A, S.C);
    /* valores propios de Wc·Wo = σ²: se obtienen del polinomio característico */
    const ev = la.eig(la.mul(Wc, Wo)).map((r) => Math.sqrt(Math.max(0, r[0]))).sort((a, b) => b - a);
    return ev;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EM;
})();
