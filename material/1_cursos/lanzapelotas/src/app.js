(() => {
const $ = (s) => document.getElementById(s);
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const cop = (n) => '$' + Math.round(n).toLocaleString('es-CO');
const num = (n, d = 1) => n.toLocaleString('es-CO', { maximumFractionDigits: d, minimumFractionDigits: d });
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } } };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let kf = store.get('lz-kf', 3);

function sliders(host, defs, state, onChange) {
  for (const [key, label, min, max, step, fmt] of defs) {
    const l = document.createElement('label'); l.className = 's';
    l.innerHTML = `<span>${label}</span><output></output><input id="r_${host.id}_${key}" type="range" min="${min}" max="${max}" step="${step}">`;
    const i = l.querySelector('input'), o = l.querySelector('output');
    i.value = state[key]; o.textContent = fmt(+state[key]);
    i.oninput = () => { state[key] = +i.value; o.textContent = fmt(state[key]); onChange(); };
    host.appendChild(l);
  }
  return () => defs.forEach(([key, , , , , fmt]) => { const i = $(`r_${host.id}_${key}`); i.value = state[key]; i.previousElementSibling.textContent = fmt(+state[key]); });
}
function select(host, label, options, value, onChange) {
  const l = document.createElement('label'); l.className = 's';
  l.innerHTML = `<span>${label}</span><span></span><select>${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`;
  const s = l.querySelector('select'); s.value = value; s.onchange = () => onChange(s.value); host.appendChild(l);
}
const readout = (el, rows) => { el.innerHTML = rows.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join(''); };
function ctx2d(cv) {
  const w = cv.clientWidth, h = cv.clientHeight, r = devicePixelRatio || 1;
  cv.width = w * r; cv.height = h * r; const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  g.font = '11px ' + (css('--fm') || 'monospace'); return [g, w, h];
}
function chart(cv, series, { xl, yl, xmax, ymax }) {
  const [g, w, h] = ctx2d(cv), L = 46, B = 24, T = 10;
  const X = (x) => L + x / xmax * (w - L - 10), Y = (y) => h - B - y / ymax * (h - B - T);
  g.strokeStyle = css('--line'); g.fillStyle = css('--soft');
  for (let i = 0; i <= 4; i++) { const y = ymax * i / 4, x = xmax * i / 4; g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(w - 10, Y(y)); g.stroke(); g.textAlign = 'right'; g.fillText(Math.round(y), L - 6, Y(y) + 4); g.textAlign = 'center'; g.fillText(+x.toFixed(1), X(x) - (i === 4 ? 8 : 0), h - 9); }
  g.textAlign = 'left'; g.fillText(yl, L + 4, T + 8); g.textAlign = 'right'; g.fillText(xl, w - 40, h - B - 5);
  for (const [pts, color] of series) { g.strokeStyle = css(color); g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke(); }
}
function whenVisible(el, tick) {                       // anima solo en pantalla
  let on = false, id = 0;
  const loop = (t) => { if (!on) return; tick(t / 1000); id = requestAnimationFrame(loop); };
  new IntersectionObserver((es) => { on = es[0].isIntersecting; cancelAnimationFrame(id); if (on) id = requestAnimationFrame(loop); }).observe(el);
}

/* ---------- cabecera ---------- */
const gapNom = DIM.gap / 1000;
const vmax = nip({ rpmTop: 6000, rpmBot: 6000, gap: gapNom, kf }).v;
const total = (rows) => rows.reduce((s, r) => s + r.qty * r.price, 0);
readout($('figs'), []);
$('figs').innerHTML = [[`≈${Math.round(vmax * 3.6)} km/h`, 'velocidad máxima calculada'], ['25', 'pelotas en la tolva'], ['2 a 10 s', 'intervalo'], ['±efecto', 'cortado y liftado'], [cop(total(BOM.filter((r) => !r.opt))), 'materiales sin opcionales']].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('');

