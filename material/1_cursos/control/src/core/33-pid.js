/* ===================================================================
   33-pid.js — Control PID (EM.pid): forma ideal con filtro, reglas de sintonía,
   ajuste FOPDT, experimento de relé y simulador de lazo con saturación, antiwindup,
   retardo puro, ruido y perturbaciones. Sin DOM; validado en Node.
   =================================================================== */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EM = (root.EM = root.EM || {});
  if (typeof require !== 'undefined' && !EM.ss) require('./32-ss.js');
  const { la, poly, ct, ss } = EM;
  const pid = (EM.pid = {});
  const PI = Math.PI;

  /* C(s) = Kp [1 + 1/(Ti s) + Td s /(1 + (Td/N) s)]. Ti = Infinity → sin integral; Td = 0 → sin derivada */
  pid.tf = function (Kp, Ti, Td, N = 10) {
    const a = Td > 0 ? Td / N : 0;
    if (!isFinite(Ti)) return Td > 0 ? ct.tf([Kp * (a + Td), Kp], [a, 1]) : ct.tf([Kp], [1]);
    if (!(Td > 0)) return ct.tf([Kp * Ti, Kp], [Ti, 0]);
    return ct.tf([Kp * (Ti * a + Ti * Td), Kp * (Ti + a), Kp], [Ti * a, Ti, 0]);
  };

  /* ----- Reglas de sintonía ----- */
  /* Ziegler–Nichols (1942), curva de reacción: modelo K e^{−Ls}/(Ts+1) */
  pid.znStep = function ({ K, L, T }) {
    const r = T / (K * L);
    return { P: { Kp: r }, PI: { Kp: 0.9 * r, Ti: L / 0.3 }, PID: { Kp: 1.2 * r, Ti: 2 * L, Td: 0.5 * L } };
  };
  /* Ziegler–Nichols, método de la ganancia última: Ku y periodo Pu */
  pid.znUlt = function ({ Ku, Pu }) {
    return { P: { Kp: 0.5 * Ku }, PI: { Kp: 0.45 * Ku, Ti: Pu / 1.2 }, PID: { Kp: 0.6 * Ku, Ti: Pu / 2, Td: Pu / 8 } };
  };
  /* Cohen–Coon (1953) */
  pid.cohenCoon = function ({ K, L, T }) {
    const t = L / T, r = T / (K * L);
    return {
      P: { Kp: r * (1 + t / 3) },
      PI: { Kp: r * (0.9 + t / 12), Ti: (L * (30 + 3 * t)) / (9 + 20 * t) },
      PID: { Kp: r * (4 / 3 + t / 4), Ti: (L * (32 + 6 * t)) / (13 + 8 * t), Td: (4 * L) / (11 + 2 * t) }
    };
  };
  /* IMC/lambda (Rivera, Morari y Skogestad 1986) con Padé 1/1 del retardo */
  pid.imc = function ({ K, L, T }, lambda) {
    return {
      PI: { Kp: (T + L / 2) / (K * (lambda + L / 2)), Ti: T + L / 2 },
      PID: { Kp: (T + L / 2) / (K * (lambda + L / 2)), Ti: T + L / 2, Td: (T * L) / (2 * T + L) }
    };
  };
  /* SIMC (Skogestad 2003) */
  pid.simc = function ({ K, L, T }, tauC) {
    const tc = tauC === undefined ? L : tauC;
    return { PI: { Kp: T / (K * (tc + L)), Ti: Math.min(T, 4 * (tc + L)) } };
  };
  /* Ajuste de dos puntos (Smith 1972): t28 y t63 de la respuesta al escalón */
  pid.fopdtFit = function (t, y, du = 1) {
    const yss = y[y.length - 1];
    const at = (lv) => { for (let i = 1; i < y.length; i++) if (y[i] >= lv * yss) return t[i - 1] + ((lv * yss - y[i - 1]) / (y[i] - y[i - 1])) * (t[i] - t[i - 1]); return NaN; };
    const t28 = at(0.283), t63 = at(0.632);
    const T = 1.5 * (t63 - t28), L = t63 - T;
    return { K: yss / du, T, L };
  };

  /* ----- Simulador de lazo ----- */
  /* opts: G (tf sin retardo) o S (ss), delay (s), h, T, r(t), du(t) perturbación a la entrada, dy(t) a la salida,
     noise(t, k), ctrl: {Kp,Ti,Td,N,b,c,Tt,umin,umax,aw:'back'|'none'|'clamp', mode:'pid'|'relay', d, eps} */
  pid.simulate = function (o) {
    const h = o.h || 0.01, T = o.T || 10, n = Math.round(T / h);
    const S = o.S || ss.tf2ss(o.G), Sd = ss.c2d(S, h, 'zoh');
    const nd = Math.max(0, Math.round((o.delay || 0) / h));
    const c = Object.assign({ Kp: 1, Ti: Infinity, Td: 0, N: 10, b: 1, c: 0, Tt: null, umin: -Infinity, umax: Infinity, aw: 'back', mode: 'pid' }, o.ctrl);
    const Tt = c.Tt || (isFinite(c.Ti) ? Math.sqrt(c.Ti * (c.Td > 0 ? c.Td : c.Ti)) : 1);
    const nx = Sd.A.length;
    let x = o.x0 ? o.x0.slice() : new Array(nx).fill(0);
    const buf = new Array(nd).fill(0);
    const out = { t: [], r: [], y: [], u: [], v: [], e: [], I: [], p: [] };
    let I = 0, Dd = 0, wpr = c.kick0 ? 0 : null, relayState = c.d ? 1 : 0;
    const rf = o.r || (() => 1), duf = o.du || (() => 0), dyf = o.dy || (() => 0), nf = o.noise || (() => 0);
    for (let k = 0; k < n; k++) {
      const t = k * h;
      const yp = la.mulv(Sd.C, x)[0] + Sd.D[0][0] * (nd ? buf[0] : 0);
      /* salida del proceso: se retarda la entrada (buf) y se suma la perturbación de salida */
      const y = yp + dyf(t), ym = y + nf(t, k), r = rf(t);
      const e = r - ym;
      let v;
      if (c.mode === 'relay') {
        const eps = c.eps || 0;
        if (e > eps) relayState = 1; else if (e < -eps) relayState = -1;
        v = c.d * relayState;
      } else {
        const P = c.Kp * (c.b * r - ym);
        const w = c.c * r - ym;
        if (wpr === null) wpr = w;
        if (c.Td > 0) {
          const ad = c.Td / (c.Td + c.N * h), bd = (c.Kp * c.Td * c.N) / (c.Td + c.N * h);
          Dd = ad * Dd + bd * (w - wpr);
        }
        wpr = w;
        v = P + I + Dd;
      }
      const u = Math.min(c.umax, Math.max(c.umin, v));
      if (c.mode !== 'relay' && isFinite(c.Ti)) {
        let dI = (c.Kp * h / c.Ti) * e;
        if (c.aw === 'back') dI += (h / Tt) * (u - v);
        else if (c.aw === 'clamp' && (v - u) * e > 0) dI = 0;
        I += dI;
      }
      out.t.push(t); out.r.push(r); out.y.push(y); out.u.push(u); out.v.push(v); out.e.push(e); out.I.push(I);
      /* entrada efectiva a la planta, con retardo y perturbación a la entrada */
      let uin = u + duf(t);
      if (nd) { buf.push(uin); uin = buf.shift(); }
      /* la salida mostrada usa el estado antes de actualizar; D feedthrough: se ignora (planta estrictamente propia) */
      x = la.mulv(Sd.A, x).map((a, i) => a + Sd.B[i][0] * uin);
    }
    return out;
  };

  /* Experimento de relé (Åström–Hägglund 1984): periodo y amplitud del ciclo límite → Ku, Pu */
  pid.relay = function (G, d, o = {}) {
    const h = o.h || 0.002, T = o.T || 60;
    const res = pid.simulate({ G, delay: o.delay || 0, h, T, r: () => 0, x0: o.x0, ctrl: { mode: 'relay', d, eps: o.eps || 0 } });
    const y = res.y, t = res.t, n = y.length, start = Math.floor(n * 0.6);
    let ymax = -Infinity, ymin = Infinity;
    for (let i = start; i < n; i++) { ymax = Math.max(ymax, y[i]); ymin = Math.min(ymin, y[i]); }
    const a = (ymax - ymin) / 2;
    const ups = [];
    for (let i = start + 1; i < n; i++) if (y[i - 1] < 0 && y[i] >= 0) ups.push(t[i - 1] + (-y[i - 1] / (y[i] - y[i - 1])) * h);
    const Pu = ups.length > 1 ? (ups[ups.length - 1] - ups[0]) / (ups.length - 1) : NaN;
    return { a, Pu, Ku: (4 * d) / (PI * a), res };
  };
  /* Índices de desempeño de un registro de simulación */
  pid.indices = function (rec) {
    const h = rec.t[1] - rec.t[0];
    let iae = 0, ise = 0, itae = 0, tv = 0;
    rec.e.forEach((e, i) => { iae += Math.abs(e) * h; ise += e * e * h; itae += rec.t[i] * Math.abs(e) * h; if (i) tv += Math.abs(rec.u[i] - rec.u[i - 1]); });
    return { iae, ise, itae, tv };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EM;
})();
