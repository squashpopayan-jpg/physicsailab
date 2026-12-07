/* node test/engine.test.js — comprueba que lo que se puede medir devuelve la física esperada en los 24 bancos. */
const assert = require('assert');
const E = require('../src/engine.js');
let n = 0;
const casi = (a, b, tol, msg) => { n++; assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${msg}: ${a} ≠ ${b}`); };
const entre = (x, lo, hi, msg) => { n++; assert.ok(x >= lo && x <= hi, `${msg}: ${x} fuera de [${lo}, ${hi}]`); };

casi(E.ebullicion(101.325), 100, 5e-4, 'ebullición a nivel del mar');
casi(E.rhoAgua(20), 0.998207, 2e-5, 'agua a 20 °C');
casi(E.rhoHg(20), 13.546, 5e-4, 'mercurio a 20 °C');
casi(E.gammaAgua(20), 0.07275, 0.003, 'tensión superficial del agua a 20 °C');

for (let k = 1; k <= 24; k++) {
  const b = E.banco(k), Tw = b.Tamb, rw = E.rhoAgua(Tw);
  entre(b.Teb, 93.5, 95, 'ebullición en Popayán');
  // 1. sólidos: los tres métodos dan el mismo volumen y caben en la probeta (Ø 37 mm) y en la balanza (600 g)
  for (const s of b.solidos) {
    casi(E.empuje(s, rw) / rw, s.V, 1e-12, 'volumen por Arquímedes');
    entre(s.V, 7, 30, 'volumen en la probeta de 250 mL');
    entre(Math.hypot(s.dim[0], s.dim[1] || 0) * (s.forma === 'prisma' ? 1 : 0) + (s.forma !== 'prisma' ? s.dim[0] : 0), 0, 37, 'cabe en la probeta');
    entre(b.vaso + b.agua + s.m, 0, 600, 'capacidad de la balanza');
    n++; assert.ok(!E.flota(s, rw), 'ningún sólido flota en agua');
  }
  // 2. líquidos: al menos dos sólidos sirven para todos los líquidos y la densidad se recupera
  for (const L of b.liquidos) {
    const hunden = b.solidos.filter((s) => !E.flota(s, L.rho));
    n++; assert.ok(hunden.length >= 2, 'sólidos útiles para ' + L.nom);
    casi(E.empuje(hunden[0], L.rho) / hunden[0].V, L.rho, 1e-12, 'densidad del líquido');
  }
  // 3. tensión superficial: radio por mercurio y altura de Jurin medibles
  for (const c of b.capilares) {
    casi(E.radioHg(E.masaHg(c.r, 40, Tw), 40, Tw), c.r, 1e-12, 'radio por mercurio');
    entre(E.masaHg(c.r, 25, Tw), 0.003, 1, 'masa de Hg medible en la balanza analítica');
    const h = E.jurin(E.gammaAgua(Tw), c.theta, rw, c.r);
    entre(h, 15, 75, 'altura capilar legible con regla');
    casi(rw * 1000 * E.G * (c.r / 1000) * (h / 1000) / 2, E.gammaAgua(Tw) * Math.cos(c.theta * Math.PI / 180), 1e-9, 'Jurin invertida');
  }
  // 4. viscosidad: tiempos cronometrables, régimen de Stokes y la fórmula de la guía recupera η
  for (const t of b.tubos) for (const d of b.balines) {
    const v = E.vLimite(d, b.rhoAcero, t);
    entre(50 / v, 8, 80, 'tiempo en 50 cm (' + t.nom + ')');
    entre(E.reynolds(d, v, t), 0, 0.5, 'Reynolds');
    casi(E.etaLadenburg(d, b.rhoAcero, t.rho, v, t.D), t.eta, 0.02, 'η con corrección de Ladenburg (≈1 % sobre Faxén)');
  }
  // 5. elasticidad
  const { res1, res2, banda } = b.resortes, F = (g) => g / 1000 * E.G;
  entre(res1.k, 15, 35, 'k resorte 1'); entre(res2.k, 6, 15, 'k resorte 2');
  casi((E.largo(res1, F(250)) - E.largo(res1, F(50))) / 1000, (F(250) - F(50)) / res1.k, 1e-9, 'Hooke resorte 1');
  n++; assert.ok(F(250) < res2.lim, 'resorte 2 elástico hasta 250 g');
  n++; assert.ok(E.largo(res1, 0) === res1.L0, 'resorte cerrado: tensión inicial');
  entre(E.largo(banda, F(300)) / banda.L0, 1.4, 3, 'banda a 300 g');
  n++; assert.ok(E.largo(banda, F(150), 0, 0.5) > E.largo(banda, F(150)), 'histéresis de la banda');
  const p1 = E.largo(banda, F(100)) - E.largo(banda, F(50)), p2 = E.largo(banda, F(300)) - E.largo(banda, F(250));
  n++; assert.ok(Math.abs(p2 / p1 - 1) > 0.1, 'la banda no es lineal');
  // 6. dilatación: a los 5 min de vapor la varilla está a la temperatura del vapor
  const z = { Tagua: b.Tgrifo, Tvar: b.Tamb, Tvap: b.Tamb };
  let t = 0; while (z.Tagua < b.Teb - 1e-6) { E.pasoDilatacion(z, b, 1, true); t++; }
  entre(t, 200, 420, 'minutos hasta hervir (s)');
  E.pasoDilatacion(z, b, 300, true);
  entre(b.Teb - z.Tvar, 0, 0.6, 'varilla a la temperatura del vapor');
  for (const v of b.varillas) entre(E.dilatacion(v, z.Tvar, b.Tamb), 0.4, 1.4, 'ΔL en el comparador (mm)');
  // 7. método de mezclas: recupera C con las pérdidas reales del calorímetro
  const c = { mw: 0, Tw: b.Tamb, Tc: b.Tamb, Tth: b.Tamb, Te: b.Tamb };
  E.verter(c, 100, b.Tgrifo); E.pasoCalorimetro(c, b, 120, true);
  const Tf = c.Tth, Th = b.Teb - 0.4;
  E.verter(c, 150, Th); E.pasoCalorimetro(c, b, 40, true);
  const Teq = c.Tth, Cest = 150 * (Th - Teq) / (Teq - Tf) - 100;
  entre((Cest - b.cal.C) / b.cal.C, -0.03, 0.12, 'C por el método de mezclas');
  // 8. equivalente mecánico: 20 min con agitación dan J algo mayor que 4,186 por las pérdidas
  const j = { mw: 0, Tw: b.Tamb, Tc: b.Tamb, Tth: b.Tamb, Te: b.Tamb };
  E.verter(j, 200, b.Tgrifo); E.pasoCalorimetro(j, b, 60, true);
  const T0 = j.Tth; let W = 0;
  for (let s = 0; s < 1200; s++) { const V = E.tension(6, s, k), I = V / E.resistencia(b, j.Tw); W += V * I; E.pasoCalorimetro(j, b, 1, true, V * I); }
  E.pasoCalorimetro(j, b, 20, true);
  entre(j.Tth - T0, 8, 25, 'ΔT en 20 min');
  entre(W / ((200 + b.cal.C) * (j.Tth - T0)) / E.CAL, 1.0, 1.06, 'J / 4,186');
}
casi(+E.dmm(6.0, 0, 0), 6, 0, 'multímetro');
console.log(n + ' comprobaciones correctas');
