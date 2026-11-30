/* Dibujo 3D (three.js r128), cámaras, sonido e interfaz. La física vive en sim.js. */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const LW = 3.9, FLOOR = -10;
const CARS = Sim.CARS;

/* ---------- renderizador y materiales ---------- */
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const camera = new THREE.PerspectiveCamera(42, 1, 0.3, 700);
const mini = new THREE.PerspectiveCamera(45, 1.6, 0.3, 500);
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
const mat = (hex, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: 0.65, metalness: 0.1 }, o));

function tex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (rx) t.repeat.set(rx, ry);
  return t;
}
const noise = (base, dots, n) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect((i * 73.7) % w, (i * 41.3 + i * i * 0.37) % h, 1 + i % 3, 1 + (i * 7) % 3); }
};
const stripes = (a, b) => (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16 + h, h); g.lineTo(i * 32 + h, h); g.fill(); } };
const wood = (g, w, h) => {
  noise('#a8743d', ['#8a5a2b', '#bd8a4f'], 500)(g, w, h);
  g.strokeStyle = '#6d441d'; g.lineWidth = 7; g.strokeRect(3, 3, w - 6, h - 6);
  g.beginPath(); g.moveTo(6, 6); g.lineTo(w - 6, h - 6); g.moveTo(w - 6, 6); g.lineTo(6, h - 6); g.lineWidth = 5; g.stroke();
};
const windows = (g, w, h) => { g.fillStyle = '#8f98ab'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i * 3 + j * 5) % 7 ? '#27364f' : '#ffe9a0'; g.fillRect(8 + i * 30, 6 + j * 31, 20, 20); } };

const T_BELT = tex(64, 64, (g, w, h) => { g.fillStyle = '#23252b'; g.fillRect(0, 0, w, h); g.fillStyle = '#4d515c'; g.fillRect(0, 0, 14, h); }, 1.2, 1.2);
const asphalt = noise('#4a4d55', ['#393c44', '#5f636d', '#43464e'], 1400);
const M = {
  road: mat(0xffffff, { map: tex(128, 128, asphalt, 0.35, 0.35), roughness: 0.92 }),
  wet: mat(0x9aa6c0, { map: tex(128, 128, asphalt, 0.35, 0.35), roughness: 0.12, metalness: 0.45 }),
  oil: mat(0x14100c, { roughness: 0.03, metalness: 0.9 }),
  belt: mat(0xffffff, { map: T_BELT }),
  ice: mat(0xbfe8ff, { roughness: 0.06, metalness: 0.35 }),
  mud: mat(0xffffff, { map: tex(128, 128, noise('#5a3b20', ['#3e2813', '#755030'], 1200), 0.4, 0.4), roughness: 0.45 }),
  boost: mat(0xffffff, { map: tex(64, 64, stripes('#1d2140', '#22e0ff'), 0.4, 0.4), emissive: lin(0x083844) }),
  deck: mat(0x9d9a92, { roughness: 0.9 }),
  steel: mat(0x9aa3b5, { metalness: 0.85, roughness: 0.35 }),
  dark: mat(0x33384a, { metalness: 0.7, roughness: 0.4 }),
  iron: mat(0x45464f, { metalness: 0.9, roughness: 0.3 }),
  wood: mat(0xffffff, { map: tex(128, 128, noise('#9c6b38', ['#7e5228', '#b38148'], 700), 0.8, 0.8) }),
  rotten: mat(0xffffff, { map: tex(128, 128, noise('#6f5a40', ['#3f3222', '#857055'], 900), 0.8, 0.8), roughness: 0.95 }),
  crate: mat(0xffffff, { map: tex(128, 128, wood, 1.12, 1.12) }),
  hazard: mat(0xffffff, { map: tex(64, 64, stripes('#ffc400', '#16161a'), 0.7, 0.7), metalness: 0.3 }),
  ivory: mat(0xf4efe2, { roughness: 0.35 }),
  white: mat(0xf2f2ee, { roughness: 0.8 }),
  barrel: mat(0xffffff, { map: tex(64, 64, (g, w, h) => { g.fillStyle = '#b3261e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8e3d8'; g.fillRect(0, 0, 10, h); }, 4, 1), metalness: 0.5, roughness: 0.4 }),
  roller: mat(0xffffff, { map: tex(64, 64, (g, w, h) => { g.fillStyle = '#2d8f8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2f0e6'; g.fillRect(0, 0, 16, h); }, 3, 1) }),
  hay: mat(0xffffff, { map: tex(128, 128, noise('#d9b34a', ['#b58a28', '#f0d474', '#9c7420'], 1800), 2, 1), roughness: 1 }),
  log: mat(0xffffff, { map: tex(64, 64, noise('#6b4526', ['#4a2e17', '#85603c'], 500), 3, 2), roughness: 1 }),
  rock: mat(0x8d8f93, { roughness: 1, flatShading: true }),
  cliff: mat(0x7a6a58, { roughness: 1, flatShading: true }),
  orange: mat(0xf06b1f, { roughness: 0.4, metalness: 0.25 }),
  marble: mat(0xd9dde8, { metalness: 1, roughness: 0.12 }),
  water: mat(0x1f8fd0, { transparent: true, opacity: 0.68, roughness: 0.08, metalness: 0.4 }),
  tire: mat(0x15161a, { roughness: 0.9 }),
  rim: mat(0xd6dbe6, { metalness: 0.95, roughness: 0.2 }),
  glass: mat(0x1a2638, { metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.8 }),
  head: mat(0xffffff, { emissive: lin(0xfff2b0), emissiveIntensity: 1.2 }),
  red: mat(0xd6261f), green: mat(0x2c9a48), blue: mat(0x2a5fb8), skin: mat(0xd9a074), black: mat(0x1c1c20),
  leaf: mat(0x3f8a3a, { flatShading: true }),
  vest: mat(0xd8f21a, { emissive: lin(0x333a00) }),
  yellow: mat(0xf2b705, { roughness: 0.4, metalness: 0.3 }),
  tunnel: mat(0x2a2b33, { transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }),
  checker: mat(0xffffff, { map: tex(64, 64, g => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 16, j * 16, 16, 16); } }, 1, 1) }),
  cowhide: mat(0xffffff, { map: tex(64, 64, (g) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#26221f'; [[12, 14, 11], [44, 30, 14], [20, 50, 9], [56, 6, 7]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); }, 1, 1) }),
  building: mat(0xffffff, { map: tex(128, 256, windows), roughness: 0.6 }),
};
const KIND_MAT = { plank: M.wood, draw: M.hazard, shelf: M.dark, crate: M.crate, gate: M.hazard, press: M.hazard, wreck: M.iron, marble: M.marble, barrel: M.barrel, roller: M.roller, rock: M.rock, mill: M.orange, stopper: M.hazard, domino: M.ivory, cone: M.orange, hay: M.hay, log: M.log };

const geoCache = new Map(), shared = new Set();
const keep = g => { shared.add(g); return g; };
const cached = (key, make) => { let g = geoCache.get(key); if (!g) geoCache.set(key, g = keep(make())); return g; };
const BOX = keep(new THREE.BoxGeometry(1, 1, 1));
const CYL = keep(new THREE.CylinderGeometry(1, 1, 1, 18));
const SPH = keep(new THREE.SphereGeometry(1, 16, 12));
const CONE = keep(new THREE.ConeGeometry(1, 1, 8));
const ROCK = keep(new THREE.DodecahedronGeometry(1, 0));

function mesh(geo, m, parent, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
const block = (parent, m, w, h, d, x, y, z, shadow) => { const o = mesh(BOX, m, parent, x, y, z, shadow); o.scale.set(w, h, d); return o; };
const orb = (parent, m, rx, ry, rz, x, y, z) => { const o = mesh(SPH, m, parent, x, y, z); o.scale.set(rx, ry, rz); return o; };
function rod(parent, m, r, a, b) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
  const o = mesh(CYL, m, parent); o.scale.set(r, d.length(), r);
  o.position.copy(va).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return o;
}
function extrudeShape(shape, depth, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 14 });
  g.translate(0, 0, -(depth - 2 * bevel) / 2);
  return g;
}
const extrude = (pts, depth, bevel) => extrudeShape(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), depth, bevel);
function group(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

function label(text, bg, fg, h) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const font = '700 52px Barlow, system-ui, sans-serif';
  g.font = font; c.width = Math.ceil(g.measureText(text).width) + 44; c.height = 76;
  g.font = font; g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg; g.textBaseline = 'middle'; g.fillText(text, 22, 40);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, toneMapped: false, fog: false }));
  s.scale.set(h * c.width / c.height, h, 1);
  return s;
}
const signCache = new Map();
function roadSign(symbol) {
  let m = signCache.get(symbol);
  if (!m) signCache.set(symbol, m = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide, map: tex(128, 128, g => {
    g.translate(64, 64); g.rotate(Math.PI / 4); g.fillStyle = '#ffc400'; g.fillRect(-43, -43, 86, 86); g.strokeStyle = '#141414'; g.lineWidth = 6; g.strokeRect(-37, -37, 74, 74);
    g.rotate(-Math.PI / 4); g.fillStyle = '#141414'; g.font = '700 46px system-ui, "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(symbol, 0, 3);
  }) }));
  return m;
}
const PLANE = keep(new THREE.PlaneGeometry(1, 1));

