/* Validación de src/core/30-trans.js. Ejecutar: python tests/referencias.py → node tests/validar.js */
const path = require('path');
const fs = require('fs');
const { tr: T } = require(path.join(__dirname, '../src/core/30-trans.js'));
const ref = require('./referencias.json');
let ok = 0, bad = 0;
const rows = [];
/* tolerancia mixta: |a−b| ≤ tol·(1+|b|) */
function chk(group, name, got, exp, tol = 1e-8) {
  const pass = Number.isFinite(got) && Math.abs(got - exp) <= tol * (1 + Math.abs(exp));
  pass ? ok++ : bad++;
  rows.push({ group, name, got, exp, tol: 'mix ' + tol, pass });
  if (!pass) console.log('FALLA', group, '·', name, 'obtenido', got, 'esperado', exp);
}
/* tolerancia relativa, para magnitudes muy pequeñas */
function rel(group, name, got, exp, tol = 1e-6) {
  const pass = Number.isFinite(got) && Math.abs(got - exp) <= tol * Math.abs(exp);
  pass ? ok++ : bad++;
  rows.push({ group, name, got, exp, tol: 'rel ' + tol, pass });
  if (!pass) console.log('FALLA', group, '·', name, 'obtenido', got, 'esperado', exp);
}
const SP = 'SciPy', LI = 'Literatura', ID = 'Identidad';
const PI = Math.PI;

/* ----- SciPy / NumPy ----- */
for (const k of Object.keys(ref.K)) rel(SP, `Constante ${k} (scipy.constants, CODATA)`, T.K[k], ref.K[k], 2e-8);
for (const q of ref.step2) q.t.forEach((t, i) => chk(SP, `Escalón 2.º orden ζ=${q.z}, muestra ${i}`, T.step2(t, q.wn, q.z), q.y[i], 1e-6));
ref.freq2.forEach((q, i) => { const h = T.freq2(q.w, q.wn, q.z); rel(SP, `Frecuencia 2.º orden ${i + 1}: módulo`, h.mag, q.mag); chk(SP, `Frecuencia 2.º orden ${i + 1}: fase`, h.ph, q.ph); });
ref.over.forEach((q) => chk(SP, `Sobrepaso ζ=${q.z}`, T.overshoot(q.z), q.os, 1e-6));
ref.flat.forEach((q) => chk(SP, `Banda plana ζ=${q.z}, ±${q.err * 100} %`, T.flatBand(q.z, q.err), q.r, 2e-3));
{
  const q = ref.fit, f = T.linfit(q.x, q.y);
  for (const k of ['a', 'b', 'ua', 'ub']) rel(SP, `Mínimos cuadrados: ${k}`, f[k], q[k], 1e-9);
}
ref.tq.forEach((q) => rel(SP, `t de Student ν=${q.nu}, p=${q.p}`, T.tQuantile(q.nu, q.p), q.t, 1e-5));
{
  const q = ref.gum, g = T.gum((x) => x[0] / x[1], [q.V, q.I], [q.uV, q.uI]);
  rel(SP, 'GUM numérico en R = V/I', g.uc, q.uc, 1e-6);
  const mc = T.monteCarlo((x) => x[0] / x[1], [q.V, q.I], [q.uV, q.uI], null, 200000);
  rel(SP, 'Monte Carlo en R = V/I frente a propagación lineal', mc.u, q.uc, 0.01);
}
ref.coil.forEach((q) => { const z = T.coilZ(q.w, ref.coilp).Z; chk(SP, `Impedancia de bobina móvil, ω=${q.w.toFixed(0)}: Re`, z[0], q.re); chk(SP, `… Im`, z[1], q.im); });
ref.bridge.forEach((q, i) => chk(SP, `Puente aleatorio ${i + 1}`, T.bridge(...q.R), q.v, 1e-12));
ref.pot.forEach((q, i) => chk(SP, `Potenciómetro con carga ${i + 1}`, T.pot(q.x, q.r), q.v, 1e-12));
{ const q = ref.cant; rel(SP, 'Deformación en voladizo (Mc/EI)', T.cantStrain(q.F, q.L, q.x, q.b, q.h, q.E), q.eps, 1e-12); }
ref.rtdinv.forEach((q) => chk(SP, `RTD inversa en ${q.t} °C`, T.rtdInv(q.R), q.t, 1e-7));
{
  const q = ref.sh, c = T.shFit(q.pts);
  c.forEach((v, i) => rel(SP, `Steinhart-Hart: coeficiente ${'ABC'[i]}`, v, q.c[i], 1e-8));
  chk(SP, 'Steinhart-Hart: temperatura interpolada', T.shTemp(q.R, c), q.t, 1e-8);
}
{ const q = ref.ntclin; rel(SP, 'Resistencia de linealización NTC (inflexión)', T.ntcLinR(q.tm, q.R25, q.B), q.Rp, 1e-4); }
ref.level.forEach((q) => rel(SP, `Sensor de nivel capacitivo h=${q.h} m`, T.cLevel(q.h, q.L, q.a, q.b, q.er), q.C, 1e-10));
ref.dip.forEach((q) => { rel(SP, `Flujo del dipolo en z=${q.z}`, T.dipoleFlux(q.z, q.a, q.m), q.flux, 1e-8); rel(SP, `Fem inducida en z=${q.z}`, T.dipoleEmf(q.z, q.v, q.a, q.m, q.N), q.emf, 1e-5); });
{ const q = ref.plate; rel(SP, 'Placa circular empotrada: flecha central (BVP)', T.plate(q.p, q.a, q.h, q.E, q.nu).w0, q.w0, 1e-4); }
ref.butter.forEach((q) => rel(SP, `Butterworth orden ${q.n}`, T.butter(q.f, q.fc, q.n), q.mag, 1e-9));
ref.alias.forEach((q) => chk(SP, `Alias de ${q.f} Hz muestreando a ${q.fs} Hz (FFT)`, T.alias(q.f, q.fs), q.fa, 1e-6));
chk(SP, 'SNR de cuantización de 10 bits (simulada)', T.snrIdeal(ref.snr.bits), ref.snr.db, 2e-3);
{ const q = ref.motor, m = T.motor(q.V, q.load, q.p); rel(SP, 'Motor CC: velocidad de régimen', m.w, q.w); rel(SP, 'Motor CC: corriente de régimen', m.I, q.I); }
{ const q = ref.ts; rel(SP, 'Altavoz: resonancia = pico de |Z|', T.thiele(q.p).fs, q.fs, 1e-5); }
{ const q = ref.orifice; rel(SP, 'Placa de orificio (Bernoulli + continuidad)', T.orifice(q.dp, q.d, q.D, q.rho, q.Cd), q.Q, 1e-9); }

