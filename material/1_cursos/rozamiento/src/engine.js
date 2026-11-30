/* Física del plano inclinado con rozamiento (sin DOM; se prueba en Node).
   x = distancia del centro del bloque al extremo superior de la tabla (m). th = inclinación real (rad).
   Los coeficientes son ilustrativos: dependen del acabado, la humedad y la limpieza de cada superficie real. */
(function (root) {
  'use strict';
  const C = {
    g: 9.775,            // Popayán
    L: 1.20,             // longitud de la tabla (m)
    tope: 0.02,          // espesor del tope inferior (m)
    flag: 0.050,         // ancho de la bandera (m)
    thMax: 50,           // grados
    dt: 0.001,
    velManivela: { lenta: 0.5, media: 2, rapida: 6 }   // °/s
  };
  const CARAS = { madera: 'Madera', fieltro: 'Fieltro', caucho: 'Caucho', plastico: 'Plástico (PE)' };
  const PISTAS = { madera: 'Madera barnizada', aluminio: 'Aluminio', lija: 'Lija fina' };
  const MU = { // [μs, μk] nominales
    madera: { madera: [0.42, 0.30], fieltro: [0.35, 0.27], caucho: [0.78, 0.64], plastico: [0.28, 0.22] },
    aluminio: { madera: [0.34, 0.25], fieltro: [0.27, 0.21], caucho: [0.70, 0.55], plastico: [0.22, 0.18] },
    lija: { madera: [0.72, 0.60], fieltro: [0.80, 0.68], caucho: [0.90, 0.78], plastico: [0.55, 0.46] }
  };
  const ORIENT = { // base = lado a lo largo de la tabla, h = altura, ancho = lado transversal
    plana: { nombre: 'Cara grande (12 × 6 cm)', base: 0.12, h: 0.04, ancho: 0.06 },
    canto: { nombre: 'De canto (12 × 4 cm)', base: 0.12, h: 0.06, ancho: 0.04 },
    punta: { nombre: 'De pie (6 × 4 cm)', base: 0.06, h: 0.12, ancho: 0.04 }
  };
  const MASAS = [0, 100, 200, 500];

  function azar(semilla) { // mulberry32
    let a = semilla >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const acotar = (v, a, b) => Math.max(a, Math.min(b, v));
  const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;

  /* Cada banco (1–24) tiene su bloque, su inclinómetro y sus superficies. */
  function banco(n) {
    const r = azar(9000 + n * 131);
    const b = { n, mBloque: 0.170 + 0.025 * r(), offset: (r() < 0.5 ? -1 : 1) * (0.4 + 0.9 * r()), factor: {}, fases: {} };
    for (const p in PISTAS) {
      b.fases[p] = [r() * 6.283, r() * 6.283];
      b.factor[p] = {};
      for (const c in CARAS) b.factor[p][c] = 1 + acotar(0.06 * gauss(r), -0.10, 0.10);
    }
    return b;
  }
  /* Coeficientes de referencia del banco (promedio sobre la tabla; ~40 s de reposo, lo que tarda la manivela lenta). */
  function referencia(b, pista, cara) {
    const [s, k] = MU[pista][cara], f = b.factor[pista][cara];
    return { mus: s * f * 1.045, muk: k * f };
  }

  function crear(nBanco, semilla) {
    const S = {
      b: banco(nBanco || 1), r: azar(semilla == null ? (Date.now() & 0x7fffffff) : semilla),
      pista: 'madera', cara: 'madera', orient: 'plana', masa: 0,
      x0: 0.15, gates: [0.45, 0.85],
      th: 0, dir: 0, vel: 'lenta', zero: 0,
      x: 0.15, v: 0, a: 0, t: 0, estado: 'sujeto', reposo: 0, fs: 1, fk: 1, tim: null
    };
    colocar(S);
    return S;
  }
  const medidas = (S) => ORIENT[S.orient];
  const masaTotal = (S) => S.b.mBloque + S.masa / 1000;
  const xMax = (S) => C.L - C.tope - medidas(S).base / 2;

  function nuevoTimer(S) { S.tim = S.gates.map(() => ({ ent: null, sal: null })); }
  /* Poner el bloque en x0, sujeto. Cada colocación apoya la cara de forma algo distinta. */
  function colocar(S) {
    S.x = acotar(S.x0, medidas(S).base / 2, xMax(S)); S.v = 0; S.a = 0; S.t = 0; S.estado = 'sujeto'; S.reposo = 0;
    S.fs = 1 + acotar(0.025 * gauss(S.r), -0.06, 0.06);
    S.fk = 1 + acotar(0.010 * gauss(S.r), -0.025, 0.025);
    nuevoTimer(S);
  }
  function soltar(S) { if (S.estado === 'sujeto') { S.estado = 'quieto'; S.reposo = 0; S.t = 0; nuevoTimer(S); } }
  function sujetar(S) { if (S.estado === 'quieto' || S.estado === 'desliza') { S.estado = 'sujeto'; S.v = 0; S.a = 0; } }
  function golpe(S) { if (S.estado === 'quieto') { S.estado = 'desliza'; S.v = 0.09 + 0.04 * S.r(); nuevoTimer(S); } }

  function mapa(S) { const [p1, p2] = S.b.fases[S.pista]; return 1 + 0.018 * Math.sin(2 * Math.PI * S.x / 0.31 + p1) + 0.010 * Math.sin(2 * Math.PI * S.x / 0.113 + p2); }
  function muS(S) {
    const base = MU[S.pista][S.cara][0] * S.b.factor[S.pista][S.cara];
    const envejece = 1 + 0.015 * Math.log(1 + S.reposo / 2);                         // el contacto se "asienta"
    const vib = S.dir ? 1 - 0.012 * Math.max(0, C.velManivela[S.vel] - 0.5) : 1;     // la manivela rápida sacude
    return base * mapa(S) * S.fs * envejece * vib;
  }
  const muK = (S) => MU[S.pista][S.cara][1] * S.b.factor[S.pista][S.cara] * mapa(S) * S.fk;
  /* tan θ a partir de la cual el bloque vuelca sobre su arista inferior */
  function tanVuelco(S) {
    const o = medidas(S), mb = S.b.mBloque, ma = S.masa / 1000;
    const ycm = (mb * o.h / 2 + ma * (o.h + 0.015)) / (mb + ma);
    return (o.base / 2) / ycm;
  }

  function compuertas(S, xa, dt) {
    const x = S.x, w = C.flag / 2;
    S.gates.forEach((xg, i) => {
      const q = S.tim[i];
      const cruce = (xc) => (xa < xc && x >= xc) ? S.t - dt + (xc - xa) / (x - xa) * dt : null;
      if (q.ent === null) { const t = cruce(xg - w); if (t !== null) q.ent = t; }
      if (q.ent !== null && q.sal === null) { const t = cruce(xg + w); if (t !== null) q.sal = t; }
    });
  }
  function paso(S, dt) {
    if (S.dir) {
      S.th = acotar(S.th + S.dir * rad(C.velManivela[S.vel]) * dt, 0, rad(C.thMax));
      if ((S.th <= 0 && S.dir < 0) || (S.th >= rad(C.thMax) && S.dir > 0)) S.dir = 0;
    }
    S.t += dt;
    const sn = Math.sin(S.th), cs = Math.cos(S.th), tg = sn / cs;
    if (S.estado === 'quieto') {
      S.reposo += dt; S.a = 0;
      const ms = muS(S), tv = tanVuelco(S);
      if (tg >= tv && tv < ms) S.estado = 'volcado';
      else if (tg > ms) S.estado = 'desliza';
    }
    if (S.estado === 'desliza') {
      const mk = muK(S);
      if (mk > tanVuelco(S)) { S.estado = 'volcado'; S.v = 0; S.a = 0; return; }
      S.a = C.g * (sn - mk * cs);
      const va = S.v, xa = S.x;
      S.v = va + S.a * dt;
      if (S.v <= 0) { S.v = 0; S.a = 0; S.estado = 'quieto'; S.reposo = 0; return; }
      S.x = xa + (va + S.v) / 2 * dt;
      compuertas(S, xa, dt);
      if (S.x >= xMax(S)) { S.x = xMax(S); S.v = 0; S.a = 0; S.estado = 'tope'; }
    }
  }
  function avanzar(S, T) { const n = Math.round(T / C.dt); for (let i = 0; i < n; i++) paso(S, C.dt); }

  /* ───── instrumentos ───── */
  const inclinometro = (S) => Math.round((deg(S.th) + S.b.offset - S.zero) * 10) / 10 + 0;
  function ponerCero(S) { S.zero = Math.round((deg(S.th) + S.b.offset) * 10) / 10; }
  const q4 = (t) => Math.round(t * 1e4) / 1e4;   // el cronómetro resuelve 0,1 ms
  function cronometro(S) {
    const [a, b] = S.tim;
    const d = (q) => (q.ent !== null && q.sal !== null) ? q4(q.sal - q.ent) : null;
    return { dt1: d(a), dt2: d(b), t12: (a.ent !== null && b.ent !== null) ? q4(b.ent - a.ent) : null };
  }
  /* a = (v2² − v1²)/(2d) con v = ancho/Δt */
  function aceleracionPuertas(dt1, dt2, d) { const v1 = C.flag / dt1, v2 = C.flag / dt2; return (v2 * v2 - v1 * v1) / (2 * d); }

  function recta(pts) {
    const n = pts.length; if (n < 2) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; }
    const D = n * sxx - sx * sx; if (Math.abs(D) < 1e-9) return null;
    const m = (n * sxy - sx * sy) / D;
    return { m, b: (sy - m * sx) / n, n };
  }

  /* Revisión del resultado del estudiante, con pistas sobre la causa probable. */
  function revisar(S, mus, muk, filas) {
    const ref = referencia(S.b, S.pista, S.cara), out = [];
    const mias = filas.filter((f) => f.banco === S.b.n && f.pista === S.pista && f.cara === S.cara);
    const crit = mias.filter((f) => f.tipo === 'critico'), cin = mias.filter((f) => f.tipo === 'cinetico');
    const ver = (nombre, val, v0, tol) => {
      if (!isFinite(val)) return;
      const e = (val - v0) / v0;
      out.push({ ok: Math.abs(e) <= tol, txt: Math.abs(e) <= tol ? `${nombre}: compatible con las superficies de este banco.` : `${nombre}: queda ${e > 0 ? 'alto' : 'bajo'} en más de ${Math.round(tol * 100)} %.` });
    };
    ver('μs', mus, ref.mus, 0.07); ver('μk', muk, ref.muk, 0.08);
    if (out.some((o) => !o.ok)) {
      if (isFinite(mus) && crit.length < 5) out.push({ ok: false, txt: `Solo hay ${crit.length} medidas del ángulo crítico: la dispersión pide al menos 5.` });
      if (crit.some((f) => f.manivela && f.manivela !== 'lenta')) out.push({ ok: false, txt: 'Hay ángulos críticos medidos con la manivela media o rápida: la sacudida y la reacción los cambian.' });
      if (mias.some((f) => !f.cero)) out.push({ ok: false, txt: 'Hay filas tomadas sin poner a cero el inclinómetro: revise el error de cero.' });
      if (isFinite(muk) && cin.length < 4) out.push({ ok: false, txt: 'Mida el deslizamiento en al menos 4 ángulos.' });
    }
    return out;
  }

  const API = { C, CARAS, PISTAS, MU, ORIENT, MASAS, azar, banco, referencia, crear, colocar, soltar, sujetar, golpe, paso, avanzar, muS, muK, tanVuelco, medidas, masaTotal, xMax, inclinometro, ponerCero, cronometro, aceleracionPuertas, recta, revisar, rad, deg };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ROZ = API;
})(typeof window !== 'undefined' ? window : globalThis);