/* ---------- 3D: anatomía ---------- */
const hasGL = (() => { try { return !!document.createElement('canvas').getContext('webgl'); } catch { return false; } })() && typeof THREE !== 'undefined';
const ids = Object.keys(PARTS);
$('partList').innerHTML = ids.map((id, i) => `<tr><td class="n">${i + 1}</td><td><button data-id="${id}" style="text-transform:none;border:0;padding:0;text-align:left;font:500 14px var(--fb)">${PARTS[id][1]}</button></td></tr>`).join('');
let A = null, selected = null;
const hidden = new Set();
function showInfo(id) {
  selected = id;
  const p = id && PARTS[id];
  $('info').innerHTML = p ? `<h3 style="margin-top:0">${ids.indexOf(id) + 1}. ${p[1]}</h3><p>${p[2]}</p>` : '<h3 style="margin-top:0">Recorrido de la pelota</h3><p>Tolva → rotor → rampa → mordida entre ruedas → boca. Pulse «Poner en marcha» para verlo.</p>';
  if (A) { for (const [pid, g] of Object.entries(A.m.parts)) g.traverse((o) => { if (o.isMesh && o.material.emissive) { o.userData.mat ??= o.material; o.material = o.userData.mat; if (pid === id) { o.material = o.userData.mat.clone(); o.material.emissive.set(0x8a1020); } } }); A.touch(); }
  document.querySelectorAll('.pin').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
}
$('partList').onclick = (e) => { const id = e.target.dataset.id; if (id) showInfo(id); };
if (hasGL) {
  const pins = ids.map((id, i) => { const b = document.createElement('button'); b.className = 'pin'; b.dataset.id = id; b.textContent = i + 1; b.setAttribute('aria-label', PARTS[id][1]); b.onclick = () => showInfo(id); $('pins').appendChild(b); return b; });
  let showPins = innerWidth > 600, centers = null;
  $('bPins').setAttribute('aria-pressed', showPins);
  A = viewer(THREE, $('c3d'), {
    onPick: showInfo,
    onFrame: (a) => {
      if (!centers) { centers = ids.map((id) => new THREE.Box3().setFromObject(a.m.parts[id]).getCenter(new THREE.Vector3()).sub(a.m.parts[id].position)); centers[ids.indexOf('wheelB')].y -= 30; centers[ids.indexOf('wheelT')].y += 30; }
      const w = a.canvas.clientWidth, h = a.canvas.clientHeight, v = new THREE.Vector3();
      pins.forEach((b, i) => {
        const g = a.m.parts[ids[i]]; v.copy(centers[i]).add(g.position); const cut = a.renderer.clippingPlanes.some((p) => p.distanceToPoint(v) < -20);
        v.project(a.cam); b.hidden = !showPins || !g.visible || cut || Math.abs(v.x) > 1 || Math.abs(v.y) > 1;
        b.style.left = (v.x + 1) / 2 * w + 'px'; b.style.top = (1 - v.y) / 2 * h + 'px';
      });
    },
  });
  const press = (b, v) => b.setAttribute('aria-pressed', v);
  $('bPlay').onclick = (e) => { A.playing = !A.playing; press(e.target, A.playing); A.m.flying.visible = A.playing; if (A.playing) { A.m.explode(0); $('rEx').value = 0; $('oEx').textContent = '0 %'; } A.touch(); };
  let xray = false;
  $('bX').onclick = (e) => { xray = !xray; press(e.target, xray); showInfo(null); A.m.root.traverse((o) => { if (!o.isMesh) return; const m = o.material; m.userData.base ??= [m.transparent, m.opacity, m.depthWrite]; const solid = ['wheelT', 'wheelB', 'motorT', 'motorB'].includes(o.userData.id) || !o.userData.id; const [t, op, dw] = m.userData.base; m.transparent = xray && !solid ? true : t; m.opacity = xray && !solid ? Math.min(op, 0.22) : op; m.depthWrite = xray && !solid ? false : dw; m.needsUpdate = true; }); A.touch(); };
  $('bPins').onclick = (e) => { showPins = !showPins; press(e.target, showPins); A.touch(); };
  $('bZin').onclick = () => { A.view.d *= 0.82; A.touch(); };
  $('bZout').onclick = () => { A.view.d *= 1.2; A.touch(); };
  $('bSide').onclick = () => { Object.assign(A.view, { th: 0, ph: Math.PI / 2 }); A.touch(); };
  $('bIso').onclick = () => { Object.assign(A.view, { th: 0.65, ph: 1.2, d: 1500 }); A.touch(); };
  $('rEx').oninput = (e) => { A.m.explode(e.target.value / 100); $('oEx').textContent = e.target.value + ' %'; A.view.d = 1500 + e.target.value * 7; A.touch(); };
  $('rCut').oninput = (e) => {
    const k = +e.target.value, z = 115 - k * 1.7;                 // plano que avanza desde el frente
    A.renderer.clippingPlanes = k ? [new THREE.Plane(new THREE.Vector3(0, 0, -1), z)] : [];
    $('oCut').textContent = k ? `z = ${Math.round(z)} mm` : 'sin corte'; A.touch();
  };
  for (const [key, name] of Object.entries(LAYERS)) {
    const b = document.createElement('button'); b.textContent = name; press(b, true);
    b.onclick = () => { const off = !hidden.has(key); off ? hidden.add(key) : hidden.delete(key); press(b, !off); ids.forEach((id) => { if (PARTS[id][0] === key) A.m.parts[id].visible = !off; }); A.touch(); };
    $('layers').appendChild(b);
  }
} else { document.querySelectorAll('#c3d,#cStep').forEach((c) => c.replaceWith(Object.assign(document.createElement('p'), { textContent: 'Este navegador no pudo iniciar los gráficos 3D. El texto y los planos siguen disponibles.' }))); }
showInfo(null);