/* ---------- figuras ---------- */
function person(parent, shirt, s = 1) {
  const g = group(parent); g.scale.setScalar(s);
  const legs = [-0.12, 0.12].map(x => { const p = group(g, x, 0.75, 0); block(p, M.dark, 0.16, 0.75, 0.18, 0, -0.37, 0); return p; });
  block(g, shirt, 0.46, 0.65, 0.28, 0, 1.08, 0);
  orb(g, M.skin, 0.17, 0.19, 0.17, 0, 1.6, 0);
  for (const x of [-0.31, 0.31]) block(g, shirt, 0.12, 0.6, 0.14, x, 1.08, 0);
  return { g, legs };
}
function cow(parent) {
  const g = group(parent); // mira hacia +z, la dirección en que cruza
  block(g, M.cowhide, 0.8, 0.75, 1.55, 0, 1.0, 0);
  const legs = [[-0.26, -0.55], [0.26, -0.55], [-0.26, 0.55], [0.26, 0.55]].map(([x, z]) => { const p = group(g, x, 0.7, z); block(p, M.white, 0.17, 0.7, 0.17, 0, -0.35, 0); return p; });
  block(g, M.cowhide, 0.46, 0.46, 0.52, 0, 1.38, 0.95);
  block(g, M.skin, 0.38, 0.22, 0.2, 0, 1.25, 1.26);
  for (const x of [-0.24, 0.24]) rod(g, M.ivory, 0.045, [x * 0.7, 1.6, 0.95], [x * 1.5, 1.82, 0.95]);
  rod(g, M.black, 0.04, [0, 1.3, -0.78], [0, 0.55, -0.95]);
  return { g, legs };
}
function truck(parent) {
  const g = group(parent);
  block(g, M.blue, 1.5, 1.7, 2.3, -2.2, 1.55, 0); block(g, M.glass, 0.08, 0.7, 2.0, -2.98, 1.95, 0);
  block(g, M.white, 3.9, 2.1, 2.4, 0.7, 1.85, 0); block(g, M.red, 3.92, 0.3, 2.42, 0.7, 1.6, 0);
  block(g, M.dark, 5.6, 0.25, 1.9, -0.2, 0.7, 0);
  for (const x of [-2.3, 0.9, 2.0]) for (const z of [-1.05, 1.05]) { const w = mesh(CYL, M.tire, g, x, 0.52, z); w.rotation.x = Math.PI / 2; w.scale.set(0.52, 0.34, 0.52); }
  mesh(CONE, M.red, g, -3.5, 0.35, 0.9).scale.set(0.2, 0.55, 0.2);
  return g;
}

const BODY_SHAPE = (() => {
  const s = new THREE.Shape();
  s.moveTo(-1.64, -0.12);
  s.lineTo(-1.73, -0.15); s.absarc(-1.15, -0.3, 0.6, Math.PI - 0.25, 0.25, true);
  s.lineTo(0.57, -0.15); s.absarc(1.15, -0.3, 0.6, Math.PI - 0.25, 0.25, true);
  s.quadraticCurveTo(1.84, -0.05, 1.72, 0.16); s.quadraticCurveTo(1.6, 0.34, 0.9, 0.4);
  s.lineTo(0.55, 0.45); s.lineTo(-1.35, 0.52); s.quadraticCurveTo(-1.72, 0.5, -1.7, 0.2);
  return s;
})();
const GLASS_SHAPE = (() => {
  const s = new THREE.Shape();
  s.moveTo(-1.02, 0.44); s.quadraticCurveTo(-0.82, 0.96, -0.45, 1.0); s.lineTo(0.02, 0.99); s.quadraticCurveTo(0.25, 0.94, 0.7, 0.42);
  return s;
})();

