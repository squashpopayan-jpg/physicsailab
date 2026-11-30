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
