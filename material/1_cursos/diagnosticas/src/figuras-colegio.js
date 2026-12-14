/* Figuras SVG de las pruebas de colegio (6.º a 10.º). Mismas clases de color que src/figuras.js. */
'use strict';
var F = require('./figuras'), _ = F._;
var svg = _.svg, line = _.line, text = _.text, arrow = _.arrow, rect = _.rect, circle = _.circle, path = _.path, poly = _.poly, arc = _.arc;
var G = {}, RAD = Math.PI / 180;
function r(n) { return Math.round(n * 10) / 10; }

/* ---------- Números ---------- */
G.pastel = function (n, d) { // círculo en d partes iguales con n sombreadas
  var c = 100, R = 80, s = '';
  for (var k = 0; k < d; k++) {
    var a = (90 - 360 * k / d) * RAD, b = (90 - 360 * (k + 1) / d) * RAD;
    s += path('M' + c + ' ' + c + ' L' + r(c + R * Math.cos(a)) + ' ' + r(c - R * Math.sin(a)) + ' A' + R + ' ' + R + ' 0 ' + (d < 2 ? 1 : 0) + ' 1 ' + r(c + R * Math.cos(b)) + ' ' + r(c - R * Math.sin(b)) + ' Z', k < n ? 'cel1' : 'cel0');
  }
  return svg(200, 200, s, 'Círculo dividido en ' + d + ' partes iguales con ' + n + ' sombreadas');
};
G.recta = function (min, max, d, n) { // recta con cada unidad dividida en d partes; P en n/d
  var L = 30, W = 320, e = W / (max - min), s = line(L - 14, 60, L + W + 14, 60, 'l');
  for (var k = min * d; k <= max * d; k++) { var x = L + (k / d - min) * e, u = k % d === 0; s += line(x, u ? 50 : 55, x, u ? 70 : 65, u ? 'l' : 'lt') + (u ? text(x, 88, String(k / d).replace('-', '−'), 't', 'middle') : ''); }
  var p = L + (n / d - min) * e;
  return svg(L + W + 30, 100, s + circle(p, 60, 6, 'pfill') + text(p, 38, 'P', 'ta', 'middle'), 'Recta numérica con cada unidad dividida en ' + d + ' partes iguales y un punto P marcado');
};
G.balanza = function (izq, der) {
  var s = line(60, 70, 280, 70, 'l') + line(170, 70, 170, 170, 'l') + line(130, 170, 210, 170, 'l') + poly([[170, 70], [160, 88], [180, 88]], 's1');
  [[60, izq], [280, der]].forEach(function (p) { s += line(p[0], 70, p[0] - 34, 120, 'lt') + line(p[0], 70, p[0] + 34, 120, 'lt') + rect(p[0] - 44, 120, 88, 12, 's1') + text(p[0], 152, p[1], 'ta', 'middle'); });
  return svg(340, 185, s, 'Balanza en equilibrio: ' + izq + ' a un lado y ' + der + ' al otro');
};
G.palillos = function (k) { // fila de 4 cuadrados (k = 4) o 4 triángulos (k = 3) hechos con palillos
  var s = '', u = 50, x0 = 30, i;
  if (k === 4) for (i = 0; i < 4; i++) s += rect(x0 + i * u, 30, u, u, 'cel0');
  else for (i = 0; i < 4; i++) s += poly(i % 2 ? [[x0 + i * u / 2, 30], [x0 + (i + 2) * u / 2, 30], [x0 + (i + 1) * u / 2, 74]] : [[x0 + i * u / 2, 74], [x0 + (i + 2) * u / 2, 74], [x0 + (i + 1) * u / 2, 30]], 'cel0');
  return svg(260, 100, s, 'Cuatro ' + (k === 4 ? 'cuadrados' : 'triángulos') + ' en fila hechos con palillos; las figuras vecinas comparten un palillo');
};