function buildCarMesh(lane) {
  const spec = lane.spec, g = new THREE.Group();
  const paint = mat(spec.color, { metalness: 0.6, roughness: 0.2 });
  const brake = mat(0x8a0f0f, { emissive: lin(0xff1500), emissiveIntensity: 0.15 });
  mesh(cached('body', () => extrudeShape(BODY_SHAPE, 1.72, 0.07)), paint, g);
  mesh(cached('glass', () => extrudeShape(GLASS_SHAPE, 1.4, 0.05)), M.glass, g);
  block(g, paint, 0.66, 0.07, 1.36, -0.24, 1.03, 0);
  for (const z of [-0.71, 0.71]) { block(g, paint, 0.09, 0.58, 0.04, -0.22, 0.72, z); block(g, paint, 0.18, 0.12, 0.2, 0.56, 0.52, z * 1.35); }
  const plate = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, map: tex(96, 96, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(48, 48, 44, 0, 7); c.fill(); c.fillStyle = '#111'; c.font = '700 50px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(spec.plate, 48, 52); }) });
  for (const z of [-0.87, 0.87]) { const p = mesh(PLANE, plate, g, -0.2, 0.17, z, false); p.scale.set(0.46, 0.46, 1); if (z < 0) p.rotation.y = Math.PI; }
  orb(g, M.ivory, 0.2, 0.2, 0.2, -0.3, 0.7, -0.25);
  for (const z of [-0.55, 0.55]) {
    block(g, M.head, 0.1, 0.12, 0.34, 1.73, 0.1, z, false);
    block(g, brake, 0.1, 0.13, 0.38, -1.74, 0.28, z, false);
    rod(g, M.rim, 0.07, [-1.6, -0.1, z * 0.7], [-1.88, -0.1, z * 0.7]);
  }
  block(g, M.dark, 0.14, 0.18, 1.6, 1.76, -0.07, 0);
  block(g, M.dark, 0.06, 0.2, 0.8, 1.76, 0.07, 0);
  block(g, paint, 0.36, 0.07, 1.8, -1.52, 0.72, 0);
  for (const z of [-0.6, 0.6]) block(g, M.dark, 0.1, 0.22, 0.07, -1.5, 0.6, z);
  const wheels = [0, 1].map(() => {
    const w = new THREE.Group();
    for (const z of [-0.96, 0.96]) {
      const s = Math.sign(z);
      mesh(cached('tire', () => new THREE.TorusGeometry(0.36, 0.14, 14, 30)), M.tire, w, 0, 0, z);
      const disc = mesh(CYL, M.dark, w, 0, 0, z); disc.rotation.x = Math.PI / 2; disc.scale.set(0.29, 0.2, 0.29);
      const hub = mesh(CYL, M.rim, w, 0, 0, z + s * 0.13); hub.rotation.x = Math.PI / 2; hub.scale.set(0.09, 0.08, 0.09);
      mesh(cached('lip', () => new THREE.TorusGeometry(0.28, 0.025, 8, 28)), M.rim, w, 0, 0, z + s * 0.12);
      for (let k = 0; k < 5; k++) { const a = k * 2 * Math.PI / 5, sp = block(w, M.rim, 0.06, 0.28, 0.04, -Math.sin(a) * 0.15, Math.cos(a) * 0.15, z + s * 0.11, false); sp.rotation.z = a; }
    }
    rod(w, M.dark, 0.06, [0, 0, -0.9], [0, 0, 0.9]);
    return w;
  });
  return { body: g, wheels, brake };
}

function bodyMesh(rec, lane) {
  const g = new THREE.Group(), m = rec.rotten ? M.rotten : KIND_MAT[rec.kind] || M.steel, depth = rec.depth;
  for (let f = rec.body.getFixtureList(); f; f = f.getNext()) {
    const s = f.getShape();
    if (s.getType() === 'circle') {
      const p = s.m_p, r = s.m_radius;
      if (rec.kind === 'wreck' || rec.kind === 'marble') mesh(cached('s' + r, () => new THREE.SphereGeometry(r, 28, 20)), m, g, p.x, p.y, 0);
      else { const o = mesh(CYL, m, g, p.x, p.y, 0); o.rotation.x = Math.PI / 2; o.scale.set(r, depth, r); }
    } else {
      const pts = s.m_vertices.slice(0, s.m_count).map(v => [+v.x.toFixed(3), +v.y.toFixed(3)]);
      mesh(cached(JSON.stringify(pts) + depth, () => extrude(pts, depth)), m, g);
      if (rec.kind === 'domino') {
        const h = Math.max(...pts.map(p => p[1])), w = Math.max(...pts.map(p => p[0]));
        block(g, lane.paint, w * 2 + 0.03, h * 0.12, depth + 0.03, 0, 0, 0, false);
        for (const y of [-0.55, 0.55]) { const d = mesh(CYL, M.tire, g, 0, y * h, depth / 2, false); d.rotation.x = Math.PI / 2; d.scale.set(w * 0.7, 0.04, w * 0.7); }
      }
      if (rec.kind === 'cone') { block(g, M.white, 0.3, 0.12, 0.52, 0, 0.42, 0, false); block(g, M.black, 0.72, 0.06, 0.72, 0, 0.03, 0, false); }
    }
  }
  if (rec.kind === 'wreck') { rod(g, M.dark, 0.08, [0, 0, 0], [0, -rec.rod + 0.8, 0]); rod(g, M.steel, 0.28, [0, 0, -1.7], [0, 0, 1.7]); }
  if (rec.kind === 'mill') rod(g, M.dark, 0.34, [0, 0, -1.75], [0, 0, 1.75]);
  if (rec.kind === 'press') { rod(g, M.rim, 0.22, [0, 1, 0], [0, 4.2, 0]); block(g, M.dark, 1.7, 0.18, 2.75, 0, -1.05, 0); }
  return g;
}

/* ---------- decorados de cada estación ---------- */
// Cada constructor puede devolver una función (dt, race, lane) que lo anima.
const walkers = (g, d, figures, from, to) => {
  let t = 0;
  return dt => {
    const s = d.s, u = s.state === 'on' ? 1 - Math.max(0, s.left) / s.total : s.state === 'off' && s.left < 0 ? 1 : 0;
    t += dt * 7;
    figures.forEach((f, i) => {
      f.g.position.z = from + (to - from) * Math.min(1, Math.max(0, u * 1.25 - i * 0.12));
      const moving = s.state === 'on';
      f.legs.forEach((l, k) => { l.rotation.x = moving ? Math.sin(t + i + k * Math.PI) * 0.45 : 0; });
    });
  };
};

const DECO = {
  water(g, d) {
    const bottom = d.shallow ? d.y - 2.6 : FLOOR;
    block(g, M.water, d.x1 - d.x0, d.y - bottom, 3.3, (d.x0 + d.x1) / 2, (d.y + bottom) / 2, 0, false).renderOrder = 2;
  },
  gantry(g, d) {
    for (const z of [-1.75, 1.75]) rod(g, M.steel, 0.1, [d.x, d.y - 0.5, z], [d.x, d.y + d.h + 0.2, z]);
    rod(g, M.steel, 0.14, [d.x, d.y + d.h + 0.2, -1.75], [d.x, d.y + d.h + 0.2, 1.75]);
  },
  pivot(g, d) { mesh(extrude([[-0.6, 0], [0.6, 0], [0, d.h - 0.1]], 2.2), M.orange, g, d.x, d.y, 0); },
  ropes(g, d) {
    const n = 12, y = t => d.y + 0.9 + 2.2 * Math.pow(2 * t - 1, 2), x = t => d.x0 + (d.x1 - d.x0) * t;
    for (const z of [-1.55, 1.55]) {
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; rod(g, M.wood, 0.06, [x(a), y(a), z], [x(b), y(b), z]); if (i) rod(g, M.wood, 0.025, [x(a), y(a), z], [x(a), d.y - 0.2, z]); }
      for (const px of [d.x0, d.x1]) rod(g, M.dark, 0.16, [px, d.y - 1, z], [px, d.y + 3.3, z]);
    }
  },
  start(g, d, lane) {
    for (const z of [-1.75, 1.75]) rod(g, lane.paint, 0.14, [d.x, d.y, z], [d.x, d.y + 3.9, z]);
    block(g, lane.paint, 0.2, 0.9, 3.7, d.x, d.y + 3.6, 0);
  },
  finish(g, d) {
    for (const z of [-1.75, 1.75]) rod(g, M.ivory, 0.14, [d.x, d.y, z], [d.x, d.y + 3.9, z]);
    block(g, M.checker, 0.2, 0.9, 3.7, d.x, d.y + 3.6, 0);
    block(g, M.checker, 1, 0.04, 3.2, d.x, d.y + 0.02, 0, false);
  },
  fans(g, d) {
    const blades = [];
    for (let x = d.x0 + 3; x < d.x1; x += 6.5) {
      rod(g, M.dark, 0.12, [x, d.y - 0.5, -1.8], [x, d.y + 2.6, -1.8]);
      const fan = group(g, x, d.y + 2.8, -1.5); fan.rotation.y = -0.9;
      mesh(cached('ring', () => new THREE.TorusGeometry(1.15, 0.09, 8, 28)), M.orange, fan);
      const b = group(fan); blades.push(b);
      for (let k = 0; k < 4; k++) block(b, M.steel, 0.28, 1.05, 0.06, -Math.sin(k * Math.PI / 2) * 0.55, Math.cos(k * Math.PI / 2) * 0.55, 0).rotation.z = k * Math.PI / 2;
    }
    const air = Array.from({ length: 14 }, (_, i) => ({ x: d.x0 + (i * 13 % 22), o: block(g, M.ivory, 0.9, 0.025, 0.025, 0, d.y + 0.7 + (i * 5 % 9) * 0.28, -1.2 + (i * 7 % 11) * 0.24, false) }));
    return dt => {
      blades.forEach(b => { b.rotation.z += dt * 17; });
      for (const a of air) { a.x -= dt * 16; if (a.x < d.x0) a.x += d.x1 - d.x0; a.o.position.x = a.x; }
    };
  },
  plate(g, d) {
    const p = block(g, M.red, 1.3, 0.16, 2.4, d.x, d.y + 0.07, 0, false);
    return () => { if (d.pressed) p.position.y = d.y - 0.03; };
  },
  chute(g, d) {
    for (const z of [-1.7, 1.7]) rod(g, M.dark, 0.12, [d.x, d.y, z], [d.x, d.y + 2.6, z]);
    block(g, M.hazard, 2, 0.7, 3.6, d.x, d.y + 2.8, 0);
  },
  light(g, d) {
    block(g, M.white, 0.3, 0.03, 3.1, d.x - 0.5, d.y + 0.02, 0, false);
    rod(g, M.dark, 0.09, [d.x, d.y - 0.4, -1.75], [d.x, d.y + 3.6, -1.75]);
    block(g, M.black, 0.5, 1.35, 0.5, d.x, d.y + 3.1, -1.5);
    const lamps = [0xff2a1a, 0xffc400, 0x25ff6a].map((c, i) => { const m = mat(0x222222, { emissive: lin(c), emissiveIntensity: 0 }); orb(g, m, 0.17, 0.17, 0.17, d.x - 0.25, d.y + 3.5 - i * 0.4, -1.5); return m; });
    return () => { const on = d.s.state === 'on' ? (d.s.left < 0.5 ? 1 : 0) : 2; lamps.forEach((m, i) => { m.emissiveIntensity = i === on ? 1.8 : 0.04; }); };
  },
  ped(g, d) {
    for (let i = -4; i <= 4; i++) block(g, M.white, 2.0, 0.025, 0.2, d.x, d.y + 0.015, i * 0.34, false);
    const people = [M.red, M.green, M.blue].map((m, i) => person(g, m, i === 1 ? 0.75 : 0.95));
    people.forEach((p, i) => { p.g.position.set(d.x - 0.6 + i * 0.6, d.y, -2.0); });
    return walkers(g, d, people, -2.0, 2.2);
  },
  cow(g, d) {
    const herd = [cow(g), cow(g)];
    herd.forEach((c, i) => c.g.position.set(d.x + i * 1.3, d.y, -2.4));
    return walkers(g, d, herd, -2.4, 2.6);
  },
  flag(g, d) {
    const p = person(g, M.vest); p.g.position.set(d.x, d.y, -1.35);
    orb(g, M.yellow, 0.22, 0.14, 0.22, d.x, d.y + 1.75, -1.35);
    rod(g, M.steel, 0.04, [d.x - 0.4, d.y + 0.8, -1.3], [d.x - 0.4, d.y + 2.1, -1.3]);
    const stopS = label('PARE', '#c62020', '#ffffff', 0.55), goS = label('SIGA', '#1d8a3c', '#ffffff', 0.55);
    for (const s of [stopS, goS]) { s.position.set(d.x - 0.4, d.y + 2.35, -1.3); g.add(s); }
    return () => { stopS.visible = d.s.state === 'on'; goS.visible = !stopS.visible; };
  },
  works(g, d) {
    for (let i = 0; i < 4; i++) block(g, M.hazard, 2.0, 0.45, 0.2, d.x + i * 2.6, d.y + 0.65, -1.75);
    block(g, M.yellow, 2.4, 0.9, 1.1, d.x + 4, d.y + 0.9, -2.35); block(g, M.glass, 0.9, 0.8, 0.9, d.x + 3.4, d.y + 1.75, -2.35);
    rod(g, M.yellow, 0.14, [d.x + 4.8, d.y + 1.3, -2.35], [d.x + 6.4, d.y + 2.8, -2.35]); rod(g, M.yellow, 0.11, [d.x + 6.4, d.y + 2.8, -2.35], [d.x + 7.4, d.y + 0.9, -2.35]);
    block(g, M.dark, 0.6, 0.45, 0.8, d.x + 7.5, d.y + 0.75, -2.35);
  },
  toll(g, d) {
    block(g, M.white, 1.1, 2.0, 0.6, d.x - 0.2, d.y + 1.0, -1.95); block(g, M.glass, 0.9, 0.7, 0.05, d.x - 0.2, d.y + 1.4, -1.63);
    block(g, M.red, 1.5, 0.2, 1.1, d.x - 0.2, d.y + 2.15, -1.85);
    const sg = label('PEAJE', '#123b7a', '#ffffff', 0.6); sg.position.set(d.x - 0.2, d.y + 2.75, -1.9); g.add(sg);
    const arm = group(g, d.x + 0.2, d.y + 1.05, -1.6);
    block(arm, M.hazard, 0.12, 0.14, 3.1, 0, 0, 1.55);
    return dt => { const goal = d.s.state === 'on' ? 0 : d.s.state === 'idle' ? 0 : -1.45; arm.rotation.x += (goal - arm.rotation.x) * Math.min(1, dt * 7); };
  },
  fuel(g, d) {
    for (const dx of [-1.2, 1.4]) { block(g, M.red, 0.6, 1.4, 0.45, d.x + dx, d.y + 0.7, -1.8); block(g, M.black, 0.4, 0.35, 0.05, d.x + dx, d.y + 1.05, -1.56); }
    for (const dx of [-2.8, 3]) rod(g, M.white, 0.12, [d.x + dx, d.y, -1.85], [d.x + dx, d.y + 3.6, -1.85]);
    block(g, M.white, 6.6, 0.25, 1.9, d.x + 0.1, d.y + 3.7, -1.2); block(g, M.red, 6.62, 0.12, 1.92, d.x + 0.1, d.y + 3.55, -1.2);
    const sg = label('GASOLINA', '#b3261e', '#ffffff', 0.7); sg.position.set(d.x, d.y + 4.35, -1.4); g.add(sg);
    const man = person(g, M.red, 0.9); man.g.position.set(d.x, d.y, -1.4);
    const hose = rod(g, M.black, 0.05, [d.x - 1.2, d.y + 1, -1.6], [d.x - 0.2, d.y + 0.8, -0.9]);
    return () => { hose.visible = d.s.state === 'on' && d.s.left < d.s.total; };
  },
  mechanic(g, d) {
    const crew = group(g);
    const man = person(crew, M.vest, 0.9); man.g.position.set(d.x + 1.2, d.y, 1.35); man.g.rotation.y = Math.PI;
    block(crew, M.red, 0.6, 0.3, 0.3, d.x + 2.0, d.y + 0.17, 1.35);
    if (d.wheel) mesh(cached('tire', () => new THREE.TorusGeometry(0.36, 0.14, 14, 30)), M.tire, crew, d.x - 1.9, d.y + 0.5, 1.5);
    let t = 0;
    return dt => { t += dt * 9; crew.visible = d.s.state === 'on' && d.s.left < d.s.total; man.g.position.y = d.y - 0.18 + Math.sin(t) * 0.1; };
  },
  nails(g, d) {
    for (let i = 0; i < 70; i++) mesh(CONE, M.steel, g, d.x + 3 + (i * 37 % 60) / 12, d.y + 0.08, -1.4 + (i * 23 % 29) / 10, false).scale.set(0.04, 0.16, 0.04);
    block(g, M.wood, 1.6, 0.08, 0.5, d.x + 5.5, d.y + 0.05, -1.3);
  },
  truck(g, d) {
    const t = truck(g); t.position.set(d.x, d.y, 0);
    const cables = group(t); rod(cables, M.dark, 0.05, [-2, 2.4, 0], [0, 25, 0]); rod(cables, M.dark, 0.05, [2, 2.9, 0], [0, 25, 0]);
    let seen = false, up = 0;
    return dt => {
      const s = d.s;
      if (s.state === 'on') seen = true;
      if (s.state === 'off' && seen) up += dt;
      t.visible = s.state !== 'off' || (seen && up < 2.2);
      t.position.y = d.y + up * up * 3; cables.visible = up > 0;
    };
  },
  crossing(g, d, lane, ctx) {
    for (const dx of [-0.75, 0.75]) block(g, M.steel, 0.14, 0.08, 3.9, d.x + dx, d.y + 0.14, 0, false);
    for (let z = -1.7; z <= 1.7; z += 0.55) block(g, M.wood, 2.2, 0.05, 0.28, d.x, d.y + 0.1, z, false);
    const px = d.x - 2.6;
    rod(g, M.white, 0.09, [px, d.y - 0.3, -1.75], [px, d.y + 2.8, -1.75]);
    const cross = group(g, px, d.y + 2.75, -1.6);
    for (const a of [0.7, -0.7]) block(cross, M.white, 0.06, 0.2, 1.4, 0, 0, 0).rotation.x = a;
    const lamps = [-0.3, 0.3].map(z => { const m = mat(0x330000, { emissive: lin(0xff1a00), emissiveIntensity: 0 }); orb(g, m, 0.16, 0.16, 0.16, px - 0.1, d.y + 2.1, -1.5 + z); return m; });
    const arm = group(g, px, d.y + 1.1, -1.6);
    block(arm, M.hazard, 0.1, 0.14, 3.1, 0, 0, 1.55);
    return (dt, race) => {
      const shut = d.s.shut, blink = Math.floor(race.t * 3) % 2;
      lamps.forEach((m, i) => { m.emissiveIntensity = shut && blink === i ? 2.2 : 0.05; });
      const goal = shut && !d.s.pass ? 0 : -1.45;
      arm.rotation.x += (goal - arm.rotation.x) * Math.min(1, dt * 5);
    };
  },
  drawposts(g, d) {
    for (const z of [-1.72, 1.72]) {
      rod(g, M.dark, 0.18, [d.x - 0.3, d.y - 1.5, z], [d.x - 0.3, d.y + 5.2, z]);
      rod(g, M.steel, 0.04, [d.x - 0.3, d.y + 5.1, z], [d.x + 7.6, d.y + 0.1, z]);
    }
    block(g, M.red, 0.3, 0.35, 3.6, d.x - 0.3, d.y + 5.2, 0);
  },
  cliff(g, d, lane, ctx) {
    if (ctx.slot !== CARS.length - 1) return;
    for (let i = 0; i < 40; i++) {
      const r = mesh(ROCK, M.cliff, g, d.x0 + (i * 7 % 33) / 33 * (d.x1 - d.x0), d.y - 6 + (i % 8) * 1.6, -3.6 - (i % 5) * 0.6, false);
      r.scale.set(1.6 + i % 3, 1.4 + i % 2, 1.5); r.rotation.set(i, i * 2, i * 3);
    }
  },
  tunnel(g, d) {
    const len = d.x1 - d.x0;
    for (let x = d.x0; x <= d.x1; x += 6) {
      mesh(cached('arch', () => new THREE.TorusGeometry(2.25, 0.09, 8, 18, Math.PI)), M.cliff, g, x, d.y + 1.1, 0).rotation.y = Math.PI / 2;
      for (const z of [-2.25, 2.25]) rod(g, M.cliff, 0.09, [x, d.y - 0.5, z], [x, d.y + 1.1, z]);
      block(g, M.head, 0.5, 0.08, 0.25, x, d.y + 3.15, 0, false);
    }
    const roof = mesh(cached('roof' + len.toFixed(1), () => new THREE.CylinderGeometry(2.3, 2.3, len, 20, 1, true, 0, Math.PI)), M.tunnel, g, (d.x0 + d.x1) / 2, d.y + 1.1, 0, false);
    roof.rotation.z = Math.PI / 2;
  },
  rain(g, d) {
    const n = 150, im = new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial({ color: 0xb8d4ff, transparent: true, opacity: 0.55 }), n), dummy = new THREE.Object3D();
    im.frustumCulled = false; g.add(im);
    dummy.scale.set(0.02, 0.75, 0.02); dummy.rotation.z = -0.22;
    const P = Array.from({ length: n }, (_, i) => ({ x: d.x0 + Math.random() * (d.x1 - d.x0), y: Math.random() * 11, z: (i % 17) / 17 * 3.8 - 1.9 }));
    for (let x = d.x0; x < d.x1; x += 5) orb(g, M.dark, 3.4, 1.0, 2.2, x, d.y + 12, 0).castShadow = false;
    return dt => {
      P.forEach((p, i) => { p.y -= dt * 22; p.x -= dt * 4; if (p.y < 0) p.y += 11; if (p.x < d.x0) p.x += d.x1 - d.x0; dummy.position.set(p.x, d.y + p.y, p.z); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.instanceMatrix.needsUpdate = true;
    };
  },
  windsock(g, d) {
    rod(g, M.white, 0.07, [d.x, d.y - 0.5, -1.75], [d.x, d.y + 3.4, -1.75]);
    const sock = group(g, d.x, d.y + 3.3, -1.6);
    const c = mesh(CONE, M.orange, sock, -0.7, 0, 0); c.scale.set(0.28, 1.4, 0.28); c.rotation.z = Math.PI / 2;
    let t = 0;
    return dt => { t += dt; sock.rotation.z = (d.force ? 0.1 : 1.2) + Math.sin(t * 6) * 0.08; };
  },
  boat() {}, // se dibuja una sola vez para todos los carriles
};

/* ---------- paisaje ---------- */
function baseScene(length) {
  const scene = new THREE.Scene();
  scene.background = lin(0x8fc4ee);
  scene.fog = new THREE.Fog(lin(0x8fc4ee), 90, 340);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    // encodings_fragment es obligatorio: PMREM de r128 espera RGBE y sin él todo sale negro
    fragmentShader: 'varying float h; void main(){ vec3 c = h>0. ? mix(vec3(.9,.92,1.), vec3(.15,.35,.75), h) : vec3(.12,.14,.08); if(h>.55 && h<.7) c = vec3(2.2); gl_FragColor = vec4(c,1.);\n#include <encodings_fragment>\n }',
  })));
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env).texture;
  pm.dispose();

  const hemi = new THREE.HemisphereLight(lin(0xcfe6ff), lin(0x55603a), 0.55);
  const sun = new THREE.DirectionalLight(lin(0xfff0d0), 1.7);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);

  const ground = mesh(new THREE.PlaneGeometry(length + 600, 500), mat(0xffffff, { map: tex(128, 128, noise('#4f8a3a', ['#427a30', '#619b47'], 1400), (length + 600) / 12, 42), roughness: 1 }), scene, length / 2, FLOOR, -100, false);
  ground.rotation.x = -Math.PI / 2;
  const mount = mat(0x58708f, { flatShading: true, roughness: 1 }), snow = mat(0xf2f6ff, { flatShading: true });
  for (let i = 0; i < length / 55 + 8; i++) {
    const h = 35 + (i * 37 % 40), w = 40 + (i * 53 % 30), x = i * 55 - 90, z = -210 - (i * 29 % 60);
    mesh(CONE, mount, scene, x, FLOOR + h / 2, z, false).scale.set(w, h, w);
    mesh(CONE, snow, scene, x, FLOOR + h * 0.86, z, false).scale.set(w * 0.29, h * 0.29, w * 0.29);
  }
  const cloud = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, fog: false });
  for (let i = 0; i < length / 60 + 4; i++) for (let k = 0; k < 4; k++) {
    const o = mesh(SPH, cloud, scene, i * 60 - 60 + k * 7, 52 + (i * 13 % 18) + (k % 2) * 3, -150 - (i * 41 % 60), false);
    o.scale.set(9 - k, 3.4, 5);
  }
  return { scene, sun, hemi };
}

