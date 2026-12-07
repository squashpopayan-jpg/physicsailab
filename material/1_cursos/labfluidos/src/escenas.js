/* Dibujo de los montajes (canvas lógico 960×540). Sin shadowBlur ni filtros: solo gradientes, para que vaya fluido.
   El fondo (pared y mesa) se dibuja una vez y se reutiliza. Los instrumentos se dibujan con la escala que se lee. */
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

/* ---------- instrumentos de este laboratorio ---------- */
const multiplo = (v, m) => Math.abs(v / m - Math.round(v / m)) < 1e-6;
const coma = (v) => String(+v.toFixed(6)).replace('.', ',');
const MERCURIO = ['#30363c', '#d4dbe1', '#4f565d'];
/* escala horizontal ampliada: puntero (regla, dinamómetro) o columna (termómetro) */
function escala(g, x, y, w, v, o) {
  const h = 74, px = w / o.span, ini = v - o.span / 2;
  tarjeta(g, x, y, w, h, o.titulo);
  if (o.unidad) txt(g, o.unidad, x + w - 10, y + 12, { s: 12, c: C.sub, a: 'right' });
  g.save(); g.beginPath(); g.rect(x + 2, y + 22, w - 4, h - 24); g.clip();
  if (o.columna) {
    box(g, x, y + 22, w, 52, grad(g, 0, y + 22, 0, y + 74, '#f8fbfd', '#dfe8ee'));
    box(g, x - 10, y + 26, w + 20, 11, grad(g, 0, y + 26, 0, y + 37, 'rgba(185,205,218,.9)', '#ffffff', 'rgba(160,182,198,.9)'), null, 5);
    box(g, x - 10, y + 28, (v - ini) * px + 10, 7, grad(g, 0, y + 28, 0, y + 35, ...o.columna), null, 3.5);
  } else box(g, x, y + 34, w, 40, grad(g, 0, y + 34, 0, y + 74, ...(o.fondo || ['#ffe27a', '#f4cf47', '#d9ae2b'])));
  const y0 = o.columna ? y + 40 : y + 34;
  const marcas = [];
  g.beginPath();
  for (let k = Math.ceil(ini / o.menor - 1e-9); k * o.menor <= ini + o.span; k++) {
    const val = k * o.menor, xx = x + (val - ini) * px, mayor = multiplo(val, o.mayor);
    g.moveTo(xx, y0); g.lineTo(xx, y0 + (mayor ? 16 : o.medio && multiplo(val, o.medio) ? 12 : 7));
    if (mayor) marcas.push([val, xx]);
  }
  g.strokeStyle = '#222'; g.lineWidth = 1; g.stroke();
  for (const [val, xx] of marcas) txt(g, o.fmt ? o.fmt(val) : coma(val), xx, y0 + 25, { s: 12, a: 'center', c: '#222', mono: 1, w: 700 });
  if (!o.columna) { const xm = x + w / 2; line(g, xm, y + 25, xm, y + 52, '#c1121f', 2); g.fillStyle = '#c1121f'; g.beginPath(); g.moveTo(xm - 5, y + 22); g.lineTo(xm + 5, y + 22); g.lineTo(xm, y + 31); g.fill(); }
  box(g, x, y + 22, w, 6, 'rgba(255,255,255,.3)');
  g.restore();
}
const termometro = (g, x, y, w, T, titulo) => escala(g, x, y, w, T, { titulo, unidad: '°C', span: 16, menor: 1, mayor: 5, columna: MERCURIO });

/* escala vertical ampliada con el nivel del líquido en el centro: probeta (crece hacia arriba) o densímetro (crece hacia abajo) */
function escalaV(g, x, y, w, h, v, o) {
  tarjeta(g, x, y, w, h, o.titulo);
  const top = y + 24, alto = h - 28, px = alto / o.span, sg = o.abajo ? 1 : -1, yl = top + alto / 2;
  const Y = (val) => yl + sg * (val - v) * px;
  g.save(); g.beginPath(); g.rect(x + 2, top, w - 4, alto); g.clip();
  box(g, x, top, w, alto, grad(g, x, 0, x + w, 0, '#d6e4ec', '#ffffff', '#cddde7'));
  const cu = o.menisco ?? 14, liq = o.liquido || ['rgba(120,190,235,.55)', 'rgba(60,130,200,.6)'];
  const sup = (x0, x1, sube) => { g.moveTo(x0, yl - (sube[0] ? cu : 0)); g.quadraticCurveTo(x0 + (x1 - x0) * 0.25, yl, (x0 + x1) / 2, yl); g.quadraticCurveTo(x0 + (x1 - x0) * 0.75, yl, x1, yl - (sube[1] ? cu : 0)); };
  g.beginPath();
  if (o.vastago) { const a = x + w * 0.36, c = x + w * 0.64; sup(x, a, [1, 1]); g.lineTo(a, top + alto); g.lineTo(x, top + alto); g.closePath(); sup(c, x + w, [1, 1]); g.lineTo(x + w, top + alto); g.lineTo(c, top + alto); g.closePath(); }
  else { sup(x, x + w, [1, 1]); g.lineTo(x + w, top + alto); g.lineTo(x, top + alto); g.closePath(); }
  g.fillStyle = grad(g, 0, yl - cu, 0, top + alto, ...liq); g.fill();
  g.strokeStyle = 'rgba(20,60,100,.55)'; g.lineWidth = 1.5; g.stroke();
  const xt = o.vastago ? x + w * 0.38 : x + 14;
  if (o.vastago) box(g, x + w * 0.36, top, w * 0.28, alto, 'rgba(255,253,240,.88)', '#9aa');
  const ini = v - o.span / 2 - o.menor;
  const marcas = [];
  g.beginPath();
  for (let k = Math.ceil(ini / o.menor - 1e-9); k * o.menor <= v + o.span / 2 + o.menor; k++) {
    const val = k * o.menor, yy = Y(val), mayor = multiplo(val, o.mayor);
    g.moveTo(xt, yy); g.lineTo(xt + (mayor ? 34 : o.medio && multiplo(val, o.medio) ? 24 : 15), yy);
    if (mayor) marcas.push([val, yy]);
  }
  g.strokeStyle = '#222'; g.lineWidth = 1.2; g.stroke();
  for (const [val, yy] of marcas) txt(g, o.fmt ? o.fmt(val) : coma(val), xt + 40, yy, { s: 13, c: '#222', mono: 1, w: 700 });
  box(g, x + 6, top, 8, alto, 'rgba(255,255,255,.45)');
  g.restore();
}

