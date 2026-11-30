"""Referencias independientes para validar src/core/30-stat.js.
SymPy 1.14 (physics.continuum_mechanics), SciPy, NumPy y Shapely. Escribe tests/referencias.json.
Ninguna de estas rutinas reutiliza fórmulas de la biblioteca: se integra, se resuelve o se usa otra librería.
Ejecutar: python tests/referencias.py"""
import json, math, warnings
import numpy as np
from scipy import integrate, optimize
import sympy as sp
from sympy.physics.continuum_mechanics.beam import Beam
from sympy.physics.continuum_mechanics.cable import Cable
from shapely.geometry import Polygon, LineString
warnings.filterwarnings('ignore')
rng = np.random.default_rng(20261129)
G = 9.80665
ref = {}
R = lambda a, b: float(rng.uniform(a, b))

# ---------- Vigas con SymPy Beam (convención: cargas hacia abajo positivas aquí) ----------
def sym_beam(L, typ, a, b, loads, xs):
    """SymPy Beam: fuerzas hacia arriba positivas; se convierten las cargas."""
    E, I = sp.symbols('E I')
    bm = Beam(L, E, I)
    unk = []
    if typ == 'simple':
        RA, RB = sp.symbols('RA RB')
        bm.apply_load(RA, a, -1); bm.apply_load(RB, b, -1); unk = [RA, RB]
    else:
        x0 = 0 if typ == 'cantL' else L
        Rr, Mr = sp.symbols('Rr Mr')
        bm.apply_load(Rr, x0, -1); bm.apply_load(Mr, x0, -2); unk = [Rr, Mr]
    for l in loads:
        if l['t'] == 'P': bm.apply_load(-l['P'], l['x'], -1)
        elif l['t'] == 'M': bm.apply_load(l['M'], l['x'], -2)   # signo comprobado abajo con equilibrio
        else:
            u = l['b'] - l['a']; s = sp.nsimplify(l['w2'] - l['w1']) / sp.nsimplify(u)
            bm.apply_load(-l['w1'], l['a'], 0, end=l['b'])
            if l['w2'] != l['w1']: bm.apply_load(-s, l['a'], 1, end=l['b'])
    return bm

def beam_numeric(L, typ, a, b, loads, xs):
    """Segunda vía independiente: equilibrio con quad sobre las cargas."""
    P = sum(l['P'] for l in loads if l['t'] == 'P'); Px = sum(l['P'] * l['x'] for l in loads if l['t'] == 'P')
    C = sum(l['M'] for l in loads if l['t'] == 'M')
    wf = []
    for l in loads:
        if l['t'] == 'w':
            f = lambda x, l=l: l['w1'] + (l['w2'] - l['w1']) * (x - l['a']) / (l['b'] - l['a'])
            P += integrate.quad(f, l['a'], l['b'])[0]; Px += integrate.quad(lambda x: f(x) * x, l['a'], l['b'])[0]
            wf.append((f, l['a'], l['b']))
    pts, cpl, re = [], [], {}
    if typ == 'simple':
        M = np.array([[1, 1], [0, b - a]], float); sol = np.linalg.solve(M, [P, Px - P * a - C])
        re = {'RA': sol[0], 'RB': sol[1]}; pts = [(a, sol[0]), (b, sol[1])]
    elif typ == 'cantL':
        re = {'R': P, 'M': Px - C}; pts = [(0, P)]; cpl = [(0, Px - C)]
    else:
        mm = Px - P * L - C; re = {'R': P, 'M': mm}; pts = [(L, P)]; cpl = [(L, mm)]
    pts += [(l['x'], -l['P']) for l in loads if l['t'] == 'P']
    cpl += [(l['x'], l['M']) for l in loads if l['t'] == 'M']
    out = []
    for x in xs:
        V = sum(F for xi, F in pts if xi < x); M = sum(F * (x - xi) for xi, F in pts if xi < x) - sum(m for xi, m in cpl if xi < x)
        for f, la, lb in wf:
            if x > la:
                u = min(x, lb)
                V -= integrate.quad(f, la, u)[0]; M -= integrate.quad(lambda s: f(s) * (x - s), la, u)[0]
        out.append((V, M))
    return re, out

