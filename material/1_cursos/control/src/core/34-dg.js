/* ===================================================================
   34-dg.js — Control digital (EM.dg): transformada z, discretización de funciones de transferencia,
   criterio de Jury, ecuaciones en diferencias, mapeos s↔z. Sin DOM; validado en Node.
   Gz = {num, den, T}: polinomios en z (potencia mayor primero).
   =================================================================== */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EM = (root.EM = root.EM || {});
  if (typeof require !== 'undefined' && !EM.ss) require('./32-ss.js');
  const { la, poly, ct, ss, cx } = EM;
  const dg = (EM.dg = {});
  const PI = Math.PI;

  dg.tf = (num, den, T) => ({ num: poly.trim(num.slice(), 1e-15), den: poly.trim(den.slice(), 1e-15), T });
  dg.eval = (G, z) => cx.div(poly.valC(G.num, z), poly.valC(G.den, z));
  dg.fr = (G, w) => dg.eval(G, [Math.cos(w * G.T), Math.sin(w * G.T)]);
  dg.poles = (G) => poly.roots(G.den);
  dg.zeros = (G) => (G.num.length > 1 ? poly.roots(G.num) : []);
  dg.stable = (den) => poly.roots(den).every((r) => cx.abs(r) < 1 - 1e-12);
  dg.dcgain = (G) => poly.val(G.num, 1) / poly.val(G.den, 1);
  /* Discretiza G(s) (sin retardo) con 'zoh', 'tustin' o 'euler' */
  dg.c2d = function (G, T, method = 'zoh') {
    const S = ss.c2d(ss.tf2ss(G), T, method), Gz = ss.ss2tf(S);
    return dg.tf(Gz.num, Gz.den, T);
  };
  /* Tustin por sustitución directa s = (2/T)(z−1)/(z+1) */
  dg.tustin = function (G, T) {
    const n = Math.max(G.num.length, G.den.length) - 1, a = 2 / T;
    const sub = (p) => {
      const m = p.length - 1;
      let out = [0];
      for (let k = 0; k <= m; k++) {
        const c = p[m - k];                 // coeficiente de s^k
        const term = poly.scale(poly.mul(poly.pow([1, -1], k), poly.pow([1, 1], n - k)), c * Math.pow(a, k));
        out = poly.add(out, term);
      }
      return out;
    };
    return dg.tf(sub(G.num), sub(G.den), T);
  };
  /* Discretización por sustitución racional s = (a z + b)/(c z + d): 'forward' (Euler adelante), 'backward' (Euler atrás), 'tustin' */
  dg.subst = function (G, T, method) {
    const M = { forward: [1, -1, 0, T], backward: [1, -1, T, 0], tustin: [2, -2, T, T] }[method];
    if (!M) throw new Error('dg.subst: método desconocido');
    const [a, b, c, d] = M, m = Math.max(G.num.length, G.den.length) - 1;
    const sub = (p) => {
      const deg = p.length - 1;
      let out = [0];
      for (let k = 0; k <= deg; k++) out = poly.add(out, poly.scale(poly.mul(poly.pow([a, b], k), poly.pow([c, d], m - k)), p[deg - k]));
      return out;
    };
    return dg.tf(sub(G.num), sub(G.den), T);
  };
  /* Filtro de la ecuación en diferencias y[k] = (Σ b_i u[k−i] − Σ_{j≥1} a_j y[k−j]) / a_0 */
  dg.filter = function (G, u, x0) {
    const n = G.den.length - 1, b = new Array(n + 1 - G.num.length).fill(0).concat(G.num), a = G.den;
    const y = [];
    for (let k = 0; k < u.length; k++) {
      let s = 0;
      for (let i = 0; i <= n; i++) if (k - i >= 0) s += b[i] * u[k - i];
      for (let j = 1; j <= n; j++) if (k - j >= 0) s -= a[j] * y[k - j];
      y.push(s / a[0]);
    }
    return y;
  };
  dg.step = (G, N) => dg.filter(G, new Array(N).fill(1));
  /* Criterio de Jury: devuelve {stable, table} para a_n z^n + … + a_0 (a_n > 0) */
  dg.jury = function (den0) {
    let a = den0.slice();
    if (a[0] < 0) a = a.map((c) => -c);
    const n = a.length - 1;
    let r = a.slice().reverse();                 // a_0 … a_n
    const cond = [], rows = [];
    const Pz1 = poly.val(a, 1), Pm1 = poly.val(a, -1);
    cond.push({ txt: 'P(1) > 0', ok: Pz1 > 0, val: Pz1 });
    cond.push({ txt: '(−1)ⁿ P(−1) > 0', ok: (n % 2 ? -Pm1 : Pm1) > 0, val: n % 2 ? -Pm1 : Pm1 });
    cond.push({ txt: '|a₀| < aₙ', ok: Math.abs(r[0]) < r[n], val: r[n] - Math.abs(r[0]) });
    for (let k = 1; k <= n - 2; k++) {
      const m = r.length - 1, next = [];
      for (let i = 0; i < m; i++) next.push(r[0] * r[i] - r[m] * r[m - i]);
      rows.push(next);
      cond.push({ txt: '|fila ' + k + ' primer| > |último|', ok: Math.abs(next[0]) > Math.abs(next[m - 1]), val: Math.abs(next[0]) - Math.abs(next[m - 1]) });
      r = next;
    }
    return { stable: cond.every((c) => c.ok), cond, rows };
  };
  /* Mapeos */
  dg.sToZ = (s, T) => cx.exp([s[0] * T, s[1] * T]);
  dg.zToS = (z, T) => { const l = [Math.log(cx.abs(z)), cx.arg(z)]; return [l[0] / T, l[1] / T]; };
  /* Polo de z con (ζ, ωn) para periodo T */
  dg.poleZW = (zeta, wn, T) => {
    const sg = zeta * wn, wd = wn * Math.sqrt(Math.max(0, 1 - zeta * zeta));
    return [Math.exp(-sg * T) * Math.cos(wd * T), Math.exp(-sg * T) * Math.sin(wd * T)];
  };
  /* Frecuencia aparente de una sinusoide de frecuencia w muestreada a 1/T (aliasing) */
  dg.alias = function (w, T) {
    const ws = (2 * PI) / T;
    let a = ((w % ws) + ws) % ws;
    if (a > ws / 2) a -= ws;
    return a;
  };
  /* Regulador de tiempo mínimo (deadbeat) por realimentación de estados para (Ad, Bd): todos los polos en z = 0 */
  dg.deadbeat = function (Ad, Bd) {
    const n = Ad.length;
    return ss.acker(Ad, Bd, new Array(n).fill(0).map(() => [0, 0]));
  };
  /* PID digital en forma de velocidad: Δu = Kp(Δe) + Ki T e + (Kd/T)(Δ²e) */
  dg.pidVel = function (Kp, Ti, Td, T) {
    const q0 = Kp * (1 + T / Ti + Td / T), q1 = -Kp * (1 + (2 * Td) / T), q2 = (Kp * Td) / T;
    return dg.tf([q0, q1, q2], [1, -1, 0], T);
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EM;
})();