/* ----- Literatura: tablas publicadas ----- */
/* IEC 60751, Pt100 (Ω, redondeo a 0,01) */
for (const [t, R] of [[-200, 18.52], [-100, 60.26], [0, 100], [100, 138.51], [200, 175.86], [400, 247.09], [600, 313.71], [850, 390.48]]) chk(LI, `Pt100 IEC 60751 a ${t} °C`, T.rtd(t), R, 0.0051 / (1 + R));
/* Tablas NIST ITS-90 (mV, 3 decimales) */
for (const [ty, t, E] of [['K', -200, -5.891], ['K', -100, -3.554], ['K', 100, 4.096], ['K', 200, 8.138], ['K', 500, 20.644], ['K', 1000, 41.276], ['K', 1372, 54.886],
  ['J', -210, -8.095], ['J', -100, -4.633], ['J', 100, 5.269], ['J', 200, 10.779], ['J', 500, 27.393], ['J', 760, 42.919],
  ['T', -200, -5.603], ['T', -100, -3.379], ['T', 100, 4.279], ['T', 200, 9.288], ['T', 400, 20.872]]) {
  const pass = Math.abs(T.tcEmf(ty, t) - E) <= 0.00051;
  pass ? ok++ : bad++;
  rows.push({ group: LI, name: `Termopar ${ty} a ${t} °C (tabla NIST)`, got: T.tcEmf(ty, t), exp: E, tol: 'abs 0.0005 mV', pass });
  if (!pass) console.log('FALLA tabla', ty, t, T.tcEmf(ty, t), E);
}
/* Ida y vuelta: polinomio directo → inverso de NIST, dentro del error declarado (±0,06 °C) */
for (const [ty, lo, hi] of [['J', -200, 1200], ['K', -200, 1370], ['T', -200, 400]]) {
  const top = ty === 'J' ? 760 : hi; /* el directo J implementado llega a 760 °C */
  let max = 0;
  for (let t = lo; t <= top; t += 1) max = Math.max(max, Math.abs(T.tcTemp(ty, T.tcEmf(ty, t)) - t));
  const pass = max <= 0.065;
  pass ? ok++ : bad++;
  rows.push({ group: LI, name: `Termopar ${ty}: directo ↔ inverso en ${lo}…${top} °C, error máximo (°C)`, got: max, exp: 0, tol: 'abs 0.065', pass });
  if (!pass) console.log('FALLA ida y vuelta', ty, max);
}
chk(LI, 'Pendiente de Nernst a 25 °C (59,16 mV/pH)', T.nernstSlope(25) * 1000, 59.16, 1e-4);
chk(LI, 'Velocidad del sonido en aire a 20 °C (≈343,2 m/s)', T.soundAir(20), 343.2, 2e-4);
chk(LI, 'Ruido Johnson de 1 kΩ a 300 K (≈4,07 nV/√Hz)', T.johnson(1000, 300, 1) * 1e9, 4.07, 1e-3);
chk(LI, 'SNR ideal de 12 bits: 6,02N + 1,76 dB', T.snrIdeal(12), 6.0206 * 12 + 1.7609, 1e-5);
chk(LI, 'Responsividad ideal a 1240 nm ≈ 1 A/W', T.responsivity(1239.84198e-9, 1), 1, 1e-8);

