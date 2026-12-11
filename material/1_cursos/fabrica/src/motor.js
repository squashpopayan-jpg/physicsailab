/* Motor de cálculo de la fábrica: funciones puras, sin DOM ni Three.js (se prueba con node test/pruebas.js).
   Lo medido o normado lleva su fuente; lo marcado «modelo» es una aproximación calibrada con esos datos. */
(function (root) {
  'use strict';
  const R = 8.314462618, NA = 6.02214076e23, ATM = 101325, K = 273.15, G = 9.80665;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;

  /* ═════════ BOLA ═════════ */
  const BOLA = { D: 40, T: 4.52, r: 15.48 };                       // mm; pared T = 0,113·D (Ravisankar y otros, 2025)
  const volEsfera = (d) => Math.PI * d ** 3 / 6;                    // mm³
  const volPared = (volEsfera(BOLA.D) - volEsfera(2 * BOLA.r)) / 1000;   // cm³ de caucho en una bola
  const volAire = volEsfera(2 * BOLA.r) / 1000;                     // cm³ de aire

  /* Densidades en g/cm³. Las cantidades van en «phr»: partes por cada 100 partes de caucho. */
  const RHO = { caucho: 0.92, negro: 1.80, caolin: 2.60, zno: 5.60, estearico: 0.94, azufre: 2.07, acelerante: 1.30, otros: 1.0 };
  const RECETA = { natural: 15, negro: 40, caolin: 60, azufre: 1.5, acelerante: 1.5 };   // modelo: no es la fórmula de ningún fabricante
  const K_GEO = 2 * BOLA.T ** 2 / (((BOLA.D - BOLA.T) / 2) * Math.sqrt(3 * (1 - 0.25)));  // N/mm por MPa: Reissner, dos apoyos en serie
  function mezcla(q) {
    const m = { caucho: 100, negro: q.negro, caolin: q.caolin, zno: 5, estearico: 2, azufre: q.azufre, acelerante: q.acelerante, otros: 3 };
    let masa = 0, vol = 0; for (const k in m) { masa += m[k]; vol += m[k] / RHO[k]; }
    const phi = (m.negro / RHO.negro + m.caolin / RHO.caolin + m.zno / RHO.zno) / vol, rho = masa / vol, w = q.natural / 100;
    const E0 = 0.72 * Math.sqrt(m.azufre * m.acelerante / 2.25);               // MPa, modelo: red sin cargas, calibrada a 3,2 N/mm
    const E = E0 * (1 + 2.5 * phi + 14.1 * phi ** 2);                          // Guth y Gold
    const reb = (nat, but) => (1 - phi) * (w * nat + (1 - w) * but) * 100;     // modelo: regla de mezclas, calibrada a la WSF
    const as = m.acelerante / m.azufre;
    const r23 = reb(0.65, 0.10), r45 = reb(0.70, 0.32);
    const parecida = [['doble amarillo', 27.5], ['amarillo', 32.5], ['rojo', 34.5], ['azul', 37]].reduce((a, b) => Math.abs(b[1] - r45) < Math.abs(a[1] - r45) ? b : a)[0];
    return { partes: m, total: masa, rho, phi, E, k: K_GEO * E, masaBola: rho * volPared, cauchoBola: rho * volPared * 100 / masa, r23, r45,
      sistema: as < 0.7 ? 'convencional' : as < 2.5 ? 'semieficiente' : 'eficiente', parecida: r45 < 22 || r45 > 41 ? 'ninguna de la norma' : 'punto ' + parecida };
  }
  const pellet = (rho, dado, sobra) => {                              // dado en mm, sobra en %
    const masa = rho * volPared / 2 * (1 + sobra / 100); return { masa, vol: masa / rho, largo: masa / rho * 1000 / (Math.PI * dado ** 2 / 4) };
  };
  const PSI = 0.00689476;                                            // MPa
  const fuerzaCavidad = (MPa) => MPa * Math.PI * (BOLA.D / 2) ** 2 / 1000;   // kN

  /* Curado del caucho. Temperatura en el centro de la pared: placa calentada por ambas caras. Cinética con retardo y primer orden. */
  const DIF = 1.1e-7;                                                // m²/s, caucho cargado
  const tempCentro = (s, Tm, T0 = 25) => {
    if (s <= 0) return T0; const L = BOLA.T / 1000; let q = 0;
    for (let i = 0, n = 1; i < 8; i++, n += 2) q += (i % 2 ? -1 : 1) / n * Math.exp(-(n ** 2) * Math.PI ** 2 * DIF * s / L ** 2);
    return Tm - (Tm - T0) * 4 / Math.PI * q;
  };
  const arr = (T, Ea) => Math.exp(-Ea / R * (1 / (T + K) - 1 / (150 + K)));  // factor respecto a 150 °C
  function curaCaucho(Tm, min, c = 1) {                               // modelo: Ea 95 kJ/mol, t90 ≈ 8 min a 150 °C
    const dt = 0.05; let ind = 0, a = 0;
    for (let t = 0; t < min; t += dt) { const f = arr(tempCentro(t * 60, Tm), 95e3); if (ind < 1) ind += f * dt / 1.5; else a += 0.35 * c * f * (1 - a) * dt; }
    return a;
  }
  /* Red elástica afín: unidades de isopreno entre puentes → módulo y esfuerzo nominal */
  const ISO = 68.12;                                                  // g/mol
  const moduloG = (u, T = 23) => 920 * R * (T + K) / (u * ISO / 1000) / 1e6;        // MPa
  const tension = (u, L) => moduloG(u) * (L - 1 / L ** 2);
  const presionAire = (T, T0 = 23) => ATM / 1000 * (T + K) / (T0 + K);   // kPa absolutos, volumen fijo
  const moleculasAire = () => ATM * volAire * 1e-6 / (R * (23 + K)) * NA;

  /* Tipos de bola: rebote en % desde 254 cm (WSF 2013). Tamaño y vuelo según la gama Dunlop. */
  const BOLAS = {
    doble: { n: 'Doble punto amarillo', puntos: ['#f7c600', '#f7c600'], d: 1, r23: 12, r45: [25, 30], vuelo: 0, uso: 'competición' },
    amarillo: { n: 'Un punto amarillo', puntos: ['#f7c600'], d: 1, r23: 15, r45: [30, 35], vuelo: 10, uso: 'club' },
    rojo: { n: 'Punto rojo', puntos: ['#d81f2a'], d: 1.06, r23: 15, r45: [33, 36], vuelo: 20, uso: 'en progreso' },
    azul: { n: 'Punto azul', puntos: ['#1f66d1'], d: 1.12, r23: 17, r45: [36, 38], vuelo: 40, uso: 'principiantes' },
    verde: { n: 'Punto verde', puntos: ['#1e9e55'], d: 1, r23: 9, r45: [25, 30], vuelo: null, uso: 'gran altitud' },
    blanca: { n: 'Blanca', puntos: ['#f7c600', '#f7c600'], d: 1, r23: 12, r45: [25, 30], vuelo: 0, uso: 'canchas de vidrio', cuerpo: '#eef0ec' },
  };
  const rebote = (tipo, T) => { const b = BOLAS[tipo], m = (b.r45[0] + b.r45[1]) / 2; return clamp(b.r23 + (m - b.r23) * (T - 23) / 22, 3, 60); };   // % (recta entre los dos puntos de la norma)
  const vCaida = Math.sqrt(2 * G * 2.54);
  const golpesParaCalentar = (v, T1, T2) => {                         // sin enfriamiento; c ≈ 1500 J/(kg·K)
    let T = T1, n = 0; while (T < T2 && n < 1e4) { T += (1 - rebote('doble', T) / 100) * 0.5 * v * v / 1500; n++; } return n;
  };

  /* Llenado del molde: casquete entre la cavidad (radio Re, centro 0) y el macho (radio Ri, elevado d). Devuelve el nivel y del caucho. */
  function nivel(V, d, Re = BOLA.D / 2, Ri = BOLA.r) {                // mm³, mm
    const area = (y) => { const c = Re * Re - y * y, m = Ri * Ri - (y - d) ** 2; return Math.PI * Math.max(0, c - Math.max(0, m)); };
    const N = 160, h = Re / N; let s = 0;
    for (let i = 0; i < N; i++) { const a = area(-Re + (i + 0.5) * h) * h; if (s + a >= V) return -Re + (i + (V - s) / a) * h; s += a; }
    return 0;
  }

  /* ═════════ FIBRA, RESINA Y LAMINADO ═════════ */
  const FIBRAS = {                                                     // Toray: MPa, GPa, g/cm³
    T300: { n: 'T300', s: 3530, E: 230, rho: 1.76, orden: 0.35 }, T700S: { n: 'T700S', s: 4900, E: 230, rho: 1.80, orden: 0.45 },
    T800S: { n: 'T800S', s: 5880, E: 294, rho: 1.80, orden: 0.6 }, M40J: { n: 'M40J', s: 4400, E: 377, rho: 1.75, orden: 0.85 }, M46J: { n: 'M46J', s: 4200, E: 436, rho: 1.84, orden: 1 },
  };
  const D_FIL = 7e-3, A_FIL = Math.PI * D_FIL ** 2 / 4;                // mm, mm²
  const RES = { E: 3.2, rho: 1.22, nu: 0.36 };                         // epoxi curada
  const mecha = (miles, f = 'T700S') => ({ tex: miles * 1e6 * A_FIL * FIBRAS[f].rho, rotura: miles * 1000 * A_FIL * FIBRAS[f].s / 1000, area: miles * 1000 * A_FIL });   // g/km, kN, mm²
  const volFibra = (wr, f = 'T700S') => { const a = (1 - wr) / FIBRAS[f].rho, b = wr / RES.rho; return a / (a + b); };
  const rhoLam = (Vf, f = 'T700S') => Vf * FIBRAS[f].rho + (1 - Vf) * RES.rho;
  const espesorCapa = (faw, wr, f = 'T700S') => faw / (1000 * FIBRAS[f].rho * volFibra(wr, f));    // mm; faw = gramaje de fibra en g/m²
  function capa(Vf, f = 'T700S') {                                     // GPa; regla de mezclas y Halpin-Tsai
    const E1 = Vf * FIBRAS[f].E + (1 - Vf) * RES.E, ht = (Pf, Pm, z) => { const e = (Pf / Pm - 1) / (Pf / Pm + z); return Pm * (1 + z * e * Vf) / (1 - e * Vf); };
    return { E1, E2: ht(15, RES.E, 2), G12: ht(15, RES.E / (2 * (1 + RES.nu)), 1), nu12: 0.3 };
  }
  /* Teoría clásica de laminados (membrana): capas = [[ángulo°, espesor], …] */
  function laminado(capas, c) {
    const n21 = c.nu12 * c.E2 / c.E1, q = 1 - c.nu12 * n21, Q11 = c.E1 / q, Q22 = c.E2 / q, Q12 = c.nu12 * c.E2 / q, Q66 = c.G12;
    const A = [0, 0, 0, 0, 0, 0]; let h = 0;                           // 11 12 22 16 26 66
    for (const [ang, t] of capas) {
      const a = ang * Math.PI / 180, m = Math.cos(a), n = Math.sin(a), m2 = m * m, n2 = n * n;
      A[0] += t * (Q11 * m2 * m2 + 2 * (Q12 + 2 * Q66) * m2 * n2 + Q22 * n2 * n2);
      A[1] += t * ((Q11 + Q22 - 4 * Q66) * m2 * n2 + Q12 * (m2 * m2 + n2 * n2));
      A[2] += t * (Q11 * n2 * n2 + 2 * (Q12 + 2 * Q66) * m2 * n2 + Q22 * m2 * m2);
      A[3] += t * ((Q11 - Q12 - 2 * Q66) * m2 * m * n + (Q12 - Q22 + 2 * Q66) * m * n2 * n);
      A[4] += t * ((Q11 - Q12 - 2 * Q66) * m * n2 * n + (Q12 - Q22 + 2 * Q66) * m2 * m * n);
      A[5] += t * ((Q11 + Q22 - 2 * Q12 - 2 * Q66) * m2 * n2 + Q66 * (m2 * m2 + n2 * n2));
      h += t;
    }
    const [a, b, d, e, f, g] = A.map((x) => x / h), det = a * (d * g - f * f) - b * (b * g - e * f) + e * (b * f - d * e);
    return { Ex: det / (d * g - f * f), Ey: det / (a * g - e * e), Gxy: det / (a * d - b * b), h };
  }
  const apilado = (n, ang) => Array.from({ length: n }, (_, i) => i % 3 === 2 ? 0 : (i % 3 ? -ang : ang));   // +θ, −θ, 0 y se repite
  /* Epoxi: modelo de primer orden que reproduce 160 °C · 12 min (HEAD) y 150 °C · 25 min (patente US7867428) con α = 0,95 */
  const curaEpoxi = (T, min) => 1 - Math.exp(-0.12 * arr(T, 111e3) * min);
  const GEL = 1 / Math.sqrt(3);                                        // Flory-Stockmayer, endurecedor de 4 brazos y resina de 2
  const tgEpoxi = (a) => -15 + 155 * 0.4 * a / (1 - 0.6 * a);          // DiBenedetto, °C
  const burbuja = (bar) => Math.cbrt(1 / (1 + bar));                   // diámetro relativo de un poro al presurizar (Boyle)

  /* ═════════ GEOMETRÍA DE LA RAQUETA (mm) ═════════
     Plano XY, eje Y a lo largo, y = 0 en el extremo del mango. El marco es un solo tubo doblado en horquilla. */
  const WSF = { largo: 686, ancho: 215, cuerda: 390, area: 500, minAncho: 7, maxCanto: 26, masa: 255 };
  const YT = 677.5, XS = 4.5, B_CAB = 10.5, B_VAR = 9.2, CANTO = 19, MANGO = 195;
  const FORMAS = {
    lagrima: { n: 'Lágrima', W: 99.5, L: 379, m: 0.72, puente: null },
    clasica: { n: 'Clásica', W: 100.5, L: 402, m: 0.55, puente: { y: 392, flecha: 17 } },
    hibrida: { n: 'Híbrida', W: 99.5, L: 386, m: 0.72, puente: { y: 343, flecha: 11 } },
  };
  const suave = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const memo = {};
  function marco(id) {
    if (memo[id]) return memo[id];
    const F = FORMAS[id], g = (t) => Math.sin(t) * Math.sin(t / 2) ** F.m; let gm = 0; for (let t = 0; t < Math.PI; t += 0.002) gm = Math.max(gm, g(t));
    const crudo = [];                                                  // mitad derecha, de la punta al extremo del mango
    for (let i = 0; i <= 900; i++) { const u = i / 900, t = Math.PI * (1 - u), x = F.W * Math.max(0, g(t)) / gm; crudo.push([Math.hypot(x, XS * suave((u - 0.45) / 0.35)), YT - F.L / 2 * (1 + Math.cos(t))]); }
    crudo.push([XS, 0]);
    const s = [0]; for (let i = 1; i < crudo.length; i++) s.push(s[i - 1] + Math.hypot(crudo[i][0] - crudo[i - 1][0], crudo[i][1] - crudo[i - 1][1]));
    const L = s[s.length - 1], N = 300, pts = [];
    for (let i = 0, j = 0; i <= N; i++) { const q = L * i / N; while (j < s.length - 2 && s[j + 1] < q) j++; const k = (q - s[j]) / (s[j + 1] - s[j]); pts.push([lerp(crudo[j][0], crudo[j + 1][0], k), lerp(crudo[j][1], crudo[j + 1][1], k)]); }
    const ds = L / N, mitad = pts.map(([x, y], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; if (i === 0) { tx = 1; ty = 0; }
      const l = Math.hypot(tx, ty); tx /= l; ty /= l;
      const enCab = 1 - suave((YT - F.L * 0.93 - y + 30) / 60);
      return { x, y, tx, ty, nx: -ty, ny: tx, th: Math.atan2(ty, tx), b: lerp(B_VAR, B_CAB, enCab), s: i * ds };   // n: normal en el plano, hacia fuera
    });
    /* borde interior de la zona de cuerdas, mitad derecha, de la punta al fondo */
    const pu = F.puente, dentro = []; let cruce = null;
    for (const p of mitad) {
      const x = p.x - p.nx * p.b / 2, y = p.y - p.ny * p.b / 2;
      if (pu && y < pu.y) { cruce = p; break; } if (x < 0.4 && y < YT - 60) break;
      dentro.push([Math.max(0, x), y]);
    }
    const puente = [];
    if (pu) { const xj = cruce.x; for (let i = 0; i <= 24; i++) { const x = xj * (1 - i / 24); puente.push([x, pu.y - 2 - pu.flecha * (1 - (x / xj) ** 2)]); } for (const [x, y] of puente) if (x < dentro[dentro.length - 1][0]) dentro.push([x, y + 4.5]); }
    else dentro.push([0, dentro[dentro.length - 1][1] - 2]);
    const pol = dentro.concat(dentro.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
    let area = 0; pol.forEach(([x, y], i) => { const [a, b] = pol[(i + 1) % pol.length]; area += x * b - a * y; }); area = Math.abs(area) / 200;
    const ancho = 2 * (Math.max(...mitad.map((p) => p.x + p.nx * p.b / 2)) + 1.1),                // con la cuerda que pasa por fuera
      yMin = Math.min(...dentro.map((p) => p[1])), yMax = dentro[0][1];
    return (memo[id] = { id, F, mitad, ds, L: 2 * L, pol, dentro, puente, area, ancho, yMin, yMax, cruce, largo: YT + B_CAB / 2 + 2.6 });          // con el protector
  }
  /* La horquilla completa (de un extremo del mango al otro) con el doblado a medias: k = 0 tubo recto, k = 1 raqueta. Conserva la longitud. */
  function horquilla(id, k = 1) {
    const M = marco(id), n = M.mitad.length, der = []; let x = 0, y = lerp(YT * 0.5, YT, k);
    for (let i = 0; i < n; i++) {
      const p = M.mitad[i], th = p.th * k, nx = -Math.sin(th), ny = Math.cos(th);
      der.push({ x, y, nx, ny, b: p.b, s: p.s }); const q = M.mitad[Math.min(n - 1, i + 1)], tm = (p.th + q.th) / 2 * k; x += Math.cos(tm) * M.ds; y += Math.sin(tm) * M.ds;
    }
    return der.slice(1).reverse().map((p) => ({ x: -p.x, y: p.y, nx: -p.nx, ny: p.ny, b: p.b, s: -p.s })).concat(der);
  }
  function corta(pol, px, py, dx, dy) {                                // intersecciones de la recta con el contorno: parámetros ordenados
    const r = []; for (let i = 0; i < pol.length; i++) { const [a, b] = pol[i], [c, d] = pol[(i + 1) % pol.length], ex = c - a, ey = d - b, q = dx * ey - dy * ex; if (Math.abs(q) < 1e-9) continue; const t = ((a - px) * ey - (b - py) * ex) / q, u = ((a - px) * dy - (b - py) * dx) / q; if (u >= 0 && u < 1) r.push(t); }
    return r.sort((a, b) => a - b);
  }
  const PATRONES = { '12x17': [12, 17], '14x18': [14, 18], '16x17': [16, 17], '16x19': [16, 19] };
  function cordaje(id, patron, abanico = false) {
    const M = marco(id), [m, n] = PATRONES[patron], h = m / 2, xo = 0.84 * (M.F.W - B_CAB / 2), largas = [], cruz = [];
    for (let i = 0; i < m; i++) {
      const lado = i % 2 ? -1 : 1, j = Math.floor(i / 2), x = lado * xo * ((j + 0.5) / (h - 0.5)) * (0.93 + 0.07 * j / (h - 1)), k = abanico ? 0.45 : 1;   // orden: del centro hacia fuera
      const px = x * (1 + k) / 2, py = (M.yMax + M.yMin) / 2, dx = x * (1 - k), dy = M.yMax - M.yMin, t = corta(M.pol, px, py, dx, dy);
      const a = t[0], b = t[t.length - 1]; largas.push({ a: [px + dx * a, py + dy * a], b: [px + dx * b, py + dy * b], lado, j });
    }
    const y1 = M.yMax - 17; let y0 = M.yMin + 12; while (corta(M.pol, 0, y0, 1, 0).slice(-1)[0] < 19) y0 += 1;
    for (let i = 0; i < n; i++) { const y = lerp(y1, y0, (i / (n - 1)) ** 1.06), t = corta(M.pol, 0, y, 1, 0); cruz.push({ a: [t[0], y], b: [t[t.length - 1], y] }); }
    const len = (q) => Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]), dentro = largas.concat(cruz).reduce((s, q) => s + len(q), 0);
    const lazos = (m + n) * 22;                                        // mm por fuera, de agujero a agujero (aprox.)
    return { largas, cruz, m, n, agujeros: 2 * (m + n), largo: (dentro + lazos) / 1000, masLarga: Math.max(...largas.map(len)), cruces: m * n };
  }

  /* ═════════ MASA, BALANCE Y CUERDAS ═════════ */
  const perimetro = (b) => { const a = b / 2 - 0.6, c = CANTO / 2 - 0.6, h = ((a - c) / (a + c)) ** 2; return Math.PI * (a + c) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))) * 1.07; };   // mm, caja redondeada
  const CAPA = 0.105;                                                  // mm por capa curada (100 g/m² de fibra)
  function ficha(P) {
    const fib = 1.02 - (P.wr ?? 35) / 100;                               // fracción de fibra en masa: el molde saca unos 2 puntos de resina y la fibra por capa no cambia
    const M = marco(P.forma), C = cordaje(P.forma, P.patron, P.abanico), rho = rhoLam(0.58) / 1000 * 0.67 / fib, lista = [];
    const pon = (id, n, m, y, I = 0) => lista.push({ id, n, m, y, I });
    let m = 0, my = 0, mI = 0;
    for (const p of M.mitad) { const capas = P.capas + (p.s < 190 ? P.punta : 0), dm = 2 * perimetro(p.b) * capas * CAPA * rho * M.ds; m += dm; my += dm * p.y; mI += dm * (p.y - 100) ** 2; }
    if (M.F.puente) { const dm = 2 * M.cruce.x * perimetro(9) * 6 * CAPA * rho; m += dm; my += dm * M.F.puente.y; mI += dm * (M.F.puente.y - 100) ** 2; }
    const desnudo = m; pon('marco', 'Marco de carbono', m, my / m, mI);
    const q = (mm, y, anch = 0) => mm * ((y - 100) ** 2 + anch ** 2 / 12);
    const mc = C.largo * 1000 * Math.PI * P.calibre ** 2 / 4 * 1.12 / 1000, yc = (M.yMax + M.yMin) / 2 + 12;
    for (const [id, n, mm, y, an] of [['pintura', 'Masilla, pintura y laca', 5, my / m, 600], ['ojales', 'Ojales y protector', 9, 560, 240], ['cuerda', 'Cuerda', mc, yc, M.yMax - M.yMin],
      ['espuma', 'Espuma del mango', 9, 97, 190], ['tapa', 'Tapa del mango', 4, 6, 10], ['grip', 'Cinta de agarre', P.grip === 'toalla' ? 18 : P.grip === 'sobregrip' ? 19 : 14, 100, 190]]) pon(id, n, mm, y, q(mm, y, an));
    const masa = lista.reduce((s, p) => s + p.m, 0), bal = lista.reduce((s, p) => s + p.m * p.y, 0) / masa, I = lista.reduce((s, p) => s + p.I, 0) / 1e5;   // g·mm² → kg·cm²
    return { lista, desnudo, masa, balance: bal, I, area: M.area, ancho: M.ancho, largo: M.largo, C, fibra: desnudo * fib, km: desnudo * fib / FIBRAS.T700S.rho / A_FIL / 1000,
      clase: bal < 350 ? 'cabeza ligera' : bal <= 360 ? 'equilibrada' : 'cabeza pesada',
      ok: M.largo <= WSF.largo && M.ancho <= WSF.ancho && M.area <= WSF.area && C.masLarga <= WSF.cuerda && masa <= WSF.masa };
  }
  function malla(P) {                                                  // tensión en kgf, calibre en mm
    const M = marco(P.forma), C = cordaje(P.forma, P.patron, P.abanico), F = P.tension * G, mu = Math.PI * (P.calibre / 2000) ** 2 * 1120;   // N, kg/m
    const eL = 2 * 0.84 * (M.F.W - 5) / (C.m - 1) / 1000, eC = (M.yMax - M.yMin - 40) / (C.n - 1) / 1000;
    const S = (F / eL + F / eC) / 2, sig = mu / eL + mu / eC, a = Math.sqrt(M.area / 1e4 / Math.PI);
    return { F, largas: C.m * F / 1000, cruzadas: C.n * F / 1000, esfuerzo: F / (Math.PI * (P.calibre / 2) ** 2), hz: 2.405 / (2 * Math.PI * a) * Math.sqrt(S / sig), C };
  }

  const api = { R, NA, G, BOLA, volPared, volAire, RHO, RECETA, mezcla, pellet, PSI, fuerzaCavidad, tempCentro, curaCaucho, moduloG, tension, presionAire, moleculasAire, BOLAS, rebote, vCaida, golpesParaCalentar, nivel, K_GEO,
    FIBRAS, A_FIL, mecha, volFibra, rhoLam, espesorCapa, capa, laminado, apilado, curaEpoxi, GEL, tgEpoxi, burbuja, WSF, YT, XS, CANTO, MANGO, B_CAB, FORMAS, marco, horquilla, PATRONES, cordaje, ficha, malla, perimetro, CAPA, clamp, lerp, suave };
  root.FAB = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
