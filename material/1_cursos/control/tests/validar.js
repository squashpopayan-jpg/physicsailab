/* Validación de la biblioteca de control (src/core/30-cx.js … 35-nl.js).
   1) contra referencias independientes: python-control, SciPy/NumPy, SymPy (tests/referencias.py)
   2) contra identidades matemáticas y resultados de los textos clásicos.
   Ejecutar: python tests/referencias.py  →  node tests/validar.js */
const path = require('path');
const fs = require('fs');
const EM = require(path.join(__dirname, '../src/core/35-nl.js'));
require(path.join(__dirname, '../src/core/34-dg.js'));
const { la, poly, ct, ss, pid, dg, nl, mpc, cx } = EM;
const ref = require('./referencias.json');
let ok = 0, bad = 0;
const rows = [];
function chk(group, name, got, exp, tol, rel = true) {
  const err = rel ? Math.abs(got - exp) / Math.max(1e-300, Math.abs(exp)) : Math.abs(got - exp);
  const pass = (isFinite(got) || (got === exp)) && (err <= tol || got === exp);
  pass ? ok++ : bad++;
  rows.push({ group, name, got, exp, tol: (rel ? 'rel ' : 'abs ') + tol, pass });
  if (!pass) console.log('FALLA', group, '·', name, 'obtenido', got, 'esperado', exp, 'err', err);
}
/* Compara con tolerancia mixta: |a−b| ≤ tol·(1 + |b|) */
const near = (g, group, name, got, exp, tol) => chk(g, name, got, exp, tol * (1 + Math.abs(exp)), false);
const PY = 'Control', SP = 'SciPy', SY = 'SymPy', LI = 'Literatura', ID = 'Identidad';
const matErr = (A, B) => { let m = 0; A.forEach((r, i) => r.forEach((v, j) => (m = Math.max(m, Math.abs(v - B[i][j]) / (1 + Math.abs(B[i][j])))))); return m; };
const matchSet = (got, exp) => { let worst = 0; for (const e of exp) { let best = Infinity; for (const g of got) best = Math.min(best, Math.hypot(g[0] - e[0], g[1] - e[1])); worst = Math.max(worst, best / (1 + Math.hypot(e[0], e[1]))); } return worst; };
const fmtT = (n) => n.replace(/\d+/g, (d) => d);

/* ================= Funciones de transferencia ================= */
for (const [name, r] of Object.entries(ref.tf)) {
  const G = ct.tf(r.num, r.den), lab = `G_${name}(s)`;
  chk(PY, `${lab}: polos (python-control${name === 'e' ? '; polo cuádruple, numpy da −1 ± 10⁻⁴' : ''})`, matchSet(ct.poles(G), r.poles), 0, name === 'e' ? 3e-4 : 1e-6, false);
  if (name === 'e') chk(ID, `${lab}: el polo cuádruple se recupera exactamente (centroide)`, matchSet(ct.poles(G), [[-1, 0], [-1, 0], [-1, 0], [-1, 0]]), 0, 1e-9, false);
  if (r.zeros.length) chk(PY, `${lab}: ceros`, matchSet(ct.zeros(G), r.zeros), 0, 1e-6, false);
  let e1 = 0;
  r.w.forEach((w, i) => { const f = ct.fr(G, w); e1 = Math.max(e1, Math.hypot(f[0] - r.re[i], f[1] - r.im[i]) / (1e-12 + Math.hypot(r.re[i], r.im[i]))); });
  chk(PY, `${lab}: respuesta en frecuencia en 8 frecuencias`, e1, 0, 1e-9, false);
  const stable = ct.poles(G).every((p) => p[0] < 0);
  const S = ss.stepTF(G, 12, 1201);
  let e2 = 0;
  r.step_t.forEach((t, i) => { const k = Math.round(t / 0.01); e2 = Math.max(e2, Math.abs(S.y[k] - r.step_y[i]) / (1 + Math.abs(r.step_y[i]))); });
  chk(PY, `${lab}: respuesta al escalón (exacta, 6 instantes)`, e2, 0, 1e-8, false);
  const m = ct.margins(G, [1e-3, 1e3]);
  if (Number.isFinite(r.margins.wgc)) { near(PY, '', `${lab}: frecuencia de cruce de ganancia`, m.wgc, r.margins.wgc, 1e-6); near(PY, '', `${lab}: margen de fase (°)`, m.pm, r.margins.pm, 1e-5); }
  if (Number.isFinite(r.margins.wpc) && r.margins.wpc > 1e-9) { near(PY, '', `${lab}: frecuencia de cruce de fase`, m.wpc, r.margins.wpc, 1e-6); near(PY, '', `${lab}: margen de ganancia`, m.gm, r.margins.gm, 1e-6); }
  for (const [K, z] of Object.entries(r.cl)) {
    const nq = ct.nyquistCount(ct.tf(r.num.map((c) => c * +K), r.den));
    chk(PY, `${lab} con K = ${K}: polos inestables del lazo cerrado por Nyquist (Z = P + N)`, nq.Z, z, 0, false);
  }
  if (r.hinf !== undefined) {
    const S2 = ss.tf2ss(G), h = ss.hinf(S2);
    near(SP, '', `${lab}: norma H∞`, h.norm, r.hinf, 1e-6);
    if (stable) near(SP, '', `${lab}: norma H2 (Lyapunov)`, ss.h2(S2), r.h2, 1e-8);
  }
}

/* ================= Routh–Hurwitz ================= */
ref.routh.forEach((q, i) => {
  const R = ct.routh(q.p);
  chk(PY, `Routh, polinomio ${i + 1} (grado ${q.p.length - 1}): raíces en el semiplano derecho`, R.changes, q.rhp, 0, false);
});