/* ---------- Ángulos y polígonos ---------- */
G.angulo = function (a, lab) {
  var c = [a > 90 ? 170 : 60, 150], s = arrow(c[0], c[1], c[0] + 130, c[1], 'fb', 9) + arrow(c[0], c[1], c[0] + 130 * Math.cos(a * RAD), c[1] - 130 * Math.sin(a * RAD), 'fb', 9);
  return svg(320, 175, s + arc(c[0], c[1], 32, 0, a, 'arco-a') + (lab ? text(c[0] + 46 * Math.cos(a / 2 * RAD), c[1] - 46 * Math.sin(a / 2 * RAD), lab, 'ta', 'middle') : ''), 'Ángulo formado por dos semirrectas');
};
G.llano = function (a) { // ángulo a y su suplementario x
  var c = [170, 130], s = line(30, 130, 310, 130, 'l') + line(170, 130, 170 + 120 * Math.cos(a * RAD), 130 - 120 * Math.sin(a * RAD), 'l');
  s += arc(c[0], c[1], 34, 0, a, 'arco-a') + arc(c[0], c[1], 26, a, 180, 'arco-b');
  return svg(340, 150, s + text(c[0] + 52 * Math.cos(a / 2 * RAD), c[1] - 46 * Math.sin(a / 2 * RAD), a + '°', 'ta', 'middle') + text(c[0] + 44 * Math.cos((90 + a / 2) * RAD), c[1] - 40 * Math.sin((90 + a / 2) * RAD), 'x', 'tb', 'middle'), 'Dos ángulos que juntos forman una línea recta: ' + a + ' grados y x');
};
G.cruce = function (a) { // dos rectas que se cortan: a y su opuesto por el vértice x
  var c = [170, 90], t = a / 2 * RAD, X = 130 * Math.cos(t), Y = 130 * Math.sin(t), k = Math.min(1, 78 / Y), s = line(c[0] - X * k, c[1] - Y * k, c[0] + X * k, c[1] + Y * k, 'l') + line(c[0] - X * k, c[1] + Y * k, c[0] + X * k, c[1] - Y * k, 'l');
  s += arc(c[0], c[1], 30, -a / 2, a / 2, 'arco-a') + arc(c[0], c[1], 30, 180 - a / 2, 180 + a / 2, 'arco-b');
  return svg(340, 180, s + text(c[0] + 40, c[1] + 5, a + '°', 'ta') + text(c[0] - 42, c[1] + 5, 'x', 'tb', 'end'), 'Dos rectas que se cortan; un ángulo mide ' + a + ' grados y el opuesto es x');
};
/* Triángulo a escala con ángulos A (izquierda) y B (derecha) en la base.
   o.ang: rótulos [A, B, C]; o.lad: rótulos [base, derecho, izquierdo]; o.alt: rótulo de la altura; o.ext: rótulo del ángulo exterior en B */