beams = []
for i in range(12):
    L = round(R(4, 12), 2)
    typ = ['simple', 'simple', 'simple', 'cantL', 'cantR'][i % 5]
    a, b = 0.0, L
    if typ == 'simple' and i % 2: a, b = round(0.15 * L, 3), round(0.82 * L, 3)
    loads = [{'t': 'P', 'x': round(R(0.1, 0.9) * L, 3), 'P': round(R(2, 40), 2)}]
    wa = round(R(0, 0.4) * L, 3); wb = round(R(0.6, 1) * L, 3)
    loads.append({'t': 'w', 'a': wa, 'b': wb, 'w1': round(R(1, 10), 2), 'w2': round(R(0, 10), 2)})
    if i % 3 == 0: loads.append({'t': 'M', 'x': round(R(0.2, 0.8) * L, 3), 'M': round(R(-30, 30), 2)})
    xs = [round(L * f + 1.234e-4, 6) for f in (0.07, 0.23, 0.41, 0.58, 0.77, 0.93)]
    re, vm = beam_numeric(L, typ, a, b, loads, xs)
    # máximo de M por barrido fino
    xf = np.linspace(1e-6, L - 1e-6, 12001)
    _, vmf = beam_numeric(L, typ, a, b, loads, xf)
    Mf = np.array([m for _, m in vmf])
    beams.append({'spec': {'L': L, 'type': typ, 'a': a, 'b': b, 'loads': loads}, 'xs': xs, 're': re, 'V': [v for v, _ in vm], 'M': [m for _, m in vm], 'Mmax': float(Mf.max()), 'Mmin': float(Mf.min())})
ref['beams'] = beams

# SymPy Beam sobre casos sin momentos puntuales (reacciones, V y M simbólicos)
symb = []
x = sp.Symbol('x')
for loads, L, a, b in [
    ([{'t': 'P', 'x': 3, 'P': 10}], 8, 0, 8),
    ([{'t': 'w', 'a': 0, 'b': 6, 'w1': 4, 'w2': 4}], 6, 0, 6),
    ([{'t': 'w', 'a': 0, 'b': 9, 'w1': 0, 'w2': 12}], 9, 0, 9),
    ([{'t': 'P', 'x': 0, 'P': 6}, {'t': 'w', 'a': 2, 'b': 10, 'w1': 3, 'w2': 3}], 10, 2, 8),
    ([{'t': 'P', 'x': 2, 'P': 8}, {'t': 'P', 'x': 5, 'P': 14}, {'t': 'w', 'a': 5, 'b': 12, 'w1': 2, 'w2': 2}], 12, 0, 10),
]:
    E, I, RA, RB = sp.symbols('E I RA RB')
    bm = Beam(L, E, I)
    bm.apply_load(RA, a, -1); bm.apply_load(RB, b, -1)
    for l in loads:
        if l['t'] == 'P': bm.apply_load(-l['P'], l['x'], -1)
        else:
            s = sp.Rational(l['w2'] - l['w1'], l['b'] - l['a'])
            bm.apply_load(-l['w1'], l['a'], 0, end=l['b'])
            if s: bm.apply_load(-s, l['a'], 1, end=l['b'])
    bm.bc_deflection = [(a, 0), (b, 0)]
    bm.solve_for_reaction_loads(RA, RB)
    V, M = bm.shear_force(), bm.bending_moment()
    xs = [L * f + 0.0137 for f in (0.05, 0.3, 0.5, 0.7, 0.9)]
    # SymPy toma V y M con el signo contrario al del curso cuando las cargas hacia abajo se aplican negativas
    vals_V = [-float(V.subs(x, t)) for t in xs]; vals_M = [-float(M.subs(x, t)) for t in xs]
    symb.append({'spec': {'L': L, 'a': a, 'b': b, 'loads': loads}, 'xs': xs, 'RA': float(bm.reaction_loads[RA]), 'RB': float(bm.reaction_loads[RB]), 'V': vals_V, 'M': vals_M})