/* ================= Álgebra lineal ================= */
ref.la.forEach((q, i) => {
  const n = q.A.length, lab = `matriz ${i + 1} (${n}×${n})`;
  chk(SP, `${lab}: autovalores`, matchSet(la.eig(q.A), q.eig), 0, 1e-6, false);
  chk(SP, `${lab}: exponencial de matriz`, matErr(la.expm(q.A), q.expm), 0, 1e-9, false);
  near(SP, '', `${lab}: determinante`, la.det(q.A), q.det, 1e-10);
  chk(SP, `${lab}: inversa`, matErr(la.inv(q.A), q.inv), 0, 1e-8, false);
  const sv = la.svdvals(la.hcat(q.A, q.B));
  chk(SP, `${lab}: valores singulares`, Math.max(...sv.map((v, k) => Math.abs(v - q.svd[k]) / q.svd[0])), 0, 1e-10, false);
  chk(SP, `${lab}: polinomio característico`, Math.max(...la.charpoly(q.A).map((v, k) => Math.abs(v - q.charpoly[k]) / (1 + Math.abs(q.charpoly[k])))), 0, 1e-9, false);
  chk(SP, `${lab}: rango`, la.rank(la.hcat(q.A, la.mul(q.A, q.B.map((r) => [r[0]])), q.B)), q.rank, 0, false);
  chk(SP, `${lab}: ecuación de Lyapunov continua`, matErr(la.lyap(q.As, q.Q), q.lyap), 0, 1e-8, false);
  chk(SP, `${lab}: ecuación de Lyapunov discreta`, matErr(la.dlyap(q.Ad, q.Q), q.dlyap), 0, 1e-8, false);
});

/* ================= Espacio de estados ================= */
ref.ss.forEach((q, i) => {
  const n = q.A.length, lab = `sistema ${i + 1} (n = ${n})`;
  const lq = ss.lqr(q.A, q.B, q.Q, q.R);
  chk(PY, `${lab}: LQR, ganancia K (python-control)`, matErr(lq.K, q.K), 0, 1e-7, false);
  chk(SP, `${lab}: Riccati continua, P (SciPy)`, matErr(lq.P, q.care_scipy), 0, 1e-8, false);
  chk(PY, `${lab}: LQR, polos de lazo cerrado`, matchSet(lq.poles, q.Eig), 0, 1e-6, false);
  const ac = ss.acker(q.A, q.B, q.des.map((d) => [d, 0]));
  chk(PY, `${lab}: Ackermann, ganancia K`, matErr(ac, Array.isArray(q.acker[0]) ? q.acker : [q.acker]), 0, 1e-6, false);
  chk(ID, `${lab}: los polos de A − BK son los deseados`, matchSet(la.eig(la.sub(q.A, la.mul(q.B, ac))), q.des.map((d) => [d, 0])), 0, 1e-6, false);
  const lqe = ss.lqe(q.A, q.C, la.diag(new Array(n).fill(0.5)), [[0.2]]);
  chk(PY, `${lab}: filtro de Kalman continuo, ganancia L`, matErr(lqe.L, q.L), 0, 1e-6, false);
  chk(PY, `${lab}: Riccati del filtro, P`, matErr(lqe.P, q.Pk), 0, 1e-6, false);
  chk(PY, `${lab}: rango de controlabilidad`, la.rank(ss.ctrb(q.A, q.B)), q.ctrb_rank, 0, false);
  chk(PY, `${lab}: rango de observabilidad`, la.rank(ss.obsv(q.A, q.C)), q.obsv_rank, 0, false);
  const S = ss.c2d(ss.make(q.A, q.B, q.C), 0.1, 'zoh');
  chk(PY, `${lab}: discretización ZOH, Ad`, matErr(S.A, q.Ad), 0, 1e-9, false);
  chk(PY, `${lab}: discretización ZOH, Bd`, matErr(S.B, q.Bd), 0, 1e-9, false);
  const T2 = ss.c2d(ss.make(q.A, q.B, q.C), 0.1, 'tustin');
  chk(PY, `${lab}: Tustin, Ad/Bd/Cd/Dd`, Math.max(matErr(T2.A, q.tustin.A), matErr(T2.B, q.tustin.B), matErr(T2.C, q.tustin.C), matErr(T2.D, q.tustin.D)), 0, 1e-9, false);
  chk(SP, `${lab}: Riccati discreta (duplicación), P`, matErr(la.dare(q.Ad, q.Bd, q.Q, q.R), q.dare), 0, 1e-7, false);
  chk(PY, `${lab}: LQR discreto, ganancia K`, matErr(ss.dlqr(q.Ad, q.Bd, q.Q, q.R).K, q.Kd), 0, 1e-6, false);
  const dk = ss.dlqe(q.Ad, q.C, la.diag(new Array(n).fill(0.5)), [[0.2]]);
  chk(SP, `${lab}: Kalman discreto, P de predicción`, matErr(dk.P, q.dkal_P), 0, 1e-7, false);
  chk(SP, `${lab}: Kalman discreto, ganancia de actualización`, matErr(dk.K, q.dkal_K), 0, 1e-7, false);
});
ref.ss2tf.forEach((q, i) => {
  const G = ss.ss2tf(ss.make(q.A, q.B, q.C, q.D));
  chk(PY, `ss → tf, sistema ${i + 1}: numerador`, Math.max(...G.num.map((v, k) => Math.abs(v - q.num[k + q.num.length - G.num.length]))), 0, 1e-9, false);
  chk(PY, `ss → tf, sistema ${i + 1}: denominador`, Math.max(...G.den.map((v, k) => Math.abs(v - q.den[k]))), 0, 1e-9, false);
  const S = ss.tf2ss(ct.tf(q.num, q.den)), G2 = ss.ss2tf(S);
  const w = 1.7, a = ct.fr(G2, w), b = ct.fr(ct.tf(q.num, q.den), w);
  chk(ID, `tf → ss → tf, sistema ${i + 1}: respuesta en frecuencia`, Math.hypot(a[0] - b[0], a[1] - b[1]), 0, 1e-10, false);
});
ref.norms.forEach((q, i) => {
  const S = ss.tf2ss(ct.tf(q.num, q.den)), h = ss.hinf(S);
  near(SP, '', `norma H∞ de ${JSON.stringify(q.num)}/${JSON.stringify(q.den)}`, h.norm, q.hinf, 1e-7);
  if (q.w > 0.01) near(SP, '', `frecuencia del pico de H∞ (${i + 1})`, h.w, q.w, 1e-4);
  near(SP, '', `norma H2 (${i + 1}): gramiano de controlabilidad`, ss.h2(S), q.h2, 1e-8);
});

