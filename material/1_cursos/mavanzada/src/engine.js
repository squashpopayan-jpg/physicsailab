/* Física de las 8 prácticas. Sin DOM: se prueba con node (test/engine.test.js).
   Unidades: SI, salvo donde el nombre diga otra cosa (cm, g, mm). */
const E = (() => {
  const G_POPAYAN = 9.7765; // lat. 2,44° N, 1740 m
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Equipo de cada banco (1–24): lo que el estudiante NO conoce y debe medir. */
  function banco(n) {
    const r = rng(n * 7919 + 13), u = (c, d) => c * (1 + d * (2 * r() - 1));
    const res = (nom, tol) => u(nom, tol * 0.8);
    return {
      n,
      // 1 péndulo simple
      esferas: { pequeña: { D: u(25.4, 0.03), m: u(67, 0.03) }, grande: { D: u(101.6, 0.03), m: u(540, 0.03) } },
      dl: (r() - 0.5) * 0.004,
      // 2 péndulo físico
      barra: { largo: u(100, 0.004), ancho: u(3.8, 0.05), m: u(1180, 0.06), hueco: u(8.0, 0.08) },
      // 3 torsión
      torsion: {
        l: u(52, 0.04), R: u(10, 0.02), m: u(200, 0.01), I0: u(1.6e-3, 0.1), cero: Math.round((r() - 0.5) * 8),
        mat: {
          aluminio: { G: u(26.2e9, 0.04), d: u(2.0, 0.03) },
          hierro: { G: u(78e9, 0.04), d: u(1.6, 0.03) },
          cobre: { G: u(45e9, 0.04), d: u(1.8, 0.03) },
        },
      },
      // 4 cuerda
      mu: u(1.6e-3, 0.18), polea: u(0.004, 0.5),
      // 5 y 6 resistencias
      R: { R1: res(1000, 0.05), R2: res(2000, 0.05), R3: res(3000, 0.05), Rp: res(100, 0.05), pot: u(5000, 0.06) },
      dmm: { v: (r() - 0.5) * 0.006, i: (r() - 0.5) * 0.01, o: (r() - 0.5) * 0.008 },
      // 7 imanes
      iman: {
        m: u(24, 0.08), esp: u(10, 0.05), C: u(1, 0.1), arandelas: Array.from({ length: 8 }, () => u(5.2, 0.04)),
        caraN: r() < 0.5 ? 'A' : 'B', caraN2: r() < 0.5 ? 'A' : 'B', barraN: r() < 0.5 ? 'rojo' : 'azul', azimutN: Math.round(r() * 360),
      },
      // 8 transformadores
      k: u(1, 0.04),
    };
  }

  /* ---------- 1. péndulo simple ---------- */
  const agm = (a, b) => { for (let i = 0; i < 8; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return a; };
  /* l: pivote–centro de la esfera (m), R: radio (m), th0: amplitud (rad) */
  const periodoSimple = (l, R, th0) => 2 * Math.PI * Math.sqrt((0.4 * R * R + l * l) / (G_POPAYAN * l)) / agm(1, Math.cos(th0 / 2));

  /* ---------- 2. péndulo físico ---------- */
  /* barra de largo a y ancho b (m), perforada a distancia d del centro de masa (m) */
  function periodoFisico(a, b, d, th0) {
    if (Math.abs(d) < 1e-6) return Infinity;
    const I = (a * a + b * b) / 12 + d * d; // por unidad de masa
    return 2 * Math.PI * Math.sqrt(I / (G_POPAYAN * Math.abs(d))) / agm(1, Math.cos(th0 / 2));
  }
  /* distancia al centro (cm) de cada agujero: + hacia abajo del extremo A */
  const AGUJEROS = [47.5, 42.5, 37.5, 32.5, 27.5, 22.5, 17.5, 12.5, 7.5, 2.5, 0, -2.5, -7.5, -12.5, -17.5, -22.5, -27.5, -32.5, -37.5, -42.5, -47.5];

  /* ---------- 3. péndulo de torsión ---------- */
  const constanteK = (G, dmm, lm) => Math.PI * G * Math.pow(dmm / 2000, 4) / (2 * lm);
  /* dos masas m (kg) a la distancia x (m) del eje; x = null → sin masas */
  const periodoTorsion = (K, I0, m, x) => 2 * Math.PI * Math.sqrt((I0 + (x == null ? 0 : 2 * m * x * x)) / K);

  /* ---------- 4. cuerda ---------- */
  const velocidad = (masaG, mu) => Math.sqrt(masaG / 1000 * G_POPAYAN / mu);
  const fModo = (n, L, masaG, mu) => n * velocidad(masaG, mu) / (2 * L);
  /* respuesta forzada: y(x) = a·sin(kx)/sin(kL), k complejo (amortiguamiento). x desde la polea. */
  function onda(x, L, f, v, a) {
    const k = 2 * Math.PI * f / v, ki = -k / 120;
    const sin = (re, im) => [Math.sin(re) * Math.cosh(im), Math.cos(re) * Math.sinh(im)];
    const n = sin(k * x, ki * x), d = sin(k * L, ki * L), q = d[0] * d[0] + d[1] * d[1];
    const re = a * (n[0] * d[0] + n[1] * d[1]) / q, im = a * (n[1] * d[0] - n[0] * d[1]) / q;
    return { amp: Math.hypot(re, im), fase: Math.atan2(im, re) };
  }
  /* lo que el ojo ve con el estroboscopio: nº de imágenes (1–3) y la frecuencia aparente; null = borroso */
  function estrobo(f, fs) {
    for (let q = 1; q <= 3; q++) {
      const p = Math.round(q * f / fs);
      if (p < 1) continue;
      const df = f - p * fs / q;
      if (Math.abs(df) < 1.2) return { q, df };
    }
    return null;
  }

  /* ---------- 5 y 6. circuitos (análisis nodal) ---------- */
  /* res: [[nodoA, nodoB, ohm]]; fuentes: [[n+, n-, V]] con 0,05 Ω internos. Nodo 0 = tierra. */
  function resolver(res, fuentes) {
    const els = res.map((e) => [e[0], e[1], 1 / e[2], 0]).concat(fuentes.map((f) => [f[0], f[1], 20, f[2] * 20]));
    const N = Math.max(...els.map((e) => Math.max(e[0], e[1])));
    const A = Array.from({ length: N }, () => new Array(N + 1).fill(0));
    for (let i = 0; i < N; i++) A[i][i] = 1e-12; // nodos al aire
    for (const [a, b, g, I] of els) {
      if (a) { A[a - 1][a - 1] += g; A[a - 1][N] += I; }
      if (b) { A[b - 1][b - 1] += g; A[b - 1][N] -= I; }
      if (a && b) { A[a - 1][b - 1] -= g; A[b - 1][a - 1] -= g; }
    }
    for (let c = 0; c < N; c++) {
      let p = c;
      for (let f = c + 1; f < N; f++) if (Math.abs(A[f][c]) > Math.abs(A[p][c])) p = f;
      [A[c], A[p]] = [A[p], A[c]];
      for (let f = 0; f < N; f++) if (f !== c) {
        const m = A[f][c] / A[c][c];
        for (let k = c; k <= N; k++) A[f][k] -= m * A[c][k];
      }
    }
    return [0, ...A.map((row, i) => row[N] / row[i])];
  }
  const R_AMP = 6; // ohm, shunt + fusible del amperímetro
  const R_VOL = 10e6;
  /* Circuitos de la práctica de mediciones. Cada resistencia entre dos nodos; fuente entre nodo 1 y 0. */
  const TOPO = {
    serie: { R1: [1, 2], R2: [2, 3], R3: [3, 0] },
    paralelo: { R1: [1, 0], R2: [1, 0], R3: [1, 0] },
    mixto: { R1: [1, 2], R2: [2, 0], R3: [2, 0] },
  };
  /* modo: 'V' en paralelo, 'mA' en serie, 'mAp' amperímetro mal puesto en paralelo. punto: 'fuente'|'R1'|'R2'|'R3' */
  function medirCircuito(topo, R, Vf, modo, punto) {
    const t = TOPO[topo];
    const res = Object.keys(t).map((k) => [t[k][0], t[k][1], R[k], k]);
    let fuente = [1, 0, Vf];
    const nodos = punto === 'fuente' ? [1, 0] : t[punto];
    if (modo === 'V') {
      if (punto) res.push([nodos[0], nodos[1], R_VOL]);
      const v = resolver(res, [fuente]);
      return { valor: v[nodos[0]] - v[nodos[1]] };
    }
    if (modo === 'mAp') {
      res.push([nodos[0], nodos[1], R_AMP]);
      const v = resolver(res, [fuente]);
      return { valor: (v[nodos[0]] - v[nodos[1]]) / R_AMP * 1000 };
    }
    const nuevo = 4; // se abre la rama y se intercala el amperímetro
    let a, b;
    if (punto === 'fuente') { fuente = [nuevo, 0, Vf]; a = nuevo; b = 1; }
    else {
      const e = res.find((x) => x[3] === punto);
      a = e[0]; b = nuevo; e[0] = nuevo;
    }
    res.push([a, b, R_AMP]);
    const v = resolver(res, [fuente]);
    return { valor: (v[a] - v[b]) / R_AMP * 1000 };
  }
  /* Ley de Ohm: fuente – S1 – Rp(100 Ω) – amperímetro – potenciómetro (reóstato Rx) */
  function ohm(Vf, Rp, Rx, cerrado) {
    if (!cerrado) return { I: 0, VAB: 0 };
    const I = Vf / (0.05 + Rp + R_AMP + Rx);
    return { I, VAB: I * Rx };
  }
  /* lectura de un multímetro de 6000 cuentas: devuelve texto */
  function dmm(valor, err, ruido) {
    const a = Math.abs(valor);
    if (!isFinite(valor)) return 'OL';
    const dec = a < 6 ? 3 : a < 60 ? 2 : a < 600 ? 1 : 0;
    const paso = Math.pow(10, -dec);
    const x = valor * (1 + err) + ruido * paso;
    return (Math.abs(x) < paso / 2 ? 0 : x).toFixed(dec);
  }

  /* ---------- 7. imanes ---------- */
  /* separación (mm) entre caras para sostener masa (g): F = C/(d+d0)^4 */
  function separacion(masaG, C) {
    const d0 = 15, d1 = 25, m1 = 24; // referencia: un imán de 24 g flota a 25 mm
    return (d1 + d0) * Math.pow(C * m1 / masaG, 0.25) - d0;
  }

  /* ---------- 8. transformadores ---------- */
  const BOBINAS = [200, 400, 600, 800, 1200];
  const NUCLEOS = { aire: 'Aire', recto: 'Hierro recto', u: 'Hierro en U', cerrado: 'Hierro cerrado' };
  function vSecundario(V1, N1, N2, nucleo, dcm, kb) {
    const k = { aire: 0.52 * Math.exp(-dcm / 2.2), recto: 0.76 * Math.exp(-dcm / 6), u: 0.82, cerrado: 0.975 }[nucleo] * Math.min(kb, 1.025);
    const mu = { aire: 1, recto: 5, u: 14, cerrado: 300 }[nucleo];
    const R1 = 6 * Math.pow(N1 / 400, 2), X1 = 377 * 8e-3 * mu * Math.pow(N1 / 400, 2); // R y X ∝ N²
    return V1 * (N2 / N1) * k * X1 / Math.hypot(R1, X1);
  }

  return { G_POPAYAN, rng, banco, periodoSimple, periodoFisico, AGUJEROS, constanteK, periodoTorsion, velocidad, fModo, onda, estrobo, resolver, TOPO, medirCircuito, ohm, dmm, separacion, BOBINAS, NUCLEOS, vSecundario };
})();
if (typeof module !== 'undefined') module.exports = E;
