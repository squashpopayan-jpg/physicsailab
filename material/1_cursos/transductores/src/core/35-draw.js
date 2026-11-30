/* ===================================================================
   35-draw.js — Atajos de dibujo: deslizador, gráfica, bloques y vistas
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
  /* Gráfica en la franja i de n del lienzo, con marco ya dibujado */
  EM.pl = function (cv, o, i = 0, n = 1) {
    const h = cv.h / n;
    return new EM.Plot(cv.ctx, Object.assign({ x: 0, y: i * h, w: cv.w, h }, o)).frame();
  };
  /* Bloque rotulado en píxeles, centrado en (x, y) */
  EM.box = function (ctx, x, y, w, h, label, o = {}) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = o.on ? EM.col('--accent-soft') : EM.col('--surface-2');
    ctx.fill();
    ctx.strokeStyle = EM.col(o.on ? '--accent' : '--ink-3');
    ctx.lineWidth = o.on ? 2 : 1.2;
    ctx.stroke();
    ctx.restore();
    const lines = String(label).split('|');
    lines.forEach((t, i) => EM.text(ctx, t, x, y + (i - (lines.length - 1) / 2) * 14, { size: o.size || 11.5, align: 'center', baseline: 'middle', color: i ? '--ink-2' : '--ink', weight: i ? 400 : 650 }));
  };
  EM.range = (n, a, b) => EM.M.linspace(a, b, n);
})();