ref['symbeam'] = symb

# ---------- Equilibrio de cuerpo rígido (NumPy) ----------
eq = []
for i in range(10):
    pA = [R(-1, 1), R(-1, 1)]; pB = [R(2, 5), R(-1, 2)]; th = R(0.4, 2.6)
    loads = [{'r': [R(0, 4), R(0, 3)], 'F': [R(-20, 20), R(-30, 5)]} for _ in range(3)]
    A = np.array([[1, 0, math.cos(th)], [0, 1, math.sin(th)], [-pA[1], pA[0], pB[0] * math.sin(th) - pB[1] * math.cos(th)]])
    b = -np.array([sum(l['F'][0] for l in loads), sum(l['F'][1] for l in loads), sum(l['r'][0] * l['F'][1] - l['r'][1] * l['F'][0] for l in loads)])
    eq.append({'A': pA, 'B': pB, 'th': th, 'loads': loads, 'x': np.linalg.solve(A, b).tolist()})
ref['eq2d'] = eq
eq3 = []
for i in range(8):
    # placa sostenida por rótula en O y tres cables hacia puntos altos
    att = [[R(1, 3), R(0, 1), 0], [R(1, 3), R(1.5, 3), 0], [R(0, 1), R(1.5, 3), 0]]
    anc = [[R(-1, 0.5), R(-1, 0.5), R(2, 4)], [R(-1, 0.5), R(0, 3), R(2, 4)], [R(0, 3), R(-1, 0.5), R(2, 4)]]
    W = {'r': [R(0.5, 2), R(0.5, 2), 0], 'F': [R(-5, 5), R(-5, 5), -R(50, 200)]}
    cols = []
    for k in range(3):
        e = np.zeros(3); e[k] = 1
        cols.append(np.r_[e, np.zeros(3)])
    for p, q in zip(att, anc):
        u = np.subtract(q, p); u = u / np.linalg.norm(u)
        cols.append(np.r_[u, np.cross(p, u)])
    A = np.array(cols).T
    b = -np.r_[W['F'], np.cross(W['r'], W['F'])]
    eq3.append({'att': att, 'anc': anc, 'W': W, 'x': np.linalg.solve(A, b).tolist()})
ref['eq3d'] = eq3

# ---------- Reducción de sistemas 3D ----------
red = []
for i in range(6):
    fs = [{'r': [R(-3, 3) for _ in range(3)], 'F': [R(-10, 10) for _ in range(3)]} for _ in range(4)]
    M0 = [R(-10, 10) for _ in range(3)]
    Rv = np.sum([f['F'] for f in fs], axis=0); M = np.sum([np.cross(f['r'], f['F']) for f in fs], axis=0) + M0
    p = float(Rv @ M / (Rv @ Rv))
    # punto del eje central: resolver r×R = M − pR con la condición r·R = 0
    S = np.array([[0, Rv[2], -Rv[1]], [-Rv[2], 0, Rv[0]], [Rv[1], -Rv[0], 0], Rv])
    pt = np.linalg.lstsq(S, np.r_[M - p * Rv, 0], rcond=None)[0]
    red.append({'forces': fs, 'M0': M0, 'R': Rv.tolist(), 'M': M.tolist(), 'pitch': p, 'p': pt.tolist()})
ref['reduce'] = red

# ---------- Armaduras: método de rigidez propio en NumPy ----------
def stiff(nodes, members, sups, loads, EA):
    nodes = np.array(nodes, float); d = nodes.shape[1]; n = len(nodes)
    K = np.zeros((d * n, d * n)); geo = []
    for k, (i, j) in enumerate(members):
        v = nodes[j] - nodes[i]; L = np.linalg.norm(v); u = v / L
        B = np.zeros(d * n); B[d * i:d * i + d] = -u; B[d * j:d * j + d] = u
        K += EA[k] / L * np.outer(B, B); geo.append((B, L))
    P = np.zeros(d * n)
    for l in loads: P[d * l['n']:d * l['n'] + d] += l['F']
    C = np.zeros((len(sups), d * n))
    for k, s in enumerate(sups):
        u = np.array(s['dir'], float) / np.linalg.norm(s['dir']); C[k, d * s['n']:d * s['n'] + d] = u
    # base del espacio nulo de las restricciones (eliminación de apoyos)
    _, sv, Vt = np.linalg.svd(C); Z = Vt[np.sum(sv > 1e-12):].T
    U = Z @ np.linalg.solve(Z.T @ K @ Z, Z.T @ P)
    N = [float(EA[k] / L * (B @ U)) for k, (B, L) in enumerate(geo)]
    Rr = np.linalg.lstsq(C.T, K @ U - P, rcond=None)[0]
    return U.reshape(n, d).tolist(), N, Rr.tolist()