/* ---------- simulador 1: mordida ---------- */
const N = { rpmTop: 4000, rpmBot: 3500, gap: DIM.gap, D: 100, mu: 0.9, kf };
let nipRes, nipT0 = 0;
function runNip() {
  nipRes = nip({ ...N, gap: N.gap / 1000, D: N.D / 1000, trace: true });
  const r = nipRes;
  readout($('nipRead'), r.stuck ? [['Atasco', r.reason + ': apriete menos o aumente μ']] : [
    [num(r.v * 3.6, 0) + ' km/h', `salida (${num(r.v)} m/s)`], [num(Math.abs(r.spin), 0) + ' rev/s', r.spin > 0.5 ? 'liftado' : r.spin < -0.5 ? 'cortado' : 'sin efecto'],
    [num(r.tc * 1000) + ' ms', 'en contacto'], [num(r.Nmax, 0) + ' N', 'normal máxima por rueda'], [num(r.rpmTopAfter, 0) + ' / ' + num(r.rpmBotAfter, 0), 'rpm justo después'], [num(r.Eball) + ' de ' + num(r.Ewheels) + ' J', 'energía a la pelota / sacada a las ruedas'],
  ]);
  const t = r.trace || [], ideal = (N.rpmTop + N.rpmBot) / 2 * RPM * N.D / 2000;
  chart($('cNipPlot'), [[t.map((p) => [p.t * 1000, p.v]), '--dot'], [t.length ? [[0, ideal], [r.tc * 1000, ideal]] : [], '--red']], { xl: 'ms', yl: 'v (m/s) · rojo: borde de rueda', xmax: Math.max(1, (r.tc || 0.01) * 1000), ymax: Math.max(5, ideal * 1.2) });
}
sliders($('nipCtl'), [
  ['rpmTop', 'Rueda superior', 0, 6000, 100, (v) => v + ' rpm'], ['rpmBot', 'Rueda inferior', 0, 6000, 100, (v) => v + ' rpm'],
  ['gap', 'Separación', 26, 40, 1, (v) => v + ' mm'], ['D', 'Diámetro de rueda', 80, 125, 5, (v) => v + ' mm'],
  ['mu', 'Fricción μ', 0.2, 1.3, 0.05, (v) => num(v, 2)], ['kf', 'Rigidez dinámica k_f', 1, 8, 0.1, (v) => num(v)],
], N, runNip);
$('nipCtl').insertAdjacentHTML('beforeend', '<p class="by">La animación va unas 300 veces más lenta que la realidad.</p>');
function drawNip(t) {
  const [g, w, h] = ctx2d($('cNip')), sc = Math.min(w / 200, h / 236), X = (mm) => w / 2 + mm * sc, Y = (mm) => h / 2 - mm * sc;
  const R = N.D / 2, c = R + N.gap / 2, tr = nipRes.trace || [];
  const T = (nipRes.tc || 0.008) * 300, ph = reduce ? 0.5 : ((t - nipT0) % (T + 1)) / T;
  let x, v = 0, p = null;
  if (!tr.length) x = -45;
  else if (ph < 1) { p = tr[Math.min(tr.length - 1, Math.floor(ph * tr.length))]; x = p.x * 1000; v = p.v; }
  else x = tr[tr.length - 1].x * 1000 + (ph - 1) * 90;
  const squeeze = Math.max(0, 20 - (Math.hypot(x, c) - R));
  g.save(); g.translate(0, 0);
  for (const [s, rpm] of [[1, N.rpmTop], [-1, N.rpmBot]]) {
    g.fillStyle = css('--dot'); g.beginPath(); g.arc(X(0), Y(s * c), R * sc, 0, 7); g.fill();
    g.fillStyle = css('--panel'); g.beginPath(); g.arc(X(0), Y(s * c), R * 0.5 * sc, 0, 7); g.fill();
    const a = s * t * rpm / 1500;
    g.strokeStyle = css('--ink'); g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), Y(s * c)); g.lineTo(X(R * 0.5 * Math.cos(a)), Y(s * c + R * 0.5 * Math.sin(a))); g.stroke();
  }
  const om = tr.length ? nipRes.om || 0 : 0, rot = Math.sign(om) * Math.min(6, Math.abs(om) / 30) * t;
  g.fillStyle = '#14161a'; g.beginPath(); g.ellipse(X(x), Y(0), (20 + squeeze * 0.5) * sc, (20 - squeeze) * sc, 0, 0, 7); g.fill();
  g.fillStyle = '#f2b705'; g.beginPath(); g.arc(X(x) + 12 * sc * Math.cos(rot), Y(0) + 12 * sc * Math.sin(rot) * (20 - squeeze) / 20, 2.5 * sc, 0, 7); g.fill();
  const arrow = (x0, y0, dx, dy, color) => { if (Math.hypot(dx, dy) < 3) return; const a = Math.atan2(dy, dx); g.strokeStyle = g.fillStyle = css(color); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx, y0 + dy); g.stroke(); g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x0 + dx - 8 * Math.cos(a - 0.45), y0 + dy - 8 * Math.sin(a - 0.45)); g.lineTo(x0 + dx - 8 * Math.cos(a + 0.45), y0 + dy - 8 * Math.sin(a + 0.45)); g.fill(); };
  if (p && p.N > 0) for (const s of [1, -1]) {
    const d = Math.hypot(x, c), nx = x / d, ny = -s * c / d, px = X(x - nx * 18), py = Y(-ny * 18);
    arrow(px, py, nx * p.N * 0.3, -ny * p.N * 0.3, '--red');
    const F = s > 0 ? p.F1 : p.F2; arrow(px, py, c / d * F * 0.5, -s * x / d * F * 0.5, '--ok');
  }
  g.restore();
  g.fillStyle = css('--soft'); g.fillText('rojo: fuerza normal · verde: fricción', 8, 16); g.fillText(`v = ${num(v)} m/s`, 8, h - 8);
}
runNip(); whenVisible($('cNip'), drawNip);

