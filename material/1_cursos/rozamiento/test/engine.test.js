const E = require('../src/engine.js'), C = E.C;
let ok = 0, mal = 0;
const t = (c, n) => { if (c) ok++; else { mal++; console.log('FALLA', n); } };
const media = (a) => a.reduce((s, v) => s + v, 0) / a.length;

/* un estudiante virtual: sube la manivela y la detiene tras su tiempo de reacción */
function critico(S, vel, reaccion) {
  S.th = 0; E.colocar(S); E.soltar(S); S.vel = vel || 'lenta'; S.dir = 1;
  let n = 0;
  while (S.estado === 'quieto' && n++ < 200000) E.paso(S, C.dt);
  const estado = S.estado;
  E.avanzar(S, reaccion == null ? 0.25 : reaccion); S.dir = 0;
  return { th: E.inclinometro(S), estado };
}
function deslizar(S, grados) {
  S.dir = 0; S.th = E.rad(grados); E.colocar(S); E.soltar(S); E.avanzar(S, 6);
  const c = E.cronometro(S);
  return c.dt1 && c.dt2 ? E.aceleracionPuertas(c.dt1, c.dt2, S.gates[1] - S.gates[0]) : null;
}

/* cero del inclinómetro */
{
  const S = E.crear(3, 1);
  t(Math.abs(E.inclinometro(S) - S.b.offset) <= 0.051, 'sin poner a cero marca el error del banco');
  E.ponerCero(S); t(E.inclinometro(S) === 0, 'cero');
}
/* reposo por debajo del ángulo de rozamiento, deslizamiento por encima */
{
  const S = E.crear(1, 2), ref = E.referencia(S.b, 'madera', 'madera');
  S.th = Math.atan(ref.mus * 0.85); E.colocar(S); E.soltar(S); E.avanzar(S, 10);
  t(S.estado === 'quieto' && S.x === 0.15, 'se queda quieto');
  S.th = Math.atan(ref.mus * 1.15); E.colocar(S); E.soltar(S); E.avanzar(S, 10);
  t(S.estado === 'tope', 'desliza hasta el tope');
}
/* entre μk y μs: quieto, pero con un golpecito sigue */
{
  const S = E.crear(1, 3), r = E.referencia(S.b, 'madera', 'madera');
  S.th = Math.atan((r.mus + r.muk) / 2); E.colocar(S); E.soltar(S); E.avanzar(S, 3);
  t(S.estado === 'quieto', 'intermedio quieto');
  E.golpe(S); E.avanzar(S, 8); t(S.estado === 'tope', 'intermedio con golpecito llega al tope');
}
/* los 24 bancos y las 12 parejas: μs y μk recuperados por el estudiante virtual */
const errS = [], errK = [];
for (let n = 1; n <= 24; n++) for (const pista in E.PISTAS) for (const cara in E.CARAS) {
  const S = E.crear(n, n * 77); S.pista = pista; S.cara = cara; E.ponerCero(S);
  const ref = E.referencia(S.b, pista, cara);
  const ths = []; for (let i = 0; i < 8; i++) ths.push(critico(S).th);
  const mus = Math.tan(E.rad(media(ths))), es = mus / ref.mus - 1; errS.push(es);
  t(Math.abs(es) < 0.07, `μs banco ${n} ${pista}/${cara}: ${(100 * es).toFixed(1)} %`);
  const base = Math.max(E.deg(Math.atan(ref.mus)) + 3, 12), ks = [];
  for (let i = 0; i < 4; i++) {
    const th = Math.min(C.thMax, base + i * 1.5), a = deslizar(S, th);
    if (a === null) continue;
    ks.push(Math.tan(E.rad(th)) - a / (C.g * Math.cos(E.rad(th))));
  }
  const ek = media(ks) / ref.muk - 1; errK.push(ek);
  t(ks.length === 4 && Math.abs(ek) < 0.08, `μk banco ${n} ${pista}/${cara}: ${(100 * ek).toFixed(1)} %`);
}
console.log('error medio μs', (100 * media(errS)).toFixed(2), '% · μk', (100 * media(errK)).toFixed(2), '%');
/* la masa no cambia el ángulo crítico */
{
  const m = E.MASAS.map((masa) => { const S = E.crear(5, 11); S.masa = masa; E.ponerCero(S); const a = []; for (let i = 0; i < 20; i++) a.push(critico(S).th); return media(a); });
  t(Math.max(...m) - Math.min(...m) < 0.8, 'independiente de la masa ' + m.map((v) => v.toFixed(2)));
}
/* manivela rápida + reacción sesgan el resultado */
{
  const f = (vel) => { const S = E.crear(2, 8); E.ponerCero(S); const a = []; for (let i = 0; i < 30; i++) a.push(critico(S, vel).th); return media(a); };
  t(Math.abs(f('rapida') - f('lenta')) > 0.2, 'la velocidad de la manivela se nota');
}
/* de pie sobre caucho en lija: vuelca antes de deslizar; sobre aluminio con plástico desliza */
{
  const S = E.crear(1, 4); S.orient = 'punta'; S.pista = 'lija'; S.cara = 'caucho';
  const r = critico(S); t(r.estado === 'volcado' && Math.abs(r.th - E.deg(Math.atan(0.5)) - S.b.offset) < 1, 'vuelca a 26,6°');
  S.pista = 'aluminio'; S.cara = 'plastico'; t(critico(S).estado === 'desliza', 'no vuelca');
}
/* cronómetro: resolución y coherencia */
{
  const S = E.crear(1, 6); const a = deslizar(S, 30), c = E.cronometro(S);
  t(c.t12 > 0 && c.dt2 < c.dt1 && Math.abs(c.dt1 * 1e4 - Math.round(c.dt1 * 1e4)) < 1e-6, 'cronómetro');
  const mk = E.referencia(S.b, 'madera', 'madera').muk, teo = C.g * (Math.sin(E.rad(30)) - mk * Math.cos(E.rad(30)));
  t(Math.abs(a / teo - 1) < 0.06, 'a de las puertas ≈ g(sen − μk cos)');
}
/* recta y revisión */
{
  const r = E.recta([[0, 1], [1, 3], [2, 5]]); t(Math.abs(r.m - 2) < 1e-9 && Math.abs(r.b - 1) < 1e-9, 'recta');
  const S = E.crear(1, 9), ref = E.referencia(S.b, 'madera', 'madera');
  t(E.revisar(S, ref.mus, ref.muk, []).every((o) => o.ok), 'revisión correcta');
  const o = E.revisar(S, ref.mus * 1.3, NaN, [{ banco: 1, pista: 'madera', cara: 'madera', tipo: 'critico', manivela: 'rapida', cero: false }]);
  t(!o[0].ok && o.length === 4, 'revisión con pistas');
}
console.log(`${ok}/${ok + mal} pruebas correctas`);
process.exit(mal ? 1 : 0);