def pratt(n, L, h):
    a = L / n; nodes = [[i * a, 0] for i in range(n + 1)]; top = {}
    for i in range(1, n): top[i] = len(nodes); nodes.append([i * a, h])
    mem = [[i, i + 1] for i in range(n)] + [[top[i], top[i + 1]] for i in range(1, n - 1)] + [[0, top[1]], [top[n - 1], n]] + [[i, top[i]] for i in range(1, n)]
    for i in range(1, n - 1): mem.append([top[i], i + 1] if i < n / 2 else [i, top[i + 1]])
    return nodes, mem

trusses = []
for n, L, h in [(4, 16, 3), (6, 30, 5), (8, 48, 6)]:
    nodes, mem = pratt(n, L, h)
    sups = [{'n': 0, 'dir': [1, 0]}, {'n': 0, 'dir': [0, 1]}, {'n': n, 'dir': [0, 1]}]
    loads = [{'n': i, 'F': [0, -round(R(5, 30), 2)]} for i in range(1, n)] + [{'n': n + 1, 'F': [round(R(2, 10), 2), 0]}]
    U, N, Rr = stiff(nodes, mem, sups, loads, [1.0] * len(mem))
    trusses.append({'nodes': nodes, 'members': mem, 'supports': sups, 'loads': loads, 'N': N, 'R': Rr, 'U': U})
# hiperestática: dos paneles con diagonales cruzadas y EA distintas
nodes = [[0, 0], [3, 0], [6, 0], [0, 4], [3, 4], [6, 4]]
mem = [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5], [0, 4], [3, 1], [1, 5], [4, 2]]
EA = [round(R(1, 3), 3) for _ in mem]
sups = [{'n': 0, 'dir': [1, 0]}, {'n': 0, 'dir': [0, 1]}, {'n': 2, 'dir': [0, 1]}, {'n': 2, 'dir': [1, 0]}]
loads = [{'n': 4, 'F': [5, -20]}, {'n': 5, 'F': [8, -4]}]
U, N, Rr = stiff(nodes, mem, sups, loads, EA)
ref['hyper'] = {'nodes': nodes, 'members': mem, 'supports': sups, 'loads': loads, 'EA': EA, 'N': N, 'R': Rr, 'U': U}
# 3D: trípode y torre pequeña
tri = {'nodes': [[0, 0, 3], [2, 0, 0], [-1, 1.7, 0], [-1, -1.7, 0]], 'members': [[0, 1], [0, 2], [0, 3]],
       'supports': [{'n': i, 'dir': d} for i in (1, 2, 3) for d in ([1, 0, 0], [0, 1, 0], [0, 0, 1])],
       'loads': [{'n': 0, 'F': [3, -2, -10]}]}
U, N, Rr = stiff(tri['nodes'], tri['members'], tri['supports'], tri['loads'], [1.0] * 3)
tri['N'] = N
ref['tripod'] = tri
ref['trusses'] = trusses

# ---------- Polígonos: Shapely + integración por franjas ----------
def slice_len(P, y, vertical=False):
    mnx, mny, mxx, mxy = P.bounds
    line = LineString([(y, mny - 1), (y, mxy + 1)]) if vertical else LineString([(mnx - 1, y), (mxx + 1, y)])
    return P.intersection(line)

def segs(g):
    parts = getattr(g, 'geoms', [g])
    return [list(p.coords) for p in parts if p.length > 0]