/* ---------- simulador 2: motores ---------- */
const M = { mot: 'rapido', rpm: 4000, T: 4 };
function runMotor() {
  const mot = MOTORS[M.mot], dutyT = Math.min(1, dutyFor(M.rpm, mot)), dt = 0.002, tEnd = 3 + 4 * M.T;
  let w = 0, duty = 0, next = 3 + M.T, peak = 0, charge = 0, tUp = null, drop = 0, tRec = null, tHit = 0, pre = 0, ballsE = 0;
  const pts = [];
  for (let t = 0, k = 0; t < tEnd; t += dt, k++) {
    duty = Math.min(dutyT, duty + dt * 0.4);                  // misma rampa suave del programa
    const q = motorStep(w, duty, dt, mot); w = q.w; peak = Math.max(peak, q.i);
    if (t > 3) charge += 2 * duty * q.i * dt;
    if (tUp === null && w > 0.95 * M.rpm * RPM) tUp = t;
    if (t >= next && w > 0) {
      pre = w / RPM; const r = nip({ rpmTop: pre, rpmBot: pre, gap: gapNom, kf });
      if (!r.stuck) { w = r.rpmTopAfter * RPM; drop = pre - r.rpmTopAfter; ballsE = r.Ewheels; tHit = t; tRec = null; }
      next += M.T;
    }
    if (tHit && tRec === null && w / RPM > pre - 0.1 * drop) tRec = t - tHit;
    if (k % 10 === 0) pts.push([t, w / RPM]);
  }
  const amps = charge / (tEnd - 3), hours = 12 * 0.5 / Math.max(0.1, amps + 0.2);
  chart($('cMot'), [[pts, '--dot'], [[[0, M.rpm], [tEnd, M.rpm]], '--red']], { xl: 's', yl: 'rpm de cada rueda', xmax: tEnd, ymax: Math.max(M.rpm * 1.2, 1000) });
  const reachable = dutyFor(M.rpm, mot) <= 1;
  readout($('motRead'), [
    [reachable && tUp !== null ? num(tUp) + ' s' : 'no llega', 'arranque hasta 95 %'], [num(drop, 0) + ' rpm', 'caída por pelota'],
    [tRec !== null ? num(tRec, 2) + ' s' : '> intervalo', 'recupera el 90 %'], [num(Math.round(dutyT * 255), 0), 'PWM necesario (0–255)'],
    [num(peak) + ' A', 'pico por motor'], [num(amps) + ' A', 'media de la batería (2 motores)'], [num(hours) + ' h', 'autonomía teórica; la real será menor'], [num(ballsE) + ' J', 'energía por pelota'],
  ]);
}
select($('motCtl'), 'Motor', Object.entries(MOTORS).map(([k, m]) => [k, m.name]), M.mot, (v) => { M.mot = v; runMotor(); });
sliders($('motCtl'), [['rpm', 'Rpm deseadas', 1000, 6000, 100, (v) => v + ' rpm'], ['T', 'Intervalo', 2, 10, 0.5, (v) => num(v) + ' s']], M, runMotor);
runMotor();