/* ================= Control digital ================= */
ref.c2d.forEach((q, i) => {
  const Gz = dg.c2d(ct.tf(q.num, q.den), q.T, q.m);
  const lab = `c2d ${q.m} T = ${q.T}: ${JSON.stringify(q.num)}/${JSON.stringify(q.den)}`;
  const y = dg.step(Gz, 40);
  chk(PY, `${lab}: respuesta al escalón discreta (40 muestras)`, Math.max(...y.map((v, k) => Math.abs(v - q.y[k]) / (1 + Math.abs(q.y[k])))), 0, 1e-8, false);
  if (q.m === 'tustin') {
    const Gt = dg.tustin(ct.tf(q.num, q.den), q.T), y2 = dg.step(Gt, 40);
    chk(ID, `${lab}: Tustin por sustitución directa de polinomios`, Math.max(...y2.map((v, k) => Math.abs(v - q.y[k]) / (1 + Math.abs(q.y[k])))), 0, 1e-8, false);
  }
});
ref.jury.forEach((q, i) => chk(SP, `Jury, polinomio ${i + 1} (grado ${q.p.length - 1}): estabilidad discreta`, dg.jury(q.p).stable ? 1 : 0, q.stable ? 1 : 0, 0, false));

/* ================= No lineal ================= */
ref.cartpole.forEach((q, i) => {
  const p = { M: q.p[0], m: q.p[1], l: q.p[2], g: q.p[3], b: q.p[4] };
  const d = nl.plants.cartpole.f(q.x, q.F, 0, p);
  near(SY, '', `péndulo invertido ${i + 1}: aceleración del carro (Lagrange simbólico)`, d[1], q.xdd, 1e-10);
  near(SY, '', `péndulo invertido ${i + 1}: aceleración angular`, d[3], q.thdd, 1e-10);
});
{
  const lin = nl.plants.cartpole.lin();
  chk(SY, 'péndulo invertido: A linealizada (Jacobiano simbólico)', matErr(lin.A, ref.cartpole_lin.A), 0, 1e-12, false);
  chk(SY, 'péndulo invertido: B linealizada', Math.max(...lin.B.map((r, k) => Math.abs(r[0] - ref.cartpole_lin.B[k]))), 0, 1e-12, false);
  const J = nl.jacobian((x, u) => nl.plants.cartpole.f(x, u), [0, 0, 0, 0], 0);
  chk(ID, 'péndulo invertido: Jacobiano numérico = A', matErr(J, lin.A), 0, 1e-6, false);
  const y0 = 0.02, ml = nl.plants.maglev.lin(y0), e = nl.plants.maglev.equil(y0);
  const Jm = nl.jacobian((x, u) => nl.plants.maglev.f(x, u), [y0, 0], e.i0);
  chk(ID, 'levitador magnético: Jacobiano numérico = A', matErr(Jm, ml.A), 0, 1e-5, false);
  const f0 = nl.plants.maglev.f([y0, 0], e.i0);
  chk(ID, 'levitador magnético: equilibrio (aceleración nula)', f0[1], 0, 1e-9, false);
  const tk = nl.plants.tank.lin(0.5), eq = nl.plants.tank.equil(0.5);
  chk(ID, 'tanque: equilibrio q₀ = a√(2gh₀)', nl.plants.tank.f([0.5], eq.q0)[0], 0, 1e-12, false);
  const Jt = nl.jacobian((x, u) => nl.plants.tank.f(x, u), [0.5], eq.q0);
  chk(ID, 'tanque: Jacobiano numérico = A', Math.abs(Jt[0][0] - tk.A[0][0]), 0, 1e-6, false);
}
for (const [mu, q] of Object.entries(ref.vdp)) {
  const sim = nl.simulate(nl.vdp(+mu), [0.1, 0], 120, 0.005, () => 0, 2);
  const tail = sim.x.filter((_, k) => sim.t[k] > 70);
  const amp = Math.max(...tail.map((x) => Math.abs(x[0])));
  const pk = []; for (let k = 1; k < sim.x.length - 1; k++) if (sim.t[k] > 70 && sim.x[k][0] > sim.x[k - 1][0] && sim.x[k][0] > sim.x[k + 1][0]) pk.push(sim.t[k]);
  const per = (pk[pk.length - 1] - pk[0]) / (pk.length - 1);
  near(SP, '', `Van der Pol μ = ${mu}: amplitud del ciclo límite (RK4 vs DOP853)`, amp, q.amp, 2e-4);
  near(SP, '', `Van der Pol μ = ${mu}: periodo`, per, q.per, 3e-3);
  near(SP, '', `Van der Pol μ = ${mu}: x(10)`, sim.x[Math.round(10 / 0.005)][0], q.x10, 1e-5);
  near(SP, '', `Van der Pol μ = ${mu}: x(25)`, sim.x[Math.round(25 / 0.005)][0], q.x25, 1e-4);
}
for (const [A, v] of Object.entries(ref.df.sat)) { const n = nl.df.sat(+A); near(SP, '', `función descriptiva de la saturación, A = ${A}`, n[0], v[0], 1e-7); }
for (const [A, v] of Object.entries(ref.df.dead)) { const n = nl.df.deadzone(+A); near(SP, '', `función descriptiva de la zona muerta, A = ${A}`, n[0], v[0], 1e-9); }
for (const [A, v] of Object.entries(ref.df.relay)) { const n = nl.df.relay(+A); near(SP, '', `función descriptiva del relé, A = ${A}`, n[0], v[0], 1e-9); }
for (const A of [1.5, 3]) { const nn = nl.df.numeric((x) => Math.max(-1, Math.min(1, x)), A); near(ID, '', `cuadratura propia = fórmula cerrada (saturación, A = ${A})`, nn[0], nl.df.sat(A)[0], 1e-6); }
ref.qp.forEach((q) => {
  const A = [[1, 0.1], [0, 1]], B = [[0.005], [0.1]], c = mpc.setup(A, B, la.diag([1, 0.1]), [[0.01]], q.N, -1, 1);
  const U = mpc.solve(c, q.x0), H = c.cond.H, f = la.mulv(c.cond.G, q.x0);
  const J = 0.5 * U.reduce((s, u, i) => s + u * la.mulv(H, U)[i], 0) + U.reduce((s, u, i) => s + u * f[i], 0);
  chk(SP, `MPC N = ${q.N}: solución del QP con cotas (lsq_linear)`, Math.max(...U.map((u, k) => Math.abs(u - q.U[k]))), 0, 2e-6, false);
  near(SP, '', `MPC N = ${q.N}: valor óptimo del costo`, J, q.J, 1e-9);
});