function instances(scene, geo, material, items, shadow) {
  if (!items.length) return;
  const im = new THREE.InstancedMesh(geo, material, items.length), dummy = new THREE.Object3D();
  items.forEach((it, i) => { dummy.position.set(it[0], it[1], it[2]); dummy.scale.set(it[3], it[4], it[5]); dummy.rotation.set(0, it[6] || 0, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
  im.frustumCulled = false; im.castShadow = !!shadow;
  scene.add(im);
  return im;
}

// el paisaje cambia con la zona: ciudad, campo, montaña o industria
function scenery(scene, sections, end) {
  const back = -LW * 4 - 6;
  const L = { building: [], pine: [], trunk: [], round: [], barn: [], roof: [], fence: [], peak: [], tank: [], chimney: [], lamp: [], bulb: [] };
  const r = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
  let n = 0;
  for (let x = -40; x < end + 80; x += 3.5, n++) {
    let theme = 'farm';
    for (const s of sections) if (x >= s.x) theme = s.theme;
    const z = back - 6 - r(n, 1) * 55, k = 0.8 + r(n, 2) * 0.8;
    const pine = (dz = z) => { L.pine.push([x, FLOOR + 4 * k, dz, 1.7 * k, 5 * k, 1.7 * k]); L.trunk.push([x, FLOOR + k, dz, 0.35, 2 * k, 0.35]); };
    if (theme === 'city') {
      if (n % 2 === 0) { const h = 8 + r(n, 3) * 24; L.building.push([x, FLOOR + h / 2, back - 10 - r(n, 4) * 34, 6, h, 6]); }
      if (n % 4 === 1) { L.lamp.push([x, FLOOR + 8, back, 0.14, 16, 0.14]); L.bulb.push([x, FLOOR + 16, back + 0.5, 0.35, 0.25, 0.35]); }
    } else if (theme === 'farm') {
      L.round.push([x, FLOOR + 2.6 * k, z, 2 * k, 2.2 * k, 2 * k]); L.trunk.push([x, FLOOR + k, z, 0.3, 2 * k, 0.3]);
      if (n % 11 === 3) { L.barn.push([x, FLOOR + 3, back - 5, 7, 6, 5]); L.roof.push([x, FLOOR + 7.6, back - 5, 5.2, 3.4, 4, Math.PI / 4]); }
      L.fence.push([x, FLOOR + 1.1, back, 3.4, 0.15, 0.12]); L.fence.push([x, FLOOR + 0.7, back, 0.16, 1.4, 0.16]);
    } else if (theme === 'mountain') {
      pine(); pine(z - 9);
      if (n % 5 === 0) { const h = 18 + r(n, 5) * 22; L.peak.push([x, FLOOR + h / 2, back - 45 - r(n, 6) * 25, 14, h, 14]); }
    } else {
      if (n % 6 === 0) L.tank.push([x, FLOOR + 4, back - 8 - r(n, 7) * 20, 4, 8, 4]);
      if (n % 9 === 4) L.chimney.push([x, FLOOR + 11, back - 30, 1.3, 22, 1.3]);
      if (n % 3 === 0) pine(back - 45 - r(n, 8) * 20);
    }
  }
  instances(scene, BOX, M.building, L.building);
  instances(scene, CONE, mat(0x2c6e3c, { flatShading: true }), L.pine);
  instances(scene, CYL, mat(0x6b4526), L.trunk);
  instances(scene, SPH, M.leaf, L.round);
  instances(scene, BOX, mat(0x9c3b2e), L.barn);
  instances(scene, keep(new THREE.ConeGeometry(1, 1, 4)), mat(0x4a4f5c), L.roof);
  instances(scene, BOX, M.white, L.fence);
  instances(scene, CONE, mat(0x6f6b66, { flatShading: true, roughness: 1 }), L.peak);
  instances(scene, CYL, M.steel, L.tank);
  instances(scene, CYL, mat(0xb0563f), L.chimney);
  instances(scene, CYL, M.dark, L.lamp);
  instances(scene, SPH, M.head, L.bulb);
}

function stands(scene, x, z) {
  for (let r = 0; r < 5; r++) block(scene, M.steel, 36, 0.4, 1.6, x, FLOOR + 3 + r * 1.3, z - r * 1.6);
  const colors = [0xe0312f, 0x1f6fe5, 0x1fa64a, 0xf2b705, 0x8b3fd1, 0xf5f5f5];
  const crowd = instances(scene, CYL, mat(0xffffff), Array.from({ length: 220 }, (_, i) => [x - 17.5 + Math.floor(i / 5) * 0.8, FLOOR + 3.7 + (i % 5) * 1.3, z - (i % 5) * 1.6, 0.3, 1, 0.3]));
  for (let i = 0; i < 220; i++) crowd.setColorAt(i, lin(colors[(i * 7 + i % 5) % 6]));
}

function buildLane(scene, lane, slot) {
  const root = group(scene, 0, 0, -slot * LW), track = lane.track;
  lane.paint = mat(lane.spec.color, { metalness: 0.3, roughness: 0.4 });
  const piers = [], rails = [], dashes = [], anim = [], culled = [];
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion();

  for (const r of track.roads) {
    const pts = r.pts, shape = pts.concat(pts.slice().reverse().map(p => [p[0], p[1] - 0.6]));
    // ExtrudeGeometry: grupo 0 = costados, grupo 1 = superficie de rodadura
    mesh(extrude(shape, 3.2), [M.deck, M[r.mat]], root, 0, 0, 0, false);
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], len = Math.hypot(x1 - x0, y1 - y0);
      for (const z of [-1.62, 1.62]) rails.push([(x0 + x1) / 2, (y0 + y1) / 2 - 0.02, z, len, x1 - x0, y1 - y0]);
      if ((r.mat === 'road' || r.mat === 'wet') && len > 1.5) {
        const k = Math.floor(len / 2.6);
        for (let j = 0; j < k; j++) { const u = (j + 0.5) / k; dashes.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 0.012, 0, 1.1, x1 - x0, y1 - y0]); }
      }
      for (let x = Math.ceil(x0 / 7) * 7; x < x1; x += 7) piers.push([x, y0 + (y1 - y0) * (x - x0) / (x1 - x0) - 0.6]);
    }
  }
  const strip = (list, geo, material, place) => {
    const im = new THREE.InstancedMesh(geo, material, list.length), dummy = new THREE.Object3D();
    list.forEach((s, i) => { place(dummy, s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.frustumCulled = false; root.add(im);
  };
  strip(rails, CYL, lane.paint, (o, [x, y, z, len, dx, dy]) => { o.position.set(x, y, z); o.quaternion.setFromUnitVectors(up, dir.set(dx, dy, 0).normalize()); o.scale.set(0.07, len, 0.07); });
  strip(dashes, BOX, M.white, (o, [x, y, z, len, dx, dy]) => { o.position.set(x, y, z); o.quaternion.copy(q.setFromAxisAngle(dir.set(0, 0, 1), Math.atan2(dy, dx))); o.scale.set(len, 0.012, 0.1); });
  strip(piers, BOX, M.steel, (o, [x, y]) => { o.position.set(x, (y + FLOOR) / 2, 0); o.scale.set(0.22, y - FLOOR, 0.9); });

  for (const d of track.deco) {
    const g = group(root);
    const fn = DECO[d.type](g, d, lane, { slot });
    culled.push([g, d.x !== undefined ? d.x : (d.x0 + d.x1) / 2]);
    if (fn) anim.push([g, fn]);
  }
  track.sections.forEach((s, i) => {
    const g = group(root);
    if (i) {
      rod(g, M.steel, 0.06, [s.x + 1.5, s.y - 0.4, -1.72], [s.x + 1.5, s.y + 2.1, -1.72]);
      const p = mesh(PLANE, roadSign(s.sign), g, s.x + 1.5, s.y + 2.5, -1.66, false); p.scale.set(1.15, 1.15, 1); p.rotation.y = -0.5;
    }
    if (slot === CARS.length - 1) { const sp = label(`${i + 1}. ${s.name}`, '#101528', '#ffc83d', 1.15); sp.position.set(s.x + 8, s.minY + 8.5, -3); g.add(sp); }
    culled.push([g, s.x]);
  });

  const bodies = track.bodies.map(rec => { const m = bodyMesh(rec, lane); root.add(m); return { rec, m }; });
  const car = buildCarMesh(lane);
  root.add(car.body, ...car.wheels);
  const tag = label(slot === 0 ? '▼ TÚ · ' + lane.spec.name : lane.spec.name, lane.spec.css, lane.spec.id === 'amarillo' ? '#1b1300' : '#ffffff', slot === 0 ? 0.65 : 0.55);
  root.add(tag);
  const crane = group(root);
  rod(crane, M.dark, 0.06, [0, 1.6, 0], [0, 30, 0]);
  block(crane, M.hazard, 2.4, 0.22, 1.2, 0, 1.6, 0);
  rod(crane, M.dark, 0.05, [-1.1, 1.6, 0], [-1.4, 0.4, 0]); rod(crane, M.dark, 0.05, [1.1, 1.6, 0], [1.4, 0.4, 0]);
  return { lane, slot, root, bodies, anim, culled, car, tag, crane, z: -slot * LW, rescues: 0 };
}

// tren y barco: uno solo, cruza los cinco carriles
function shared3d(scene, race) {
  const track = race.lanes[0].track, zMid = -LW * 2;
  const cross = track.deco.find(d => d.type === 'crossing'), boatD = track.deco.find(d => d.type === 'boat');
  block(scene, M.cliff, 2.6, 0.4, 120, cross.x, cross.y - 0.85, zMid, false);
  for (let z = zMid - 58; z < zMid + 60; z += 6) block(scene, M.dark, 0.5, cross.y - 1 - FLOOR, 0.5, cross.x, (cross.y - 1 + FLOOR) / 2, z, false);
  for (const dx of [-0.75, 0.75]) for (const [za, zb] of [[1.9, 50], [-70, -LW * 4 - 1.9]]) block(scene, M.steel, 0.14, 0.1, zb - za, cross.x + dx, cross.y - 0.55, (za + zb) / 2, false);

  const train = group(scene, cross.x, cross.y, 0);
  [0, 1, 2, 3].forEach(i => {
    const car = group(train, 0, 0, 13.5 - i * 9);
    block(car, i ? [M.red, M.blue, M.green][i - 1] : M.yellow, 2.2, i ? 2.1 : 2.4, 8.4, 0, i ? 1.75 : 1.9, 0);
    block(car, M.dark, 2.0, 0.4, 8.6, 0, 0.55, 0);
    for (const z of [-3, -1.8, 1.8, 3]) for (const x of [-0.8, 0.8]) { const w = mesh(CYL, M.iron, car, x, 0.4, z); w.rotation.z = Math.PI / 2; w.scale.set(0.42, 0.25, 0.42); }
    for (let z = -3; z <= 3; z += 1.5) block(car, M.glass, 2.24, 0.7, 0.9, 0, 2.25, z, false);
    if (!i) { for (const x of [-0.6, 0.6]) orb(car, M.head, 0.18, 0.18, 0.12, x, 1.4, 4.25); }
  });
  train.rotation.y = Math.PI; // la locomotora va hacia -z

  const water = boatD.y;
  block(scene, M.water, 7.8, 0.5, 90, boatD.x, water - 0.3, zMid, false).renderOrder = 1;
  const boat = group(scene, boatD.x, water, 0);
  block(boat, M.white, 3.2, 1.2, 7, 0, 0.5, 0); block(boat, M.red, 3.24, 0.3, 7.04, 0, 0.15, 0);
  const bow = mesh(CONE, M.white, boat, 0, 0.5, -4.4); bow.rotation.x = -Math.PI / 2; bow.scale.set(1.6, 1.8, 0.6);
  block(boat, M.blue, 2.2, 1.0, 2.4, 0, 1.6, 1.4);
  rod(boat, M.wood, 0.11, [0, 1, -0.8], [0, 8, -0.8]);
  block(boat, M.ivory, 0.06, 3.8, 2.4, 0, 5.4, 0.4);

  return (r) => {
    const tr = r.sched.train, a = (r.t + tr.phase) % tr.period;
    train.visible = a > 1.2 && a < tr.dur;
    if (train.visible) train.position.z = 38 - (a - 1.2) / (tr.dur - 1.2) * 94;
    const bt = r.sched.boat, b = (r.t + bt.phase) % bt.period;
    boat.visible = b > 0.8 && b < bt.dur - 0.4;
    if (boat.visible) boat.position.z = 22 - (b - 0.8) / (bt.dur - 1.2) * 60;
    return { trainOn: train.visible, trainX: cross.x };
  };
}

/* ---------- partículas ---------- */
function particles(scene) {
  const N = 500, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  const P = Array.from({ length: N }, () => ({ life: 0 })), dummy = new THREE.Object3D();
  im.frustumCulled = false;
  dummy.scale.setScalar(0); dummy.updateMatrix();
  for (let i = 0; i < N; i++) { im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, lin(0xffffff)); }
  scene.add(im);
  let next = 0;
  return {
    emit(x, y, z, color, size, vx, vy, g, life) {
      const i = next++ % N;
      P[i] = { x, y, z: z + (Math.random() - 0.5) * 1.6, vx: vx + (Math.random() - 0.5) * 3, vy: vy * (0.5 + Math.random()), vz: (Math.random() - 0.5) * 2, g, life, max: life, size };
      im.setColorAt(i, lin(color)); im.instanceColor.needsUpdate = true;
    },
    update(dt) {
      P.forEach((p, i) => {
        if (p.life <= 0) return;
        p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        dummy.position.set(p.x, p.y, p.z); dummy.scale.setScalar(Math.max(0, p.size * p.life / p.max)); dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------- sonido (sintetizado) ---------- */
const audio = {
  on: true, ctx: null,
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.ctx = new A();
    this.master = c.createGain(); this.master.connect(c.destination);
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 500;
    this.eng = c.createGain(); this.eng.gain.value = 0; this.lp.connect(this.eng); this.eng.connect(this.master);
    this.osc = [['sawtooth', 1], ['square', 0.5]].map(([type, k]) => { const o = c.createOscillator(); o.type = type; o.k = k; o.connect(this.lp); o.start(); return o; });
    this.noise = c.createBuffer(1, c.sampleRate * 0.4, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  },
  engine(speed, level) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, f = 42 + speed * 4.2;
    this.osc.forEach(o => o.frequency.setTargetAtTime(f * o.k, t, 0.05));
    this.lp.frequency.setTargetAtTime(300 + speed * 30, t, 0.1);
    this.eng.gain.setTargetAtTime(this.on ? level : 0, t, 0.1);
  },
  hit(v) {
    if (!this.ctx || !this.on) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = Math.min(0.5, v);
    s.connect(f); f.connect(g); g.connect(this.master); s.start();
  },
  beep(freq, dur, delay = 0, type = 'triangle', vol = 0.25) {
    if (!this.ctx || !this.on) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime + delay;
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur);
  },
};

/* ---------- cámaras ---------- */
const CAMS = ['Seguir', 'Lateral', 'Cabina', 'Frontal', 'Aérea', 'TV', 'General', 'Libre'];
const cam = { mode: 0, target: 'me', station: -1, zoom: 1, yaw: -0.5, pitch: 0.4, mini: false };
const look = new THREE.Vector3(), camPos = new THREE.Vector3(), goalPos = new THREE.Vector3(), goalLook = new THREE.Vector3();

let G = null, chosen = null, speed = 1, paused = false;

function targetView(which = cam.target) {
  if (which === 'me') return G.views[0];
  const lane = which === 'leader' ? Sim.standings(G.race)[0] : G.race.lanes[which];
  return G.views.find(v => v.lane === lane);
}

// posición y punto de mira de una cámara de tipo `mode` sobre el carro (o la estación) v
function frameShot(mode, v, station, aspect, outPos, outLook) {
  let p = v.lane.car.chassis.getPosition(), angle = v.lane.car.chassis.getAngle();
  if (station >= 0) { const s = v.lane.track.sections[station]; const next = v.lane.track.sections[station + 1];
    p = { x: next ? (s.x + next.x) / 2 : v.lane.track.finishX, y: s.y + 0.8 }; angle = 0; mode = mode === 2 ? 0 : mode; }
  const z = v.z, narrow = aspect < 0.8 ? 1.7 : aspect < 1.2 ? 1.3 : 1, k = cam.zoom * narrow;
  const set = (dx, dy, dz, lx, ly, lz) => { outPos.set(p.x + dx * k, p.y + dy * k, z + dz * k); outLook.set(p.x + lx, p.y + ly, z + lz); };
  let fov = 42;
  if (mode === 0) set(-9, 7.5, 15, 4, 0.5, -3);
  else if (mode === 1) set(0.5, 2.6 + v.slot * 1.1, 11.5, 1, 0.5, 0);
  else if (mode === 2) {
    const c = Math.cos(angle), s = Math.sin(angle), at = (x, y) => [p.x + c * x - s * y, p.y + s * x + c * y];
    const a = at(0.15, 1.45), b = at(9, 0.55);
    outPos.set(a[0], a[1], z); outLook.set(b[0], b[1], z);
    fov = 68 * Math.min(1.4, Math.max(0.6, cam.zoom));
  } else if (mode === 3) set(8.5, 2.4, 3.2, -1, 0.5, 0);
  else if (mode === 4) set(-4, 30, 11, 4, 0, -1);
  else if (mode === 5) {
    const x = Math.floor((p.x + 12) / 34) * 34 + 16, y = v.lane.track.sections[station >= 0 ? station : v.lane.sec].y;
    outPos.set(x, y + 5 + v.slot * 0.8, z + 17); outLook.set(p.x, p.y + 0.5, z);
    fov = Math.max(14, Math.min(48, 2 * Math.atan(5.5 / outPos.distanceTo(outLook)) * 180 / Math.PI * cam.zoom * narrow));
  } else if (mode === 6) set(-24, 27, 38, 9, -1, -8);
  else {
    const d = 15 * k;
    outPos.set(p.x - Math.sin(-cam.yaw) * Math.cos(cam.pitch) * d, p.y + Math.sin(cam.pitch) * d, z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * d);
    outLook.set(p.x, p.y + 0.5, z);
  }
  return fov;
}

function updateCamera(dt, snap) {
  const v = targetView();
  const fov = frameShot(cam.mode, v, cam.station, camera.aspect, goalPos, goalLook);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const rigid = snap || cam.mode === 2 || cam.mode === 5 || cam.mode === 7;
  if (rigid) { camPos.copy(goalPos); look.copy(goalLook); }
  else {
    const k = 1 - Math.exp(-dt * 4), kx = Math.min(1, k * 3);
    camPos.lerp(goalPos, k); look.lerp(goalLook, k);
    // la x se sigue casi sin retraso para que el carro no se salga del encuadre
    camPos.x += (goalPos.x - camPos.x) * kx; look.x += (goalLook.x - look.x) * kx;
  }
  camera.position.copy(camPos); camera.lookAt(look);
}

/* ---------- juego ---------- */
function disposeScene(scene) {
  scene.traverse(o => {
    if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose();
    if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); }
  });
  if (scene.environment) scene.environment.dispose();
}

function newRace(preview) {
  if (G) disposeScene(G.scene);
  slow = frames = 0;
  let hitAt = 0;
  const player = preview ? 0 : chosen;
  const race = Sim.createRace((Math.random() * 1e9) | 0, (i, n) => {
    if (i !== player || !G || G.preview || performance.now() - hitAt < 90) return;
    hitAt = performance.now(); audio.hit(n / 900);
  });
  const L = race.lanes[0].track.finishX;
  const { scene, sun, hemi } = baseScene(L);
  const order = [player, ...[0, 1, 2, 3, 4].filter(i => i !== player)];
  const views = order.map((i, slot) => buildLane(scene, race.lanes[i], slot));
  scenery(scene, race.lanes[0].track.sections, L);
  stands(scene, 14, -26); stands(scene, L, -26);
  const common = shared3d(scene, race);
  G = { race, scene, sun, hemi, views, common, player, preview, countdown: 3.6, acc: 0, parts: particles(scene), announced: false, ended: false, msgT: 0, lastBeep: 4, feed: [], storm: 0, horn: false, time: 0 };

  const bar = $('track'); bar.textContent = '';
  G.dots = race.lanes.map((l, i) => { const d = document.createElement('div'); d.className = 'dot' + (i === player ? ' me' : ''); d.style.background = l.spec.css; d.title = l.spec.name; bar.appendChild(d); return d; });
  bar.appendChild(G.dots[player]);

  $('rank').innerHTML = CARS.map(() => '<li><button type="button"><span></span><s></s><span></span><span></span></button></li>').join('');
  [...$('rank').querySelectorAll('button')].forEach(b => { b.onclick = () => setTarget(+b.dataset.lane); });
  $('selTarget').innerHTML = '<option value="me">Mi carro</option><option value="leader">El líder</option>' + CARS.map((c, i) => `<option value="${i}">${c.name}</option>`).join('');
  $('selStation').innerHTML = '<option value="-1">En vivo</option>' + race.lanes[0].track.sections.map((s, i) => `<option value="${i}">${i + 1}. ${s.name}</option>`).join('');
  cam.target = 'me'; cam.station = -1;
  $('feed').textContent = '';
  updateCamera(0, true);
}

function sync(dt) {
  const camX = look.x, race = G.race;
  for (const v of G.views) {
    const lane = v.lane, car = lane.car, p = car.chassis.getPosition();
    v.car.body.position.set(p.x, p.y, 0); v.car.body.rotation.z = car.chassis.getAngle();
    car.wheels.forEach((w, i) => { const q = w.getPosition(); v.car.wheels[i].position.set(q.x, q.y, 0); v.car.wheels[i].rotation.z = w.getAngle(); });
    v.car.brake.emissiveIntensity = lane.braking && !G.preview ? 1.6 : 0.15;
    v.tag.position.set(p.x, p.y + 2.1, 0);
    v.tag.visible = !(cam.mode === 2 && v === targetView());
    v.crane.visible = !!lane.rescue; v.crane.position.set(p.x, p.y, 0);
    for (const { rec, m } of v.bodies) {
      const q = rec.body.getPosition();
      if (rec.fallen !== undefined) {
        const u = race.t - rec.fallen;
        m.visible = u < 1.6;
        m.position.set(q.x, q.y - 4.9 * u * u, 2.5 * u); m.rotation.set(2.5 * u, 0, rec.body.getAngle());
        continue;
      }
      m.visible = (rec.body.isActive() || !!rec.parked) && Math.abs(q.x - camX) < 110;
      if (m.visible) { m.position.set(q.x, q.y, 0); m.rotation.z = rec.body.getAngle(); }
    }
    for (const [g, x] of v.culled) g.visible = Math.abs(x - camX) < 150;
    for (const [g, fn] of v.anim) if (g.visible) fn(dt, race, lane);

    if (dt <= 0 || race.t <= 0) continue;
    const vel = car.chassis.getLinearVelocity();
    const water = lane.track.zones.find(z => z.type === 'water' && p.x > z.x0 && p.x < z.x1 && p.y < z.y + 1);
    const mud = lane.track.zones.find(z => z.type === 'mud' && p.x > z.x0 && p.x < z.x1);
    if (Math.abs(vel.x) > 2 && !lane.rescue) {
      const bx = p.x - 1.2, by = p.y - 0.65;
      if (water) for (let i = 0; i < 4; i++) G.parts.emit(bx + i * 0.6, water.y, v.z, 0xdff4ff, 0.14, -vel.x * 0.15, 5, 12, 0.7);
      else if (mud) for (let i = 0; i < 2; i++) G.parts.emit(bx, by, v.z, 0x4a2f18, 0.15, -3, 4, 12, 0.7);
      else if (!lane.airborne && Math.random() < 0.35) G.parts.emit(bx, by, v.z, 0xcfc6b4, 0.12, -1, 1, -0.5, 0.5);
    }
    if (lane.hold && lane.hold.kind === 'smoke' && Math.abs(vel.x) < 1 && Math.random() < 0.6) G.parts.emit(p.x + 1.2, p.y + 0.5, v.z, Math.random() < 0.5 ? 0x777777 : 0xbbbbbb, 0.3, 0, 2.2, -1, 1.3);
    if (lane.rescue && lane.rescues !== v.rescues) {
      v.rescues = lane.rescues;
      if (lane.rescue.why === 'cayó al agua') for (let i = 0; i < 60; i++) G.parts.emit(lane.rescue.from[0], lane.rescue.from[1], v.z, 0xdff4ff, 0.28, 0, 11, 12, 1.2);
    }
  }
}

// novedades de la carrera, con las del carro propio resaltadas
function news() {
  const mine = G.race.lanes[G.player];
  for (const l of G.race.lanes) while (l.news.length) {
    const text = l.news.shift(), li = document.createElement('li');
    li.innerHTML = `<s style="background:${l.spec.css}"></s><span><b>${l.spec.name}</b> ${text}</span>`;
    $('feed').prepend(li);
    G.feed.unshift({ li, t: 6 });
    while (G.feed.length > 4) G.feed.pop().li.remove();
    if (l === mine) audio.beep(text.startsWith('grúa') ? 200 : 330, 0.3, 0, 'square', 0.1);
  }
}

function say(text) { const m = $('msg'); m.textContent = text; m.hidden = false; G.msgT = 3.2; }

function statusOf(l) {
  if (l.time !== null) return 'En la meta';
  if (l.rescue) return 'La grúa lo está sacando';
  if (l.hold) {
    const s = l.hold, stopped = Math.abs(l.car.chassis.getLinearVelocity().x) < 0.8;
    const left = s.left > 0 ? ` · ${Math.ceil(s.left)} s` : '';
    return stopped ? s.label[0].toUpperCase() + s.label.slice(1) + left : 'Frenando';
  }
  if (l.track.waits.some(w => w.active)) return 'Esperando la compuerta';
  return l.airborne ? 'En el aire' : 'En marcha';
}

function hud() {
  const race = G.race, st = Sim.standings(race), L = race.lanes[0].track.finishX;
  const me = race.lanes[G.player];
  [...$('rank').children].forEach((li, i) => {
    const l = st[i], b = li.firstChild, c = b.children;
    b.dataset.lane = race.lanes.indexOf(l);
    b.className = l === me ? 'me' : '';
    c[0].textContent = i + 1; c[1].style.background = l.spec.css;
    c[2].textContent = l.spec.name + (l.rescue ? ' 🏗' : l.hold && Math.abs(l.car.chassis.getLinearVelocity().x) < 0.8 ? ' ⏸' : '');
    c[3].textContent = l.time !== null ? l.time.toFixed(2) + ' s' : Math.max(0, Math.round(L - l.car.chassis.getPosition().x)) + ' m';
  });
  race.lanes.forEach((l, i) => { G.dots[i].style.left = Math.max(0, Math.min(100, l.car.chassis.getPosition().x / L * 100)) + '%'; });
  $('clock').textContent = race.t.toFixed(1);
  const f = targetView().lane;
  const sec = cam.station >= 0 ? cam.station : f.sec;
  $('where').textContent = f.time !== null && cam.station < 0 ? '¡Meta!' : `${sec + 1}/${f.track.sections.length} · ${f.track.sections[sec].name}`;
  $('kmh').textContent = f.rescue ? 0 : Math.round(Math.abs(f.car.chassis.getLinearVelocity().x) * 3.6);
  $('who').textContent = f.spec.name; $('who').style.color = f.spec.css;
  $('status').textContent = statusOf(f);
}

function showEnd() {
  G.ended = true;
  const race = G.race, st = Sim.standings(race), me = race.lanes[G.player], win = race.winner;
  const won = win === me;
  $('verdict').textContent = !win ? 'Nadie llegó' : won ? '¡Ganaste!' : `Ganó ${win.spec.name}`;
  $('sub').textContent = won ? `${me.spec.name} cruzó la meta en ${me.time.toFixed(2)} s.` : `Tu carro, ${me.spec.name}, quedó en el puesto ${st.indexOf(me) + 1}.`;
  $('results').innerHTML = st.map((l, i) => `<tr><td>${i + 1}${i === 0 && l.time !== null ? ' 🏆' : ''}</td><td><span style="color:${l.spec.css}">■</span> ${l.spec.name}${l === me ? ' (tú)' : ''}</td><td>${l.time !== null ? l.time.toFixed(2) + ' s' : 'no llegó'}</td><td>${l.rescues}</td></tr>`).join('');
  $('end').hidden = false;
  $('bAgain').focus();
}

// si el equipo no da abasto se baja la calidad: primero resolución, luego sombras
let quality = 0, slow = 0, frames = 0;
function adapt(ms) {
  if (ms > 200) return; // pestaña que estuvo oculta
  slow += ms; if (++frames < 60) return;
  const avg = slow / frames; slow = frames = 0;
  if (avg < 40 || quality >= 3) return;
  quality++;
  if (quality === 1) renderer.setPixelRatio(1);
  else if (quality === 2) { renderer.shadowMap.enabled = false; G.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); }
  else renderer.setPixelRatio(0.75);
  resize();
}
let last = performance.now(), hudT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const ms = Math.max(0, now - last), dt = Math.min(0.1, ms / 1000); last = now;
  if (G && !G.preview) adapt(ms);
  if (G) tick(dt);
}

