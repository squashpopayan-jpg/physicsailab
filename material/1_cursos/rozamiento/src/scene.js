/* Escena 3D (Three.js r149). Unidades: metros. El tablero gira sobre una bisagra en su extremo inferior (derecho);
   en coordenadas locales del tablero, la distancia s desde el extremo superior está en x = s − L. */
(function (root) {
  'use strict';
  const T = root.THREE, E = root.ROZ, C = E.C, L = C.L;
  const Y_MESA = 0.90, BIS = { x: 0.62, y: Y_MESA + 0.22 }, APOYO = 1.0;
  const V = (x, y, z) => new T.Vector3(x, y, z);

  function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; if (f) f(c.getContext('2d'), w, h); return c; }
  function tex(c, rep) { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
  const az = E.azar(42);
  function granos(g, w, h, n, a, c1, c2, s) { for (let i = 0; i < n; i++) { g.fillStyle = az() < 0.5 ? c1 : c2; g.globalAlpha = az() * a; g.fillRect(az() * w, az() * h, 1 + az() * (s || 2), 1 + az() * (s || 2)); } g.globalAlpha = 1; }
  function vetas(g, w, h, n) { for (let i = 0; i < n; i++) { g.strokeStyle = `rgba(${90 + az() * 40},${55 + az() * 30},25,${0.1 + az() * 0.18})`; g.lineWidth = 1 + az() * 2; g.beginPath(); const y = az() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + (az() - .5) * 14, w * .6, y + (az() - .5) * 14, w, y + (az() - .5) * 10); g.stroke(); } }
  const PINTA = {
    madera: (g, w, h) => { g.fillStyle = '#c49257'; g.fillRect(0, 0, w, h); vetas(g, w, h, 80); },
    pino: (g, w, h) => { g.fillStyle = '#dcb67c'; g.fillRect(0, 0, w, h); vetas(g, w, h, 45); },
    aluminio: (g, w, h) => { g.fillStyle = '#b4bcc2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = az() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.08)'; g.fillRect(0, az() * h, w, 1); } },
    lija: (g, w, h) => { g.fillStyle = '#8c6a45'; g.fillRect(0, 0, w, h); granos(g, w, h, 26000, 0.9, '#e6cfa4', '#2d1f12', 2); },
    fieltro: (g, w, h) => { g.fillStyle = '#2f7a55'; g.fillRect(0, 0, w, h); granos(g, w, h, 12000, 0.5, '#8fd0ac', '#0d3322'); },
    caucho: (g, w, h) => { g.fillStyle = '#26282b'; g.fillRect(0, 0, w, h); granos(g, w, h, 5000, 0.35, '#666', '#000'); },
    plastico: (g, w, h) => { g.fillStyle = '#e8ebe6'; g.fillRect(0, 0, w, h); granos(g, w, h, 600, 0.2, '#fff', '#999'); }
  };

  function crear(canvas) {
    const R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.95;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color('#8f999e'); scene.fog = new T.Fog('#8f999e', 8, 18);
    const cam = new T.PerspectiveCamera(36, 1, 0.05, 40);
    let ENV;
    {
      const es = new T.Scene();
      es.add(new T.Mesh(new T.BoxGeometry(14, 8, 14), new T.MeshBasicMaterial({ color: '#4d555d', side: T.BackSide })));
      const luz = (w, h, x, y, z, rx, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.x = rx; es.add(m); };
      luz(6, 2.2, 0, 3.9, 0, Math.PI / 2, 3.2); luz(2.5, 4, -6.8, 2.5, 1, 0, 1.6); luz(3, 2, 5, 3, 4, 0, 1.2);
      const pm = new T.PMREMGenerator(R); ENV = pm.fromScene(es, 0.03).texture; scene.environment = ENV; pm.dispose();
    }
    scene.add(new T.HemisphereLight('#f4f7fa', '#4a5056', 0.22));
    const key = new T.DirectionalLight('#fff3e2', 1.2); key.position.set(-1.4, 3.6, 2.4); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.6, bottom: -1.4, near: 1, far: 8 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
    key.target.position.set(0, 1.0, 0); scene.add(key, key.target);
    const fill = new T.DirectionalLight('#dbe6ff', 0.3); fill.position.set(3, 2, 1.5); scene.add(fill);

    const mat = (o) => { o.envMap = ENV; if (o.envMapIntensity == null) o.envMapIntensity = (o.metalness || 0) > 0.5 ? 0.8 : 0.3; return new T.MeshStandardMaterial(o); };
    const M = {
      alu: mat({ color: '#8d969e', metalness: 0.88, roughness: 0.5 }), acero: mat({ color: '#5d636a', metalness: 0.85, roughness: 0.42 }),
      cromo: mat({ color: '#dfe3e6', metalness: 1, roughness: 0.2 }), laton: mat({ color: '#d1a748', metalness: 0.95, roughness: 0.3 }),
      negro: mat({ color: '#16181b', roughness: 0.55 }), goma: mat({ color: '#202225', roughness: 0.95 }), rojo: mat({ color: '#a3141d', roughness: 0.65 }),
      mesa: mat({ map: tex(lienzo(1024, 512, (g, w, h) => { g.fillStyle = '#5d6a74'; g.fillRect(0, 0, w, h); granos(g, w, h, 14000, 0.14, '#cfd9df', '#1d262c'); })), roughness: 0.45 }),
      madera: mat({ map: tex(lienzo(512, 256, PINTA.madera)), roughness: 0.65 })
    };
    const SUP = {};
    for (const k in PINTA) SUP[k] = mat({ map: tex(lienzo(512, 256, PINTA[k])), roughness: k === 'aluminio' ? 0.36 : k === 'madera' ? 0.5 : k === 'plastico' ? 0.4 : 0.95, metalness: k === 'aluminio' ? 0.75 : 0 });

    function pon(padre, m, x, y, z) { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; }
    const caja = (p, w, h, d, m, x, y, z) => pon(p, new T.Mesh(new T.BoxGeometry(w, h, d), m), x, y, z);
    function cil(p, r, h, m, x, y, z, eje) { const q = pon(p, new T.Mesh(new T.CylinderGeometry(r, r, h, 28), m), x, y, z); if (eje === 'z') q.rotation.x = Math.PI / 2; if (eje === 'x') q.rotation.z = Math.PI / 2; return q; }
    function plano(p, w, h, t, x, y, z, basico) { const q = new T.Mesh(new T.PlaneGeometry(w, h), basico ? new T.MeshBasicMaterial({ map: t, transparent: true }) : new T.MeshStandardMaterial({ map: t, roughness: 0.6, transparent: true, envMap: ENV, envMapIntensity: 0.25 })); q.position.set(x, y, z); p.add(q); return q; }

    /* pantalla LCD que se redibuja solo cuando cambia el texto */
    function lcd(titulo, w, h) {
      const c = lienzo(w, h), t = tex(c); let prev = null;
      const set = (lineas) => {
        const k = lineas.join('|'); if (k === prev) return; prev = k;
        const g = c.getContext('2d'); g.fillStyle = '#b9c9a6'; g.fillRect(0, 0, w, h); g.fillStyle = '#26301d';
        g.font = `600 ${h * 0.11}px "IBM Plex Mono", monospace`; g.fillText(titulo, w * 0.04, h * 0.15);
        g.font = `600 ${h * (lineas.length > 1 ? 0.19 : 0.46)}px "IBM Plex Mono", monospace`;
        lineas.forEach((s, i) => g.fillText(s, w * 0.05, h * (lineas.length > 1 ? 0.42 + i * 0.25 : 0.72)));
        t.needsUpdate = true;
      };
      return { t, set };
    }

    /* ───────── salón ───────── */
    {
      const piso = new T.Mesh(new T.PlaneGeometry(14, 14), mat({ map: tex(lienzo(512, 512, (g, w, h) => { g.fillStyle = '#80888d'; g.fillRect(0, 0, w, h); granos(g, w, h, 6000, 0.12, '#fff', '#333'); g.strokeStyle = '#5c6468'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); }), [14, 14]), roughness: 0.5 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; scene.add(piso);
      const pared = mat({ color: '#c3cbc8', roughness: 0.95 });
      const mur = (x, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(14, 3.4), pared); m.position.set(x, 1.7, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); };
      mur(0, -2.4, 0); mur(-5, 0, Math.PI / 2); mur(5.5, 0, -Math.PI / 2); mur(0, 6, Math.PI);
      caja(scene, 14, 1.1, 0.02, mat({ color: '#4f6d7a', roughness: 0.7 }), 0, 0.55, -2.39);
      const piz = lienzo(1024, 512, (g, w, h) => {
        g.fillStyle = '#f6f7f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#16323f'; g.font = '700 60px "Saira Condensed", Arial, sans-serif'; g.fillText('ROZAMIENTO EN EL PLANO INCLINADO', 40, 82);
        g.font = '500 44px "IBM Plex Mono", monospace'; ['N = m g cos θ', 'reposo:  f = m g sen θ ≤ μs N', 'desliza: f = μk N', '¿μs? ¿μk? ¡mídalos!'].forEach((s, i) => g.fillText(s, 40, 180 + i * 76));
        g.fillStyle = '#8a9aa3'; g.font = '500 28px "IBM Plex Mono", monospace'; g.fillText('Departamento de Física · Universidad del Cauca', 40, h - 30);
      });
      plano(scene, 2.1, 1.05, tex(piz), -0.2, 2.05, -2.37);
      caja(scene, 2.5, 0.04, 1.05, M.mesa, 0, Y_MESA - 0.02, 0.08);
      for (const x of [-1.17, 1.17]) for (const z of [-0.36, 0.52]) caja(scene, 0.06, 0.86, 0.06, M.acero, x, 0.43, z);
    }

    /* ───────── banco: base, bisagra y tornillo elevador ───────── */
    caja(scene, 1.55, 0.02, 0.36, M.alu, -0.06, Y_MESA + 0.01, 0);
    for (const z of [-0.125, 0.125]) { caja(scene, 0.04, 0.22, 0.016, M.acero, BIS.x, Y_MESA + 0.11, z); caja(scene, 0.08, 0.014, 0.05, M.negro, BIS.x, Y_MESA + 0.027, z); }
    cil(scene, 0.008, 0.29, M.cromo, BIS.x, BIS.y, 0, 'z');
    caja(scene, 0.4, 0.012, 0.05, M.acero, -0.2, Y_MESA + 0.026, -0.04);   // riel del carro elevador
    const rosca = tex(lienzo(64, 64, (g) => { g.fillStyle = '#b9c0c6'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#565d63'; g.lineWidth = 12; for (let y = -64; y < 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 32); g.stroke(); } }), [1, 40]);
    const tornillo = cil(scene, 0.009, 1, mat({ map: rosca, metalness: 0.8, roughness: 0.35 }), 0, 0, -0.04);
    const carro = new T.Group(); scene.add(carro);
    caja(carro, 0.07, 0.04, 0.08, M.negro, 0, Y_MESA + 0.05, -0.04);
    const manivela = new T.Group(); manivela.position.set(0, Y_MESA + 0.085, -0.04); carro.add(manivela);
    pon(manivela, new T.Mesh(new T.TorusGeometry(0.045, 0.006, 8, 32), M.rojo), 0, 0, 0).rotation.x = Math.PI / 2;
    caja(manivela, 0.09, 0.006, 0.008, M.cromo, 0, 0, 0); cil(manivela, 0.006, 0.03, M.negro, 0.045, 0.016, 0);
    const cabeza = cil(scene, 0.012, 0.08, M.cromo, 0, 0, -0.04, 'z');

    /* ───────── tablero ───────── */
    const tab = new T.Group(); tab.position.set(BIS.x, BIS.y, 0); scene.add(tab);
    caja(tab, L, 0.022, 0.2, M.alu, -L / 2, -0.012, 0);
    const pista = new T.Mesh(new T.PlaneGeometry(L, 0.165), SUP.madera); pista.rotation.x = -Math.PI / 2; pista.position.set(-L / 2, 0.0002, -0.0075); pista.receiveShadow = true; tab.add(pista);
    const regla = lienzo(4096, 96, (g, w, h) => {
      g.fillStyle = '#f2efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; const px = w / (L * 1000);
      for (let mm = 0; mm <= L * 1000; mm++) g.fillRect(mm * px, 0, 1.4, mm % 10 === 0 ? 34 : mm % 5 === 0 ? 24 : 14);
      g.font = '600 34px "IBM Plex Mono", monospace'; g.textAlign = 'center';
      for (let cm = 0; cm <= L * 100; cm += 10) g.fillText(String(cm), Math.min(w - 40, Math.max(14, cm * 10 * px)), 74);
    });
    const rg = plano(tab, L, 0.0281, tex(regla), -L / 2, 0.0006, 0.0875); rg.rotation.x = -Math.PI / 2;
    caja(tab, C.tope, 0.035, 0.18, M.goma, -C.tope / 2, 0.0175, -0.005);
    caja(tab, 0.012, 0.025, 0.2, M.negro, -L - 0.006, 0.001, 0);

    /* inclinómetro digital en el costado */
    const inc = new T.Group(); inc.position.set(-0.86, -0.016, 0.116); tab.add(inc);
    caja(inc, 0.13, 0.058, 0.03, mat({ color: '#e3a21a', roughness: 0.5 }), 0, 0, 0);
    const incL = lcd('INCLINÓMETRO', 384, 160);
    plano(inc, 0.1, 0.042, incL.t, -0.006, 0, 0.0155, true);
    cil(inc, 0.006, 0.006, M.rojo, 0.054, 0, 0.016, 'z');

    /* transportador con plomada */
    const R_T = 0.13, X_T = -0.34;
    const tr = lienzo(1024, 560, (g, w) => {
      const cx = w / 2, cy = 20, r = 500;
      g.fillStyle = 'rgba(244,246,240,.93)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r + 8, Math.PI * 0.02, Math.PI * 0.82); g.closePath(); g.fill(); g.strokeStyle = '#39454d'; g.lineWidth = 6; g.stroke();
      g.strokeStyle = '#111'; g.fillStyle = '#111'; g.textAlign = 'center'; g.font = '600 30px "IBM Plex Mono", monospace';
      for (let a = -10; a <= 55; a += 0.5) {
        const f = a * Math.PI / 180, l = a % 5 === 0 ? 46 : a % 1 === 0 ? 30 : 16, s = Math.sin(f), c = Math.cos(f);
        g.lineWidth = a % 5 === 0 ? 4 : 2; g.beginPath(); g.moveTo(cx + s * r, cy + c * r); g.lineTo(cx + s * (r - l), cy + c * (r - l)); g.stroke();
        if (a % 10 === 0) g.fillText(String(a), cx + s * (r - 76), cy + c * (r - 76) + 10);
      }
      g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.fill();
    });
    const alto = R_T * 2 * 560 / 1024 * (1024 / 1000), ancho = R_T * 2 * 1.024;
    plano(tab, ancho, alto, tex(tr), X_T, -0.025 - alto / 2 + 20 / 1000 * R_T * 2, 0.108);
    const yEje = -0.025;
    const plomada = new T.Group(); scene.add(plomada);
    cil(plomada, 0.0006, 0.145, M.negro, 0, -0.0725, 0);
    pon(plomada, new T.Mesh(new T.ConeGeometry(0.007, 0.022, 16), M.laton), 0, -0.155, 0).rotation.x = Math.PI;

    /* fotocompuertas: horquilla sobre la bandera que sale por el costado trasero del bloque */
    const puertas = [0, 1].map((i) => {
      const g = new T.Group(); tab.add(g);
      const pt = mat({ color: '#2a3036', roughness: 0.5 });
      caja(g, 0.014, 0.075, 0.012, pt, 0, 0.006, -0.106);
      for (const y of [0.004, 0.036]) caja(g, 0.012, 0.007, 0.034, pt, 0, y, -0.086);
      const led = pon(g, new T.Mesh(new T.SphereGeometry(0.005, 10, 8), new T.MeshBasicMaterial({ color: '#3a0e0e' })), 0, 0.048, -0.106);
      const haz = new T.Mesh(new T.CylinderGeometry(0.0009, 0.0009, 0.028, 6), new T.MeshBasicMaterial({ color: '#ff3a2a' })); haz.position.set(0, 0.02, -0.072); g.add(haz);
      plano(g, 0.026, 0.017, tex(lienzo(96, 64, (c) => { c.fillStyle = '#f5f6f7'; c.fillRect(0, 0, 96, 64); c.fillStyle = '#111'; c.font = '700 48px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('G' + (i + 1), 48, 49); })), 0, 0.064, -0.105, true);
      return { g, led, haz };
    });

    /* ───────── bloque (se reconstruye al cambiar cara, orientación o masa) ───────── */
    const eje = new T.Group(); tab.add(eje);          // arista inferior de vuelco
    const bloque = new T.Group(); eje.add(bloque);
    const pasador = new T.Group(); tab.add(pasador);  // pasador que sujeta el bloque
    cil(pasador, 0.004, 0.06, M.cromo, 0, 0.02, 0); pon(pasador, new T.Mesh(new T.SphereGeometry(0.009, 14, 10), M.rojo), 0, 0.055, 0);
    let claveBloque = '';
    function limpiar(g) { while (g.children.length) { const q = g.children.pop(); q.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } }
    function construirBloque(S) {
      const k = S.cara + S.orient + S.masa; if (k === claveBloque) return; claveBloque = k; limpiar(bloque);
      const o = E.medidas(S);
      caja(bloque, o.base, o.h - 0.004, o.ancho, SUP.pino, 0, 0.002, 0);
      caja(bloque, o.base, 0.004, o.ancho, SUP[S.cara], 0, -o.h / 2 + 0.002, 0);
      caja(bloque, 0.003, o.h * 0.5, o.ancho + 0.001, SUP[S.cara], o.base / 2 - 0.0012, -o.h * 0.25, 0);   // la cara se ve doblada al frente
      caja(bloque, C.flag, 0.002, 0.075 - o.ancho / 2 + 0.002, M.negro, 0, -o.h / 2 + 0.02, -(o.ancho / 2 + 0.075) / 2);
      let y = o.h / 2, resto = S.masa;
      const r = Math.min(0.027, o.ancho * 0.48);
      for (const d of [500, 200, 100]) if (resto >= d) { const h = d === 500 ? 0.03 : d === 200 ? 0.017 : 0.01; cil(bloque, r, h, M.laton, 0, y + h / 2, 0); cil(bloque, 0.005, 0.008, M.cromo, 0, y + h + 0.004, 0); y += h; resto -= d; }
    }

    /* ───────── equipos sobre la mesa ───────── */
    const timer = new T.Group(); timer.position.set(-0.5, Y_MESA + 0.025, 0.4); timer.rotation.y = 0.12; scene.add(timer);
    caja(timer, 0.22, 0.05, 0.13, mat({ color: '#d7dbde', roughness: 0.5 }), 0, 0, 0);
    const cara = new T.Group(); cara.position.set(0, 0.03, 0); cara.rotation.x = 0.55; timer.add(cara);
    caja(cara, 0.2, 0.012, 0.115, mat({ color: '#2b2f33', roughness: 0.5 }), 0, 0, 0);
    const crL = lcd('CRONÓMETRO  ms', 512, 256);
    plano(cara, 0.16, 0.08, crL.t, -0.012, 0.0072, 0, true).rotation.x = -Math.PI / 2;
    for (const [i, k] of [['0', 'fieltro'], ['1', 'aluminio'], ['2', 'lija']].map((q) => [+q[0], q[1]])) caja(scene, 0.22, 0.006, 0.12, SUP[k], 0.28 + i * 0.012, Y_MESA + 0.004 + i * 0.007, 0.4);
    for (const [x, d] of [[0.62, 0.027], [0.7, 0.022], [0.77, 0.018]]) { cil(scene, d, d * 1.1, M.laton, x, Y_MESA + d * 0.55, 0.38); cil(scene, 0.005, 0.01, M.cromo, x, Y_MESA + d * 1.1 + 0.005, 0.38); }
    const lib = new T.Group(); lib.position.set(-0.04, Y_MESA, 0.45); lib.rotation.y = 0.2; scene.add(lib);
    caja(lib, 0.15, 0.012, 0.21, mat({ color: '#2f5d8a', roughness: 0.7 }), 0, 0.006, 0); caja(lib, 0.14, 0.004, 0.2, mat({ color: '#f1f0ea', roughness: 0.9 }), 0.003, 0.014, 0);
    cil(lib, 0.0035, 0.16, mat({ color: '#e0b21f', roughness: 0.6 }), 0.02, 0.02, 0, 'x');

    /* ───────── diagrama de fuerzas ───────── */
    const vec = new T.Group(); scene.add(vec);
    const flechas = [['m g', '#e5484d'], ['N', '#3b79d6'], ['f', '#ff9d1c']].map(([txt, color]) => {
      const a = new T.Group(), m = new T.MeshBasicMaterial({ color, depthTest: false, transparent: true });
      const palo = new T.Mesh(new T.CylinderGeometry(0.0028, 0.0028, 1, 10), m), punta = new T.Mesh(new T.ConeGeometry(0.008, 0.022, 14), m); palo.renderOrder = punta.renderOrder = 5; a.add(palo, punta); vec.add(a);
      const s = new T.Sprite(new T.SpriteMaterial({ map: tex(lienzo(128, 64, (g) => { g.fillStyle = 'rgba(14,18,22,.8)'; g.fillRect(0, 0, 128, 64); g.fillStyle = color; g.font = '700 40px "IBM Plex Mono", monospace'; g.textAlign = 'center'; g.fillText(txt, 64, 46); })), depthTest: false })); s.scale.set(0.046, 0.023, 1); s.renderOrder = 6; vec.add(s);
      return { a, s, palo, punta };
    });
    function flecha(i, origen, dir, largo) {
      const { a, s, palo, punta } = flechas[i]; a.visible = s.visible = largo > 0.012; if (!a.visible) return;
      a.position.copy(origen); a.quaternion.setFromUnitVectors(V(0, 1, 0), dir); palo.scale.y = largo; palo.position.y = largo / 2; punta.position.y = largo + 0.011;
      s.position.copy(origen).addScaledVector(dir, largo + 0.04);
    }

    /* ───────── cámara ───────── */
    const orb = { target: V(0, 1.12, 0), r: 2.3, th: 0.1, ph: 1.3, goal: null, follow: false };
    let ultimo = null; const w = V(0, 0, 0);
    const mundo = (o) => o.getWorldPosition(V(0, 0, 0));
    const PRESETS = {
      general: () => [V(0.08, 1.62, 2.02), V(-0.02, 1.27, 0)],
      bloque: () => { const p = mundo(bloque); return [p.clone().add(V(0.2, 0.18, 0.55)), p]; },
      transportador: () => { const p = tab.localToWorld(V(X_T + 0.03, -0.09, 0.1)); return [p.clone().add(V(0, 0.01, 0.45)), p]; },
      inclinometro: () => { const p = mundo(inc); return [p.clone().add(V(0.03, 0.05, 0.34)), p]; },
      compuerta: () => { const p = mundo(puertas[0].g); return [p.clone().add(V(0.25, 0.3, 0.32)), p]; },
      cronometro: () => { const p = mundo(timer); return [p.clone().add(V(0.02, 0.28, 0.3)), p]; },
      lateral: () => [V(0.05, 1.25, 2.7), V(0.05, 1.2, 0)]
    };
    function irA(nombre, inmediato) {
      scene.updateMatrixWorld(true);
      const [p, t] = PRESETS[nombre](); orb.follow = nombre === 'bloque';
      if (cam.aspect < 1.4 && (nombre === 'general' || nombre === 'lateral')) p.sub(t).multiplyScalar(Math.min(2.4, Math.pow(1.5 / cam.aspect, 0.9))).add(t);
      const s = new T.Spherical().setFromVector3(p.clone().sub(t));
      orb.goal = { target: t.clone(), r: s.radius, th: s.theta, ph: s.phi };
      if (inmediato) { orb.target.copy(t); orb.r = s.radius; orb.th = s.theta; orb.ph = s.phi; orb.goal = null; }
    }
    const ptrs = new Map(); let pinch = 0;
    const dist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); ultimo = { x: e.clientX, y: e.clientY, pan: e.button > 0 || e.shiftKey }; orb.goal = null; orb.follow = false; if (ptrs.size === 2) pinch = dist(); });
    canvas.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) { const d = dist(); orb.r *= pinch / (d || pinch); pinch = d; return; }
      const dx = e.clientX - ultimo.x, dy = e.clientY - ultimo.y; ultimo.x = e.clientX; ultimo.y = e.clientY;
      if (ultimo.pan) { const k = orb.r * 0.0016; orb.target.addScaledVector(w.setFromMatrixColumn(cam.matrix, 0), -dx * k).addScaledVector(w.setFromMatrixColumn(cam.matrix, 1), dy * k); }
      else { orb.th -= dx * 0.0065; orb.ph -= dy * 0.0065; }
    });
    const suelta = (e) => ptrs.delete(e.pointerId);
    canvas.addEventListener('pointerup', suelta); canvas.addEventListener('pointercancel', suelta);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); orb.r *= Math.exp(e.deltaY * 0.0011); orb.goal = null; }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    function ponerCam(dt) {
      if (orb.goal) {
        const G = orb.goal, k = 1 - Math.exp(-7 * dt); orb.target.lerp(G.target, k); orb.r += (G.r - orb.r) * k;
        const d = Math.atan2(Math.sin(G.th - orb.th), Math.cos(G.th - orb.th)); orb.th += d * k; orb.ph += (G.ph - orb.ph) * k;
        if (orb.target.distanceTo(G.target) < 1e-3 && Math.abs(G.r - orb.r) < 1e-3 && Math.abs(d) < 1e-3) orb.goal = null;
      }
      if (orb.follow) { orb.goal = null; orb.target.lerp(mundo(bloque), 0.2); }
      orb.ph = Math.max(0.08, Math.min(1.7, orb.ph)); orb.r = Math.max(0.2, Math.min(6, orb.r));
      cam.position.setFromSphericalCoords(orb.r, orb.ph, orb.th).add(orb.target); cam.lookAt(orb.target);
    }

    /* ───────── cuadro ───────── */
    let vuelco = 0;
    function render(S, op, dt) {
      const th = S.th, o = E.medidas(S);
      construirBloque(S);
      tab.rotation.z = -th; pista.material = SUP[S.pista];
      tab.updateMatrixWorld(true);
      // tornillo elevador
      const ap = tab.localToWorld(V(-APOYO, -0.035, -0.04)), h = ap.y - (Y_MESA + 0.07);
      carro.position.x = ap.x; tornillo.scale.y = h; tornillo.position.set(ap.x, Y_MESA + 0.07 + h / 2, -0.04); rosca.repeat.y = h * 90;
      cabeza.position.set(ap.x, ap.y, -0.04); manivela.rotation.y = th * 140;
      const e = tab.localToWorld(V(X_T, yEje, 0.1105)); plomada.position.copy(e);
      // bloque
      const lx = S.x - L;
      vuelco = S.estado === 'volcado' ? Math.min(1, vuelco + dt * 3) : 0;
      eje.position.set(lx + o.base / 2, 0.0004, 0); eje.rotation.z = -vuelco * vuelco * Math.PI / 2; bloque.position.set(-o.base / 2, o.h / 2, 0);
      pasador.visible = S.estado === 'sujeto'; pasador.position.set(lx + o.base / 2 + 0.005, 0, 0.012);
      puertas.forEach((p, i) => {
        p.g.position.x = S.gates[i] - L;
        const tapa = Math.abs(S.x - S.gates[i]) <= C.flag / 2;
        p.led.material.color.set(tapa ? '#ff3b30' : '#3a0e0e'); p.haz.visible = !tapa;
      });
      incL.set([`${E.inclinometro(S).toFixed(1).replace('.', ',')}°`]);
      const c = E.cronometro(S), ms = (v) => v == null ? '—' : (v * 1000).toFixed(1).replace('.', ',');
      crL.set([`G1  ${ms(c.dt1)}`, `G2  ${ms(c.dt2)}`, `1→2 ${ms(c.t12)}`]);
      // fuerzas
      vec.visible = op.fuerzas && S.estado !== 'sujeto' && S.estado !== 'volcado';
      if (vec.visible) {
        const cm = tab.localToWorld(V(lx, o.h / 2, o.ancho / 2 + 0.005)), k = 0.14;
        const nx = V(Math.sin(th), Math.cos(th), 0), arriba = V(-Math.cos(th), Math.sin(th), 0);
        // m g, N y f a la misma escala
        flecha(0, cm, V(0, -1, 0), k); flecha(1, cm, nx, k * Math.cos(th));
        flecha(2, tab.localToWorld(V(lx - o.base / 2, 0.006, o.ancho / 2 + 0.005)), arriba, k * (S.estado === 'desliza' ? E.muK(S) * Math.cos(th) : S.estado === 'quieto' ? Math.sin(th) : 0));
      }
      ponerCam(dt); R.render(scene, cam);
    }
    function redim() { const wd = canvas.clientWidth || 800, ht = canvas.clientHeight || 500; R.setSize(wd, ht, false); cam.aspect = wd / ht; cam.fov = wd / ht < 1 ? 52 : 36; cam.updateProjectionMatrix(); }
    irA('general', true);
    return { render, redim, irA };
  }
  root.ESCENA = { crear };
})(window);
