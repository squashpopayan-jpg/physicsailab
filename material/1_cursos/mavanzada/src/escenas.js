/* Dibujo de los montajes (canvas lógico 960×540). Sin shadowBlur ni filtros: solo gradientes, para que vaya fluido.
   El fondo (pared y mesa) se dibuja una vez y se reutiliza. */
const W = 960, H = 540;
let C = {}; // colores del tema, los carga app.js

/* ---------- primitivas ---------- */
const SANS = 'system-ui,-apple-system,"Segoe UI",sans-serif', MONO = 'ui-monospace,Consolas,monospace';
function txt(g, s, x, y, o = {}) {
  g.font = `${o.w || 500} ${o.s || 14}px ${o.mono ? MONO : SANS}`;
  g.fillStyle = o.c || C.ink; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
function line(g, x1, y1, x2, y2, c, w = 1) { g.strokeStyle = c || C.ink; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function box(g, x, y, w, h, fill, stroke, r = 0) {
  g.beginPath(); if (r && g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
  if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); }
}
function circ(g, x, y, r, fill, stroke, w = 1.5) { g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } }
function ovalo(g, x, y, rx, ry, fill, stroke) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } }
function grad(g, x0, y0, x1, y1, ...cols) { const q = g.createLinearGradient(x0, y0, x1, y1); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c)); return q; }
function bola(g, x, y, r, claro, medio, oscuro) {
  const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); q.addColorStop(0, claro); q.addColorStop(0.5, medio); q.addColorStop(1, oscuro);
  circ(g, x, y, r, q);
}
const sombra = (g, x, y, rx, a = 0.18) => ovalo(g, x, y, rx, Math.max(3, rx * 0.12), `rgba(0,0,0,${a})`);
const ACERO = ['#6d7a85', '#eef3f6', '#8e9ba6', '#55616b'], LATON = ['#8a6420', '#f6df97', '#c69a3c', '#7a5718'], COBRE = ['#7a3d1c', '#f0ab78', '#b86a38', '#6b3416'];
/* barra cilíndrica: el brillo va a lo ancho */
function tubo(g, x, y, w, h, tonos = ACERO) {
  const vertical = h >= w;
  box(g, x, y, w, h, vertical ? grad(g, x, 0, x + w, 0, ...tonos) : grad(g, 0, y, 0, y + h, ...tonos), null, Math.min(w, h) / 3);
}
const mordaza = (g, x, y) => { box(g, x - 13, y - 13, 26, 26, grad(g, x - 13, y - 13, x + 13, y + 13, '#4b5661', '#2a323a'), null, 5); circ(g, x, y, 4.5, '#c6d0d8', '#222'); };
/* base y varilla de un soporte universal */
function soporte(g, x, yArriba, yBase) {
  sombra(g, x, yBase + 14, 80); tubo(g, x - 7, yArriba, 14, yBase - yArriba);
  box(g, x - 62, yBase, 124, 14, grad(g, 0, yBase, 0, yBase + 14, '#59646e', '#2d343b'), null, 4);
}
function cable(g, x0, y0, x1, y1, color, caida = 70) {
  const path = () => { g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0, y0 + caida, x1, y1 + caida, x1, y1); g.stroke(); };
  g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 6; path(); g.strokeStyle = color; g.lineWidth = 3.5; path(); g.lineCap = 'butt';
  circ(g, x1, y1, 5, '#d9dee3', color, 2.5);
}

let fondoCache = null;
function fondo(g, yMesa = 500) {
  const clave = `${g.canvas.width}|${C.oscuro}|${yMesa}`;
  if (!fondoCache || fondoCache.clave !== clave) {
    const c = document.createElement('canvas'); c.width = g.canvas.width; c.height = g.canvas.height; c.clave = clave;
    const q = c.getContext('2d'), k = c.width / W; q.setTransform(k, 0, 0, k, 0, 0);
    box(q, 0, 0, W, H, grad(q, 0, 0, 0, H, C.pared1, C.pared2));
    q.globalAlpha = 0.5; for (let x = 0; x <= W; x += 40) line(q, x, 0, x, yMesa, C.line, 0.5); for (let y = 20; y < yMesa; y += 40) line(q, 0, y, W, y, C.line, 0.5); q.globalAlpha = 1;
    box(q, 0, yMesa, W, H - yMesa, grad(q, 0, yMesa, 0, H, C.madera1, C.madera2));
    box(q, 0, yMesa, W, 3, 'rgba(255,255,255,.25)');
    for (let i = 0; i < 70; i++) { const x = (i * 137) % W, y = yMesa + 6 + (i * 53) % Math.max(1, H - yMesa - 8); line(q, x, y, x + 40 + (i % 5) * 18, y, 'rgba(60,30,0,.18)', 1); }
    fondoCache = c;
  }
  g.drawImage(fondoCache, 0, 0, W, H);
}
const tarjeta = (g, x, y, w, h, titulo) => {
  box(g, x + 3, y + 4, w, h, 'rgba(0,0,0,.10)', null, 8); box(g, x, y, w, h, C.paper, C.line, 8);
  if (titulo) txt(g, titulo, x + 10, y + 12, { s: 12, c: C.sub, w: 600 });
};
const nota = (g, s, x, y, c) => { g.font = `600 13px ${SANS}`; const w = g.measureText(s).width; box(g, x - 8, y - 12, w + 16, 24, C.paper, C.line, 12); txt(g, s, x, y, { s: 13, w: 600, c: c || C.sub }); };

