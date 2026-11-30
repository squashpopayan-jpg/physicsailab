/* ===================================================================
   30-trans.js — Biblioteca de transductores (sin DOM; se prueba en Node)
   Unidades SI. Temperaturas en °C salvo que el nombre diga "K".
   =================================================================== */
(function () {
  'use strict';
  const EM = typeof window !== 'undefined' ? window.EM : (module.exports = {});
  const T = (EM.tr = {});
  const PI = Math.PI, sqrt = Math.sqrt, exp = Math.exp, ln = Math.log, abs = Math.abs;
  const K = (T.K = {
    g: 9.80665, kB: 1.380649e-23, q: 1.602176634e-19, h: 6.62607015e-34, c: 299792458,
    eps0: 8.8541878128e-12, mu0: 1.25663706212e-6, R: 8.314462618, F: 96485.33212, T0: 273.15
  });

  /* ---------- Matemática ---------- */
  T.polyval = (c, x) => { let s = 0; for (let i = c.length - 1; i >= 0; i--) s = s * x + c[i]; return s; };
  T.bisect = (f, a, b, it = 100) => {
    let fa = f(a);
    for (let i = 0; i < it; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
    return (a + b) / 2;
  };
  T.solve = (A, b) => {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (abs(M[r][c]) > abs(M[p][c])) p = r;
      if (!(abs(M[p][c]) > 0)) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    const x = new Array(n);
    for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let k = i + 1; k < n; k++) s -= M[i][k] * x[k]; x[i] = s / M[i][i]; }
    return x;
  };
  /* Generador determinista (mulberry32) y normal por Box-Muller */
  T.rng = (seed = 1) => {
    let a = seed >>> 0;
    const u = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    u.n = () => sqrt(-2 * ln(u() || 1e-12)) * Math.cos(2 * PI * u());
    return u;
  };
  T.mean = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  T.std = (x) => { const m = T.mean(x); return sqrt(x.reduce((s, v) => s + (v - m) * (v - m), 0) / (x.length - 1)); };
  /* Complejos [re, im] */
  const cx = (T.cx = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1]],
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
    abs: (a) => Math.hypot(a[0], a[1]),
    arg: (a) => Math.atan2(a[1], a[0])
  });

  /* ---------- Características estáticas ---------- */
  T.linfit = (x, y) => {
    const n = x.length, mx = T.mean(x), my = T.mean(y);
    let sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; sxy += (x[i] - mx) * (y[i] - my); }
    const b = sxy / sxx, a = my - b * mx;
    let ss = 0;
    for (let i = 0; i < n; i++) ss += (y[i] - a - b * x[i]) ** 2;
    const s = n > 2 ? sqrt(ss / (n - 2)) : 0;
    return { a, b, s, ua: s * sqrt(1 / n + (mx * mx) / sxx), ub: s / sqrt(sxx), mx, sxx, n };
  };
  /* Recta de referencia y no linealidad máxima en % del intervalo de salida */
  T.linearity = (x, y, method) => {
    const n = x.length - 1;
    let a, b;
    if (method === 'terminal') { b = (y[n] - y[0]) / (x[n] - x[0]); a = y[0] - b * x[0]; }
    else if (method === 'zero') { /* por el punto inicial, pendiente de mínimos cuadrados */
      let sx = 0, sy = 0;
      for (let i = 0; i <= n; i++) { const dx = x[i] - x[0]; sx += dx * dx; sy += dx * (y[i] - y[0]); }
      b = sy / sx; a = y[0] - b * x[0];
    } else ({ a, b } = T.linfit(x, y));
    let max = 0, at = x[0];
    for (let i = 0; i <= n; i++) { const e = y[i] - (a + b * x[i]); if (abs(e) > abs(max)) { max = e; at = x[i]; } }
    return { a, b, max, at, pct: (100 * abs(max)) / (Math.max(...y) - Math.min(...y)) };
  };
  T.rss = (v) => sqrt(v.reduce((s, x) => s + x * x, 0));

  /* ---------- Dinámica ---------- */
  T.step1 = (t, tau) => (t < 0 ? 0 : 1 - exp(-t / tau));
  T.step2 = (t, wn, z) => {
    if (t < 0) return 0;
    if (abs(z - 1) < 1e-9) return 1 - exp(-wn * t) * (1 + wn * t);
    if (z < 1) { const wd = wn * sqrt(1 - z * z); return 1 - exp(-z * wn * t) * (Math.cos(wd * t) + (z / sqrt(1 - z * z)) * Math.sin(wd * t)); }
    const r = sqrt(z * z - 1), s1 = wn * (-z + r), s2 = wn * (-z - r);
    return 1 + (s2 * exp(s1 * t) - s1 * exp(s2 * t)) / (s1 - s2);
  };
  T.freq1 = (w, tau) => ({ mag: 1 / sqrt(1 + (w * tau) ** 2), ph: -Math.atan(w * tau) });
  T.freq2 = (w, wn, z) => {
    const r = w / wn, re = 1 - r * r, im = 2 * z * r;
    return { mag: 1 / Math.hypot(re, im), ph: -Math.atan2(im, re) };
  };
  T.overshoot = (z) => (z < 1 ? exp((-PI * z) / sqrt(1 - z * z)) : 0);
  /* Frecuencia relativa w/wn hasta la que |H| permanece dentro de 1 ± err */
  T.flatBand = (z, err) => {
    let r = 0;
    while (r < 5 && abs(T.freq2(r + 1e-3, 1, z).mag - 1) <= err) r += 1e-3;
    return r;
  };
  /* Un paso Runge-Kutta 4 para y' = f(t, y), y vector */
  T.rk4 = (f, t, y, dt) => {
    const ad = (a, k, s) => a.map((v, i) => v + s * k[i]);
    const k1 = f(t, y), k2 = f(t + dt / 2, ad(y, k1, dt / 2)), k3 = f(t + dt / 2, ad(y, k2, dt / 2)), k4 = f(t + dt, ad(y, k3, dt));
    return y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  };

  /* ---------- Incertidumbre (GUM) ---------- */
  T.gum = (f, x, u) => {
    const c = x.map((xi, i) => {
      const h = 1e-6 * (abs(xi) || 1), p = x.slice(), m = x.slice();
      p[i] += h; m[i] -= h;
      return (f(p) - f(m)) / (2 * h);
    });
    const contrib = c.map((ci, i) => abs(ci) * u[i]);
    return { y: f(x), c, contrib, uc: T.rss(contrib) };
  };
  /* dist[i]: 'n' normal (u = desviación típica) o 'r' rectangular con la misma desviación típica */
  T.monteCarlo = (f, x, u, dist, N = 20000, seed = 7) => {
    const r = T.rng(seed), ys = new Array(N);
    for (let k = 0; k < N; k++) ys[k] = f(x.map((xi, i) => xi + u[i] * (dist && dist[i] === 'r' ? sqrt(3) * (2 * r() - 1) : r.n())));
    const s = ys.slice().sort((a, b) => a - b);
    return { y: T.mean(ys), u: T.std(ys), lo: s[Math.floor(0.025 * N)], hi: s[Math.floor(0.975 * N)], ys };
  };
  /* Cuantil bilateral 95,45 % o p de la t de Student, por integración de la densidad */
  const lgam = (z) => {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = z, t = z + 5.5;
    t -= (z + 0.5) * ln(t);
    let s = 1.000000000190015;
    for (const v of c) s += v / ++y;
    return -t + ln((2.5066282746310005 * s) / z);
  };
  T.tQuantile = (nu, p = 0.95) => {
    const k = exp(lgam((nu + 1) / 2) - lgam(nu / 2)) / sqrt(nu * PI);
    /* sustitución t = √ν·tan θ: densidad acotada en [0, π/2) */
    const area = (t) => {
      const th = Math.atan(t / sqrt(nu)), n = 400, h = th / n;
      const f = (a) => k * sqrt(nu) * Math.cos(a) ** (nu - 1);
      let s = f(0) + f(th);
      for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(i * h);
      return (2 * s * h) / 3;
    };
    return T.bisect((t) => area(t) - p, 0, 1000, 60);
  };
  T.welch = (u, nu) => T.rss(u) ** 4 / u.reduce((s, ui, i) => s + (nu[i] === Infinity ? 0 : ui ** 4 / nu[i]), 0);

  /* ---------- Ruido ---------- */
  T.johnson = (R, TK, df) => sqrt(4 * K.kB * TK * R * df);
  T.shot = (I, df) => sqrt(2 * K.q * abs(I) * df);

  /* ---------- Dos puertos electromecánico (bobina móvil) ---------- */
  /* p: Re, Le, Bl, m, c (amortiguamiento), k */
  T.coilZ = (w, p) => {
    const Zm = [p.c, w * p.m - p.k / w];
    const mot = cx.div([p.Bl * p.Bl, 0], Zm);
    return { Ze: [p.Re, w * p.Le], Zm, mot, Z: cx.add([p.Re, w * p.Le], mot) };
  };

  /* ---------- Resistivos ---------- */
  /* x fracción del recorrido, r = R_pot / R_carga */
  T.pot = (x, r) => x / (1 + x * (1 - x) * r);
  T.gaugeFactor = (nu, piRho) => 1 + 2 * nu + piRho;
  /* Deformación superficial de una viga en voladizo a distancia x del empotramiento */
  T.cantStrain = (F, L, x, b, h, E) => (6 * F * (L - x)) / (E * b * h * h);
  /* Salida Vo/Vs de un puente: brazos R1 (sup. izq.), R2 (inf. izq.), R3 (sup. der.), R4 (inf. der.) */
  T.bridge = (R1, R2, R3, R4) => R2 / (R1 + R2) - R4 / (R3 + R4);
  /* d = ΔR/R de la galga activa. cfg: 'quarter' | 'half' | 'full' */
  T.bridgeCfg = (cfg, d, R = 1) => {
    if (cfg === 'quarter') return T.bridge(R, R * (1 + d), R, R);
    if (cfg === 'half') return T.bridge(R * (1 - d), R * (1 + d), R, R);
    return T.bridge(R * (1 - d), R * (1 + d), R * (1 + d), R * (1 - d));
  };

  /* ---------- RTD (IEC 60751) ---------- */
  const RA = 3.9083e-3, RB = -5.775e-7, RC = -4.183e-12;
  T.rtd = (t, R0 = 100) => R0 * (1 + RA * t + RB * t * t + (t < 0 ? RC * (t - 100) * t ** 3 : 0));
  T.rtdInv = (R, R0 = 100) => {
    if (R >= R0) return (-RA + sqrt(RA * RA - 4 * RB * (1 - R / R0))) / (2 * RB);
    return T.bisect((t) => T.rtd(t, R0) - R, -200, 0, 60);
  };
  /* Lectura de temperatura por 2 o 3 hilos con resistencia de cable rl por hilo (el 3 hilos, con desajuste dr) */
  T.rtdWires = (t, wires, rl, dr = 0) => T.rtdInv(T.rtd(t) + (wires === 2 ? 2 * rl : wires === 3 ? dr : 0));
  /* Autocalentamiento: corriente I, factor de disipación delta (W/K) */
  T.selfHeat = (Rof, t, I, delta) => { let th = t; for (let i = 0; i < 50; i++) th = t + (I * I * Rof(th)) / delta; return th - t; };

  /* ---------- Termistores NTC ---------- */
  T.ntc = (t, R25, B) => R25 * exp(B * (1 / (t + K.T0) - 1 / 298.15));
  T.ntcInv = (R, R25, B) => 1 / (1 / 298.15 + ln(R / R25) / B) - K.T0;
  /* Steinhart-Hart a partir de tres puntos [t °C, R Ω] */
  T.shFit = (pts) => T.solve(pts.map(([, R]) => [1, ln(R), ln(R) ** 3]), pts.map(([t]) => 1 / (t + K.T0)));
  T.shTemp = (R, c) => 1 / (c[0] + c[1] * ln(R) + c[2] * ln(R) ** 3) - K.T0;
  /* Resistencia en paralelo que pone la inflexión de R(T)∥Rp en Tm (modelo beta) */
  T.ntcLinR = (tm, R25, B) => { const Tm = tm + K.T0; return (T.ntc(tm, R25, B) * (B - 2 * Tm)) / (B + 2 * Tm); };

  /* ---------- Capacitivos ---------- */
  T.cPlate = (A, d, er = 1) => (K.eps0 * er * A) / d;
  /* Disco de radio a con efecto de borde (Kirchhoff, d ≪ a) */
  T.cDisk = (a, d) => (K.eps0 * PI * a * a) / d + K.eps0 * a * (ln((16 * PI * a) / d) - 1);
  T.cSlab = (A, d, t, er) => (K.eps0 * A) / (d - t + t / er);
  /* Nivel: cilindros coaxiales de radios a, b, altura L, líquido hasta h */
  T.cLevel = (h, L, a, b, er) => (2 * PI * K.eps0 * (L + (er - 1) * h)) / ln(b / a);

  /* ---------- Inductivos ---------- */
  /* Reluctancia variable: N espiras, entrehierro x (dos), área A, longitud de hierro l, μr */
  T.lGap = (N, x, A, l, mur) => (N * N) / (l / (K.mu0 * mur * A) + (2 * x) / (K.mu0 * A));
  /* LVDT: modelo de inductancias mutuas con término cúbico; u = desplazamiento / recorrido nominal */
  T.lvdt = (u, k3 = 0.08, res = 0) => ({ amp: u - k3 * u ** 3, quad: res });
  T.skin = (rho, f, mur = 1) => sqrt(rho / (PI * f * K.mu0 * mur));
  /* Bobina frente a blanco conductor como transformador con acoplamiento kc(d) = k0·e^(−d/d0) */
  T.eddyZ = (f, d, p) => {
    const w = 2 * PI * f, k = p.k0 * exp(-d / p.d0), M2 = k * k * p.L1 * p.L2;
    const r = cx.div([w * w * M2, 0], [p.R2, w * p.L2]);
    return cx.add([p.R1, w * p.L1], r);
  };

  /* ---------- Termopares: NIST ITS-90 (SRD 60), E en mV ---------- */
  const TC = {
    J: {
      fw: [[-210, 760, [0, 0.503811878150e-1, 0.304758369300e-4, -0.856810657200e-7, 0.132281952950e-9, -0.170529583370e-12, 0.209480906970e-15, -0.125383953360e-18, 0.156317256970e-22]]],
      inv: [[-8.095, 0, [0, 1.9528268e1, -1.2286185, -1.0752178, -5.9086933e-1, -1.7256713e-1, -2.8131513e-2, -2.3963370e-3, -8.3823321e-5]],
        [0, 42.919, [0, 1.978425e1, -2.001204e-1, 1.036969e-2, -2.549687e-4, 3.585153e-6, -5.344285e-8, 5.099890e-10]],
        [42.919, 69.553, [-3.11358187e3, 3.00543684e2, -9.94773230, 1.70276630e-1, -1.43033468e-3, 4.73886084e-6]]]
    },
    K: {
      fw: [[-270, 0, [0, 0.394501280250e-1, 0.236223735980e-4, -0.328589067840e-6, -0.499048287770e-8, -0.675090591730e-10, -0.574103274280e-12, -0.310888728940e-14, -0.104516093650e-16, -0.198892668780e-19, -0.163226974860e-22]],
        [0, 1372, [-0.176004136860e-1, 0.389212049750e-1, 0.185587700320e-4, -0.994575928740e-7, 0.318409457190e-9, -0.560728448890e-12, 0.560750590590e-15, -0.320207200030e-18, 0.971511471520e-22, -0.121047212750e-25]]],
      exp: [0.118597600000, -0.118343200000e-3, 126.9686],
      inv: [[-5.891, 0, [0, 2.5173462e1, -1.1662878, -1.0833638, -8.9773540e-1, -3.7342377e-1, -8.6632643e-2, -1.0450598e-2, -5.1920577e-4]],
        [0, 20.644, [0, 2.508355e1, 7.860106e-2, -2.503131e-1, 8.315270e-2, -1.228034e-2, 9.804036e-4, -4.413030e-5, 1.057734e-6, -1.052755e-8]],
        [20.644, 54.886, [-1.318058e2, 4.830222e1, -1.646031, 5.464731e-2, -9.650715e-4, 8.802193e-6, -3.110810e-8]]]
    },
    T: {
      fw: [[-270, 0, [0, 0.387481063640e-1, 0.441944343470e-4, 0.118443231050e-6, 0.200329735540e-7, 0.901380195590e-9, 0.226511565930e-10, 0.360711542050e-12, 0.384939398830e-14, 0.282135219250e-16, 0.142515947790e-18, 0.487686622860e-21, 0.107955392700e-23, 0.139450270620e-26, 0.797951539270e-30]],
        [0, 400, [0, 0.387481063640e-1, 0.332922278800e-4, 0.206182434040e-6, -0.218822568460e-8, 0.109968809280e-10, -0.308157587720e-13, 0.454791352900e-16, -0.275129016730e-19]]],
      inv: [[-5.603, 0, [0, 2.5949192e1, -2.1316967e-1, 7.9018692e-1, 4.2527777e-1, 1.3304473e-1, 2.0241446e-2, 1.2668171e-3]],
        [0, 20.872, [0, 2.592800e1, -7.602961e-1, 4.637791e-2, -2.165394e-3, 6.048144e-5, -7.293422e-7]]]
    }
  };
  T.TC = TC;
  T.tcEmf = (type, t) => {
    const d = TC[type], f = d.fw, seg = f.find((s) => t <= s[1]) || f[f.length - 1];
    let E = T.polyval(seg[2], t);
    if (d.exp && t > 0) E += d.exp[0] * exp(d.exp[1] * (t - d.exp[2]) ** 2);
    return E;
  };
  T.tcTemp = (type, mv) => { const f = TC[type].inv, seg = f.find((s) => mv <= s[1]) || f[f.length - 1]; return T.polyval(seg[2], mv); };
  T.seebeck = (type, t) => (T.tcEmf(type, t + 0.5) - T.tcEmf(type, t - 0.5)) * 1000; /* µV/K */
  /* Temperatura de la unión de medida a partir de la tensión y la temperatura de referencia */
  T.tcCompensate = (type, mv, tref) => T.tcTemp(type, mv + T.tcEmf(type, tref));

  /* ---------- Piezoeléctricos ---------- */
  T.PIEZO = {
    cuarzo: { n: 'Cuarzo (d₁₁)', d: 2.3e-12, er: 4.5 },
    pzt: { n: 'PZT-5A (d₃₃)', d: 374e-12, er: 1700 },
    pvdf: { n: 'PVDF (d₃₃)', d: -33e-12, er: 12 }
  };
  /* Pasa-altos |H| y fase de jωτ/(1+jωτ) */
  T.highpass = (w, tau) => { const x = w * tau; return { mag: x / sqrt(1 + x * x), ph: PI / 2 - Math.atan(x) }; };

  /* ---------- Electrodinámicos ---------- */
  /* Dipolo de momento m que cae a velocidad v a través de una bobina de radio a y N espiras; z = posición relativa */
  T.dipoleFlux = (z, a, m) => (K.mu0 * m * a * a) / (2 * (a * a + z * z) ** 1.5);
  T.dipoleEmf = (z, v, a, m, N) => (N * 3 * K.mu0 * m * a * a * z * v) / (2 * (a * a + z * z) ** 2.5);
  /* Geófono: |e/velocidad del suelo| relativo a la sensibilidad G */
  T.geophone = (w, wn, z) => { const r = w / wn; return (r * r) * T.freq2(w, wn, z).mag; };

  /* ---------- Hall y magnetorresistivos ---------- */
  T.hallV = (I, B, n, t) => (I * B) / (n * K.q * t);
  T.amr = (th, R0, dR) => R0 + dR * Math.cos(th) ** 2;
  T.gmr = (th, Rp, dR) => Rp + (dR * (1 - Math.cos(th))) / 2;
  /* Ángulo leído con par seno/coseno con offsets, desajuste de ganancia y de cuadratura */
  T.sinCos = (th, o1, o2, g, phi) => Math.atan2(Math.sin(th + phi) + o1, g * Math.cos(th) + o2);

  /* ---------- Ópticos ---------- */
  T.responsivity = (lambda, eta) => (eta * K.q * lambda) / (K.h * K.c);
  T.diodeI = (V, Iph, Is, n, TK) => Is * (exp((K.q * V) / (n * K.kB * TK)) - 1) - Iph;
  T.voc = (Iph, Is, n, TK) => ((n * K.kB * TK) / K.q) * ln(Iph / Is + 1);
  /* Ancho de banda de un transimpedancia compensado al máximo plano */
  T.tiaBW = (GBW, Rf, Cin) => sqrt(GBW / (2 * PI * Rf * Cin));
  T.tiaNoise = (Iph, Id, Rf, TK, df) => { const s = T.shot(Iph + Id, df), j = sqrt((4 * K.kB * TK * df) / Rf); return { shot: s, johnson: j, total: Math.hypot(s, j) }; };
  T.ldr = (lux, R10, gamma) => R10 * (lux / 10) ** -gamma;
  T.gray = (n) => n ^ (n >>> 1);
  T.grayInv = (g) => { let n = g; for (let s = g >>> 1; s; s >>>= 1) n ^= s; return n; };
  /* Decodificador en cuadratura ×4: +1, −1, 0 (sin cambio) o null (salto inválido) */
  T.quad = (prev, cur) => {
    const seq = [0, 1, 3, 2], d = (seq.indexOf(cur) - seq.indexOf(prev) + 4) % 4;
    return d === 0 ? 0 : d === 1 ? 1 : d === 3 ? -1 : null;
  };
  T.michelson = (d, lambda, vis = 1) => (1 + vis * Math.cos((4 * PI * d) / lambda)) / 2;

  /* ---------- Ultrasonido ---------- */
  T.soundAir = (t) => 331.3 * sqrt(1 + t / K.T0);
  T.doppler = (v, f, th, c) => (2 * v * f * Math.cos(th)) / c;
  /* Caudalímetro de tiempo de tránsito: tiempos y velocidad recuperada */
  T.transit = (v, c, L, th) => ({ down: L / (c + v * Math.cos(th)), up: L / (c - v * Math.cos(th)) });
  T.transitV = (td, tu, L, th) => (L / (2 * Math.cos(th))) * (1 / td - 1 / tu);

  /* ---------- Mecánicos ---------- */
  /* Acelerómetro: |ωn²·z/a| */
  T.accel = (w, wn, z) => T.freq2(w, wn, z);
  T.plate = (p, a, h, E, nu) => {
    const D = (E * h ** 3) / (12 * (1 - nu * nu)), k = (3 * p * (1 - nu * nu)) / (8 * E * h * h);
    return { w0: (p * a ** 4) / (64 * D), er: (r) => k * (a * a - 3 * r * r), et: (r) => k * (a * a - r * r) };
  };
  T.orifice = (dp, d, D, rho, Cd) => { const beta = d / D; return Cd * ((PI * d * d) / 4) * sqrt((2 * dp) / (rho * (1 - beta ** 4))); };
  T.magFlow = (B, D, v) => B * D * v;
  T.vortex = (v, d, St = 0.2) => (St * v) / d;

  /* ---------- Químicos ---------- */
  T.nernstSlope = (t) => (Math.LN10 * K.R * (t + K.T0)) / K.F;
  T.phVolt = (pH, t, off = 0, eff = 1) => off - eff * T.nernstSlope(t) * (pH - 7);

  /* ---------- Actuadores ---------- */
  /* Thiele-Small: p = {Re, Bl, Mms, Cms, Rms} */
  T.thiele = (p) => {
    const ws = 1 / sqrt(p.Mms * p.Cms), Qms = (ws * p.Mms) / p.Rms, Qes = (ws * p.Mms * p.Re) / (p.Bl * p.Bl);
    return { fs: ws / (2 * PI), Qms, Qes, Qts: (Qms * Qes) / (Qms + Qes) };
  };
  T.motor = (V, load, p) => {
    const w = (V * p.k - p.R * load) / (p.k * p.k + p.R * p.b), I = (V - p.k * w) / p.R;
    return { w, I, Pin: V * I, Pout: load * w, eta: w > 0 && I > 0 ? (load * w) / (V * I) : 0 };
  };
  T.solenoid = (N, I, A, x, lc, mur) => (K.mu0 * A * (N * I) ** 2) / (2 * (x + lc / mur) ** 2);

  /* ---------- Acondicionamiento y conversión ---------- */
  T.inamp = (R, Rg) => 1 + (2 * R) / Rg;
  /* CMRR (dB) del amplificador diferencial de ganancia G con resistencias de tolerancia tol, peor caso */
  T.cmrr = (G, tol) => 20 * Math.log10((1 + G) / (4 * tol));
  T.butter = (f, fc, n) => 1 / sqrt(1 + (f / fc) ** (2 * n));
  T.quantize = (v, bits, lo, hi) => {
    const lsb = (hi - lo) / 2 ** bits, code = Math.min(2 ** bits - 1, Math.max(0, Math.floor((v - lo) / lsb)));
    return { code, v: lo + (code + 0.5) * lsb, lsb };
  };
  T.alias = (f, fs) => abs(f - Math.round(f / fs) * fs);
  T.snrIdeal = (bits) => 20 * Math.log10(2 ** bits * sqrt(1.5));
  /* Modulador sigma-delta de primer orden: entrada u ∈ [−1, 1], devuelve bits ±1 */
  T.sigmaDelta = (u) => { let s = 0, y = 0; return u.map((x) => { s += x - y; y = s >= 0 ? 1 : -1; return y; }); };
})();