def moments(P):
    A = P.area; cx, cy = P.centroid.x, P.centroid.y
    mnx, mny, mxx, mxy = P.bounds
    ys = sorted({c[1] for c in P.exterior.coords}); xs = sorted({c[0] for c in P.exterior.coords})
    def band(f, lo, hi): return integrate.quad(f, lo, hi, limit=100)[0]
    Ix = sum(band(lambda y: (y - cy) ** 2 * slice_len(P, y).length, a, b) for a, b in zip(ys, ys[1:]))
    Iy = sum(band(lambda x: (x - cx) ** 2 * slice_len(P, x, True).length, a, b) for a, b in zip(xs, xs[1:]))
    def fxy(y): return (y - cy) * sum(((s[-1][0] - cx) ** 2 - (s[0][0] - cx) ** 2) / 2 * (1 if s[-1][0] > s[0][0] else -1) for s in segs(slice_len(P, y)))
    Ixy = sum(band(fxy, a, b) for a, b in zip(ys, ys[1:]))
    return {'A': A, 'cx': cx, 'cy': cy, 'Ix': Ix, 'Iy': Iy, 'Ixy': Ixy}

shapes = {
    'L': [[0, 0], [100, 0], [100, 20], [20, 20], [20, 150], [0, 150]],
    'T': [[40, 0], [60, 0], [60, 100], [100, 100], [100, 120], [0, 120], [0, 100], [40, 100]],
    'Z': [[0, 0], [60, 0], [60, 10], [10, 10], [10, 90], [-40, 90], [-40, 80], [0, 80]],
    'trap': [[0, 0], [8, 0], [6, 5], [1, 5]],
    'irr': [[0, 0], [5, 1], [7, 4], [4, 6], [3, 3.5], [1, 5], [-1, 2]],
    'tri': [[1, 1], [7, 2], [3, 8]],
}
ref['polys'] = {k: {'pts': v, **moments(Polygon(v))} for k, v in shapes.items()}
# ejes principales por autovalores
pr = []
for k, v in ref['polys'].items():
    T = np.array([[v['Ix'], -v['Ixy']], [-v['Ixy'], v['Iy']]])
    w = np.linalg.eigvalsh(T)
    pr.append({'Ix': v['Ix'], 'Iy': v['Iy'], 'Ixy': v['Ixy'], 'I1': float(w[1]), 'I2': float(w[0])})
ref['principal'] = pr
# semicírculos y círculo por integración polar
def semi_quad(r):
    A = integrate.dblquad(lambda rr, t: rr, 0, math.pi, 0, r)[0]
    cy = integrate.dblquad(lambda rr, t: rr * rr * math.sin(t), 0, math.pi, 0, r)[0] / A
    Ix = integrate.dblquad(lambda rr, t: (rr * math.sin(t) - cy) ** 2 * rr, 0, math.pi, 0, r)[0]
    Iy = integrate.dblquad(lambda rr, t: (rr * math.cos(t)) ** 2 * rr, 0, math.pi, 0, r)[0]
    return {'r': r, 'A': A, 'cy': cy, 'Ix': Ix, 'Iy': Iy}
ref['semi'] = [semi_quad(1.0), semi_quad(2.7)]

# ---------- Cables ----------
cab = []
for L, hB, loads, k, d in [(12, 0, [(3, 4), (7, 6), (10, 2)], 7, 2.0), (20, 3, [(5, 10), (12, 8)], 5, 1.5), (9, -2, [(2, 3), (4, 5), (7, 4)], 4, 1.1)]:
    # equilibrio nodo a nodo con SciPy: incógnitas H, V_A y alturas
    xs = [0] + [x for x, _ in loads] + [L]; P = [p for _, p in loads]; n = len(loads)
    kk = [x for x, _ in loads].index(k) + 1
    def F(u):
        H = u[0]; ys = [0] + list(u[1:1 + n]) + [hB]
        res = []
        for i in range(1, n + 1):
            sl = (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]); sr = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])
            res.append(H * (sr - sl) - P[i - 1])
        res.append((hB * xs[kk] / L - ys[kk]) - d)
        return res
    sol = optimize.fsolve(F, [10] + [-1] * n, xtol=1e-12)
    ys = [0] + list(sol[1:]) + [hB]
    T = [sol[0] * math.hypot(1, (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])) for i in range(n + 1)]
    cab.append({'L': L, 'h': hB, 'loads': [{'x': x, 'P': p} for x, p in loads], 'k': k, 'd': d, 'H': float(sol[0]), 'T': T, 'y': ys[1:-1]})