/* ---------- instrumentos de lectura (la geometría de las escalas es la que se lee) ---------- */
function lupa(g, x, y, w, mm, titulo) {
  const h = 74, px = w / 40; // 40 mm visibles
  const ini = Math.floor((mm - 20) / 10) * 10 + ((mm % 10) - 5 > 0 ? 5 : 0);
  tarjeta(g, x, y, w, h, titulo);
  txt(g, 'cm', x + w - 10, y + 12, { s: 12, c: C.sub, a: 'right' });
  g.save(); g.beginPath(); g.rect(x + 2, y + 22, w - 4, h - 24); g.clip();
  box(g, x, y + 34, w, 40, grad(g, 0, y + 34, 0, y + 74, '#ffe27a', '#f4cf47', '#d9ae2b'));
  for (let m = Math.max(0, ini - 5); m <= ini + 50; m++) {
    const xx = x + (m - ini) * px;
    line(g, xx, y + 34, xx, y + 34 + (m % 10 === 0 ? 18 : m % 5 === 0 ? 13 : 8), '#222', 1);
    if (m % 10 === 0) txt(g, String(m / 10), xx, y + 62, { s: 13, a: 'center', c: '#222', mono: 1, w: 700 });
  }
  const xm = x + (mm - ini) * px;
  line(g, xm, y + 25, xm, y + 52, '#c1121f', 2);
  g.fillStyle = '#c1121f'; g.beginPath(); g.moveTo(xm - 5, y + 22); g.lineTo(xm + 5, y + 22); g.lineTo(xm, y + 31); g.fill();
  box(g, x, y + 34, w, 7, 'rgba(255,255,255,.28)');
  g.restore();
}
function calibrador(g, x, y, w, mm, titulo) {
  const px = w / 40, ini = Math.max(0, Math.floor(mm) - 8);
  tarjeta(g, x, y, w, 96, titulo + ' · calibrador (nonio 0,05 mm)');
  g.save(); g.beginPath(); g.rect(x + 2, y + 22, w - 4, 72); g.clip();
  box(g, x, y + 24, w, 30, grad(g, 0, y + 24, 0, y + 54, '#e9eef2', '#b9c3cb'));
  box(g, x, y + 54, w, 40, grad(g, 0, y + 54, 0, y + 94, '#f7f9fb', '#d3dbe2'));
  line(g, x, y + 54, x + w, y + 54, '#55616b', 1);
  const X = (m) => x + 12 + (m - ini) * px;
  for (let m = ini; m < ini + 42; m++) {
    line(g, X(m), y + 54, X(m), y + 54 - (m % 10 === 0 ? 16 : m % 5 === 0 ? 12 : 8), '#222');
    if (m % 10 === 0) txt(g, String(m / 10), X(m), y + 31, { s: 12, a: 'center', c: '#222', mono: 1, w: 700 });
  }
  const lect = Math.round(mm * 20) / 20;
  for (let i = 0; i <= 20; i++) { // 20 divisiones = 19 mm
    const xv = X(lect + i * 0.95);
    line(g, xv, y + 54, xv, y + 54 + (i % 2 === 0 ? 14 : 8), '#111');
    if (i % 4 === 0) txt(g, String(i / 2), xv, y + 80, { s: 11, a: 'center', c: '#111', mono: 1 });
  }
  g.restore();
}
function micrometro(g, x, y, mm, titulo) {
  const w = 340;
  tarjeta(g, x, y, w, 110, titulo + ' · micrómetro (0,01 mm)');
  const v = Math.round(mm * 100) / 100, ejeY = y + 66, x0 = x + 30, px = 32;
  box(g, x + 12, ejeY - 24, 230, 48, grad(g, 0, ejeY - 24, 0, ejeY + 24, '#aab5be', '#eef2f5', '#9aa6b0'));
  line(g, x + 12, ejeY, x + 242, ejeY, '#111');
  const borde = x0 + v * px;
  for (let m = 0; m <= v + 1e-9; m += 0.5) {
    const entero = Math.abs(m - Math.round(m)) < 1e-9;
    line(g, x0 + m * px, ejeY, x0 + m * px, ejeY + (entero ? -14 : 12), '#111');
    if (entero) txt(g, String(m), x0 + m * px, ejeY - 19, { s: 10, a: 'center', c: '#111' });
  }
  box(g, borde, y + 24, x + w - 12 - borde, 80, grad(g, 0, y + 24, 0, y + 104, '#7d8993', '#dde4e9', '#6f7b85'), '#556', 4);
  const d = (v % 0.5) / 0.01;
  g.save(); g.beginPath(); g.rect(borde, y + 24, 90, 80); g.clip();
  for (let k = Math.floor(d) - 7; k <= d + 8; k++) {
    const yy = ejeY + (k - d) * 7, n = ((k % 50) + 50) % 50;
    line(g, borde, yy, borde + (n % 5 === 0 ? 20 : 11), yy, '#111');
    if (n % 5 === 0) txt(g, String(n), borde + 26, yy, { s: 11, c: '#111', mono: 1 });
  }
  g.restore();
}
function multimetro(g, x, y, titulo, valor, unidad) {
  box(g, x + 3, y + 5, 190, 86, 'rgba(0,0,0,.18)', null, 12);
  box(g, x, y, 190, 86, grad(g, 0, y, 0, y + 86, '#f6c65a', '#d99a22'), '#7a5a14', 12);
  txt(g, titulo, x + 12, y + 13, { s: 12, c: '#2a1c00', w: 700 });
  box(g, x + 8, y + 23, 174, 56, '#2b3238', null, 7);
  box(g, x + 12, y + 27, 166, 48, grad(g, 0, y + 27, 0, y + 75, '#cfdcc6', '#b4c6ab'), null, 4);
  txt(g, valor, x + 140, y + 52, { s: 28, mono: 1, a: 'right', c: '#101c10', w: 700 });
  txt(g, unidad, x + 172, y + 60, { s: 13, a: 'right', c: '#101c10' });
}
function balanza(g, x, y, valor, titulo) {
  box(g, x + 3, y + 5, 190, 70, 'rgba(0,0,0,.16)', null, 9);
  box(g, x, y, 190, 70, grad(g, 0, y, 0, y + 70, '#eef2f5', '#b8c2ca'), '#667', 9);
  box(g, x + 24, y - 6, 142, 6, grad(g, 0, y - 6, 0, y, '#f4f6f8', '#8d99a3'), null, 2);
  txt(g, titulo, x + 10, y + 13, { s: 12, c: '#222', w: 600 });
  box(g, x + 12, y + 26, 166, 34, '#17231b', null, 4);
  txt(g, valor, x + 168, y + 44, { s: 22, mono: 1, a: 'right', c: '#a7f0b2', w: 700 });
}
function resistor(g, x, y, vert, nominal) {
  const COL = ['#111', '#7b3f00', '#d00000', '#f77f00', '#ffd60a', '#2b9348', '#0077b6', '#7b2cbf', '#8d99ae', '#fff'];
  const d = String(nominal), bandas = [COL[+d[0]], COL[+d[1]], COL[d.length - 2], '#c9a227'];
  g.save(); g.translate(x, y); if (vert) g.rotate(Math.PI / 2);
  box(g, -38, -13, 76, 26, '#e3c993', '#7a5a14', 11);
  bandas.forEach((c, i) => box(g, -27 + i * 13 + (i === 3 ? 8 : 0), -13, 7, 26, c));
  box(g, -38, -13, 76, 26, grad(g, 0, -13, 0, 13, 'rgba(255,255,255,.15)', 'rgba(255,255,255,.4)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.35)'), null, 11);
  g.restore();
}
/* puntos que recorren un conductor: rapidez proporcional a la corriente (solo ilustrativo) */
function corriente(g, t, pts, mA) {
  if (!(mA > 0.05)) return;
  const tramos = pts.slice(1).map((p, i) => [pts[i], p, Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])]);
  const total = tramos.reduce((a, q) => a + q[2], 0), vel = 18 + 110 * Math.min(1, mA / 25);
  for (let d = (t * vel) % 26; d < total; d += 26) {
    let r = d;
    for (const [a, bb, L] of tramos) { if (r <= L) { circ(g, a[0] + (bb[0] - a[0]) * r / L, a[1] + (bb[1] - a[1]) * r / L, 3, '#ffd23f', '#8a6500', 1); break; } r -= L; }
  }
}
const alambre = (g, pts) => {
  g.lineJoin = 'round'; g.lineCap = 'round';
  const p = () => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };
  g.strokeStyle = C.oscuro ? '#6b3a1f' : '#8a4b27'; g.lineWidth = 5; p(); g.strokeStyle = '#d98e58'; g.lineWidth = 2; p(); g.lineCap = 'butt';
};
function equipo(g, x, y, w, h, titulo) {
  sombra(g, x + w / 2, y + h + 4, w * 0.55);
  box(g, x, y, w, h, grad(g, 0, y, 0, y + h, '#5b6975', '#2f3942'), '#1c242b', 9);
  txt(g, titulo, x + w / 2, y + 14, { a: 'center', s: 11, c: '#e8eef3', w: 700 });
}
function perilla(g, x, y, r, frac) {
  bola(g, x, y, r, '#f2f5f7', '#9aa5ae', '#3f4a53');
  const a = (-0.75 + 1.5 * frac) * Math.PI - Math.PI / 2;
  line(g, x, y, x + (r - 3) * Math.cos(a), y + (r - 3) * Math.sin(a), '#c1121f', 3);
}

