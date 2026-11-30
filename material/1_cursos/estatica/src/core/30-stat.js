/* ===================================================================
   30-stat.js — Biblioteca de estática (sin DOM; se prueba en Node)
   Unidades coherentes (SI). Ángulos en radianes salvo que el nombre diga "deg".
   =================================================================== */
(function () {
  'use strict';
  const EM = typeof window !== 'undefined' ? window.EM : (module.exports = {});
  const S = (EM.st = {});
  const hypot = Math.hypot, PI = Math.PI;
  S.g = 9.80665;
  S.rad = (d) => (d * PI) / 180;
  S.deg = (r) => (r * 180) / PI;

  /* ---------- Álgebra ---------- */
  /* Gauss con pivoteo parcial; null si la matriz es singular */
  S.solve = function (A, b) {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    let scale = 0;
    for (const r of A) for (const v of r) scale = Math.max(scale, Math.abs(v));
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) <= 1e-11 * scale) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) {
        const f = M[r][c] / M[c][c];
        if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    const x = new Array(n);
    for (let r = n - 1; r >= 0; r--) {
      let s = M[r][n];
      for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
      x[r] = s / M[r][r];
    }
    return x;
  };
  S.rank = function (A, tol = 1e-9) {
    if (!A.length || !A[0].length) return 0;
    const M = A.map((r) => r.slice()), m = M.length, n = M[0].length;
    let scale = 0;
    for (const r of M) for (const v of r) scale = Math.max(scale, Math.abs(v));
    let rank = 0;
    for (let c = 0; c < n && rank < m; c++) {
      let p = rank;
      for (let r = rank + 1; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) <= tol * scale) continue;
      [M[rank], M[p]] = [M[p], M[rank]];
      for (let r = rank + 1; r < m; r++) {
        const f = M[r][c] / M[rank][c];
        for (let k = c; k < n; k++) M[r][k] -= f * M[rank][k];
      }
      rank++;
    }
    return rank;
  };

  /* ---------- Vectores ---------- */
  S.polar = (F, ang) => [F * Math.cos(ang), F * Math.sin(ang)];
  S.add = (a, b) => a.map((v, i) => v + b[i]);
  S.sub = (a, b) => a.map((v, i) => v - b[i]);
  S.scale = (a, k) => a.map((v) => v * k);
  S.dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  S.norm = (a) => hypot(...a);
  S.unit = (a) => { const n = hypot(...a); return n > 0 ? a.map((v) => v / n) : a.map(() => 0); };
  S.cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  S.cross2 = (r, F) => r[0] * F[1] - r[1] * F[0];
  S.sum = (vs, n = 2) => vs.reduce((s, v) => S.add(s, v), new Array(n).fill(0));
  /* Ángulos directores de un vector 3D (grados) */
  S.dirAngles = (F) => S.unit(F).map((c) => S.deg(Math.acos(Math.max(-1, Math.min(1, c)))));
  /* Descomposición de F según dos direcciones no ortogonales (ángulos en rad) */
  S.resolve = function (F, a1, a2) {
    return S.solve([[Math.cos(a1), Math.cos(a2)], [Math.sin(a1), Math.sin(a2)]], F);
  };

  /* ---------- Momentos y reducción de sistemas ---------- */
  S.momentAxis = (r, F, u) => S.dot(S.cross(r, F), S.unit(u));
  /* forces: [{r:[x,y], F:[Fx,Fy]}], couples: [M] */
  S.reduce2 = function (forces, couples = [], O = [0, 0]) {
    const R = S.sum(forces.map((f) => f.F), 2);
    let M = couples.reduce((s, m) => s + m, 0);
    for (const f of forces) M += S.cross2(S.sub(f.r, O), f.F);
    const mag = hypot(R[0], R[1]);
    const out = { R, M, mag, ang: Math.atan2(R[1], R[0]) };
    if (mag > 1e-12) {
      /* punto de la línea de acción más cercano a O y cortes con los ejes */
      out.p = [O[0] + (R[1] * M) / (mag * mag), O[1] - (R[0] * M) / (mag * mag)];
      out.xInt = Math.abs(R[1]) > 1e-12 ? O[0] + M / R[1] : null;
      out.yInt = Math.abs(R[0]) > 1e-12 ? O[1] - M / R[0] : null;
    }
    return out;
  };
  /* 3D: devuelve resultante, momento y llave de torsión (paso y punto del eje) */
  S.reduce3 = function (forces, couples = [], O = [0, 0, 0]) {
    const R = S.sum(forces.map((f) => f.F), 3);
    let M = S.sum(couples, 3);
    for (const f of forces) M = S.add(M, S.cross(S.sub(f.r, O), f.F));
    const R2 = S.dot(R, R), out = { R, M, mag: Math.sqrt(R2) };
    if (R2 > 1e-18) {
      out.pitch = S.dot(R, M) / R2;
      out.Mpar = S.scale(R, out.pitch);
      out.p = S.add(O, S.scale(S.cross(R, M), 1 / R2));
    }
    return out;
  };

  /* ---------- Equilibrio de un cuerpo rígido ---------- */
  /* unknown: {r, f:[dir] | null, m: número (2D) | [vector] (3D)}; load: {r, F} y couples */
  S.equilibrium = function (dim, unknowns, loads = [], couples = []) {
    const ne = dim === 2 ? 3 : 6;
    const col = (r, f, m) => {
      const F = f || new Array(dim).fill(0);
      if (dim === 2) return [F[0], F[1], (r ? S.cross2(r, F) : 0) + (m || 0)];
      const Mo = S.add(S.cross(r || [0, 0, 0], F), m || [0, 0, 0]);
      return [F[0], F[1], F[2], Mo[0], Mo[1], Mo[2]];
    };
    const A = Array.from({ length: ne }, () => new Array(unknowns.length).fill(0));
    unknowns.forEach((u, j) => col(u.r, u.f, u.m).forEach((v, i) => (A[i][j] = v)));
    const b = new Array(ne).fill(0);
    for (const l of loads) col(l.r, l.F).forEach((v, i) => (b[i] -= v));
    for (const m of couples) {
      if (dim === 2) b[2] -= m; else for (let i = 0; i < 3; i++) b[3 + i] -= m[i];
    }
    const rank = S.rank(A), m = unknowns.length;
    const out = { A, b, rank, unknowns: m, equations: ne, dof: ne - rank, redundant: m - rank, x: null };
    out.kind = rank < ne ? (m < ne ? 'parcial' : 'impropia') : m > ne ? 'hiperestatica' : 'isostatica';
    if (out.kind === 'isostatica') out.x = S.solve(A, b);
    return out;
  };
  /* Apoyos 2D → incógnitas */
  S.sup = {
    pin: (r, tag = 'A') => [{ r, f: [1, 0], tag: tag + 'x' }, { r, f: [0, 1], tag: tag + 'y' }],
    roller: (r, ang = PI / 2, tag = 'B') => [{ r, f: [Math.cos(ang), Math.sin(ang)], tag }],
    fixed: (r, tag = 'A') => [{ r, f: [1, 0], tag: tag + 'x' }, { r, f: [0, 1], tag: tag + 'y' }, { r, f: null, m: 1, tag: 'M' + tag }],
    cable: (r, to, tag = 'T') => [{ r, f: S.unit(S.sub(to, r)), tag }]
  };
  /* Varios cuerpos: u.on = [[cuerpo, signo], ...]; load = {body, r, F, M} (2D) */
  S.multibody = function (n, unknowns, loads) {
    const ne = 3 * n;
    if (unknowns.length !== ne) return null;
    const A = Array.from({ length: ne }, () => new Array(ne).fill(0)), b = new Array(ne).fill(0);
    unknowns.forEach((u, j) => {
      const F = u.f || [0, 0], mo = (u.r ? S.cross2(u.r, F) : 0) + (u.m || 0);
      for (const [bd, sg] of u.on) {
        A[3 * bd][j] += sg * F[0];
        A[3 * bd + 1][j] += sg * F[1];
        A[3 * bd + 2][j] += sg * mo;
      }
    });
    for (const l of loads) {
      const F = l.F || [0, 0];
      b[3 * l.body] -= F[0];
      b[3 * l.body + 1] -= F[1];
      b[3 * l.body + 2] -= (l.r ? S.cross2(l.r, F) : 0) + (l.M || 0);
    }
    return S.solve(A, b);
  };

  /* ---------- Armaduras (2D y 3D) ---------- */
  /* supports: [{n, dir}] una reacción por dirección; loads: [{n, F}] */
  S.trussJoints = function (nodes, members, supports, loads) {
    const d = nodes[0].length, nn = nodes.length, m = members.length, r = supports.length;
    const A = Array.from({ length: d * nn }, () => new Array(m + r).fill(0)), b = new Array(d * nn).fill(0);
    members.forEach(([i, j], k) => {
      const u = S.unit(S.sub(nodes[j], nodes[i]));
      for (let c = 0; c < d; c++) { A[d * i + c][k] += u[c]; A[d * j + c][k] -= u[c]; }
    });
    supports.forEach((s, k) => { const u = S.unit(s.dir); for (let c = 0; c < d; c++) A[d * s.n + c][m + k] = u[c]; });
    for (const l of loads) for (let c = 0; c < d; c++) b[d * l.n + c] -= l.F[c];
    const out = { m, r, j: nn, count: m + r - d * nn, N: null, R: null };
    out.rank = S.rank(A);
    out.stable = out.rank === d * nn;
    out.kind = !out.stable ? 'inestable' : out.count > 0 ? 'hiperestatica' : 'isostatica';
    if (out.kind === 'isostatica') {
      const x = S.solve(A, b);
      out.N = x.slice(0, m);
      out.R = x.slice(m);
    }
    return out;
  };
  /* Rigidez con apoyos como restricciones (multiplicadores de Lagrange); sirve para hiperestáticas */
  S.trussStiffness = function (nodes, members, supports, loads, EA = 1) {
    const d = nodes[0].length, nd = d * nodes.length, r = supports.length, n = nd + r;
    const K = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
    let kref = 0;
    const geo = members.map(([i, j], k) => {
      const dv = S.sub(nodes[j], nodes[i]), L = hypot(...dv), u = dv.map((v) => v / L);
      const ea = Array.isArray(EA) ? EA[k] : EA;
      kref = Math.max(kref, ea / L);
      for (let a = 0; a < d; a++) for (let c = 0; c < d; c++) {
        const v = (ea / L) * u[a] * u[c];
        K[d * i + a][d * i + c] += v; K[d * j + a][d * j + c] += v;
        K[d * i + a][d * j + c] -= v; K[d * j + a][d * i + c] -= v;
      }
      return { i, j, u, L, ea };
    });
    supports.forEach((s, k) => {
      const u = S.unit(s.dir);
      for (let c = 0; c < d; c++) { K[nd + k][d * s.n + c] = u[c] * kref; K[d * s.n + c][nd + k] = u[c] * kref; }
    });
    for (const l of loads) for (let c = 0; c < d; c++) b[d * l.n + c] += l.F[c];
    const x = S.solve(K, b);
    if (!x) return null;
    const U = nodes.map((_, i) => x.slice(d * i, d * i + d));
    const N = geo.map((g) => (g.ea / g.L) * S.dot(g.u, S.sub(U[g.j], U[g.i])));
    const R = supports.map((_, k) => -x[nd + k] * kref);
    return { U, N, R };
  };
  /* Generadores de armaduras de puente: n paneles (par), luz L, altura h */
  S.bridge = function (type, n, L, h) {
    const a = L / n, nodes = [], members = [];
    for (let i = 0; i <= n; i++) nodes.push([i * a, 0]);
    const top = [];
    if (type === 'warren') {
      for (let i = 0; i < n; i++) { top.push(nodes.length); nodes.push([(i + 0.5) * a, h]); }
      for (let i = 0; i < n; i++) members.push([i, i + 1], [i, top[i]], [top[i], i + 1]);
      for (let i = 0; i < n - 1; i++) members.push([top[i], top[i + 1]]);
    } else {
      for (let i = 1; i < n; i++) { top[i] = nodes.length; nodes.push([i * a, h]); }
      for (let i = 0; i < n; i++) members.push([i, i + 1]);
      for (let i = 1; i < n - 1; i++) members.push([top[i], top[i + 1]]);
      members.push([0, top[1]], [top[n - 1], n]);
      for (let i = 1; i < n; i++) members.push([i, top[i]]);
      /* Pratt: diagonales en tracción (bajan hacia el centro); Howe: al revés */
      for (let i = 1; i < n - 1; i++) {
        const left = i < n / 2;
        const down = type === 'pratt' ? left : !left;
        members.push(down ? [top[i], i + 1] : [i, top[i + 1]]);
      }
    }
    return { nodes, members, bottom: Array.from({ length: n + 1 }, (_, i) => i), supports: [{ n: 0, dir: [1, 0] }, { n: 0, dir: [0, 1] }, { n, dir: [0, 1] }] };
  };

  /* ---------- Propiedades de áreas ---------- */
  /* Polígono simple: área, centroide e inercias (fórmulas de Green) */
  S.polygon = function (pts) {
    let A = 0, Sx = 0, Sy = 0, Ix = 0, Iy = 0, Ixy = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      const c = x0 * y1 - x1 * y0;
      A += c / 2;
      Sx += (c * (x0 + x1)) / 6;
      Sy += (c * (y0 + y1)) / 6;
      Ix += (c * (y0 * y0 + y0 * y1 + y1 * y1)) / 12;
      Iy += (c * (x0 * x0 + x0 * x1 + x1 * x1)) / 12;
      Ixy += (c * (x0 * y1 + 2 * x0 * y0 + 2 * x1 * y1 + x1 * y0)) / 24;
    }
    const s = A < 0 ? -1 : 1;
    A *= s; Sx *= s; Sy *= s; Ix *= s; Iy *= s; Ixy *= s;
    const cx = Sx / A, cy = Sy / A;
    return { A, cx, cy, Ix: Ix - A * cy * cy, Iy: Iy - A * cx * cx, Ixy: Ixy - A * cx * cy };
  };
  /* Figuras elementales: inercias respecto de su propio centroide */
  S.rect = (x, y, b, h) => ({ A: b * h, cx: x + b / 2, cy: y + h / 2, Ix: (b * h ** 3) / 12, Iy: (h * b ** 3) / 12, Ixy: 0 });
  S.circle = (cx, cy, r) => ({ A: PI * r * r, cx, cy, Ix: (PI * r ** 4) / 4, Iy: (PI * r ** 4) / 4, Ixy: 0 });
  /* Semicírculo con diámetro por (x,y); dir: 'up'|'down'|'left'|'right' */
  S.semi = function (x, y, r, dir = 'up') {
    const A = (PI * r * r) / 2, d = (4 * r) / (3 * PI);
    const Ipar = (PI / 8 - 8 / (9 * PI)) * r ** 4, Iper = (PI * r ** 4) / 8;
    const v = dir === 'up' || dir === 'down', sg = dir === 'up' || dir === 'right' ? 1 : -1;
    return { A, cx: x + (v ? 0 : sg * d), cy: y + (v ? sg * d : 0), Ix: v ? Ipar : Iper, Iy: v ? Iper : Ipar, Ixy: 0 };
  };
  /* Suma de partes (sign: −1 para huecos); inercias centroidales por ejes paralelos */
  S.composite = function (parts) {
    let A = 0, Sx = 0, Sy = 0;
    for (const p of parts) { const k = p.sign || 1; A += k * p.A; Sx += k * p.A * p.cx; Sy += k * p.A * p.cy; }
    const cx = Sx / A, cy = Sy / A;
    let Ix = 0, Iy = 0, Ixy = 0;
    for (const p of parts) {
      const k = p.sign || 1, dx = p.cx - cx, dy = p.cy - cy;
      Ix += k * (p.Ix + p.A * dy * dy);
      Iy += k * (p.Iy + p.A * dx * dx);
      Ixy += k * (p.Ixy + p.A * dx * dy);
    }
    return { A, cx, cy, Ix, Iy, Ixy };
  };
  /* Rotación de ejes: Iu, Iv, Iuv para ejes girados th (antihorario) */
  S.rotInertia = function (Ix, Iy, Ixy, th) {
    const a = (Ix + Iy) / 2, d = (Ix - Iy) / 2, c = Math.cos(2 * th), s = Math.sin(2 * th);
    return { Iu: a + d * c - Ixy * s, Iv: a - d * c + Ixy * s, Iuv: d * s + Ixy * c };
  };
  S.principal = function (Ix, Iy, Ixy) {
    const a = (Ix + Iy) / 2, R = hypot((Ix - Iy) / 2, Ixy);
    return { I1: a + R, I2: a - R, C: a, R, th: R < 1e-12 * Math.abs(a) ? 0 : 0.5 * Math.atan2(-2 * Ixy, Ix - Iy) };
  };
  /* Inercia de masa de cuerpos homogéneos respecto de ejes centroidales */
  S.mass = {
    barra: (m, L) => (m * L * L) / 12,
    disco: (m, r) => (m * r * r) / 2,
    aro: (m, r) => m * r * r,
    placa: (m, a, b) => (m * (a * a + b * b)) / 12,
    esfera: (m, r) => 0.4 * m * r * r,
    cilindroT: (m, r, h) => (m * (3 * r * r + h * h)) / 12
  };

  /* ---------- Cargas distribuidas ---------- */
  /* segs: [{a,b,w1,w2}] → resultante y posición */
  S.distResultant = function (segs) {
    let R = 0, M = 0;
    for (const q of segs) {
      const u = q.b - q.a, s = (q.w2 - q.w1) / u;
      R += q.w1 * u + (s * u * u) / 2;
      M += q.w1 * (q.a * u + (u * u) / 2) + s * ((q.a * u * u) / 2 + u ** 3 / 3);
    }
    return { R, M, x: R !== 0 ? M / R : null };
  };

  /* ---------- Vigas isostáticas ---------- */
  /* spec: {L, type:'simple'|'cantL'|'cantR', a, b, loads}
     loads: {t:'P',x,P} (P>0 hacia abajo), {t:'M',x,M} (M>0 antihorario), {t:'w',a,b,w1,w2} (>0 hacia abajo) */
  S.beam = function (spec) {
    const { L, type = 'simple' } = spec, loads = spec.loads || [];
    const a = spec.a === undefined ? 0 : spec.a, b = spec.b === undefined ? L : spec.b;
    let P = 0, Px = 0, C = 0;
    for (const l of loads) {
      if (l.t === 'P') { P += l.P; Px += l.P * l.x; }
      else if (l.t === 'M') C += l.M;
      else { const r = S.distResultant([l]); P += r.R; Px += r.M; }
    }
    const pts = [], cpl = [], re = {};
    if (type === 'simple') {
      re.RB = (Px - P * a - C) / (b - a);
      re.RA = P - re.RB;
      pts.push([a, re.RA], [b, re.RB]);
    } else if (type === 'cantL') {
      re.R = P; re.M = Px - C;
      pts.push([0, re.R]); cpl.push([0, re.M]);
    } else {
      re.R = P; re.M = Px - P * L - C;
      pts.push([L, re.R]); cpl.push([L, re.M]);
    }
    for (const l of loads) {
      if (l.t === 'P') pts.push([l.x, -l.P]);
      if (l.t === 'M') cpl.push([l.x, l.M]);
    }
    const dist = loads.filter((l) => l.t === 'w');
    /* Cortante y momento justo a la derecha (side=+1) o izquierda (side=-1) de x */
    const at = (x, side = 1) => {
      let V = 0, M = 0;
      const eps = 1e-9 * L;
      const inc = (xi) => (side > 0 ? xi <= x + eps : xi < x - eps);
      for (const [xi, F] of pts) if (inc(xi)) { V += F; M += F * (x - xi); }
      for (const [xi, Mc] of cpl) if (inc(xi)) M -= Mc;
      for (const q of dist) {
        if (x <= q.a) continue;
        const u = Math.min(x, q.b) - q.a, s = (q.w2 - q.w1) / (q.b - q.a), z = x - q.a;
        V -= q.w1 * u + (s * u * u) / 2;
        M -= q.w1 * (z * u - (u * u) / 2) + s * ((z * u * u) / 2 - u ** 3 / 3);
      }
      return { V, M };
    };
    const brk = [0, L];
    for (const [x] of pts) brk.push(x);
    for (const [x] of cpl) brk.push(x);
    for (const q of dist) brk.push(q.a, q.b);
    const xs = [...new Set(brk.map((v) => Math.max(0, Math.min(L, v))))].sort((p, q) => p - q);
    const cand = [];
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i];
      if (x > 0) cand.push({ x, ...at(x, -1) });
      if (x < L) cand.push({ x, ...at(x, 1) });
      if (i === xs.length - 1) continue;
      /* ceros del cortante dentro del tramo → extremos de M */
      const lo = x, hi = xs[i + 1], N = 40;
      let p = lo, vp = at(lo, 1).V;
      for (let k = 1; k <= N; k++) {
        const q = lo + ((hi - lo) * k) / N, vq = k === N ? at(q, -1).V : at(q).V;
        if (vp * vq < 0 || Math.abs(vq) < 1e-12) {
          let l = p, r = q;
          for (let it = 0; it < 60; it++) { const m = (l + r) / 2; if (at(l).V * at(m).V <= 0) r = m; else l = m; }
          cand.push({ x: (l + r) / 2, ...at((l + r) / 2) });
        }
        p = q; vp = vq;
      }
    }
    const best = (f) => cand.reduce((s, c) => (f(c) > f(s) ? c : s), cand[0]);
    const sample = (n = 400) => {
      const arr = [];
      for (let i = 0; i < xs.length - 1; i++) {
        const lo = xs[i], hi = xs[i + 1], k = Math.max(2, Math.ceil((n * (hi - lo)) / L));
        for (let j = 0; j <= k; j++) {
          const x = lo + ((hi - lo) * j) / k;
          arr.push({ x, ...at(x, j === k ? -1 : 1) });
        }
      }
      return arr;
    };
    return {
      re, at, xs, sample, P,
      Mmax: best((c) => c.M), Mmin: best((c) => -c.M), Vmax: best((c) => Math.abs(c.V))
    };
  };
  /* Línea de influencia de una viga simplemente apoyada de luz L para la sección c */
  S.influence = (L, c) => ({
    RA: (x) => 1 - x / L,
    V: (x) => (x < c ? -x / L : 1 - x / L),
    M: (x) => (x < c ? (x * (L - c)) / L : (c * (L - x)) / L)
  });

  /* ---------- Cables ---------- */
  /* Cargas puntuales [{x,P}] entre A(0,0) y B(L,h); d = profundidad bajo la cuerda en xk */
  S.cablePoint = function (L, h, loads, xk, d) {
    const bm = S.beam({ L, loads: loads.map((l) => ({ t: 'P', x: l.x, P: l.P })) });
    const H = bm.at(xk).M / d;
    const xs = [0, ...loads.map((l) => l.x).sort((p, q) => p - q), L];
    const y = (x) => (h * x) / L - bm.at(x).M / H;
    const seg = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const s = (y(xs[i + 1]) - y(xs[i])) / (xs[i + 1] - xs[i]);
      seg.push({ x0: xs[i], x1: xs[i + 1], slope: s, T: H * Math.sqrt(1 + s * s) });
    }
    return { H, y, xs, seg, VA: -H * seg[0].slope, VB: H * seg[seg.length - 1].slope, Tmax: Math.max(...seg.map((q) => q.T)) };
  };
  /* Parábola: carga w por unidad de longitud horizontal, flecha f al centro, desnivel h */
  S.parabola = function (w, L, f, h = 0) {
    const H = (w * L * L) / (8 * f);
    const y = (x) => (h * x) / L - (4 * f * x * (L - x)) / (L * L);
    const slope = (x) => h / L - (4 * f * (L - 2 * x)) / (L * L);
    const TA = H * hypot(1, slope(0)), TB = H * hypot(1, slope(L));
    /* longitud exacta: ∫√(1+y'²) con y' lineal en x */
    const F = (s) => 0.5 * (s * Math.sqrt(1 + s * s) + Math.asinh(s));
    const k = (8 * f) / (L * L);
    const len = (F(slope(L)) - F(slope(0))) / k;
    return { H, y, slope, TA, TB, Tmax: Math.max(TA, TB), len };
  };
  /* Catenaria: peso w por unidad de longitud de cable, longitud s, luz L, desnivel h */
  S.catenary = function (w, L, s, h = 0) {
    const k = Math.sqrt(s * s - h * h) / L;
    if (!(k > 1)) return null;
    /* sinh(u)/u = k con u = L/(2a) */
    let lo = 1e-9, hi = 1;
    while (Math.sinh(hi) / hi < k) hi *= 2;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Math.sinh(m) / m < k) lo = m; else hi = m; }
    const a = L / (lo + hi);
    const x0 = L / 2 - a * Math.atanh(h / s);
    const c = -a * Math.cosh(x0 / a);
    const y = (x) => a * Math.cosh((x - x0) / a) + c;
    const H = w * a;
    const TA = H * Math.cosh(x0 / a), TB = H * Math.cosh((L - x0) / a);
    return { a, x0, y, H, TA, TB, Tmax: Math.max(TA, TB), sag: (h / 2) - y(L / 2), len: s };
  };
  S.catenarySag = function (w, L, f, h = 0) {
    let lo = Math.sqrt(L * L + h * h) * (1 + 1e-10), hi = lo + 4 * f + L;
    while (S.catenary(w, L, hi, h).sag < f) hi *= 1.5;
    for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (S.catenary(w, L, m, h).sag < f) lo = m; else hi = m; }
    return S.catenary(w, L, (lo + hi) / 2, h);
  };

  /* ---------- Hidrostática ---------- */
  /* Compuerta rectangular inclinada th respecto de la horizontal; borde superior a profundidad d */
  S.gate = function (rho, d, len, width, th) {
    const A = len * width, hc = d + (len * Math.sin(th)) / 2;
    const F = rho * S.g * hc * A;
    const yc = hc / Math.sin(th), ycp = yc + (width * len ** 3) / 12 / (yc * A);
    return { F, A, hc, yc, ycp, hcp: ycp * Math.sin(th), fromTop: ycp - d / Math.sin(th) };
  };
  /* Superficie de cuarto de círculo (radio R, ancho b) con el agua encima del lado convexo/cóncavo; borde superior a profundidad d */
  S.quarter = function (rho, d, R, b) {
    const FH = rho * S.g * (d + R / 2) * R * b;
    const FV = rho * S.g * b * (d * R + (PI * R * R) / 4);
    /* profundidad de la línea de acción de FH: centro de presión de la proyección vertical */
    const hH = ((d + R) ** 3 - d ** 3) / 3 / (((d + R) ** 2 - d * d) / 2);
    return { FH, FV, F: hypot(FH, FV), ang: Math.atan2(FV, FH), hH };
  };
  /* Presa de gravedad: paramento aguas arriba vertical; corona c, base B, altura H, agua h.
     k: fracción de subpresión en el talón (0–1); por metro de ancho */
  S.dam = function ({ H, c, B, h, rhoC = 2400, rho = 1000, mu = 0.7, k = 0 }) {
    const g = S.g;
    const parts = [
      { W: rhoC * g * c * H, x: B - c / 2 },
      { W: rhoC * g * 0.5 * (B - c) * H, x: (2 / 3) * (B - c) }
    ];
    const W = parts[0].W + parts[1].W;
    const Mr = parts[0].W * parts[0].x + parts[1].W * parts[1].x;
    const F = 0.5 * rho * g * h * h;
    const U = 0.5 * k * rho * g * h * B;
    const Mo = (F * h) / 3 + (U * 2 * B) / 3;
    const N = W - U, x = (Mr - Mo) / N, e = B / 2 - x;
    let qToe, qHeel;
    if (Math.abs(e) <= B / 6) { qToe = (N / B) * (1 + (6 * e) / B); qHeel = (N / B) * (1 - (6 * e) / B); }
    else if (e > 0) { qToe = (2 * N) / (3 * x); qHeel = 0; }
    else { qHeel = (2 * N) / (3 * (B - x)); qToe = 0; }
    return { W, Mr, Mo, F, U, N, x, e, qToe, qHeel, FSo: Mr / Mo, FSs: (mu * N) / F, middleThird: Math.abs(e) <= B / 6 };
  };
  /* Flotador prismático: manga b, calado T, altura del centro de gravedad KG sobre la quilla */
  S.metacentric = (b, T, KG) => ({ KB: T / 2, BM: (b * b) / (12 * T), GM: T / 2 + (b * b) / (12 * T) - KG });

  /* ---------- Fricción ---------- */
  /* Bloque en plano inclinado th con fuerza P paralela hacia arriba */
  S.incline = function (W, th, mus, muk, P) {
    const N = W * Math.cos(th), need = W * Math.sin(th) - P; /* fricción necesaria (+ hacia arriba) */
    if (Math.abs(need) <= mus * N + 1e-12) return { N, f: need, state: 'reposo', a: 0 };
    const s = Math.sign(need);
    return { N, f: s * muk * N, state: s > 0 ? 'baja' : 'sube', a: (-(need - s * muk * N) / W) * S.g };
  };
  S.slipTip = (W, b, h, mus) => {
    const Pslip = mus * W, Ptip = (W * b) / (2 * h);
    return { Pslip, Ptip, first: Pslip < Ptip ? 'desliza' : 'vuelca', P: Math.min(Pslip, Ptip) };
  };
  /* Escalera: ángulo mínimo con la horizontal; persona de peso Wp a distancia d del pie */
  S.ladderMin = function (L, W, Wp, d, mu1, mu2 = 0) {
    const T = W + Wp, Nw = (mu1 * T) / (1 + mu1 * mu2);
    return Math.max(0, Math.atan((W * L / 2 + Wp * d) / (Nw * L) - mu2));
  };
  S.wedge = (W, alpha, mu) => {
    const phi = Math.atan(mu);
    return { phi, raise: W * Math.tan(alpha + 2 * phi), lower: W * Math.tan(2 * phi - alpha), selfLock: alpha < 2 * phi };
  };
  S.screw = (W, r, lead, mu) => {
    const lam = Math.atan(lead / (2 * PI * r)), phi = Math.atan(mu);
    return { lam, phi, raise: W * r * Math.tan(lam + phi), lower: W * r * Math.tan(phi - lam), selfLock: phi > lam, eff: Math.tan(lam) / Math.tan(lam + phi) };
  };
  S.belt = (T1, mu, beta, grooveHalf) => T1 * Math.exp((grooveHalf ? mu / Math.sin(grooveHalf) : mu) * beta);
  S.disk = (P, mu, Ro, Ri = 0) => ({
    pressure: (2 / 3) * mu * P * (Ro ** 3 - Ri ** 3) / (Ro * Ro - Ri * Ri),
    wear: (mu * P * (Ro + Ri)) / 2
  });
  S.journal = (W, r, mus) => W * r * Math.sin(Math.atan(mus));

  /* ---------- Energía potencial ---------- */
  S.d1 = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
  S.d2 = (f, x, h = 1e-4) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
  /* Puntos de equilibrio de V en [a,b] y su estabilidad */
  S.equilibria = function (V, a, b, n = 600) {
    const dV = (x) => S.d1(V, x), out = [];
    let xp = a, fp = dV(a);
    for (let i = 1; i <= n; i++) {
      const x = a + ((b - a) * i) / n, f = dV(x);
      if (fp === 0 || fp * f < 0) {
        let l = xp, r = x;
        for (let k = 0; k < 60; k++) { const m = (l + r) / 2; if (dV(l) * dV(m) <= 0) r = m; else l = m; }
        const q = (l + r) / 2, c = S.d2(V, q);
        if (!out.some((e) => Math.abs(e.x - q) < 1e-5)) out.push({ x: q, V: V(q), d2: c, stable: c > 0 });
      }
      xp = x; fp = f;
    }
    return out;
  };
})();
