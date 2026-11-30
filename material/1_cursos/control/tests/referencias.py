"""Referencias independientes para validar la biblioteca del curso (src/core/30-cx.js … 35-nl.js).
python-control 0.10, SciPy, NumPy, SymPy y mpmath. Escribe tests/referencias.json.
Ejecutar: python tests/referencias.py"""
import json, math
import numpy as np
import scipy.linalg as sl
import scipy.signal as sg
from scipy import integrate, optimize
import control as ct
import sympy as sp
import warnings; warnings.filterwarnings('ignore')

def hinf_h2(n, d):
    """H∞ por barrido fino + refinamiento (SciPy) y H2 por Lyapunov (SciPy); sistemas estables y estrictamente propios."""
    S = sg.tf2ss(n, d); A, B, C = S[0], S[1], S[2]
    g = lambda w: abs(sg.freqs(n, d, [w])[1][0])
    ws = np.logspace(-4, 4, 40001); v = np.array([abs(x) for x in sg.freqs(n, d, ws)[1]])
    i = int(np.argmax(v)); lo, hi = ws[max(i-1, 0)], ws[min(i+1, len(ws)-1)]
    r = optimize.minimize_scalar(lambda w: -g(w), bounds=(lo, hi), method='bounded', options={'xatol': 1e-12})
    W = sl.solve_continuous_lyapunov(A, -B @ B.T)
    return float(max(-r.fun, v[i])), float(r.x), float(np.sqrt(np.trace(C @ W @ C.T)))

rng = np.random.default_rng(20261121)
ref = {}
def tolist(x):
    if isinstance(x, (np.ndarray,)): return x.tolist()
    if isinstance(x, (np.floating, np.integer)): return float(x)
    return x

# ======================= Funciones de transferencia de prueba =======================
TFS = {
    'a': ([1], [1, 3, 2, 0]),          # 1/(s(s+1)(s+2))
    'b': ([10], [1, 3, 2, 0]),
    'c': ([1, 2], [1, 3, 2, 5]),       # inestable
    'd': ([4], [1, 1.2, 4]),
    'e': ([2, 1], [1, 4, 6, 4, 1]),
    'f': ([1, -1], [1, 2, 3]),         # cero en el semiplano derecho
    'g': ([5], [1, 2, 2, 1]),
    'h': ([10, 10], [1, 10, 0]),
    'i': ([1], [1, 0.2, 1]),
    'j': ([20, 40], [1, 5, 14, 20, 0]),
    'k': ([1], [1, 4, 5, 2]),
    'l': ([3, 1], [1, 2, 10, 0]),
}
ref['tf'] = {}
for name, (n, d) in TFS.items():
    G = ct.tf(n, d)
    pz = ct.poles(G); zz = ct.zeros(G)
    ws = [0.01, 0.1, 0.5, 1, 2, 5, 20, 100]
    fr = ct.frequency_response(G, ws)
    resp = np.asarray(fr.frdata).reshape(-1)
    r = {
        'num': n, 'den': d,
        'poles': [[float(p.real), float(p.imag)] for p in pz],
        'zeros': [[float(z.real), float(z.imag)] for z in zz],
        'w': ws, 're': [float(x.real) for x in resp], 'im': [float(x.imag) for x in resp],
    }
    stable = all(p.real < 0 for p in pz)
    # escalón exacto (python-control usa discretización exacta del espacio de estados)
    T = np.linspace(0, 12, 1201)
    t, y = ct.step_response(G, T)
    r['step_t'] = [0.5, 1, 2, 4, 8, 12]
    r['step_y'] = [float(np.interp(tt, t, y)) for tt in r['step_t']]
    m = ct.stability_margins(G)
    r['margins'] = {'gm': float(m[0]), 'pm': float(m[1]), 'wpc': float(m[3]), 'wgc': float(m[4])}
    # lazo cerrado unitario: polos y N de Nyquist
    r['cl'] = {}
    for K in [0.2, 1, 5, 20]:
        rts = np.roots(np.polyadd(d, K * np.array(n, float)))
        r['cl'][str(K)] = int(np.sum(rts.real > 1e-9))
    if stable:
        if len(d) - len(n) >= 1:
            r['hinf'], _, r['h2'] = hinf_h2(n, d)
    ref['tf'][name] = r

