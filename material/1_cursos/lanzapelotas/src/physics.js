/* Física de la lanzadora de dos ruedas. SI en todo (m, kg, s, rad/s). Sirve en el navegador y en node. */
const BALL = { r: 0.020, m: 0.024, k: 3200 };            // WSF: Ø40 mm, 24 g, 3,2 N/mm a 23 °C
BALL.I = (2 / 3) * BALL.m * 0.0175 ** 2;                  // cascarón delgado (radio medio ≈17,5 mm)
const G = 9.81, RPM = Math.PI / 30;

/* Motores 775. «rapido»: valores TÍPICOS supuestos a 12 V (mídalos). «lento»: ficha Electronilab MOT3004. */
const MOTORS = {
  rapido: { name: '775 rápido (≈10 000 rpm a 12 V)', rpm0: 10000, I0: 1.5, Rm: 0.35 },
  lento:  { name: '775 CNC 3018 (4 500 rpm, 3,25 A)', rpm0: 4500, I0: 0.27, Rm: 12 / 3.25 },
};
const WHEEL_I = 2.5e-4;                                   // rueda 100 mm ≈0,2 kg como disco

/* Paso de la pelota entre las ruedas: contacto con compresión, fricción con deslizamiento y giro. */
function nip(p) {
  const { rpmTop, rpmBot, D = 0.100, gap = 0.028, mu = 0.9, kf = 3, v0 = 1, Iw = WHEEL_I, trace = false } = p;
  const R = D / 2, h = R + gap / 2, r = BALL.r;
  const reach = R + r;
  if (reach <= h) return { v: 0, spin: 0, stuck: true, reason: 'sin contacto', L: 0 };
  const L = Math.sqrt(reach * reach - h * h);             // media longitud de contacto
  let w1 = rpmTop * RPM, w2 = rpmBot * RPM, x = -L + 1e-6, v = v0, om = 0, t = 0, n = 0, Nmax = 0;
  const tr = [], dt = 2e-6, I1 = Iw * (D / 0.1) ** 4;     // inercia escala ~D⁴
  while (x < L && t < 0.3) {
    const d = Math.hypot(x, h), c = h / d, s = x / d;
    const o = Math.max(0, reach - d), N = kf * BALL.k * 2 * o, rc = r - o;
    const vt = v * c;
    const F1 = mu * N * Math.tanh((w1 * R - (vt + om * rc)) / 0.2);
    const F2 = mu * N * Math.tanh((w2 * R - (vt - om * rc)) / 0.2);
    const a = ((F1 + F2) * c + 2 * N * s) / BALL.m;       // al entrar (x<0) la normal frena
    v += a * dt; om += (rc * (F1 - F2) / BALL.I) * dt;
    w1 -= (F1 * R / I1) * dt; w2 -= (F2 * R / I1) * dt;
    x += v * dt; t += dt; Nmax = Math.max(Nmax, N);
    if (trace && n++ % 40 === 0) tr.push({ t, x, v, om, N, F1, F2 });
    if (v <= 0) return { v: 0, spin: 0, stuck: true, reason: 'la pelota no es arrastrada', L, trace: tr };
  }
  return { v, spin: om / (2 * Math.PI), om, stuck: x < L, L, tc: t, Nmax, trace: tr,
    rpmTopAfter: w1 / RPM, rpmBotAfter: w2 / RPM,
    Eball: 0.5 * BALL.m * v * v + 0.5 * BALL.I * om * om,
    Ewheels: 0.5 * I1 * ((rpmTop * RPM) ** 2 - w1 ** 2 + (rpmBot * RPM) ** 2 - w2 ** 2) };
}

