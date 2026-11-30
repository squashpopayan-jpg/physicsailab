"""Referencias independientes (SciPy/NumPy) para src/core/30-trans.js.
Ninguna reutiliza las fórmulas cerradas de la biblioteca: se integra, se resuelve o se usa otra rutina.
Ejecutar: python tests/referencias.py  ->  node tests/validar.js"""
import json, math, os
import numpy as np
from scipy import signal, stats, integrate, linalg, optimize, constants as C, special

rng = np.random.default_rng(20261129)
ref = {}
U = lambda a, b: float(rng.uniform(a, b))

# Constantes
ref['K'] = {'kB': C.k, 'q': C.e, 'h': C.h, 'c': C.c, 'eps0': C.epsilon_0, 'mu0': C.mu_0, 'R': C.R, 'F': C.physical_constants['Faraday constant'][0], 'g': C.g}

# Dinámica: respuesta al escalón y frecuencia con scipy.signal
ref['step2'] = []
for z in [0.05, 0.3, 0.7, 1.0, 1.6, 3.0]:
    wn = U(2, 40)
    t = np.linspace(0, 8 / wn, 6)
    _, y = signal.step(signal.TransferFunction([wn**2], [1, 2*z*wn, wn**2]), T=np.linspace(0, 8/wn, 4001))
    ref['step2'].append({'wn': wn, 'z': z, 't': t.tolist(), 'y': y[::800].tolist()})
ref['freq2'] = []
for _ in range(6):
    wn, z, w = U(5, 100), U(0.05, 2), U(1, 300)
    _, H = signal.freqs([wn**2], [1, 2*z*wn, wn**2], worN=[w])
    ref['freq2'].append({'wn': wn, 'z': z, 'w': w, 'mag': abs(H[0]), 'ph': float(np.angle(H[0]))})
ref['over'] = []
for z in [0.1, 0.4, 0.7]:
    t, y = signal.step(signal.TransferFunction([1], [1, 2*z, 1]), T=np.linspace(0, 20, 200001))
    ref['over'].append({'z': z, 'os': float(y.max() - 1)})

# Mínimos cuadrados
x = np.linspace(0, 100, 11); y = 2 + 0.4*x + rng.normal(0, 0.3, 11)
r = stats.linregress(x, y)
ref['fit'] = {'x': x.tolist(), 'y': y.tolist(), 'a': r.intercept, 'b': r.slope, 'ua': r.intercept_stderr, 'ub': r.stderr}
ref['tq'] = [{'nu': n, 'p': p, 't': float(stats.t.ppf(0.5 + p/2, n))} for n in [1, 3, 5, 10, 30, 100] for p in [0.95, 0.9545]]

# GUM: R = V/I con derivadas analíticas
V, I, uV, uI = 5.02, 0.01993, 0.004, 0.00006
ref['gum'] = {'V': V, 'I': I, 'uV': uV, 'uI': uI, 'uc': math.hypot(uV/I, V*uI/I**2)}

# Impedancia de bobina móvil: sistema lineal 2x2 resuelto numéricamente
ref['coil'] = []
p = {'Re': 6.2, 'Le': 4e-4, 'Bl': 7.1, 'm': 0.014, 'c': 1.1, 'k': 1400}
for f in [20, 50, 200, 1000]:
    w = 2*math.pi*f
    A = np.array([[p['Re'] + 1j*w*p['Le'], p['Bl']], [-p['Bl'], p['c'] + 1j*w*p['m'] + p['k']/(1j*w)]])
    i, v = linalg.solve(A, [1, 0])
    Z = 1/i
    ref['coil'].append({'w': w, 're': Z.real, 'im': Z.imag})
ref['coilp'] = p

# Puente: análisis nodal
def bridge_nodal(R):
    R1, R2, R3, R4 = R
    a = linalg.solve([[1/R1 + 1/R2]], [1/R1])[0]
    b = linalg.solve([[1/R3 + 1/R4]], [1/R3])[0]
    return float(a - b)
