# ======================= Números citados en los capítulos 19–27 =======================
casos = {}
# Cap. 25: ecuación de Lyapunov del texto, van der Pol con μ = 3 y 4
A25 = np.array([[0, 1], [-2, -3.0]])
casos['lyap25'] = sl.solve_continuous_lyapunov(A25.T, -np.eye(2)).tolist()
casos['vdp34'] = {}
for mu in [3.0, 4.0]:
    f = lambda t, x: [x[1], mu * (1 - x[0]**2) * x[1] - x[0]]
    s = integrate.solve_ivp(f, [0, 200], [0.1, 0], method='DOP853', rtol=1e-11, atol=1e-12, dense_output=True)
    tt = np.linspace(0, 200, 80001); xx = s.sol(tt)[0]; sel = tt > 120
    peaks = [tt[i] for i in range(1, len(tt) - 1) if xx[i] > xx[i-1] and xx[i] > xx[i+1] and tt[i] > 120]
    casos['vdp34'][str(mu)] = {'amp': float(np.max(np.abs(xx[sel]))), 'per': float(np.mean(np.diff(peaks)))}
# Cap. 25: ciclos límite por función descriptiva (cuadratura) con G = K/(s(s+1)²)
def dfsat(A): return N_numeric(sat, A)[0]
casos['df_sat'] = {}
for K in [2.2, 2.5, 4.0, 8.0]:
    Gj = lambda w: K / ((1j * w) * (1j * w + 1)**2)
    w180 = 1.0                                   # fase −180° en ω = 1
    need = 1 / abs(Gj(w180))
    A = optimize.brentq(lambda a: dfsat(a) - need, 1.0001, 100)
    casos['df_sat'][str(K)] = {'A': float(A), 'w': w180}
casos['df_hys'] = {}
for K, h in [(2.0, 0.1), (2.0, 0.3), (1.0, 0.1)]:
    Gj = lambda w: K / ((1j * w) * (1j * w + 1)**2)
    w = optimize.brentq(lambda w: Gj(w).imag + math.pi * h / 4, 0.3, 1.0)
    A = math.sqrt((-Gj(w).real * 4 / math.pi)**2 + h * h)
    casos['df_hys'][f'{K}|{h}'] = {'A': float(A), 'w': float(w)}
# Cap. 27: levitador a 10 mm, LQR para q = 1e3, 1e4, 1e6
m_, k_, g_ = 0.05, 2.4e-4, 9.81
y0 = 0.01; i0 = y0 * math.sqrt(m_ * g_ / k_)
Am = np.array([[0, 1], [2 * g_ / y0, 0]]); Bm = np.array([[0], [-2 * g_ / i0]])
casos['maglev'] = {'i0': i0, 'a': float(Am[1, 0]), 'b': float(Bm[1, 0]), 'q': {}}
for q in [1e3, 1e4, 1e6]:
    Pm = sl.solve_continuous_are(Am, Bm, np.diag([q, 1.0]), np.array([[1.0]]))
    Km = (Bm.T @ Pm).flatten()
    casos['maglev']['q'][str(int(q))] = {'K': Km.tolist(), 'poles': sorted(np.linalg.eigvals(Am - Bm @ Km.reshape(1, 2)).real.tolist())}
# Cap. 26: MPC del carrito (Ts = 0.2): costo en lazo cerrado con restricciones, QP resuelto por mínimos cuadrados acotados
Ts = 0.2; A2 = np.array([[1, Ts], [0, 1]]); B2 = np.array([[Ts**2 / 2], [Ts]]); Q2 = np.diag([1, 0.1]); R2 = np.array([[0.1]])
P2 = sl.solve_discrete_are(A2, B2, Q2, R2); K2 = np.linalg.solve(R2 + B2.T @ P2 @ B2, B2.T @ P2 @ A2)
casos['mpc'] = {'K': K2.flatten().tolist(), 'P': P2.tolist(), 'J': {}}
def mpc_cost(N, um, x0, steps=75, lqr_clip=False):
    n = 2
    Sx = np.zeros((N * n, n)); Su = np.zeros((N * n, N)); Ap = np.eye(n)
    for k in range(N):
        Ap = A2 @ Ap; Sx[k*n:(k+1)*n] = Ap; Apow = np.eye(n)
        for j in range(k, -1, -1):
            Su[k*n:(k+1)*n, j:j+1] = Apow @ B2; Apow = A2 @ Apow
    Qb = np.zeros((N*n, N*n))
    for k in range(N): Qb[k*n:(k+1)*n, k*n:(k+1)*n] = P2 if k == N - 1 else Q2
    H = 2 * (Su.T @ Qb @ Su + np.eye(N) * R2[0, 0]); G = 2 * Su.T @ Qb @ Sx
    Lc = np.linalg.cholesky(H); x = np.array(x0, float); J = 0.0
    for _ in range(steps):
        if lqr_clip: u = float(np.clip(-(K2 @ x)[0], -um, um))
        else:
            res = optimize.lsq_linear(Lc.T, -np.linalg.solve(Lc, G @ x), bounds=(-um, um), method='bvls', tol=1e-14)
            u = float(res.x[0])
        J += float(x @ Q2 @ x + R2[0, 0] * u * u)
        x = A2 @ x + B2.flatten() * u
    return J
casos['mpc']['J']['mpc8'] = mpc_cost(8, 0.5, [5, 0])
casos['mpc']['J']['mpc3'] = mpc_cost(3, 0.5, [5, 0])
casos['mpc']['J']['lqrclip'] = mpc_cost(1, 0.5, [5, 0], lqr_clip=True)
casos['mpc']['J']['mpc1'] = mpc_cost(1, 0.5, [5, 0])
# Cap. 24: Wood–Berry, RGA y valores singulares de G(0)
G0 = np.array([[12.8, -18.9], [6.6, -19.4]])
casos['wb'] = {'rga': (G0 * np.linalg.inv(G0).T).tolist(), 'sv': np.linalg.svd(G0, compute_uv=False).tolist(), 'det': float(np.linalg.det(G0))}
# Cap. 27: servo del motor, polos y margen de fase del P (python-control)
Gm = ct.tf([0.01], [0.005, 0.06, 0.1001, 0])
gm, pm, wcg, wcp = ct.margin(20 * Gm)
casos['servo'] = {'poles': sorted(np.roots([0.005, 0.06, 0.1001, 0]).real.tolist()), 'pm': float(pm), 'wgc': float(wcp), 'gm': float(gm), 'wpc': float(wcg)}
ref['casos'] = casos

