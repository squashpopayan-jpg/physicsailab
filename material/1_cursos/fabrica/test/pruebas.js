/* node test/pruebas.js — comprueba el motor de cálculo y las moléculas contra datos publicados y casos límite */
const F = require('../src/motor.js'), M = require('../src/moleculas.js');
let ok = 0, mal = 0;
const si = (n, c, v) => { if (c) ok++; else { mal++; console.log('FALLA', n, v === undefined ? '' : v); } };
const cerca = (n, a, b, t) => si(n, Math.abs(a - b) <= t, `${a} ≠ ${b} ± ${t}`);

/* ── bola ── */
const r = F.mezcla(F.RECETA);
cerca('masa de la bola (WSF 24 ± 1 g)', r.masaBola, 24, 1); cerca('rigidez (WSF 3,2 ± 0,4 N/mm)', r.k, 3.2, 0.4);
si('rebote a 45 °C del doble amarillo (25–30 %)', r.r45 >= 25 && r.r45 <= 30, r.r45); si('rebote a 23 °C (≥ 12 %)', r.r23 >= 12, r.r23);
cerca('volumen de pared + aire = esfera', F.volPared + F.volAire, Math.PI * 64 / 6, 1e-9);
const blanda = F.mezcla({ ...F.RECETA, negro: 0, caolin: 0 }); si('sin cargas: más blanda, más liviana y rebota más', blanda.k < r.k && blanda.masaBola < r.masaBola && blanda.r45 > r.r45);
si('más azufre: más rígida', F.mezcla({ ...F.RECETA, azufre: 3 }).k > r.k);
si('1100 psi, 140–160 °C y 12 min curan la pared', [140, 150, 160].every((T) => F.curaCaucho(T, 12) > 0.75) && F.curaCaucho(120, 12) < 0.3);
cerca('la pared llega a la temperatura del molde', F.tempCentro(600, 150), 150, 0.5); cerca('la pared arranca a temperatura ambiente', F.tempCentro(0, 150), 25, 1e-9);
si('curado creciente con el tiempo', F.curaCaucho(150, 4) < F.curaCaucho(150, 8) && F.curaCaucho(150, 8) < F.curaCaucho(150, 12));
const p = F.pellet(r.rho, 22, 8); cerca('dos pellets con 8 % de sobra', 2 * p.masa, r.masaBola * 1.08, 1e-9); cerca('largo del pellet', p.largo * Math.PI * 121, p.vol * 1000, 1e-6);
cerca('1100 psi sobre una cavidad de 40 mm', F.fuerzaCavidad(1100 * F.PSI), 9.53, 0.02);
cerca('aire a 45 °C (Gay-Lussac)', F.presionAire(45) / 101.325, 318.15 / 296.15, 1e-9); cerca('moléculas de aire', F.moleculasAire() / 1e20, 3.85, 0.05);
for (const [id, b] of Object.entries(F.BOLAS)) { const m = F.rebote(id, 45); si('rebote WSF ' + id, m >= b.r45[0] && m <= b.r45[1] && Math.abs(F.rebote(id, 23) - b.r23) < 1e-9, m); }
const V0 = F.volPared * 500; si('el nivel sube al bajar el macho', F.nivel(V0, 20) < F.nivel(V0, 5)); cerca('molde cerrado: el caucho llena el casco', F.nivel(V0, 0), 0, 0.3);
cerca('red: módulo sin estirar', F.tension(200, 1), 0, 1e-12); si('más puentes: más rígida', F.moduloG(50) > F.moduloG(400));