# ======================= Routh–Hurwitz: polinomios aleatorios =======================
ref['routh'] = []
for _ in range(60):
    n = int(rng.integers(3, 8))
    c = np.concatenate([[1.0], np.round(rng.uniform(-1, 4, n), 2)])
    rts = np.roots(c)
    # evitar raíces en el eje imaginario o ceros exactos
    if np.any(np.abs(rts.real) < 1e-3) or np.any(np.abs(c) < 1e-9): continue
    ref['routh'].append({'p': c.tolist(), 'rhp': int(np.sum(rts.real > 0))})
ref['routh'] = ref['routh'][:40]

# ======================= Álgebra lineal =======================
ref['la'] = []
for _ in range(10):
    n = int(rng.integers(2, 6))
    A = np.round(rng.normal(size=(n, n)), 2)
    B = np.round(rng.normal(size=(n, 2)), 2)
    Q = np.round(rng.normal(size=(n, n)), 2); Q = Q @ Q.T + np.eye(n)
    ev = np.linalg.eigvals(A)
    ref['la'].append({
        'A': A.tolist(), 'B': B.tolist(), 'Q': Q.tolist(),
        'eig': sorted([[float(e.real), float(e.imag)] for e in ev]),
        'expm': sl.expm(A).tolist(),
        'det': float(np.linalg.det(A)), 'inv': np.linalg.inv(A).tolist(),
        'svd': np.linalg.svd(np.hstack([A, B]), compute_uv=False).tolist(),
        'charpoly': np.poly(A).tolist(),
        'rank': int(np.linalg.matrix_rank(np.hstack([A, A @ B[:, :1], B]))),
    })
    # Lyapunov (A estabilizada)
    As = A - (max(0, max(ev.real)) + 0.5) * np.eye(n)
    ref['la'][-1]['As'] = As.tolist()
    ref['la'][-1]['lyap'] = sl.solve_continuous_lyapunov(As, -Q).tolist()
    Ad = As / (np.max(np.abs(np.linalg.eigvals(As))) + 0.2)
    ref['la'][-1]['Ad'] = Ad.tolist()
    ref['la'][-1]['dlyap'] = sl.solve_discrete_lyapunov(Ad, Q).tolist()