ref['bridge'] = [{'R': (R := [U(100, 200) for _ in range(4)]), 'v': bridge_nodal(R)} for _ in range(5)]

# Potenciómetro con carga: divisor resuelto con paralelo
ref['pot'] = []
for _ in range(5):
    x_, Rp, RL = U(0.05, 0.95), U(1e3, 1e4), U(1e3, 1e5)
    low = 1/(1/(x_*Rp) + 1/RL)
    ref['pot'].append({'x': x_, 'r': Rp/RL, 'v': low/((1-x_)*Rp + low)})

# Viga en voladizo: ecuación de la elástica integrada
F, L, b, h, E, xg = 5.0, 0.2, 0.02, 0.002, 70e9, 0.03
ref['cant'] = {'F': F, 'L': L, 'x': xg, 'b': b, 'h': h, 'E': E, 'eps': F*(L-xg)*(h/2)/(E*b*h**3/12)}

# RTD y NTC: raíces numéricas
ref['rtdinv'] = []
A, B, Cc = 3.9083e-3, -5.775e-7, -4.183e-12
R = lambda t: 100*(1 + A*t + B*t*t + (Cc*(t-100)*t**3 if t < 0 else 0))
for t in [-180, -50, 0, 37, 250, 700]:
    ref['rtdinv'].append({'t': t, 'R': R(t)})
pts = [[0, 32650], [25, 10000], [70, 1752]]
M = [[1, math.log(r_), math.log(r_)**3] for _, r_ in pts]
c = linalg.solve(M, [1/(t+273.15) for t, _ in pts])
ref['sh'] = {'pts': pts, 'c': c.tolist(), 'R': 5000, 't': 1/(c[0] + c[1]*math.log(5000) + c[2]*math.log(5000)**3) - 273.15}
# inflexión de Rt || Rp
R25, Bn, tm = 10000, 3950, 40
rt = lambda T: R25*math.exp(Bn*(1/T - 1/298.15))
def d2(Rp, T=tm+273.15, h=0.05):
    f = lambda T: rt(T)*Rp/(rt(T)+Rp)
    return (f(T+h) - 2*f(T) + f(T-h))/h**2
ref['ntclin'] = {'R25': R25, 'B': Bn, 'tm': tm, 'Rp': optimize.brentq(d2, 500, 50000)}

# Nivel capacitivo: dos condensadores en paralelo
ref['level'] = []
for h_ in [0, 0.3, 0.8]:
    L_, a, b_, er = 1.0, 0.01, 0.02, 2.2
    coax = lambda l, e: 2*math.pi*C.epsilon_0*e*l/math.log(b_/a)
    ref['level'].append({'h': h_, 'L': L_, 'a': a, 'b': b_, 'er': er, 'C': coax(h_, er) + coax(L_-h_, 1)})

# Dipolo: flujo por integración de B_z sobre el disco; fem por derivada numérica
a, m, N = 0.012, 0.8, 200
def flux(z):
    Bz = lambda s: C.mu_0*m/(4*math.pi) * (2*z*z - s*s)/(s*s + z*z)**2.5
    return integrate.quad(lambda s: Bz(s)*2*math.pi*s, 0, a, epsrel=1e-12)[0]
ref['dip'] = []
for z in [-0.02, -0.006, 0.004, 0.015]:
    v, dz = 1.3, 1e-6
    ref['dip'].append({'z': z, 'a': a, 'm': m, 'N': N, 'v': v, 'flux': flux(z), 'emf': -N*(flux(z+dz) - flux(z-dz))/(2*dz)*v})

# Placa circular empotrada: diferencias finitas de la ecuación biarmónica axisimétrica
p_, a_, h_, E_, nu = 1e5, 0.01, 3e-4, 170e9, 0.28
D = E_*h_**3/(12*(1-nu**2))
sol = integrate.solve_bvp(
    lambda r, y: np.vstack([y[1], y[2] - y[1]/r, y[3], p_/D - y[3]/r]),
    lambda ya, yb: np.array([ya[1], ya[3], yb[0], yb[1]]),
    np.linspace(1e-7, a_, 400), np.zeros((4, 400)), tol=1e-8, max_nodes=20000)
