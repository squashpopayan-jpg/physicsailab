/* node test/engine.test.js — comprueba que lo que se puede medir devuelve la física esperada. */
const assert = require('assert');
const E = require('../src/engine.js');
let n = 0;
const casi = (a, b, tol, msg) => { n++; assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${msg}: ${a} ≠ ${b}`); };
const g = E.G_POPAYAN;

casi(E.periodoSimple(1, 0, 0.001), 2 * Math.PI * Math.sqrt(1 / g), 1e-6, 'péndulo pequeño');
casi(E.periodoSimple(1, 0, Math.PI / 4) / E.periodoSimple(1, 0, 0.001), 1.03997, 1e-4, 'amplitud 45°');

for (let k = 1; k <= 24; k++) {
  const b = E.banco(k);
  // péndulo físico: T²L = (4π²/g)(L² + (a²+b²)/12)
  const a = b.barra.largo / 100, an = b.barra.ancho / 100, y = (L) => E.periodoFisico(a, an, L, 1e-4) ** 2 * L;
  casi(4 * Math.PI ** 2 * (0.4 ** 2 - 0.1 ** 2) / (y(0.4) - y(0.1)), g, 1e-6, 'g del péndulo físico');
  // torsión: método dinámico reproduce K y G
  const T = b.torsion;
  for (const m of Object.values(T.mat)) {
    const K = E.constanteK(m.G, m.d, T.l / 100), P = (x) => E.periodoTorsion(K, T.I0, T.m / 1000, x), M = T.m / 1000;
    casi(8 * Math.PI ** 2 * M * (0.18 ** 2 - 0.06 ** 2) / (P(0.18) ** 2 - P(0.06) ** 2), K, 1e-9, 'K dinámico');
    n++; assert.ok(P(0.18) > 0.8 && P(0.18) < 6, 'periodo cronometrable');
    n++; assert.ok(0.2 * g * 0.1 / K < 3.2, 'ángulo estático menor de 180°');
  }
  // cuerda: la amplitud es máxima en los modos
  const L = 1.2, v = E.velocidad(200, b.mu);
  for (let nm = 1; nm <= 6; nm++) {
    const f = E.fModo(nm, L, 200, b.mu), x = L / (2 * nm), A = (ff) => E.onda(x, L, ff, v, 1).amp;
    n++; assert.ok(A(f) > 2 * A(f * 1.04) && A(f) > 2 * A(f * 0.96), 'resonancia modo ' + nm);
  }
  casi(E.estrobo(40, 40).q, 1, 0, 'estrobo a f');
  casi(E.estrobo(40, 80).q, 2, 0, 'estrobo al doble: dos imágenes');

  // circuitos: Kirchhoff y reglas
  const R = b.R, med = (t, m, p) => E.medirCircuito(t, R, 12, m, p).valor;
  casi(med('serie', 'V', 'R1') + med('serie', 'V', 'R2') + med('serie', 'V', 'R3'), 12, 0.002, 'mallas serie');
  casi(med('serie', 'mA', 'R2'), 12000 / (R.R1 + R.R2 + R.R3), 0.004, 'corriente serie');
  casi(med('paralelo', 'mA', 'fuente'), med('paralelo', 'mA', 'R1') + med('paralelo', 'mA', 'R2') + med('paralelo', 'mA', 'R3'), 0.02, 'nodos paralelo');
  casi(med('mixto', 'mA', 'R2'), 12000 / (R.R1 + R.R2 * R.R3 / (R.R2 + R.R3)) * R.R3 / (R.R2 + R.R3), 0.006, 'divisor de corriente');
  n++; assert.ok(Math.abs(med('serie', 'mAp', 'fuente')) > 400, 'amperímetro en la fuente quema fusible');

  // ley de Ohm: todos los valores de las tablas se alcanzan con 0–15 V
  for (const [r, vmax] of [[1000, 9], [2000, 12], [3000, 13.5], [4000, 14.5]]) {
    const o = E.ohm(15, R.Rp, r, true);
    n++; assert.ok(o.VAB >= vmax, `V_AB ${vmax} V con ${r} Ω`);
    casi(o.VAB / o.I, r, 1e-9, 'V/I');
  }
  // imanes: separación decreciente y positiva
  let m = b.iman.m, prev = E.separacion(m, b.iman.C);
  for (const w of b.iman.arandelas) { m += w; const d = E.separacion(m, b.iman.C); n++; assert.ok(d > 5 && d < prev); prev = d; }
  // transformador: orden aire < recto < U < cerrado y nunca gana energía
  const V = ['aire', 'recto', 'u', 'cerrado'].map((c) => E.vSecundario(9, 400, 400, c, 0.5, b.k));
  n++; assert.ok(V[0] < V[1] && V[1] < V[2] && V[2] < V[3] && V[3] < 9, 'orden de núcleos ' + V);
  n++; assert.ok(E.vSecundario(9, 400, 400, 'aire', 2.5, b.k) < V[0], 'separar baja V2');
}
casi(+E.dmm(12.0, 0, 0), 12, 0, 'multímetro');
console.log(n + ' comprobaciones correctas');