# ======================= Espacio de estados: LQR, Kalman, Ackermann =======================
ref['ss'] = []
systems = [
    ([[0, 1], [0, 0]], [[0], [1]], [[1, 0]], np.diag([1, 0]), [[1]]),
    ([[0, 1], [-2, -3]], [[0], [1]], [[1, 0]], np.diag([10, 1]), [[0.1]]),
    ([[0, 1, 0], [0, 0, 1], [-6, -11, -6]], [[0], [0], [1]], [[1, 0, 0]], np.diag([1, 1, 1]), [[1]]),
    ([[0, 1, 0, 0], [0, -0.1, -0.1962, 0], [0, 0, 0, 1], [0, 0.2, 11.772, 0]], [[0], [1], [0], [-2]], [[1, 0, 0, 0]], np.diag([10, 1, 100, 1]), [[0.1]]),
    ([[1, 2], [3, -1]], [[0], [1]], [[1, 1]], np.diag([1, 2]), [[2]]),
]
for A, B, C, Q, R in systems:
    A = np.array(A, float); B = np.array(B, float); C = np.array(C, float); Q = np.array(Q, float); R = np.array(R, float)
    n = A.shape[0]
    Kc, Pc, Ec = ct.lqr(ct.ss(A, B, C, 0), Q, R)
    Lk, Pk, Ek = ct.lqe(A, np.eye(n), C, np.eye(n) * 0.5, np.array([[0.2]]))
    des = [-2 - i for i in range(n)]
    Ka = ct.acker(A, B, des)
    h2 = None
    d = {
        'A': A.tolist(), 'B': B.tolist(), 'C': C.tolist(), 'Q': Q.tolist(), 'R': R.tolist(),
        'K': Kc.tolist(), 'P': Pc.tolist(), 'Eig': sorted([[float(e.real), float(e.imag)] for e in Ec]),
        'L': Lk.tolist(), 'Pk': Pk.tolist(), 'acker': Ka.tolist(), 'des': des,
        'ctrb_rank': int(np.linalg.matrix_rank(ct.ctrb(A, B))), 'obsv_rank': int(np.linalg.matrix_rank(ct.obsv(A, C))),
        'care_scipy': sl.solve_continuous_are(A, B, Q, R).tolist(),
    }
    # discreto
    T = 0.1
    sd = ct.c2d(ct.ss(A, B, C, 0), T, 'zoh')
    Ad_, Bd_ = np.array(sd.A), np.array(sd.B)
    d['Ad'] = Ad_.tolist(); d['Bd'] = Bd_.tolist()
    d['dare'] = sl.solve_discrete_are(Ad_, Bd_, Q, R).tolist()
    Kd, Pd, Ed = ct.dlqr(Ad_, Bd_, Q, R)
    d['Kd'] = Kd.tolist()
    # Kalman discreto estacionario
    Pp = sl.solve_discrete_are(Ad_.T, C.T, np.eye(n) * 0.5, np.array([[0.2]]))
    d['dkal_P'] = Pp.tolist()
    d['dkal_K'] = (Pp @ C.T @ np.linalg.inv(C @ Pp @ C.T + np.array([[0.2]]))).tolist()
    tu = ct.c2d(ct.ss(A, B, C, 0), T, 'tustin')
    d['tustin'] = {'A': np.array(tu.A).tolist(), 'B': np.array(tu.B).tolist(), 'C': np.array(tu.C).tolist(), 'D': np.array(tu.D).tolist()}
    ref['ss'].append(d)

# ss2tf / tf2ss, normas H2 y H∞
ref['ss2tf'] = []
for A, B, C, D in [([[0, 1], [-2, -3]], [[0], [1]], [[1, 0]], [[0]]), ([[-1, 2, 0], [0, -3, 1], [1, 0, -2]], [[1], [0], [2]], [[1, -1, 0]], [[0.5]]), ([[0, 1, 0], [0, 0, 1], [-6, -11, -6]], [[0], [0], [1]], [[1, 2, 3]], [[0]])]:
    S = ct.ss(A, B, C, D)
    G = ct.tf(S)
    ref['ss2tf'].append({'A': A, 'B': B, 'C': C, 'D': D, 'num': np.array(G.num[0][0]).tolist(), 'den': np.array(G.den[0][0]).tolist()})
ref['hankel'] = []
for n, d in [([1], [1, 3, 2]), ([1], [1, 0.2, 1]), ([2, 1], [1, 2, 5, 3]), ([10], [1, 4, 9, 10])]:
    S = sg.tf2ss(n, d); A, B, C = S[0], S[1], S[2]
    Wc = sl.solve_continuous_lyapunov(A, -B @ B.T); Wo = sl.solve_continuous_lyapunov(A.T, -C.T @ C)
    ref['hankel'].append({'num': n, 'den': d, 'hsv': sorted(np.sqrt(np.abs(np.linalg.eigvals(Wc @ Wo))).tolist(), reverse=True)})
ref['norms'] = []
for n, d in [([1], [1, 0.2, 1]), ([1], [1, 3, 2]), ([2, 1], [1, 2, 5, 3]), ([10], [1, 4, 9, 10])]:
    G = ct.tf(n, d)
    hi_, w_, h2_ = hinf_h2(n, d)
    ref['norms'].append({'num': n, 'den': d, 'hinf': hi_, 'w': w_, 'h2': h2_})

# ======================= Discreto: c2d de funciones de transferencia, Jury =======================
ref['c2d'] = []
for n, d in [([1], [1, 1]), ([1], [1, 3, 2]), ([4], [1, 1.2, 4]), ([1], [1, 0]), ([2, 1], [1, 4, 6, 4, 1][:4])]:
    for T in [0.05, 0.4]:
        for meth in ['zoh', 'tustin']:
            Gd = ct.c2d(ct.tf(n, d), T, meth)
            nn = np.array(Gd.num[0][0]); dd = np.array(Gd.den[0][0])
            u = np.ones(40)
            y = sg.dlsim((nn, dd, T), u)[1].reshape(-1)
            ref['c2d'].append({'num': n, 'den': d, 'T': T, 'm': meth, 'dnum': nn.tolist(), 'dden': dd.tolist(), 'y': y[:40].tolist()})