/* ── fibra y laminado ── */
cerca('mecha de 12K (Toray T700S: 800 g/km)', F.mecha(12).tex, 800, 40); cerca('E1 al 60 % (Toray: 134 GPa)', F.capa(0.6).E1, 134, 7);
cerca('35 % de resina → volumen de fibra', F.volFibra(0.35), 0.557, 0.003);
const c = F.capa(0.58), L = (a) => F.laminado(a.map((x) => [x, 0.1]), c);
cerca('laminado a 0° = E1', L([0, 0]).Ex, c.E1, 1e-6); cerca('laminado a 90° = E2', L([90, 90]).Ex, c.E2, 1e-6); cerca('cortante a 0° = G12', L([0]).Gxy, c.G12, 1e-6);
const iso = L([0, 45, -45, 90]), nu = iso.Ex / (2 * iso.Gxy) - 1; cerca('cuasi-isótropo: Ex = Ey', iso.Ex, iso.Ey, 1e-6); si('cuasi-isótropo: ν entre 0,25 y 0,35', nu > 0.25 && nu < 0.35, nu);
si('apilado de 11 capas: 4 a +θ, 4 a −θ y 3 a 0°', F.apilado(11, 30).join() === '30,-30,0,30,-30,0,30,-30,0,30,-30'); si('±45° da la mayor rigidez a torsión', L([45, -45]).Gxy > L([30, -30]).Gxy && L([30, -30]).Gxy > L([0, 0]).Gxy);
for (const [T, t, f] of [[160, 12, 'HEAD'], [150, 25, 'US7867428'], [130, 120, 'Toray']]) cerca('curado epoxi ' + f, F.curaEpoxi(T, t), 0.95, 0.03);
cerca('poro a 10 bar (Boyle)', F.burbuja(10) ** 3 * 11, 1, 1e-9); si('Tg sube con el curado', F.tgEpoxi(0.95) > 110 && F.tgEpoxi(0) === -15, F.tgEpoxi(0.95));

/* ── raqueta ── */
for (const id in F.FORMAS) {
  const m = F.marco(id); si('área ≤ 500 cm² ' + id, m.area <= 500 && m.area > 450, m.area); si('ancho ≤ 215 mm ' + id, m.ancho <= 215, m.ancho); si('largo ≤ 686 mm ' + id, m.largo <= 686 && m.largo > 680, m.largo);
  for (const k of [0, 0.3, 0.7, 1]) { const h = F.horquilla(id, k); let s = 0; for (let i = 1; i < h.length; i++) s += Math.hypot(h[i].x - h[i - 1].x, h[i].y - h[i - 1].y); cerca(`longitud del tubo ${id} k=${k}`, s, m.L, 1.5); }
  const h = F.horquilla(id, 1), a = h[0], b = h[h.length - 1]; cerca('la horquilla cierra en el mango ' + id, b.x - a.x, 2 * F.XS, 1.6); cerca('termina en y = 0 ' + id, b.y, 0, 2);
  for (const pt in F.PATRONES) for (const ab of [false, true]) {
    const q = F.cordaje(id, pt, ab), [x, y] = F.PATRONES[pt]; si(`cuerda ≤ 390 mm ${id} ${pt}`, q.masLarga <= 390, q.masLarga); si('número de cuerdas ' + pt, q.largas.length === x && q.cruz.length === y);
    const fi = F.ficha({ forma: id, patron: pt, abanico: ab, capas: 11, punta: 1, calibre: 1.2, grip: 'pu' }); si(`norma WSF ${id} ${pt}`, fi.ok && fi.masa < 255, fi.masa); si('marco 100–160 g', fi.desnudo > 100 && fi.desnudo < 160, fi.desnudo);
  }
}
const q = { forma: 'lagrima', patron: '14x18', capas: 11, punta: 0, calibre: 1.2, grip: 'pu', tension: 11 };
si('refuerzo de punta corre el balance hacia la cabeza', F.ficha({ ...q, punta: 4 }).balance > F.ficha(q).balance); si('malla: nota entre 300 y 900 Hz y sube con la tensión', F.malla(q).hz > 300 && F.malla(q).hz < 900 && F.malla({ ...q, tension: 13 }).hz > F.malla(q).hz);
{ const a = F.ficha({ ...q, wr: 28 }), b = F.ficha({ ...q, wr: 45 }); si('más resina: marco más pesado con la misma fibra', b.desnudo > 1.2 * a.desnudo && Math.abs(a.fibra - b.fibra) < 0.01, [a.desnudo, b.desnudo]); }