/* ----- Identidades ----- */
for (const d of [0.001, 0.01, 0.1]) {
  chk(ID, `Cuarto de puente: −δ/(4+2δ), δ=${d}`, T.bridgeCfg('quarter', d), d / (4 + 2 * d), 1e-12);
  chk(ID, `Medio puente lineal: δ/2, δ=${d}`, T.bridgeCfg('half', d), d / 2, 1e-12);
  chk(ID, `Puente completo lineal: δ, δ=${d}`, T.bridgeCfg('full', d), d, 1e-12);
}
for (let n = 0; n < 1024; n += 101) chk(ID, `Gray ida y vuelta ${n}`, T.grayInv(T.gray(n)), n, 0);
{
  let one = 1;
  for (let n = 0; n < 1023; n++) { const x = T.gray(n) ^ T.gray(n + 1); if (x & (x - 1)) one = 0; }
  chk(ID, 'Gray: códigos vecinos difieren en un solo bit (10 bits)', one, 1, 0);
  const seq = [0, 1, 3, 2];
  let pos = 0;
  for (let i = 1; i <= 40; i++) pos += T.quad(seq[(i - 1) % 4], seq[i % 4]);
  chk(ID, 'Cuadratura ×4: 40 transiciones = 40 cuentas', pos, 40, 0);
  chk(ID, 'Cuadratura: salto de dos estados es inválido', T.quad(0, 3) === null ? 1 : 0, 1, 0);
  const t = T.transit(2.5, 1480, 0.1, PI / 4);
  chk(ID, 'Tiempo de tránsito: recupera v sin conocer c', T.transitV(t.down, t.up, 0.1, PI / 4), 2.5, 1e-9);
  chk(ID, 'Termopar: unión de medida = referencia → 0 V', T.tcCompensate('K', 0, 25), 25, 3e-3);
  chk(ID, 'NTC beta: ida y vuelta', T.ntcInv(T.ntc(63, 10000, 3950), 10000, 3950), 63, 1e-10);
  const u = new Array(20000).fill(0.37), y = T.sigmaDelta(u);
  chk(ID, 'Sigma-delta: la media de los bits es la entrada', T.mean(y), 0.37, 2e-4);
  chk(ID, 'Geófono: respuesta plana muy por encima de fn', T.geophone(1000, 1, 0.7), 1, 1e-3);
  chk(ID, 'Welch-Satterthwaite: una sola fuente conserva ν', T.welch([0.3], [9]), 9, 1e-12);
  chk(ID, 'Sin autocalentamiento a corriente cero', T.selfHeat((x) => T.rtd(x), 20, 0, 0.002), 0, 0);
}

if (fs.existsSync(path.join(__dirname, 'numeros.js'))) require('./numeros.js')(chk, rel, T);
console.log(`${ok} de ${ok + bad} pruebas superadas`);
fs.writeFileSync(path.join(__dirname, 'resultados.json'), JSON.stringify({ ok, bad, fecha: new Date().toISOString().slice(0, 10), rows }));
process.exit(bad ? 1 : 0);