ref['jury'] = []
for _ in range(40):
    n = int(rng.integers(2, 6))
    c = np.concatenate([[1.0], np.round(rng.uniform(-1.6, 1.6, n), 2)])
    r = np.abs(np.roots(c))
    if np.any(np.abs(r - 1) < 1e-3): continue
    ref['jury'].append({'p': c.tolist(), 'stable': bool(np.all(r < 1))})

# ======================= Sistemas no lineales =======================
# Péndulo invertido sobre carro con SymPy (Lagrange)
M_, m_, l_, g_, b_ = sp.symbols('M m l g b', positive=True)
th, thd, xd, F = sp.symbols('th thd xd F')
xdd, thdd = sp.symbols('xdd thdd')
eq1 = (M_ + m_) * xdd + m_ * l_ * (thdd * sp.cos(th) - thd**2 * sp.sin(th)) - (F - b_ * xd)
eq2 = l_ * thdd + xdd * sp.cos(th) - g_ * sp.sin(th)
sol = sp.solve([eq1, eq2], [xdd, thdd], dict=True)[0]
fx = sp.lambdify((M_, m_, l_, g_, b_, th, thd, xd, F), [sol[xdd], sol[thdd]])
ref['cartpole'] = []
for _ in range(8):
    p = [1.0 + rng.random(), 0.1 + 0.3 * rng.random(), 0.3 + 0.5 * rng.random(), 9.81, 0.05 + 0.2 * rng.random()]
    st = [float(rng.uniform(-1, 1)), float(rng.uniform(-1, 1)), float(rng.uniform(-1.2, 1.2)), float(rng.uniform(-2, 2))]
    Fv = float(rng.uniform(-5, 5))
    a = fx(*p, st[2], st[3], st[1], Fv)
    ref['cartpole'].append({'p': p, 'x': st, 'F': Fv, 'xdd': float(a[0]), 'thdd': float(a[1])})
# linealización simbólica
Mn, mn, ln, gn, bn = 1.0, 0.2, 0.5, 9.81, 0.1
Ls = sp.Matrix([sol[xdd], sol[thdd]])
vars_ = sp.Matrix([sp.Symbol('x'), xd, th, thd])
fvec = sp.Matrix([xd, sol[xdd], thd, sol[thdd]])
Jx = fvec.jacobian(vars_).subs({M_: Mn, m_: mn, l_: ln, g_: gn, b_: bn, th: 0, thd: 0, xd: 0, F: 0})
Jb = fvec.diff(F).subs({M_: Mn, m_: mn, l_: ln, g_: gn, b_: bn, th: 0, thd: 0, xd: 0, F: 0})
ref['cartpole_lin'] = {'A': np.array(Jx.tolist(), float).tolist(), 'B': np.array(Jb.tolist(), float).flatten().tolist()}
# Van der Pol (SciPy DOP853) y periodo del ciclo límite
ref['vdp'] = {}
for mu in [0.5, 1.0, 2.0]:
    f = lambda t, x: [x[1], mu * (1 - x[0]**2) * x[1] - x[0]]
    s = integrate.solve_ivp(f, [0, 120], [0.1, 0], method='DOP853', rtol=1e-11, atol=1e-12, dense_output=True)
    tt = np.linspace(0, 120, 24001); xx = s.sol(tt)[0]
    sel = tt > 70
    amp = float(np.max(np.abs(xx[sel])))
    peaks = [tt[i] for i in range(1, len(tt) - 1) if xx[i] > xx[i-1] and xx[i] > xx[i+1] and tt[i] > 70]
    per = float(np.mean(np.diff(peaks)))
    ref['vdp'][str(mu)] = {'amp': amp, 'per': per, 'x10': float(s.sol(10.0)[0]), 'x25': float(s.sol(25.0)[0])}