/* ── moléculas ── */
const val = { H: 1, C: 4, N: 3, O: 2, S: 2 };
function molecula(n, m, kp, ko, extremos, v4 = []) {
  const pos = (i) => m.a[i][kp], vivos = m.a.map((x) => !!x[kp]); let lib = 0;
  m.a.forEach((x, i) => { if (!vivos[i]) return; const s = m.b.filter((b) => (b[0] === i || b[1] === i) && b[ko] > 0).reduce((t, b) => t + b[ko], 0); if (Math.abs(s - val[x.e]) > 0.02 && !v4.includes(i)) lib++; });
  si(n + ': valencias', lib <= extremos, lib);
  for (const b of m.b) if (b[ko] > 0) { const d = M.dist(pos(b[0]), pos(b[1])), e = m.a[b[0]].e + m.a[b[1]].e; const [x, y] = { HH: [0, 9], CC: [1.3, 1.6], CH: [1.0, 1.15], CN: [1.1, 1.5], NC: [1.1, 1.5], CO: [1.18, 1.46], OC: [1.18, 1.46], NH: [0.95, 1.06], OH: [0.92, 1.0] }[e] || [0, 3]; si(`${n}: longitud ${e}`, d >= x && d <= y, d.toFixed(3)); }
}
for (const t of ['cis', 'trans']) { const m = M.poliisopreno(6, t); molecula('poliisopreno ' + t, m, 'p1', 2, 2); si('fórmula C5H8 ' + t, m.a.filter((x) => x.e === 'C').length === 30 && m.a.filter((x) => x.e === 'H').length === 48, m.a.length); }
const bu = M.butilo(8, 4); molecula('butilo', bu, 'p1', 2, 2);
const pn = M.pan(6); molecula('acrilonitrilo', pn, 'm', 2, 0); molecula('PAN', pn, 'c', 3, 2); si('fórmula C3H3N', pn.a.filter((x) => x.e === 'H').length === 18 && pn.a.filter((x) => x.e === 'N').length === 6);
const ep = M.epoxi(); molecula('epoxi antes', ep, 'p0', 3, 0); molecula('epoxi después', ep, 'p1', 2, 0);
const ny = M.nailon(2, 3); si('nailon: puentes de hidrógeno de 1,6 a 2,1 Å', ny.hb.length > 4 && ny.hb.every(([i, j]) => { const d = M.dist(ny.a[i].p, ny.a[j].p); return d > 1.6 && d < 2.1; }), ny.hb.length);
const s8 = M.s8(); s8.b.forEach((b) => cerca('S–S en S₈', M.dist(s8.a[b[0]].p, s8.a[b[1]].p), 2.055, 0.01));
for (const [x, d] of [[1, 2.79], [2, 3.95], [4, 5.8]]) { const A = [0, d / 2, 0], B = [0, -d / 2, 0], s = [A, ...M.puente(A, B, x), B]; s.forEach((v, i) => i && cerca(`puente de ${x} S, enlace ${i}`, M.dist(s[i - 1], v), i === 1 || i === x + 1 ? 1.82 : 2.05, 0.08)); }
const gr = M.grafeno(5, 4); gr.b.forEach((b) => cerca('C–C grafeno', M.dist(gr.a[b[0]].p, gr.a[b[1]].p), 1.42, 0.01));
for (const s in M.ELEM) { const e = M.ELEM[s]; si('electrones = Z en ' + s, e.k.reduce((a, b) => a + b, 0) === e.Z); }

console.log(`${ok} pruebas correctas, ${mal} fallas`); process.exit(mal ? 1 : 0);
