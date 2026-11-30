/* Modelo 3D (mm). X: sentido del lanzamiento · Y: arriba · Z: hacia quien mira. Origen: punto de mordida. */
const LAYERS = { estructura: 'Estructura', propulsion: 'Propulsión', alimentacion: 'Alimentación', electronica: 'Electrónica', energia: 'Energía', proteccion: 'Guarda' };
const EXPLODE = {                 // desplazamiento de cada pieza en la vista explotada
  base: [0, -60, 0], plate: [0, 0, -90], angles: [0, -40, -140], motorT: [0, 60, -230], motorB: [0, -20, -230], hubs: [0, 0, 90],
  wheelT: [0, 70, 190], wheelB: [0, -30, 190], chute: [-60, 40, 120], feeder: [-190, 60, 0], rotor: [-190, 60, 160], servo: [-190, -60, 60],
  hopper: [-210, 220, 0], box: [60, -90, 220], nano: [60, 40, 270], drivers: [60, -10, 270], buck: [60, -50, 300], battery: [-200, -90, 150],
  fuse: [-60, -100, 220], estop: [150, 0, 220], wires: [0, -120, 120], guard: [200, 30, 100], tripod: [0, -220, 0],
};

function buildMachine(THREE) {
  const root = new THREE.Group(), parts = {}, spin = {};
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide, ...o });
  const wood = mat(0xc9985c), alu = mat(0xb9c0c8, { metalness: 0.6, roughness: 0.35 }), dark = mat(0x2a2e34), pu = mat(0xe0a100, { roughness: 0.8 }),
    pvc = mat(0xdfe6ea, { transparent: true, opacity: 0.55 }), steel = mat(0x777f88, { metalness: 0.8, roughness: 0.3 }),
    red = mat(0xc8102e), blue = mat(0x1f6fb2), green = mat(0x1d7a50), black = mat(0x111316, { roughness: 0.9 }),
    glass = mat(0x9fd3ff, { transparent: true, opacity: 0.16, depthWrite: false });
  const part = (id) => { const g = new THREE.Group(); g.userData.id = id; parts[id] = g; root.add(g); return g; };
  const add = (g, geo, m, x, y, z) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); g.add(me); return me; };
  const box = (g, w, h, d, m, x, y, z) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (g, r, h, m, x, y, z, axis = 'y', open = false) => {
    const me = add(g, new THREE.CylinderGeometry(r, r, h, 36, 1, open), m, x, y, z);
    if (axis === 'z') me.rotation.x = Math.PI / 2; if (axis === 'x') me.rotation.z = Math.PI / 2; return me;
  };
  const tube = (g, a, b, r, m, open = true) => {        // cilindro entre dos puntos
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const me = add(g, new THREE.CylinderGeometry(r, r, d.length(), 24, 1, open), m, 0, 0, 0);
    me.position.copy(A).add(B).multiplyScalar(0.5);
    me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return me;
  };
  const wire = (g, pts, m) => add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, 2.6, 8), m, 0, 0, 0);

  const D = DIM, cy = (D.wheelD + D.gap) / 2, baseTop = -150;
  box(part('base'), D.baseL, D.baseT, D.baseW, wood, -140, baseTop - D.baseT / 2, 0);
  box(part('plate'), D.plateW, D.plateH, D.plateT, alu, -5, baseTop + D.plateH / 2, -22);
  const an = part('angles');
  for (const z of [-12, -32]) { box(an, D.plateW, 25, 3, steel, -5, baseTop + 12.5, z + (z > -20 ? -6.5 : 6.5)); box(an, D.plateW, 3, 22, steel, -5, baseTop + 1.5, z > -20 ? -8 : -36); }
  for (const [id, s] of [['motorT', 1], ['motorB', -1]]) {
    const g = part(id); cyl(g, D.motorD / 2, D.motorL, dark, 0, s * cy, -24 - D.motorL / 2, 'z'); cyl(g, 21.5, 8, steel, 0, s * cy, -28, 'z');
    cyl(g, 8, 10, steel, 0, s * cy, -96, 'z'); cyl(g, 2.5, 44, steel, 0, s * cy, -2, 'z');
  }
  const hu = part('hubs');
  for (const s of [1, -1]) { cyl(hu, 11, 30, alu, 0, s * cy, 2, 'z'); cyl(hu, 6, 6, steel, 0, s * cy, 18, 'z'); }
  for (const [id, s] of [['wheelT', 1], ['wheelB', -1]]) {
    const g = part(id), w = new THREE.Group(); w.position.set(0, s * cy, 0); g.add(w); spin[id] = w;
    const R = D.wheelD / 2, prof = [[28, -12], [R - 6, -12], [R - 1.5, -9], [R, -4], [R, 4], [R - 1.5, 9], [R - 6, 12], [28, 12]].map((p) => new THREE.Vector2(...p));
    add(w, new THREE.LatheGeometry(prof, 48), pu, 0, 0, 0).rotation.x = Math.PI / 2;
    add(w, new THREE.RingGeometry(11, 29, 40), alu, 0, 0, 9); add(w, new THREE.RingGeometry(11, 29, 40), alu, 0, 0, -9);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; cyl(w, 4.5, 20, dark, 19 * Math.cos(a), 19 * Math.sin(a), 0, 'z'); }
  }
  // rampa: del alimentador al punto de mordida, 30°
  const inX = -58, outX = -230, tn = Math.tan(D.chuteDeg * Math.PI / 180), outY = (inX - outX) * tn;
  const ch = part('chute'); tube(ch, [outX, outY, 0], [inX, 0, 0], D.tubeOD / 2, pvc);
  for (const x of [-190, -100]) box(ch, 12, (inX - x) * tn - 24 - baseTop, 40, wood, x, (baseTop + (inX - x) * tn - 24) / 2, 0);
  // alimentador: eje del rotor en (outX, ·, -45); salida en z=0, entrada de tolva en z=-90
  const floorY = outY + 28, rotY = floorY + 4.5 + D.rotorH / 2, topY = rotY + D.rotorH / 2 + 6;
  const fe = part('feeder');
  for (const y of [floorY, topY]) box(fe, 150, 9, 175, y === topY ? mat(0xc9985c, { transparent: true, opacity: 0.5 }) : wood, outX, y, -45);
  for (const [dx, dz] of [[-68, -125], [68, -125], [-68, 35], [68, 35]]) cyl(fe, 5, topY - floorY, steel, outX + dx, (topY + floorY) / 2, dz);
  box(fe, 14, floorY - baseTop, 14, wood, outX - 60, (floorY + baseTop) / 2, -110);
  box(fe, 14, floorY - baseTop, 14, wood, outX - 60, (floorY + baseTop) / 2, 20);
  const ro = part('rotor'), rg = new THREE.Group(); rg.position.set(outX, rotY, -45); ro.add(rg); spin.rotor = rg;
  const shape = new THREE.Shape(); shape.absarc(0, 0, D.rotorD / 2, 0, Math.PI * 2);
  const hole = new THREE.Path(); hole.absarc(0, D.pocketR, D.pocketD / 2, 0, Math.PI * 2, true); shape.holes.push(hole);
  const ex = add(rg, new THREE.ExtrudeGeometry(shape, { depth: D.rotorH, bevelEnabled: false, curveSegments: 48 }), mat(0x8a6236), 0, D.rotorH / 2, 0);
  ex.rotation.x = Math.PI / 2;                       // el alojamiento queda hacia +Z local (z mundo = 0)
  const sv = part('servo'); box(sv, 40.6, 38, 20, dark, outX + 10, floorY - 24, -45); cyl(sv, 6, rotY - floorY, steel, outX, (floorY + rotY) / 2 - 6, -45);
  tube(part('hopper'), [outX, topY, -90], [outX, topY + D.hopperH * 0.42, -90], D.tubeOD / 2, pvc);
  // pelotas
  const balls = new THREE.Group(); root.add(balls);
  const ballMat = mat(0x14161a, { roughness: 0.45 });
  const mkBall = (g, x, y, z) => { const b = add(g, new THREE.SphereGeometry(20, 24, 18), ballMat, x, y, z); for (const dz of [-1, 1]) add(b, new THREE.SphereGeometry(2.6, 10, 8), pu, dz * 5, 3, 19); return b; };
  for (let i = 0; i < 9; i++) mkBall(parts.hopper, outX + (i % 2) * 1.5, topY + 25 + i * 40.5, -90);
  const flying = mkBall(balls, 0, 0, 0); flying.visible = false;
  // electrónica (lado +Z de la base)
  const bx = part('box');
  box(bx, 180, 3, 74, dark, -45, baseTop + 1.5, 72); box(bx, 180, 62, 74, mat(0x6f7a86, { transparent: true, opacity: 0.22, depthWrite: false }), -45, baseTop + 31, 72);
  for (const x of [-100, -66, -32]) { cyl(bx, 9, 14, alu, x, baseTop + 69, 72); box(bx, 2, 1, 8, red, x, baseTop + 77, 68); }
  cyl(bx, 6, 8, green, 4, baseTop + 66, 72);
  const na = part('nano'); box(na, 45, 3, 19, blue, -108, baseTop + 14, 90); box(na, 10, 5, 10, black, -104, baseTop + 18, 90);
  const dr = part('drivers');
  for (const x of [-60, -2]) { box(dr, 50, 3, 50, red, x, baseTop + 10, 72); for (let i = 0; i < 7; i++) box(dr, 3, 26, 40, black, x - 18 + i * 6, baseTop + 24, 72); }
  const bk = part('buck');
  for (const z of [48, 66]) { box(bk, 24, 3, 14, green, -108, baseTop + 10, z); cyl(bk, 5, 9, black, -108, baseTop + 16, z); }
  const ba = part('battery'); box(ba, 151, 98, 101, black, -295, baseTop + 49, 55); box(ba, 14, 8, 10, red, -350, baseTop + 101, 55); box(ba, 14, 8, 10, steel, -240, baseTop + 101, 55);
  const fu = part('fuse'); box(fu, 34, 14, 14, mat(0x2e8b57), -190, baseTop + 8, 92); box(fu, 28, 28, 28, dark, -158, baseTop + 15, 88);
  const es = part('estop'); box(es, 54, 40, 54, mat(0xf2c200), 72, baseTop + 20, 72); cyl(es, 10, 14, steel, 72, baseTop + 46, 72); cyl(es, 20, 12, red, 72, baseTop + 58, 72);
  const wi = part('wires');
  wire(wi, [[-350, baseTop + 106, 55], [-330, baseTop + 125, 90], [-190, baseTop + 20, 100], [-158, baseTop + 30, 90], [-60, baseTop + 20, 105], [-2, baseTop + 14, 100]], red);
  wire(wi, [[-240, baseTop + 106, 55], [-200, baseTop + 90, 40], [-100, baseTop + 8, 30], [-30, baseTop + 8, 38]], black);
  for (const s of [1, -1]) wire(wi, [[s > 0 ? -2 : -60, baseTop + 14, 40], [-60, baseTop + 20, -50], [-30, s * cy - 20, -100], [0, s * cy, -102]], s > 0 ? red : blue);
  const gu = part('guard');
  box(gu, 124, 250, 3, glass, 5, 0, 30); box(gu, 124, 3, 52, glass, 5, 125, 4); box(gu, 124, 3, 52, glass, 5, -125, 4);
  for (const s of [1, -1]) { box(gu, 3, 102, 52, glass, 67, s * 75, 4); box(gu, 3, 102, 52, glass, -57, s * 75, 4); }
  const tp = part('tripod'); cyl(tp, 22, 40, dark, -150, baseTop - 36, 0); cyl(tp, 14, 150, steel, -150, baseTop - 130, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094; tube(tp, [-150, baseTop - 160, 0], [-150 + 190 * Math.cos(a), baseTop - 420, 190 * Math.sin(a)], 9, dark, false); }

  for (const [id, g] of Object.entries(parts)) g.traverse((o) => { if (o.isMesh) o.userData.id = id; });

  /* Animación: t en segundos, ciclo de 3 s. La pelota baja por el rotor, rueda y sale. */
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  function animate(t, dt) {
    spin.wheelT.rotation.z += dt * 14; spin.wheelB.rotation.z -= dt * 14;
    const c = t % 3;
    // rotor: parte bajo la tolva (alojamiento en z=-90 ⇒ girado π) y entrega en z=0
    const k = c < 0.5 ? c / 0.5 : c < 1.1 ? 1 : c < 1.6 ? 1 - (c - 1.1) / 0.5 : 0;
    spin.rotor.rotation.y = Math.PI * (1 - k);
    const a = spin.rotor.rotation.y, off = parts.rotor.position;
    flying.visible = c < 2.6;
    if (c < 0.55) flying.position.set(outX + D.pocketR * Math.sin(a), rotY, -45 + D.pocketR * Math.cos(a)).add(off);
    else if (c < 0.8) flying.position.set(outX, lerp(rotY, outY, (c - 0.55) / 0.25), 0);
    else if (c < 1.7) { const q = ((c - 0.8) / 0.9) ** 2; flying.position.set(lerp(outX, -26, q), lerp(outY, 0, q * 1.2), 0); }
    else flying.position.set(-26 + (c - 1.7) * 900, -((c - 1.7) ** 2) * 60, 0);
  }
  function explode(k) { for (const [id, g] of Object.entries(parts)) { const e = EXPLODE[id] || [0, 0, 0]; g.position.set(e[0] * k, e[1] * k, e[2] * k); } }
  spin.rotor.rotation.y = Math.PI;
  return { root, parts, animate, explode, flying };
}

