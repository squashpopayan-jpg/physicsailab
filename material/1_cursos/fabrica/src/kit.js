/* Caja de herramientas 3D sobre Three.js r149: materiales, formas, moléculas, rótulos, cámara y montaje de escenas. */
(function (root) {
  'use strict';
  const T = root.THREE, F = root.FAB, MOL = root.MOL, { clamp, lerp, suave } = F, TAU = Math.PI * 2;
  T.ColorManagement.legacyMode = false;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const tramo = (p, a, b) => clamp((p - a) / (b - a)), st = (p, a, b) => suave(tramo(p, a, b));   // avance dentro de una ventana del proceso
  let semilla = 7; const az = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
  const K = { T, V, TAU, tramo, st, az, clamp, lerp, suave, M: {}, siembra: (n) => { semilla = n; } };

  /* ───────── texturas dibujadas ───────── */
  function tex(w, h, f, rep, datos) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (!datos) t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
  }
  const fondo = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
  const motas = (g, w, h, n, a, c1, c2, s = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = az() < 0.5 ? c1 : c2; g.globalAlpha = az() * a; g.fillRect(az() * w, az() * h, 1 + az() * s, 1 + az() * s); } g.globalAlpha = 1; };
  const TX = {
    arce: () => tex(1024, 1024, (g, w, h) => {
      for (let i = 0; i < 16; i++) { const y = i * h / 16; g.fillStyle = ['#e3c294', '#dfbb8a', '#e8c99e', '#dbb683'][Math.floor(az() * 4)]; g.fillRect(0, y, w, h / 16); for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(150,100,50,${0.05 + az() * 0.09})`; g.lineWidth = 1 + az() * 2; const yy = y + az() * h / 16; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + az() * 8 - 4, w * 0.7, yy + az() * 8 - 4, w, yy); g.stroke(); } g.fillStyle = 'rgba(95,60,25,.38)'; g.fillRect(0, y, w, 2); g.fillRect(az() * w, y, 2, h / 16); }
    }, [6, 6]),
    sarga: (c1 = '#15171a', c2 = '#3a3e44') => tex(128, 128, (g, w) => { fondo(g, w, w, c1); const n = 8, s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const trama = (x + y) % 4 < 2, q = g.createLinearGradient(x * s, y * s, trama ? x * s : (x + 1) * s, trama ? (y + 1) * s : y * s); q.addColorStop(0, c1); q.addColorStop(0.5, c2); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(x * s, y * s, s, s); } }, [1, 1]),
    rayado: (f = '#c9d0d4', l = '#c8102e') => tex(64, 64, (g, w) => { fondo(g, w, w, f); g.strokeStyle = l; g.lineWidth = 3; for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 64); g.lineTo(i + 64, 0); g.stroke(); } }, [1, 1]),
    fibras: (ang, c1, c2, rep) => tex(256, 256, (g, w) => { fondo(g, w, w, c1); g.translate(w / 2, w / 2); g.rotate(-ang * Math.PI / 180); g.strokeStyle = c2; g.lineWidth = 3; for (let i = -w; i < w; i += 256 / 22 / Math.max(Math.abs(Math.cos(ang * Math.PI / 180)), 0.5)) { g.globalAlpha = 0.55 + az() * 0.45; g.beginPath(); g.moveTo(-w, i); g.lineTo(w, i); g.stroke(); } }, rep),
    grano: () => tex(256, 256, (g, w) => { fondo(g, w, w, '#808080'); motas(g, w, w, 16000, 0.5, '#fff', '#000', 1); }, [3, 2], true),
    corteza: () => tex(512, 512, (g, w, h) => { fondo(g, w, h, '#7a6a55'); for (let i = 0; i < 420; i++) { g.strokeStyle = az() < 0.5 ? 'rgba(52,42,31,.35)' : 'rgba(176,160,134,.3)'; g.lineWidth = 2 + az() * 6; const x = az() * w, y = az() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + az() * 14 - 7, y + 30, x + az() * 10 - 5, y + 40 + az() * 60); g.stroke(); } motas(g, w, h, 500, 0.5, '#b7b48d', '#8f9a7c', 9); }, [2, 2]),
    letrero: (txt, o = {}) => tex(o.w || 512, o.h || 128, (g, w, h) => { if (o.f) fondo(g, w, h, o.f); g.fillStyle = o.c || '#111'; g.font = `${o.p || 800} ${o.t || h * 0.62}px Archivo, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = String(txt).split('\n'); L.forEach((s, i) => g.fillText(s, w / 2, h * (i + 0.53) / L.length)); }),
  };
  K.tex = tex; K.TX = TX; K.fondo = fondo; K.motas = motas;

  /* ───────── materiales compartidos ───────── */
  function materiales(ENV) {
    const mat = (o, C = T.MeshStandardMaterial) => { const m = new C({ envMap: ENV, ...o }); if (o.envMapIntensity == null) m.envMapIntensity = (o.metalness || 0) > 0.5 ? 1 : 0.45; return m; };
    const fis = (o) => mat(o, T.MeshPhysicalMaterial), D = T.DoubleSide, grano = TX.grano();
    K.mat = mat; K.fis = fis;
    Object.assign(K.M, {
      acero: mat({ color: '#b3bbc1', metalness: 0.92, roughness: 0.33 }), aceroOsc: mat({ color: '#646c74', metalness: 0.85, roughness: 0.45 }), alu: mat({ color: '#c8ced3', metalness: 0.9, roughness: 0.45 }), laton: mat({ color: '#c79f45', metalness: 0.95, roughness: 0.3 }),
      cuerpo: mat({ color: '#e2e5e0', roughness: 0.5 }), grafito: mat({ color: '#3a3f46', roughness: 0.6 }), rojo: mat({ color: '#c8102e', roughness: 0.42 }), amarillo: mat({ color: '#f7c600', roughness: 0.5 }), azul: mat({ color: '#1f66d1', roughness: 0.5 }), blanco: mat({ color: '#f4f5f2', roughness: 0.6 }), negro: mat({ color: '#17181a', roughness: 0.55 }),
      caucho: mat({ color: '#1f2023', roughness: 0.93, bumpMap: grano, bumpScale: 0.12, side: D, envMapIntensity: 0.6 }), corteCaucho: mat({ color: '#54575d', roughness: 0.95, side: D }), crudo: fis({ color: '#bd7c30', roughness: 0.5, clearcoat: 0.35, side: D }), raspado: mat({ color: '#85888d', roughness: 1, side: D }),
      corteAcero: mat({ map: TX.rayado(), roughness: 0.8, side: D }), corteAlu: mat({ map: TX.rayado('#dfe3e5', '#7b868e'), roughness: 0.8, side: D }), interior: mat({ color: '#8d969d', metalness: 0.75, roughness: 0.4, side: D }),
      adhesivo: fis({ color: '#d8962a', roughness: 0.2, clearcoat: 1, side: D }), resina: fis({ color: '#e0a234', roughness: 0.12, transparent: true, opacity: 0.42, clearcoat: 1, depthWrite: false, side: D }),
      carbono: fis({ color: '#2d3034', roughness: 0.42, metalness: 0.25, clearcoat: 0.25, side: D }), carbonoCrudo: mat({ color: '#3b3d3f', roughness: 0.72, metalness: 0.15, side: D }), vejiga: fis({ color: '#f3dfc4', roughness: 0.3, transparent: true, opacity: 0.88, side: D }), espuma: mat({ color: '#eadca8', roughness: 1, side: D }), nailon: mat({ color: '#eceee9', roughness: 0.4, side: D }), cuerda: fis({ color: '#f6f2e4', roughness: 0.3, clearcoat: 0.6 }),
      vidrio: fis({ color: '#cfe3ee', roughness: 0.06, transparent: true, opacity: 0.2, depthWrite: false, side: D }), agua: fis({ color: '#5fb0e0', roughness: 0.08, transparent: true, opacity: 0.45, depthWrite: false, side: D }), latex: fis({ color: '#fbfaf3', roughness: 0.25, clearcoat: 0.8 }),
      atomo: fis({ color: '#ffffff', roughness: 0.32, clearcoat: 0.5, envMapIntensity: 0.7 }), enlace: mat({ color: '#c9ced1', roughness: 0.45 }), liso: mat({ color: '#ffffff', roughness: 0.7 }), brillo: new T.MeshBasicMaterial({ color: '#ff6a2a' }), polvo: mat({ color: '#ffffff', roughness: 1, envMapIntensity: 0.2 }),
      aire: new T.MeshBasicMaterial({ color: '#ffffff' }),
    });
  }

  /* ───────── formas ───────── */
  function pon(g, geo, m, x = 0, y = 0, z = 0) { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = !m.transparent; q.receiveShadow = true; g.add(q); return q; }
  K.pon = pon;
  K.grupo = (g, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.position.set(x, y, z); g.add(q); return q; };
  K.caja = (g, w, h, d, m, x, y, z) => pon(g, new T.BoxGeometry(w, h, d), m, x, y, z);
  /* bloque con aristas redondeadas, centrado */
  K.bloque = (g, w, h, d, m, x, y, z, r = Math.min(w, h, d) * 0.12) => {
    const a = w / 2 - r, b = h / 2 - r, s = new T.Shape(); s.moveTo(-a, -h / 2 + r * 0.02); s.lineTo(a, -h / 2); s.absarc(a, -b, r, -Math.PI / 2, 0); s.lineTo(w / 2, b); s.absarc(a, b, r, 0, Math.PI / 2); s.lineTo(-a, h / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -b); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
    const e = Math.min(r * 0.5, d * 0.2), geo = new T.ExtrudeGeometry(s, { depth: d - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2, curveSegments: 5 }); geo.translate(0, 0, -d / 2 + e); return pon(g, geo, m, x, y, z);
  };
  K.cil = (g, r, h, m, x, y, z, eje = 'y', r2 = r, seg = 40, abierto = false) => { const q = pon(g, new T.CylinderGeometry(r2, r, h, seg, 1, abierto), m, x, y, z); if (eje === 'z') q.rotation.x = Math.PI / 2; if (eje === 'x') q.rotation.z = -Math.PI / 2; return q; };
  K.esf = (g, r, m, x, y, z, s = 40) => pon(g, new T.SphereGeometry(r, s, Math.round(s * 0.7)), m, x, y, z);
  K.toro = (g, r, t, m, x, y, z, eje = 'y') => { const q = pon(g, new T.TorusGeometry(r, t, 12, 72), m, x, y, z); if (eje === 'y') q.rotation.x = Math.PI / 2; if (eje === 'x') q.rotation.y = Math.PI / 2; return q; };
  K.entre = (g, a, b, r, m, seg = 14) => { const d = b.clone().sub(a), q = pon(g, new T.CylinderGeometry(r, r, d.length(), seg), m); q.position.copy(a).add(b).multiplyScalar(0.5); q.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return q; };
  K.tubo = (g, pts, r, m, n = 60, rad = 8, cerrado = false) => pon(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => p.isVector3 ? p : V(...p)), cerrado), n, r, rad, cerrado), m);
  /* Sólido de revolución sobre Y con perfil cerrado [[r, y], …]. Si el giro no es completo, tapa las dos caras del corte. */
  K.geoRevol = (perfil, a0 = 0, da = TAU, seg = 56) => { const p = perfil.map(([r, y]) => new T.Vector2(Math.max(r, 1e-4), y)); p.push(p[0].clone()); const g = new T.LatheGeometry(p, seg, a0, da); return g; };
  K.revol = (g, perfil, m, mc, a0 = 0, da = TAU, seg = 56) => {
    const q = K.grupo(g), cuerpo = pon(q, K.geoRevol(perfil, a0, da, seg), m), tapas = [];
    const forma = (pf, k) => { const g = new T.ShapeGeometry(new T.Shape(pf.map(([r, y]) => new T.Vector2(r, y)))), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (k ? -1 : 1) * u.getX(i) / 14, u.getY(i) / 14); return g; };
    if (da < TAU - 1e-3) for (const a of [a0, a0 + da]) { const t = pon(q, forma(perfil, tapas.length), mc || m); t.rotation.y = a - Math.PI / 2; t.castShadow = false; tapas.push(t); }
    q.perfil = (pf) => { cuerpo.geometry.dispose(); cuerpo.geometry = K.geoRevol(pf, a0, da, seg); tapas.forEach((t, k) => { t.geometry.dispose(); t.geometry = forma(pf, k); }); };
    q.cuerpo = cuerpo; return q;
  };
  K.CORTE = [Math.PI / 2, Math.PI];                                   // mitad de atrás: la cara cortada mira a +Z
  /* Barrido de una sección [[u, v], …] a lo largo de un camino plano: u hacia la normal, v hacia Z */
  K.geoBarrido = (cam, sec, o = {}) => {
    const n = cam.length, s0 = sec(cam[0], 0), k = s0.length, pos = new Float32Array(n * (k + 1) * 3), uv = new Float32Array(n * (k + 1) * 2), idx = []; let s = 0;
    for (let i = 0; i < n; i++) {
      const p = cam[i], q = sec(p, i); if (i) s += Math.hypot(p.x - cam[i - 1].x, p.y - cam[i - 1].y);
      for (let j = 0; j <= k; j++) { const [u, v] = q[j % k], w = i * (k + 1) + j; pos[w * 3] = p.x + p.nx * u; pos[w * 3 + 1] = p.y + p.ny * u; pos[w * 3 + 2] = (p.z || 0) + v; uv[w * 2] = s * (o.us || 0.01); uv[w * 2 + 1] = j / k * (o.vs || 1); if (i && j) { const a = w - k - 2, b = w - k - 1, c = w - 1, d = w; idx.push(a, c, b, b, c, d); } }
    }
    if (o.tapas !== false && !o.cerrado) for (const [i, f] of [[0, 1], [n - 1, 0]]) for (let j = 1; j < k - 1; j++) { const a = i * (k + 1); f ? idx.push(a, a + j, a + j + 1) : idx.push(a, a + j + 1, a + j); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const N = g.attributes.normal.array; for (let i = 0; i < n; i++) { const a = i * (k + 1) * 3, b = a + k * 3; for (let c = 0; c < 3; c++) { const m = N[a + c] + N[b + c]; N[a + c] = N[b + c] = m / 2; } }   // costura suave
    return g;
  };
  K.barrido = (g, cam, sec, m, o) => { const q = pon(g, K.geoBarrido(cam, sec, o), m), n = cam.length - 1, k = sec(cam[0], 0).length * 6; q.tramo = (a, b) => { const i = Math.round(clamp(a) * n), j = Math.round(clamp(b) * n); q.geometry.setDrawRange(i * k, Math.max(0, j - i) * k); q.visible = j > i; }; return q; };
  /* Superficie paramétrica f(u, v) → [x, y, z] */
  K.geoSup = (f, nu, nv) => {
    const pos = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); if (i && j) { const d = j * (nu + 1) + i, c = d - 1, b = d - nu - 1, a = b - 1; idx.push(a, b, c, b, d, c); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  K.cartel = (g, txt, h, x, y, z, o = {}) => { const t = TX.letrero(txt, o), a = (o.w || 512) / (o.h || 128), q = pon(g, new T.PlaneGeometry(h * a, h), new T.MeshBasicMaterial({ map: t, transparent: !o.f, side: T.DoubleSide, toneMapped: false }), x, y, z); q.castShadow = false; return q; };
  K.sprite = (g, txt, h, x, y, z, o = {}) => { const q = new T.Sprite(new T.SpriteMaterial({ map: TX.letrero(txt, { w: 256, h: 128, ...o }), depthTest: o.delante ? false : true, toneMapped: false })); q.scale.set(h * (o.w || 256) / (o.h || 128), h, 1); q.position.set(x, y, z); g.add(q); return q; };
  K.flecha = (g, color, r) => {
    const q = K.grupo(g), m = K.mat({ color, roughness: 0.5 }), a = pon(q, new T.CylinderGeometry(r, r, 1, 14), m), b = pon(q, new T.ConeGeometry(r * 2.4, r * 5.5, 18), m);
    q.pon = (o, d, l) => { q.visible = l > r * 6; if (!q.visible) return; q.position.copy(o); q.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); const c = l - r * 5.5; a.scale.y = c; a.position.y = c / 2; b.position.y = c + r * 2.75; }; return q;
  };
  /* Muchos objetos iguales: pon(i, x, y, z, escala o [sx, sy, sz], cuaternión) */
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = V(), _s = V(), _c = new T.Color(), Q0 = new T.Quaternion();
  K.nube = (g, n, geo, m, color) => {
    const q = new T.InstancedMesh(geo, m, n); q.castShadow = !m.transparent; q.receiveShadow = true; q.frustumCulled = false; g.add(q); _m.makeScale(0, 0, 0); for (let i = 0; i < n; i++) q.setMatrixAt(i, _m);
    q.pon = (i, x, y, z, s = 1, r = Q0) => { _p.set(x, y, z); s.length ? _s.set(s[0], s[1], s[2]) : _s.setScalar(s); q.setMatrixAt(i, _m.compose(_p, r, _s)); q.instanceMatrix.needsUpdate = true; };
    q.tinte = (i, c) => { q.setColorAt(i, _c.set(c)); q.instanceColor.needsUpdate = true; }; for (let i = 0; i < n; i++) q.tinte(i, color || '#ffffff'); return q;
  };

  /* ───────── moléculas: esferas y varillas, con estados intermedios ───────── */
  const ESF = new T.SphereGeometry(1, 28, 20), VAR = new T.CylinderGeometry(1, 1, 1, 12); ESF.fijo = VAR.fijo = true;
  K.ESF = ESF; K.VAR = VAR;
  const RB = { H: 0.27, C: 0.42, N: 0.41, O: 0.40, S: 0.58 };
  K.modelo = (g, mol, o = {}) => {
    const n = mol.a.length, q = K.grupo(g), esf = K.nube(q, n, ESF, o.mat || K.M.atomo), bar = K.nube(q, mol.b.length * 3, VAR, o.matE || K.M.enlace);
    mol.a.forEach((x, i) => esf.tinte(i, x.col || MOL.ELEM[x.e].c));
    const pos = mol.a.map((x) => V(...(x.p || x.c))), esc = mol.a.map(() => 1), ord = mol.b.map((b) => b[2]), ref = mol.b.map((b) => { for (const c of mol.b) if (c !== b) for (const [i, j] of [[c[0], c[1]], [c[1], c[0]]]) if ((i === b[0] || i === b[1]) && j !== b[0] && j !== b[1]) return j; return -1; });
    const d = V(), l = V(), e = V(), cm = V(), up = V(0, 1, 0);
    Object.assign(q, { esf, bar, pos, esc, ord, vdw: 0, refresca() {
      const rv = 1 - q.vdw; for (let i = 0; i < n; i++) { const el = mol.a[i].e; esf.pon(i, pos[i].x, pos[i].y, pos[i].z, esc[i] * lerp(RB[el] || 0.5, MOL.ELEM[el].rw / 100, q.vdw)); }
      for (let k = 0; k < mol.b.length; k++) {
        const b = mol.b[k], A = pos[b[0]], B = pos[b[1]], or = ord[k] * Math.min(esc[b[0]], esc[b[1]]); d.subVectors(B, A); const L = d.length(); cm.addVectors(A, B).multiplyScalar(0.5);
        _q.setFromUnitVectors(up, e.copy(d).multiplyScalar(1 / (L || 1))); if (ref[k] >= 0) { l.subVectors(pos[ref[k]], A).cross(d); l.cross(d).normalize(); if (!l.lengthSq()) l.set(0, 0, 1); } else l.set(0, 0, 1);
        const r = 0.115 * (o.gr || 1), s2 = clamp(or - 1), s3 = clamp(or - 2), off = 0.155 * s2 + 0.05 * s3, lado = [[off, clamp(or)], [-off, s2], [0, s3]];
        for (let h = 0; h < 3; h++) { const w = lado[h][1] * (L < (o.max || 3.2) ? 1 : 0) * (s2 > 0.2 ? 0.8 : 1); bar.pon(k * 3 + h, cm.x + l.x * lado[h][0], cm.y + l.y * lado[h][0], cm.z + l.z * lado[h][0], [r * w * (rv * 0.9 + 0.1), L * (w > 0 ? 1 : 0), r * w * (rv * 0.9 + 0.1)], _q); }
      }
    } }); q.refresca(); return q;
  };
  /* Cadenas de cuentas (grano grueso): paseos con inercia dentro de una caja */
  K.cadenas = (n, largo, paso, caja) => { const C = []; for (let c = 0; c < n; c++) { const p = [V((az() * 2 - 1) * caja[0], (az() * 2 - 1) * caja[1], (az() * 2 - 1) * caja[2])], d = V(az() - 0.5, az() - 0.5, az() - 0.5).normalize(); for (let i = 1; i < largo; i++) { d.add(V(az() - 0.5, az() - 0.5, az() - 0.5).multiplyScalar(0.95)).normalize(); const q = p[i - 1].clone().addScaledVector(d, paso); ['x', 'y', 'z'].forEach((e, k) => { if (Math.abs(q[e]) > caja[k]) { d[e] *= -1; q[e] = p[i - 1][e] + d[e] * paso; } }); p.push(q); } C.push(p); } return C; };

  /* ───────── rótulos con línea guía ───────── */
  function rotulos(capa, alElegir) {
    const NS = 'http://www.w3.org/2000/svg', svg = capa.querySelector('svg'), caja = capa.querySelector('div'); let L = [], v = V();
    return {
      pon(lista) { caja.textContent = ''; svg.textContent = ''; L = lista.map((q, i) => { const b = document.createElement('button'), p = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle'); b.className = 'rot'; b.textContent = q.n; b.dataset.n = i + 1; b.dataset.id = q.id || ''; b.onclick = () => { alElegir(q.id); L.forEach((x) => x.b.classList.toggle('ver', x.b === b)); }; c.setAttribute('r', 3.5); caja.append(b); svg.append(p, c); return { ...q, b, p, c }; }); },
      marca(ids) { L.forEach((q) => { q.b.classList.toggle('on', ids.includes(q.id)); q.b.classList.remove('ver'); }); },
      dibuja(cam, W, H, izq) {
        const ancho = W >= 640; capa.classList.toggle('num', !ancho); const col = { '-1': [], 1: [] };
        for (const q of L) {
          v.copy(q.en()).project(cam); q.x = (v.x * 0.5 + 0.5) * W; q.y = (0.5 - v.y * 0.5) * H; const ve = v.z < 1 && (!q.ver || q.ver()) && q.x > izq && q.x < W && q.y > 0 && q.y < H; q.ve = ve; q.b.hidden = !ve; q.p.style.display = q.c.style.display = ve && ancho ? '' : 'none'; if (!ve) continue;
          if (!ancho) { const w = q.b.classList.contains('ver') ? q.b.offsetWidth : 24; q.b.style.transform = `translate(${clamp(q.x - 12, 2, W - w - 2)}px,${clamp(q.y, 14, H - 14) - 12}px)`; continue; }   // angosto: números, y el tocado muestra su texto
          const c = (W + izq) / 2; if (!q.lado || Math.abs(q.x - c) > 46) q.lado = q.x < c ? -1 : 1; if (q.fijo) q.lado = q.fijo; col[q.lado].push(q);
        }
        if (!ancho) return;
        for (const s of [-1, 1]) {
          const C = col[s].sort((a, b) => Math.abs(a.y - b.y) > 6 ? a.y - b.y : s * (a.x - b.x)), h = C.map((q) => q.b.offsetHeight + 7); let y = 10; C.forEach((q, i) => { q.ty = Math.max(y, q.y - h[i] / 2); y = q.ty + h[i]; }); let t = H - 62; for (let i = C.length - 1; i >= 0; i--) { C[i].ty = Math.min(C[i].ty, t - h[i]); t = C[i].ty; }
          C.forEach((q, i) => { const w = q.b.offsetWidth, x = s < 0 ? izq + 10 : W - w - 12, ex = s < 0 ? x + w + 3 : x - 3, ey = q.ty + (h[i] - 7) / 2, kx = ex + (s < 0 ? 16 : -16); q.b.style.transform = `translate(${x}px,${q.ty}px)`; q.p.setAttribute('d', `M${ex} ${ey}H${kx}L${q.x} ${q.y}`); q.c.setAttribute('cx', q.x); q.c.setAttribute('cy', q.y); });
        }
      },
    };
  }

  /* ───────── escenario: luz, cancha de fondo, cámara y montaje ───────── */
  K.escenario = (canvas, capa, cb) => {
    const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.localClippingEnabled = true;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 100), es = new T.Scene();
    es.add(new T.Mesh(new T.BoxGeometry(14, 8, 14), new T.MeshBasicMaterial({ color: '#70767b', side: T.BackSide })));
    const panel = (w, h, x, y, z, rx, ry, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); es.add(m); };
    panel(7, 3, 0, 3.9, 0, Math.PI / 2, 0, 5); panel(3, 5, -6.8, 1.5, 2, 0, Math.PI / 2, 3); panel(2, 5, 6.8, 1, -1, 0, Math.PI / 2, 2.2); panel(5, 1.2, 0, 1, 6.8, 0, 0, 1.6);
    const pm = new T.PMREMGenerator(R), ENV = pm.fromScene(es, 0.035).texture; pm.dispose(); materiales(ENV);
    const hemi = new T.HemisphereLight('#ffffff', '#b99c74', 0.3), sol = new T.DirectionalLight('#fff6e8', 1.45), contra = new T.DirectionalLight('#dfeaff', 0.5);
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 5; scene.add(hemi, sol, sol.target, contra, contra.target);
    /* cancha redonda: piso de arce, pared blanca y líneas rojas */
    const cancha = new T.Group(); scene.add(cancha);
    const piso = new T.Mesh(new T.CircleGeometry(1, 72), K.mat({ map: TX.arce(), roughness: 0.42, envMapIntensity: 0.35 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; cancha.add(piso);
    const suelo = new T.Mesh(new T.CircleGeometry(1, 72), K.mat({ color: '#80925f', roughness: 1, envMapIntensity: 0.1 })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; cancha.add(suelo);
    const matPared = new T.MeshBasicMaterial({ side: T.BackSide, toneMapped: false }), pared = new T.Mesh(new T.CylinderGeometry(1, 1, 1.4, 72, 1, true), matPared); pared.position.y = 0.7; cancha.add(pared);
    const matCielo = new T.MeshBasicMaterial({ side: T.BackSide, toneMapped: false, depthWrite: false }), cielo = new T.Mesh(new T.SphereGeometry(1, 32, 20), matCielo); scene.add(cielo);
    const grad = (c) => tex(256, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); g.fillStyle = q; g.fillRect(0, 0, w, h); const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const r = (az() - 0.5) * 5; for (let k = 0; k < 3; k++) d.data[i + k] += r; } g.putImageData(d, 0, 0); }, [6, 1]);
    const E = { R, scene, cam, sucio: true, def: null, p: 0, jugando: false, vista: { th: 0, ph: 1.2, d: 1, x: 0, y: 0, z: 0, zoom: 1 }, meta: null, G: null };
    E.tema = (o) => { matPared.map = tex(8, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, o.pared1); q.addColorStop(1, o.pared2); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = o.linea; for (const [y, e] of [[0.36, 5], [0.62, 5], [0.9, 5]]) g.fillRect(0, h * y, w, e); }); matCielo.map = grad(o.cielo); piso.material.color.set(o.piso); matPared.needsUpdate = matCielo.needsUpdate = true; R.toneMappingExposure = o.exp; E.oscuro = o.oscuro; E.sucio = true; };

    const rot = rotulos(capa, (id) => cb.elegir(id)), comunes = new Set(Object.values(K.M)), fijas = new Set(Object.values(K.M).flatMap((m) => [m.map, m.bumpMap])), limpia = (g) => g.traverse((o) => { if (o.geometry && !o.geometry.fijo) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); const m = o.material; if (m && !comunes.has(m)) { for (const x of [m.map, m.bumpMap]) if (x && !fijas.has(x)) x.dispose(); m.dispose(); } });
    let W = 1, H = 1, visible = true, ult = 0, t = 0, resal = [];
    E.montar = (def, P, conserva) => {
      E.resalta(null); if (E.G) { scene.remove(E.G); limpia(E.G); } E.G = new T.Group(); scene.add(E.G); K.siembra(7); E.def = def; E.piezas = {}; E.lab = []; E.sigue = E.caja = null;
      const S = def.S, ctx = { G: E.G, P, K, M: K.M, E, pieza: (id, ...o) => { for (const x of o) { x.userData.pieza = id; (E.piezas[id] = E.piezas[id] || []).push(x); } return o[0]; },
        etiq: (n, id, en, ver, fijo) => E.lab.push({ n, id, ver, fijo, en: typeof en === 'function' ? en : en.isVector3 ? () => en : () => en.getWorldPosition(V()) }) };
      E.act = def.armar(ctx) || (() => {}); rot.pon(E.lab);
      const micro = !!def.micro; cancha.visible = !micro; cielo.visible = micro || !!def.suelo; pared.visible = !def.suelo; matCielo.color.set(def.suelo ? '#cfe3c0' : '#ffffff'); cancha.position.x = def.cx || 0; piso.visible = !def.suelo; suelo.visible = !!def.suelo; if (def.suelo) suelo.material.color.set(def.suelo); const y0 = def.piso == null ? -S : def.piso, R0 = S * 9; cancha.position.y = y0; piso.scale.setScalar(R0); suelo.scale.setScalar(R0); pared.scale.setScalar(R0); pared.position.y = R0 * 0.7; cielo.scale.setScalar(S * 12);
      sol.position.set(S * 1.6, S * 3.2 + def.foco[1], S * 2.2); sol.target.position.set(...def.foco); contra.position.set(-S * 3, S * 1.2, -S * 2.4); const q = sol.shadow.camera, a = S * (def.sombra || 1.5); Object.assign(q, { left: -a, right: a, top: a, bottom: -a, near: S * 0.2, far: S * 9 }); q.updateProjectionMatrix(); sol.shadow.bias = -0.0006; sol.shadow.normalBias = S * 0.004; hemi.intensity = micro ? 0.6 : 0.3;
      if (!conserva) E.centrar(true); E.sucio = true; t = 0; E.avance(E.p);
    };
    E.centrar = (salto) => { const d = E.def, f = { th: d.cam[0], ph: d.cam[1], x: d.foco[0], y: d.foco[1], z: d.foco[2], zoom: 1 }; E.libre = false; if (salto) Object.assign(E.vista, f), (E.meta = null); else E.meta = f; E.sucio = true; };
    E.acercar = (k) => { E.vista.zoom = clamp(E.vista.zoom * k, 0.25, 5); E.sucio = true; };
    E.avance = (p) => { E.p = p; E.act(p, t, 0); E.sucio = true; };
    E.resalta = (ids) => { for (const [m, o] of resal) { m.material.dispose(); m.material = o; } resal = []; for (const id of ids || []) for (const g of E.piezas[id] || []) g.traverse((m) => { if (!m.isMesh || !m.material.emissive) return; resal.push([m, m.material]); m.material = m.material.clone(); m.material.emissive.set('#f7a400'); m.material.emissiveIntensity = 0.62; }); rot.marca(ids || []); E.sucio = true; };

    /* cámara: arrastrar gira, rueda o dos dedos acerca, botón derecho desplaza */
    const pt = new Map(); let mov = 0, pin = 0, der = false;
    canvas.addEventListener('pointerdown', (e) => { pt.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* puntero sintético */ } mov = pin = 0; der = e.button === 2 || e.shiftKey; E.meta = null; });
    canvas.addEventListener('pointermove', (e) => {
      const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); mov += Math.abs(dx) + Math.abs(dy); if (mov > 5) E.libre = true; const v = E.vista;
      if (pt.size === 2) { const [a, b] = [...pt.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) E.acercar(pin / s); pin = s; }
      else if (der) { const k = E.dist * 2 * Math.tan(cam.fov * Math.PI / 360) / H, r = V(1, 0, 0).applyQuaternion(cam.quaternion), u = V(0, 1, 0).applyQuaternion(cam.quaternion); v.x -= (r.x * dx - u.x * dy) * k; v.y -= (r.y * dx - u.y * dy) * k; v.z -= (r.z * dx - u.z * dy) * k; }
      else { v.th -= dx * 0.0075; v.ph = clamp(v.ph - dy * 0.0075, 0.12, E.def.micro ? 3 : 1.62); } E.sucio = true;
    });
    const fin = (e) => {
      if (e.type === 'pointerup' && pt.has(e.pointerId) && mov < 6 && pt.size === 1) {
        const b = canvas.getBoundingClientRect(), rc = new T.Raycaster(); rc.setFromCamera({ x: (e.clientX - b.left) / W * 2 - 1, y: 1 - (e.clientY - b.top) / H * 2 }, cam); let id = null;
        for (const h of rc.intersectObject(E.G, true)) { let o = h.object, ok = true; for (let q = o; q; q = q.parent) if (!q.visible) ok = false; if (!ok) continue; const cl = o.material.clippingPlanes; if (cl && cl.some((c) => c.distanceToPoint(h.point) < 0)) continue; while (o && !o.userData.pieza) o = o.parent; if (o) { id = o.userData.pieza; break; } } cb.elegir(id);
      } pt.delete(e.pointerId);
    };
    canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && document.documentElement.scrollHeight > innerHeight + 4) return; e.preventDefault(); E.acercar(Math.exp(e.deltaY * 0.0011)); }, { passive: false });
    canvas.addEventListener('keydown', (e) => { const v = E.vista, f = { a: () => { v.th -= 0.15; }, d: () => { v.th += 0.15; }, w: () => { v.ph = Math.max(0.12, v.ph - 0.1); }, s: () => { v.ph = Math.min(1.62, v.ph + 0.1); }, '+': () => E.acercar(0.88), '-': () => E.acercar(1.14) }[e.key]; if (f) { e.preventDefault(); f(); E.libre = true; E.sucio = true; } });
    new IntersectionObserver((q) => { visible = q[0].isIntersecting; E.sucio = true; }).observe(canvas); document.fonts.addEventListener('loadingdone', () => { E.sucio = true; });

    E.cuadro = (ahora) => {
      const dt = Math.min(0.05, (ahora - ult) / 1000 || 0); ult = ahora; const w = canvas.clientWidth, h = canvas.clientHeight; if (!visible || !w || !h || !E.def) return;
      const pr = Math.min(devicePixelRatio || 1, 2); if (w !== W || h !== H || R.getPixelRatio() !== pr) { W = w; H = h; R.setPixelRatio(pr); R.setSize(w, h, false); E.sucio = true; }
      const v = E.vista; if (E.meta) { let q = 0; for (const k in E.meta) { const d = E.meta[k] - v[k]; v[k] += d * Math.min(1, dt * 7); q += Math.abs(d) / ('xyz'.includes(k) ? E.def.S : 1); } if (q < 2e-3) { Object.assign(v, E.meta); E.meta = null; } E.sucio = true; }
      if (E.jugando) { t += dt; cb.paso(dt); E.act(E.p, t, dt); if (E.def.giro && !E.libre) v.th += E.def.giro * dt; E.sucio = true; }
      if (!E.sucio) return; E.sucio = false;
      const izq = W >= 640 ? 64 : 0, asp = W / H, tg = Math.tan(cam.fov * Math.PI / 360), C = E.caja || E.def.caja, util = W >= 640 ? (W - izq - 2 * Math.min(105, W * 0.11)) / W : 0.94; cam.aspect = asp;
      E.dist = Math.max(C[1] / tg, C[0] / (tg * asp * util)) * 1.06 * v.zoom; const s = Math.sin(v.ph), seg = E.sigue ? E.sigue() : null, fx = v.x + (seg ? seg.x : 0), fy = v.y + (seg ? seg.y : 0), fz = v.z + (seg ? seg.z : 0);
      cam.near = E.dist * 0.02; cam.far = E.def.S * 40; cam.position.set(fx + E.dist * s * Math.sin(v.th), fy + E.dist * Math.cos(v.ph), fz + E.dist * s * Math.cos(v.th)); cam.lookAt(fx, fy, fz); cam.setViewOffset(W, H, -izq / 2, 0, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cielo.position.set(fx, fy, fz); cielo.rotation.y = 0;
      R.render(scene, cam); rot.dibuja(cam, W, H, izq);
    };
    const bucle = (a) => { requestAnimationFrame(bucle); E.cuadro(a); }; requestAnimationFrame(bucle); return E;
  };
  root.KIT = K;
})(window);
