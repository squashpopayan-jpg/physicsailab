/* ===================================================================
   31-ct.js — Funciones de transferencia (EM.ct): álgebra de bloques, respuesta en frecuencia,
   márgenes, Routh–Hurwitz, lugar de las raíces, Nyquist, sistemas de segundo orden.
   Sin DOM. Se valida con tests/validar.js contra python-control, NumPy, SciPy y los textos clásicos.
   G = {num, den, delay}: polinomios en s (potencia mayor primero), retardo puro opcional (s).
   =================================================================== */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EM = (root.EM = root.EM || {});
  if (typeof require !== 'undefined' && !EM.poly) require('./30-cx.js');
  const { cx, poly, la } = EM;
  const ct = (EM.ct = {});
  const PI = Math.PI, D2R = PI / 180, R2D = 180 / PI;

  /* ---------- Construcción y álgebra de bloques ---------- */
  ct.tf = function (num, den, delay = 0) {
    const n = poly.trim(num.slice(), 1e-15), d = poly.trim(den.slice(), 1e-15);
    return { num: n, den: d, delay };
  };
  ct.zpk = function (zs, ps, k = 1, delay = 0) {
    return ct.tf(poly.scale(poly.fromRoots(zs), k), poly.fromRoots(ps), delay);
  };
  ct.series = (G, H) => ct.tf(poly.mul(G.num, H.num), poly.mul(G.den, H.den), (G.delay || 0) + (H.delay || 0));
  ct.parallel = (G, H) => ct.tf(poly.add(poly.mul(G.num, H.den), poly.mul(H.num, G.den)), poly.mul(G.den, H.den));
  ct.neg = (G) => ct.tf(poly.scale(G.num, -1), G.den, G.delay);
  /* Lazo cerrado T = G/(1 + G H) con realimentación negativa (sign = −1) o positiva (+1) */
  ct.feedback = function (G, H, sign = -1) {
    H = H || ct.tf([1], [1]);
    if (G.delay || H.delay) throw new Error('feedback: aproxime el retardo con Padé antes');
    const num = poly.mul(G.num, H.den), den = poly.add(poly.mul(G.den, H.den), poly.scale(poly.mul(G.num, H.num), -sign));
    return ct.tf(num, den);
  };
  /* Función de lazo L = C·G; sensibilidad S = 1/(1+L), complementaria T = L/(1+L), control U = C/(1+L) */
  ct.sens = (L) => ct.tf(L.den, poly.add(L.den, L.num));
  ct.comp = (L) => ct.tf(L.num, poly.add(L.den, L.num));
  ct.poles = (G) => poly.roots(G.den);
  ct.zeros = (G) => (G.num.length > 1 ? poly.roots(G.num) : []);
  ct.dcgain = function (G) {
    const n = G.num.length, d = G.den.length;
    let kn = n - 1, kd = d - 1, a = 0, b = 0;
    for (let i = n - 1; i >= 0; i--) if (G.num[i] !== 0) { a = G.num[i]; kn = n - 1 - i; break; }
    for (let i = d - 1; i >= 0; i--) if (G.den[i] !== 0) { b = G.den[i]; kd = d - 1 - i; break; }
    if (kd > kn) return Infinity * Math.sign(a / b);
    if (kd < kn) return 0;
    return a / b;
  };
  /* Aproximación de Padé de orden n del retardo e^{−θs} */
  ct.pade = function (theta, n = 2) {
    let c = [1];
    const num = [1], den = [1];
    const coef = [1];
    for (let k = 1; k <= n; k++) coef.push((coef[k - 1] * (n - k + 1)) / (k * (2 * n - k + 1)));
    const N = [], Dn = [];
    for (let k = 0; k <= n; k++) { N.push(coef[k] * Math.pow(-theta, k)); Dn.push(coef[k] * Math.pow(theta, k)); }
    return ct.tf(N.reverse(), Dn.reverse());
  };

  /* ---------- Evaluación en el plano s ---------- */
  ct.eval = function (G, s) {
    const n = poly.valC(G.num, s), d = poly.valC(G.den, s);
    let r = cx.div(n, d);
    if (G.delay) r = cx.mul(r, cx.exp([-s[0] * G.delay, -s[1] * G.delay]));
    return r;
  };
  ct.fr = (G, w) => ct.eval(G, [0, w]);
  ct.mag = (G, w) => cx.abs(ct.fr(G, w));
  ct.db = (x) => 20 * Math.log10(x);
  /* Fase continua (sin saltos de 360°) a partir de los factores: arg K + Σ arg(jω − z) − Σ arg(jω − p) */
  ct.phaseFn = function (G) {
    const zs = ct.zeros(G), ps = ct.poles(G);
    const K = G.num[0] / G.den[0], th = G.delay || 0;
    const f = (w, r) => {
      let a = Math.atan2(w - r[1], -r[0]);
      if (r[0] > 1e-12) { if (a < 0) a += 2 * PI; if (Math.abs(r[1]) > 1e-12) a -= PI; }
      return a;
    };
    return (w) => {
      let ph = K < 0 ? -PI : 0;
      for (const z of zs) ph += f(w, z);
      for (const p of ps) ph -= f(w, p);
      return (ph - w * th) * R2D;
    };
  };
  ct.bode = function (G, ws) {
    const phf = ct.phaseFn(G);
    const mag = ws.map((w) => ct.mag(G, w));
    return { w: ws, mag, db: mag.map(ct.db), ph: ws.map(phf) };
  };
  ct.logspace = (a, b, n) => Array.from({ length: n }, (_, i) => Math.pow(10, a + ((b - a) * i) / (n - 1)));

  /* Gamas de frecuencia razonables según raíces y ganancia */
  ct.freqRange = function (G) {
    const rs = ct.poles(G).concat(ct.zeros(G)).map((r) => cx.abs(r)).filter((x) => x > 1e-9);
    if (!rs.length) return [0.01, 100];
    return [Math.min(...rs) / 100, Math.max(...rs) * 100];
  };

  /* ---------- Márgenes de estabilidad ---------- */
  function findCrossings(f, ws) {
    const out = [];
    let fp = f(ws[0]);
    for (let i = 1; i < ws.length; i++) {
      const fc = f(ws[i]);
      if (fp === 0 || fp * fc < 0) {
        let a = ws[i - 1], b = ws[i], fa = fp;
        for (let k = 0; k < 100; k++) {
          const m = Math.sqrt(a * b), fm = f(m);
          if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
          if (b / a - 1 < 1e-15) break;
        }
        out.push(Math.sqrt(a * b));
      }
      fp = fc;
    }
    return out;
  }
  /* Márgenes de L(s): gm (lineal), pm (grados), wpc, wgc; el cruce más cercano al punto crítico */
  ct.margins = function (L, range) {
    const [a, b] = range || ct.freqRange(L);
    const ws = ct.logspace(Math.log10(a), Math.log10(b), 6000);
    const phf = ct.phaseFn(L);
    const gc = findCrossings((w) => Math.log(ct.mag(L, w)), ws);
    const pc = findCrossings((w) => ct.fr(L, w)[1], ws).filter((w) => ct.fr(L, w)[0] < 0);
    let pm = Infinity, wgc = NaN;
    for (const w of gc) {
      const ph = phf(w), m = ((((ph % 360) + 360) % 360) - 180);
      if (Math.abs(m) < Math.abs(pm) || !isFinite(pm)) { pm = m; wgc = w; }
    }
    let gm = Infinity, wpc = NaN;
    for (const w of pc) {
      const g = 1 / ct.mag(L, w);
      if (!isFinite(gm) || Math.abs(Math.log(g)) < Math.abs(Math.log(gm))) { gm = g; wpc = w; }
    }
    return { gm, gmdb: isFinite(gm) ? ct.db(gm) : Infinity, pm, wgc, wpc, allGc: gc, allPc: pc };
  };
  /* Máximo de |f(ω)| sobre un intervalo logarítmico (afinado con sección áurea) */
  ct.peak = function (f, a, b, n = 4000) {
    const ws = ct.logspace(Math.log10(a), Math.log10(b), n);
    let im = 0, vm = -Infinity;
    ws.forEach((w, i) => { const v = f(w); if (v > vm) { vm = v; im = i; } });
    let lo = ws[Math.max(0, im - 1)], hi = ws[Math.min(n - 1, im + 1)];
    const gr = (Math.sqrt(5) - 1) / 2;
    for (let k = 0; k < 80; k++) {
      const c = Math.exp(Math.log(hi) - gr * (Math.log(hi) - Math.log(lo))), d = Math.exp(Math.log(lo) + gr * (Math.log(hi) - Math.log(lo)));
      if (f(c) > f(d)) hi = d; else lo = c;
    }
    const w = Math.sqrt(lo * hi);
    return { w, v: Math.max(f(w), vm) };
  };
  /* Ancho de banda: primera frecuencia en que |T| cae a 1/√2 de su valor a baja frecuencia */
  ct.bandwidth = function (T, range) {
    const [a, b] = range || ct.freqRange(T);
    const dc = ct.dcgain(T), g0 = isFinite(dc) && dc !== 0 ? Math.abs(dc) : ct.mag(T, a), tgt = g0 / Math.SQRT2;
    const c = findCrossings((w) => ct.mag(T, w) - tgt, ct.logspace(Math.log10(a), Math.log10(b), 4000));
    return c.length ? c[0] : NaN;
  };

  /* ---------- Routh–Hurwitz ---------- */
  ct.routh = function (den0) {
    const den = poly.trim(den0.slice(), 1e-15), n = den.length - 1;
    const rows = [];
    let r1 = [], r2 = [];
    den.forEach((c, i) => (i % 2 === 0 ? r1 : r2).push(c));
    while (r2.length < r1.length) r2.push(0);
    rows.push(r1, r2);
    let special = [];
    const width = r1.length;
    for (let i = 2; i <= n; i++) {
      const a = rows[i - 2], b = rows[i - 1];
      let row = [];
      const allZero = b.every((v) => Math.abs(v) < 1e-12);
      if (allZero) {
        /* fila de ceros: polinomio auxiliar de la fila anterior */
        const ord = n - (i - 2);
        const aux = a.map((c, k) => ({ c, p: ord - 2 * k })).filter((t) => t.p >= 0);
        special.push({ row: i, aux: aux.map((t) => t.c), order: ord });
        const nb = aux.map((t) => t.c * t.p);
        row = nb.slice(0, width);
        rows[i - 1] = row.slice();
        while (rows[i - 1].length < width) rows[i - 1].push(0);
        const b2 = rows[i - 1];
        row = [];
        for (let k = 0; k < width - 1; k++) {
          const c = (b2[0] * (a[k + 1] || 0) - a[0] * (b2[k + 1] || 0)) / b2[0];
          row.push(c);
        }
      } else {
        let b0 = b[0];
        if (Math.abs(b0) < 1e-12) { b0 = 1e-9; rows[i - 1][0] = b0; special.push({ row: i - 1, epsilon: true }); }
        for (let k = 0; k < width - 1; k++) row.push((b0 * (a[k + 1] || 0) - a[0] * (b[k + 1] || 0)) / b0);
      }
      while (row.length < width) row.push(0);
      rows.push(row);
    }
    const first = rows.map((r) => r[0]);
    let changes = 0;
    for (let i = 1; i < first.length; i++) if (first[i] * first[i - 1] < 0) changes++;
    const zeroRow = special.some((s) => s.aux);
    return { table: rows.slice(0, n + 1), first, changes, special, imag: zeroRow, stable: changes === 0 && !zeroRow && first.every((v) => v > 0 || first.every((q) => q < 0)) };
  };
  /* Rango de K (K > 0) para el cual 1 + K·N/D es estable: por barrido y bisección */
  ct.kcrit = function (G, Kmax = 1e6) {
    const stableAt = (K) => poly.roots(poly.add(G.den, poly.scale(G.num, K))).every((r) => r[0] < -1e-9);
    const Ks = ct.logspace(-6, Math.log10(Kmax), 3000);
    const out = [];
    let prev = stableAt(Ks[0]);
    for (let i = 1; i < Ks.length; i++) {
      const cur = stableAt(Ks[i]);
      if (cur !== prev) {
        let a = Ks[i - 1], b = Ks[i];
        for (let k = 0; k < 100; k++) { const m = 0.5 * (a + b); if (stableAt(m) === prev) a = m; else b = m; }
        const K = 0.5 * (a + b), rs = poly.roots(poly.add(G.den, poly.scale(G.num, K)));
        const wi = Math.max(...rs.map((r) => Math.abs(r[1]) * (Math.abs(r[0]) < 1e-5 * (1 + Math.abs(r[1])) ? 1 : 0)), 0);
        out.push({ K, w: wi, toUnstable: prev });
      }
      prev = cur;
    }
    return out;
  };

  /* ---------- Lugar de las raíces ---------- */
  function matchRoots(prev, cur) {
    const n = prev.length, pairs = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pairs.push([Math.hypot(prev[i][0] - cur[j][0], prev[i][1] - cur[j][1]), i, j]);
    pairs.sort((u, v) => u[0] - v[0]);
    const ui = new Set(), uj = new Set(), out = new Array(n);
    for (const [, i, j] of pairs) if (!ui.has(i) && !uj.has(j)) { ui.add(i); uj.add(j); out[i] = cur[j]; }
    return out;
  }
  /* Ramas del lugar de las raíces 1 + K N(s)/D(s) = 0 para K ∈ [0, Kmax] con paso adaptativo.
     Devuelve {K:[...], br:[rama][k] = [re, im]} */
  ct.rlocus = function (G, o = {}) {
    const { num, den } = G, n = poly.trim(den).length - 1;
    const rootsAt = (K) => poly.roots(poly.add(den, poly.scale(num, K)));
    let scale = Math.max(...ct.poles(G).concat(ct.zeros(G)).map((r) => cx.abs(r)), 1);
    const maxStep = (o.maxStep || 0.012) * scale * (o.extent || 3);
    const Kmax = o.Kmax || 1e3;
    let K = 0, dK = (o.K0 || 1e-4) * (den[0] / (num[0] || 1)) * 0 + 1e-6;
    let cur = rootsAt(0);
    const Ks = [0], br = cur.map((r) => [r]);
    let guard = 0;
    while (K < Kmax && guard++ < 40000) {
      let Kn = K + dK, rn = matchRoots(cur, rootsAt(Kn));
      const mv = Math.max(...rn.map((r, i) => Math.hypot(r[0] - cur[i][0], r[1] - cur[i][1])));
      if (mv > maxStep && dK > 1e-14) { dK *= 0.5; continue; }
      K = Kn; cur = rn;
      Ks.push(K);
      cur.forEach((r, i) => br[i].push(r));
      if (mv < maxStep * 0.4) dK *= 1.6;
      if (Math.max(...cur.map((r) => cx.abs(r))) > 200 * scale && K > 0) break;
    }
    return { K: Ks, br, n };
  };
  ct.asymptotes = function (G) {
    const ps = ct.poles(G), zs = ct.zeros(G), nn = ps.length - zs.length;
    if (nn <= 0) return { angles: [], centroid: 0, count: 0 };
    const sp = ps.reduce((s, r) => s + r[0], 0), sz = zs.reduce((s, r) => s + r[0], 0);
    const angles = Array.from({ length: nn }, (_, k) => ((2 * k + 1) * 180) / nn);
    return { angles, centroid: (sp - sz) / nn, count: nn };
  };
  /* Puntos de ruptura/ingreso: raíces reales de N'D − ND' = 0 con K = −D/N > 0 */
  ct.breakaway = function (G) {
    const p = poly.sub(poly.mul(poly.der(G.num), G.den), poly.mul(G.num, poly.der(G.den)));
    return poly.roots(p).filter((r) => Math.abs(r[1]) < 1e-7).map((r) => {
      const s = r[0], K = -poly.val(G.den, s) / poly.val(G.num, s);
      return { s, K };
    }).filter((q) => isFinite(q.K) && q.K > 1e-9);
  };
  /* Ángulo de salida de un polo complejo p (grados) */
  ct.departure = function (G, pk) {
    const ps = ct.poles(G), zs = ct.zeros(G), p = ps[pk];
    let a = 180;
    for (const z of zs) a += Math.atan2(p[1] - z[1], p[0] - z[0]) * R2D;
    ps.forEach((q, j) => { if (j !== pk) a -= Math.atan2(p[1] - q[1], p[0] - q[0]) * R2D; });
    return ((a + 180) % 360 + 360) % 360 - 180;
  };

  /* ---------- Nyquist ---------- */
  function axisSamples(a, b, n) {
    const g = (x) => (Math.pow(10, 6 * x) - 1) / (Math.pow(10, 6) - 1), out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = t <= 0.5 ? 0.5 * g(2 * t) : 1 - 0.5 * g(2 - 2 * t);
      out.push(a + (b - a) * u);
    }
    return out;
  }
  /* Contorno de Nyquist completo (−j∞ → +j∞) con sangrías en los polos del eje imaginario.
     Se construye el semieje positivo y se refleja (conjugado) para el negativo. */
  ct.contour = function (G, Omega) {
    const ps = ct.poles(G);
    const sc = Math.max(...ps.concat(ct.zeros(G)).map((r) => cx.abs(r)), 1);
    Omega = Omega || 1e4 * sc;
    const cs = Array.from(new Set(ps.filter((p) => Math.abs(p[0]) < 1e-7 * (1 + Math.abs(p[1])) && p[1] >= -1e-9).map((p) => +Math.max(0, p[1]).toPrecision(10)))).sort((a, b) => a - b);
    const del = 1e-5 * sc;
    const pos = [];
    let cursor = 0, origin = false;
    if (cs.length && cs[0] === 0) { origin = true; cursor = del; cs.shift(); }
    for (const b of cs) {
      const stop = b - del;
      if (stop > cursor) axisSamples(cursor, stop, 500).forEach((w) => pos.push([0, w]));
      for (let k = 0; k <= 80; k++) { const th = -PI / 2 + (PI * k) / 80; pos.push([del * Math.cos(th), b + del * Math.sin(th)]); }
      cursor = b + del;
    }
    axisSamples(cursor, Omega, 500).forEach((w) => pos.push([0, w]));
    const neg = pos.slice().reverse().map((p) => [p[0], -p[1]]);
    const mid = [];
    if (origin) for (let k = 0; k <= 80; k++) { const th = -PI / 2 + (PI * k) / 80; mid.push([del * Math.cos(th), del * Math.sin(th)]); }
    return neg.concat(mid, pos);
  };
  /* Número de encierros horarios N del punto −1, polos inestables P y ceros inestables Z = P + N de 1 + L */
  ct.nyquistCount = function (L) {
    const pts = ct.contour(L);
    let tot = 0, prev = null;
    let minF = Infinity;
    for (const s of pts) {
      const F = cx.add([1, 0], ct.eval(L, s));
      minF = Math.min(minF, cx.abs(F));
      if (prev) tot += cx.arg(cx.div(F, prev));
      prev = F;
    }
    const P = ct.poles(L).filter((p) => p[0] > 1e-7).length;
    if (minF < 1e-6) return { N: NaN, P, Z: NaN, arg: NaN, marginal: true };
    const N = Math.round(-tot / (2 * PI)) + 0;
    return { N, P, Z: P + N, arg: tot, marginal: false };
  };
  /* Curva de Nyquist para ω > 0 */
  ct.nyquist = function (L, ws) {
    return ws.map((w) => ct.fr(L, w));
  };

  /* ---------- Sistemas de segundo orden ---------- */
  const so = (ct.so = {});
  so.overshoot = (z) => (z >= 1 ? 0 : Math.exp((-PI * z) / Math.sqrt(1 - z * z)));
  so.zetaFromMp = function (Mp) { const l = Math.log(Mp); return -l / Math.sqrt(PI * PI + l * l); };
  so.peakTime = (z, wn) => PI / (wn * Math.sqrt(1 - z * z));
  so.ts2 = (z, wn) => 4 / (z * wn);
  so.ts5 = (z, wn) => 3 / (z * wn);
  so.resPeak = (z) => (z < Math.SQRT1_2 ? 1 / (2 * z * Math.sqrt(1 - z * z)) : 1);
  so.resFreq = (z, wn) => (z < Math.SQRT1_2 ? wn * Math.sqrt(1 - 2 * z * z) : 0);
  so.bandwidth = (z, wn) => wn * Math.sqrt(1 - 2 * z * z + Math.sqrt(4 * Math.pow(z, 4) - 4 * z * z + 2));
  /* Margen de fase exacto de L = ωn²/(s(s + 2ζωn)) */
  so.pm = (z) => Math.atan((2 * z) / Math.sqrt(Math.sqrt(1 + 4 * Math.pow(z, 4)) - 2 * z * z))* R2D;
  so.wgc = (z, wn) => wn * Math.sqrt(Math.sqrt(1 + 4 * Math.pow(z, 4)) - 2 * z * z);
  so.step = function (z, wn, t) {
    if (t <= 0) return 0;
    if (z < 1) {
      const wd = wn * Math.sqrt(1 - z * z);
      return 1 - (Math.exp(-z * wn * t) / Math.sqrt(1 - z * z)) * Math.sin(wd * t + Math.acos(z));
    }
    if (Math.abs(z - 1) < 1e-9) return 1 - (1 + wn * t) * Math.exp(-wn * t);
    const s = Math.sqrt(z * z - 1), p1 = wn * (z - s), p2 = wn * (z + s);
    return 1 - (p2 * Math.exp(-p1 * t) - p1 * Math.exp(-p2 * t)) / (p2 - p1);
  };

  /* ---------- Índices temporales ---------- */
  ct.stepInfo = function (t, y, yf) {
    const n = t.length, yss = yf === undefined ? y[n - 1] : yf;
    let ip = 0;
    for (let i = 1; i < n; i++) if (y[i] > y[ip]) ip = i;
    const peak = y[ip], os = yss !== 0 ? Math.max(0, (peak - yss) / Math.abs(yss)) * 100 : 0;
    const cross = (lv) => {
      for (let i = 1; i < n; i++) if ((y[i - 1] - lv) * (y[i] - lv) <= 0 && y[i] !== y[i - 1]) return t[i - 1] + ((lv - y[i - 1]) / (y[i] - y[i - 1])) * (t[i] - t[i - 1]);
      return NaN;
    };
    const t10 = cross(0.1 * yss), t90 = cross(0.9 * yss);
    let ts = 0;
    for (let i = n - 1; i >= 0; i--) if (Math.abs(y[i] - yss) > 0.02 * Math.abs(yss)) { ts = i + 1 < n ? t[i] + ((Math.abs(y[i] - yss) - 0.02 * Math.abs(yss)) / (Math.abs(y[i] - yss) - Math.abs(y[i + 1] - yss))) * (t[i + 1] - t[i]) : NaN; break; }
    return { yss, peak, tp: t[ip], overshoot: os, rise: t90 - t10, settling: ts, t10, t90 };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EM;
})();