const SKY = lin(0x8fc4ee), STORM = lin(0x3a465c);
function tick(dt) {
  const race = G.race;
  const run = !G.preview && !paused;
  let animDt = 0;
  if (run) {
    if (G.countdown > 0) {
      G.countdown -= dt;
      const n = Math.ceil(G.countdown - 0.6);
      if (n < G.lastBeep) { G.lastBeep = n; if (n > 0 && n < 4) audio.beep(440, 0.25); if (n === 0) audio.beep(880, 0.6); }
      $('count').textContent = G.countdown <= 0 ? '' : n > 0 ? Math.min(n, 3) : '¡YA!';
    }
    if (G.countdown <= 0.6) {
      G.acc += dt * speed;
      // tope de trabajo por cuadro: en equipos lentos la carrera va más despacio en vez de trabarse
      const t0 = performance.now();
      while (G.acc >= Sim.DT && !race.done && performance.now() - t0 < 28) { race.step(); G.acc -= Sim.DT; animDt += Sim.DT; }
      if (G.acc > 0.1) G.acc = 0;
    }
    news();
    if (race.winner && !G.announced) {
      G.announced = true;
      say(`🏁 ¡${race.winner.spec.name} cruza la meta primero!`);
      [523, 659, 784, 1047].forEach((f, i) => audio.beep(f, 0.4, i * 0.13));
    }
    if (race.done && !G.ended) showEnd();
    if (G.msgT > 0 && (G.msgT -= dt) <= 0) $('msg').hidden = true;
    for (const f of G.feed) if ((f.t -= dt) <= 0) f.li.remove();
    G.feed = G.feed.filter(f => f.t > 0);
    G.parts.update(animDt);
    T_BELT.offset.x = (T_BELT.offset.x + animDt * 3) % 1;
  }
  const f = G.preview ? null : targetView().lane;
  audio.engine(f ? Math.abs(f.car.wheels[0].getAngularVelocity()) * Sim.R_WHEEL : 0, run && !race.done && f.time === null && !f.rescue ? 0.07 : 0);

  updateCamera(dt, false);
  const shot = G.common(race);
  if (shot.trainOn && !G.horn && Math.abs(look.x - shot.trainX) < 40 && run) { audio.beep(220, 1.1, 0, 'sawtooth', 0.14); audio.beep(277, 1.1, 0, 'sawtooth', 0.14); }
  G.horn = shot.trainOn;

  // el cielo se oscurece al entrar en la tormenta
  const rain = race.lanes[0].track.deco.find(d => d.type === 'rain');
  const wantStorm = look.x > rain.x0 - 8 && look.x < rain.x1 + 8 ? 1 : 0;
  G.storm += (wantStorm - G.storm) * Math.min(1, dt * 2.5);
  G.scene.background.copy(SKY).lerp(STORM, G.storm); G.scene.fog.color.copy(G.scene.background);
  G.sun.intensity = 1.7 - 1.1 * G.storm * (Math.random() < 0.006 ? -3 : 1); // relámpagos
  G.hemi.intensity = 0.55 - 0.15 * G.storm;
  G.sun.position.set(look.x - 12, look.y + 35, look.z + 22); G.sun.target.position.copy(look);

  sync(animDt);
  if (!G.preview && (hudT += dt) > 0.1) { hudT = 0; hud(); }
  render();
}