/* Visor con órbita propia (arrastrar, rueda, dos dedos). Solo dibuja cuando está en pantalla. */
function viewer(THREE, canvas, { onPick, onFrame } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 10, 8000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x667080, 0.95));
  const sun = new THREE.DirectionalLight(0xffffff, 0.65); sun.position.set(300, 600, 500); scene.add(sun);
  const m = buildMachine(THREE); scene.add(m.root);
  const view = { th: 0.65, ph: 1.2, d: 1500, target: new THREE.Vector3(-120, 20, 0) };
  const ptr = new Map(); let moved = 0, pinch = 0, visible = false, last = 0, dirty = true;
  const touch = () => { dirty = true; };
  canvas.addEventListener('pointerdown', (e) => { ptr.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); moved = 0; pinch = 0; });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.d *= pinch / s; pinch = s; }
    else { view.th -= dx * 0.008; view.ph = Math.max(0.1, Math.min(3, view.ph - dy * 0.008)); }
    touch();
  });
  const up = (e) => {
    if (ptr.has(e.pointerId) && moved < 6 && ptr.size === 1 && onPick && e.type === 'pointerup') {
      const r = canvas.getBoundingClientRect(), rc = new THREE.Raycaster();
      rc.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, cam);
      const hit = rc.intersectObjects(m.root.children, true).find((h) => {
        const id = h.object.userData.id; return id && id !== 'guard' && h.object.visible && m.parts[id].visible && !renderer.clippingPlanes.some((pl) => pl.distanceToPoint(h.point) < 0);
      });
      onPick(hit ? hit.object.userData.id : null);
    }
    ptr.delete(e.pointerId);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && document.activeElement !== canvas) return; e.preventDefault(); view.d *= Math.exp(e.deltaY * 0.001); touch(); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: () => view.th -= 0.15, ArrowRight: () => view.th += 0.15, ArrowUp: () => view.ph -= 0.1, ArrowDown: () => view.ph += 0.1, '+': () => view.d *= 0.88, '-': () => view.d *= 1.14 }[e.key];
    if (k) { e.preventDefault(); k(); touch(); }
  });
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; dirty = true; }).observe(canvas);
  const api = { THREE, scene, cam, renderer, m, view, canvas, touch, playing: false, highlight: new Set() };
  const draw = (now) => {
    requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!visible || !w) return;
    if (canvas.width !== Math.round(w * devicePixelRatio) || canvas.height !== Math.round(h * devicePixelRatio)) { renderer.setPixelRatio(devicePixelRatio); renderer.setSize(w, h, false); dirty = true; }
    if (api.playing) { api.t = (api.t || 0) + dt; m.animate(api.t, dt); dirty = true; }
    if (!dirty) return;
    dirty = false;
    view.d = Math.max(350, Math.min(4000, view.d));
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const d = view.d * Math.max(1, 1.15 / cam.aspect), s = Math.sin(view.ph);
    cam.position.set(view.target.x + d * s * Math.sin(view.th), view.target.y + d * Math.cos(view.ph), view.target.z + d * s * Math.cos(view.th));
    cam.lookAt(view.target);
    renderer.render(scene, cam);
    if (onFrame) onFrame(api);
  };
  requestAnimationFrame(draw);
  return api;
}