/* ---------- las 8 escenas ---------- */
const ESCENAS = {
simple(g, s, b, t) {
  const e = b.esferas[s.esfera], l = s.l / 100 + b.dl + s.ajuste;
  const px = 200, py = 40, escala = 215, th = angulo(s.osc, t), R = Math.max(e.D / 2000 * escala, 6);
  fondo(g, 515);
  soporte(g, 52, 14, 502); tubo(g, 52, py - 14, px - 40, 12); mordaza(g, 52, py - 8);
  box(g, px - 9, py - 14, 18, 14, '#39434c', null, 3);
  // transportador translúcido
  g.beginPath(); g.moveTo(px, py); g.arc(px, py, 128, Math.PI / 2 - 0.85, Math.PI / 2 + 0.85); g.closePath(); g.fillStyle = 'rgba(120,190,220,.16)'; g.fill(); g.strokeStyle = 'rgba(60,130,170,.6)'; g.lineWidth = 1; g.stroke();
  for (let a = -45; a <= 45; a += 5) { const r = a * Math.PI / 180, r0 = a % 15 ? 97 : 90; line(g, px + r0 * Math.sin(r), py + r0 * Math.cos(r), px + 104 * Math.sin(r), py + 104 * Math.cos(r), C.sub); if (a % 15 === 0) txt(g, Math.abs(a) + '°', px + 117 * Math.sin(r), py + 117 * Math.cos(r), { s: 11, a: 'center', c: C.sub }); }
  g.setLineDash([4, 6]); line(g, px, py, px, 500, C.sub, 0.8); g.setLineDash([]);
  const pos = (a) => [px + l * escala * Math.sin(a), py + l * escala * Math.cos(a)];
  if (s.osc) for (let i = 5; i > 0; i--) { const [x, y] = pos(angulo(s.osc, t - i * 0.035)); circ(g, x, y, R, `rgba(190,150,60,${0.09 * (6 - i) / 5})`); }
  const [x, y] = pos(th);
  sombra(g, x, 512, R * 1.6, 0.22);
  line(g, px, py, x, y, C.ink, 1.3);
  if (s.esfera === 'grande') bola(g, x, y, R, '#ffffff', '#9aa8b4', '#34404a'); else bola(g, x, y, R, '#fff3c4', '#d1a540', '#6d4c10');
  circ(g, px, py, 3.5, '#d9dee3', '#222', 1);
  lupa(g, 380, 30, 560, l * 1000, 'Cinta métrica: pivote → centro de la esfera');
  calibrador(g, 380, 130, 560, e.D, 'Diámetro de la esfera ' + s.esfera);
  balanza(g, 380, 256, e.m.toFixed(1) + ' g', 'Balanza: esfera');
  nota(g, s.osc ? 'Oscilando: cuente al pasar por el centro y use el cronómetro.' : 'Péndulo en reposo. Pulse «Soltar».', 390, 366);
},
fisico(g, s, b, t) {
  const d = E.AGUJEROS[+s.h], esc = 2.6, a = b.barra.largo * esc, an = b.barra.ancho * esc * 2.3;
  const px = 220, py = 270;
  fondo(g, 540);
  soporte(g, 70, 20, 522); tubo(g, 70, py - 7, px - 70, 14); mordaza(g, 70, py);
  g.save(); g.translate(px, py); g.rotate(-angulo(s.osc, t) * Math.sign(d || 1) + (s.neutro ? 0.35 : 0));
  const cy = d * esc; // el agujero A1 queda arriba: el centro de masa está d cm por debajo del pivote
  box(g, -an / 2 + 5, cy - a / 2 + 7, an, a, 'rgba(0,0,0,.13)', null, 3);
  box(g, -an / 2, cy - a / 2, an, a, grad(g, -an / 2, 0, an / 2, 0, ...LATON), '#5c420f', 3);
  E.AGUJEROS.forEach((hh) => { circ(g, 0, cy - hh * esc, 3.4, '#3a2a08'); circ(g, 0, cy - hh * esc + 0.8, 2.4, C.pared2); });
  line(g, -an / 2 - 8, cy, an / 2 + 8, cy, '#c1121f', 1.5); txt(g, 'CM', an / 2 + 11, cy, { s: 11, w: 700, c: '#c1121f' });
  bola(g, 0, 0, 6, '#fff', '#9aa8b4', '#2c353d');
  txt(g, 'A', -an / 2 - 10, cy - a / 2 + 8, { a: 'right', w: 700 }); txt(g, 'B', -an / 2 - 10, cy + a / 2 - 8, { a: 'right', w: 700 });
  g.restore();
  lupa(g, 400, 24, 540, Math.abs(d) * 10, 'Cinta: centro de masa → orificio de suspensión (L)');
  lupa(g, 400, 108, 540, b.barra.largo * 10, 'Cinta: largo de la barra');
  calibrador(g, 400, 192, 540, b.barra.ancho * 10, 'Ancho de la barra');
  calibrador(g, 400, 298, 540, b.barra.hueco, 'Diámetro de un orificio');
  balanza(g, 400, 412, b.barra.m.toFixed(1) + ' g', 'Balanza: barra');
  nota(g, s.neutro ? 'Suspendida del centro: no oscila, queda donde la deje.' : s.osc ? 'Oscilando.' : 'Pulse «Soltar».', 610, 447);
},
torsion(g, s, b, t, dt) {
  const T = b.torsion, m = T.mat[s.mat], K = E.constanteK(m.G, m.d, T.l / 100);
  const eq = s.modo === 'estatico' ? s.peso / 1000 * E.G_POPAYAN * (T.R / 100) / K : 0;
  s.phi += (eq - s.phi) * Math.min(1, dt * 3); // se asienta
  const ang = s.modo === 'estatico' ? s.phi : angulo(s.osc, t);
  const tonos = { aluminio: ACERO, hierro: ['#2c3238', '#9aa4ad', '#4d565e', '#1f2429'], cobre: COBRE }[s.mat];
  fondo(g, 505);
  soporte(g, 46, 22, 492); tubo(g, 46, 22, 264, 14); mordaza(g, 46, 29);
  mordaza(g, 175, 33); tubo(g, 172, 44, 6, 208, tonos);
  // generatriz: se vuelve hélice al torcer
  g.strokeStyle = C.signal; g.lineWidth = 1.5; g.beginPath();
  for (let i = 0; i <= 40; i++) { const x = 175 + 2.6 * Math.sin(ang * i / 40 * 3), y = 44 + 208 * i / 40; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  const cos = Math.cos(ang), sen = Math.sin(ang), medio = s.modo === 'estatico' ? 90 : 128, y = 258;
  sombra(g, 175, 496, 90);
  const ex = medio * cos, ez = medio * sen * 0.28; // barra vista algo desde arriba
  line(g, 175 - ex, y - ez, 175 + ex, y + ez, '#7a5718', 15); line(g, 175 - ex, y - ez - 3, 175 + ex, y + ez - 3, '#e8c66f', 6);
  if (s.modo === 'dinamico') [-1, 1].forEach((k) => {
    const x = 175 + k * s.x * 6.2 * cos, yy = y + k * s.x * 6.2 * sen * 0.28;
    box(g, x - 15, yy - 32, 30, 26, grad(g, x - 15, 0, x + 15, 0, ...ACERO), null, 3); ovalo(g, x, yy - 32, 15, 5, '#dfe6ec', '#55616b');
  });
  else {
    ovalo(g, 175, y, 90, 20, 'rgba(160,180,195,.28)', C.sub);
    if (s.peso) {
      circ(g, 296, 262, 11, grad(g, 285, 251, 307, 273, ...ACERO), '#333', 1);
      line(g, 175 + 90 * cos, y + 90 * sen * 0.22, 296, 251, C.ink, 1); line(g, 307, 262, 307, 340, C.ink, 1);
      const alto = 14 + s.peso / 5; box(g, 289, 340, 36, alto, grad(g, 289, 0, 325, 0, ...LATON), '#5c420f', 4); txt(g, s.peso + ' g', 307, 352 + alto, { a: 'center', s: 12, w: 700 });
    }
  }
  nota(g, 'Varilla de ' + s.mat, 120, 478);
  // transportador
  const cx = 480, cy = 190, R = 150;
  circ(g, cx + 4, cy + 6, R + 9, 'rgba(0,0,0,.14)');
  circ(g, cx, cy, R + 9, grad(g, cx - R, cy - R, cx + R, cy + R, '#f4f7f9', '#69757f'));
  circ(g, cx, cy, R, C.paper, C.ink, 1);
  for (let a = 0; a < 360; a += 2) {
    const r = (a - 90) * Math.PI / 180, L = a % 10 === 0 ? 14 : 7;
    line(g, cx + (R - L) * Math.cos(r), cy + (R - L) * Math.sin(r), cx + R * Math.cos(r), cy + R * Math.sin(r), C.ink);
    if (a % 30 === 0) txt(g, String(a), cx + (R - 27) * Math.cos(r), cy + (R - 27) * Math.sin(r), { s: 11, a: 'center' });
  }
  const p = ang + T.cero * Math.PI / 180 - Math.PI / 2;
  line(g, cx - 22 * Math.cos(p), cy - 22 * Math.sin(p), cx + (R - 4) * Math.cos(p), cy + (R - 4) * Math.sin(p), C.signal, 2.2);
  bola(g, cx, cy, 8, '#fff', '#9aa8b4', '#2c353d');
  nota(g, 'Vista superior: transportador (2° por división)', cx - 135, 364);
  micrometro(g, 614, 380, m.d, 'Diámetro');
  lupa(g, 660, 24, 280, T.l * 10, 'Longitud de la varilla');
  lupa(g, 660, 108, 280, T.R * 10, 'Radio del disco (eje → hilo)');
  if (s.modo === 'dinamico') lupa(g, 660, 192, 280, s.x * 10 + (b.dl * 500), 'Eje → centro de cada masa');
  balanza(g, 660, 288, T.m.toFixed(1) + ' g', 'Balanza: cada masa m');
},
cuerda(g, s, b, t) {
  const oscuro = s.luz === 'estrobo', x0 = 60, esc = 5, y = 170, Lm = s.L / 100 + b.polea, v = E.velocidad(s.masa, b.mu);
  fondo(g, 515);
  if (oscuro) box(g, 0, 0, W, 304, grad(g, 0, 0, 0, 304, '#05070c', '#131926'));
  const xv = x0 + s.L * esc, col = oscuro ? '#eaf3ff' : C.ink;
  box(g, 20, 240, 920, 16, grad(g, 0, 240, 0, 256, '#c99a62', '#7d5530'), null, 3);
  // polea, hilo y pesas ranuradas
  tubo(g, x0 - 4, y + 10, 8, 62);
  line(g, x0 - 11, y + 10, x0 - 11, 266, col, 1.2);
  circ(g, x0, y + 11, 11, grad(g, x0 - 11, y, x0 + 11, y + 22, ...ACERO), '#333', 1); circ(g, x0, y + 11, 2.5, '#222');
  const discos = Math.max(1, Math.round(s.masa / 50));
  for (let i = 0; i < discos; i++) box(g, x0 - 29, 266 + i * 3.4, 36, 3, grad(g, x0 - 29, 0, x0 + 7, 0, ...LATON));
  txt(g, s.masa + ' g', x0 + 16, 284, { c: oscuro ? '#fff' : C.ink, w: 700 });
  // vibrador
  const tiembla = 1.2 * Math.sin(t * 90);
  equipo(g, xv, y - 4, 44, 44, 'VIB'); box(g, xv - 4, y - 4 + tiembla, 8, 8, C.signal, null, 2); tubo(g, xv + 17, y + 40, 10, 200 - y);
  const pts = [];
  for (let i = 0; i <= 240; i++) {
    const xm = Lm * i / 240, o = E.onda(xm, Lm, s.f, v, 1.5); // 1,5 px de excitación
    pts.push([x0 + xm / Lm * s.L * esc, Math.min(o.amp, 60), o.fase]);
  }
  const camino = (fn) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], y + fn(p)) : g.moveTo(p[0], y + fn(p))); };
  const trazo = (fn, alfa) => {
    g.globalAlpha = alfa * 0.25; g.strokeStyle = oscuro ? '#7fb8ff' : '#c98a3a'; g.lineWidth = 6; camino(fn); g.stroke();
    g.globalAlpha = alfa; g.strokeStyle = col; g.lineWidth = 1.8; camino(fn); g.stroke(); g.globalAlpha = 1;
  };
  const st = oscuro ? E.estrobo(s.f, s.fs) : null;
  const ref = pts.reduce((m, p) => p[1] > m[1] ? p : m)[2] - 0.6; // el destello no cae justo en el cruce por cero
  if (st) {
    for (let j = 0; j < st.q; j++) { const ph = 2 * Math.PI * (st.df * t + j / st.q); trazo((p) => p[1] * Math.cos(ph + p[2] - ref), 1); }
  } else {
    g.globalAlpha = oscuro ? 0.13 : 0.17; g.fillStyle = oscuro ? '#9cc9ff' : '#b0742c'; camino((p) => -p[1]);
    for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0], y + pts[i][1]);
    g.fill(); g.globalAlpha = 1;
    trazo((p) => p[1], 0.65); trazo((p) => -p[1], 0.65);
  }
  for (let cm = 0; cm <= s.L; cm += 2) { const x = x0 + cm * esc; line(g, x, 220, x, cm % 10 ? 226 : 232, col); if (cm % 10 === 0) txt(g, String(cm), x, 212, { s: 11, a: 'center', c: col }); }
  const xc = x0 + Math.min(s.cursor, s.L) * esc;
  line(g, xc, 70, xc, 236, '#e5383b', 1);
  box(g, xc - 28, 52, 56, 18, '#e5383b', null, 9); txt(g, 'Cursor', xc, 61, { s: 11, a: 'center', c: '#fff', w: 700 });
  lupa(g, 60, 320, 460, Math.min(s.cursor, s.L) * 10, 'Posición del cursor (desde la polea)');
  multimetro(g, 540, 320, 'GENERADOR', s.f.toFixed(1), 'Hz');
  multimetro(g, 750, 320, 'ESTROBOSCOPIO', oscuro ? s.fs.toFixed(1) : '---', 'Hz');
  nota(g, `Longitud L = ${s.L} cm · masa colgante ${s.masa} g · cuerda: ${(b.mu * 1.5 * 1000).toFixed(2)} g la muestra de 1,500 m (balanza)`, 68, 448);
},
mediciones(g, s, b, t) {
  const R = b.R, vf = s.on === 'si' ? s.vf : 0;
  // fusible 400 mA: se evalúa antes de leer
  if (s.modo === 'mAp' && vf > 0 && !s.fusible && Math.abs(E.medirCircuito(s.topo, R, vf, 'mAp', s.punto).valor) > 400) s.fusible = true;
  let val = '----', und = s.modo === 'V' ? 'V' : 'mA';
  const n = ruido(s, t);
  if (s.modo === 'ohm') {
    und = 'Ω';
    val = s.on === 'si' ? 'Err' : s.punto === 'fuente' ? 'OL' : E.dmm(R[s.punto], b.dmm.o, n);
  } else if (s.fusible && s.modo !== 'V') val = '0.000';
  else {
    const m = E.medirCircuito(s.topo, R, vf, s.modo, s.punto);
    val = E.dmm(m.valor, s.modo === 'V' ? b.dmm.v : b.dmm.i, vf ? n : 0);
  }
  fondo(g, 505);
  box(g, 34, 40, 458, 334, grad(g, 34, 40, 492, 374, C.oscuro ? '#173b2e' : '#2f7d5c', C.oscuro ? '#0f2a21' : '#1f5c43'), '#0d2f22', 12);
  [[46, 52], [480, 52], [46, 362], [480, 362]].forEach(([x, y]) => bola(g, x, y, 6, '#fff', '#b9c3cb', '#47525b'));
  const pos = { serie: { R1: [250, 90, 0], R2: [420, 210, 1], R3: [250, 330, 0] }, paralelo: { R1: [220, 210, 1], R2: [330, 210, 1], R3: [440, 210, 1] }, mixto: { R1: [260, 90, 0], R2: [330, 210, 1], R3: [440, 210, 1] } }[s.topo];
  const I = {}; for (const k of ['R1', 'R2', 'R3']) I[k] = vf ? E.medirCircuito(s.topo, R, vf, 'V', k).valor / R[k] * 1000 : 0;
  // [recorrido, corriente que lleva]
  const redes = s.topo === 'serie' ? [[[[100, 180], [100, 90], [420, 90], [420, 330], [100, 330], [100, 240]], I.R1]]
    : s.topo === 'paralelo' ? [
      [[[100, 180], [100, 90], [220, 90]], I.R1 + I.R2 + I.R3], [[[220, 90], [330, 90]], I.R2 + I.R3], [[[330, 90], [440, 90], [440, 330], [330, 330]], I.R3],
      [[[220, 90], [220, 330]], I.R1], [[[330, 90], [330, 330]], I.R2], [[[330, 330], [220, 330]], I.R2 + I.R3], [[[220, 330], [100, 330], [100, 240]], I.R1 + I.R2 + I.R3]]
    : [[[[100, 180], [100, 90], [330, 90]], I.R1], [[[330, 90], [330, 330]], I.R2], [[[330, 90], [440, 90], [440, 330], [330, 330]], I.R3], [[[330, 330], [100, 330], [100, 240]], I.R1]];
  redes.forEach(([pts]) => alambre(g, pts));
  redes.forEach(([pts, mA]) => corriente(g, t, pts, mA));
  equipo(g, 58, 178, 84, 64, 'FUENTE'); bola(g, 100, 218, 12, s.on === 'si' ? '#d8ffd8' : '#ccc', s.on === 'si' ? '#2ecc71' : '#777', s.on === 'si' ? '#0b6b31' : '#333');
  txt(g, s.on === 'si' ? 'ON' : 'OFF', 100, 236, { a: 'center', w: 700, s: 10, c: '#fff' });
  txt(g, '+', 112, 170, { c: '#ff8a80', w: 700, s: 16 }); txt(g, '−', 112, 252, { c: '#fff', w: 700, s: 16 });
  Object.entries(pos).forEach(([k, [x, y, vert]]) => {
    resistor(g, x, y, vert, { R1: 1000, R2: 2000, R3: 3000 }[k]);
    txt(g, k, vert ? x - 27 : x, vert ? y : y - 28, { a: 'center', w: 700, c: '#fff' });
    if (s.punto === k) { g.setLineDash([5, 4]); g.lineDashOffset = -t * 14; box(g, x - (vert ? 18 : 46), y - (vert ? 46 : 18), vert ? 36 : 92, vert ? 92 : 36, null, '#ffd23f', 6); g.setLineDash([]); g.lineDashOffset = 0; }
  });
  // puntas del multímetro sobre el montaje
  let a, c;
  if (s.punto === 'fuente') { a = [100, 160]; c = [100, 262]; } else { const [x, y, vert] = pos[s.punto]; a = vert ? [x, y - 46] : [x - 46, y]; c = vert ? [x, y + 46] : [x + 46, y]; }
  if (s.modo === 'mA') c = s.punto === 'fuente' ? [100, 132] : (a[0] === pos[s.punto][0] ? [a[0], a[1] - 26] : [a[0] - 26, a[1]]);
  if (s.modo === 'mA') { circ(g, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 8, C.oscuro ? '#12332a' : '#276a4e'); } // la rama se abre aquí
  multimetro(g, 560, 80, { V: 'DCV', mA: 'DCmA (serie)', mAp: 'DCmA (paralelo)', ohm: 'Ω' }[s.modo], val, und);
  cable(g, 612, 166, a[0], a[1], '#d62828', 10); cable(g, 700, 166, c[0], c[1], '#222', 45);
  circ(g, 612, 166, 5, '#d62828'); circ(g, 700, 166, 5, '#222');
  multimetro(g, 760, 80, 'FUENTE (display)', vf.toFixed(1), 'V');
  if (s.fusible) nota(g, '⚠ Fusible quemado: amperímetro en paralelo. Cámbielo.', 566, 200, C.signal);
  else if (s.modo === 'ohm' && s.on === 'si') nota(g, '⚠ Nunca mida resistencia con el circuito energizado.', 566, 200, C.signal);
  nota(g, 'El recuadro punteado indica dónde están las puntas. Los puntos amarillos muestran la corriente.', 42, 400);
},
ohm(g, s, b, t) {
  const Rx = Math.max(0.4, b.R.pot * s.giro / 100), dentro = s.conex === 'dentro', cerrado = s.s1 === 'cerrado';
  const r = E.ohm(s.vf, b.R.Rp, Rx, dentro && cerrado), n = ruido(s, t);
  fondo(g, 505);
  const malla = [[100, 200], [100, 90], [400, 90], [400, 160]], vuelta = [[400, 300], [400, 380], [300, 380]], fin = [[200, 380], [100, 380], [100, 260]];
  [malla, vuelta, fin].forEach((p) => alambre(g, p));
  if (r.I) [malla, [[400, 160], [400, 300]], vuelta, [[300, 380], [200, 380]], fin].forEach((p) => corriente(g, t, p, r.I * 1000));
  // interruptor de cuchilla
  line(g, 200, 380, cerrado ? 300 : 283, cerrado ? 380 : 336, '#b87333', 7); line(g, 200, 378, cerrado ? 300 : 283, cerrado ? 378 : 334, '#f0c08a', 2);
  bola(g, 200, 380, 8, '#fff', '#b9c3cb', '#47525b'); bola(g, 300, 380, 8, '#fff', '#b9c3cb', '#47525b'); txt(g, 'S1', 250, 406, { a: 'center', w: 700 });
  equipo(g, 56, 198, 88, 64, 'FUENTE DC'); txt(g, '0–15 V', 100, 228, { a: 'center', c: '#fff', s: 11 }); perilla(g, 100, 247, 11, s.vf / 15);
  resistor(g, 220, 90, 0, 100); txt(g, '100 Ω · 1 W', 220, 62, { a: 'center', w: 600 });
  bola(g, 325, 90, 16, '#fff', '#cdd6dd', '#5a666f'); txt(g, 'mA', 325, 91, { a: 'center', w: 800, s: 12, c: '#16232d' });
  const px = dentro ? 400 : 500;
  const cuerpo = (x) => {
    box(g, x - 18, 160, 36, 140, grad(g, x - 18, 0, x + 18, 0, '#3d464e', '#7c8791', '#2b333a'), '#1d252b', 8);
    for (let yy = 168; yy < 294; yy += 5) line(g, x - 12, yy, x + 12, yy + 2, 'rgba(240,200,140,.75)', 2);
    circ(g, x, 160, 5, '#e6c15a', '#333', 1); circ(g, x, 300, 5, '#e6c15a', '#333', 1);
  };
  if (dentro) cuerpo(400); else { g.setLineDash([6, 6]); box(g, 384, 160, 32, 140, null, C.sub); g.setLineDash([]); cuerpo(500); txt(g, 'X', 526, 165, { w: 700 }); txt(g, 'Y', 526, 295, { w: 700 }); }
  txt(g, 'A', 420, 150, { w: 700 }); txt(g, 'B', 420, 283, { w: 700 });
  const yc = 300 - 140 * s.giro / 100; // cursor
  line(g, px - 46, yc, px - 20, yc, C.signal, 3); g.fillStyle = C.signal; g.beginPath(); g.moveTo(px - 16, yc); g.lineTo(px - 27, yc - 7); g.lineTo(px - 27, yc + 7); g.fill();
  perilla(g, px - 62, yc, 15, s.giro / 100);
  txt(g, 'Pot. 5 kΩ', px - 30, 135, { a: 'center', w: 600 });
  if (dentro) { cable(g, 580, 205, 400, 160, '#d62828', 20); cable(g, 580, 250, 400, 300, '#222', 40); }
  else { cable(g, 580, 95, 500, 160, '#d62828', 20); cable(g, 580, 140, 500, 300, '#222', 40); }
  multimetro(g, 580, 70, 'ÓHMETRO X–Y', dentro ? '----' : E.dmm(Rx / 1000, b.dmm.o, n), 'kΩ');
  multimetro(g, 580, 180, 'VOLTÍMETRO V_AB', dentro ? E.dmm(r.VAB, b.dmm.v, r.I ? n : 0) : '0.000', 'V');
  multimetro(g, 580, 290, 'AMPERÍMETRO', E.dmm(r.I * 1000, b.dmm.i, r.I ? n : 0), 'mA');
  multimetro(g, 760, 180, 'FUENTE (display)', s.vf.toFixed(1), 'V');
  nota(g, 'Mida R_XY siempre con el potenciómetro desconectado. Use − + para el ajuste fino.', 62, 470);
},
imanes(g, s, b, t, dt) {
  const I = b.iman, norte = I.azimutN * Math.PI / 180;
  const brujula = (x, y, r, ang) => {
    circ(g, x + 4, y + 6, r + 10, 'rgba(0,0,0,.15)');
    circ(g, x, y, r + 10, grad(g, x - r, y - r, x + r, y + r, ...LATON), '#5c420f', 1);
    circ(g, x, y, r, '#fbf8ee', '#5c420f', 1);
    for (let a = 0; a < 360; a += 15) { const q = a * Math.PI / 180, L = a % 90 ? 7 : 13; line(g, x + (r - L) * Math.sin(q), y - (r - L) * Math.cos(q), x + r * Math.sin(q), y - r * Math.cos(q), '#555'); }
    g.save(); g.translate(x, y); g.rotate(ang);
    for (const [signo, col] of [[-1, '#d62828'], [1, '#6c7a89']]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, signo * (r - 12)); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); }
    g.restore(); bola(g, x, y, 6, '#fff', '#c69a3c', '#5c420f');
    ovalo(g, x - r * 0.3, y - r * 0.45, r * 0.45, r * 0.22, 'rgba(255,255,255,.35)');
  };
  const ferrita = ['#23272d', '#6d747d', '#343a42', '#16191d'];
  fondo(g, 480);
  if (s.ens === 'colgar') {
    const dest = s.iman === '1' ? (I.caraN === 'A' ? norte : norte + Math.PI) : s.iman === '2' ? (I.caraN2 === 'A' ? norte : norte + Math.PI) : (I.barraN === 'rojo' ? norte : norte + Math.PI);
    s.w += (-4 * Math.sin(s.th - dest) - 0.5 * s.w) * dt; s.th += s.w * dt;
    brujula(200, 220, 100, norte); nota(g, 'Brújula (aguja roja = norte)', 112, 355);
    nota(g, 'Imán colgado, visto desde arriba', 502, 70);
    circ(g, 600, 220, 118, 'rgba(120,140,160,.10)', C.line, 1);
    g.save(); g.translate(600, 220); g.rotate(s.th);
    if (s.iman === 'barra') {
      box(g, -9, -73, 28, 160, 'rgba(0,0,0,.15)', null, 4);
      box(g, -14, -80, 28, 80, grad(g, -14, 0, 14, 0, '#8d1010', '#ff6b6b', '#a41414'), '#400', 3); box(g, -14, 0, 28, 80, grad(g, -14, 0, 14, 0, '#0b3a9e', '#6f9bff', '#0d3fa8'), '#013', 3);
    } else {
      box(g, -45, -13, 90, 26, grad(g, 0, -13, 0, 13, ...ferrita), '#111', 5);
      txt(g, 'A', 0, -26, { a: 'center', w: 800 }); txt(g, 'B', 0, 28, { a: 'center', w: 800 });
    }
    g.restore();
    bola(g, 600, 220, 5, '#fff', '#b9c3cb', '#47525b');
    if (s.iman !== 'barra') nota(g, 'Anillo ' + s.iman, 573, 356);
  } else if (s.ens === 'acercar') {
    const n1 = I.caraN, n2 = I.caraN2;
    const fuerza = s.cara === 'no' ? 0 : ((s.cara1 === n1) === (s.cara === n2) ? 1 : -1); // iguales repelen
    s.sw += (fuerza * 60 - s.sw) * Math.min(1, dt * 2);
    soporte(g, 130, 10, 466); tubo(g, 130, 10, 200, 12); mordaza(g, 130, 16);
    const anilloLado = (x) => {
      box(g, x - 11, 250, 22, 100, grad(g, x - 11, 0, x + 11, 0, ...ferrita), null, 9);
      ovalo(g, x, 300, 5, 22, C.pared2, '#111');
    };
    line(g, 300, 20, 300 - s.sw, 252, C.ink, 1.2); sombra(g, 300 - s.sw, 472, 34);
    anilloLado(300 - s.sw); txt(g, s.cara1, 322 - s.sw, 300, { w: 800 });
    nota(g, 'Anillo 1 colgado', 245, 395);
    if (s.cara !== 'no') {
      anilloLado(450); txt(g, s.cara, 428, 300, { a: 'right', w: 800 });
      box(g, 461, 285, 90, 30, grad(g, 0, 285, 0, 315, '#f1c9a5', '#c98f66'), null, 14); // mano
      nota(g, 'Anillo 2 en la mano (≈10 cm)', 432, 395);
    }
  } else if (s.ens === 'brujula') {
    const q = s.pos * Math.PI / 180, bx = 480, by = 260, r = 170;
    const esN = s.iman === '1' ? s.extremo === I.caraN : s.iman === '2' ? s.extremo === I.caraN2 : (s.extremo === 'A') === (I.barraN === 'rojo');
    const sg = esN ? -1 : 1, ex = Math.sin(norte) * 0.3 + sg * Math.sin(q), ey = Math.cos(norte) * 0.3 + sg * Math.cos(q);
    g.setLineDash([5, 7]); circ(g, bx, by, r, null, C.line, 1.5); g.setLineDash([]);
    brujula(bx, by, 100, Math.atan2(ex, ey));
    const ix = bx + r * Math.sin(q), iy = by - r * Math.cos(q);
    if (s.iman === 'barra') bola(g, ix, iy, 25, s.extremo === 'A' ? '#ffc2c2' : '#c9dbff', s.extremo === 'A' ? '#d62828' : '#2667ff', s.extremo === 'A' ? '#6d0b0b' : '#0a2a7a');
    else { bola(g, ix, iy, 25, '#aab2bb', '#4a515a', '#15181c'); circ(g, ix, iy, 10, '#e9edf0'); txt(g, s.extremo, ix, iy, { a: 'center', w: 800, c: '#111' }); }
    nota(g, 'Imán: ' + (s.iman === 'barra' ? 'barra' : 'anillo ' + s.iman), 40, 36);
  } else {
    if (s.nAnt !== s.n) { s.nAnt = s.n; s.pega = azar(0.8); s.v = 0; } // fricción con el vástago
    const masa = I.m + I.arandelas.slice(0, s.n).reduce((a, x) => a + x, 0);
    const meta = E.separacion(masa, I.C) + s.pega;
    s.v += (-90 * (s.d - meta) - 7 * s.v) * dt; s.d += s.v * dt;
    const esc = 6, base = 440, h = I.esp * esc * 0.6, yb = base - h, yt = yb - s.d * esc;
    sombra(g, 222, 476, 100);
    box(g, 130, base, 190, 22, grad(g, 0, base, 0, base + 22, '#c99a62', '#6f4a28'), null, 5);
    tubo(g, 216, 40, 12, base - 40);
    // cilindro con agujero por donde pasa el vástago
    const anillo = (cx, y, rx, alto, tonos, borde) => {
      box(g, cx - rx, y, 2 * rx, alto, grad(g, cx - rx, 0, cx + rx, 0, ...tonos));
      ovalo(g, cx, y + alto, rx, rx * 0.16, grad(g, cx - rx, 0, cx + rx, 0, ...tonos)); ovalo(g, cx, y, rx, rx * 0.16, tonos[2], borde);
      ovalo(g, cx, y, 10, 3, '#0d0f12'); tubo(g, 216, y - 9, 12, 9);
    };
    anillo(222, yb, 62, h - 8, ferrita, '#777');
    anillo(222, yt - h, 62, h - 8, ferrita, '#777');
    for (let i = 0; i < s.n; i++) anillo(222, yt - h - 9 * (i + 1), 47, 5, LATON, '#5c420f');
    tubo(g, 216, 40, 12, Math.max(0, yt - h - 9 * s.n - 40 - 8));
    g.setLineDash([3, 4]); line(g, 284, yt, 340, yt, C.signal); line(g, 284, yb, 340, yb, C.signal); g.setLineDash([]);
    line(g, 332, yt, 332, yb, C.signal, 1.5); txt(g, 'd', 340, (yt + yb) / 2, { w: 800, c: C.signal });
    lupa(g, 400, 80, 520, s.d, 'Regla: separación entre las caras (cero en la cara del imán inferior)');
    const p = +s.pesar;
    balanza(g, 400, 206, (p === 0 ? I.m : I.arandelas[p - 1]).toFixed(2) + ' g', p === 0 ? 'Balanza: imán superior' : `Balanza: arandela ${p}`);
    nota(g, 'La fricción con el vástago puede trabar el imán: dé un golpecito antes de leer.', 408, 320);
  }
},
trafo(g, s, b, t) {
  const V1 = s.on === 'si' ? s.vf * 1.013 : 0, fijo = s.nuc === 'u' || s.nuc === 'cerrado';
  const V2 = E.vSecundario(V1, +s.N1, +s.N2, s.nuc, s.d, b.k), n = V1 ? ruido(s, t) : 0;
  const sep = fijo ? 110 : s.d * 40, y = 200, x1 = 300, x2 = x1 + 130 + sep;
  fondo(g, 515);
  const hierro = (x, yy, w, h) => {
    box(g, x, yy, w, h, grad(g, x, yy, x + w, yy + h, '#8d949b', '#5b6167', '#747b82'), '#33383d', 2);
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1; g.beginPath(); // láminas
    if (w >= h) for (let k = yy + 5; k < yy + h; k += 5) { g.moveTo(x, k); g.lineTo(x + w, k); } else for (let k = x + 5; k < x + w; k += 5) { g.moveTo(k, yy); g.lineTo(k, yy + h); }
    g.stroke();
  };
  if (s.nuc === 'recto') hierro(x1 - 40, y + 45, x2 - x1 + 210, 40);
  if (s.nuc === 'u' || s.nuc === 'cerrado') { hierro(x1 + 45, y + 45, 40, 170); hierro(x2 + 45, y + 45, 40, 170); hierro(x1 + 45, y + 180, x2 - x1 + 40, 40); }
  if (s.nuc === 'cerrado') { hierro(x1 + 45, y - 90, 40, 140); hierro(x2 + 45, y - 90, 40, 140); hierro(x1 + 45, y - 90, x2 - x1 + 40, 40); }
  [[x1, s.N1, 'Primario'], [x2, s.N2, 'Secundario']].forEach(([x, N, nom]) => {
    box(g, x - 8, y - 6, 12, 142, '#1f262c', null, 3); box(g, x + 126, y - 6, 12, 142, '#1f262c', null, 3); // carrete
    box(g, x, y, 130, 130, grad(g, 0, y, 0, y + 130, ...COBRE), '#4d250f', 4);
    g.strokeStyle = 'rgba(60,20,0,.45)'; g.lineWidth = 1; g.beginPath();
    for (let i = 4; i < 130; i += Math.max(3, 2400 / +N)) { g.moveTo(x + i, y + 1); g.lineTo(x + i, y + 129); }
    g.stroke();
    box(g, x + 14, y + 44, 102, 44, C.paper, C.ink, 6); txt(g, nom, x + 65, y + 57, { a: 'center', s: 12 }); txt(g, N + ' vueltas', x + 65, y + 75, { a: 'center', w: 700 });
  });
  // flujo magnético (ilustrativo): más líneas llegan al secundario cuanto mejor es el acoplamiento
  if (V1 > 0.1) {
    const k = Math.min(1, V2 / V1 * +s.N1 / +s.N2);
    g.setLineDash([10, 9]); g.lineDashOffset = -t * 45; g.strokeStyle = '#37b6ff'; g.lineWidth = 2.5; g.globalAlpha = Math.min(1, V1 / 9);
    const camino = (pts, alfa) => { g.globalAlpha = alfa; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
    const a = Math.min(1, V1 / 9), ya = y + 65, xa = x1 + 65, xb = x2 + 65;
    if (s.nuc === 'cerrado') camino([[xa, y - 70], [xb, y - 70], [xb, y + 200], [xa, y + 200], [xa, y - 70]], a);
    else if (s.nuc === 'u') camino([[xa, y + 20], [xa, y + 200], [xb, y + 200], [xb, y + 20]], a);
    else for (const [alto, f] of [[95, 1], [140, 0.55]]) { // lazos por el aire
      g.globalAlpha = a * Math.max(0.12, k * f); g.beginPath(); g.moveTo(xa, ya); g.bezierCurveTo(xa, ya - alto, xb, ya - alto, xb, ya); g.bezierCurveTo(xb, ya + alto, xa, ya + alto, xa, ya); g.stroke();
    }
    g.setLineDash([]); g.lineDashOffset = 0; g.globalAlpha = 1;
  }
  if (!fijo) lupa(g, 350, 440, 300, s.d * 10 + 0.3 * Math.sin(b.n), 'Regla: separación entre bobinas');
  equipo(g, 30, 408, 170, 100, 'VARIAC 60 Hz'); perilla(g, 78, 466, 27, s.vf / 12);
  txt(g, s.on === 'si' ? 'ON' : 'OFF', 152, 466, { a: 'center', w: 800, s: 22, c: s.on === 'si' ? '#7dffa0' : '#c9d1d8' });
  cable(g, 115, 116, x1, y + 20, '#d62828', 40); cable(g, 835, 116, x2 + 130, y + 20, '#d62828', 40); cable(g, 200, 436, x1, y + 110, '#222', 20);
  multimetro(g, 30, 30, 'V1 (ACV)', E.dmm(V1, b.dmm.v, n), 'V');
  multimetro(g, 740, 30, 'V2 (ACV)', E.dmm(V2, -b.dmm.v, n), 'V');
},
};