function render() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight;
  renderer.setViewport(0, 0, w, h); renderer.setScissorTest(false);
  renderer.render(G.scene, camera);
  const box = $('miniBox');
  box.hidden = !cam.mini || G.preview;
  if (box.hidden) return;
  // mini cámara: el líder, o tu carro si la principal ya muestra al líder
  const lead = targetView('leader'), v = lead === targetView() && cam.station < 0 ? G.views[0] : lead;
  mini.fov = frameShot(1, v, -1, 1.6, mini.position, goalLook);
  mini.lookAt(goalLook);
  const r = box.getBoundingClientRect(), s = $('stage').getBoundingClientRect();
  mini.aspect = r.width / r.height; mini.updateProjectionMatrix();
  renderer.setScissorTest(true);
  renderer.setScissor(r.left - s.left, s.bottom - r.bottom, r.width, r.height);
  renderer.setViewport(r.left - s.left, s.bottom - r.bottom, r.width, r.height);
  renderer.shadowMap.autoUpdate = false;
  v.tag.visible = true;
  renderer.render(G.scene, mini);
  renderer.shadowMap.autoUpdate = true;
  $('miniName').textContent = v.lane.spec.name;
}

function resize() {
  const s = $('stage'), w = s.clientWidth, h = s.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------- interfaz ---------- */
CARS.forEach((c, i) => {
  const b = document.createElement('button');
  b.className = 'car'; b.type = 'button'; b.setAttribute('aria-pressed', 'false');
  b.innerHTML = `<svg viewBox="0 0 110 40" aria-hidden="true"><path d="M5 29V17q4-3 20-3l11-9q13-3 28 0l15 12q23 1 26 8v4z" fill="${c.css}"/><path d="M33 15l8-8q10-2 21 0l10 8z" fill="#1a2638"/><g fill="#15161a" stroke="#d6dbe6" stroke-width="2.5"><circle cx="27" cy="30" r="8.5"/><circle cx="83" cy="30" r="8.5"/></g></svg>
    <b>${c.name}</b><small>Carro #${c.plate}</small>`;
  b.onclick = () => {
    chosen = i;
    [...$('cars').children].forEach((o, k) => o.setAttribute('aria-pressed', String(k === i)));
    $('bGo').disabled = false; $('bGo').textContent = `Correr con ${c.name}`;
  };
  $('cars').appendChild(b);
});

function setMode(m) {
  cam.mode = m;
  [...$('cams').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === m)));
  updateCamera(0, true);
}
function setTarget(t) {
  cam.target = t; cam.station = -1;
  $('selTarget').value = String(t); $('selStation').value = '-1';
  updateCamera(0, true); hud();
}
CAMS.forEach((name, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = name; b.title = `Tecla ${i + 1}`; b.setAttribute('aria-pressed', String(i === 0));
  b.onclick = () => setMode(i);
  $('cams').appendChild(b);
});
$('selTarget').onchange = e => setTarget(isNaN(+e.target.value) ? e.target.value : +e.target.value);
$('selStation').onchange = e => { cam.station = +e.target.value; updateCamera(0, true); hud(); };

