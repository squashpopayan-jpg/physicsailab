// node test/physics.test.js
const assert = require('assert');
const P = require('../src/physics.js'), D = require('../src/data.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

for (const rpm of [1500, 3000, 4500, 6000]) {
  const r = P.nip({ rpmTop: rpm, rpmBot: rpm });
  ok(!r.stuck && r.v > 0, 'sale');
  ok(r.v <= rpm * P.RPM * 0.05 * 1.12, 'no supera apreciablemente el borde de la rueda');
  ok(Math.abs(r.spin) < 1e-6, 'ruedas iguales: sin efecto');
  ok(r.Eball < r.Ewheels, 'energía: la pelota recibe menos de lo que pierden las ruedas');
}
ok(P.nip({ rpmTop: 4000, rpmBot: 3000 }).spin > 5, 'superior más rápida = liftado');
ok(P.nip({ rpmTop: 3000, rpmBot: 4000 }).spin < -5, 'inferior más rápida = cortado');
ok(P.nip({ rpmTop: 4000, rpmBot: 4000, mu: 0.15 }).stuck, 'sin fricción no muerde');
ok(P.nip({ rpmTop: 4000, rpmBot: 4000, gap: 0.045 }).stuck, 'separación mayor que la pelota: no hay contacto');
ok(P.nip({ rpmTop: 6000, rpmBot: 6000, gap: 0.028 }).v > P.nip({ rpmTop: 6000, rpmBot: 6000, gap: 0.034 }).v, 'más compresión, más velocidad límite');
const m = P.nip({ rpmTop: 5000, rpmBot: 5000, kf: 2.2 }).v;
ok(Math.abs(P.calibrate(m, { rpmTop: 5000, rpmBot: 5000 }) - 2.2) < 0.05, 'la calibración recupera k_f');
ok(P.calibrate(60, { rpmTop: 3000, rpmBot: 3000 }) === null, 'velocidad imposible: null');

for (const mot of Object.values(P.MOTORS)) {
  let w = 0; const d = P.dutyFor(3000, mot);
  for (let i = 0; i < 10000; i++) w = P.motorStep(w, d, 0.002, mot).w;
  ok(Math.abs(w / P.RPM - 3000) < 100, 'régimen estable en las rpm pedidas');
}
ok(Math.abs(P.restitution(23) - Math.sqrt(0.12)) < 1e-9 && Math.abs(P.restitution(45) - Math.sqrt(0.275)) < 1e-9, 'restitución WSF');

// vuelo: dentro de la cancha, y los textos de cada entrenamiento se cumplen
for (const d of D.DRILLS) {
  const f = P.flight(d);
  ok(f.path.every(([x, y, z]) => x >= 0 && x <= 6.4 && y >= 0 && z >= 0 && z <= 9.75), d.n + ': dentro de la cancha');
  ok(!f.fault && f.floor, d.n + ': jugable ' + f.fault);
  ok(P.nip({ rpmTop: 6000, rpmBot: 6000, gap: D.DIM.gap / 1000 }).v >= d.v - 0.5, d.n + ': velocidad alcanzable');
}
const F = D.DRILLS.map((d) => P.flight(d));
ok(F[0].floor.x > 4.8 && F[0].floor.z > 6, 'drive: bota atrás a la derecha');
ok(F[0].hits[0].name === 'frontis' && F[0].hits[1] === F[0].floor, 'drive: frontis y piso, sin tocar laterales');
ok(F[2].floor.z < 3, 'dejada: bota adelante');
ok(F[3].floor.x < 1.8 && F[3].floor.z > 7, 'globo: fondo izquierdo');
ok(F[4].first.name === 'lateral der.', 'boast: primero la lateral');
ok(F[5].floor.z > 7 && !F[5].front, 'directa al fondo');
const vac = P.flight({ x: 3.2, z: 9, az: 0, el: 20, v: 10, spin: 0 });
ok(P.flight({ x: 3.2, z: 9, el: 5, v: 15, spin: -20 }).path[300 / 8 | 0][1] > P.flight({ x: 3.2, z: 9, el: 5, v: 15, spin: 20 }).path[300 / 8 | 0][1], 'el cortado flota más que el liftado');
ok(vac.rho < 1.05, 'aire de Popayán menos denso');

ok(D.STEPS.flatMap((s) => s[1]).sort().join() === Object.keys(D.PARTS).sort().join(), 'cada pieza se arma exactamente una vez');
ok(D.BOM.every((r) => r.qty > 0 && r.price > 0 && ['ficha', 'listado', 'estimado'].includes(r.src) && (r.src === 'estimado' || /^https:/.test(r.url))), 'cotización: todo precio con fuente tiene enlace');
console.log(n, 'comprobaciones correctas');