/* Factor de rigidez dinámica a partir de una velocidad medida (calibración). v crece con kf. */
function calibrate(vMeasured, p) {
  let lo = 0.3, hi = 30;
  if (nip({ ...p, kf: hi }).v < vMeasured * 0.99 || nip({ ...p, kf: lo }).v > vMeasured * 1.01) return null;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (nip({ ...p, kf: m }).v < vMeasured) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/* Motor DC con PWM. Devuelve {w, i} tras dt. */
function motorStep(w, duty, dt, mot, Iw = WHEEL_I, V = 12, Imax = 25) {
  const w0 = mot.rpm0 * RPM, Ke = (V - mot.I0 * mot.Rm) / w0;
  let i = (duty * V - Ke * w) / mot.Rm;
  i = Math.max(0, Math.min(Imax, i));                      // puente: sin frenado regenerativo
  const loss = mot.I0 * Ke * (0.3 + 0.7 * w / w0);         // rozamiento + aire
  const alpha = (Ke * i - (w > 0 ? loss : 0)) / (Iw + 6e-5);
  return { w: Math.max(0, w + alpha * dt), i };
}
function dutyFor(rpm, mot, V = 12) {
  const w0 = mot.rpm0 * RPM, Ke = (V - mot.I0 * mot.Rm) / w0, w = rpm * RPM;
  const iss = mot.I0 * (0.3 + 0.7 * w / w0);
  return (Ke * w + iss * mot.Rm) / V;
}

/* Restitución desde la resiliencia WSF (rebote desde 254 cm): e = √(h/H). */
const BALLS = {
  doble:  { name: 'Doble amarillo (competencia)', r23: .12, r45: .275 },
  simple: { name: 'Un amarillo (club)', r23: .15, r45: .325 },
  verde:  { name: 'Punto verde (gran altitud)', r23: .09, r45: .275 },
  inic:   { name: 'Iniciación', r23: .17, r45: .37 },
};
function restitution(T, type = 'doble') {
  const b = BALLS[type];
  const rr = b.r23 + (b.r45 - b.r23) * (Math.max(15, Math.min(50, T)) - 23) / 22;
  return Math.sqrt(Math.max(0.05, rr));
}

const COURT = { w: 6.4, l: 9.75, out: 4.57, serv: 1.78, tin: 0.48, back: 2.13, short: 5.44, box: 1.6 };

/* Vuelo en la cancha. x: desde la pared izquierda; z: desde la pared frontal; y: altura.
   az: grados desde «hacia el frontis», + a la derecha. spin en rev/s, + = liftado (topspin). */
function flight(p) {
  const { x = 3.2, z = 5.44, y = 0.8, az = 0, el = 8, v = 18, spin = 0, T = 35, ball = 'doble', alt = 1760, tmax = 4 } = p;
  const rho = 1.204 * Math.exp(-alt / 8400), A = Math.PI * BALL.r ** 2, Cd = 0.45;
  const e = restitution(T, ball), ar = az * Math.PI / 180, er = el * Math.PI / 180;
  let P = [x, y, z], V = [v * Math.cos(er) * Math.sin(ar), v * Math.sin(er), -v * Math.cos(er) * Math.cos(ar)];
  let om = spin * 2 * Math.PI, t = 0, floors = 0, k = 0;
  const path = [[...P]], hits = [], dt = 0.001, r = BALL.r;
  while (t < tmax && floors < 2) {
    const s = Math.hypot(...V) || 1e-9, u = V.map((c) => c / s);
    const kd = 0.5 * rho * Cd * A * s / BALL.m;
    const a = [-kd * V[0], -G - kd * V[1], -kd * V[2]];
    const S = Math.abs(om) * r / s, Cl = Math.min(0.35, 0.5 * S) * Math.sign(om);
    const up = [-u[1] * u[0], 1 - u[1] * u[1], -u[1] * u[2]], nu = Math.hypot(...up);
    if (nu > 1e-6) { const aM = 0.5 * rho * A * s * s * Cl / BALL.m; for (let i = 0; i < 3; i++) a[i] -= aM * up[i] / nu; }
    for (let i = 0; i < 3; i++) { V[i] += a[i] * dt; P[i] += V[i] * dt; }
    t += dt;
    const walls = [[2, 0, 1, 'frontis'], [2, COURT.l, -1, 'fondo'], [0, 0, 1, 'lateral izq.'], [0, COURT.w, -1, 'lateral der.'], [1, 0, 1, 'piso']];
    for (const [i, lim, dir, name] of walls) {
      if ((P[i] - lim) * dir < r && V[i] * dir < 0) {
        P[i] = lim + dir * r;
        hits.push({ name, x: P[0], y: P[1], z: P[2], t, speed: Math.hypot(...V) });
        V[i] = -V[i] * e;
        for (let j = 0; j < 3; j++) if (j !== i) V[j] *= 0.8;   // pérdida tangencial supuesta
        om *= 0.3;
        if (name === 'piso') floors++;
      }
    }
    if (++k % 8 === 0) path.push([...P]);
  }
  path.push([...P]);
  const floor = hits.find((q) => q.name === 'piso'), first = hits.find((q) => q.name !== 'piso') || null;
  const front = hits.find((q) => q.name === 'frontis');
  let fault = '';
  if (front && front.y < COURT.tin) fault = 'pega en la chapa';
  else if (front && front.y > COURT.out) fault = 'sobre la línea de fuera';
  else if (floor && front && floor.t < front.t) fault = 'toca el piso antes del frontis';
  return { path, hits, first, floor, front, fault, e, rho, t };
}

if (typeof module !== 'undefined') module.exports = { BALL, MOTORS, BALLS, COURT, WHEEL_I, RPM, nip, calibrate, motorStep, dutyFor, restitution, flight };
