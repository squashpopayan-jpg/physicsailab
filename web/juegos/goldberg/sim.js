/* Física de la carrera (planck.js = Box2D). Sin DOM: un mundo por carril, pista idéntica. Metros, kg, s.
   Los cinco carros son idénticos; lo único distinto es lo que le toca a cada uno en la vía. */
(function () {
'use strict';
const pl = planck, V = (x, y) => pl.Vec2(x, y);
const DT = 1 / 120, R_WHEEL = 0.5;
const SPEC = { top: 14.5, torque: 460, grip: 1.45, density: 1 };
const BRAKE = 6.5; // desaceleración cómoda con la que frena el piloto, m/s²

const CARS = [
  { id: 'rojo',     name: 'Rayo',   color: 0xe0312f, css: '#e0312f', plate: '11' },
  { id: 'azul',     name: 'Trueno', color: 0x1f6fe5, css: '#1f6fe5', plate: '22' },
  { id: 'verde',    name: 'Cabra',  color: 0x1fa64a, css: '#1fa64a', plate: '33' },
  { id: 'amarillo', name: 'Avispa', color: 0xf2b705, css: '#f2b705', plate: '44' },
  { id: 'morado',   name: 'Toro',   color: 0x8b3fd1, css: '#8b3fd1', plate: '55' },
];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------------- pista ---------------- */
function buildTrack(world, rand, sched) {
  const T = { bodies: [], deco: [], zones: [], sections: [], roads: [], updaters: [], stops: [], waits: [], finishX: 0 };
  const between = (a, b) => a + rand() * (b - a);
  let x = -8, y = 8, line = [V(x, y)], mat = 'road', sec = null;
  const FRICTION = { road: 0.9, ice: 0.06, mud: 0.6, belt: 0.95, boost: 0.9, oil: 0.035, wet: 0.42, wood: 0.8 };
  const anchor = world.createBody();

  function flush() {
    if (line.length > 1) {
      const f = world.createBody().createFixture(new pl.Chain(line, false), { friction: FRICTION[mat] });
      f.setUserData({ mat });
      T.roads.push({ mat, pts: line.map(p => [p.x, p.y]) });
    }
    line = [V(x, y)];
  }
  const to = (dx, dy = 0) => { x += dx; y += dy; line.push(V(x, y)); sec.minY = Math.min(sec.minY, y); };
  const surface = m => { flush(); mat = m; };
  const gap = (len, dy = 0) => { flush(); x += len; y += dy; line = [V(x, y)]; };
  const section = (name, theme, sign) => { sec = { name, theme, sign, x, y, minY: y }; T.sections.push(sec); };
  const deco = o => { T.deco.push(o); return o; };

  function body(kind, type, px, py, angle, fixtures, extra) {
    const b = world.createBody({ type, position: V(px, py), angle: angle || 0 });
    for (const [shape, opt] of fixtures) b.createFixture(shape, Object.assign({ friction: 0.6, density: 1 }, opt));
    const rec = Object.assign({ kind, body: b, depth: 2.6 }, extra);
    b.setUserData(rec); T.bodies.push(rec);
    return b;
  }
  const box = (kind, type, px, py, w, h, opt, extra, angle) => body(kind, type, px, py, angle, [[new pl.Box(w / 2, h / 2), opt || {}]], extra);
  const ball = (kind, px, py, r, opt, extra) => body(kind, 'dynamic', px, py, 0, [[new pl.Circle(r), opt]], extra);
  const hinge = (b, px, py, opt) => world.createJoint(new pl.RevoluteJoint(opt || {}, anchor, b, V(px, py)));
  const slider = (b, opt) => world.createJoint(new pl.PrismaticJoint(opt, anchor, b, b.getPosition(), V(0, 1)));
  function polygon(kind, px, py, n, r, jag, opt, extra) {
    const pts = [];
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, q = r * (1 + jag * (rand() - 0.5)); pts.push(V(Math.cos(a) * q, Math.sin(a) * q)); }
    return body(kind, 'dynamic', px, py, rand() * 6, [[new pl.Polygon(pts), opt]], extra);
  }

  // lo suelto que el carro arrastra fuera de su estación cae por el costado
  const fence = (lo, hi) => T.bodies.forEach(o => { if (o.loose && o.limit === undefined) { o.lo = lo; o.limit = hi; } });
  T.updaters.push(time => {
    for (const o of T.bodies) {
      if (o.limit === undefined || o.fallen !== undefined || !o.body.isActive()) continue;
      const p = o.body.getPosition();
      if (p.x > o.limit || p.x < o.lo || p.y < -25) { o.fallen = time; o.body.setActive(false); }
    }
  });

  /* Parada obligada: el piloto frena en x mientras esté activa.
     p = probabilidad de que le toque; min/max = segundos; arrive = el tiempo corre solo con el carro detenido */
  function stop(kind, sx, o) {
    const s = Object.assign({ kind, x: sx, p: 1, min: 1, max: 3, trig: 24, arrive: false, state: 'idle', left: 0, total: 1, reported: false }, o);
    T.stops.push(s);
    T.updaters.push((time, carX, speed) => {
      if (s.state === 'idle' && carX > s.x - s.trig) {
        if (rand() < s.p) { s.state = 'on'; s.total = s.left = between(s.min, s.max); } else s.state = 'off';
      } else if (s.state === 'on') {
        if (!s.arrive || (carX > s.x - 1.5 && speed < 0.7)) s.left -= DT;
        if (s.left <= 0) s.state = 'off';
      }
    });
    return s;
  }
  /* Parada de horario común (tren, barco): igual para todos los carriles.
     Si el carro ya no alcanza a frenar cuando empieza el cierre, pasa. */
  function timed(kind, sx, plan, label, extraOn) {
    const s = { kind, x: sx, plan, label, state: 'off', reported: false, pass: false, shut: false };
    T.stops.push(s);
    T.updaters.push((time, carX, speed) => {
      const shut = (time + plan.phase) % plan.period < plan.dur;
      if (!shut) s.pass = false;
      else if (!s.shut) { const d = s.x - carX; s.pass = d > -1 && d < speed * speed / (2 * 9); }
      s.shut = shut;
      const on = (shut && !s.pass) || (extraOn ? extraOn() : false);
      if (on && s.state === 'off') s.reported = false;
      s.state = on ? 'on' : 'off';
    });
    return s;
  }

  const stations = {
    salida() {
      section('Salida y gran bajada', 'city', '🏁');
      to(14); deco({ type: 'start', x: x - 4, y });
      to(5, -0.6); to(16, -6.4); to(5, -1); to(8);
    },
    semaforo() {
      section('Semáforo', 'city', '🚦');
      to(26);
      const s = stop('light', x, { p: 0.75, min: 1.8, max: 5, label: 'semáforo en rojo' });
      deco({ type: 'light', x: x + 2.4, y, s });
      to(14);
    },
    peatones() {
      section('Cruce peatonal', 'city', '🚸');
      to(26);
      const s = stop('ped', x, { p: 0.8, min: 1.8, max: 4.2, label: 'cedió el paso a peatones' });
      deco({ type: 'ped', x: x + 3.4, y, s });
      to(14);
    },
    lomos() {
      section('Lomos de burro', 'city', '〰');
      to(5);
      for (let i = 0; i < 9; i++) { const h = 0.22 + 0.04 * (i % 3); to(0.6, h); to(0.4); to(0.6, -h); to(1.2); }
      to(3);
    },
    obra() {
      section('Obra en la vía', 'city', '🚧');
      to(24);
      const s = stop('flag', x, { p: 0.7, min: 1.5, max: 4.5, label: 'el paletero puso PARE' });
      deco({ type: 'flag', x: x + 2.6, y, s }); deco({ type: 'works', x: x + 4, y });
      to(5);
      for (let i = 0; i < 4; i++)
        body('cone', 'dynamic', x + i * 2.4, y + 0.02, 0, [[new pl.Polygon([V(-0.32, 0), V(0.32, 0), V(0.05, 0.85), V(-0.05, 0.85)]), { density: 2.5 }]], { depth: 0.5, lo: x - 3, limit: x + i * 2.4 + 0.9 });
      to(14); to(1, 0.18); to(2); to(1, -0.18); to(5);
    },
    domino() {
      section('Dominó gigante', 'city', '🁣');
      to(5);
      for (let i = 0; i < 12; i++) box('domino', 'dynamic', x + 2 + i * 1.5, y + 1.2, 0.28, 2.4, { density: 13, friction: 0.4 }, { loose: true });
      to(21);
      fence(x - 40, x);
    },
    peaje() {
      section('Peaje', 'city', '$');
      to(26);
      const s = stop('toll', x, { arrive: true, min: 0.8, max: 3.2, label: 'pagando el peaje' });
      deco({ type: 'toll', x: x + 2.4, y, s });
      to(14);
    },
    balancines() {
      section('Balancines', 'farm', '⚖');
      to(5);
      for (let k = 0; k < 2; k++) {
        to(2);
        const cx = x + 5.5, cy = y + 0.85;
        const p = box('plank', 'dynamic', cx, cy, 11, 0.24, { density: 55, friction: 0.9 }, null, 0.155);
        hinge(p, cx, cy, { enableMotor: true, motorSpeed: 0, maxMotorTorque: 220 });
        deco({ type: 'pivot', x: cx, y, h: 0.85 });
        to(13);
      }
    },
    ganado() {
      section('Cruce de ganado', 'farm', '🐄');
      to(26);
      const s = stop('cow', x, { p: 0.8, min: 2.2, max: 5, label: 'una vaca cruzó la vía' });
      deco({ type: 'cow', x: x + 3.6, y, s });
      to(14);
    },
    heno() {
      section('Pacas de heno rodando', 'farm', '🌾');
      to(5);
      const x0 = x, y0 = y;
      to(16, 1.8);
      const top = x, ytop = y, bales = [];
      for (let i = 0; i < 4; i++) {
        const b = ball('hay', top + i * 1.55, ytop + 0.75, 0.68, { density: 8, friction: 0.8 }, { depth: 1.9, loose: true });
        b.setActive(false); bales.push(b);
      }
      to(8); to(10, -1.8); to(4);
      fence(x0 - 6, x);
      let at = -1, n = 0; const delay = between(0.3, 0.9);
      T.updaters.push((time, carX) => {
        if (at < 0 && carX > x0 - 6) at = time;
        if (at >= 0 && n < bales.length && time > at + n * delay) { const b = bales[n++]; b.setActive(true); b.setLinearVelocity(V(-between(1.5, 3.5), 0)); }
      });
    },
    tren() {
      section('Paso a nivel', 'farm', '🚂');
      to(26);
      const s = timed('train', x, sched.train, 'esperando que pase el tren');
      deco({ type: 'crossing', x: x + 5, y, s });
      to(3.5); to(0.3, 0.1); to(2.4); to(0.3, -0.1); to(15);
    },
    puente() {
      section('Puente colgante sobre el río', 'farm', '🌉');
      to(7);
      const n = 14, len = 1.3, x0 = x, y0 = y;
      let prev = anchor;
      for (let i = 0; i < n; i++) {
        const p = box('plank', 'dynamic', x0 + len * (i + 0.5), y0 - 0.12, len - 0.04, 0.22, { density: 110, friction: 0.9, filterGroupIndex: -3 });
        world.createJoint(new pl.RevoluteJoint({}, prev, p, V(x0 + len * i, y0 - 0.12)));
        prev = p;
      }
      world.createJoint(new pl.RevoluteJoint({}, prev, anchor, V(x0 + len * n, y0 - 0.12)));
      deco({ type: 'water', x0, x1: x0 + len * n, y: y0 - 4.2 }); deco({ type: 'ropes', x0, x1: x0 + len * n, y: y0 });
      gap(len * n);
      to(8);
    },
    bolas() {
      section('Bolas de demolición', 'industry', '⚠');
      to(5);
      for (let i = 0; i < 3; i++) {
        to(9);
        const L = 7, py = y + 8.9, A = 1.05;
        const b = body('wreck', 'dynamic', x, py, A * Math.cos(rand() * 6.283), [[new pl.Circle(V(0, -L), 0.85), { density: 110, restitution: 0.3, friction: 0.2 }]], { rod: L, depth: 1.7 });
        hinge(b, x, py);
        deco({ type: 'gantry', x, y, h: 8.9 });
        const w2 = 9.81 / L, E0 = w2 * (1 - Math.cos(A));
        // escape de reloj: repone la energía que se pierde en los golpes
        T.updaters.push(() => {
          const w = b.getAngularVelocity(), E = 0.5 * w * w + w2 * (1 - Math.cos(b.getAngle()));
          if (E < E0) b.applyTorque(b.getInertia() * 0.5 * (w >= 0 ? 1 : -1), true);
        });
      }
      to(11);
    },
    levadizo() {
      section('Puente levadizo', 'industry', '⛵');
      to(22);
      const x0 = x, y0 = y, L = 8;
      to(0.01);
      const p = box('draw', 'dynamic', x0 + 0.15 + (L - 0.15) / 2, y0 - 0.12, L - 0.15, 0.24, { density: 60, friction: 0.9, filterGroupIndex: -3 }, { depth: 3.1 });
      const j = hinge(p, x0 + 0.15, y0 - 0.12, { enableLimit: true, lowerAngle: 0, upperAngle: 1.15, enableMotor: true, motorSpeed: 0, maxMotorTorque: 60000 });
      deco({ type: 'water', x0, x1: x0 + L, y: y0 - 4 }); deco({ type: 'boat', x: x0 + L / 2, y: y0 - 4, plan: sched.boat });
      const s = timed('draw', x0 - 3, sched.boat, 'el puente levadizo está arriba', () => p.getAngle() > 0.04);
      let carAt = 0;
      T.updaters.push((time, carX) => {
        carAt = carX;
        const onIt = carAt > x0 - 1.8 && carAt < x0 + L + 1.8;
        const up = s.shut && !s.pass && !onIt && (time + sched.boat.phase) % sched.boat.period < sched.boat.dur - 1.6;
        j.setMotorSpeed(up ? 0.9 : -0.9); p.setAwake(true);
      });
      deco({ type: 'drawposts', x: x0, y: y0 });
      gap(L - 0.01);
      to(8);
    },
    salto() {
      section('Salto sobre el foso', 'industry', '↗');
      to(14); surface('boost'); T.zones.push({ type: 'boost', x0: x, x1: x + 9, y }); to(9);
      surface('road'); to(3, 0.35); to(3, 0.75); to(2, 0.7);
      // ráfaga de frente al azar: a veces no alcanza
      const gust = { type: 'gust', x0: x - 4, x1: x + 14, y, force: rand() < 0.35 ? between(2, 5.5) : 0 };
      T.zones.push(gust);
      deco({ type: 'windsock', x: x - 1, y, force: gust.force });
      deco({ type: 'water', x0: x, x1: x + 12.8, y: y - 5 });
      gap(12.8, -0.9);
      to(5, -0.1); to(8, -1.8); to(8, 0.9); to(6);
    },
    cajas() {
      section('Muro de cajas', 'industry', '📦');
      to(15);
      for (let row = 0; row < 5; row++)
        for (let i = 0; i < 5 - row; i++) box('crate', 'dynamic', x + i * 0.92 + row * 0.46, y + 0.45 + row * 0.9, 0.88, 0.88, { density: 9 }, { depth: 1.8, loose: true });
      to(14);
      fence(x - 40, x - 2);
    },
    gasolina() {
      section('Estación de gasolina', 'city', '⛽');
      to(26);
      const s = stop('fuel', x, { arrive: true, min: 1.5, max: 4, label: 'tanqueando gasolina' });
      deco({ type: 'fuel', x, y, s });
      to(14);
    },
    cadena() {
      section('Reacción en cadena', 'industry', '⚙');
      to(5);
      const plate = x + 1, gx = x + 23;
      const pad = deco({ type: 'plate', x: plate, y });
      const sx = x + 3, sy = y + 8;
      box('shelf', 'static', sx + 4, sy - 1.1, 8.4, 0.2, {}, { depth: 1.2 }, -Math.atan2(2.2, 8));
      box('shelf', 'static', sx + 12.9, sy - 2.3, 10, 0.2, {}, { depth: 1.2 });
      box('shelf', 'static', sx - 0.35, sy + 0.5, 0.2, 1.6, {}, { depth: 1.2 });
      box('shelf', 'static', sx + 18, sy - 1.3, 0.25, 2.0, {}, { depth: 1.2 });
      const marble = ball('marble', sx + 0.4, sy + 0.55, 0.5, { density: 60, friction: 0.8 });
      const stopper = box('stopper', 'static', sx + 1.05, sy + 0.4, 0.15, 0.9, {}, { depth: 1.2 }, -0.27);
      const doms = [];
      for (let i = 0; i < 9; i++) doms.push(box('domino', 'dynamic', sx + 8.9 + i * 0.85, sy - 2.2 + 0.75, 0.18, 1.5, { density: 12 }, { depth: 0.9 }));
      const gate = box('gate', 'dynamic', gx, y + 1.65, 0.4, 3.2, { density: 120 }, { depth: 2.8 });
      const gj = slider(gate, { enableLimit: true, lowerTranslation: 0, upperTranslation: 3.4, enableMotor: true, maxMotorForce: 20000, motorSpeed: -1 });
      deco({ type: 'gantry', x: gx, y, h: 6.8 });
      let started = -1, open = false;
      const wait = { x: gx, active: false };
      T.waits.push(wait);
      T.updaters.push((time, carX) => {
        if (started < 0 && carX > plate) { started = time; stopper.setActive(false); marble.setAwake(true); pad.pressed = true; }
        const last = doms[doms.length - 1];
        if (!open && started >= 0 && (Math.abs(last.getAngle()) > 0.8 || time - started > 9)) { open = true; gj.setMotorSpeed(2.6); gate.setAwake(true); }
        wait.active = !open && carX > gx - 6 && carX < gx;
      });
      to(30);
    },
    molinos() {
      section('Molinos de aspas', 'farm', '✳');
      to(5);
      for (let i = 0; i < 2; i++) {
        to(9);
        const px = x, py = y + 4.6, arms = [], a0 = rand() * 6.283;
        for (let k = 0; k < 3; k++) {
          const a = k * 2 * Math.PI / 3 + a0;
          arms.push([new pl.Box(0.16, 1.6, V(-Math.sin(a) * 1.6, Math.cos(a) * 1.6), a), { density: 30 }]);
        }
        const b = body('mill', 'dynamic', px, py, 0, arms, { depth: 1.6 });
        hinge(b, px, py, { enableMotor: true, motorSpeed: i ? 1.5 : -1.2, maxMotorTorque: 500 });
        deco({ type: 'gantry', x: px, y, h: 4.6 });
      }
      to(9);
    },
    banda() {
      section('Banda contra corriente', 'industry', '⏪');
      to(8); surface('belt'); to(20, 2.8); surface('road'); to(5); to(9, -2.8);
    },
    puerto() {
      section('Puerto de montaña', 'mountain', '⛰');
      to(5); to(24, 4.4); to(4);
      const s = stop('smoke', x + 5, { p: 0.45, arrive: true, min: 2, max: 5, trig: 22, label: 'se recalentó el motor' });
      deco({ type: 'mechanic', x: x + 5, y, s });
      to(12); to(18, -4.4); to(5);
    },
    derrumbe() {
      section('Derrumbe', 'mountain', '🪨');
      to(8);
      const x0 = x, rocks = [];
      for (let i = 0; i < 11; i++) {
        const r = between(0.2, 0.42), rock = polygon('rock', x0 + between(0, 12), y + between(5, 10), 7, r, 0.4, { density: 45, friction: 0.7 }, { depth: 0.6 + r * 2, loose: true });
        rock.setActive(false); rocks.push(rock);
      }
      deco({ type: 'cliff', x0: x0 - 2, x1: x0 + 14, y });
      to(20);
      fence(x0 - 10, x);
      let at = -1, n = 0; const dist = between(8, 24), pace = between(0.08, 0.2);
      T.updaters.push((time, carX) => {
        if (at < 0 && carX > x0 - dist) at = time;
        if (at >= 0 && n < rocks.length && time > at + n * pace) rocks[n++].setActive(true);
      });
    },
    arbol() {
      section('Árbol caído', 'mountain', '🌲');
      to(14);
      const x0 = x, logs = [];
      for (let i = 0; i < 2; i++) { const l = ball('log', x0 + 4 + i * 5, y + 5.5, 0.3 + i * 0.04, { density: 55, friction: 0.9 }, { depth: 3.1, loose: true }); l.setActive(false); logs.push(l); }
      to(16);
      fence(x0 - 8, x);
      const dist = between(9, 22);
      let dropped = false;
      T.updaters.push((time, carX) => { if (!dropped && carX > x0 + 4 - dist) { dropped = true; logs.forEach(l => l.setActive(true)); } });
    },
    derrumbaPuente() {
      section('Puente que se derrumba', 'mountain', '‼');
      to(7);
      const n = 12, len = 1.3, x0 = x, y0 = y, planks = [];
      for (let i = 0; i < n; i++) planks.push(box('plank', 'static', x0 + len * (i + 0.5), y0 - 0.12, len - 0.02, 0.22, { density: 60, friction: 0.9 }, { rotten: true }));
      deco({ type: 'water', x0, x1: x0 + len * n, y: y0 - 4.2 });
      // la grieta avanza a una velocidad distinta cada vez: a veces alcanza al carro
      const delay = between(0, 0.7), pace = between(0.045, 0.11), me = sec;
      let at = -1, next = 0;
      T.updaters.push((time, carX) => {
        if (at < 0 && carX > x0) at = time;
        if (at >= 0 && next < n && time > at + delay + next * pace) {
          const p = planks[next++]; p.setType('dynamic'); p.setAwake(true); p.setAngularVelocity(between(-1.5, 1.5)); me.broken = true;
        }
        for (const p of planks) if (p.isActive() && p.getPosition().y < y0 - 9) p.setActive(false);
      });
      gap(len * n);
      to(10);
    },
    tunel() {
      section('Túnel con baches', 'mountain', '🚇');
      to(6);
      const x0 = x;
      for (let i = 0; i < 7; i++) { to(between(2, 3.5)); const d = between(0.18, 0.42); to(0.45, -d); to(0.5); to(0.45, d); }
      to(5);
      deco({ type: 'tunnel', x0, x1: x, y });
      to(6);
    },
    tormenta() {
      section('Tormenta eléctrica', 'mountain', '🌧');
      to(5);
      const x0 = x;
      surface('wet'); to(10); to(8, 1.1); to(8, -1.1); to(6);
      T.zones.push({ type: 'wind', x0, x1: x, y, force: between(1, 3.2) });
      deco({ type: 'rain', x0, x1: x, y });
      const s = stop('smoke', x - 5, { p: 0.35, arrive: true, min: 1.5, max: 3.5, trig: 20, label: 'se le apagó el motor con la lluvia' });
      deco({ type: 'mechanic', x: x - 5, y, s });
      surface('road'); to(8);
    },
    pantano() {
      section('Pantano de lodo', 'farm', '≈');
      to(5); const base = y;
      to(3, -0.5); surface('mud'); T.zones.push({ type: 'mud', x0: x, x1: x + 18, y });
      for (let i = 0; i < 6; i++) { to(1.5, i % 2 ? 0.28 : -0.28); to(1.5, i % 2 ? -0.1 : 0.1); }
      surface('road'); to(3, base - y); to(5);
    },
    escaleras() {
      section('Escalinata', 'city', '▟');
      to(7);
      for (let i = 0; i < 7; i++) { to(0.35, 0.32); to(1.25); }
      to(4); to(11, -2.24); to(3);
    },
    rodillos() {
      section('Rodillos locos', 'industry', '◎');
      to(7);
      const n = 9, step = 1.45;
      deco({ type: 'water', x0: x, x1: x + n * step, y: y - 3.5 });
      for (let i = 0; i < n; i++) {
        const px = x + step * (i + 0.5), py = y - 0.64;
        const r = ball('roller', px, py, 0.62, { density: 30, friction: 0.9 }, { depth: 2.8 });
        hinge(r, px, py, { enableMotor: true, motorSpeed: 0, maxMotorTorque: 25 });
      }
      gap(n * step);
      to(8);
    },
    prensas() {
      section('Prensas hidráulicas', 'industry', '⬇');
      to(5);
      const offset = rand() * 3.6;
      for (let i = 0; i < 4; i++) {
        to(6.5);
        const p = box('press', 'dynamic', x, y + 4.4, 1.5, 2.2, { density: 90, friction: 0.2 });
        const j = slider(p, { enableLimit: true, lowerTranslation: -3.15, upperTranslation: 0.4, enableMotor: true, maxMotorForce: 9000, motorSpeed: 0 });
        deco({ type: 'gantry', x, y, h: 6.6 });
        const phase = offset + i * 0.9;
        T.updaters.push(time => { const u = (time + phase) % 3.6; j.setMotorSpeed(u < 1.5 ? 3 : u < 2.4 ? -4.5 : -0.3); p.setAwake(true); });
      }
      to(8);
    },
    clavos() {
      section('Clavos en la vía', 'industry', '📌');
      to(24);
      deco({ type: 'nails', x, y });
      const s = stop('flat', x + 6, { p: 0.45, arrive: true, min: 2.8, max: 5.2, trig: 18, label: 'pinchazo: cambiando la llanta' });
      deco({ type: 'mechanic', x: x + 6, y, s, wheel: true });
      to(18);
    },
    camion() {
      section('Camión varado', 'city', '🚚');
      to(26);
      const s = stop('truck', x, { p: 0.7, min: 2.5, max: 5.5, trig: 26, label: 'un camión varado bloquea el paso' });
      deco({ type: 'truck', x: x + 4.8, y, s });
      to(16);
    },
    barriles() {
      section('Cuesta de los barriles', 'industry', '🛢');
      to(8);
      const x0 = x, y0 = y;
      to(28, 5);
      const x1 = x, y1 = y;
      to(6);
      const pool = [];
      for (let i = 0; i < 4; i++) { const b = ball('barrel', x1 - 1, y1 - 40 - i * 2, 0.55, { density: 22, friction: 0.7, restitution: 0.15 }, { depth: 2.2 }); b.setActive(false); pool.push(b); }
      let next = 0, k = 0;
      T.updaters.push((time, carX) => {
        for (const b of pool) if (b.isActive() && (b.getPosition().x < x0 - 3 || b.getPosition().y < y0 - 3)) b.setActive(false);
        if (carX > x0 - 8 && carX < x1 - 6 && time > next) {
          const b = pool[k++ % pool.length];
          b.setActive(true); b.setTransform(V(x1 - 1, y1 + 0.8), 0); b.setLinearVelocity(V(-1.5, 0)); b.setAngularVelocity(3);
          next = time + between(1.4, 2.6);
        }
      });
      deco({ type: 'chute', x: x1 - 1, y: y1 });
      to(14, -5); to(4);
    },
    aceite() {
      section('Mancha de aceite', 'city', '🛢');
      to(10); surface('oil'); to(7, 0.35); to(5); surface('road'); to(2);
      const s = stop('spin', x + 4, { p: 0.4, arrive: true, min: 1.4, max: 3.2, trig: 18, label: 'derrapó en el aceite' });
      deco({ type: 'mechanic', x: x + 4, y, s });
      to(14); to(4, -0.35); to(4);
    },
    hielo() {
      section('Pista de hielo', 'mountain', '❄');
      to(5);
      const x0 = x;
      surface('ice'); to(12); to(4, 0.5); to(4, -0.5); to(10);
      for (let i = 0; i < 9; i++) polygon('rock', x - 22 + i * 2.3 + rand(), y + 0.8, 7, between(0.22, 0.4), 0.4, { density: 60 }, { depth: 1.1, loose: true });
      surface('road'); to(5);
      fence(x0 - 5, x);
    },
    viento() {
      section('Túnel de viento', 'industry', '💨');
      to(7); T.zones.push({ type: 'wind', x0: x, x1: x + 22, y, force: between(2, 3.6) }); deco({ type: 'fans', x0: x, x1: x + 22, y });
      to(11, 1.4); to(11, -1.4); to(4);
    },
    vado() {
      section('Vado del cocodrilo', 'farm', '🐊');
      to(5);
      to(5, -1.7); T.zones.push({ type: 'water', x0: x - 3, x1: x + 17, y: y + 1.2 }); deco({ type: 'water', x0: x - 3.4, x1: x + 17.4, y: y + 1.2, shallow: true });
      to(11); to(7, 2.3); to(6, -0.6);
    },
    final() {
      section('Recta final', 'city', '🏁');
      to(10); to(2, 0.35); to(2, -0.35); to(7); to(2, 0.35); to(2, -0.35); to(20);
      T.finishX = x; deco({ type: 'finish', x, y });
      to(60); to(3, 3);
    },
  };

  ['salida', 'semaforo', 'lomos', 'peatones', 'domino', 'obra', 'peaje', 'balancines', 'ganado', 'heno', 'tren', 'puente', 'bolas',
    'levadizo', 'salto', 'cajas', 'gasolina', 'cadena', 'molinos', 'banda', 'puerto', 'derrumbe', 'arbol', 'derrumbaPuente', 'tunel',
    'tormenta', 'pantano', 'escaleras', 'rodillos', 'prensas', 'clavos', 'camion', 'barriles', 'aceite', 'hielo', 'viento', 'vado', 'final',
  ].forEach(k => stations[k]());
  flush();
  // solo se simula lo que está cerca del carro: lo lejano queda congelado (50 veces más rápido)
  const live = T.bodies.filter(o => o.body.isDynamic() && o.body.isActive());
  let tick = 0;
  T.updaters.push((time, carX) => {
    if (tick++ % 20) return;
    for (const o of live) {
      if (o.fallen !== undefined || o.gone) continue;
      const d = o.body.getPosition().x - carX, near = d > -30 && d < 70;
      if (near !== o.body.isActive()) { o.parked = !near; o.body.setActive(near); }
    }
  });
  return T;
}

/* ---------------- carro ---------------- */
const CHASSIS = [[-1.6, -0.15], [1.55, -0.15], [1.7, 0.12], [1.05, 0.4], [-1.6, 0.46]];
const CABIN = [[-0.95, 0.4], [0.6, 0.4], [0.15, 0.95], [-0.7, 0.95]];

function buildCar(world, x, y) {
  const poly = pts => new pl.Polygon(pts.map(p => V(p[0], p[1])));
  const chassis = world.createBody({ type: 'dynamic', position: V(x, y) });
  const grp = { filterGroupIndex: -1, friction: 0.25 };
  chassis.createFixture(poly(CHASSIS), Object.assign({ density: 110 * SPEC.density }, grp));
  chassis.createFixture(poly(CABIN), Object.assign({ density: 22 * SPEC.density }, grp));
  const wheels = [], joints = [];
  for (const wx of [-1.15, 1.15]) {
    const w = world.createBody({ type: 'dynamic', position: V(x + wx, y - 0.3), bullet: true });
    w.createFixture(new pl.Circle(R_WHEEL), { density: 48 * SPEC.density, friction: SPEC.grip, restitution: 0.05, filterGroupIndex: -1 });
    joints.push(world.createJoint(new pl.WheelJoint({ enableMotor: true, motorSpeed: 0, maxMotorTorque: 30, frequencyHz: 4.6, dampingRatio: 0.72 }, chassis, w, w.getPosition(), V(0, 1))));
    wheels.push(w);
  }
  return { chassis, wheels, joints, bodies: [chassis, ...wheels] };
}

function grounded(wheel) {
  for (let e = wheel.getContactList(); e; e = e.next) if (e.contact.isTouching() && !e.contact.getFixtureA().isSensor() && !e.contact.getFixtureB().isSensor()) return true;
  return false;
}

/* ---------------- carrera ---------------- */
function createRace(seed, onImpact) {
  const rand = rng(seed);
  // tren y barco pasan con el mismo horario para todos
  const sched = { train: { period: 17, dur: 5.5, phase: rand() * 17 }, boat: { period: 21, dur: 7, phase: rand() * 21 } };
  const lanes = CARS.map((spec, i) => {
    const world = new pl.World({ gravity: V(0, -9.81) });
    const track = buildTrack(world, rng((seed ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0), sched);
    const car = buildCar(world, 0, 8 + 0.86);
    const lane = { i, spec, world, track, car, react: 0.05 + rand() * 0.3, best: 0, stuck: 0, flipped: 0, fails: {}, rescue: null, rescues: 0, time: null, sec: 0, airborne: false, braking: false, hold: null, news: [] };
    world.on('pre-solve', c => {
      const a = c.getFixtureA().getUserData(), b = c.getFixtureB().getUserData();
      if (a && a.mat === 'belt') c.setTangentSpeed(3.5);
      else if (b && b.mat === 'belt') c.setTangentSpeed(-3.5);
    });
    if (onImpact) world.on('post-solve', (c, imp) => {
      const a = c.getFixtureA().getBody(), b = c.getFixtureB().getBody();
      if (a === car.chassis || b === car.chassis || car.wheels.includes(a) || car.wheels.includes(b)) {
        const n = imp.normalImpulses[0];
        if (n > 90) onImpact(i, n);
      }
    });
    return lane;
  });
  const race = { seed, sched, lanes, t: 0, order: [], winner: null, done: false };
  race.step = () => step(race);
  // asentar suspensiones y obstáculos antes de la largada
  for (let k = 0; k < 90; k++) for (const l of lanes) l.world.step(DT, 8, 3);
  return race;
}

function sectionAt(track, x) {
  let k = 0;
  while (k + 1 < track.sections.length && x >= track.sections[k + 1].x) k++;
  return k;
}

function startRescue(lane, why) {
  const S = lane.track.sections, k = lane.sec;
  lane.fails[k] = (lane.fails[k] || 0) + 1;
  const skip = (lane.fails[k] >= 2 || S[k].broken) && k + 1 < S.length;
  const target = skip ? S[k + 1] : S[k];
  const p = lane.car.chassis.getPosition();
  lane.track.zones.forEach(z => { if (z.type === 'gust') z.force = 0; }); // la ráfaga ya pasó
  lane.rescue = { t: 0, dur: 2.6, why, skip, from: [p.x, p.y], to: [k === 0 ? p.x : target.x + 2.2, k === 0 ? p.y + 1 : target.y + 1.5], a: lane.car.chassis.getAngle() };
  lane.rescues++;
  lane.hold = null;
  lane.news.push('grúa: ' + why);
  lane.car.bodies.forEach(b => b.setActive(false));
}

function placeCar(car, x, y, a) {
  const c = Math.cos(a), s = Math.sin(a);
  car.chassis.setTransform(V(x, y), a);
  car.wheels.forEach((w, i) => { const wx = i ? 1.15 : -1.15; w.setTransform(V(x + c * wx + s * 0.3, y + s * wx - c * 0.3), 0); });
}

function drive(race, lane) {
  const { car, track } = lane, ch = car.chassis, p = ch.getPosition(), v = ch.getLinearVelocity();
  const go = race.t >= lane.react, finished = lane.time !== null;
  // el piloto ve la parada y dosifica el freno
  let target = go && !finished ? SPEC.top : 0, hold = null;
  for (const s of track.stops) {
    if (s.state !== 'on') continue;
    const d = s.x - p.x;
    if (d < -1.5 || d > 30) continue;
    const limit = Math.sqrt(2 * BRAKE * Math.max(0, d - 0.2));
    if (limit < target) { target = limit; hold = s; }
  }
  lane.hold = hold;
  if (hold && !hold.reported && Math.abs(v.x) < 0.8) { hold.reported = true; lane.news.push(hold.label); }
  lane.braking = finished || (!!hold && v.x > target - 0.5);
  const torque = hold ? 700 : go && !finished ? SPEC.torque : 260;
  car.joints.forEach(j => { j.setMotorSpeed(-target / R_WHEEL); j.setMaxMotorTorque(torque); });

  lane.airborne = !car.wheels.some(grounded);
  // control de cabeceo (como acelerar/frenar en el aire)
  const a = Math.atan2(Math.sin(ch.getAngle()), Math.cos(ch.getAngle()));
  if (lane.airborne) ch.applyTorque(clamp(-1500 * a - 420 * ch.getAngularVelocity(), -1800, 1800), true);
  else if (Math.abs(a) > 0.75) ch.applyTorque(-Math.sign(a) * 2700, true);

  for (const z of track.zones) {
    if (p.x < z.x0 - 2 || p.x > z.x1 + 2) continue;
    for (const b of car.bodies) {
      const q = b.getPosition(), u = b.getLinearVelocity(), m = b.getMass();
      if (q.x < z.x0 || q.x > z.x1) continue;
      if (z.type === 'water' && q.y < z.y + 0.3) {
        const sub = clamp((z.y + 0.3 - q.y) / 0.8, 0, 1);
        b.applyForceToCenter(V(-u.x * m * 0.9 * sub, (9.81 * 0.55 - u.y * 1.5) * m * sub), true);
      } else if (z.type === 'mud') b.applyForceToCenter(V(-u.x * m * 0.55, 0), true);
    }
    if (p.x > z.x0 && p.x < z.x1 && !finished) {
      const M = car.bodies.reduce((s, b) => s + b.getMass(), 0);
      if (z.type === 'boost' && p.y < z.y + 2 && v.x < 19) ch.applyForceToCenter(V(M * 9, 0), true);
      if (z.type === 'wind') ch.applyForceToCenter(V(-M * z.force * (0.7 + 0.3 * Math.sin(race.t * 2.3)), 0), true);
      if (z.type === 'gust' && lane.airborne) ch.applyForceToCenter(V(-M * z.force, 0), true);
    }
  }
}

function step(race) {
  if (race.done) return;
  race.t += DT;
  for (const lane of race.lanes) {
    const { car, track } = lane, ch = car.chassis;
    if (lane.rescue) {
      const r = lane.rescue; r.t += DT;
      const u = clamp(r.t / r.dur, 0, 1), e = u * u * (3 - 2 * u);
      placeCar(car, r.from[0] + (r.to[0] - r.from[0]) * e, r.from[1] + (r.to[1] - r.from[1]) * e + Math.sin(Math.PI * u) * 5, r.a * (1 - e));
      if (u >= 1) {
        car.bodies.forEach(b => { b.setActive(true); b.setLinearVelocity(V(0, 0)); b.setAngularVelocity(0); b.setAwake(true); });
        lane.rescue = null; lane.stuck = 0; lane.flipped = 0; lane.best = r.to[0];
      }
    } else drive(race, lane);

    const cx = ch.getPosition().x, speed = lane.rescue ? 0 : Math.abs(ch.getLinearVelocity().x);
    for (const f of track.updaters) f(race.t, cx, speed);
    lane.world.step(DT, 8, 3);
    if (lane.rescue) continue;

    const p = ch.getPosition();
    if (lane.time !== null) continue;
    if (p.x >= track.finishX) {
      const vx = Math.max(ch.getLinearVelocity().x, 0.1);
      lane.time = race.t - Math.min((p.x - track.finishX) / vx, DT);
      race.order.push(lane);
      race.order.sort((a, b) => a.time - b.time);
      continue;
    }
    lane.sec = sectionAt(track, p.x);
    if (p.x > lane.best + 0.6) { lane.best = p.x; lane.stuck = 0; }
    else if (race.t > 1 && !lane.hold && !track.waits.some(w => w.active)) lane.stuck += DT;
    lane.flipped = Math.cos(ch.getAngle()) < -0.1 ? lane.flipped + DT : 0;
    const floor = track.sections[lane.sec].minY - 2.6;
    if (p.y < floor) startRescue(lane, 'cayó al agua');
    else if (lane.flipped > 1.8) startRescue(lane, 'quedó volcado');
    else if (lane.stuck > 6) startRescue(lane, track.sections[lane.sec].name.startsWith('Salto') ? 'quedó colgado del borde' : 'quedó atascado');
  }
  // el ganador se decide después de procesar los cinco carriles del mismo instante
  if (!race.winner && race.order.length) race.winner = race.order[0];
  if (race.order.length === race.lanes.length && race.t > race.order[race.order.length - 1].time + 3) race.done = true;
  if (race.t > 600) race.done = true;
}

function standings(race) {
  return [...race.lanes].sort((a, b) => {
    if (a.time !== null && b.time !== null) return a.time - b.time;
    if (a.time !== null) return -1;
    if (b.time !== null) return 1;
    return b.car.chassis.getPosition().x - a.car.chassis.getPosition().x;
  });
}

/* Autoprueba sin pantalla: en la consola, Sim.runRace(1) */
function runRace(seed) {
  const race = createRace(seed), log = [], stops = {};
  while (!race.done) {
    race.step();
    for (const l of race.lanes) while (l.news.length) {
      const n = l.news.shift();
      if (n.startsWith('grúa')) log.push(`${l.spec.id}: ${l.track.sections[l.sec].name} (${n})`); else stops[n] = (stops[n] || 0) + 1;
    }
  }
  return {
    seed, length: Math.round(race.lanes[0].track.finishX), stations: race.lanes[0].track.sections.length, winner: race.winner && race.winner.spec.id,
    finished: race.order.length, times: standings(race).map(l => [l.spec.id, l.time && +l.time.toFixed(2), l.rescues]), log, stops,
  };
}

window.Sim = { CARS, CHASSIS, CABIN, DT, R_WHEEL, createRace, standings, runRace };
})();