/* ================= PID ================= */
ref.pid.forEach((q, i) => {
  const r = pid.simulate({ G: ct.tf(q.num, q.den), h: 0.002, T: 30.01, ctrl: { Kp: q.Kp, Ti: q.Ti, Td: q.Td, N: q.N, c: 1, kick0: true, aw: 'none' } });
  const e = Math.max(...q.tt.map((t, k) => Math.abs(r.y[Math.round(t / 0.002)] - q.y[k])));
  chk(PY, `PID ${i + 1} (Kp = ${q.Kp}, Ti = ${q.Ti}, Td = ${q.Td}): simulación discreta frente al lazo continuo`, e, 0, 8e-3, false);
  const C = pid.tf(q.Kp, q.Ti, q.Td, q.N), L = ct.series(C, ct.tf(q.num, q.den)), T = ct.feedback(L), S = ss.stepTF(T, 30, 3001);
  chk(PY, `PID ${i + 1}: lazo cerrado con la tf del PID (exacta)`, Math.max(...q.tt.map((t, k) => Math.abs(S.y[Math.round(t / 0.01)] - q.y[k]))), 0, 1e-8, false);
});

/* ================= Identidades y resultados clásicos ================= */
/* Segundo orden */
for (const z of [0.1, 0.3, 0.5, 0.7071, 0.9]) {
  const wn = 2, t = Array.from({ length: 40001 }, (_, i) => i * 0.0005), y = t.map((tt) => ct.so.step(z, wn, tt));
  const si = ct.stepInfo(t, y, 1);
  near(LI, '', `ζ = ${z}: sobreimpulso = exp(−πζ/√(1−ζ²)) (Ogata, ec. 5-35)`, si.overshoot / 100, ct.so.overshoot(z), 1e-4);
  if (z < 0.99) near(LI, '', `ζ = ${z}: tiempo de pico π/(ωn√(1−ζ²))`, si.tp, ct.so.peakTime(z, wn), 2e-3);
  const G = ct.tf([wn * wn], [1, 2 * z * wn, wn * wn]), S = ss.stepTF(G, 20, 4001);
  chk(ID, `ζ = ${z}: fórmula cerrada = integración exacta del espacio de estados`, Math.max(...S.y.map((v, k) => Math.abs(v - ct.so.step(z, wn, S.t[k])))), 0, 1e-9, false);
  const L = ct.tf([wn * wn], [1, 2 * z * wn, 0]), m = ct.margins(L, [1e-3, 1e3]);
  near(LI, '', `ζ = ${z}: margen de fase exacto de ωn²/(s(s+2ζωn))`, m.pm, ct.so.pm(z), 1e-6);
  near(LI, '', `ζ = ${z}: frecuencia de cruce`, m.wgc, ct.so.wgc(z, wn), 1e-6);
  const T = ct.feedback(L);
  if (z < 0.7) {
    const pk = ct.peak((w) => ct.mag(T, w), 1e-2, 1e2);
    near(LI, '', `ζ = ${z}: pico de resonancia 1/(2ζ√(1−ζ²))`, pk.v, ct.so.resPeak(z), 1e-6);
    near(LI, '', `ζ = ${z}: frecuencia de resonancia ωn√(1−2ζ²)`, pk.w, ct.so.resFreq(z, wn), 1e-4);
  }
  near(LI, '', `ζ = ${z}: ancho de banda de −3 dB`, ct.bandwidth(T, [1e-2, 1e2]), ct.so.bandwidth(z, wn), 1e-6);
  near(ID, '', `ζ = ${z}: ζ recuperado desde el sobreimpulso`, z < 0.99 ? ct.so.zetaFromMp(ct.so.overshoot(z)) : z, z, 1e-9);
}
/* Regla de la cota de ζ y PM */
{
  const z = 0.5;
  near(LI, '', 'regla PM ≈ 100ζ para ζ = 0.5 (error < 3°)', ct.so.pm(z) - 100 * z, 1.5, 2.0);
}
/* Ogata: 1/(s(s+1)(s+2)) */
{
  const L = ct.tf([1], [1, 3, 2, 0]);
  const kc = ct.kcrit(L)[0];
  near(LI, '', 'K crítico de 1/(s(s+1)(s+2)) = 6 (Ogata, Ej. 5-?)', kc.K, 6, 1e-6);
  near(LI, '', 'frecuencia de cruce del eje imaginario √2', kc.w, Math.SQRT2, 1e-6);
  const b = ct.breakaway(L);
  near(LI, '', 'punto de ruptura −0.4226 = −1 + 1/√3', b[0].s, -1 + 1 / Math.sqrt(3), 1e-9);
  const as = ct.asymptotes(L);
  near(LI, '', 'centroide de las asíntotas −1', as.centroid, -1, 1e-12);
  chk(LI, 'asíntotas: ángulos 60°, 180°, 300°', as.angles.join(','), '60,180,300', 0, false);
  const R = ct.routh([1, 3, 2, 6]);
  chk(LI, 'Routh de s³ + 3s² + 2s + K con K = 6: fila de ceros (marginal)', R.imag ? 1 : 0, 1, 0, false);
  const kk = ct.routh([1, 3, 2, 5]);
  chk(LI, 'Routh de s³ + 3s² + 2s + 5: estable', kk.changes + (kk.imag ? 1 : 0), 0, 0, false);
}
/* Raíces: polinomios con raíces conocidas */
{
  const rs = [-1, -2, -3, -0.5], p = poly.fromRoots(rs);
  chk(ID, 'poly.fromRoots(−1, −2, −3, −0.5) y poly.roots son inversas', matchSet(poly.roots(p), rs.map((r) => [r, 0])), 0, 1e-12, false);
  const p2 = poly.fromRoots([[-1, 2], [-1, -2], [-3, 0], [0, 0]]);
  chk(ID, 'raíces complejas conjugadas y raíz en el origen', matchSet(poly.roots(p2), [[-1, 2], [-1, -2], [-3, 0], [0, 0]]), 0, 1e-12, false);
  const p3 = poly.fromRoots([[-0.01, 100], [-0.01, -100], [-1e-3, 0], [-500, 0]]);
  chk(ID, 'raíces con escalas muy distintas (10⁻³ a 500)', matchSet(poly.roots(p3), [[-0.01, 100], [-0.01, -100], [-1e-3, 0], [-500, 0]]), 0, 1e-7, false);
}
/* Fase continua = unwrap de la fase principal */
{
  const G = ct.tf([10, 10], [1, 10, 100, 0]), ws = ct.logspace(-2, 3, 400), phf = ct.phaseFn(G);
  let worst = 0; for (const w of ws) { const a = (ct.fr(G, w)); const principal = Math.atan2(a[1], a[0]) * 180 / Math.PI; const d = ((phf(w) - principal) % 360 + 540) % 360 - 180; worst = Math.max(worst, Math.abs(d)); }
  chk(ID, 'fase por factores = fase principal salvo múltiplos de 360° (400 frecuencias)', worst, 0, 1e-6, false);
  /* continuidad: sin saltos mayores a 20° entre puntos vecinos */
  let jump = 0; for (let k = 1; k < ws.length; k++) jump = Math.max(jump, Math.abs(phf(ws[k]) - phf(ws[k - 1])));
  chk(ID, 'la fase continua no tiene saltos de 360°', jump < 20 ? 1 : 0, 1, 0, false);
}
/* La fase de Padé empieza en 0° y es continua (pares complejos en el semiplano derecho) */
for (const n of [1, 2, 3, 4]) {
  const G = ct.pade(0.7, n), phf = ct.phaseFn(G);
  chk(ID, `Padé de orden ${n}: fase 0° a muy baja frecuencia`, phf(1e-4), 0, 0.01, false);
  chk(ID, `Padé de orden ${n}: fase ≈ −ωθ en ωθ = 1 (error < 1° para n ≥ 2)`, Math.abs(phf(1 / 0.7) + (1 / 0.7) * 0.7 * 180 / Math.PI) < (n === 1 ? 5 : 1) ? 1 : 0, 1, 0, false);
}
/* Teorema del valor final / dcgain */
{
  const G = ct.tf([4, 8], [1, 3, 2, 8]), S = ss.stepTF(G, 200, 4001);
  near(ID, '', 'dcgain = valor final de la respuesta al escalón (si es estable)', ct.dcgain(ct.tf([4, 8], [1, 5, 8, 4])), ss.stepTF(ct.tf([4, 8], [1, 5, 8, 4]), 80, 8001).y[8000], 1e-6);
  chk(ID, 'dcgain de un integrador es infinito', ct.dcgain(ct.tf([1], [1, 0])), Infinity, 0, false);
}
/* Reglas de sintonía PID */
{
  const zn = pid.znStep({ K: 2, L: 0.5, T: 3 });
  near(LI, '', 'Ziegler–Nichols (reacción), P: Kp = T/(KL)', zn.P.Kp, 3, 1e-12);
  near(LI, '', 'ZN reacción, PI: Kp = 0.9 T/(KL) y Ti = L/0.3', zn.PI.Kp * 1000 + zn.PI.Ti, 0.9 * 3 * 1000 + 0.5 / 0.3, 1e-12);
  near(LI, '', 'ZN reacción, PID: Kp = 1.2 T/(KL), Ti = 2L, Td = L/2', zn.PID.Kp + zn.PID.Ti + zn.PID.Td, 1.2 * 3 + 1 + 0.25, 1e-12);
  const zu = pid.znUlt({ Ku: 8, Pu: 2 });
  near(LI, '', 'ZN ganancia última, PID: Kp = 0.6 Ku, Ti = Pu/2, Td = Pu/8', zu.PID.Kp + zu.PID.Ti + zu.PID.Td, 4.8 + 1 + 0.25, 1e-12);
  near(LI, '', 'ZN ganancia última, PI: Kp = 0.45 Ku, Ti = Pu/1.2', zu.PI.Kp * 10 + zu.PI.Ti, 3.6 * 10 + 2 / 1.2, 1e-12);
  const cc = pid.cohenCoon({ K: 1, L: 1, T: 5 });
  near(LI, '', 'Cohen–Coon PID: Kp = (T/KL)(4/3 + L/4T)', cc.PID.Kp, 5 * (4 / 3 + 0.05), 1e-12);
  near(LI, '', 'Cohen–Coon PID: Ti = L(32 + 6L/T)/(13 + 8L/T)', cc.PID.Ti, (32 + 1.2) / (13 + 1.6), 1e-12);
  near(LI, '', 'Cohen–Coon PID: Td = 4L/(11 + 2L/T)', cc.PID.Td, 4 / 11.4, 1e-12);
  const sm = pid.simc({ K: 1, L: 1, T: 5 });
  near(LI, '', 'SIMC (τc = θ): Kc = T/(K(τc+θ)) y Ti = min(T, 4(τc+θ))', sm.PI.Kp * 10 + sm.PI.Ti, 2.5 * 10 + 5, 1e-12);
  /* Ajuste FOPDT con dos puntos sobre una respuesta exacta */
  const N = 12001, t = Array.from({ length: N }, (_, i) => (i * 120) / (N - 1)), K = 2, L = 3, T = 8;
  const y = t.map((tt) => (tt < L ? 0 : K * (1 - Math.exp(-(tt - L) / T))));
  const fit = pid.fopdtFit(t, y);
  near(LI, '', 'ajuste de dos puntos (Smith) recupera K de un FOPDT', fit.K, K, 1e-3);
  near(LI, '', 'ajuste de dos puntos recupera T', fit.T, T, 2e-2);
  near(LI, '', 'ajuste de dos puntos recupera el retardo L', fit.L, L, 3e-2);
  /* Relé: 1/(s+1)³ */
  const rl = pid.relay(ct.tf([1], [1, 3, 3, 1]), 1, { h: 0.002, T: 80 });
  near(LI, '', 'experimento de relé: Ku = 4d/(πa) cerca del valor exacto 8 (función descriptiva, ±5 %)', rl.Ku, 8, 0.05);
  near(LI, '', 'experimento de relé: Pu cerca de 2π/√3 (±5 %)', rl.Pu, (2 * Math.PI) / Math.sqrt(3), 0.05);
  chk(ID, 'identidad Ku = 4d/(πa) del relé', rl.Ku, (4 * 1) / (Math.PI * rl.a), 1e-12);
  /* PI con antiwindup: sin integral descompensada (la saturación se respeta) */
  const sat = pid.simulate({ G: ct.tf([1], [1, 1]), h: 0.005, T: 30, r: () => 5, ctrl: { Kp: 2, Ti: 1, umin: -1, umax: 1, aw: 'back' } });
  chk(ID, 'con saturación la señal u nunca excede los límites', Math.max(...sat.u.map(Math.abs)), 1, 1e-12, false);
  const w1 = pid.simulate({ G: ct.tf([1], [1, 1]), h: 0.005, T: 30, r: (t) => (t < 10 ? 5 : 0.5), ctrl: { Kp: 2, Ti: 1, umin: -1, umax: 1, aw: 'back' } });
  const w2 = pid.simulate({ G: ct.tf([1], [1, 1]), h: 0.005, T: 30, r: (t) => (t < 10 ? 5 : 0.5), ctrl: { Kp: 2, Ti: 1, umin: -1, umax: 1, aw: 'none' } });
  const t90 = (r) => { for (let k = 2000; k < r.y.length; k++) if (Math.abs(r.y[k] - 0.5) < 0.02) return r.t[k] - 10; return Infinity; };
  chk(ID, 'antiwindup reduce el tiempo de recuperación tras la saturación', t90(w1) < t90(w2) ? 1 : 0, 1, 0, false);
}
/* Gramianos y Hankel */
{
  const S = ss.tf2ss(ct.tf([1], [1, 3, 2])), Wc = ss.gramC(S.A, S.B), Wo = ss.gramO(S.A, S.C);
  const res = la.add(la.add(la.mul(S.A, Wc), la.mul(Wc, la.T(S.A))), la.mul(S.B, la.T(S.B)));
  chk(ID, 'gramiano de controlabilidad: A·Wc + Wc·Aᵀ + BBᵀ = 0', la.normF(res), 0, 1e-12, false);
  const res2 = la.add(la.add(la.mul(la.T(S.A), Wo), la.mul(Wo, S.A)), la.mul(la.T(S.C), S.C));
  chk(ID, 'gramiano de observabilidad: AᵀWo + WoA + CᵀC = 0', la.normF(res2), 0, 1e-12, false);
}
ref.hankel.forEach((q, i) => { const hv = ss.hankel(ss.tf2ss(ct.tf(q.num, q.den))); chk(SP, `valores singulares de Hankel de ${JSON.stringify(q.num)}/${JSON.stringify(q.den)}`, Math.max(...q.hsv.map((v, k) => Math.abs(hv[k] - v) / (1e-12 + v))), 0, 1e-7, false); });
/* Realimentación de estados y observador: separación */
{
  const A = [[0, 1], [-2, -3]], B = [[0], [1]], C = [[1, 0]];
  const K = ss.acker(A, B, [[-4, 0], [-5, 0]]), L = ss.observerGain(A, C, [[-10, 0], [-12, 0]]);
  const n = 2, Acl = la.vcat(la.hcat(A, la.scale(la.mul(B, K), -1)), la.hcat(la.mul(L, C), la.sub(la.sub(A, la.mul(B, K)), la.mul(L, C))));
  const ev = la.eig(Acl);
  chk(ID, 'principio de separación: los polos del compensador son los de A−BK y A−LC', matchSet(ev, [[-4, 0], [-5, 0], [-10, 0], [-12, 0]]), 0, 1e-6, false);
}
/* Deadbeat */
{
  const S = ss.c2d(ss.make([[0, 1], [0, -1]], [[0], [1]], [[1, 0]]), 0.2, 'zoh'), K = dg.deadbeat(S.A, S.B), Acl = la.sub(S.A, la.mul(S.B, K));
  const A2 = la.mul(Acl, Acl);
  chk(ID, 'regulador deadbeat de 2.º orden: (A−BK)² = 0', la.normF(A2), 0, 1e-9, false);
}
/* Aliasing y mapeos */
{
  chk(ID, 'aliasing: 9 Hz muestreada a 10 Hz aparece como −1 Hz', dg.alias(2 * Math.PI * 9, 0.1) / (2 * Math.PI), -1, 1e-12);
  const z = dg.sToZ([-1, 2], 0.1), s = dg.zToS(z, 0.1);
  chk(ID, 's → z → s es la identidad dentro de la banda primaria', Math.hypot(s[0] + 1, s[1] - 2), 0, 1e-12, false);
  const p = dg.poleZW(0.5, 3, 0.05);
  near(ID, '', 'polo de z con ζ = 0.5, ωn = 3, T = 0.05: |z| = e^{−ζωnT}', Math.hypot(p[0], p[1]), Math.exp(-0.5 * 3 * 0.05), 1e-12);
}
/* Clasificación de equilibrios */
{
  chk(LI, 'clasificación [[0,1],[−1,0]] → centro', nl.classify([[0, 1], [-1, 0]]), 'centro', 0, false);
  chk(LI, 'clasificación [[0,1],[−2,−3]] → nodo estable', nl.classify([[0, 1], [-2, -3]]), 'nodo estable', 0, false);
  chk(LI, 'clasificación [[0,1],[1,0]] → punto silla', nl.classify([[0, 1], [1, 0]]), 'punto silla', 0, false);
  chk(LI, 'clasificación [[0,1],[−1,−0.5]] → foco estable', nl.classify([[0, 1], [-1, -0.5]]), 'foco estable', 0, false);
}
/* Integral de Bode de la sensibilidad (Bode 1945; Freudenberg–Looze): ∫ ln|S| dω = π Σ Re(p_i) */
{
  const L = ct.tf([5], [1, 3, 2, 0.0001, 0].slice(0, 4).concat([])); // lazo con grado relativo 3
  const L2 = ct.tf([4], [1, 3, 2, 1]);                                   // grado relativo 3, estable en abierto
  const S = ct.sens(L2);
  let integ = 0, a = -4, b = 5, n = 400000;
  const wlo = 1e-6, whi = 1e5, N = 200000; let prev = null;
  for (let k = 0; k <= N; k++) { const w = wlo * Math.pow(whi / wlo, k / N), v = Math.log(ct.mag(S, w)); if (prev) integ += 0.5 * (v * w + prev.v * prev.w) * Math.log(whi / wlo) / N; prev = { w, v }; }
  const closedStable = ct.poles(ct.comp(L2)).every((p) => p[0] < 0);
  if (!closedStable) chk(LI, 'Bode: ∫ ln|S| dω = 0 para lazo estable con grado relativo ≥ 2 (lazo elegido es inestable en cerrado: se usa el caso estable)', 0, 0, 0, false);
  const L3 = ct.tf([1.5], [1, 3, 2, 1]);
  const S3 = ct.sens(L3); integ = 0; prev = null;
  for (let k = 0; k <= N; k++) { const w = wlo * Math.pow(whi / wlo, k / N), v = Math.log(ct.mag(S3, w)); if (prev) integ += 0.5 * (v * w + prev.v * prev.w) * Math.log(whi / wlo) / N; prev = { w, v }; }
  chk(LI, 'teorema de la integral de Bode: ∫₀^∞ ln|S(jω)| dω = 0 (lazo estable, grado relativo 3)', integ, 0, 2e-3, false);
  /* Con un polo inestable p = 1: ∫ = π p */
  const L4 = ct.tf([6], [1, -1, 2, 0].slice(0, 3).concat([1]).slice(0, 4)); // s³ − s² + 2 s + 1 ... se comprueba más abajo
  const Lu = ct.tf([8], [1, 1, 3, -1]);                                     // polo inestable y grado relativo 3
  const Su = ct.sens(Lu), cl = ct.poles(ct.comp(Lu)), pu = ct.poles(Lu).filter((p) => p[0] > 0).reduce((s, p) => s + p[0], 0);
  if (cl.every((p) => p[0] < 0)) {
    integ = 0; prev = null;
    for (let k = 0; k <= N; k++) { const w = wlo * Math.pow(whi / wlo, k / N), v = Math.log(ct.mag(Su, w)); if (prev) integ += 0.5 * (v * w + prev.v * prev.w) * Math.log(whi / wlo) / N; prev = { w, v }; }
    near(LI, '', 'Bode con un polo inestable: ∫ ln|S| dω = π Σ Re(pᵢ)', integ, Math.PI * pu, 5e-3);
  }
}
/* Relación Lyapunov: V = xᵀPx decrece */
{
  const A = [[-1, 2], [-3, -2]], Q = [[2, 0], [0, 2]];
  const P = la.lyap(la.T(A), Q.map((r) => r.slice())); // Aᵀ P + P A + Q = 0 → X resuelve A' X + X A = −Q
  const res = la.add(la.add(la.mul(la.T(A), P), la.mul(P, A)), Q);
  chk(ID, 'Lyapunov: AᵀP + PA = −Q', la.normF(res), 0, 1e-12, false);
  const ev = la.eig(P);
  chk(ID, 'Lyapunov: P es definida positiva si A es Hurwitz', Math.min(...ev.map((e) => e[0])) > 0 ? 1 : 0, 1, 0, false);
}
/* Padé del retardo */
{
  const th = 0.5, G = ct.pade(th, 3), w = 2, a = ct.fr(G, w), e = cx.exp([0, -w * th]);
  chk(ID, 'Padé de orden 3 del retardo: error de fase < 10⁻⁴ en ωθ = 1', Math.hypot(a[0] - e[0], a[1] - e[1]), 0, 1e-4, false);
  chk(ID, 'Padé tiene módulo exactamente 1 sobre el eje imaginario', ct.mag(G, 7.3), 1, 1e-12);
}