ref['cablep'] = cab
# SymPy Cable (mismo tipo de problema, otra implementación)
c = Cable(('A', 0, 10), ('B', 10, 10))
c.apply_load(-1, ('Z', 2, 7.26, 3, 270))
c.apply_load(-1, ('X', 4, 10 - 22.8 * 2.74 / 14.4, 8, 270))
c.solve()
rl = {str(k): float(v) for k, v in c.reaction_loads.items()}
ref['symcable'] = {'H': abs(rl['R_A_x']), 'VA': rl['R_A_y'], 'VB': rl['R_B_y'], 'T': sorted(float(v) for v in c.tension.values())}
par = []
for w, L, f, h in [(2.0, 30, 3, 0), (5.0, 100, 12, 0), (1.2, 50, 4, 6), (3.0, 40, 5, -8)]:
    H = optimize.brentq(lambda H: w * (L / 2) ** 2 / (2 * H) - f, 1e-3, 1e9)
    sl = lambda x: h / L - w * (L - 2 * x) / (2 * H)
    ln = integrate.quad(lambda x: math.hypot(1, sl(x)), 0, L)[0]
    par.append({'w': w, 'L': L, 'f': f, 'h': h, 'H': H, 'TA': H * math.hypot(1, sl(0)), 'TB': H * math.hypot(1, sl(L)), 'len': ln})
ref['parabola'] = par
cat = []
for w, L, s, h in [(10, 30, 33, 0), (1.5, 100, 120, 0), (4, 40, 45, 8), (2, 25, 29, -6), (7, 60, 60.5, 0)]:
    def res(u):
        a, x0 = u
        y = lambda x: a * math.cosh((x - x0) / a)
        ln = integrate.quad(lambda x: math.cosh((x - x0) / a), 0, L)[0]
        return [ln - s, y(L) - y(0) - h]
    guess_a = L / math.sqrt(24 * (math.sqrt(s * s - h * h) / L - 1))
    a, x0 = optimize.fsolve(res, [guess_a, L / 2 - h / 4], xtol=1e-13)
    TA = w * a * math.cosh(x0 / a); TB = w * a * math.cosh((L - x0) / a)
    sag = h / 2 - (a * math.cosh((L / 2 - x0) / a) - a * math.cosh(x0 / a))
    cat.append({'w': w, 'L': L, 's': s, 'h': h, 'a': float(a), 'H': float(w * a), 'TA': float(TA), 'TB': float(TB), 'sag': float(sag)})
ref['catenary'] = cat

# ---------- Hidrostática por integración de la presión ----------
gate = []
for rho, d, ln, b, th in [(1000, 1.0, 2.0, 1.5, math.pi / 2), (1000, 2.5, 3.0, 2.0, math.radians(40)), (850, 0.0, 4.0, 1.0, math.radians(65))]:
    p = lambda s: rho * G * (d + s * math.sin(th)) * b
    F = integrate.quad(p, 0, ln)[0]; s = integrate.quad(lambda s: s * p(s), 0, ln)[0] / F
    gate.append({'rho': rho, 'd': d, 'len': ln, 'b': b, 'th': th, 'F': F, 'fromTop': s})
