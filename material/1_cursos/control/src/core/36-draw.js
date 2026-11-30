/* ===================================================================
   36-draw.js — Gráficos de control reutilizables (EM.cd): Bode, Nyquist, lugar de las raíces,
   mapa de polos y ceros, respuesta temporal, diagramas de bloques y dibujos de plantas.
   Solo navegador (usa EM.Plot y EM.text).
   =================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  const EM = window.EM;
  const cd = (EM.cd = {});
  const PI = Math.PI;
  const C = (c) => (c && c.startsWith && c.startsWith('--') ? EM.col(c) : c);

  /* ---------- Marcas del plano s ---------- */
  cd.pole = function (pl, p, o = {}) {
    const x = pl.X(p[0]), y = pl.Y(p[1]), r = o.r || 5.5, ctx = pl.ctx;
    if (!pl.inside(x, y) && !o.noclip) return;
    ctx.save(); ctx.strokeStyle = C(o.color || '--c2'); ctx.lineWidth = o.lw || 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x - r, y + r); ctx.lineTo(x + r, y - r); ctx.stroke();
    ctx.restore();
  };
  cd.zero = function (pl, z, o = {}) {
    const x = pl.X(z[0]), y = pl.Y(z[1]), ctx = pl.ctx;
    if (!pl.inside(x, y) && !o.noclip) return;
    ctx.save(); ctx.strokeStyle = C(o.color || '--c1'); ctx.lineWidth = o.lw || 2; ctx.beginPath(); ctx.arc(x, y, o.r || 5, 0, 2 * PI); ctx.stroke(); ctx.restore();
  };
  /* Semiplano derecho sombreado y líneas de ζ constante */
  cd.splane = function (pl, o = {}) {
    const ctx = pl.ctx;
    pl.frame();
    ctx.save();
    ctx.fillStyle = EM.alpha('--pos', 0.06);
    const x0 = Math.max(pl.ix, pl.X(0));
    ctx.fillRect(x0, pl.iy, pl.ix + pl.iw - x0, pl.ih);
    ctx.restore();
    if (o.zetas) for (const z of o.zetas) {
      const a = Math.acos(z), L = Math.max(pl.o.xmax - pl.o.xmin, pl.o.ymax - pl.o.ymin) * 2;
      for (const sg of [1, -1]) pl.path([[0, 0], [-L * Math.cos(a), sg * L * Math.sin(a)]], { color: '--ink-3', dash: [2, 4], width: 1, alpha: 0.7 });
    }
    pl.vline(0, { color: '--axis', dash: [], width: 1.2 });
  };

  /* ---------- Respuesta en frecuencia: dos paneles (módulo en dB y fase) ---------- */
  cd.bode = function (cv, items, o = {}) {
    const ctx = cv.ctx, W = cv.w, H = cv.h, h1 = H * 0.55;
    const wmin = o.wmin, wmax = o.wmax;
    const all = items.flatMap((it) => it.db.filter(isFinite));
    const lo = o.dbmin !== undefined ? o.dbmin : Math.floor((Math.min(...all, -20) - 5) / 20) * 20;
    const hi = o.dbmax !== undefined ? o.dbmax : Math.ceil((Math.max(...all, 10) + 5) / 20) * 20;
    const pall = items.flatMap((it) => it.ph.filter(isFinite));
    let plo = o.phmin !== undefined ? o.phmin : Math.floor((Math.min(...pall, -90) - 10) / 45) * 45;
    let phi = o.phmax !== undefined ? o.phmax : Math.ceil((Math.max(...pall, 0) + 10) / 45) * 45;
    const m = o.margins;
    const p1 = new EM.Plot(ctx, { x: 0, y: 0, w: W, h: h1, xmin: wmin, xmax: wmax, xlog: true, ymin: lo, ymax: hi, ylabel: '|L| (dB)', ml: 56, mb: 8, mt: 10, yticks: EM.ticks(lo, hi, 5).ticks });
    p1.frame(); p1.o.xlabel = '';
    const p2 = new EM.Plot(ctx, { x: 0, y: h1, w: W, h: H - h1, xmin: wmin, xmax: wmax, xlog: true, ymin: plo, ymax: phi, xlabel: 'ω (rad/s)', ylabel: 'fase (°)', ml: 56, mt: 6, yticks: EM.ticks(plo, phi, 5).ticks });
    p2.frame();
    p1.hline(0, { color: '--ink-2', dash: [] , width: 1.1});
    for (const k of [-180, -360]) if (k > plo && k < phi) p2.hline(k, { color: '--ink-2', dash: [], width: 1.1 });
    if (o.bands) for (const b of o.bands) { p1.band(b[0], b[1], { color: b[2] || '--c4', alpha: 0.1 }); p2.band(b[0], b[1], { color: b[2] || '--c4', alpha: 0.1 }); }
    for (const it of items) {
      const st = { color: it.color || '--c1', width: it.width || 2.4, dash: it.dash };
      p1.xy(it.w, it.db, st); p2.xy(it.w, it.ph, st);
    }
    if (m) {
      if (isFinite(m.wgc)) { p1.vline(m.wgc, { color: '--c3', label: 'ω_gc' }); p2.vline(m.wgc, { color: '--c3' }); if (isFinite(m.pm)) p2.vline(m.wgc, { color: '--c3' }); }
      if (isFinite(m.wpc)) { p1.vline(m.wpc, { color: '--c4', label: 'ω_pc' }); p2.vline(m.wpc, { color: '--c4' }); }
      if (isFinite(m.wgc) && isFinite(m.pm) && m.pm > -360) { const ph = -180 + m.pm; p2.arrow(m.wgc, -180, m.wgc, ph, { color: '--c3', width: 2 }); p2.label(m.wgc, ph, 'PM ' + EM.fix(m.pm, 1) + '°', { dx: 6, dy: -4, color: '--c3', size: 11.5 }); }
      if (isFinite(m.wpc) && isFinite(m.gmdb) && m.gmdb < 200) { p1.arrow(m.wpc, 0, m.wpc, -m.gmdb, { color: '--c4', width: 2 }); p1.label(m.wpc, -m.gmdb / 2, 'GM ' + EM.fix(m.gmdb, 1) + ' dB', { dx: 6, color: '--c4', size: 11.5 }); }
    }
    if (o.legend) p1.legend(o.legend, o.legendCorner || 'tr');
    return { p1, p2 };
  };

  /* ---------- Nyquist ---------- */
  cd.nyq = function (cv, curves, o = {}) {
    const ctx = cv.ctx, W = cv.w, H = cv.h;
    const lim = o.lim || 3;
    const asp = W / H, yl = lim, xl = lim * asp;
    const pl = new EM.Plot(ctx, { x: 0, y: 0, w: W, h: H, xmin: (o.xmin !== undefined ? o.xmin : -xl * 0.55 - 0.2), xmax: (o.xmax !== undefined ? o.xmax : xl * 0.45 + 0.2), ymin: -yl, ymax: yl, xlabel: 'Re L(jω)', ylabel: 'Im L(jω)', ml: 54 });
    // mantener proporción 1:1
    const spanX = pl.iw / pl.ih * (2 * yl);
    const cxm = (pl.o.xmin + pl.o.xmax) / 2;
    pl.o.xmin = cxm - spanX / 2; pl.o.xmax = cxm + spanX / 2;
    pl.frame();
    if (o.circle) { const pts = []; for (let i = 0; i <= 200; i++) pts.push([-1 + Math.cos((2 * PI * i) / 200), Math.sin((2 * PI * i) / 200)]); pl.path(pts, { color: '--ink-3', dash: [3, 4], width: 1 }); }
    if (o.unit) { const pts = []; for (let i = 0; i <= 200; i++) pts.push([Math.cos((2 * PI * i) / 200), Math.sin((2 * PI * i) / 200)]); pl.path(pts, { color: '--ink-3', dash: [3, 4], width: 1 }); }
    for (const c of curves) {
      const pts = c.pts, st = { color: c.color || '--c1', width: c.width || 2.4 };
      pl.path(pts.map((p) => [p[0], p[1]]), st);
      pl.path(pts.map((p) => [p[0], -p[1]]), Object.assign({}, st, { dash: [5, 4], width: 1.6, alpha: 0.8 }));
      /* flechas de sentido */
      for (const fr of [0.35, 0.62]) {
        const i = Math.floor(fr * (pts.length - 2)), a = pts[i], b = pts[i + 1];
        const x1 = pl.X(a[0]), y1 = pl.Y(a[1]), x2 = pl.X(b[0]), y2 = pl.Y(b[1]);
        if (pl.inside(x1, y1)) { const L = Math.hypot(x2 - x1, y2 - y1) || 1; EM.draw.arrow(ctx, x1, y1, x1 + ((x2 - x1) / L) * 10, y1 + ((y2 - y1) / L) * 10, { color: st.color, width: 2, head: 9 }); }
      }
    }
    pl.dot(-1, 0, { color: '--c2', r: 5, label: '−1', dy: -9 });
    return pl;
  };

  /* ---------- Lugar de las raíces ---------- */
  cd.rlocus = function (cv, locus, G, o = {}) {
    const ctx = cv.ctx;
    const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: cv.h, xmin: o.xmin, xmax: o.xmax, ymin: o.ymin, ymax: o.ymax, xlabel: 'Re s', ylabel: 'Im s', ml: 54 });
    cd.splane(pl, { zetas: o.zetas });
    const cols = ['--c1', '--c3', '--c4', '--c5', '--c2', '--c6'];
    locus.br.forEach((b, i) => {
      const kk = o.Kview === undefined ? b.length : locus.K.findIndex((k) => k > o.Kview);
      pl.xy(b.map((p) => p[0]), b.map((p) => p[1]), { color: cols[i % cols.length], width: 2.2 });
    });
    for (const z of EM.ct.zeros(G)) cd.zero(pl, z);
    for (const p of EM.ct.poles(G)) cd.pole(pl, p);
    return pl;
  };

  /* ---------- Respuesta temporal ---------- */
  cd.time = function (cv, curves, o = {}) {
    const ctx = cv.ctx;
    const all = curves.flatMap((c) => c.y.filter(isFinite));
    const ymin = o.ymin !== undefined ? o.ymin : Math.min(0, ...all), ymax = o.ymax !== undefined ? o.ymax : Math.max(1, ...all) * 1.08;
    const tmax = o.tmax || Math.max(...curves.map((c) => c.t[c.t.length - 1]));
    const pl = new EM.Plot(ctx, { x: 0, y: o.y || 0, w: cv.w, h: o.h || cv.h, xmin: o.tmin || 0, xmax: tmax, ymin, ymax, xlabel: o.xlabel === undefined ? 't (s)' : o.xlabel, ylabel: o.ylabel || '', ml: o.ml || 50, title: o.title, mb: o.mb });
    pl.frame();
    if (o.band) { pl.hline(o.band.v * (1 + o.band.tol), { color: '--c3', dash: [4, 4], width: 1 }); pl.hline(o.band.v * (1 - o.band.tol), { color: '--c3', dash: [4, 4], width: 1 }); }
    if (o.ref !== undefined) pl.hline(o.ref, { color: '--ink-3', dash: [6, 4], width: 1.2 });
    for (const c of curves) pl.xy(c.t, c.y, { color: c.color || '--c1', width: c.width || 2.4, dash: c.dash, alpha: c.alpha });
    if (o.legend) pl.legend(o.legend, o.legendCorner || 'br');
    return pl;
  };

  /* ---------- Diagrama de bloques ---------- */
  cd.block = function (ctx, x, y, w, h, label, o = {}) {
    ctx.save();
    ctx.fillStyle = C(o.fill || '--surface'); ctx.strokeStyle = C(o.color || '--ink'); ctx.lineWidth = o.lw || 1.8;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 5); ctx.fill(); ctx.stroke();
    ctx.restore();
    EM.text(ctx, label, x, y, { size: o.size || 14, align: 'center', baseline: 'middle', color: o.textColor || '--ink', italic: !!o.italic, family: o.family || EM.FONT_MATH });
  };
  cd.sum = function (ctx, x, y, r = 11, signs = ['+', '−']) {
    ctx.save(); ctx.fillStyle = C('--surface'); ctx.strokeStyle = C('--ink'); ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - r * 0.7, y - r * 0.7); ctx.lineTo(x + r * 0.7, y + r * 0.7); ctx.moveTo(x - r * 0.7, y + r * 0.7); ctx.lineTo(x + r * 0.7, y - r * 0.7); ctx.stroke();
    ctx.restore();
    EM.text(ctx, signs[0], x - r - 6, y - r + 2, { size: 12, align: 'center', color: '--ink-2' });
    EM.text(ctx, signs[1], x + 10, y + r + 9, { size: 12, align: 'center', color: '--ink-2' });
  };
  cd.line = function (ctx, pts, o = {}) {
    EM.draw.poly(ctx, pts, { color: o.color || '--ink', width: o.width || 1.8, dash: o.dash });
  };
  cd.arrow = function (ctx, x1, y1, x2, y2, o = {}) { EM.draw.arrow(ctx, x1, y1, x2, y2, Object.assign({ color: '--ink', width: 1.8, head: 9 }, o)); };
  cd.dot = function (ctx, x, y, r = 3) { ctx.save(); ctx.fillStyle = C('--ink'); ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill(); ctx.restore(); };
  /* Lazo estándar: r → (Σ) → C → u → [+ d] → P → y, con realimentación unitaria; o.labels permite renombrar */
  cd.loop = function (cv, o = {}) {
    const ctx = cv.ctx, W = cv.w, H = cv.h, cy = H * 0.42, by = H * 0.82;
    const xs = W * 0.07, xS = W * 0.2, xC = W * 0.4, xD = W * 0.57, xP = W * 0.74, xo = W * 0.94;
    const bw = Math.min(90, W * 0.14), bh = 42;
    const lab = Object.assign({ r: 'r', e: 'e', u: 'u', y: 'y', C: 'C(s)', P: 'P(s)', d: 'd', n: '' }, o.labels);
    cd.arrow(ctx, xs, cy, xS - 11, cy);
    EM.text(ctx, lab.r, xs, cy - 12, { size: 14, italic: true, family: EM.FONT_MATH });
    cd.sum(ctx, xS, cy);
    cd.arrow(ctx, xS + 11, cy, xC - bw / 2, cy);
    EM.text(ctx, lab.e, (xS + xC - bw / 2) / 2 + 4, cy - 10, { size: 14, italic: true, family: EM.FONT_MATH, align: 'center' });
    cd.block(ctx, xC, cy, bw, bh, lab.C, { color: o.hiC ? '--c2' : '--ink' });
    cd.arrow(ctx, xC + bw / 2, cy, xD - 10, cy);
    EM.text(ctx, lab.u, (xC + bw / 2 + xD) / 2, cy - 10, { size: 14, italic: true, family: EM.FONT_MATH, align: 'center' });
    cd.sum(ctx, xD, cy, 10, ['+', '+']);
    cd.arrow(ctx, xD + 10, cy, xP - bw / 2, cy);
    cd.block(ctx, xP, cy, bw, bh, lab.P, { color: o.hiP ? '--c2' : '--ink' });
    cd.arrow(ctx, xP + bw / 2, cy, xo, cy);
    EM.text(ctx, lab.y, xo - 4, cy - 12, { size: 14, italic: true, family: EM.FONT_MATH });
    cd.arrow(ctx, xD, cy - 46, xD, cy - 11, { color: '--c4' });
    EM.text(ctx, lab.d, xD + 8, cy - 40, { size: 14, italic: true, family: EM.FONT_MATH, color: '--c4' });
    const xt = (xP + bw / 2 + xo) / 2 + 12;
    cd.dot(ctx, xt, cy);
    cd.line(ctx, [[xt, cy], [xt, by], [xS, by]]);
    cd.arrow(ctx, xS, by, xS, cy + 11);
    if (lab.n) { EM.text(ctx, lab.n, xt + 8, (cy + by) / 2, { size: 14, italic: true, family: EM.FONT_MATH, color: '--c5' }); }
  };

  /* ---------- Dibujos de plantas ---------- */
  cd.cart = function (ctx, x, y, w, h, th, len, o = {}) {
    ctx.save();
    ctx.fillStyle = C('--surface-3'); ctx.strokeStyle = C('--ink'); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C('--ink');
    for (const dx of [-w * 0.3, w * 0.3]) { ctx.beginPath(); ctx.arc(x + dx, y + 2, 7, 0, 2 * PI); ctx.fill(); }
    const px = x + len * Math.sin(th), py = y - h - len * Math.cos(th);
    ctx.strokeStyle = C(o.rod || '--c2'); ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = C(o.rod || '--c2'); ctx.beginPath(); ctx.arc(px, py, 9, 0, 2 * PI); ctx.fill();
    ctx.fillStyle = C('--surface'); ctx.beginPath(); ctx.arc(x, y - h, 3.5, 0, 2 * PI); ctx.fill();
    ctx.restore();
  };
  cd.spring = function (ctx, x1, y1, x2, y2, n = 8, amp = 7, o = {}) { EM.draw.zigzag(ctx, x1, y1, x2, y2, { n, amp, lead: Math.hypot(x2 - x1, y2 - y1) * 0.15, color: o.color || '--ink', width: 2 }); };
  cd.damper = function (ctx, x1, y, x2, o = {}) {
    const m = (x1 + x2) / 2;
    ctx.save(); ctx.strokeStyle = C('--ink'); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(m - 8, y); ctx.moveTo(m - 8, y - 9); ctx.lineTo(m - 8, y + 9); ctx.moveTo(m - 8, y - 9); ctx.lineTo(m + 12, y - 9); ctx.moveTo(m - 8, y + 9); ctx.lineTo(m + 12, y + 9); ctx.moveTo(m + 2, y - 6); ctx.lineTo(m + 2, y + 6); ctx.moveTo(m + 2, y); ctx.lineTo(x2, y); ctx.stroke();
    ctx.restore();
  };
  cd.wall = function (ctx, x, y1, y2, dir = 1) {
    ctx.save(); ctx.strokeStyle = C('--ink'); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke(); ctx.lineWidth = 1;
    for (let y = y1; y <= y2; y += 8) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dir * 7, y + 7); ctx.stroke(); }
    ctx.restore();
  };
  cd.ground = function (ctx, x1, x2, y) {
    ctx.save(); ctx.strokeStyle = C('--ink'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.lineWidth = 1;
    for (let x = x1; x <= x2; x += 9) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 7); ctx.stroke(); }
    ctx.restore();
  };
  /* Medidor tipo aguja */
  cd.gauge = function (ctx, x, y, r, v, vmin, vmax, label, o = {}) {
    const a0 = PI * 0.8, a1 = PI * 2.2, a = a0 + ((v - vmin) / (vmax - vmin)) * (a1 - a0);
    ctx.save(); ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.strokeStyle = C('--surface-3'); ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke();
    ctx.strokeStyle = C(o.color || '--c1'); ctx.beginPath(); ctx.arc(x, y, r, a0, Math.max(a0, Math.min(a1, a))); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = C('--ink'); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r - 10) * Math.cos(a), y + (r - 10) * Math.sin(a)); ctx.stroke();
    ctx.restore();
    EM.text(ctx, label, x, y + r * 0.62, { size: 11.5, align: 'center', color: '--ink-2' });
    EM.text(ctx, EM.fix(v, o.dec === undefined ? 1 : o.dec), x, y + r * 0.95 + 4, { size: 13, align: 'center', weight: 600, mono: true });
  };
})();