/* ---------- simulador 3: cancha ---------- */
const C = { ...DRILLS[0], T: 35, ball: 'doble', alt: 1760 };
let F, fStart = 0;
function settings(v, spin) {                              // rpm de cada rueda para lograr v y efecto
  const du = spin * 2 * Math.PI * 2 * 0.017 / (DIM.wheelD / 2000) / RPM;
  const out = (m) => nip({ rpmTop: Math.max(0, m + du / 2), rpmBot: Math.max(0, m - du / 2), gap: gapNom, kf }).v;
  if (out(6000 - Math.abs(du) / 2) < v - 0.3) return null;
  let lo = 200, hi = 6000;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (out(m) < v) lo = m; else hi = m; }
  return [Math.round((lo + du / 2) / 50) * 50, Math.round((lo - du / 2) / 50) * 50];
}
function runCourt() {
  F = flight(C); fStart = performance.now() / 1000;
  const s = settings(C.v, C.spin);
  readout($('courtRead'), [
    [F.fault ? 'Falta' : 'Válida', F.fault || 'trayectoria jugable'], [F.front ? num(F.front.y, 2) + ' m' : '—', 'altura en el frontis'],
    [F.floor ? `${num(F.floor.x)} · ${num(F.floor.z)} m` : '—', '1.er bote: desde izq. · desde frontis'], [F.floor ? num(F.floor.t, 2) + ' s' : '—', 'tiempo hasta el bote'],
    [s ? `${s[0]} / ${s[1]}` : 'fuera de alcance', 'rpm sup. / inf.'], [num(F.e, 2), 'restitución'],
  ]);
  if (reduce) drawCourt(1e9);
}
function drawCourt(now) {
  const el = now - fStart, n = F.path.length, i = reduce ? n - 1 : Math.min(n - 1, Math.floor((el % (F.t + 0.8)) / 0.008));
  const lines = (g, pts, map) => { g.strokeStyle = css('--dot'); g.lineWidth = 2.5; g.beginPath(); pts.forEach((p, k) => { const [x, y] = map(p); k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  const ball = (g, [x, y]) => { g.fillStyle = css('--ink'); g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); };
  { const [g, w, h] = ctx2d($('cTop')), sc = Math.min((w - 20) / COURT.w, (h - 30) / COURT.l), x0 = (w - COURT.w * sc) / 2, y0 = 22;
    const P = (x, z) => [x0 + x * sc, y0 + z * sc], seg = (a, b) => { g.beginPath(); g.moveTo(...P(...a)); g.lineTo(...P(...b)); g.stroke(); };
    g.fillStyle = css('--floor'); g.fillRect(x0, y0, COURT.w * sc, COURT.l * sc);
    g.strokeStyle = css('--red'); g.lineWidth = 2; g.strokeRect(x0, y0, COURT.w * sc, COURT.l * sc);
    seg([0, COURT.short], [COURT.w, COURT.short]); seg([COURT.w / 2, COURT.short], [COURT.w / 2, COURT.l]);
    seg([0, COURT.short + COURT.box], [COURT.box, COURT.short + COURT.box]); seg([COURT.box, COURT.short], [COURT.box, COURT.short + COURT.box]);
    seg([COURT.w - COURT.box, COURT.short + COURT.box], [COURT.w, COURT.short + COURT.box]); seg([COURT.w - COURT.box, COURT.short], [COURT.w - COURT.box, COURT.short + COURT.box]);
    g.fillStyle = css('--soft'); g.textAlign = 'center'; g.fillText('FRONTIS (vista desde arriba)', w / 2, 14);
    lines(g, F.path, (p) => P(p[0], p[2]));
    for (const q of F.hits.filter((q) => q.name === 'piso')) { g.strokeStyle = css('--red'); g.beginPath(); g.arc(...P(q.x, q.z), 7, 0, 7); g.stroke(); }
    const [mx, my] = P(C.x, C.z), a = C.az * Math.PI / 180;
    g.save(); g.translate(mx, my); g.rotate(a); g.fillStyle = css('--ink'); g.fillRect(-8, -6, 16, 16); g.fillRect(-3, -15, 6, 10); g.restore();
    ball(g, P(F.path[i][0], F.path[i][2])); }
  { const [g, w, h] = ctx2d($('cSide')), sc = Math.min((w - 24) / COURT.l, (h - 26) / 6), x0 = (w - COURT.l * sc) / 2, y0 = h - 18;
    const P = (z, y) => [x0 + z * sc, y0 - y * sc], seg = (a, b, c, lw = 2) => { g.strokeStyle = css(c); g.lineWidth = lw; g.beginPath(); g.moveTo(...P(...a)); g.lineTo(...P(...b)); g.stroke(); };
    seg([0, 0], [COURT.l, 0], '--soft'); seg([0, 0], [0, 5.6], '--ink', 3); seg([COURT.l, 0], [COURT.l, 3.5], '--ink', 3);
    seg([0, COURT.tin], [0.25, COURT.tin], '--red', 4); seg([0, COURT.serv], [0.25, COURT.serv], '--red'); seg([0, COURT.out], [COURT.l, COURT.back], '--red', 1);
    seg([COURT.short, 0], [COURT.short, 0.12], '--red');
    g.fillStyle = css('--soft'); g.fillText('vista lateral · frontis a la izquierda', x0 + 6, 12);
    lines(g, F.path, (p) => P(p[2], p[1]));
    g.fillStyle = css('--ink'); g.fillRect(P(C.z, C.y)[0] - 6, P(C.z, C.y)[1] - 5, 12, C.y * sc + 5);
    ball(g, P(F.path[i][2], F.path[i][1])); }
}
const syncCourt = sliders($('courtCtl'), [
  ['x', 'Máquina: desde pared izq.', 0.4, 6, 0.1, (v) => num(v) + ' m'], ['z', 'Máquina: desde frontis', 0.8, 9, 0.1, (v) => num(v) + ' m'], ['y', 'Altura de la boca', 0.4, 1.4, 0.05, (v) => num(v, 2) + ' m'],
  ['az', 'Dirección (0 = frontis, + derecha)', -180, 180, 1, (v) => v + '°'], ['el', 'Inclinación', -5, 35, 1, (v) => v + '°'], ['v', 'Velocidad de salida', 6, 26, 0.5, (v) => `${num(v)} m/s · ${num(v * 3.6, 0)} km/h`],
  ['spin', 'Efecto (− cortado, + liftado)', -40, 40, 1, (v) => v + ' rev/s'], ['T', 'Temperatura de la pelota', 15, 45, 1, (v) => v + ' °C'],
], C, runCourt);
select($('courtCtl'), 'Pelota', Object.entries(BALLS).map(([k, b]) => [k, b.name]), C.ball, (v) => { C.ball = v; runCourt(); });
select($('courtCtl'), 'Altitud', [[0, 'Nivel del mar'], [1000, 'Cali ≈1000 m'], [1760, 'Popayán ≈1760 m'], [2600, 'Bogotá ≈2600 m']], C.alt, (v) => { C.alt = +v; runCourt(); });
DRILLS.forEach((d, i) => {
  const b = document.createElement('button'); b.textContent = d.n; b.setAttribute('aria-pressed', i === 0);
  b.onclick = () => { Object.assign(C, d); syncCourt(); $('drillTxt').textContent = d.d; [...$('drillBtns').children].forEach((c) => c.setAttribute('aria-pressed', c === b)); runCourt(); };
  $('drillBtns').appendChild(b);
});
$('drillTxt').textContent = DRILLS[0].d; runCourt(); whenVisible($('cTop'), drawCourt);
let courtSeen = false; new IntersectionObserver((es) => { if (es[0].isIntersecting && !courtSeen) { courtSeen = true; drawCourt(fStart); } }).observe($('cSide'));

/* ---------- materiales ---------- */
$('matTable').innerHTML = '<tr><th>Elemento</th><th>Especificación</th><th>Cant.</th><th>Opción reciclada o no comercial</th></tr>' + BOM.map((r, i) => (i === 0 || BOM[i - 1].grupo !== r.grupo ? `<tr><th colspan="4">${r.grupo}</th></tr>` : '') + `<tr><td>${r.item}${r.opt ? ' <span class="tag">opcional</span>' : ''}</td><td>${r.spec}</td><td class="n">${r.qty}</td><td>${r.alt}</td></tr>`).join('');
$('tools').innerHTML = TOOLS.map((t) => `<li>${t}</li>`).join('');

/* ---------- planos ---------- */
const dimH = (x1, x2, y, t) => `<path class="d" d="M${x1} ${y - 4}v8M${x2} ${y - 4}v8M${x1} ${y}H${x2}"/><text x="${(x1 + x2) / 2}" y="${y - 4}" text-anchor="middle">${t}</text>`;
const dimV = (y1, y2, x, t) => `<path class="d" d="M${x - 4} ${y1}h8M${x - 4} ${y2}h8M${x} ${y1}V${y2}"/><text transform="translate(${x - 5} ${(y1 + y2) / 2}) rotate(-90)" text-anchor="middle">${t}</text>`;
const fig = (title, vb, body, note) => `<figure class="draw" style="margin:0"><figcaption><strong>${title}</strong></figcaption><svg viewBox="${vb}" role="img" aria-label="${title}">${body}</svg><p class="by">${note}</p></figure>`;
const circle = (x, y, r, c = 'h') => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
$('draws').innerHTML = [
  fig('A. Placa porta-motores (aluminio 4 mm)', '-62 -30 300 380',
    `<rect class="o" x="0" y="0" width="180" height="300"/><path class="a" d="M95 -8V308M-8 150H188"/>
     ${circle(95, 86, 9)}${circle(80.5, 86, 2.25)}${circle(109.5, 86, 2.25)}
     <rect class="h" x="86" y="203" width="18" height="26" rx="9"/><rect class="h" x="78.25" y="208" width="4.5" height="12.5" rx="2.2"/><rect class="h" x="107.25" y="208" width="4.5" height="12.5" rx="2.2"/>
     ${[20, 90, 160].map((x) => circle(x, 288, 2.5)).join('')}
     ${dimH(0, 180, -12, '180')}${dimV(0, 300, -40, '300')}${dimV(0, 86, -16, '86')}${dimV(0, 214, -28, '214')}${dimH(0, 95, 322, '95')}${dimH(80.5, 109.5, 60, '29')}
     <text x="120" y="90">Ø18 + 2×Ø4,5</text><text x="120" y="214">ranuras</text><text x="120" y="228">±4 mm</text><text x="95" y="154" text-anchor="middle">eje de la pelota (150)</text><text x="125" y="280">3×Ø5</text>`,
    'Motor superior fijo; el inferior se desplaza para separar las ruedas de 26 a 34 mm. Con 28 mm, centros a 128 mm. El lado derecho es la salida.'),
  fig('B. Base (triplex 15 mm), vista superior', '-40 -30 540 290',
    `<rect class="o" x="0" y="0" width="480" height="220"/>
     <rect class="h" x="285" y="86" width="180" height="4"/><text x="375" y="80" text-anchor="middle">placa motores (285–465)</text>
     <rect class="o" x="10" y="115" width="151" height="101"/><text x="85" y="168" text-anchor="middle">batería</text>
     <rect class="o" x="245" y="145" width="180" height="74"/><text x="335" y="186" text-anchor="middle">caja de control</text>
     <rect class="o" x="425" y="155" width="54" height="54"/><text x="452" y="186" text-anchor="middle">paro</text>
     ${circle(150, 65, 3)}<text x="150" y="55" text-anchor="middle">eje rotor</text>${[190, 280].map((x) => `<rect class="h" x="${x - 6}" y="90" width="12" height="40"/>`).join('')}
     <path class="a" d="M0 110H480"/><text x="40" y="106">trayectoria</text>
     ${dimH(0, 480, -12, '480')}${dimV(0, 220, -14, '220')}${dimH(0, 150, 240, '150')}${dimH(0, 190, 252, '')}<text x="196" y="256">190 y 280: soportes de rampa</text>${dimV(0, 65, 135, '65')}`,
    'x medido desde el extremo trasero. Altura de los soportes de rampa sobre la base: 202 mm (x = 190) y 150 mm (x = 280).'),
  fig('C. Rotor y tapas del alimentador', '-110 -120 440 250',
    `${circle(0, 0, 70, 'o')}${circle(0, 45, 22)}${circle(0, 0, 3)}<path class="a" d="M-80 0H80M0 -80V80"/>${dimH(-70, 70, -88, 'Ø140')}${dimV(0, 45, -85, '45')}<text x="26" y="50">Ø44</text><text x="0" y="96" text-anchor="middle">rotor: 3 × 15 mm = 45</text>
     <rect class="o" x="110" y="-100" width="150" height="175"/>${circle(185, -10, 3)}${circle(185, 35, 22)}${circle(185, -55, 24.2)}<text x="185" y="39" text-anchor="middle">piso Ø44</text><text x="185" y="-51" text-anchor="middle">techo Ø48,3</text>${dimH(110, 260, -108, '150')}${dimV(-55, 35, 125, '90')}<text x="185" y="96" text-anchor="middle">dos tapas de 9 mm, 175 de largo</text>`,
    'Huecos superpuestos en un solo dibujo: el piso lleva solo la salida y el techo solo la entrada. Separadores de 47 mm. El piso queda a 277 mm sobre la base.'),
  fig('D. Rampa y mordida, vista lateral', '-10 -20 380 270',
    `${circle(300, 66, 50, 'o')}${circle(300, 194, 50, 'o')}${circle(300, 66, 2.5)}${circle(300, 194, 2.5)}${circle(282, 130, 20)}
     <path class="o" d="M242 106L70 7M242 154L70 55" /><path class="a" d="M70 31L242 130H370"/>
     ${dimV(116, 144, 366, '28')}${dimV(66, 194, 340, '128')}${dimH(70, 242, 235, '172 horizontal')}<text x="40" y="170">tubo Øint 43,7</text><text x="40" y="184">199 de largo</text><text x="150" y="40">30°</text><text x="300" y="30" text-anchor="middle">Ø100</text>`,
    'La rampa termina 58 mm antes del eje de las ruedas, centrada en la separación.'),
].join('');

/* ---------- electrónica ---------- */
const bx = (x, y, w, h, a, b = '') => `<rect class="o" x="${x}" y="${y}" width="${w}" height="${h}"/><text x="${x + w / 2}" y="${y + h / 2 + (b ? -2 : 4)}" text-anchor="middle">${a}</text>${b ? `<text x="${x + w / 2}" y="${y + h / 2 + 12}" text-anchor="middle">${b}</text>` : ''}`;
const wire = (d, c = 'h') => `<path class="${c}" d="${d}"/>`;
$('wiring').innerHTML = `<svg viewBox="0 0 760 450" style="min-width:640px" role="img" aria-label="Diagrama eléctrico">
 ${bx(10, 30, 90, 56, 'Batería', '12 V 12 Ah')}${bx(125, 40, 70, 36, 'Fusible', '30 A')}${bx(260, 30, 100, 56, 'Relé 40 A', '30 → 87')}
 ${bx(130, 130, 90, 40, 'Rearme', '(NA)')}${bx(260, 130, 90, 40, 'Paro NC')}
 ${bx(480, 20, 100, 56, 'BTS7960', 'superior')}${bx(480, 100, 100, 56, 'BTS7960', 'inferior')}${bx(640, 20, 90, 56, 'Motor', 'superior')}${bx(640, 100, 90, 56, 'Motor', 'inferior')}
 ${wire('M100 58H125M195 58H260M360 48H480M460 48V128H480M580 48H640M580 128H640')}
 ${wire('M230 58V108H115V150H130M220 150H260M350 150H380V102H310V86M400 48V190H240V150')}
 <text x="296" y="116">bobina (+ diodo 1N4007)</text>
 ${wire('M440 48V215H20V373H40M20 293H40')}
 ${bx(40, 270, 110, 46, 'XL4015', '5,0 V lógica')}${bx(40, 350, 110, 46, 'XL4015', '5,5 V servo')}
 ${bx(260, 260, 130, 136, 'Arduino Nano', '5V · GND')}${wire('M150 293H260')}${bx(450, 350, 90, 46, 'Servo', 'MG996R')}${wire('M150 373H190V420H495V396')}${wire('M390 373H450', 'o')}<text x="400" y="368">D9</text>
 ${wire('M390 280H420V68H480M390 305H430V148H480', 'o')}<text x="396" y="275">D5</text><text x="396" y="320">D6</text>
 ${bx(580, 250, 150, 36, 'Pot. velocidad → A0')}${bx(580, 295, 150, 36, 'Pot. efecto → A1')}${bx(580, 340, 150, 36, 'Pot. intervalo → A2')}${bx(580, 385, 150, 36, 'Botón D2 · Pito D8')}
 ${wire('M390 340H560V268H580M560 313H580M560 340V403H580M560 358H580', 'o')}
 <text x="10" y="442">Rojo: potencia · Negro: señal. GND común en estrella en el negativo de la batería.</text></svg>`;
const PINS = [['Driver B+ / B−', '87 del relé / negativo de batería, cable 14 AWG'], ['Bobina del relé (86 / 85)', 'Paro NC (desde rearme + 87) / GND'], ['Entrada de los XL4015', '87 del relé'], ['Driver M+ / M−', 'Motor (invierta si gira al revés)'], ['Driver VCC, R_EN, L_EN', '5 V lógicos'], ['Driver LPWM y GND', 'GND'], ['RPWM superior / inferior', 'D5 / D6'], ['Servo señal / alimentación', 'D9 / XL4015 de 5,5 V'], ['Potenciómetros', 'Extremos a 5 V y GND; cursor a A0, A1, A2'], ['Botón inicio / paro suave', 'D2 a GND (resistencia interna)'], ['Zumbador activo', 'D8 a GND'], ['Nano', 'Pin 5V desde XL4015 de 5,0 V. Desconecte ese cable al programar por USB.']];
$('pinTable').innerHTML = '<tr><th>Punto</th><th>Va a</th></tr>' + PINS.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
$('code').textContent = FIRMWARE;
const copy = (text, ok, fail) => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(ok, fail);
$('bCopyCode').onclick = (e) => copy(FIRMWARE, () => { e.target.textContent = 'Copiado'; }, () => { getSelection().selectAllChildren($('code')); e.target.textContent = 'Seleccionado: Ctrl+C'; });

/* ---------- paso a paso ---------- */
let cur = 0;
$('stepList').innerHTML = STEPS.map((s, i) => `<li><button data-i="${i}">${i + 1}. ${s[0]}</button></li>`).join('');
const B = hasGL ? viewer(THREE, $('cStep')) : null;
function showStep(i) {
  cur = Math.max(0, Math.min(STEPS.length - 1, i));
  const [title, add, text, check] = STEPS[cur];
  $('stepTxt').innerHTML = `<h3 style="margin-top:0">Paso ${cur + 1}. ${title}</h3><p>${text}</p><p><strong>Compruebe:</strong> ${check}</p>${add.length ? `<p class="by">Piezas nuevas (en rojo): ${add.map((id) => PARTS[id][1]).join(' · ')}</p>` : ''}`;
  $('sNum').textContent = `${cur + 1} de ${STEPS.length}`;
  [...document.querySelectorAll('#stepList button')].forEach((b, k) => b.setAttribute('aria-pressed', k === cur));
  if (!B) return;
  const done = new Set(STEPS.slice(0, cur + 1).flatMap((s) => s[1]));
  for (const [id, g] of Object.entries(B.m.parts)) {
    g.visible = done.has(id);
    g.traverse((o) => { if (!o.isMesh || !o.material.emissive) return; o.userData.mat ??= o.material; o.material = o.userData.mat; if (add.includes(id)) { o.material = o.userData.mat.clone(); o.material.emissive.set(0x8a1020); } });
  }
  B.m.flying.visible = false; B.touch();
}
$('stepList').onclick = (e) => { const b = e.target.closest('button'); if (b) showStep(+b.dataset.i); };
$('sPrev').onclick = () => showStep(cur - 1); $('sNext').onclick = () => showStep(cur + 1);
showStep(0);

/* ---------- calibrar ---------- */
function drillTable() {
  $('drillTable').innerHTML = '<tr><th>Entrenamiento</th><th>Posición (izq. · frontis · alto)</th><th>Dirección / inclinación</th><th>v</th><th>rpm sup. / inf.</th></tr>' + DRILLS.map((d) => { const s = settings(d.v, d.spin); return `<tr><td>${d.n}</td><td class="n">${num(d.x)} · ${num(d.z)} · ${num(d.y)} m</td><td class="n">${d.az}° / ${d.el}°</td><td class="n">${num(d.v * 3.6, 0)} km/h</td><td class="n">${s ? s.join(' / ') : 'fuera de alcance'}</td></tr>`; }).join('');
}
function useKf(k) {
  kf = k; N.kf = +k.toFixed(1); store.set('lz-kf', kf); $('r_nipCtl_kf').value = N.kf; $('r_nipCtl_kf').previousElementSibling.textContent = num(N.kf);
  runNip(); runMotor(); runCourt(); drillTable();
}
$('bCalReset').onclick = () => { useKf(3); $('calOut').textContent = 'k_f = 3 (valor supuesto, sin calibrar).'; };
$('bCal').onclick = () => {
  const rpm = +$('calRpm').value, gap = +$('calGap').value / 1000, fr = +$('calFr').value;
  const v = 480 / fr, k = rpm > 0 && fr > 0 ? calibrate(v, { rpmTop: rpm, rpmBot: rpm, gap }) : null;
  if (k === null) { $('calOut').textContent = `v medida = ${num(v)} m/s. El modelo no la explica variando solo k_f (borde de rueda: ${num(rpm * RPM * DIM.wheelD / 2000)} m/s). Revise rpm, cuadros y separación.`; return; }
  useKf(k);
  $('calOut').textContent = `v medida = ${num(v)} m/s → k_f = ${num(k, 2)}. Los simuladores y la tabla ya usan este valor. Si la rueda gira casi a la misma velocidad que sale la pelota, k_f no se puede determinar bien: repita a más rpm.`;
};
drillTable();

/* ---------- fallas ---------- */
const FAULTS = [['La pelota no entra o se devuelve', 'Separación muy pequeña o ruedas lisas', 'Abra 1–2 mm, limpie con alcohol, lije suavemente'], ['Sale lenta', 'Patina', 'Cierre la separación, limpie ruedas, caliente pelotas, verifique batería'], ['Se desvía a un lado', 'Rampa descentrada o placa torcida', 'Alinee la rampa con el plano medio de las ruedas'], ['Dispersión grande', 'Ruedas desbalanceadas o pelotas mezcladas', 'Rehaga bujes; use pelotas iguales'], ['Vibra', 'Buje excéntrico', 'No suba rpm; corrija antes de usar'], ['El Nano se reinicia', 'Servo o ruido de motores en los 5 V', 'Regulador aparte, GND en estrella, condensador de 1000 µF junto al servo y 100 nF en cada motor'], ['Se quema el fusible', 'Atasco o cortocircuito', 'No ponga un fusible mayor: busque la causa'], ['Caen dos pelotas', 'Holgura sobre el rotor', 'Deje 1–2 mm entre rotor y techo']];
$('faults').innerHTML = '<tr><th>Síntoma</th><th>Causa probable</th><th>Qué hacer</th></tr>' + FAULTS.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('');

/* ---------- cotización ---------- */
let off = new Set(store.get('lz-off', BOM.map((r, i) => (r.opt ? i : -1)).filter((i) => i >= 0)));
$('quote').innerHTML = '<tr><th></th><th>Elemento y referencia</th><th>Tienda</th><th>Cant.</th><th>Unitario</th><th>Subtotal</th><th>Fuente</th></tr>' + BOM.map((r, i) => `<tr><td><input type="checkbox" id="q${i}" data-i="${i}" aria-label="Incluir ${r.item}"></td><td><label for="q${i}">${r.item}</label><br><span class="by">${r.ref}</span></td><td>${r.url ? `<a href="${r.url}" target="_blank" rel="noopener">${r.store}</a>` : r.store}</td><td class="n">${r.qty}</td><td class="n">${cop(r.price)}</td><td class="n">${cop(r.qty * r.price)}</td><td><span class="tag ${r.src}">${r.src}</span></td></tr>`).join('');
const rows = () => BOM.filter((r, i) => !off.has(i));
function paint() {
  BOM.forEach((r, i) => { $('q' + i).checked = !off.has(i); });
  $('total').textContent = `Total: ${cop(total(rows()))} COP`;
  $('breakdown').textContent = ['ficha', 'listado', 'estimado'].map((s) => `${s}: ${cop(total(rows().filter((r) => r.src === s)))}`).join(' · ') + ' · Reserve 10–15 % para envíos e imprevistos.';
  store.set('lz-off', [...off]);
}
$('quote').onchange = (e) => { const i = +e.target.dataset.i; e.target.checked ? off.delete(i) : off.add(i); paint(); };
$('bAll').onclick = () => { off = new Set(); paint(); };
$('bMin').onclick = () => { off = new Set(BOM.map((r, i) => (r.opt ? i : -1)).filter((i) => i >= 0)); paint(); };
$('bCsv').onclick = () => {
  const csv = ['Elemento;Referencia;Tienda;Cantidad;Unitario;Subtotal;Fuente;Enlace', ...rows().map((r) => [r.item, r.ref, r.store, r.qty, r.price, r.qty * r.price, r.src, r.url].join(';'))].join('\n');
  copy(csv, () => { $('csvMsg').textContent = 'Copiado. Péguelo en Excel.'; }, () => { const t = $('csvBox'); t.hidden = false; t.value = csv; t.select(); $('csvMsg').textContent = 'Seleccionado: Ctrl+C.'; });
};
paint();

$('srcs').innerHTML = SOURCES.map(([t, u]) => `<li>${t}${u ? ` <a href="${u}" target="_blank" rel="noopener">enlace</a>` : ''}</li>`).join('') + '<li>Precios: enlaces en cada fila de la cotización.</li>';

let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { runNip(); runMotor(); runCourt(); drawCourt(fStart); }, 150); });
})();