ref['gate'] = gate
quar = []
for rho, d, Rr, b in [(1000, 1, 2, 1), (1000, 0, 1.5, 3), (900, 2.5, 3, 2)]:
    # superficie x = R(1−cos t), profundidad d + R sin t; presión normal
    FH = integrate.quad(lambda t: rho * G * (d + Rr * math.sin(t)) * b * Rr * math.sin(t) * 0 + rho * G * (d + Rr * math.sin(t)) * b * Rr * math.cos(t), 0, math.pi / 2)[0]
    FV = integrate.quad(lambda t: rho * G * (d + Rr * math.sin(t)) * b * Rr * math.sin(t), 0, math.pi / 2)[0]
    Mh = integrate.quad(lambda t: (d + Rr * math.sin(t)) * rho * G * (d + Rr * math.sin(t)) * b * Rr * math.cos(t), 0, math.pi / 2)[0]
    quar.append({'rho': rho, 'd': d, 'R': Rr, 'b': b, 'FH': FH, 'FV': FV, 'hH': Mh / FH})
ref['quarter'] = quar
dams = []
for p in [dict(H=10, c=2, B=8, h=9, k=0), dict(H=15, c=3, B=11, h=14, k=0.6), dict(H=8, c=1, B=4, h=7.5, k=1.0), dict(H=20, c=5, B=18, h=18, k=0.5)]:
    rc, rw, mu = 2400, 1000, 0.7
    H, c_, B, h, k = p['H'], p['c'], p['B'], p['h'], p['k']
    poly = Polygon([(0, 0), (B, 0), (B, H), (B - c_, H)])
    W = rc * G * poly.area; Mr = W * poly.centroid.x
    F = integrate.quad(lambda y: rw * G * (h - y), 0, h)[0]; MoF = integrate.quad(lambda y: rw * G * (h - y) * y, 0, h)[0]
    U = integrate.quad(lambda x: k * rw * G * h * x / B, 0, B)[0]; MoU = integrate.quad(lambda x: k * rw * G * h * x / B * x, 0, B)[0]
    N = W - U; xb = (Mr - MoF - MoU) / N
    # presión de contacto lineal (o triangular) que equilibra N en xb
    if abs(B / 2 - xb) <= B / 6:
        M = np.array([[integrate.quad(lambda x: 1, 0, B)[0], integrate.quad(lambda x: x, 0, B)[0]], [integrate.quad(lambda x: x, 0, B)[0], integrate.quad(lambda x: x * x, 0, B)[0]]])
        c0, c1 = np.linalg.solve(M, [N, N * xb]); qT, qH = c0, c0 + c1 * B
    else:
        Lc = 3 * xb if xb < B / 2 else 3 * (B - xb); qm = 2 * N / Lc
        qT, qH = (qm, 0) if xb < B / 2 else (0, qm)
    dams.append({'p': p, 'FSo': Mr / (MoF + MoU), 'FSs': mu * N / F, 'x': xb, 'qToe': float(qT), 'qHeel': float(qH)})
ref['dams'] = dams

# ---------- Fricción ----------
wed = []
for W, al, mu in [(1000, math.radians(8), 0.25), (500, math.radians(15), 0.2), (2000, math.radians(5), 0.4), (800, math.radians(20), 0.12)]:
    phi = math.atan(mu)
    def F(u, sg):
        Rw, Rc, Rf, P = u
        # sg=+1 sube el bloque (cuña entra), −1 baja
        rw = Rw * np.array([math.cos(phi), -sg * math.sin(phi)])
        n = np.array([-math.sin(al), math.cos(al)]); t = np.array([-math.cos(al), -math.sin(al)])
        rc = Rc * (n * math.cos(phi) + sg * t * math.sin(phi))
        rf = Rf * np.array([sg * math.sin(phi), math.cos(phi)])
        blk = np.array([0, -W]) + rw + rc
        wg = -rc + rf + np.array([-sg * P, 0])
        return [blk[0], blk[1], wg[0], wg[1]]
    up = optimize.fsolve(F, [W / 3, W, W, W / 3], args=(1,), xtol=1e-12)[3]
    dn = optimize.fsolve(F, [W / 3, W, W, W / 3], args=(-1,), xtol=1e-12)[3]
    wed.append({'W': W, 'al': al, 'mu': mu, 'up': float(up), 'dn': float(dn)})