ref['plate'] = {'p': p_, 'a': a_, 'h': h_, 'E': E_, 'nu': nu, 'w0': float(sol.sol(1e-7)[0])}

# Butterworth, alias, cuantización
ref['butter'] = []
for n in [1, 2, 4, 6]:
    fc, f = 100.0, 270.0
    bb, aa = signal.butter(n, 2*math.pi*fc, analog=True)
    _, H = signal.freqs(bb, aa, worN=[2*math.pi*f])
    ref['butter'].append({'n': n, 'fc': fc, 'f': f, 'mag': abs(H[0])})
ref['alias'] = []
for f, fs in [(70, 100), (130, 100), (990, 1000), (2300, 1000), (40, 100)]:
    n = 4000
    s = np.sin(2*math.pi*f*np.arange(n)/fs + 0.3)
    sp = np.abs(np.fft.rfft(s))
    ref['alias'].append({'f': f, 'fs': fs, 'fa': float(np.argmax(sp)*fs/n)})
bits = 10
t = np.arange(2**18)
s = np.sin(2*math.pi*t*(math.sqrt(2)/100))  # frecuencia inconmensurable con fs
lsb = 2/2**bits
q = (np.floor((s+1)/lsb).clip(0, 2**bits-1) + 0.5)*lsb - 1
ref['snr'] = {'bits': bits, 'db': float(10*np.log10(np.mean(s**2)/np.mean((q-s)**2)))}

# Motor DC: régimen permanente integrando las ecuaciones
mp = {'R': 2.0, 'k': 0.05, 'b': 1e-5}
Lm, J, Vm, tl = 2e-3, 2e-5, 12.0, 0.04
s = integrate.solve_ivp(lambda t, y: [(Vm - mp['R']*y[0] - mp['k']*y[1])/Lm, (mp['k']*y[0] - mp['b']*y[1] - tl)/J], [0, 1], [0, 0], method='Radau', rtol=1e-10, atol=1e-12)
ref['motor'] = {'p': mp, 'V': Vm, 'load': tl, 'I': float(s.y[0, -1]), 'w': float(s.y[1, -1])}

# Parámetros Thiele-Small: pico de impedancia
sp_ = {'Re': 6.0, 'Bl': 7.0, 'Mms': 0.015, 'Cms': 8e-4, 'Rms': 1.2}
Zf = lambda f: sp_['Re'] + sp_['Bl']**2/(sp_['Rms'] + 1j*2*math.pi*f*sp_['Mms'] + 1/(1j*2*math.pi*f*sp_['Cms']))
ref['ts'] = {'p': sp_, 'fs': float(optimize.minimize_scalar(lambda f: -abs(Zf(f)), bounds=(10, 200), method='bounded', options={'xatol': 1e-9}).x)}

# Orificio: Bernoulli + continuidad resueltos para v2
dp, d, Dp, rho, Cd = 5000, 0.02, 0.05, 998, 0.62
A1, A2 = math.pi*Dp**2/4, math.pi*d**2/4
v2 = optimize.brentq(lambda v: 0.5*rho*(v*v - (v*A2/A1)**2) - dp, 1e-3, 100)
ref['orifice'] = {'dp': dp, 'd': d, 'D': Dp, 'rho': rho, 'Cd': Cd, 'Q': Cd*A2*v2}

# Ancho plano de segundo orden
ref['flat'] = []
for z, err in [(0.1, 0.05), (0.6, 0.05), (0.7, 0.02)]:
    r = np.linspace(0, 3, 300001)
    mag = 1/np.hypot(1 - r*r, 2*z*r)
    bad = np.argmax(np.abs(mag - 1) > err)
    ref['flat'].append({'z': z, 'err': err, 'r': float(r[bad])})

json.dump(ref, open(os.path.join(os.path.dirname(__file__), 'referencias.json'), 'w'), indent=1)
print('referencias.json escrito')
