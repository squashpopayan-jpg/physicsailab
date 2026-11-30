/* ===================================================================
   35-draw.js — Dibujo de estructuras en coordenadas del mundo
   =================================================================== */
(function () {
  'use strict';
  const EM = window.EM, D = EM.draw;
  const cd = (EM.cd = {});
  const C = (c) => (c && c.startsWith && c.startsWith('--') ? EM.col(c) : c);
  const PI = Math.PI;
  /* Deslizador abreviado: (sim, id, etiqueta, min, max, paso, valor, unidad, decimales) */
  EM.sl = function (sim, id, label, min, max, step, value, unit = '', dec) {
    const d = dec === undefined ? Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) : dec;
    return sim.slider(id, { label, min, max, step, value, unit, fmt: (x) => EM.fix(x, d) });
  };

  /* Vista isométrica (misma escala en x e y) que encuadra [x0,x1]×[y0,y1] en la región box (px) */
  cd.view = function (cv, o) {
    const box = o.box || { x: 0, y: 0, w: cv.w, h: cv.h };
    const s = Math.min(box.w / (o.x1 - o.x0), box.h / (o.y1 - o.y0));
    const ox = box.x + (box.w - s * (o.x1 - o.x0)) / 2, oy = box.y + (box.h + s * (o.y1 - o.y0)) / 2;
    const v = {
      ctx: cv.ctx, s, box,
      X: (x) => ox + (x - o.x0) * s,
      Y: (y) => oy - (y - o.y0) * s,
      P: (p) => [ox + (p[0] - o.x0) * s, oy - (p[1] - o.y0) * s],
      inv: (px, py) => [(px - ox) / s + o.x0, (oy - py) / s + o.y0]
    };
    return v;
  };
  cd.line = function (v, a, b, o = {}) { D.poly(v.ctx, [v.P(a), v.P(b)], o); };
  cd.path = function (v, pts, o = {}) { D.poly(v.ctx, pts.map(v.P), o); };
  cd.fill = function (v, pts, o = {}) {
    const ctx = v.ctx;
    ctx.save();
    ctx.beginPath();
    pts.forEach((p, i) => { const q = v.P(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
    ctx.closePath();
    ctx.fillStyle = o.alpha === undefined ? C(o.color || '--surface-3') : EM.alpha(C(o.color || '--accent'), o.alpha);
    ctx.fill();
    if (o.stroke !== false) { ctx.strokeStyle = C(o.stroke || '--ink-2'); ctx.lineWidth = o.width || 1.4; ctx.stroke(); }
    ctx.restore();
  };
  cd.circle = function (v, c, r, o = {}) {
    const ctx = v.ctx, p = v.P(c);
    ctx.save();
    ctx.beginPath();
    ctx.arc(p[0], p[1], o.px ? r : r * v.s, 0, 2 * PI);
    if (o.fill !== 'none') { ctx.fillStyle = C(o.fill || '--surface-3'); ctx.fill(); }
    ctx.strokeStyle = C(o.color || '--ink-2');
    ctx.lineWidth = o.width || 1.5;
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.stroke();
    ctx.restore();
  };
  cd.text = function (v, p, str, o = {}) {
    const q = v.P(p);
    EM.text(v.ctx, str, q[0] + (o.dx || 0), q[1] + (o.dy || 0), Object.assign({ size: 12.5, align: 'center', baseline: 'middle', halo: true }, o));
  };
  /* Fuerza: vector F (en unidades de fuerza) con escala k (m por unidad). into: la punta toca p */
  cd.force = function (v, p, F, k, o = {}) {
    const q = v.P(p), dx = F[0] * k * v.s, dy = -F[1] * k * v.s;
    if (Math.hypot(dx, dy) < 2) return;
    const a = o.into ? [q[0] - dx, q[1] - dy] : q, b = o.into ? q : [q[0] + dx, q[1] + dy];
    D.arrow(v.ctx, a[0], a[1], b[0], b[1], { color: o.color || '--c2', width: o.width || 2.6, head: o.head || 11, dash: o.dash });
    if (o.label) {
      const e = o.into ? a : b, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, sg = o.into ? -1 : 1;
      EM.text(v.ctx, o.label, e[0] + sg * ux * 9 + (o.dx || 0), e[1] + sg * uy * 11 + (o.dy || 0), { size: 12.5, color: o.color || '--c2', halo: true, weight: 600, baseline: 'middle', align: o.align || (sg * ux > 0.35 ? 'left' : sg * ux < -0.35 ? 'right' : 'center') });
    }
  };
  /* Par: arco con flecha; M>0 antihorario */
  cd.moment = function (v, p, M, o = {}) {
    const ctx = v.ctx, q = v.P(p), r = o.r || 20;
    if (!M) return;
    const ccw = M > 0, a0 = -PI * 0.75, a1 = PI * 0.65;
    ctx.save();
    ctx.strokeStyle = C(o.color || '--c5');
    ctx.lineWidth = o.width || 2.4;
    ctx.beginPath();
    ctx.arc(q[0], q[1], r, a0, a1);
    ctx.stroke();
    /* ángulos en pantalla: crecen en sentido horario */
    const a = ccw ? a0 : a1, t = ccw ? [Math.sin(a), -Math.cos(a)] : [-Math.sin(a), Math.cos(a)];
    const e = [q[0] + r * Math.cos(a), q[1] + r * Math.sin(a)];
    D.arrow(ctx, e[0] - t[0] * 4, e[1] - t[1] * 4, e[0] + t[0] * 5, e[1] + t[1] * 5, { color: o.color || '--c5', width: 2, head: 10 });
    ctx.restore();
    if (o.label) EM.text(ctx, o.label, q[0], q[1] - r - 8, { size: 12.5, color: o.color || '--c5', halo: true, align: 'center', weight: 600 });
  };
  /* Rayado de terreno: segmento en px, rayado hacia el lado n */
  cd.hatch = function (ctx, x0, y0, x1, y1, side = 1) {
    ctx.save();
    ctx.strokeStyle = EM.col('--ink-3');
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy * side, ny = ux * side;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let s = 4; s <= L; s += 9) {
      const x = x0 + ux * s, y = y0 + uy * s;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (nx - ux) * 7, y + (ny - uy) * 7);
    }
    ctx.stroke();
    ctx.restore();
  };
  cd.ground = function (v, a, b, side = 1) { const p = v.P(a), q = v.P(b); cd.hatch(v.ctx, p[0], p[1], q[0], q[1], side); };
  /* Apoyos: ang = dirección (rad, mundo) hacia la que apunta la reacción normal */
  function support(v, p, ang, kind) {
    const ctx = v.ctx, q = v.P(p), h = 15;
    ctx.save();
    ctx.translate(q[0], q[1]);
    ctx.rotate(PI / 2 - ang);
    ctx.fillStyle = EM.col('--surface');
    ctx.strokeStyle = EM.col('--ink-2');
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-10, h); ctx.lineTo(10, h); ctx.closePath();
    ctx.fill(); ctx.stroke();
    let base = h;
    if (kind === 'roller') {
      for (const x of [-6, 6]) { ctx.beginPath(); ctx.arc(x, h + 4, 3.6, 0, 2 * PI); ctx.fill(); ctx.stroke(); }
      base = h + 8;
    }
    cd.hatch(ctx, -15, base, 15, base, 1);
    ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 2 * PI); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  cd.pin = (v, p, ang = PI / 2) => support(v, p, ang, 'pin');
  cd.roller = (v, p, ang = PI / 2) => support(v, p, ang, 'roller');
  /* Empotramiento: pared que pasa por p con normal hacia el cuerpo = ang */
  cd.wall = function (v, p, ang = 0, len = 44) {
    const q = v.P(p), tx = Math.sin(ang), ty = Math.cos(ang);
    cd.hatch(v.ctx, q[0] - (tx * len) / 2, q[1] - (ty * len) / 2, q[0] + (tx * len) / 2, q[1] + (ty * len) / 2, 1);
  };
  cd.joint = function (v, p, o = {}) { cd.circle(v, p, o.r || 4.2, { px: true, fill: o.fill || '--surface', color: o.color || '--ink', width: 1.8 }); };
  cd.beam = function (v, a, b, o = {}) {
    const p = v.P(a), q = v.P(b), ctx = v.ctx;
    ctx.save();
    ctx.lineCap = o.cap || 'round';
    ctx.strokeStyle = C(o.edge || '--ink-2');
    ctx.lineWidth = (o.width || 12) + 2.4;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    ctx.strokeStyle = C(o.color || '--surface-3');
    ctx.lineWidth = o.width || 12;
    ctx.stroke();
    ctx.restore();
  };
  cd.block = function (v, c, w, h, ang = 0, o = {}) {
    const ct = Math.cos(ang), st = Math.sin(ang);
    const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [c[0] + x * ct - y * st, c[1] + x * st + y * ct]);
    cd.fill(v, pts, o);
  };
  cd.dim = function (v, a, b, label, off = 22) {
    const p = v.P(a), q = v.P(b), ctx = v.ctx;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 6) return;
    const nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L;
    const p2 = [p[0] + nx * off, p[1] + ny * off], q2 = [q[0] + nx * off, q[1] + ny * off];
    ctx.save();
    ctx.strokeStyle = EM.col('--ink-3');
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p[0] + nx * 4, p[1] + ny * 4); ctx.lineTo(p2[0] + nx * 4, p2[1] + ny * 4);
    ctx.moveTo(q[0] + nx * 4, q[1] + ny * 4); ctx.lineTo(q2[0] + nx * 4, q2[1] + ny * 4);
    ctx.stroke();
    ctx.restore();
    D.arrow(ctx, (p2[0] + q2[0]) / 2, (p2[1] + q2[1]) / 2, q2[0], q2[1], { color: '--ink-3', width: 1, head: 7 });
    D.arrow(ctx, (p2[0] + q2[0]) / 2, (p2[1] + q2[1]) / 2, p2[0], p2[1], { color: '--ink-3', width: 1, head: 7 });
    EM.text(ctx, label, (p2[0] + q2[0]) / 2, (p2[1] + q2[1]) / 2, { size: 11.5, color: '--ink-2', align: 'center', baseline: 'middle', halo: true });
  };
  cd.angle = function (v, c, a0, a1, rpx, label, o = {}) {
    const ctx = v.ctx, q = v.P(c);
    ctx.save();
    ctx.strokeStyle = C(o.color || '--ink-3');
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(q[0], q[1], rpx, -a0, -a1, a1 > a0);
    ctx.stroke();
    ctx.restore();
    const m = (a0 + a1) / 2;
    if (label) EM.text(ctx, label, q[0] + (rpx + 13) * Math.cos(m), q[1] - (rpx + 11) * Math.sin(m), { size: 12, color: o.color || '--ink-2', align: 'center', baseline: 'middle', halo: true });
  };
  /* Carga distribuida lineal sobre la viga (hacia abajo) entre xa y xb, altura y; k: m por unidad de w */
  cd.dist = function (v, xa, xb, y, w1, w2, k, o = {}) {
    const col = o.color || '--c4', n = Math.max(2, Math.round(((xb - xa) * v.s) / 22));
    cd.fill(v, [[xa, y], [xa, y + w1 * k], [xb, y + w2 * k], [xb, y]], { color: col, alpha: 0.12, stroke: false });
    cd.line(v, [xa, y + w1 * k], [xb, y + w2 * k], { color: col, width: 1.8 });
    for (let i = 0; i <= n; i++) {
      const x = xa + ((xb - xa) * i) / n, w = w1 + ((w2 - w1) * i) / n;
      if (Math.abs(w * k * v.s) > 4) cd.force(v, [x, y], [0, -w], k, { into: true, color: col, width: 1.3, head: 7 });
    }
    if (o.label) cd.text(v, [(xa + xb) / 2, y + Math.max(w1, w2) * k], o.label, { dy: -10, color: col });
  };
  /* Viga completa con apoyos y cargas a partir de la especificación de EM.st.beam */
  cd.beamSpec = function (v, spec, res, o = {}) {
    const L = spec.L, type = spec.type || 'simple', a = spec.a === undefined ? 0 : spec.a, b = spec.b === undefined ? L : spec.b;
    const loads = spec.loads || [];
    let wm = 1e-9, pm = 1e-9;
    for (const l of loads) { if (l.t === 'w') wm = Math.max(wm, Math.abs(l.w1), Math.abs(l.w2)); if (l.t === 'P') pm = Math.max(pm, Math.abs(l.P)); }
    if (res) for (const q of Object.keys(res.re)) if (q[0] === 'R') pm = Math.max(pm, Math.abs(res.re[q]));
    const kP = (o.fh || L * 0.16) / pm, kw = (o.wh || L * 0.085) / wm;
    cd.beam(v, [0, 0], [L, 0], { width: 10, cap: 'butt' });
    const base = 5 / v.s;
    for (const l of loads) {
      if (l.t === 'w') cd.dist(v, l.a, l.b, base, l.w1, l.w2, kw, { label: l.w1 === l.w2 ? 'w = ' + EM.fix(l.w1, 1) : EM.fix(l.w1, 1) + ' → ' + EM.fix(l.w2, 1) });
      if (l.t === 'P') cd.force(v, [l.x, base], [0, -l.P], kP, { into: true, label: EM.fix(l.P, 1) });
      if (l.t === 'M') cd.moment(v, [l.x, 0], l.M, { label: EM.fix(Math.abs(l.M), 1), r: 18 });
    }
    const y0 = -6 / v.s;
    if (type === 'simple') { cd.pin(v, [a, y0]); cd.roller(v, [b, y0]); }
    else if (type === 'cantL') cd.wall(v, [0, 0], 0);
    else cd.wall(v, [L, 0], PI);
    if (res && o.reactions !== false) {
      const arrow = (x, R, name) => cd.force(v, [x, -30 / v.s], [0, R], kP * 0.8, { into: R > 0, color: '--c1', label: name + ' = ' + EM.fix(R, 2) });
      if (type === 'simple') { arrow(a, res.re.RA, 'R_A'); arrow(b, res.re.RB, 'R_B'); }
      else {
        const x = type === 'cantL' ? 0 : L;
        arrow(x, res.re.R, 'R');
        cd.moment(v, [x, 0], res.re.M, { r: 26, color: '--c1' });
      }
    }
  };
  /* Cifra sobre fondo opaco, legible encima de una barra gruesa */
  cd.tag = function (v, p, str) {
    const ctx = v.ctx, q = v.P(p), w = EM.textWidth(ctx, str, { size: 11, mono: true }) + 6;
    ctx.save();
    ctx.fillStyle = EM.col('--surface');
    ctx.fillRect(q[0] - w / 2, q[1] - 8, w, 15);
    ctx.restore();
    cd.text(v, p, str, { size: 11, mono: true, halo: false });
  };
  /* Armadura: colorea por tracción (azul) / compresión (rojo) */
  cd.truss = function (v, nodes, members, N, o = {}) {
    let mx = o.max || 1e-9;
    if (N && !o.max) for (const n of N) mx = Math.max(mx, Math.abs(n));
    members.forEach(([i, j], k) => {
      let col = '--ink-2', w = 4;
      if (N) {
        const n = N[k];
        if (Math.abs(n) < 1e-9 * mx + 1e-9) { col = '--ink-3'; w = 2; }
        else { col = n > 0 ? '--neg' : '--pos'; w = 2.5 + (5 * Math.abs(n)) / mx; }
      }
      cd.line(v, nodes[i], nodes[j], { color: col, width: w, dash: N && Math.abs(N[k]) < 1e-9 * mx + 1e-9 ? [5, 4] : null });
    });
    if (N && o.values !== false) members.forEach(([i, j], k) => {
      const m = [(nodes[i][0] + nodes[j][0]) / 2, (nodes[i][1] + nodes[j][1]) / 2];
      cd.tag(v, m, EM.fix(Math.abs(N[k]) < 1e-9 ? 0 : N[k], o.dec === undefined ? 1 : o.dec));
    });
    for (const p of nodes) cd.joint(v, p);
  };
})();