ref['wedge'] = wed
scr = []
for W, r, lead, mu in [(5000, 0.012, 0.005, 0.15), (20000, 0.025, 0.012, 0.08), (3000, 0.008, 0.012, 0.1)]:
    lam = math.atan(lead / (2 * math.pi * r))
    def solve(sg):
        # rosca desenrollada: N, F horizontal; fricción sg·mu·N opuesta al movimiento
        def f(u):
            N, Q = u
            return [N * math.cos(lam) - sg * mu * N * math.sin(lam) - W, Q - N * math.sin(lam) - sg * mu * N * math.cos(lam)]
        return optimize.fsolve(f, [W, W * 0.2], xtol=1e-13)[1]
    scr.append({'W': W, 'r': r, 'lead': lead, 'mu': mu, 'raise': float(solve(1) * r), 'lower': float(-solve(-1) * r)})
ref['screw'] = scr
belt = []
for T1, mu, beta, g in [(100, 0.3, math.pi, None), (50, 0.25, 4 * math.pi, None), (200, 0.35, 2.8, math.radians(18))]:
    m = mu / math.sin(g) if g else mu
    sol = integrate.solve_ivp(lambda t, T: m * T, (0, beta), [T1], rtol=1e-12, atol=1e-10)
    belt.append({'T1': T1, 'mu': mu, 'beta': beta, 'g': g, 'T2': float(sol.y[0, -1])})
ref['belt'] = belt
disk = []
for P, mu, Ro, Ri in [(4000, 0.3, 0.15, 0.08), (1000, 0.4, 0.1, 0.0)]:
    area = math.pi * (Ro ** 2 - Ri ** 2)
    Mp = integrate.quad(lambda r: mu * P / area * r * 2 * math.pi * r, Ri, Ro)[0]
    C = P / (2 * math.pi * (Ro - Ri))
    Mw = integrate.quad(lambda r: mu * (C / r if r else 0) * r * 2 * math.pi * r, Ri, Ro)[0]
    disk.append({'P': P, 'mu': mu, 'Ro': Ro, 'Ri': Ri, 'pressure': Mp, 'wear': Mw})
ref['disk'] = disk
lad = []
for L, W, Wp, d, m1, m2 in [(5, 200, 700, 4, 0.4, 0.0), (4, 150, 800, 2, 0.35, 0.25), (6, 300, 0, 0, 0.3, 0.3)]:
    def f(u):
        th, Nf, Nw = u
        return [m1 * Nf - Nw, Nf + m2 * Nw - W - Wp, Nw * L * math.sin(th) + m2 * Nw * L * math.cos(th) - (W * L / 2 + Wp * d) * math.cos(th)]
    th = optimize.fsolve(f, [0.9, W + Wp, 0.3 * (W + Wp)], xtol=1e-13)[0]
    lad.append({'L': L, 'W': W, 'Wp': Wp, 'd': d, 'm1': m1, 'm2': m2, 'th': float(th)})
ref['ladder'] = lad

# ---------- Estabilidad: bloque sobre cilindro y péndulo invertido con resorte ----------
th = sp.Symbol('t')
m, g_, Rr, h_, k_, L_ = 2.0, G, 0.5, 0.6, 30.0, 1.0
V1 = m * g_ * ((Rr + h_ / 2) * sp.cos(th) + Rr * th * sp.sin(th))
ref['roll'] = {'m': m, 'R': Rr, 'h': h_, 'd2': float(sp.diff(V1, th, 2).subs(th, 0))}
k_ = 12.0
V2 = sp.Rational(1, 2) * k_ * th ** 2 + m * g_ * L_ * sp.cos(th)
root = optimize.brentq(sp.lambdify(th, sp.diff(V2, th)), 0.3, 3.0)
ref['invpend'] = {'k': k_, 'm': m, 'L': L_, 'root': float(root), 'd2_0': float(sp.diff(V2, th, 2).subs(th, 0)), 'd2_r': float(sp.diff(V2, th, 2).subs(th, root))}

with open(__file__.replace('referencias.py', 'referencias.json'), 'w') as f:
    json.dump(ref, f, default=float)
print('referencias.json escrito:', ', '.join(ref))
