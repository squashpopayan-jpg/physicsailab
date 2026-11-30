/* ===================================================================
   30-cx.js — Números complejos, álgebra lineal densa y polinomios (EM.cx, EM.la, EM.poly)
   Sin DOM: se valida en Node con tests/validar.js contra NumPy/SciPy.
   Convenciones: complejo = [re, im]; matriz = arreglo de filas; polinomio = coeficientes
   de la potencia mayor a la menor (como numpy.poly1d).
   =================================================================== */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EM = (root.EM = root.EM || {});
  const EPS = 2.220446049250313e-16;

  /* ---------- Complejos ---------- */
  const cx = (EM.cx = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    div(a, b) {
      const d = b[0] * b[0] + b[1] * b[1];
      return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
    },
    scale: (a, s) => [a[0] * s, a[1] * s],
    conj: (a) => [a[0], -a[1]],
    abs: (a) => Math.hypot(a[0], a[1]),
    arg: (a) => Math.atan2(a[1], a[0]),
    exp: (a) => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; },
    inv(a) { const d = a[0] * a[0] + a[1] * a[1]; return [a[0] / d, -a[1] / d]; },
    sqrt(a) {
      const r = Math.hypot(a[0], a[1]), re = Math.sqrt((r + a[0]) / 2), im = Math.sqrt(Math.max(0, (r - a[0]) / 2));
      return [re, a[1] < 0 ? -im : im];
    },
    polar: (r, th) => [r * Math.cos(th), r * Math.sin(th)]
  });

  /* ---------- Polinomios ---------- */
  const poly = (EM.poly = {});
  poly.trim = function (p, tol = 0) {
    let i = 0;
    const mx = Math.max(...p.map(Math.abs), 0);
    while (i < p.length - 1 && Math.abs(p[i]) <= tol * mx) i++;
    return p.slice(i);
  };
  poly.val = function (p, x) { let r = 0; for (let i = 0; i < p.length; i++) r = r * x + p[i]; return r; };
  poly.valC = function (p, z) {
    let r = 0, i = 0;
    for (let k = 0; k < p.length; k++) { const nr = r * z[0] - i * z[1] + p[k]; i = r * z[1] + i * z[0]; r = nr; }
    return [r, i];
  };
  poly.mul = function (a, b) {
    const o = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) o[i + j] += a[i] * b[j];
    return o;
  };
  poly.add = function (a, b) {
    const n = Math.max(a.length, b.length), o = new Array(n).fill(0);
    for (let i = 0; i < a.length; i++) o[n - a.length + i] += a[i];
    for (let i = 0; i < b.length; i++) o[n - b.length + i] += b[i];
    return o;
  };
  poly.scale = (a, s) => a.map((c) => c * s);
  poly.sub = (a, b) => poly.add(a, poly.scale(b, -1));
  poly.der = function (p) {
    const n = p.length - 1;
    return n < 1 ? [0] : p.slice(0, n).map((c, i) => c * (n - i));
  };
  poly.deg = (p) => poly.trim(p).length - 1;
  poly.pow = function (p, n) { let r = [1]; for (let i = 0; i < n; i++) r = poly.mul(r, p); return r; };
  /* Polinomio mónico con las raíces dadas (reales o complejas [re, im]); devuelve coeficientes reales */
  poly.fromRoots = function (rs) {
    let p = [[1, 0]];
    for (const r of rs) {
      const z = Array.isArray(r) ? r : [r, 0];
      const q = new Array(p.length + 1).fill(null).map(() => [0, 0]);
      for (let i = 0; i < p.length; i++) {
        q[i] = cx.add(q[i], p[i]);
        q[i + 1] = cx.sub(q[i + 1], cx.mul(p[i], z));
      }
      p = q;
    }
    return p.map((c) => c[0]);
  };
  /* Raíces por Aberth–Ehrlich + pulido de Newton. Devuelve [[re, im], …] ordenado por parte real */
  poly.roots = function (p0) {
    let p = poly.trim(p0.slice(), 1e-15);
    let nz = 0;
    while (p.length > 1 && p[p.length - 1] === 0) { p.pop(); nz++; }
    const out = [];
    for (let i = 0; i < nz; i++) out.push([0, 0]);
    const m = p.length - 1;
    if (m === 1) out.push([-p[1] / p[0], 0]);
    else if (m >= 2) {
      const a = p.map((c) => c / p[0]), da = poly.der(a);
      const r0 = Math.max(Math.pow(Math.abs(a[m]), 1 / m), 1e-3);
      const z = [];
      for (let k = 0; k < m; k++) { const th = (2 * Math.PI * k) / m + 0.4; z.push([r0 * Math.cos(th), r0 * Math.sin(th)]); }
      for (let it = 0; it < 800; it++) {
        let mw = 0;
        for (let k = 0; k < m; k++) {
          const pz = poly.valC(a, z[k]);
          if (Math.hypot(pz[0], pz[1]) === 0) continue;
          let dpz = poly.valC(da, z[k]);
          if (dpz[0] === 0 && dpz[1] === 0) dpz = [1e-12, 0];
          const ratio = cx.div(pz, dpz);
          let s = [0, 0];
          for (let j = 0; j < m; j++) if (j !== k) { const d = cx.sub(z[k], z[j]); s = cx.add(s, cx.inv(Math.hypot(d[0], d[1]) === 0 ? [1e-14, 0] : d)); }
          const den = cx.sub([1, 0], cx.mul(ratio, s));
          const w = cx.div(ratio, Math.hypot(den[0], den[1]) === 0 ? [1e-14, 0] : den);
          z[k] = cx.sub(z[k], w);
          mw = Math.max(mw, Math.hypot(w[0], w[1]) / (1 + Math.hypot(z[k][0], z[k][1])));
        }
        if (mw < 1e-15) break;
      }
      for (let k = 0; k < m; k++) {
        for (let it = 0; it < 4; it++) {
          const pz = poly.valC(a, z[k]), dz = poly.valC(da, z[k]);
          if (Math.hypot(dz[0], dz[1]) < 1e-300) break;
          const w = cx.div(pz, dz);
          if (!isFinite(w[0]) || Math.hypot(w[0], w[1]) > 1e-6 * (1 + Math.hypot(z[k][0], z[k][1]))) break;
          z[k] = cx.sub(z[k], w);
        }
        let [re, im] = z[k];
        if (Math.abs(im) < 1e-8 * (1 + Math.abs(re))) im = 0;
        out.push([re, im]);
      }
    }
    /* Raíces múltiples: el centroide de un grupo muy cercano es mucho más exacto que cada miembro */
    if (out.length > 1) {
      const used = new Array(out.length).fill(false);
      for (let i = 0; i < out.length; i++) {
        if (used[i]) continue;
        const grp = [i];
        for (let j = i + 1; j < out.length; j++) if (!used[j] && Math.hypot(out[i][0] - out[j][0], out[i][1] - out[j][1]) < 2e-3 * (1 + Math.hypot(out[i][0], out[i][1]))) grp.push(j);
        if (grp.length < 2) continue;
        const c = [0, 0]; grp.forEach((k) => { c[0] += out[k][0] / grp.length; c[1] += out[k][1] / grp.length; });
        const res = (z) => Math.hypot(...poly.valC(p0, z));
        const worst = Math.max(...grp.map((k) => res(out[k])));
        /* una raíz de multiplicidad k es raíz simple de la derivada (k−1)-ésima: se afina con Newton */
        let dk = p0.slice(); for (let q = 0; q < grp.length - 1; q++) dk = poly.der(dk);
        const d1 = poly.der(dk);
        let z = c.slice();
        for (let it = 0; it < 20; it++) { const f = poly.valC(dk, z), df = poly.valC(d1, z); if (Math.hypot(df[0], df[1]) < 1e-300) break; const w = cx.div(f, df); z = cx.sub(z, w); if (Math.hypot(w[0], w[1]) < 1e-15) break; }
        if (res(z) <= 0.3 * worst) grp.forEach((k) => { used[k] = true; out[k] = z.slice(); });
      }
    }
    out.sort((u, v) => (Math.abs(u[0] - v[0]) > 1e-9 * (1 + Math.abs(u[0])) ? u[0] - v[0] : v[1] - u[1]));
    return out;
  };

  /* ---------- Álgebra lineal densa ---------- */
  const la = (EM.la = {});
  la.zeros = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
  la.eye = (n) => { const I = la.zeros(n, n); for (let i = 0; i < n; i++) I[i][i] = 1; return I; };
  la.copy = (A) => A.map((r) => r.slice());
  la.T = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  la.add = (A, B) => A.map((r, i) => r.map((v, j) => v + B[i][j]));
  la.sub = (A, B) => A.map((r, i) => r.map((v, j) => v - B[i][j]));
  la.scale = (A, s) => A.map((r) => r.map((v) => v * s));
  la.mul = function (A, B) {
    const n = A.length, m = B[0].length, k = B.length, C = la.zeros(n, m);
    for (let i = 0; i < n; i++) for (let l = 0; l < k; l++) { const a = A[i][l]; if (a !== 0) for (let j = 0; j < m; j++) C[i][j] += a * B[l][j]; }
    return C;
  };
  la.mulv = (A, v) => A.map((r) => r.reduce((s, a, j) => s + a * v[j], 0));
  la.trace = (A) => A.reduce((s, r, i) => s + r[i], 0);
  la.normInf = (A) => Math.max(...A.map((r) => r.reduce((s, v) => s + Math.abs(v), 0)));
  la.norm1 = (A) => la.normInf(la.T(A));
  la.normF = (A) => Math.sqrt(A.reduce((s, r) => s + r.reduce((q, v) => q + v * v, 0), 0));
  la.col = (v) => v.map((x) => [x]);
  la.flat = (A) => A.map((r) => r[0]);
  la.diag = (v) => { const D = la.zeros(v.length, v.length); v.forEach((x, i) => (D[i][i] = x)); return D; };
  /* Concatenaciones por bloques */
  la.hcat = (...Ms) => Ms[0].map((_, i) => [].concat(...Ms.map((M) => M[i])));
  la.vcat = (...Ms) => [].concat(...Ms.map((M) => M.map((r) => r.slice())));
  /* Resuelve A X = B (B matriz o vector); eliminación gaussiana con pivoteo parcial */
  la.solve = function (A, B) {
    const vec = !Array.isArray(B[0]);
    const Bm = vec ? B.map((x) => [x]) : B;
    const n = A.length, m = Bm[0].length;
    const M = A.map((r, i) => r.slice().concat(Bm[i]));
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
      if (Math.abs(M[p][i]) < 1e-300) throw new Error('matriz singular');
      if (p !== i) { const t = M[i]; M[i] = M[p]; M[p] = t; }
      for (let r = i + 1; r < n; r++) {
        const f = M[r][i] / M[i][i];
        if (f !== 0) for (let c = i; c < n + m; c++) M[r][c] -= f * M[i][c];
      }
    }
    const X = la.zeros(n, m);
    for (let c = 0; c < m; c++) for (let i = n - 1; i >= 0; i--) {
      let s = M[i][n + c];
      for (let j = i + 1; j < n; j++) s -= M[i][j] * X[j][c];
      X[i][c] = s / M[i][i];
    }
    return vec ? X.map((r) => r[0]) : X;
  };
  la.inv = (A) => la.solve(A, la.eye(A.length));
  la.det = function (A) {
    const n = A.length, M = la.copy(A);
    let d = 1;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
      if (M[p][i] === 0) return 0;
      if (p !== i) { const t = M[i]; M[i] = M[p]; M[p] = t; d = -d; }
      d *= M[i][i];
      for (let r = i + 1; r < n; r++) { const f = M[r][i] / M[i][i]; for (let c = i; c < n; c++) M[r][c] -= f * M[i][c]; }
    }
    return d;
  };
  /* Exponencial de matriz: Padé (8,8) con escalamiento y cuadrados */
  la.expm = function (A) {
    const n = A.length, nrm = la.normInf(A);
    let s = Math.max(0, Math.ceil(Math.log2(Math.max(nrm, 1e-300) / 0.5)));
    if (!isFinite(s)) s = 0;
    const X0 = la.scale(A, Math.pow(2, -s));
    const q = 8;
    let c = 1, N = la.eye(n), D = la.eye(n), X = la.eye(n);
    for (let k = 1; k <= q; k++) {
      c = (c * (q - k + 1)) / (k * (2 * q - k + 1));
      X = la.mul(X0, X);
      N = la.add(N, la.scale(X, c));
      D = la.add(D, la.scale(X, k % 2 ? -c : c));
    }
    let E = la.solve(D, N);
    for (let i = 0; i < s; i++) E = la.mul(E, E);
    return E;
  };
  /* Valores singulares (Jacobi unilateral); A real m×n */
  la.svdvals = function (A0) {
    let A = A0.length >= A0[0].length ? la.copy(A0) : la.T(A0);
    const m = A.length, n = A[0].length;
    for (let sweep = 0; sweep < 60; sweep++) {
      let rot = 0;
      for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) {
        let al = 0, be = 0, ga = 0;
        for (let k = 0; k < m; k++) { al += A[k][i] * A[k][i]; be += A[k][j] * A[k][j]; ga += A[k][i] * A[k][j]; }
        if (Math.abs(ga) <= 1e-15 * Math.sqrt(al * be) || ga === 0) continue;
        rot++;
        const zeta = (be - al) / (2 * ga), t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t), s = c * t;
        for (let k = 0; k < m; k++) { const u = A[k][i], v = A[k][j]; A[k][i] = c * u - s * v; A[k][j] = s * u + c * v; }
      }
      if (!rot) break;
    }
    const sv = [];
    for (let j = 0; j < n; j++) { let s = 0; for (let k = 0; k < m; k++) s += A[k][j] * A[k][j]; sv.push(Math.sqrt(s)); }
    return sv.sort((a, b) => b - a);
  };
  la.rank = function (A, tol) {
    const sv = la.svdvals(A), t = tol !== undefined ? tol : Math.max(A.length, A[0].length) * (sv[0] || 0) * EPS;
    return sv.filter((s) => s > t).length;
  };
  la.cond = (A) => { const s = la.svdvals(A); return s[s.length - 1] > 0 ? s[0] / s[s.length - 1] : Infinity; };
  /* Valores singulares de una matriz compleja dada como partes real e imaginaria (por la inmersión real) */
  la.svdvalsC = function (Re, Im) {
    const top = Re.map((r, i) => r.concat(Im[i].map((v) => -v))), bot = Im.map((r, i) => r.concat(Re[i]));
    const sv = la.svdvals(top.concat(bot));
    return sv.filter((_, i) => i % 2 === 0);
  };
  /* Polinomio característico det(sI − A) por Faddeev–LeVerrier */
  la.charpoly = function (A) {
    const n = A.length;
    let M = la.zeros(n, n);
    const c = new Array(n + 1).fill(0);
    c[0] = 1;
    for (let k = 1; k <= n; k++) {
      M = la.mul(A, M);
      for (let i = 0; i < n; i++) M[i][i] += c[k - 1];
      c[k] = -la.trace(la.mul(A, M)) / k;
    }
    return c;
  };
  la.eig = (A) => poly.roots(la.charpoly(A));
  la.kron = function (A, B) {
    const ra = A.length, ca = A[0].length, rb = B.length, cb = B[0].length, K = la.zeros(ra * rb, ca * cb);
    for (let i = 0; i < ra; i++) for (let j = 0; j < ca; j++) for (let k = 0; k < rb; k++) for (let l = 0; l < cb; l++) K[i * rb + k][j * cb + l] = A[i][j] * B[k][l];
    return K;
  };
  const vecM = (X) => { const v = []; for (let j = 0; j < X[0].length; j++) for (let i = 0; i < X.length; i++) v.push(X[i][j]); return v; };
  const unvec = (v, r, c) => { const X = la.zeros(r, c); for (let j = 0; j < c; j++) for (let i = 0; i < r; i++) X[i][j] = v[j * r + i]; return X; };
  /* A X + X Aᵀ + Q = 0 */
  la.lyap = function (A, Q) {
    const n = A.length, I = la.eye(n);
    const K = la.add(la.kron(I, A), la.kron(A, I));
    return unvec(la.solve(K, vecM(Q).map((v) => -v)), n, n);
  };
  /* X = A X Aᵀ + Q */
  la.dlyap = function (A, Q) {
    const n = A.length, K = la.sub(la.eye(n * n), la.kron(A, A));
    return unvec(la.solve(K, vecM(Q)), n, n);
  };
  const sym = (X) => X.map((r, i) => r.map((v, j) => 0.5 * (v + X[j][i])));
  /* Ecuación algebraica de Riccati continua  AᵀP + PA − P B R⁻¹ Bᵀ P + Q = 0 (función signo de matriz + refinado de Newton) */
  la.care = function (A, B, Q, R) {
    const n = A.length, G = la.mul(la.mul(B, la.inv(R)), la.T(B));
    const H = la.vcat(la.hcat(A, la.scale(G, -1)), la.hcat(la.scale(Q, -1), la.scale(la.T(A), -1)));
    let Z = H;
    for (let it = 0; it < 100; it++) {
      const Zi = la.inv(Z), c = Math.pow(Math.abs(la.det(Z)), -1 / (2 * n)) || 1;
      const Zn = la.scale(la.add(la.scale(Z, c), la.scale(Zi, 1 / c)), 0.5);
      const d = la.normF(la.sub(Zn, Z)) / la.normF(Zn);
      Z = Zn;
      if (d < 1e-14) break;
    }
    const I = la.eye(n), S11 = Z.slice(0, n).map((r) => r.slice(0, n)), S12 = Z.slice(0, n).map((r) => r.slice(n)), S21 = Z.slice(n).map((r) => r.slice(0, n)), S22 = Z.slice(n).map((r) => r.slice(n));
    const M = la.vcat(S12, la.add(S22, I)), Rh = la.scale(la.vcat(la.add(S11, I), S21), -1);
    const MT = la.T(M);
    let P = sym(la.solve(la.mul(MT, M), la.mul(MT, Rh)));
    for (let it = 0; it < 6; it++) {
      const Ac = la.sub(A, la.mul(G, P));
      const Res = la.add(la.add(la.mul(la.T(A), P), la.mul(P, A)), la.sub(Q, la.mul(la.mul(P, G), P)));
      if (la.normF(Res) < 1e-15 * (1 + la.normF(P))) break;
      const dP = la.lyap(la.T(Ac), Res);
      P = sym(la.add(P, dP));
    }
    return P;
  };
  /* Riccati discreta por el algoritmo de duplicación: P = Q + AᵀPA − AᵀPB(R + BᵀPB)⁻¹BᵀPA */
  la.dare = function (A, B, Q, R) {
    const n = A.length;
    let Ak = la.copy(A), Gk = la.mul(la.mul(B, la.inv(R)), la.T(B)), Hk = la.copy(Q);
    for (let it = 0; it < 80; it++) {
      const W = la.add(la.eye(n), la.mul(Gk, Hk)), Wi = la.inv(W);
      const AW = la.mul(Ak, Wi);
      const Hn = la.add(Hk, la.mul(la.mul(la.T(Ak), Hk), la.mul(Wi, Ak)));
      const Gn = sym(la.add(Gk, la.mul(la.mul(AW, Gk), la.T(Ak))));
      const An = la.mul(AW, Ak);
      const d = la.normF(la.sub(Hn, Hk));
      Ak = An; Gk = Gn; Hk = sym(Hn);
      if (d < 1e-15 * (1 + la.normF(Hk))) break;
    }
    return Hk;
  };
  /* Maximiza (un autovalor real dominante) por potencias: para pruebas rápidas de matrices simétricas */
  la.sym = sym;
  if (typeof module !== 'undefined' && module.exports) module.exports = EM;
})();
