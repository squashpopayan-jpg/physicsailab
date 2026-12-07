/* Física de las 8 prácticas del Laboratorio de Fluidos. Sin DOM: se prueba con node (test/engine.test.js).
   Unidades: las del laboratorio (g, cm³, mm, °C, cal, s), salvo donde el nombre diga otra cosa. */
const E = (() => {
  const G = 9.7765; // m/s², Popayán (lat. 2,44° N, 1740 m)
  const CAL = 4.186; // J/cal
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- propiedades de tabla ---------- */
  const rhoAgua = (T) => 0.99997495 * (1 - (T - 3.983035) ** 2 * (T + 301.797) / (522528.9 * (T + 69.34881))); // g/cm³ (Tanaka 2001)
  const rhoHg = (T) => 13.5951 / (1 + 1.82e-4 * T); // g/cm³
  const gammaAgua = (T) => (75.64 - 0.1385 * T) / 1000; // N/m
  const ebullicion = (kPa) => 1730.63 / (8.07131 - Math.log10(kPa * 7.50062)) - 233.426; // Antoine, °C
  const MATERIALES = { aluminio: 2.70, latón: 8.50, cobre: 8.96, hierro: 7.87, PVC: 1.38, acrílico: 1.19 }; // g/cm³
  const FORMAS = ['cilindro', 'prisma', 'cilindro', 'esfera'];
  const LIQUIDOS = { etanol: 0.789, 'aceite vegetal': 0.918, ACPM: 0.845, salmuera: 1.10, glicerina: 1.261 }; // g/cm³ a 20 °C
  const ALFAS = { aluminio: 23.1e-6, latón: 19.0e-6, cobre: 16.6e-6, acero: 11.7e-6 }; // 1/°C
  /* viscosos: ρ (g/cm³), η a 20 °C (Pa·s) y caída exponencial con T */
  const VISCOSOS = { glicerina: { rho: 1.261, eta: 1.412, b: 0.0905 }, 'aceite de ricino': { rho: 0.961, eta: 0.986, b: 0.078 } };

  const volumen = (forma, d) => (forma === 'cilindro' ? Math.PI * d[0] ** 2 * d[1] / 4 : forma === 'prisma' ? d[0] * d[1] * d[2] : Math.PI * d[0] ** 3 / 6) / 1000; // mm → cm³

  /* Equipo de cada banco (1–24): lo que el estudiante NO conoce y debe medir. */
  function banco(n) {
    const r = rng(n * 7919 + 29), u = (c, d) => c * (1 + d * (2 * r() - 1));
    const mezclar = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const Tamb = u(21, 0.08), kPa = u(82.1, 0.004);
    const solidos = mezclar(Object.keys(MATERIALES)).slice(0, 4).map((mat, i) => {
      const forma = FORMAS[i];
      const dim = forma === 'cilindro' ? [u(25.4, 0.02), u(i ? 30 : 38, 0.08)] : forma === 'prisma' ? [u(20, 0.03), u(20, 0.03), u(45, 0.05)] : [u(25.4, 0.01)];
      const V = volumen(forma, dim), rho = MATERIALES[mat] * u(1, 0.01);
      return { forma, dim, mat, rho, V, m: rho * V };
    });
    const viscosos = mezclar(Object.keys(VISCOSOS));
    const ricino = u(1, 0.05), agua = r() * 2.5; // envejecimiento del aceite y % de agua en la glicerina
    return {
      n, Tamb, kPa, Teb: ebullicion(kPa),
      termo: (r() - 0.5) * 0.4, // error de calibración de los termómetros (°C)
      // 1 y 2 densidades
      solidos, vaso: u(160, 0.05), agua: u(200, 0.05),
      liquidos: mezclar(Object.keys(LIQUIDOS)).slice(0, 3).map((nom) => ({ nom, rho: LIQUIDOS[nom] * u(1, 0.004) })),
      // 3 tensión superficial
      capilares: [0.25, 0.4, 0.6].map((r0) => ({ r: u(r0, 0.1), mv: u(0.9 + r0, 0.15), theta: r() * 14 })),
      // 4 viscosidad
      tubos: viscosos.map((nom) => {
        const v = VISCOSOS[nom], w = nom === 'glicerina' ? agua : 0;
        return { nom, D: u(36, 0.04), rho: v.rho * (1 - 0.0021 * w), eta: v.eta * Math.exp(-v.b * (Tamb - 20)) * (nom === 'glicerina' ? Math.exp(-0.105 * w) : ricino) };
      }),
      rhoAcero: u(7.80, 0.004), balines: Array.from({ length: 10 }, () => u(3.175, 0.003)),
      // 5 elasticidad
      resortes: {
        res1: (() => { const d = u(0.8, 0.02), D = u(12, 0.03), N = 100, Gm = u(79.3e9, 0.02); return { tipo: 'resorte', d, D, N, k: Gm * (d / 1000) ** 4 / (8 * N * (D / 1000) ** 3), F0: u(0.12, 0.3), L0: N * d + 1.6 * D, ms: Math.PI * D * N * Math.PI * d * d / 4 * 7.85e-3, lim: 6, paso: d }; })(),
        res2: (() => { const d = u(0.5, 0.03), D = u(10, 0.03), N = 60, p = u(1.25, 0.04), Gm = u(79.3e9, 0.02); return { tipo: 'resorte', d, D, N, k: Gm * (d / 1000) ** 4 / (8 * N * (D / 1000) ** 3), F0: 0, L0: N * p + 1.6 * D, ms: Math.PI * D * N * Math.PI * d * d / 4 * 7.85e-3, lim: u(2.6, 0.05), paso: p }; })(),
        banda: { tipo: 'banda', L0: u(100, 0.03), a: u(3.0, 0.05), e: u(1.5, 0.06), Ey: u(1.6e6, 0.12), ms: 0.5, lim: 9 },
      },
      // 6 dilatación
      varillas: mezclar(Object.keys(ALFAS)).slice(0, 3).map((mat) => ({ mat, alfa: ALFAS[mat] * u(1, 0.02), L0: u(700, 0.006) })),
      // 7 y 8 calorimetría
      cal: (() => { const m = u(150, 0.06); return { m, C: m * u(0.2, 0.12), kl: u(0.02, 0.2) }; })(),
      Tgrifo: Tamb - u(2.5, 0.3),
      R0: u(3.0, 0.05), dmm: { v: (r() - 0.5) * 0.006, i: (r() - 0.5) * 0.01 },
    };
  }

  /* ---------- 1 y 2. Arquímedes ---------- */
  /* lectura de la balanza tarada con el vaso: masa de líquido desalojado (g); si el sólido flota, todo su peso */
  function empuje(s, rhoL) { return s.rho > rhoL ? rhoL * s.V : s.m; }
  const flota = (s, rhoL) => s.rho <= rhoL;
  /* fracción sumergida de un sólido que flota */
  const fraccion = (s, rhoL) => Math.min(1, s.rho / rhoL);

  /* ---------- 3. tensión superficial ---------- */
  const masaHg = (rmm, Lmm, T) => rhoHg(T) * Math.PI * rmm * rmm * Lmm / 1000; // g
  const radioHg = (mg, Lmm, T) => Math.sqrt(mg * 1000 / (rhoHg(T) * Math.PI * Lmm)); // mm
  /* ley de Jurin: altura (mm) */
  const jurin = (gamma, thetaGrados, rho, rmm) => 2 * gamma * Math.cos(thetaGrados * Math.PI / 180) / (rho * 1000 * G * rmm / 1000) * 1000;

  /* ---------- 4. viscosidad ---------- */
  /* velocidad límite (cm/s) de un balín de diámetro dmm en el tubo; corrección de pared de Faxén */
  function vLimite(dmm, rhoS, tubo) {
    const r = dmm / 2000, x = dmm / tubo.D;
    const vs = 2 * r * r * G * (rhoS - tubo.rho) * 1000 / (9 * tubo.eta);
    return vs * (1 - 2.104 * x + 2.09 * x ** 3 - 0.95 * x ** 5) * 100;
  }
  /* lo que haría el estudiante con la corrección de Ladenburg de la guía (ρ en g/cm³, v en cm/s) */
  const etaLadenburg = (dmm, rhoS, rhoL, vcm, Dmm) => 2 * (dmm / 2000) ** 2 * G * (rhoS - rhoL) * 1000 / (9 * vcm / 100 * (1 + 2.4 * dmm / Dmm));
  const masaBalin = (dmm, rhoS) => rhoS * Math.PI * dmm ** 3 / 6000;
  const reynolds = (dmm, vcm, tubo) => tubo.rho * 1000 * vcm / 100 * dmm / 1000 / tubo.eta;

  /* ---------- 5. elasticidad ---------- */
  /* largo (mm) del elemento con la fuerza F (N) colgada; q = carga/carga máxima al descargar (histéresis de la banda) */
  function largo(e, F, set = 0, q = 1) {
    if (e.tipo === 'resorte') return e.L0 + set + Math.max(0, F + e.ms * G / 2000 - e.F0) / e.k * 1000;
    const A = e.a * e.e * 1e-6, f = (l) => e.Ey * A / 3 * (l - 1 / (l * l));
    const Fe = F / (1 - 0.35 * q * (1 - q)); // rama de descarga: se estira más con la misma fuerza
    let lo = 1, hi = 8;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) < Fe) lo = m; else hi = m; }
    return (e.L0 + set) * lo;
  }

  /* ---------- 6. dilatación ---------- */
  /* z = { Tagua, Tvar, Tvap } ; avanza dt segundos del laboratorio */
  function pasoDilatacion(z, b, dt, estufa) {
    const n = Math.ceil(dt / 0.5), h = dt / n;
    for (let i = 0; i < n; i++) {
      if (estufa) z.Tagua = Math.min(b.Teb, z.Tagua + 0.26 * h); else z.Tagua -= (z.Tagua - b.Tamb) * h / 1500;
      const vapor = estufa && z.Tagua >= b.Teb - 1e-6;
      const sale = vapor ? b.Teb - 0.15 : b.Tamb + (z.Tagua - b.Tamb) * 0.18; // lo que llega a la varilla
      z.Tvar += (sale - z.Tvar) * h / (vapor ? 50 : 400);
      z.Tvap += ((vapor ? b.Teb - 0.15 : b.Tamb + (z.Tagua - b.Tamb) * 0.3) - z.Tvap) * h / 8;
    }
    return z;
  }
  const dilatacion = (v, T, Tamb) => v.alfa * v.L0 * (T - Tamb); // mm

  /* ---------- 7 y 8. calorímetro ---------- */
  /* z = { mw (g de agua), Tw, Tc (vaso y accesorios), Tth (termómetro), Te (resistencia) }; P en W */
  function pasoCalorimetro(z, b, dt, agita, P = 0) {
    const Ce = 1, C = b.cal.C - Ce, kw = agita ? 6 : 1.2, ke = 2, kl = b.cal.kl, tau = agita ? 4 : 14;
    const n = Math.ceil(dt / 0.2), h = dt / n;
    for (let i = 0; i < n; i++) {
      if (z.mw > 0) {
        const q = kw * (z.Tw - z.Tc) * h, qe = ke * (z.Te - z.Tw) * h;
        z.Te += (P / CAL * h - qe) / Ce;
        z.Tw += (qe - q) / z.mw;
        z.Tc += (q - kl * (z.Tc - b.Tamb) * h) / C;
      } else { z.Tc -= kl * (z.Tc - b.Tamb) * h / C; z.Te = z.Tc; }
      z.Tth += ((z.mw > 0 ? z.Tw : z.Tc) - z.Tth) * h / tau;
    }
    return z;
  }
  const verter = (z, m, T) => { z.Tw = z.mw > 0 ? (z.mw * z.Tw + m * T) / (z.mw + m) : T; z.mw += m; if (z.mw === m) z.Te = T; return z; };
  /* resistencia de nicromo: sube un poco con la temperatura */
  const resistencia = (b, T) => b.R0 * (1 + 1.7e-4 * (T - 20));
  /* tensión de la fuente con la variación lenta de la red (V rms) */
  const tension = (Vset, tl, n) => Vset * (1 + 0.006 * Math.sin(2 * Math.PI * tl / 410 + n) + 0.003 * Math.sin(2 * Math.PI * tl / 97 + 2 * n));

  /* lectura de un multímetro de 6000 cuentas: devuelve texto */
  function dmm(valor, err, ruido) {
    const a = Math.abs(valor);
    if (!isFinite(valor)) return 'OL';
    const dec = a < 6 ? 3 : a < 60 ? 2 : a < 600 ? 1 : 0, paso = Math.pow(10, -dec);
    const x = valor * (1 + err) + ruido * paso;
    return (Math.abs(x) < paso / 2 ? 0 : x).toFixed(dec);
  }

  return { G, CAL, rng, rhoAgua, rhoHg, gammaAgua, ebullicion, MATERIALES, LIQUIDOS, ALFAS, VISCOSOS, volumen, banco, empuje, flota, fraccion, masaHg, radioHg, jurin, vLimite, etaLadenburg, masaBalin, reynolds, largo, pasoDilatacion, dilatacion, pasoCalorimetro, verter, resistencia, tension, dmm };
})();
if (typeof module !== 'undefined') module.exports = E;