# Función descriptiva por cuadratura
def N_numeric(phi, A):
    a1 = integrate.quad(lambda t: phi(A * math.sin(t)) * math.cos(t), 0, 2 * math.pi, limit=400)[0]
    b1 = integrate.quad(lambda t: phi(A * math.sin(t)) * math.sin(t), 0, 2 * math.pi, limit=400)[0]
    return [b1 / (math.pi * A), a1 / (math.pi * A)]
sat = lambda x: max(-1, min(1, x))
def relay_h(h, M=1.0):
    state = {'s': 1.0}
    return None
ref['df'] = {'sat': {str(A): N_numeric(sat, A) for A in [1.5, 2, 5]},
             'dead': {str(A): N_numeric(lambda x: x - sat(x), A) for A in [1.5, 2, 5]},
             'relay': {str(A): N_numeric(lambda x: 1.0 if x >= 0 else -1.0, A) for A in [0.7, 2, 5]}}
# MPC: QP con cotas vía mínimos cuadrados acotados
ref['qp'] = []
for N in [5, 10, 20]:
    A = np.array([[1, 0.1], [0, 1]]); B = np.array([[0.005], [0.1]]); Q = np.diag([1, 0.1]); R = np.array([[0.01]])
    P = sl.solve_discrete_are(A, B, Q, R)
    n = 2
    Sx = np.zeros((N * n, n)); Su = np.zeros((N * n, N)); Ap = np.eye(n)
    for k in range(N):
        Ap = A @ Ap; Sx[k*n:(k+1)*n] = Ap
        Apow = np.eye(n)
        for j in range(k, -1, -1):
            Su[k*n:(k+1)*n, j:j+1] = Apow @ B; Apow = A @ Apow
    Qb = np.zeros((N*n, N*n))
    for k in range(N): Qb[k*n:(k+1)*n, k*n:(k+1)*n] = P if k == N - 1 else Q
    Rb = np.eye(N) * 0.01
    H = 2 * (Su.T @ Qb @ Su + Rb); G = 2 * Su.T @ Qb @ Sx
    x0 = np.array([3.0, 0.5]); f = G @ x0
    Lc = np.linalg.cholesky(H)
    res = optimize.lsq_linear(Lc.T, -np.linalg.solve(Lc, f), bounds=(-1, 1), method='bvls', tol=1e-14)
    U = res.x
    ref['qp'].append({'N': N, 'x0': x0.tolist(), 'U': U.tolist(), 'J': float(0.5 * U @ H @ U + f @ U)})

# PID: referencia con simulación continua (python-control) del lazo cerrado con controlador PID filtrado
ref['pid'] = []
for (n, d, Kp, Ti, Td) in [([1], [1, 3, 3, 1], 1.5, 3.0, 0.0), ([1], [1, 3, 3, 1], 2.5, 3.0, 0.8), ([2], [1, 4, 5, 2], 2.0, 2.0, 0.5)]:
    Nn = 10
    a = Td / Nn if Td > 0 else 0
    if Td > 0:
        C = ct.tf([Kp * (Ti * a + Ti * Td), Kp * (Ti + a), Kp], [Ti * a, Ti, 0])
    else:
        C = ct.tf([Kp * Ti, Kp], [Ti, 0])
    T = ct.feedback(C * ct.tf(n, d), 1)
    tt = np.linspace(0, 30, 3001)
    t, y = ct.step_response(T, tt)
    ref['pid'].append({'num': n, 'den': d, 'Kp': Kp, 'Ti': Ti, 'Td': Td, 'N': Nn, 'tt': [2, 5, 10, 20, 30], 'y': [float(np.interp(x, t, y)) for x in [2, 5, 10, 20, 30]]})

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

def clean(o):
    if isinstance(o, dict): return {k: clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [clean(v) for v in o]
    if isinstance(o, float) and not math.isfinite(o): return None
    return o
json.dump(clean(ref), open('tests/referencias.json', 'w'))
print('referencias.json escrito:', {k: (len(v) if hasattr(v, '__len__') else 1) for k, v in ref.items()})