// arrastrar gira la cámara (pasa a Libre), la rueda o el pellizco acercan
const touches = new Map();
let pinch = 0;
canvas.addEventListener('pointerdown', e => { touches.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); pinch = 0; });
const lift = e => { touches.delete(e.pointerId); pinch = 0; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('pointermove', e => {
  const t = touches.get(e.pointerId);
  if (!t || !G || G.preview) return;
  const dx = e.clientX - t[0], dy = e.clientY - t[1];
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) {
    const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoom(pinch / d);
    pinch = d;
    return;
  }
  if (cam.mode !== 7) { if (Math.abs(dx) + Math.abs(dy) < 3) return; setMode(7); }
  cam.yaw = (cam.yaw - dx * 0.007) % (Math.PI * 2);
  cam.pitch = Math.max(-0.05, Math.min(1.45, cam.pitch + dy * 0.006));
});
function zoom(k) { cam.zoom = Math.max(0.4, Math.min(2.8, cam.zoom * k)); }
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });

function start() {
  audio.init();
  paused = false; $('bPause').textContent = 'Pausa';
  $('menu').hidden = true; $('end').hidden = true; $('hud').hidden = false; $('msg').hidden = true; $('count').textContent = '';
  newRace(false); hud();
}
function toMenu() {
  $('menu').hidden = false; $('end').hidden = true; $('hud').hidden = true;
  audio.engine(0, 0);
  newRace(true);
}
$('bGo').onclick = start;
$('bAgain').onclick = start;
$('bMenu').onclick = toMenu;
$('bQuit').onclick = toMenu;
$('bSpeed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; $('bSpeed').textContent = `Velocidad ${speed}×`; };
$('bPause').onclick = () => { paused = !paused; $('bPause').textContent = paused ? 'Seguir carrera' : 'Pausa'; };
$('bSound').onclick = () => { audio.on = !audio.on; $('bSound').textContent = 'Sonido: ' + (audio.on ? 'sí' : 'no'); };
$('bMini').onclick = () => { cam.mini = !cam.mini; $('bMini').setAttribute('aria-pressed', String(cam.mini)); };
$('bZoomIn').onclick = () => zoom(0.8);
$('bZoomOut').onclick = () => zoom(1.25);
addEventListener('keydown', e => {
  if (!G || G.preview || e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey) return;
  const n = +e.key;
  if (n >= 1 && n <= CAMS.length) setMode(n - 1);
  else if (e.key === 'c' || e.key === 'C') setMode((cam.mode + 1) % CAMS.length);
  else if (e.key === 'p' || e.key === 'P') $('bPause').click();
  else if (e.key === 'm' || e.key === 'M') $('bMini').click();
});

resize();
newRace(true);
tick(0.016);
requestAnimationFrame(frame);
// para revisar en la consola sin esperar toda la carrera
window.Game = {
  skip(s) { for (let i = 0; i < s / Sim.DT && !G.race.done; i++) G.race.step(); G.countdown = 0; $('count').textContent = ''; news(); tick(0); updateCamera(0, true); tick(0); hud(); return G.race.t; },
  get race() { return G.race; }, get info() { return renderer.info.render; }, renderer, get scene() { return G.scene; }, sun: () => G.sun, draw: () => render(),
};
})();