/* comparador de carátula: 0,01 mm por división, 1 mm por vuelta; el cuentavueltas marca los milímetros */
function comparador(g, cx, cy, R, mm, mini) {
  circ(g, cx + 4, cy + 6, R + 12, 'rgba(0,0,0,.16)');
  if (!mini) { tubo(g, cx - 7, cy + R + 4, 14, 34); tubo(g, cx - 3, cy + R + 34, 6, 18, LATON); }
  circ(g, cx, cy, R + 12, grad(g, cx - R, cy - R, cx + R, cy + R, '#f4f7f9', '#7d8993', '#dfe5ea'), '#4d5862', 1);
  circ(g, cx, cy, R, '#fdfdfb', '#333', 1);
  g.beginPath();
  for (let i = 0; i < 100; i += mini ? 5 : 1) {
    const a = -Math.PI / 2 + i / 50 * Math.PI, L = (i % 10 === 0 ? 14 : i % 5 === 0 ? 10 : 6) * (mini ? 0.5 : 1);
    g.moveTo(cx + (R - L) * Math.cos(a), cy + (R - L) * Math.sin(a)); g.lineTo(cx + (R - 2) * Math.cos(a), cy + (R - 2) * Math.sin(a));
  }
  g.strokeStyle = '#111'; g.lineWidth = 1.2; g.stroke();
  if (!mini) for (let i = 0; i < 100; i += 10) { const a = -Math.PI / 2 + i / 50 * Math.PI; txt(g, String(i), cx + (R - 26) * Math.cos(a), cy + (R - 26) * Math.sin(a), { s: 12, a: 'center', c: '#111', w: 700 }); }
  if (!mini) txt(g, '0,01 mm', cx, cy - R * 0.38, { s: 11, a: 'center', c: '#555' });
  const vuelta = Math.floor(mm), frac = mm - vuelta, rc = R * 0.24, yc = cy + R * 0.42;
  circ(g, cx, yc, rc, '#f1f1ec', '#555', 1);
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI; line(g, cx + (rc - 5) * Math.cos(a), yc + (rc - 5) * Math.sin(a), cx + rc * Math.cos(a), yc + rc * Math.sin(a), '#333'); }
  txt(g, 'mm', cx, yc + rc * 0.45, { s: 9, a: 'center', c: '#555' });
  const ac = -Math.PI / 2 + (mm / 10) * 2 * Math.PI;
  line(g, cx, yc, cx + (rc - 4) * Math.cos(ac), yc + (rc - 4) * Math.sin(ac), '#222', 2);
  const a = -Math.PI / 2 + frac * 2 * Math.PI;
  line(g, cx - 18 * Math.cos(a), cy - 18 * Math.sin(a), cx + (R - 8) * Math.cos(a), cy + (R - 8) * Math.sin(a), '#c1121f', 2.5);
  bola(g, cx, cy, 6, '#fff', '#b9c3cb', '#47525b');
  ovalo(g, cx - R * 0.35, cy - R * 0.5, R * 0.45, R * 0.18, 'rgba(255,255,255,.35)');
}
function reloj(g, x, y, seg, vel, titulo) {
  const m = Math.floor(seg / 60), q = Math.floor(seg % 60);
  box(g, x + 3, y + 5, 210, 72, 'rgba(0,0,0,.18)', null, 10);
  box(g, x, y, 210, 72, grad(g, 0, y, 0, y + 72, '#39434c', '#1d242b'), '#111', 10);
  txt(g, titulo, x + 12, y + 13, { s: 11, c: '#cfd8df', w: 700 });
  box(g, x + 10, y + 24, 190, 40, '#17231b', null, 5);
  txt(g, `${String(m).padStart(2, '0')}:${String(q).padStart(2, '0')}`, x + 150, y + 45, { s: 28, mono: 1, a: 'right', c: '#a7f0b2', w: 700 });
  txt(g, +vel > 1 ? '×' + vel : '', x + 192, y + 45, { s: 13, a: 'right', c: '#ffd166', w: 700 });
}
/* vaso de precipitado: nivel 0–1 desde el fondo */
function vaso(g, x, y, w, h, nivel, liq) {
  sombra(g, x + w / 2, y + h + 2, w * 0.6, 0.15);
  const yl = y + h - 3 - (h - 6) * nivel;
  if (nivel > 0) { box(g, x + 3, yl, w - 6, y + h - 3 - yl, grad(g, x, 0, x + w, 0, ...liq), null, 3); line(g, x + 3, yl, x + w - 3, yl, 'rgba(255,255,255,.75)', 1.5); }
  box(g, x, y, w, h, 'rgba(210,230,240,.16)', null, 4);
  g.strokeStyle = 'rgba(110,140,160,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 6, y - 4); g.lineTo(x, y + 2); g.lineTo(x, y + h - 4); g.quadraticCurveTo(x, y + h, x + 4, y + h); g.lineTo(x + w - 4, y + h); g.quadraticCurveTo(x + w, y + h, x + w, y + h - 4); g.lineTo(x + w, y); g.stroke();
  for (let i = 1; i < 5; i++) line(g, x + 8, y + h - i * h / 5.4, x + 22, y + h - i * h / 5.4, 'rgba(255,255,255,.85)', 1.5);
  box(g, x + 6, y + 6, 7, h - 14, 'rgba(255,255,255,.35)', null, 3);
}
const LIQ = { agua: ['rgba(120,190,235,.55)', 'rgba(60,140,210,.62)'], etanol: ['rgba(225,240,250,.5)', 'rgba(185,212,232,.6)'], 'aceite vegetal': ['rgba(240,205,60,.7)', 'rgba(205,150,20,.75)'], ACPM: ['rgba(220,160,70,.68)', 'rgba(160,95,25,.76)'], salmuera: ['rgba(205,222,232,.62)', 'rgba(150,182,202,.7)'], glicerina: ['rgba(232,240,246,.6)', 'rgba(195,208,220,.68)'], 'aceite de ricino': ['rgba(246,228,150,.62)', 'rgba(222,190,90,.7)'] };
const TONOS = { aluminio: ['#8d99a3', '#f3f6f8', '#b7c1c9', '#6f7b85'], latón: LATON, cobre: COBRE, hierro: ['#2f353b', '#8f989f', '#4b535a', '#22272c'], PVC: ['#9aa3aa', '#f4f6f7', '#d3d9dd', '#8a939a'], acrílico: ['rgba(120,170,200,.6)', 'rgba(240,250,255,.85)', 'rgba(160,200,225,.65)', 'rgba(100,150,180,.6)'] };
const altoSol = (so) => so.forma === 'cilindro' ? so.dim[1] : so.forma === 'prisma' ? so.dim[2] : so.dim[0];
/* sólido con la cara superior en yTop, centrado en cx; esc en px/mm */
function solido(g, so, cx, yTop, esc) {
  const t = TONOS[so.mat];
  if (so.forma === 'esfera') { const r = so.dim[0] * esc / 2; bola(g, cx, yTop + r, r, t[1], t[2], t[3]); return; }
  if (so.forma === 'cilindro') {
    const w = so.dim[0] * esc, h = so.dim[1] * esc, ry = w * 0.16;
    ovalo(g, cx, yTop + h, w / 2, ry, t[3]);
    box(g, cx - w / 2, yTop, w, h, grad(g, cx - w / 2, 0, cx + w / 2, 0, ...t));
    ovalo(g, cx, yTop, w / 2, ry, grad(g, cx - w / 2, yTop - ry, cx + w / 2, yTop + ry, t[1], t[2]), t[3]);
    return;
  }
  const a = so.dim[0] * esc, h = so.dim[2] * esc, p = so.dim[1] * esc * 0.32;
  box(g, cx - a / 2, yTop, a, h, grad(g, cx - a / 2, 0, cx + a / 2, 0, t[0], t[1], t[2]));
  g.fillStyle = grad(g, cx - a / 2, yTop - p, cx + a / 2, yTop, t[1], t[2]); g.beginPath(); g.moveTo(cx - a / 2, yTop); g.lineTo(cx - a / 2 + p, yTop - p); g.lineTo(cx + a / 2 + p, yTop - p); g.lineTo(cx + a / 2, yTop); g.fill();
  g.fillStyle = t[3]; g.beginPath(); g.moveTo(cx + a / 2, yTop); g.lineTo(cx + a / 2 + p, yTop - p); g.lineTo(cx + a / 2 + p, yTop + h - p); g.lineTo(cx + a / 2, yTop + h); g.fill();
}
/* manguera de caucho por puntos */
function manguera(g, pts) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  const p = () => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };
  g.strokeStyle = '#1f1f1f'; g.lineWidth = 9; p(); g.strokeStyle = '#4a4a4a'; g.lineWidth = 4; p(); g.lineCap = 'butt';
}
/* hilo de un punto a otro; flojo = curva */
function hilo(g, x0, y0, x1, y1, flojo) {
  g.strokeStyle = C.oscuro ? '#d8dee4' : '#444'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x0, y0);
  if (flojo) g.bezierCurveTo(x0 + 26, (y0 + y1) / 2, x1 - 26, (y0 + y1) / 2 + 30, x1, y1); else g.lineTo(x1, y1);
  g.stroke();
}
/* balanza de laboratorio dibujada (plato en y), con su display */
function balanzaGrande(g, cx, y, valor) {
  sombra(g, cx, y + 76, 170);
  box(g, cx - 160, y + 8, 320, 64, grad(g, 0, y + 8, 0, y + 72, '#e9eef2', '#aab5be'), '#59646e', 12);
  box(g, cx - 120, y, 240, 10, grad(g, 0, y, 0, y + 10, '#f6f8fa', '#8d99a3'), null, 3);
  box(g, cx - 70, y + 24, 140, 36, '#17231b', null, 5);
  txt(g, valor, cx + 62, y + 42, { s: 20, mono: 1, a: 'right', c: '#a7f0b2', w: 700 });
  bola(g, cx - 120, y + 42, 9, '#fff', '#c9d1d8', '#56616a'); bola(g, cx + 120, y + 42, 9, '#fff', '#c9d1d8', '#56616a');
  txt(g, 'TARA', cx - 120, y + 60, { s: 9, a: 'center', c: '#333', w: 700 });
}
/* calorímetro en corte; x, y: esquina superior izquierda de la camisa (180 × 200) */
function calorimetro(g, s, t, x, y, resist, on) {
  const z = s.z, w = 180, h = 200, xi = x + 30, wi = w - 60, yi = y + 28, hi = h - 46;
  box(g, x, y, w, h, grad(g, x, 0, x + w, 0, '#c8d0d6', '#f3f6f8', '#9aa6b0'), '#5f6b75', 10);
  box(g, x + 14, y + 14, w - 28, h - 26, C.oscuro ? '#3b3226' : '#e9d9b8', null, 6);
  box(g, xi, yi, wi, hi, grad(g, xi, 0, xi + wi, 0, ...ACERO), null, 4);
  box(g, xi + 4, yi, wi - 8, hi - 4, C.oscuro ? '#1b232b' : '#f4f7f9', null, 3);
  const nivel = Math.min(1, z.mw / 420), yl = yi + hi - 4 - (hi - 12) * nivel;
  if (z.mw > 0) { box(g, xi + 4, yl, wi - 8, yi + hi - 4 - yl, grad(g, 0, yl, 0, yi + hi, 'rgba(120,190,235,.6)', 'rgba(50,120,195,.72)')); line(g, xi + 4, yl, xi + wi - 4, yl, 'rgba(255,255,255,.75)', 1.5); }
  if (resist) {
    const brillo = on ? 0.5 + 0.5 * Math.min(1, (z.Te - z.Tw) / 1.5) : 0;
    g.strokeStyle = on ? `rgb(${170 + 85 * brillo},${90 - 30 * brillo},40)` : '#8a5a3c'; g.lineWidth = 3; g.beginPath();
    for (let i = 0; i <= 40; i++) { const xx = xi + 18 + i * (wi - 36) / 40, yy = yi + hi - 34 + 9 * Math.sin(i * 1.6); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
    g.stroke(); line(g, xi + 18, yi + hi - 34, xi + 18, y - 6, '#8a5a3c', 2.5); line(g, xi + wi - 18, yi + hi - 34, xi + wi - 18, y - 6, '#8a5a3c', 2.5);
  }
  box(g, x - 4, y - 12, w + 8, 16, grad(g, 0, y - 12, 0, y + 4, '#5b6975', '#2f3942'), null, 5);
  const ag = s.agita === 'si' && z.mw > 0 ? Math.sin(t * 7) * 10 : 0, xa = xi + wi - 34;
  tubo(g, xa, y - 58 + ag, 5, hi + 44); box(g, xi + 10, yi + hi - 22 + ag, wi - 20, 4, '#8d99a3', null, 2); bola(g, xa + 2.5, y - 62 + ag, 7, '#fff', '#c33', '#611');
  const xt = xi + 34, Tl = Math.max(0, Math.min(100, z.Tth));
  box(g, xt - 4, y - 96, 8, hi + 70, 'rgba(225,238,246,.85)', 'rgba(120,150,170,.8)', 4); circ(g, xt, yi + hi - 22, 6, grad(g, xt - 6, 0, xt + 6, 0, ...MERCURIO));
  box(g, xt - 1.5, yi + hi - 22 - (hi + 40) * Tl / 100, 3, (hi + 40) * Tl / 100, '#9aa3ab');
  if (resist) { circ(g, xi + 18, y - 8, 5, '#d62828', '#333', 1); circ(g, xi + wi - 18, y - 8, 5, '#222', '#333', 1); }
}

/* ---------- las 8 escenas ---------- */
function arquimedes(g, s, b, t, dt, so, rhoL, liq) {
  fondo(g, 472);
  const cx = 230, pl = 392, esc = 2.2, hs = altoSol(so) * esc, mlpx = 0.72;
  const fl = E.flota(so, rhoL);
  const base = pl - 3 - 200 * mlpx;
  const objetivo = s.pos === 'fuera' ? base - hs - 60 : fl ? base - 12 - hs * (1 - E.fraccion(so, rhoL)) : s.pos === 'sumergido' ? base + 22 : pl - 4 - hs;
  if (s.y == null || Math.abs(s.y) < 1) s.y = objetivo;
  s.y += (objetivo - s.y) * Math.min(1, dt * 4);
  const sub = Math.max(0, Math.min(1, (base - s.y) / hs >= 1 ? 0 : 1 - Math.max(0, base - s.y) / hs));
  const sup = base - so.V * sub * mlpx;
  const bruto = brutoArquimedes(s, b, so, rhoL) + (s.pos === 'sumergido' && !fl ? ruido(s, t, 0.5) * 0.01 : 0);
  const lect = (bruto - s.tara).toFixed(2) + ' g';
  balanzaGrande(g, cx, pl, lect);
  soporte(g, 480, 30, 458); tubo(g, cx, 44, 480 - cx, 12); mordaza(g, 480, 50); circ(g, cx + 4, 56, 4, '#888');
  vaso(g, cx - 75, pl - 182, 150, 182, 0, liq);
  box(g, cx - 72, sup, 144, pl - 3 - sup, grad(g, cx - 75, 0, cx + 75, 0, ...liq), null, 3); line(g, cx - 72, sup, cx + 72, sup, 'rgba(255,255,255,.7)', 1.5);
  hilo(g, cx + 4, 58, cx, s.y - (so.forma === 'prisma' ? so.dim[1] * esc * 0.32 : 0), s.pos === 'fondo' || (fl && s.pos !== 'fuera'));
  solido(g, so, cx, s.y, esc);
  box(g, cx - 72, Math.max(sup, s.y), 144, Math.max(0, pl - 3 - Math.max(sup, s.y)), grad(g, 0, sup, 0, pl, 'rgba(120,190,235,.10)', 'rgba(60,140,210,.16)'));
  vaso(g, cx - 75, pl - 182, 150, 182, 0, liq);
  balanza(g, 600, 40, lect, 'Balanza (lectura ampliada)');
  termometro(g, 580, 132, 360, b.Tamb + b.termo + 0.05 * Math.sin(t / 7), 'Termómetro del laboratorio');
  if (fl && s.pos !== 'fuera') nota(g, '⚠ El sólido flota: el hilo queda flojo y la balanza marca todo su peso.', 586, 236, C.signal);
  else if (s.pos === 'fondo') nota(g, 'Hilo suelto: el sólido descansa en el fondo del vaso.', 586, 236);
  else if (Math.abs(s.tara) < 1) nota(g, 'Tare la balanza con el sólido colgado fuera del líquido.', 586, 236);
  else nota(g, s.pos === 'sumergido' ? 'Sumergido sin tocar el vaso: lea la balanza.' : 'Balanza tarada. Sumerja el sólido.', 586, 236);
}
const ESCENAS = {
solidos(g, s, b, t, dt) {
  const so = b.solidos[+s.sol];
  if (s.metodo === 'arq') return arquimedes(g, s, b, t, dt, so, E.rhoAgua(b.Tamb), LIQ.agua);
  fondo(g, 472);
  if (s.metodo === 'geo') {
    const nom = { cilindro: ['diámetro', 'altura'], prisma: ['largo', 'ancho', 'alto'], esfera: ['diámetro'] }[so.forma];
    const esc = 4.2, hs = altoSol(so) * esc;
    sombra(g, 190, 474, 70); solido(g, so, 190, 470 - hs, esc);
    nota(g, `Sólido ${+s.sol + 1} (${so.forma})`, 128, 70);
    nom.forEach((n, i) => calibrador(g, 380, 24 + i * 106, 560, so.dim[i] + rep(s, s.k, 0.035, i), `Dimensión ${i + 1}: ${n}`));
    balanza(g, 380, 30 + nom.length * 106, so.m.toFixed(2) + ' g', `Balanza: sólido ${+s.sol + 1}`);
    nota(g, `Medida n.º ${s.k % 50 + 1} en otro punto del sólido. Pulse «Medir otra vez» para la siguiente.`, 388, 150 + nom.length * 106);
    return;
  }
  const esc = 1.6, xp = 150, wp = 37 * esc, y0 = 448, mlpx = 232 * esc / 250;
  const V0 = s.v0 + rep(s, s.k, 1.6, 2), burbuja = Math.abs(rep(s, s.k, 0.4, 3));
  const V = V0 + (s.dentro === 'si' ? so.V + burbuja : 0), yl = y0 - V * mlpx;
  sombra(g, xp + wp / 2, 474, 60);
  box(g, xp - 20, 452, wp + 40, 16, grad(g, 0, 452, 0, 468, '#d7e3ea', '#9fb2bf'), null, 4);
  box(g, xp + 2, yl, wp - 4, y0 - yl, grad(g, xp, 0, xp + wp, 0, ...LIQ.agua));
  if (s.dentro === 'si') solido(g, so, xp + wp / 2, y0 - altoSol(so) * esc, esc);
  else { sombra(g, 300, 474, 26); solido(g, so, 300, 470 - altoSol(so) * esc, esc); }
  box(g, xp, y0 - 250 * mlpx - 14, wp, 250 * mlpx + 18, 'rgba(210,230,240,.18)', 'rgba(110,140,160,.9)', 4);
  for (let v = 10; v <= 250; v += 10) { const yy = y0 - v * mlpx; line(g, xp, yy, xp + (v % 50 ? 10 : 18), yy, '#334', 1); if (v % 50 === 0) txt(g, String(v), xp + 22, yy, { s: 10, c: '#334' }); }
  box(g, xp + 6, y0 - 240 * mlpx, 6, 230 * mlpx, 'rgba(255,255,255,.35)', null, 3);
  txt(g, '250 mL', xp + wp / 2, y0 - 250 * mlpx - 26, { s: 11, a: 'center', c: C.sub });
  escalaV(g, 410, 24, 210, 440, V, { titulo: 'Lupa: menisco (lea su fondo)', span: 14, menor: 2, mayor: 10, fmt: (v) => v + ' mL' });
  termometro(g, 650, 24, 290, b.Tamb + b.termo, 'Termómetro del agua');
  balanza(g, 650, 130, so.m.toFixed(2) + ' g', `Balanza: sólido ${+s.sol + 1}`);
  nota(g, s.dentro === 'si' ? 'Sólido sumergido: lea el volumen final.' : 'Lea el volumen inicial antes de sumergir.', 650, 236);
},
liquidos(g, s, b, t, dt) {
  const L = s.liq === 'agua' ? null : b.liquidos[+s.liq];
  arquimedes(g, s, b, t, dt, b.solidos[+s.sol], rhoLiq(s, b), LIQ[L ? L.nom : 'agua']);
  nota(g, `Vaso con ${L ? 'líquido ' + 'ABC'[+s.liq] : 'agua de grifo'} · ${NOMBRE_SOL[+s.sol]}`, 586, 272);
},
tension(g, s, b, t) {
  const c = b.capilares[+s.cap], T = b.Tamb;
  fondo(g, 472);
  if (s.etapa === 'hg') {
    const lect = (c.mv + (s.L != null ? E.masaHg(c.r, s.L, T) : 0) + ruido(s, t, 1.1) * 0.0001).toFixed(4) + ' g';
    sombra(g, 200, 474, 160);
    box(g, 50, 380, 300, 86, grad(g, 0, 380, 0, 466, '#f1f4f6', '#b4bec6'), '#59646e', 10);
    box(g, 70, 176, 260, 206, 'rgba(200,225,240,.2)', 'rgba(110,140,160,.7)', 6); line(g, 200, 176, 200, 382, 'rgba(110,140,160,.5)', 1);
    ovalo(g, 200, 360, 82, 9, grad(g, 118, 0, 282, 0, '#c9d1d8', '#f6f8fa', '#9aa5ae'), '#667');
    box(g, 132, 350, 136, 5, 'rgba(225,238,246,.9)', 'rgba(110,140,160,.9)', 2);
    if (s.L != null) box(g, 150, 351, s.L * 1.6, 3, grad(g, 0, 351, 0, 354, ...MERCURIO), null, 1);
    box(g, 110, 402, 180, 40, '#17231b', null, 5); txt(g, lect, 280, 422, { s: 22, mono: 1, a: 'right', c: '#a7f0b2', w: 700 });
    // regla bajo el capilar
    const xr = 396, px = 7.6;
    tarjeta(g, 380, 24, 560, 160, 'Regla bajo el capilar · lea los dos extremos de la columna (mm)');
    box(g, xr - 8, 104, 548, 62, grad(g, 0, 104, 0, 166, '#ffe27a', '#f4cf47', '#d9ae2b'), null, 3);
    for (let mm = 0; mm <= 71; mm++) { const xx = xr + mm * px; line(g, xx, 104, xx, 104 + (mm % 10 === 0 ? 20 : mm % 5 === 0 ? 14 : 8), '#222', 1); if (mm % 10 === 0) txt(g, String(mm), xx, 138, { s: 13, a: 'center', c: '#222', mono: 1, w: 700 }); }
    box(g, xr - 14, 70, 552, 16, grad(g, 0, 70, 0, 86, 'rgba(185,205,218,.9)', '#ffffff', 'rgba(160,182,198,.9)'), 'rgba(110,140,160,.8)', 8);
    if (s.L != null) { const a = xr + s.x0 * px, w = s.L * px; box(g, a, 74, w, 8, grad(g, 0, 74, 0, 82, ...MERCURIO), null, 4); }
    balanza(g, 690, 200, lect, 'Balanza analítica (0,1 mg)');
    termometro(g, 380, 200, 290, T + b.termo, 'Termómetro del laboratorio');
    nota(g, s.L == null ? `Capilar ${+s.cap + 1} vacío. Péselo y llénelo con la jeringa.` : 'Columna de mercurio: mida la longitud y pese.', 388, 306);
    nota(g, '⚠ Mercurio: tóxico. Guantes puestos, no derrame y devuélvalo al auxiliar.', 388, 340, C.signal);
    return;
  }
  const h = E.jurin(E.gammaAgua(T), c.theta, E.rhoAgua(T), c.r), esc = 2.0, prof = 8;
  const fuera = !!s.fuera, hm = fuera ? h * (1 + rep(s, s.k, 0.012, +s.cap)) : h + prof;
  if (fuera) s.fuera = Math.min(1, s.fuera + 0.02);
  vaso(g, 90, 262, 220, 200, 0.72, LIQ.agua);
  const ys = 262 + 200 * 0.28, yb = fuera ? 262 - 20 * s.fuera : ys + prof * esc, xc = 200;
  box(g, xc - 4, yb - 100 * esc, 8, 100 * esc, 'rgba(225,238,246,.75)', 'rgba(110,140,160,.85)', 3);
  box(g, xc + 6, yb - 100 * esc, 12, 100 * esc, grad(g, xc + 6, 0, xc + 18, 0, '#ffe27a', '#d9ae2b'), null, 2);
  for (let mm = 0; mm <= 100; mm += 5) line(g, xc + 6, yb - mm * esc, xc + (mm % 10 ? 11 : 15), yb - mm * esc, '#222', 1);
  box(g, xc - 2, yb - hm * esc, 4, hm * esc - (fuera ? 0 : prof * esc), 'rgba(60,140,210,.8)');
  if (fuera) { box(g, xc - 2, yb - 2, 4, 3, 'rgba(60,140,210,.8)'); box(g, xc - 9, yb - 100 * esc - 14, 18, 18, grad(g, 0, yb - 100 * esc - 14, 0, yb - 100 * esc + 4, '#f1c9a5', '#c98f66'), null, 8); }
  escalaV(g, 410, 24, 210, 440, hm, { titulo: 'Lupa: regla junto al capilar (mm)', span: 16, menor: 1, mayor: 5, fmt: (v) => v + ' mm' });
  termometro(g, 650, 24, 290, T + b.termo, 'Termómetro del agua');
  nota(g, fuera ? 'Extraído y tapado.' : `Sumergido ${prof} mm.`, 650, 140);
  nota(g, fuera ? 'Lea desde el extremo inferior.' : 'La regla incluye la parte bajo el agua.', 650, 176);
  nota(g, `Capilar ${+s.cap + 1} · lectura n.º ${s.k % 50 + 1}`, 650, 212);
},
viscosidad(g, s, b, t) {
  const tb = b.tubos[+s.tubo], d = b.balines[+s.bal], y0 = 62, cm = 4.3, fondoT = y0 + 92 * cm;
  fondo(g, 488);
  [0, 1].forEach((i) => {
    const x = 70 + i * 110, tt = b.tubos[i], liq = LIQ[tt.nom];
    soporte(g, x + 50, 20, 474); mordaza(g, x + 50, 120); mordaza(g, x + 50, 380);
    box(g, x - 22, y0, 44, fondoT - y0 + 6, grad(g, x - 22, 0, x + 22, 0, ...liq), null, 4);
    line(g, x - 22, y0, x + 22, y0, 'rgba(255,255,255,.8)', 1.5);
    box(g, x - 25, 30, 50, fondoT - 24, 'rgba(210,230,240,.15)', 'rgba(110,140,160,.9)', 6);
    box(g, x - 25, 24, 50, 16, grad(g, 0, 24, 0, 40, '#6b4e3d', '#3c2a1f'), null, 4); circ(g, x, 32, 3, '#111');
    box(g, x - 18, 36, 5, fondoT - 30, 'rgba(255,255,255,.3)', null, 2);
    for (const m of [s.m1, s.m2]) { const yy = y0 + m * cm; box(g, x - 26, yy - 2, 52, 4, i === +s.tubo ? '#8c1c13' : '#5c2a22', null, 2); }
    txt(g, 'Tubo ' + (i + 1), x, 508, { a: 'center', w: 700, s: 13, c: C.oscuro ? '#f3e3cf' : '#3b2612' });
    // balines ya caídos en el fondo
    if (s.caida && s.caida.tubo === i) {
      const y = Math.min(fondoT - 4, y0 + Math.max(0, (t - s.caida.t0) * s.caida.v) * cm);
      bola(g, x + 2, y, 4.2, '#fff', '#9aa8b4', '#34404a');
      if (y < fondoT - 5) { g.globalAlpha = 0.25; bola(g, x + 2, y - 5, 3.6, '#fff', '#9aa8b4', '#34404a'); g.globalAlpha = 1; }
    }
  });
  micrometro(g, 310, 12, d + rep(s, s.k, 0.002, +s.bal), `Balín ${+s.bal + 1}`);
  balanza(g, 680, 34, E.masaBalin(d, b.rhoAcero).toFixed(4) + ' g', `Balanza analítica: balín ${+s.bal + 1}`);
  calibrador(g, 310, 134, 620, tb.D + rep(s, +s.tubo, 0.03, 9), `Diámetro interno del tubo ${+s.tubo + 1} (mordazas de interiores)`);
  lupa(g, 310, 240, 620, (s.m2 - s.m1) * 10 + rep(s, s.m1 * 100 + s.m2, 0.6, 7), `Cinta: distancia entre las marcas del tubo ${+s.tubo + 1}`);
  escalaV(g, 310, 324, 230, 206, tb.rho + rep(s, +s.tubo, 0.0006, 5), { titulo: `Densímetro en el líquido del tubo ${+s.tubo + 1}`, span: 0.03, menor: 0.002, mayor: 0.01, abajo: 1, vastago: 1, menisco: 8, liquido: LIQ[tb.nom], fmt: (v) => v.toFixed(2).replace('.', ',') });
  termometro(g, 556, 324, 384, b.Tamb + b.termo + 0.1, `Termómetro en el tubo ${+s.tubo + 1}`);
  const enCurso = s.caida && (t - s.caida.t0) * s.caida.v < 92;
  nota(g, enCurso ? 'Cayendo: inicie y pare el cronómetro al pasar cada marca.' : s.caida ? 'El balín está en el fondo. Recójalo con el imán.' : 'Escoja el balín y suéltelo por el tapón.', 566, 424);
  nota(g, 'El densímetro se lee en la superficie plana del líquido.', 566, 460);
},
young(g, s, b, t, dt) {
  const e = b.resortes[s.el], F = s.masa / 1000 * E.G;
  if (s.masa !== s.prev) { s.sube = s.masa > s.prev; s.prev = s.masa; if (s.masa === 0) s.cmax = 0; if (s.sube) s.cmax = Math.max(s.cmax, s.masa); }
  if (F > e.lim) s.set = Math.max(s.set, (F - e.lim) * 8);
  const q = s.sube || !s.cmax ? 1 : s.masa / s.cmax, Lt = E.largo(e, F, s.set, q);
  if (s.L == null) { s.L = Lt; s.vL = 0; }
  s.vL += (-150 * (s.L - Lt) - 3 * s.vL) * dt; s.L += s.vL * dt;
  const esc = 0.85, x = 200, yh = 122, yf = yh + s.L * esc;
  fondo(g, 505);
  soporte(g, 70, 10, 490); tubo(g, 70, 10, 150, 12); mordaza(g, 70, 16);
  // dinamómetro tubular
  const Fd = (s.masa + e.ms) / 1000 * E.G, ext = Math.min(1, Fd / 5);
  box(g, x - 9, 22, 18, 88, grad(g, x - 9, 0, x + 9, 0, '#c9d1d8', '#ffffff', '#9aa5ae'), '#667', 5);
  box(g, x - 6, 30 + 60 * ext, 12, 70 - 60 * ext, grad(g, x - 6, 0, x + 6, 0, '#f6df97', '#c69a3c'), null, 3);
  line(g, x - 9, 30 + 60 * ext, x + 9, 30 + 60 * ext, '#c1121f', 2); line(g, x, 110, x, yh, '#555', 2);
  // cinta vertical
  box(g, x + 52, yh, 22, 340, grad(g, x + 52, 0, x + 74, 0, '#ffe27a', '#d9ae2b'), null, 2);
  for (let mm = 0; mm <= 400; mm += 10) line(g, x + 52, yh + mm * esc, x + (mm % 50 ? 59 : 64), yh + mm * esc, '#222', 1);
  // elemento elástico
  if (e.tipo === 'banda') {
    const ancho = Math.max(2.5, 7 / Math.sqrt(s.L / e.L0));
    box(g, x - ancho / 2, yh + 4, ancho, s.L * esc - 8, grad(g, x - 4, 0, x + 4, 0, '#7b2d26', '#d9534f', '#7b2d26'), null, 2);
    circ(g, x, yh + 4, 4, null, '#555', 2); circ(g, x, yf - 4, 4, null, '#555', 2);
  } else {
    const gancho = 0.8 * e.D * esc, n = Math.min(e.N, 34), r = e.D * esc * 0.9, y1 = yh + gancho, y2 = yf - gancho;
    circ(g, x, yh + gancho / 2, gancho / 2, null, '#5b6671', 1.6); circ(g, x, yf - gancho / 2, gancho / 2, null, '#5b6671', 1.6);
    g.strokeStyle = '#4d5862'; g.lineWidth = 2.2; g.beginPath();
    for (let i = 0; i <= n * 8; i++) { const yy = y1 + (y2 - y1) * i / (n * 8), xx = x + r * Math.sin(i / 8 * 2 * Math.PI); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
    g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.8; g.stroke();
  }
  // portapesas y pesas
  if (s.masa > 0) {
    line(g, x, yf, x, yf + 12, '#555', 2);
    const discos = Math.round(s.masa / 10);
    for (let i = 0; i < discos; i++) box(g, x - 22, yf + 12 + i * 3.4, 44, 3, grad(g, x - 22, 0, x + 22, 0, ...LATON), null, 1);
    txt(g, s.masa + ' g', x + 30, yf + 18 + discos * 1.7, { w: 700, s: 12 });
  }
  lupa(g, 400, 24, 540, s.L + 0.3 * Math.sin(b.n), 'Cinta métrica: longitud del elemento L (gancho a gancho)');
  escala(g, 400, 108, 540, Fd + 0.01 * Math.sin(b.n * 3), { titulo: 'Dinamómetro', unidad: 'N', span: 1.2, menor: 0.05, medio: 0.1, mayor: 0.5 });
  if (e.tipo === 'banda') { calibrador(g, 400, 192, 540, e.a, 'Ancho de la banda'); calibrador(g, 400, 298, 540, e.e, 'Espesor de la banda'); }
  else { calibrador(g, 400, 192, 540, e.d, 'Diámetro del alambre d'); calibrador(g, 400, 298, 540, e.D + e.d, 'Diámetro exterior del resorte'); }
  if (s.set > 0.05) nota(g, '⚠ Pasó el límite elástico: quedó estirado de forma permanente.', 408, 420, C.signal);
  else nota(g, e.tipo === 'banda' ? 'Cargue hasta 300 g y luego descargue: compare L de subida y de bajada.' : 'Espere a que deje de oscilar antes de leer.', 408, 420);
  nota(g, `${{ res1: 'Resorte 1', res2: 'Resorte 2', banda: 'Banda elástica' }[s.el]} · ${e.tipo === 'banda' ? 'caucho natural' : e.N + ' espiras'}`, 408, 456);
},
dilatacion(g, s, b, t, dt) {
  const v = b.varillas[+s.var];
  if (!s.z) { s.z = { Tagua: b.Tgrifo, Tvar: b.Tamb, Tvap: b.Tamb, Tamb0: b.Tamb }; s.cero = azar(0.3); }
  const dtl = dt * +s.vel; s.tl += dtl;
  E.pasoDilatacion(s.z, b, dtl, s.estufa === 'si');
  const z = s.z, mm = E.dilatacion(v, z.Tvar, b.Tamb) + s.cero, vapor = s.estufa === 'si' && z.Tagua >= b.Teb - 1e-6;
  fondo(g, 470);
  const tono = { aluminio: ['#8d99a3', '#f3f6f8', '#b7c1c9', '#6f7b85'], latón: LATON, cobre: COBRE, acero: ['#4b535a', '#c9d0d6', '#6b747b', '#3a4148'] }[v.mat];
  // aparato
  box(g, 40, 300, 640, 18, grad(g, 0, 300, 0, 318, '#5b6975', '#2f3942'), null, 4);
  [90, 340, 570].forEach((x) => box(g, x - 12, 268, 24, 34, grad(g, x - 12, 0, x + 12, 0, '#59646e', '#2d343b'), null, 3));
  tubo(g, 70, 270, 530, 14, tono);
  circ(g, 90, 277, 6, '#c6d0d8', '#222'); txt(g, 'Tornillo fijo', 90, 336, { a: 'center', s: 11, c: C.sub });
  box(g, 616, 262, 50, 38, grad(g, 616, 0, 666, 0, '#59646e', '#2d343b'), null, 3);
  tubo(g, 598, 274, 22, 6); comparador(g, 641, 236, 26, mm, 1);
  // vapor: matraz, estufa y mangueras
  equipo(g, 70, 430, 150, 48, 'ESTUFA'); circ(g, 190, 456, 8, s.estufa === 'si' ? '#ff6b35' : '#555', '#222');
  if (s.estufa === 'si') { g.globalAlpha = 0.5 + 0.2 * Math.sin(t * 9); box(g, 95, 422, 100, 8, '#ff7b39', null, 4); g.globalAlpha = 1; }
  ovalo(g, 145, 388, 50, 36, 'rgba(210,230,240,.25)', 'rgba(110,140,160,.9)'); box(g, 133, 330, 24, 30, 'rgba(210,230,240,.25)', 'rgba(110,140,160,.9)');
  g.save(); g.beginPath(); g.ellipse(145, 388, 48, 34, 0, 0, 2 * Math.PI); g.clip(); box(g, 90, 388, 110, 40, grad(g, 0, 388, 0, 424, ...LIQ.agua)); g.restore();
  if (z.Tagua > b.Teb - 4) for (let i = 0; i < 9; i++) { const ph = (t * (1.5 + i * 0.13) + i * 0.37) % 1; circ(g, 112 + i * 8, 418 - ph * 30, 2 + (i % 3), 'rgba(255,255,255,.7)'); }
  box(g, 131, 322, 28, 10, '#3c2a1f', null, 3);
  manguera(g, [[145, 322], [145, 250], [110, 250], [110, 270]]);
  manguera(g, [[585, 284], [585, 330], [640, 340], [640, 392]]);
  vaso(g, 600, 380, 80, 80, 0.15, LIQ.agua);
  if (vapor) { g.globalAlpha = 0.55; for (let i = 0; i < 6; i++) { const ph = (t * 0.7 + i / 6) % 1; circ(g, 652 + 10 * Math.sin(i + t), 382 - ph * 60, 6 + ph * 14, `rgba(255,255,255,${0.5 * (1 - ph)})`); } g.globalAlpha = 1; }
  box(g, 656, 330, 6, 70, 'rgba(225,238,246,.85)', 'rgba(120,150,170,.8)', 3);
  // tarjetas
  reloj(g, 30, 22, s.tl, s.vel, 'RELOJ DEL LABORATORIO');
  termometro(g, 254, 22, 230, b.Tamb + b.termo, 'Termómetro ambiente');
  termometro(g, 498, 22, 230, z.Tvap + b.termo, 'Termómetro: salida de vapor');
  tarjeta(g, 742, 22, 200, 230, 'Comparador (ampliado)'); comparador(g, 842, 136, 82, mm);
  lupa(g, 250, 352, 330, v.L0, `Cinta: L₀ de la varilla ${+s.var + 1}`);
  nota(g, vapor ? 'Sale vapor: espere 5 min antes de leer.' : s.estufa === 'si' ? 'Calentando el agua…' : 'Estufa apagada.', 260, 452);
  nota(g, `Varilla ${+s.var + 1}`, 64, 248);
},
calorimetro(g, s, b, t, dt) {
  if (!s.z) s.z = calVacio(b);
  E.pasoCalorimetro(s.z, b, dt, s.agita === 'si');
  const lect = (b.cal.m + s.z.mw + ruido(s, t, 1.3) * 0.01).toFixed(2) + ' g';
  fondo(g, 472);
  balanzaGrande(g, 210, 392, lect);
  calorimetro(g, s, t, 120, 190, false, false);
  // calentador con el agua hirviendo
  equipo(g, 400, 420, 160, 50, 'CALENTADOR'); box(g, 410, 414, 140, 8, '#ff7b39', null, 3);
  vaso(g, 420, 300, 120, 114, 0.6, LIQ.agua);
  for (let i = 0; i < 10; i++) { const ph = (t * (1.3 + i * 0.11) + i * 0.29) % 1; circ(g, 432 + i * 10, 408 - ph * 58, 1.5 + (i % 3), 'rgba(255,255,255,.75)'); }
  box(g, 490, 230, 6, 170, 'rgba(225,238,246,.85)', 'rgba(120,150,170,.8)', 3); circ(g, 493, 400, 5, grad(g, 488, 0, 498, 0, ...MERCURIO));
  if (s.chorro > 0) { s.chorro -= dt * 1.5; g.strokeStyle = 'rgba(90,160,220,.7)'; g.lineWidth = 6; g.beginPath(); g.moveTo(425, 300); g.quadraticCurveTo(330, 150, 250, 210); g.stroke(); }
  termometro(g, 600, 24, 340, s.z.Tth + b.termo, 'Termómetro del calorímetro');
  termometro(g, 600, 108, 340, b.Teb - 0.4 + b.termo + 0.08 * Math.sin(t * 2), 'Termómetro del agua hirviendo');
  balanza(g, 660, 196, lect, 'Balanza: calorímetro y contenido');
  const msg = ['Calorímetro vacío con tapa, agitador y termómetro: péselo.', 'Agua fría: agite, espere a que el termómetro se estabilice, lea y pese.', 'Mezcla: lea la temperatura máxima y pese.'][s.etapa];
  nota(g, msg, 600, 300); nota(g, s.agita === 'si' ? 'Agitando.' : 'Sin agitar el equilibrio tarda más.', 600, 336);
},
joule(g, s, b, t, dt) {
  if (!s.z) s.z = calVacio(b);
  const dtl = dt * +s.vel, on = s.on === 'si' && s.etapa > 0;
  const V = on ? E.tension(s.vf, s.tl, b.n) : 0, I = V / E.resistencia(b, s.z.Te);
  E.pasoCalorimetro(s.z, b, dtl, s.agita === 'si', V * I);
  if (on) s.tl += dtl;
  const n = on ? ruido(s, t, 1.2) : 0, lect = (b.cal.m + s.z.mw + ruido(s, t, 1.3) * 0.01).toFixed(2) + ' g';
  fondo(g, 472);
  balanzaGrande(g, 230, 392, lect);
  calorimetro(g, s, t, 140, 190, true, on);
  equipo(g, 400, 360, 150, 100, 'FUENTE C.A.'); perilla(g, 440, 418, 18, s.vf / 8);
  txt(g, on ? 'ON' : 'OFF', 510, 418, { a: 'center', w: 800, s: 20, c: on ? '#7dffa0' : '#c9d1d8' });
  cable(g, 420, 360, 188, 180, '#d62828', -40); cable(g, 530, 360, 272, 180, '#222', -60);
  multimetro(g, 550, 24, 'VOLTÍMETRO (ACV)', E.dmm(V, b.dmm.v, n), 'V');
  multimetro(g, 756, 24, 'AMPERÍMETRO (ACA)', E.dmm(I, b.dmm.i, n), 'A');
  reloj(g, 550, 126, s.tl, s.vel, 'CRONÓMETRO DESDE LA CONEXIÓN');
  balanza(g, 776, 128, lect, 'Balanza');
  termometro(g, 550, 216, 396, s.z.Tth + b.termo, 'Termómetro del calorímetro');
  const msg = s.etapa === 0 ? 'Pese el calorímetro vacío y vierta el agua fría.' : on ? 'Anote V e I cada 2 min; agite suavemente.' : s.tl > 0 ? 'Desconectado: lea la temperatura máxima.' : 'Lea T inicial y conecte la fuente.';
  nota(g, msg, 560, 318);
  if (on && s.tl >= 1200) nota(g, 'Ya pasaron 20 min: desconecte.', 560, 354, C.signal);
},
};
