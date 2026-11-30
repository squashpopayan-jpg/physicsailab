/* Validación de src/core/30-stat.js contra referencias independientes, la literatura e identidades.
   Ejecutar: python tests/referencias.py  →  node tests/validar.js */
const path = require('path');
const fs = require('fs');
const { st } = require(path.join(__dirname, '../src/core/30-stat.js'));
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
const vec = (g, name, got, exp, tol) => chk(g, name, Math.max(...exp.map((v, i) => Math.abs(got[i] - v) / (1 + Math.abs(v)))), 0, tol || 1e-8);
const SY = 'SymPy', SP = 'SciPy', LI = 'Literatura', ID = 'Identidad';
const g = st.g, PI = Math.PI;

/* ----- Vigas ----- */
ref.beams.forEach((q, i) => {
  const B = st.beam(q.spec), t = q.spec.type, n = `Viga aleatoria ${i + 1} (${t === 'simple' ? 'apoyada' : t === 'cantL' ? 'voladizo izq.' : 'voladizo der.'})`;
  const keys = Object.keys(q.re);
  vec(SP, `${n}: reacciones`, keys.map((k) => B.re[k]), keys.map((k) => q.re[k]));
  vec(SP, `${n}: cortante en 6 secciones`, q.xs.map((x) => B.at(x).V), q.V);
  vec(SP, `${n}: momento en 6 secciones`, q.xs.map((x) => B.at(x).M), q.M);
  chk(SP, `${n}: M máximo (barrido fino)`, Math.max(B.Mmax.M, 0), Math.max(q.Mmax, 0), 2e-3);
  chk(SP, `${n}: M mínimo`, Math.min(B.Mmin.M, 0), Math.min(q.Mmin, 0), 2e-3);
});
ref.symbeam.forEach((q, i) => {
  const B = st.beam({ L: q.spec.L, a: q.spec.a, b: q.spec.b, loads: q.spec.loads });
  vec(SY, `Viga SymPy ${i + 1}: reacciones`, [B.re.RA, B.re.RB], [q.RA, q.RB]);
  vec(SY, `Viga SymPy ${i + 1}: cortante en 5 secciones`, q.xs.map((x) => B.at(x).V), q.V);
  vec(SY, `Viga SymPy ${i + 1}: momento en 5 secciones`, q.xs.map((x) => B.at(x).M), q.M);
});

/* ----- Equilibrio y reducción ----- */
ref.eq2d.forEach((q, i) => {
  const u = [...st.sup.pin(q.A), ...st.sup.roller(q.B, q.th)];
  const r = st.equilibrium(2, u, q.loads);
  vec(SP, `Equilibrio 2D ${i + 1}: reacciones`, r.x, q.x);
});
ref.eq3d.forEach((q, i) => {
  const u = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((f) => ({ r: [0, 0, 0], f }));
  q.att.forEach((p, k) => u.push({ r: p, f: st.unit(st.sub(q.anc[k], p)) }));
  const r = st.equilibrium(3, u, [q.W]);
  vec(SP, `Placa 3D con rótula y 3 cables ${i + 1}: reacciones`, r.x, q.x);
});
ref.reduce.forEach((q, i) => {
  const r = st.reduce3(q.forces, [q.M0]);
  vec(SP, `Reducción 3D ${i + 1}: resultante y momento`, [...r.R, ...r.M], [...q.R, ...q.M]);
  chk(SP, `Reducción 3D ${i + 1}: paso de la llave de torsión`, r.pitch, q.pitch);
  vec(SP, `Reducción 3D ${i + 1}: punto del eje central`, r.p, q.p);
});