/* ================= Números citados en los capítulos 19–27 ================= */
{
  const C = ref.casos, PI = Math.PI;
  /* Cap. 25: ecuación de Lyapunov */
  const A25 = [[0, 1], [-2, -3]], P25 = la.lyap(la.T(A25), [[1, 0], [0, 1]]);
  chk(SP, 'cap. 25: Lyapunov AᵀP + PA = −I para A = [[0,1],[−2,−3]] (SciPy)', matErr(P25, C.lyap25), 0, 1e-10, false);
  /* Cap. 25: van der Pol con μ = 3 y 4 (RK4 frente a DOP853) */
  for (const mu of ['3', '4']) {
    const sim = nl.simulate(nl.vdp(+mu), [0.1, 0], 200, 0.005, () => 0, 2), pk = [];
    let amp = 0; for (let k = 1; k < sim.x.length - 1; k++) if (sim.t[k] > 120) { amp = Math.max(amp, Math.abs(sim.x[k][0])); if (sim.x[k][0] > sim.x[k - 1][0] && sim.x[k][0] > sim.x[k + 1][0]) pk.push(sim.t[k]); }
    const per = (pk[pk.length - 1] - pk[0]) / (pk.length - 1);
    chk(SP, `cap. 25: van der Pol μ = ${mu}, amplitud del ciclo límite (DOP853)`, amp, C.vdp34[mu + '.0'].amp, 2e-3);
    chk(SP, `cap. 25: van der Pol μ = ${mu}, periodo del ciclo límite (DOP853)`, per, C.vdp34[mu + '.0'].per, 3e-3);
  }
  /* Cap. 25: función descriptiva, ciclos límite con G = K/(s(s+1)²) */
  for (const K of ['2.2', '2.5', '4.0', '8.0']) {
    const lc = nl.df.limitCycle(ct.tf([+K], [1, 2, 1, 0]), (A) => nl.df.sat(A, 1, 1));
    chk(SP, `cap. 25: saturación con K = ${K}, amplitud del ciclo (N(A) por cuadratura de SciPy)`, lc.A[0], C.df_sat[K].A, 1e-6);
    chk(SP, `cap. 25: saturación con K = ${K}, frecuencia del ciclo = 1 rad/s`, lc.w, 1, 1e-6);
  }
  for (const [key, v] of Object.entries(C.df_hys)) {
    const [K, h] = key.split('|').map(Number), G = ct.tf([K], [1, 2, 1, 0]);
    let a = 0.3, b = 1; const f = (w) => ct.fr(G, w)[1] + (PI * h) / 4;
    for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; }
    const w = (a + b) / 2, re = ct.fr(G, w)[0], A = Math.hypot((-re * 4) / PI, h);
    chk(SP, `cap. 25: relé con histéresis K = ${K}, h = ${h}: amplitud y frecuencia del ciclo`, Math.hypot(A - v.A, w - v.w), 0, 1e-6, false);
  }
  /* Cap. 27: levitador magnético */
  const Pm = nl.plants.maglev, e = Pm.equil(0.01), L = Pm.lin(0.01);
  chk(SP, 'cap. 27: levitador, corriente de equilibrio a 10 mm', e.i0, C.maglev.i0, 1e-12);
  chk(SP, 'cap. 27: levitador, A₂₁ = 2g/y₀ y B₂ = −2g/i₀ (linealización)', Math.hypot(L.A[1][0] - C.maglev.a, L.B[1][0] - C.maglev.b), 0, 1e-9, false);
  for (const q of ['1000', '10000', '1000000']) {
    const K = ss.lqr(L.A, L.B, [[+q, 0], [0, 1]], [[1]]).K[0], r = C.maglev.q[q];
    chk(SP, `cap. 27: levitador, LQR con q = ${q}: ganancia K (Riccati de SciPy)`, Math.hypot(K[0] - r.K[0], K[1] - r.K[1]) / Math.hypot(r.K[0], r.K[1]), 0, 1e-9, false);
    const pol = la.eig(L.A.map((row, i) => row.map((v, j) => v - L.B[i][0] * K[j]))).map((z) => z[0]).sort((x, y) => x - y);
    chk(SP, `cap. 27: levitador, LQR con q = ${q}: parte real de los polos de lazo cerrado`, Math.max(Math.abs(pol[0] - r.poles[0]), Math.abs(pol[1] - r.poles[1])) / Math.abs(r.poles[0]), 0, 1e-7, false);
  }
  /* Cap. 26: MPC del carrito con restricciones */
  const Ts = 0.2, A2 = [[1, Ts], [0, 1]], B2 = [[Ts * Ts / 2], [Ts]], Q2 = [[1, 0], [0, 0.1]], R2 = [[0.1]];
  const cost = (o) => { let J = 0; for (let k = 0; k < o.x.length; k++) J += o.x[k][0] ** 2 * Q2[0][0] + o.x[k][1] ** 2 * Q2[1][1] + R2[0][0] * o.u[k] ** 2; return J; };
  const dl = ss.dlqr(A2, B2, Q2, R2);
  chk(SP, 'cap. 26: LQR discreto del carrito, ganancia K (Riccati discreta de SciPy)', Math.hypot(dl.K[0][0] - C.mpc.K[0], dl.K[0][1] - C.mpc.K[1]), 0, 1e-9, false);
  for (const [N, key] of [[8, 'mpc8'], [3, 'mpc3'], [1, 'mpc1']]) {
    const c = mpc.setup(A2, B2, Q2, R2, N, -0.5, 0.5), r = mpc.simulate(c, [5, 0], 75);
    chk(SP, `cap. 26: MPC con N = ${N}, u_máx = 0.5: costo en lazo cerrado de 75 pasos (QP con lsq_linear)`, cost(r), C.mpc.J[key], 1e-5);
  }
  const cl = mpc.setup(A2, B2, Q2, R2, 1, -0.5, 0.5), rl = mpc.simulate(cl, [5, 0], 75, { unconstrained: true });
  chk(SP, 'cap. 26: LQR recortado a ±0.5: costo de 75 pasos', cost(rl), C.mpc.J.lqrclip, 1e-9);
  chk(ID, 'cap. 26: el MPC con N = 1 y restricciones coincide con el LQR recortado', Math.abs(cost(mpc.simulate(cl, [5, 0], 75)) - cost(rl)) / cost(rl), 0, 1e-6, false);
  {
    const c = mpc.setup([[1.2]], [[1]], [[1]], [[0.1]], 8, -1, 1);
    const ok = (x0) => Math.abs(mpc.simulate(c, [x0], 40).x[39][0]) < 1e-3;
    chk(ID, 'cap. 26: x⁺ = 1.2x + u, |u| ≤ 1: se recupera x₀ = 4.9 pero no x₀ = 5.2 (límite 1/(a−1) = 5)', (ok(4.9) ? 1 : 0) + (ok(5.2) ? 0 : 1), 2, 0, false);
  }
  /* Cap. 24: Wood–Berry */
  const G0 = [[12.8, -18.9], [6.6, -19.4]], Gi = la.inv(G0), rga = G0.map((r, i) => r.map((v, j) => v * Gi[j][i]));
  chk(SP, 'cap. 24: RGA de Wood–Berry en régimen estacionario', matErr(rga, C.wb.rga), 0, 1e-12, false);
  const sv = la.svdvals(G0).sort((a, b) => b - a);
  chk(SP, 'cap. 24: valores singulares de G(0) de Wood–Berry', Math.hypot(sv[0] - C.wb.sv[0], sv[1] - C.wb.sv[1]), 0, 1e-9, false);
  /* Cap. 27: servo del motor */
  const Gs = nl.plants.motor.tfPos(), pls = ct.poles(Gs).map((p) => p[0]).sort((a, b) => a - b);
  chk(SP, 'cap. 27: polos del servo del motor (numpy)', Math.max(...pls.map((p, i) => Math.abs(p - C.servo.poles[i]))), 0, 1e-6, false);
  const ms = ct.margins(ct.series(ct.tf([20], [1]), Gs), [1e-2, 1e3]);
  chk(PY, 'cap. 27: servo con P (K_p = 20): margen de fase y frecuencia de cruce (python-control)', Math.hypot(ms.pm - C.servo.pm, ms.wgc - C.servo.wgc), 0, 1e-3, false);
  chk(PY, 'cap. 27: servo con P (K_p = 20): margen de ganancia y frecuencia de cruce de fase (python-control)', Math.hypot(ms.gm - C.servo.gm, ms.wpc - C.servo.wpc), 0, 1e-3, false);
}

const out = { ok, bad, fecha: new Date().toISOString().slice(0, 10), rows };
fs.writeFileSync(path.join(__dirname, 'resultados.json'), JSON.stringify(out));
console.log(`${ok} de ${ok + bad} pruebas superadas`);
process.exit(bad ? 1 : 0);