G.tri = function (A, B, o) {
  var ta = Math.tan(A * RAD), tb = Math.tan(B * RAD), f = B === 90 ? 1 : A === 90 ? 0 : tb / (ta + tb);   // f: posición del pie de la altura en la base
  var h1 = A === 90 ? tb : f * ta, w = Math.min(220, 150 / h1), h = w * h1, off = f < 0 ? -f * w : 0, over = f > 1 ? (f - 1) * w : 0;
  var P = [50 + off, 30 + h], Q = [50 + off + w, 30 + h], R = [50 + off + f * w, 30], g = [(P[0] + Q[0] + R[0]) / 3, (P[1] + Q[1] + R[1]) / 3], s = '';
  function dentro(V, L) { var d = Math.hypot(g[0] - V[0], g[1] - V[1]); return [V[0] + (g[0] - V[0]) * L / d, V[1] + (g[1] - V[1]) * L / d + 5]; }
  if (o.ext) s += line(Q[0], Q[1], Q[0] + 60, Q[1], 'd') + arc(Q[0], Q[1], 22, 0, 180 - B, 'arco-b') + text(Q[0] + 28, Q[1] - 14, o.ext, 'tb');
  s += poly([P, Q, R], 'cel0');
  if (o.alt) s += line(R[0], R[1], R[0], P[1], 'd') + rect(R[0], P[1] - 10, 10, 10, 'recto') + text(R[0] + 6, (R[1] + P[1]) / 2 + 8, o.alt, 'tb');
  if (B === 90) s += rect(Q[0] - 12, Q[1] - 12, 12, 12, 'recto');
  (o.ang || []).forEach(function (l, i) { if (l) { var p = dentro([P, Q, R][i], 38); s += text(p[0], p[1], l, l === 'x' ? 'tb' : 'ta', 'middle'); } });
  (o.lad || []).forEach(function (l, i) {
    if (!l) return;
    var a = [P, Q, R][i], b = [Q, R, P][i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(m[0] - g[0], m[1] - g[1]);
    s += i === 0 ? text(m[0], m[1] + 20, l, 't', 'middle') : text(m[0] + (m[0] - g[0]) / d * 10, m[1] + (m[1] - g[1]) / d * 8 + 4, l, 't', i === 1 ? 'start' : 'end');
  });
  return svg(r(100 + off + w + over + (o.ext ? 20 : 0)), r(h + 60), s, o.desc || 'Triángulo con los datos del enunciado');
};
G.rect = function (b, h, lb, lh) { // rectángulo a escala; rótulos opcionales
  var e = Math.min(220 / b, 130 / h), s = rect(50, 20, b * e, h * e, 'cel1');
  return svg(b * e + 80, h * e + 50, s + text(50 + b * e / 2, h * e + 40, lb, 't', 'middle') + text(42, 25 + h * e / 2, lh, 't', 'end'), 'Rectángulo de ' + lb + ' por ' + lh);
};
G.trapecio = function (B, b, h) {
  var e = Math.min(220 / B, 120 / h), x = 40, y = 30 + h * e, d = (B - b) * e / 3, s = poly([[x, y], [x + B * e, y], [x + d + b * e, 30], [x + d, 30]], 'cel1');
  s += line(x + d, 30, x + d, y, 'd') + rect(x + d, y - 10, 10, 10, 'recto');
  return svg(B * e + 90, h * e + 60, s + text(x + B * e / 2, y + 20, B + ' cm', 't', 'middle') + text(x + d + b * e / 2, 22, b + ' cm', 't', 'middle') + text(x + d + 8, 34 + h * e / 2, h + ' cm', 'tb'), 'Trapecio de bases ' + B + ' y ' + b + ' cm y altura ' + h + ' cm');
};
G.modelo = function (a) { // cuadrado de lado x + a partido en cuatro
  var x = 110, b = 50, s = rect(40, 20, x, x, 'cel1') + rect(40 + x, 20, b, x, 'cel0') + rect(40, 20 + x, x, b, 'cel0') + rect(40 + x, 20 + x, b, b, 'cel2');
  return svg(230, 200, s + text(40 + x / 2, 14, 'x', 't', 'middle') + text(40 + x + b / 2, 14, String(a), 't', 'middle') + text(30, 25 + x / 2, 'x', 't', 'end') + text(30, 25 + x + b / 2, String(a), 't', 'end'), 'Cuadrado de lado x más ' + a + ' dividido en cuatro partes');
};
G.tales = function (a, b, c) { // dos transversales desde O cortadas por paralelas
  var O = [30, 160], t = 32 * RAD, e = 250 / (a + b), p1 = [O[0] + a * e, 160], p2 = [280, 160], q = function (p) { return [O[0] + (p[0] - O[0]) * Math.cos(t), 160 - (p[0] - O[0]) * Math.sin(t)]; }, q1 = q(p1), q2 = q(p2);
  var s = line(O[0], 160, 305, 160, 'l') + line(O[0], 160, O[0] + 280 * Math.cos(t), 160 - 280 * Math.sin(t), 'l') + line(p1[0], p1[1], q1[0], q1[1], 'fa ln') + line(p2[0], p2[1], q2[0], q2[1], 'fa ln');
  return svg(320, 190, s + text((O[0] + p1[0]) / 2, 180, String(a), 't', 'middle') + text((p1[0] + p2[0]) / 2, 180, String(b), 't', 'middle') + text((O[0] + q1[0]) / 2 - 6, (160 + q1[1]) / 2 - 8, String(c), 't', 'end') + text((q1[0] + q2[0]) / 2 - 6, (q1[1] + q2[1]) / 2 - 8, 'x', 'tb', 'end'), 'Dos semirrectas cortadas por dos paralelas; segmentos ' + a + ' y ' + b + ' en una, ' + c + ' y x en la otra');
};

/* ---------- Círculos ---------- */
var CX = 140, CY = 110, R0 = 85;
function P(g, k) { return [CX + (k || R0) * Math.cos(g * RAD), CY - (k || R0) * Math.sin(g * RAD)]; }
function L(a, b, c) { return line(a[0], a[1], b[0], b[1], c || 'l'); }
G.radio = function (t) { return svg(280, 220, circle(CX, CY, R0, 'cel1') + L([CX, CY], P(0), 'fb ln') + circle(CX, CY, 3, 'dot') + text(CX + 42, CY - 8, t, 'tb', 'middle'), 'Círculo de radio ' + t); };
G.inscrito = function (c) { // ángulo central c e inscrito x en el mismo arco
  var A = P(270 - c / 2), B = P(270 + c / 2), V = P(90), O = [CX, CY];
  return svg(280, 220, circle(CX, CY, R0, 'cel0') + L(O, A) + L(O, B) + L(V, A, 'fb ln') + L(V, B, 'fb ln') + circle(CX, CY, 3, 'dot') + arc(CX, CY, 18, 270 - c / 2, 270 + c / 2, 'arco-a') + text(CX, CY + 36, c + '°', 'ta', 'middle') + text(V[0], V[1] + 34, 'x', 'tb', 'middle'), 'Ángulo central de ' + c + ' grados y ángulo inscrito x que abarcan el mismo arco');
};
G.semicirculo = function (a) { // triángulo inscrito con un lado en el diámetro; ángulo a en la izquierda
  var A = P(180), B = P(0), C = P(2 * a);
  return svg(280, 220, circle(CX, CY, R0, 'cel0') + poly([A, B, C], 'cel1') + circle(CX, CY, 3, 'dot') + text(A[0] + 34, CY - 6, a + '°', 'ta', 'middle') + text(B[0] - 26, CY - 6, 'x', 'tb', 'middle') + text(CX, CY + 20, 'diámetro', 'tm', 'middle'), 'Triángulo inscrito en una circunferencia con un lado sobre el diámetro; ángulos ' + a + ' grados y x');
};
G.tangente = function (d, rad) {
  var c = [80, 110], R = 60, D = R * d / rad, k = D > 210 ? 210 / D : 1; R *= k; D *= k;
  var g = Math.acos(rad / d), T = [c[0] + R * Math.cos(g), c[1] - R * Math.sin(g)], E = [c[0] + D, c[1]];
  return svg(320, 190, circle(c[0], c[1], R, 'cel0') + L(c, T, 'fa ln') + L(T, E, 'fb ln') + L(c, E) + circle(c[0], c[1], 3, 'dot') + text((c[0] + T[0]) / 2 - 6, (c[1] + T[1]) / 2 - 6, rad + ' cm', 'ta', 'end') + text((c[0] + E[0]) / 2, c[1] + 20, d + ' cm', 't', 'middle') + text((T[0] + E[0]) / 2 + 8, (T[1] + E[1]) / 2 - 8, 'x', 'tb'), 'Circunferencia de radio ' + rad + ' cm, punto exterior a ' + d + ' cm del centro y segmento tangente x');
};
G.corona = function (R, q) {
  var k = R0 * q / R;
  return svg(280, 220, circle(CX, CY, R0, 'cel1') + circle(CX, CY, k, 'wh') + L([CX, CY], P(0), 'fb ln') + L([CX, CY], P(180, k), 'fa ln') + text(CX + R0 + 6, CY + 5, R + ' cm', 'tb') + text(CX - 2, CY + 19, q + ' cm', 'ta', 'middle'), 'Región sombreada entre dos circunferencias concéntricas de radios ' + R + ' y ' + q + ' cm');
};
G.sector = function (g, rad) {
  return svg(280, 220, circle(CX, CY, R0, 'cel0') + path('M' + CX + ' ' + CY + ' L' + r(P(0)[0]) + ' ' + CY + ' A' + R0 + ' ' + R0 + ' 0 0 0 ' + r(P(g)[0]) + ' ' + r(P(g)[1]) + ' Z', 'cel1') + text(CX + 30 * Math.cos(g / 2 * RAD), CY - 30 * Math.sin(g / 2 * RAD) + 4, g + '°', 'ta', 'middle') + text(CX + 46, CY + 18, rad + ' cm', 't', 'middle'), 'Arco de ' + g + ' grados en una circunferencia de radio ' + rad + ' cm');
};

/* ---------- Cuerpos ---------- */
G.caja = function (a, b, c, u) {
  var e = Math.min(150 / a, 100 / c, 160 / b), w = a * e, h = c * e, d = b * e * 0.45, x = 50, y = 30 + d;
  var s = rect(x, y, w, h, 'cel1') + poly([[x, y], [x + d, y - d], [x + w + d, y - d], [x + w, y]], 'cel0') + poly([[x + w, y], [x + w + d, y - d], [x + w + d, y + h - d], [x + w, y + h]], 'cel0');
  return svg(w + d + 130, y + h + 30, s + text(x + w / 2, y + h + 20, a + ' ' + u, 't', 'middle') + text(x - 6, y + h / 2 + 4, c + ' ' + u, 't', 'end') + text(x + w + d / 2 + 10, y + h - d / 2 + 10, b + ' ' + u, 't'), 'Caja de ' + a + ' por ' + b + ' por ' + c + ' ' + u);
};
function el(cx, cy, rx, ry, c) { return '<ellipse class="' + c + '" cx="' + cx + '" cy="' + cy + '" rx="' + r(rx) + '" ry="' + r(ry) + '"/>'; }
function escala(rad, h) { return Math.min(70 / rad, 130 / h); }
G.cilindro = function (rad, h) {
  var e = escala(rad, h), R = rad * e, H = h * e;
  return svg(260, H + 70, rect(120 - R, 30, 2 * R, H, 'cel0') + el(120, 30 + H, R, R / 4, 'cel0') + el(120, 30, R, R / 4, 'cel1') + line(120, 30, 120 + R, 30, 'fb ln') + text(120 + R + 8, 28, rad + ' cm', 'tb') + text(120 + R + 8, 34 + H / 2, h + ' cm', 't'), 'Cilindro de radio ' + rad + ' cm y altura ' + h + ' cm');
};
G.cono = function (rad, h) {
  var e = escala(rad, h), R = rad * e, H = h * e;
  return svg(260, H + 70, el(120, 30 + H, R, R / 4, 'cel1') + poly([[120 - R, 30 + H], [120 + R, 30 + H], [120, 30]], 'cel0') + line(120, 30, 120, 30 + H, 'd') + line(120, 30 + H, 120 + R, 30 + H, 'fb ln') + text(120 + R + 8, 34 + H, rad + ' cm', 'tb') + text(126, H + 18, h + ' cm', 't'), 'Cono de radio ' + rad + ' cm y altura ' + h + ' cm');
};
G.piramide = function (a, h) {
  var e = Math.min(150 / a, 130 / h), w = a * e, H = h * e, d = w * 0.3, x = 50, y = 30 + H + d, V = [x + (w + d) / 2, 30 + d / 2], A = [x, y], B = [x + w, y], C = [x + w + d, y - d];
  return svg(w + d + 110, y + 30, poly([A, B, V], 'cel1') + poly([B, C, V], 'cel0') + line(V[0], V[1], V[0], y - d / 2, 'd') + text(x + w / 2, y + 20, a + ' cm', 't', 'middle') + text(x + w + d / 2 + 10, y - d / 2 + 10, a + ' cm', 't') + text(V[0] - 6, (V[1] + y) / 2, h + ' cm', 'tb', 'end'), 'Pirámide de base cuadrada de ' + a + ' cm de lado y ' + h + ' cm de altura');
};

/* ---------- Datos y azar ---------- */
G.barras = function (datos, paso, ylab, ymin) { // [[rótulo, valor]…]; el eje vertical empieza en ymin
  ymin = ymin || 0;
  var max = Math.ceil(Math.max.apply(null, datos.map(function (d) { return d[1]; })) / paso) * paso, L0 = 50, B0 = 170, e = 140 / (max - ymin), s = '';
  for (var y = ymin; y <= max; y += paso) s += line(L0, B0 - (y - ymin) * e, L0 + datos.length * 64 + 10, B0 - (y - ymin) * e, 'g') + text(L0 - 8, B0 - (y - ymin) * e + 4, String(y), 'tm', 'end');
  datos.forEach(function (d, i) { var h = (d[1] - ymin) * e; s += rect(L0 + 14 + i * 64, B0 - h, 46, h, 'barra') + text(L0 + 37 + i * 64, B0 + 18, d[0], 'tm', 'middle'); });
  s += line(L0, B0, L0 + datos.length * 64 + 10, B0, 'l');
  return svg(L0 + datos.length * 64 + 30, 205, s + '<text class="tm" text-anchor="middle" transform="translate(14 100) rotate(-90)">' + _.esc(ylab) + '</text>', 'Diagrama de barras de ' + ylab + ': ' + datos.map(function (d) { return d[0] + ' ' + d[1]; }).join(', '));
};
G.bolsa = function (a, b) { // a bolas R (rojas) y b bolas A (azules)
  var s = path('M50 40 Q30 170 60 175 L240 175 Q270 170 250 40 Z', 'cel0');
  for (var i = 0; i < a + b; i++) { var x = 80 + i % 5 * 35, y = 150 - Math.floor(i / 5) * 36; s += circle(x, y, 15, i < a ? 'b2r' : 'b1r') + text(x, y + 5, i < a ? 'R' : 'A', 't', 'middle'); }
  return svg(300, 190, s, 'Bolsa con ' + a + ' bolas rojas (R) y ' + b + ' bolas azules (A)');
};
G.caja5 = function (q) { // diagrama de caja: mínimo, Q1, mediana, Q3, máximo
  var e = 280 / (q[4] - q[0]), X = function (v) { return 30 + (v - q[0]) * e; }, s = line(X(q[0]), 60, X(q[1]), 60, 'l') + line(X(q[3]), 60, X(q[4]), 60, 'l') + rect(X(q[1]), 35, X(q[3]) - X(q[1]), 50, 'cel1') + line(X(q[2]), 35, X(q[2]), 85, 'fb ln');
  q.forEach(function (v, i) { if (i === 0 || i === 4) s += line(X(v), 48, X(v), 72, 'l'); s += text(X(v), 108, String(v), 't', 'middle'); });
  return svg(340, 120, s, 'Diagrama de caja con los valores ' + q.join(', '));
};
G.nube = function (f, xlab, ylab) {
  var s = line(50, 170, 320, 170, 'l') + line(50, 170, 50, 15, 'l'), ruido = [8, -14, 11, -6, 15, -10, 5, -13, 9, -4];
  for (var i = 0; i < 10; i++) s += circle(70 + i * 25, 170 - f(i) - ruido[i] * 0.8, 4.5, 'pfill');
  return svg(340, 200, s + text(185, 192, xlab, 't', 'middle') + '<text class="t" text-anchor="middle" transform="translate(30 92) rotate(-90)">' + _.esc(ylab) + '</text>', 'Diagrama de dispersión de ' + ylab + ' contra ' + xlab);
};
G.onda = function (f, ymin, ymax, desc) { // función trigonométrica entre 0° y 360°
  var pts = [];
  for (var g = 0; g <= 360; g += 5) pts.push([g, f(g * RAD)]);
  return F.grafica({ xmax: 360, xstep: 90, ymin: ymin, ymax: ymax, ystep: 1, xlab: 'x (grados)', ylab: 'y', series: [{ pts: pts }], alt: desc || 'Gráfica de una función trigonométrica entre 0 y 360 grados' });
};

module.exports = G;