/* ----- Armaduras ----- */
ref.trusses.forEach((q, i) => {
  const J = st.trussJoints(q.nodes, q.members, q.supports, q.loads);
  vec(SP, `Armadura Pratt ${i + 1}: fuerzas por nodos (${q.members.length} barras)`, J.N, q.N);
  vec(SP, `Armadura Pratt ${i + 1}: reacciones`, J.R, q.R);
  const K = st.trussStiffness(q.nodes, q.members, q.supports, q.loads, 1);
  vec(SP, `Armadura Pratt ${i + 1}: fuerzas por rigidez`, K.N, q.N);
  vec(SP, `Armadura Pratt ${i + 1}: desplazamientos`, K.U.flat(), q.U.flat());
});
{
  const q = ref.hyper;
  const K = st.trussStiffness(q.nodes, q.members, q.supports, q.loads, q.EA);
  vec(SP, 'Armadura hiperestática: fuerzas', K.N, q.N);
  vec(SP, 'Armadura hiperestática: reacciones', K.R, q.R, 1e-7);
  vec(SP, 'Armadura hiperestática: desplazamientos', K.U.flat(), q.U.flat(), 1e-7);
  const t = ref.tripod;
  vec(SP, 'Trípode 3D: fuerzas en las barras', st.trussJoints(t.nodes, t.members, t.supports, t.loads).N, t.N);
}
for (const type of ['pratt', 'howe', 'warren']) {
  const B = st.bridge(type, 6, 18, 3);
  const loads = B.bottom.slice(1, -1).map((n) => ({ n, F: [0, -10] }));
  const J = st.trussJoints(B.nodes, B.members, B.supports, loads);
  chk(ID, `${type}: m + r − 2j = 0 (isostática)`, J.count, 0, 0);
  chk(ID, `${type}: reacción vertical simétrica`, J.R[1], 25, 1e-9);
  /* cordón inferior central = M/h (método de las secciones) */
  const k = B.members.findIndex(([i, j]) => i === 2 && j === 3);
  if (type !== 'warren') chk(LI, `${type}: cordón inferior del 3.er panel = M/h (Ritter)`, J.N[k], (25 * (type === 'pratt' ? 6 : 9) - 10 * (type === 'pratt' ? 3 : 9)) / 3, 1e-9);
}

/* ----- Áreas ----- */
for (const [name, q] of Object.entries(ref.polys)) {
  const p = st.polygon(q.pts);
  vec(SP, `Polígono «${name}»: área y centroide`, [p.A, p.cx, p.cy], [q.A, q.cx, q.cy]);
  vec(SP, `Polígono «${name}»: Ix, Iy centroidales`, [p.Ix, p.Iy], [q.Ix, q.Iy], 1e-7);
  chk(SP, `Polígono «${name}»: producto de inercia`, p.Ixy, q.Ixy, 1e-7);
  const r = st.polygon(q.pts.slice().reverse());
  chk(ID, `Polígono «${name}»: independiente del sentido de recorrido`, r.Ix, p.Ix, 1e-10);
}
ref.principal.forEach((q, i) => {
  const p = st.principal(q.Ix, q.Iy, q.Ixy);
  vec(SP, `Ejes principales ${i + 1}: I1, I2 (autovalores)`, [p.I1, p.I2], [q.I1, q.I2]);
  const r = st.rotInertia(q.Ix, q.Iy, q.Ixy, p.th);
  chk(ID, `Ejes principales ${i + 1}: girando θp se obtiene I1`, r.Iu, p.I1, 1e-9);
  chk(ID, `Ejes principales ${i + 1}: producto nulo en ejes principales`, r.Iuv / p.I1, 0, 1e-9);
});
ref.semi.forEach((q) => {
  const s = st.semi(0, 0, q.r);
  vec(SP, `Semicírculo r = ${q.r}: A, ȳ, Ix, Iy`, [s.A, s.cy, s.Ix, s.Iy], [q.A, q.cy, q.Ix, q.Iy]);
});
{
  /* sección I como suma de rectángulos = polígono */
  const I = st.composite([st.rect(0, 0, 100, 10), st.rect(45, 10, 10, 180), st.rect(0, 190, 100, 10)]);
  const P = st.polygon([[0, 0], [100, 0], [100, 10], [55, 10], [55, 190], [100, 190], [100, 200], [0, 200], [0, 190], [45, 190], [45, 10], [0, 10]]);
  vec(ID, 'Sección I: partes compuestas = polígono', [I.A, I.cx, I.cy, I.Ix, I.Iy], [P.A, P.cx, P.cy, P.Ix, P.Iy], 1e-10);
  const H = st.composite([st.rect(0, 0, 200, 100), Object.assign(st.circle(60, 50, 25), { sign: -1 })]);
  chk(LI, 'Placa con agujero: x̄ por partes negativas', H.cx, (200 * 100 * 100 - PI * 625 * 60) / (20000 - PI * 625), 1e-12);
}
vec(LI, 'Distribución triangular: R = wL/2 a 2L/3', [st.distResultant([{ a: 0, b: 9, w1: 0, w2: 12 }]).R, st.distResultant([{ a: 0, b: 9, w1: 0, w2: 12 }]).x], [54, 6]);

/* ----- Cables ----- */
ref.cablep.forEach((q, i) => {
  const c = st.cablePoint(q.L, q.h, q.loads, q.loads.find((l) => l.x === q.k).x, q.d);
  chk(SP, `Cable con cargas puntuales ${i + 1}: componente horizontal H`, c.H, q.H, 1e-8);
  vec(SP, `Cable con cargas puntuales ${i + 1}: tensiones por tramo`, c.seg.map((s) => s.T), q.T, 1e-8);
  vec(SP, `Cable con cargas puntuales ${i + 1}: alturas bajo las cargas`, q.loads.map((l) => c.y(l.x)), q.y, 1e-8);
});
{
  const q = ref.symcable;
  const c = st.cablePoint(10, 0, [{ x: 2, P: 3 }, { x: 4, P: 8 }], 2, 10 - 7.26);
  chk(SY, 'sympy.Cable: H', c.H, q.H, 1e-9);
  vec(SY, 'sympy.Cable: reacciones verticales', [c.VA, c.VB], [q.VA, q.VB], 1e-9);
  vec(SY, 'sympy.Cable: tensiones', c.seg.map((s) => s.T).sort((a, b) => a - b), q.T, 2e-3);
}
ref.parabola.forEach((q, i) => {
  const p = st.parabola(q.w, q.L, q.f, q.h);
  vec(SP, `Cable parabólico ${i + 1}: H, T_A, T_B, longitud`, [p.H, p.TA, p.TB, p.len], [q.H, q.TA, q.TB, q.len], 1e-8);
});
ref.catenary.forEach((q, i) => {
  const c = st.catenary(q.w, q.L, q.s, q.h);
  vec(SP, `Catenaria ${i + 1}: a, H, T_A, T_B, flecha`, [c.a, c.H, c.TA, c.TB, c.sag], [q.a, q.H, q.TA, q.TB, q.sag], 1e-7);
  chk(ID, `Catenaria ${i + 1}: T_B − T_A = w·h`, c.TB - c.TA, q.w * q.h, 1e-7);
  if (!q.h) chk(ID, `Catenaria ${i + 1}: flecha → longitud (inversa)`, st.catenarySag(q.w, q.L, c.sag).len, q.s, 1e-7);
});

/* ----- Hidrostática ----- */
ref.gate.forEach((q, i) => {
  const r = st.gate(q.rho, q.d, q.len, q.b, q.th);
  vec(SP, `Compuerta ${i + 1}: fuerza y centro de presión`, [r.F, r.fromTop], [q.F, q.fromTop]);
});
ref.quarter.forEach((q, i) => {
  const r = st.quarter(q.rho, q.d, q.R, q.b);
  vec(SP, `Superficie curva ${i + 1}: F_H, F_V, profundidad de F_H`, [r.FH, r.FV, r.hH], [q.FH, q.FV, q.hH]);
});
ref.dams.forEach((q, i) => {
  const r = st.dam(q.p);
  vec(SP, `Presa ${i + 1}: FS al vuelco y al deslizamiento`, [r.FSo, r.FSs], [q.FSo, q.FSs]);
  vec(SP, `Presa ${i + 1}: punto de la resultante y presiones de contacto`, [r.x, r.qToe, r.qHeel], [q.x, q.qToe, q.qHeel], 1e-7);
});
chk(LI, 'Metacentro de un prisma: GM = T/2 + b²/12T − KG', st.metacentric(6, 2, 2).GM, 0.5, 1e-12);

/* ----- Fricción ----- */
ref.wedge.forEach((q, i) => {
  const w = st.wedge(q.W, q.al, q.mu);
  vec(SP, `Cuña ${i + 1}: P para subir y para bajar`, [w.raise, w.lower], [q.up, q.dn], 1e-8);
});
ref.screw.forEach((q, i) => {
  const s = st.screw(q.W, q.r, q.lead, q.mu);
  vec(SP, `Tornillo ${i + 1}: par para subir y bajar`, [s.raise, s.lower], [q.raise, q.lower], 1e-8);
});
ref.belt.forEach((q, i) => chk(SP, `Banda ${i + 1}: T₂ (integración de dT/dθ = μT)`, st.belt(q.T1, q.mu, q.beta, q.g || 0), q.T2, 1e-8));
ref.disk.forEach((q, i) => {
  const d = st.disk(q.P, q.mu, q.Ro, q.Ri);
  vec(SP, `Embrague de disco ${i + 1}: presión uniforme y desgaste uniforme`, [d.pressure, d.wear], [q.pressure, q.wear], 1e-9);
});
ref.ladder.forEach((q, i) => chk(SP, `Escalera ${i + 1}: ángulo mínimo`, st.ladderMin(q.L, q.W, q.Wp, q.d, q.m1, q.m2), q.th, 1e-8));
chk(LI, 'Plano inclinado: ángulo de reposo arctan μ (deslizamiento inminente)', st.incline(100, Math.atan(0.4) - 1e-9, 0.4, 0.3, 0).state === 'reposo' && st.incline(100, Math.atan(0.4) + 1e-6, 0.4, 0.3, 0).state === 'baja' ? 1 : 0, 1, 0);
chk(LI, 'Chumacera: M = W r sen φ', st.journal(1000, 0.05, 0.2), 1000 * 0.05 * 0.2 / Math.sqrt(1.04), 1e-12);

/* ----- Estabilidad ----- */
{
  const q = ref.roll;
  const V = (t) => q.m * g * ((q.R + q.h / 2) * Math.cos(t) + q.R * t * Math.sin(t));
  chk(SY, 'Bloque sobre cilindro: V″(0)', st.d2(V, 0), q.d2, 1e-6);
  const p = ref.invpend;
  const V2 = (t) => 0.5 * p.k * t * t + p.m * g * p.L * Math.cos(t);
  const e = st.equilibria(V2, -3, 3);
  chk(SY, 'Péndulo invertido con resorte: equilibrio no trivial', Math.max(...e.map((v) => v.x)), p.root, 1e-7);
  chk(SY, 'Péndulo invertido: V″(0)', e.find((v) => Math.abs(v.x) < 1e-3).d2, p.d2_0, 1e-5);
  chk(ID, 'Péndulo invertido con k < mgL: tres equilibrios', e.length, 3, 0);
}

/* ----- Literatura: casos de manual ----- */
{
  const B = st.beam({ L: 8, loads: [{ t: 'P', x: 4, P: 10 }] });
  chk(LI, 'Viga apoyada, P centrada: Mmax = PL/4', B.Mmax.M, 20, 1e-10);
  const U = st.beam({ L: 6, loads: [{ t: 'w', a: 0, b: 6, w1: 4, w2: 4 }] });
  chk(LI, 'Viga apoyada, carga uniforme: Mmax = wL²/8', U.Mmax.M, 18, 1e-10);
  const T = st.beam({ L: 9, loads: [{ t: 'w', a: 0, b: 9, w1: 0, w2: 12 }] });
  chk(LI, 'Carga triangular: Mmax = w L²/(9√3)', T.Mmax.M, (12 * 81) / (9 * Math.sqrt(3)), 1e-8);
  chk(LI, 'Carga triangular: posición L/√3', T.Mmax.x, 9 / Math.sqrt(3), 1e-8);
  const C = st.beam({ L: 3, type: 'cantL', loads: [{ t: 'w', a: 0, b: 3, w1: 5, w2: 5 }] });
  chk(LI, 'Voladizo con carga uniforme: M empotramiento = wL²/2', -C.at(0, 1).M, 22.5, 1e-10);
  const W = st.screw(1000, 0.01, 0.004, 0.2);
  chk(ID, 'Tornillo autoblocante: μ > tan λ ⇔ par de bajada positivo', (W.lower > 0) === W.selfLock ? 1 : 0, 1, 0);
}
/* ----- Identidades de la biblioteca ----- */
{
  const f = [{ r: [1, 2], F: [3, -4] }, { r: [-2, 5], F: [-1, 7] }];
  const a = st.reduce2(f, [6]);
  chk(ID, 'Teorema del cambio de polo: M_B = M_A + BA × R', st.reduce2(f, [6], [4, -3]).M, a.M + st.cross2(st.sub([0, 0], [4, -3]), a.R), 1e-12);
  chk(ID, 'La línea de acción anula el momento', st.reduce2(f, [6], a.p).M, 0, 1e-10);
  const v = st.multibody(2, [
    { on: [[0, 1]], r: [0, 0], f: [1, 0] }, { on: [[0, 1]], r: [0, 0], f: [0, 1] },
    { on: [[1, 1]], r: [8, 0], f: [1, 0] }, { on: [[1, 1]], r: [8, 0], f: [0, 1] },
    { on: [[0, 1], [1, -1]], r: [4, 3], f: [1, 0] }, { on: [[0, 1], [1, -1]], r: [4, 3], f: [0, 1] }
  ], [{ body: 0, r: [2, 1.5], F: [0, -12] }]);
  vec(LI, 'Arco triarticulado con carga en un semiarco: reacciones', [v[0], v[1], v[2], v[3]], [4, 9, -4, 3], 1e-12);
  const e = st.equilibrium(2, [...st.sup.roller([0, 0]), ...st.sup.roller([4, 0]), ...st.sup.roller([8, 0])], []);
  chk(ID, 'Tres rodillos paralelos: restricciones impropias', e.kind === 'impropia' ? 1 : 0, 1, 0);
  chk(ID, 'Empotramiento + rodillo: hiperestática de grado 1', st.equilibrium(2, [...st.sup.fixed([0, 0]), ...st.sup.roller([4, 0])]).redundant, 1, 0);
}

require('./numeros.js')(chk, st, ref);
console.log(`${ok} de ${ok + bad} pruebas superadas`);
fs.writeFileSync(path.join(__dirname, 'resultados.json'), JSON.stringify({ ok, bad, fecha: new Date().toISOString().slice(0, 10), rows }));
process.exit(bad ? 1 : 0);
