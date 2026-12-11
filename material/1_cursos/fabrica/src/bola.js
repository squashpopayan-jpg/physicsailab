/* Escenas 3D de la bola. Cada escena: S tamaño, caja semiancho/semialto a encuadrar, cam [giro, altura], foco, armar(ctx) → actualizar(p, t, dt). */
(function (root) {
  'use strict';
  const K = root.KIT, F = root.FAB, MOL = root.MOL, { T, V, TAU, st, tramo, az, lerp, clamp, suave, CORTE } = K, ESC = (root.ESC = {}), PI = Math.PI;
  const R = F.BOLA.D / 2, Ri = F.BOLA.r, Q = new T.Quaternion(), E3 = new T.Euler();
  const arco = (r, a, b, n, cy = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(a, b, i / n); return [r * Math.cos(t), cy + r * Math.sin(t)]; });

  /* ───────── piezas reutilizadas ───────── */
  const perfilCasco = (reb = 0) => [...arco(R, -PI / 2, 0, 22), ...(reb ? [[R + 3.6 * reb, -0.1], [R + 3.6 * reb, 0.3], [R, 0.3]] : []), ...arco(Ri, 0, -PI / 2, 18)];
  /* casquete de pintura de radio angular a, en la dirección (th hacia X, desde el polo) */
  const punto = (g, r, color, th, a = 0.092) => { const q = K.grupo(g), m = K.pon(q, new T.SphereGeometry(r, 22, 6, 0, TAU, 0, a), K.mat({ color, roughness: 0.55 })); m.castShadow = false; q.rotation.z = -th; return q; };
  const puntos = (g, r, colores, polo = 1) => { const q = K.grupo(g), n = colores.length; if (polo < 0) q.rotation.x = PI; colores.forEach((c, i) => punto(q, r, c, (i - (n - 1) / 2) * 0.29)); return q; };
  const casco = (g, o = {}) => { const q = K.grupo(g), M = K.M; q.cuerpo = K.revol(q, perfilCasco(o.rebaba), o.mat || M.caucho, M.corteCaucho, ...(o.corte || [])); if (o.hoyuelos) q.hoy = puntos(q, R + 0.04, Array(o.hoyuelos).fill(o.color || '#0c0c0d'), -1); return q; };
  ESC.bolaLista = (g, tipo, r = 20, corte) => {                                       // bola terminada; corte = fracción abierta
    const b = F.BOLAS[tipo], q = K.grupo(g), k = b.d, s = r / R * k, m = b.cuerpo ? K.mat({ color: b.cuerpo, roughness: 0.85 }) : K.M.caucho; q.scale.setScalar(s);
    if (corte) K.revol(q, [...arco(R, -PI / 2, PI / 2, 40), ...arco(Ri, PI / 2, -PI / 2, 34)], m, K.M.corteCaucho, PI * 0.5, TAU * (1 - corte)); else K.esf(q, R, m, 0, 0, 0, 56);
    q.pts = puntos(q, R + 0.05, b.puntos); return q;
  };
  const gas = (g, n, r, esc = 0.5) => {                                               // moléculas de aire rebotando en una esfera
    const nb = K.nube(g, n * 2, K.ESF, K.M.atomo), L = []; for (let i = 0; i < n; i++) { const o2 = i % 5 === 0, d = V(az() - 0.5, az() - 0.5, az() - 0.5).normalize(); L.push({ p: d.clone().multiplyScalar(r * Math.cbrt(az())), v: V(az() - 0.5, az() - 0.5, az() - 0.5).normalize(), e: V(az() - 0.5, az() - 0.5, az() - 0.5).normalize() }); for (const k of [0, 1]) nb.tinte(i * 2 + k, o2 ? MOL.ELEM.O.c : '#8fb0ff'); }
    nb.mueve = (dt, vel, filtro) => L.forEach((q, i) => { q.p.addScaledVector(q.v, vel * dt); if (q.p.length() > r) { const u = q.p.clone().normalize(); q.v.addScaledVector(u, -2 * q.v.dot(u)); q.p.copy(u.multiplyScalar(r)); } q.e.applyAxisAngle(q.v, dt * 3); const ve = !filtro || filtro(q.p); for (const k of [0, 1]) { const s = k ? 1 : -1; nb.pon(i * 2 + k, q.p.x + q.e.x * esc * 0.55 * s, q.p.y + q.e.y * esc * 0.55 * s, q.p.z + q.e.z * esc * 0.55 * s, ve ? esc : 0); } }); nb.mueve(0, 0); return nb;
  };
  ESC.gas = gas;
  const perno = (g, x, y, z, r, m) => K.cil(g, r, r * 0.8, m, x, y, z, 'z', r, 6);

  /* ═════════ 1. átomos (sirve para las dos líneas) ═════════ */
  ESC.atomos = (lista) => ({
    S: 5, caja: [4.5, 4.35], cam: [0, 1.36], foco: [0, -0.2, 0], micro: true, rehacer: ['atomo'],
    armar({ G, P, M, etiq, pieza }) {
      const sel = lista.includes(P.atomo) ? P.atomo : lista[0], e = MOL.ELEM[sel], g = K.grupo(G, 0, 0.75, 0), oro = PI * (3 - Math.sqrt(5));
      const nu = pieza('nucleo', K.nube(g, e.A, K.ESF, M.atomo)), orden = Array.from({ length: e.A }, (_, i) => i).sort((a, b) => Math.sin(a * 12.9) - Math.sin(b * 12.9));
      for (let i = 0; i < e.A; i++) { const r = 0.145 * Math.cbrt(i * 1.5), y = e.A > 1 ? 1 - 2 * ((i * 0.7548777 + 0.5) % 1) : 0, q = Math.sqrt(1 - y * y); nu.pon(i, r * q * Math.cos(i * oro), r * y, r * q * Math.sin(i * oro), 0.145); nu.tinte(i, orden[i] < e.Z ? '#d8433b' : '#c4cacd'); }
      const n = e.k.length, rad = (k) => n === 1 ? 1.5 : 1.05 + k * (n === 2 ? 1.1 : 0.62), el = K.nube(g, e.Z, K.ESF, M.atomo), capas = []; let j = 0;
      e.k.forEach((c, k) => { const q = new T.Quaternion().setFromEuler(new T.Euler(PI / 2 + 0.5 * k - 0.35, 0.75 * k + 0.2, 0)), a = K.pon(g, new T.TorusGeometry(rad(k), 0.013, 8, 120), K.mat({ color: k === n - 1 ? '#e8a900' : '#7e8b93', roughness: 0.5 })); a.quaternion.copy(q); a.castShadow = false; pieza(k === n - 1 ? 'electrones' : 'capas', a); for (let i = 0; i < c; i++) { el.tinte(j, k === n - 1 ? '#f7c600' : '#33383d'); capas.push([j++, k, i / c * TAU, q]); } });
      const ro = rad(n - 1), dirs = { 1: [[0, 1, 0]], 2: [[0.79, 0.61, 0], [-0.79, 0.61, 0]], 3: [[0.94, 0.33, 0], [-0.47, 0.33, 0.82], [-0.47, 0.33, -0.82]], 4: [[0, 1, 0], [0.943, -0.333, 0], [-0.471, -0.333, 0.816], [-0.471, -0.333, -0.816]] }[e.v], br = K.grupo(g);
      for (const d of dirs) { const u = V(...d).normalize(); K.entre(br, u.clone().multiplyScalar(ro + 0.12), u.clone().multiplyScalar(ro + 0.85), 0.085, M.enlace); K.esf(br, 0.15, M.amarillo, ...u.multiplyScalar(ro + 0.9).toArray(), 20); } pieza('brazos', br);
      lista.forEach((s, i) => { const x = (i - (lista.length - 1) / 2) * 1.22, r = MOL.ELEM[s].rw / 100 * 0.27, q = pieza('atomo=' + s, K.grupo(G, x, -3.35, 0)); const m = K.esf(q, r, K.fis({ color: MOL.ELEM[s].c, roughness: 0.3, clearcoat: 0.5 }), 0, 0, 0, 32); m.castShadow = true; K.sprite(q, s, 0.52, 0, -0.85, 0, { c: s === sel ? '#c8102e' : '#23272b' }); if (s === sel) K.toro(q, r + 0.14, 0.03, M.rojo, 0, 0, 0, 'z'); });
      etiq('Núcleo: ' + e.Z + (e.Z > 1 ? ' protones y ' + (e.A - e.Z) + ' neutrones' : ' protón'), 'nucleo', nu); etiq(e.k[n - 1] + (e.k[n - 1] > 1 ? ' electrones externos' : ' electrón externo'), 'electrones', () => g.localToWorld(V(ro, 0, 0).applyQuaternion(capas[capas.length - 1][3]))); etiq(e.v === 1 ? 'Un brazo de enlace' : e.v + ' brazos de enlace', 'brazos', () => g.localToWorld(V(...dirs[0]).normalize().multiplyScalar(ro + 0.9)));
      const v = V(); return (p, t) => { g.rotation.y = 0.35 + t * 0.16; for (const [i, k, f, q] of capas) { const a = f + t * 0.9 / (1 + k * 0.5); v.set(rad(k) * Math.cos(a), rad(k) * Math.sin(a), 0).applyQuaternion(q); el.pon(i, v.x, v.y, v.z, k === n - 1 ? 0.125 : 0.095); } };
    },
  });

  /* ═════════ polimerización: monómeros que llegan y se enganchan ═════════ */
  ESC.polimeriza = (g, m, n, o) => {
    const q = K.modelo(g, m), A = m.a.map((x) => [V(...x[o.p0]), V(...x[o.p1])]), cen = Array.from({ length: n }, (_, u) => { const c = V(); let k = 0; m.a.forEach((x, i) => { if (x.u === u && x.e !== 'H') { c.add(A[i][1]); k++; } }); return c.multiplyScalar(1 / k); });
    const lejos = cen.map((c, u) => V((u % 2 ? 1 : -1) * (1 + az() * 3), (u % 2 ? -1 : 1) * (o.sep + az() * 2), (az() - 0.5) * 5)), eje = cen.map(() => V(az() - 0.5, az() - 0.5, az() - 0.5).normalize()), v = V();
    q.cen = cen; q.k = cen.map(() => 0); q.anima = (p, t) => {
      for (let u = 0; u < n; u++) q.k[u] = u ? st(p, (u - 0.75) / n, (u + 0.5) / n) : 1;
      m.a.forEach((x, i) => { const k = q.k[x.u], c = cen[x.u]; v.lerpVectors(A[i][0], A[i][1], k); if (k < 1) { v.sub(c).applyAxisAngle(eje[x.u], (1 - k) * 1.5 + (1 - k) * Math.sin(t * 0.8 + x.u) * 0.35).add(c).addScaledVector(lejos[x.u], 1 - k); v.y += (1 - k) * Math.sin(t * 1.1 + x.u * 2) * 0.3; } q.pos[i].copy(v); });
      m.b.forEach((b, i) => { const k = Math.min(q.k[m.a[b[0]].u], q.k[m.a[b[1]].u]), w = tramo(k, 0.7, 1); q.ord[i] = lerp(b[o.o0], b[o.o1], w); }); q.refresca();
    }; return q;
  };
  ESC.isopreno = {
    S: 15, caja: [12.6, 8], cam: [0, 1.3], foco: [0, 0, 0], micro: true, giro: 0.07, rehacer: ['polimero'],
    armar({ G, P, pieza, etiq }) {
      const bu = P.polimero === 'butilo', n = bu ? 8 : 6, m = bu ? MOL.butilo(8, 4) : MOL.poliisopreno(6, P.polimero), q = pieza('caucho', ESC.polimeriza(G, m, n, { p0: 'p0', p1: 'p1', o0: 3, o1: 2, sep: 5 }));
      const doble = m.b.findIndex((b) => b[2] === 2 && m.a[b[0]].u >= (bu ? 0 : 1)), dn = m.b[doble], me = m.a.findIndex((x, i) => x.e === 'C' && x.u === 2 && MOL.vecinos({ b: m.b }, i).filter((v) => m.a[v[0]].e === 'H').length === 3);
      etiq('Doble enlace C=C', 'caucho', () => q.pos[dn[0]].clone().add(q.pos[dn[1]]).multiplyScalar(0.5)); etiq('Grupo metilo –CH₃', 'caucho', () => q.pos[me]); etiq(bu ? 'Isobutileno C₄H₈ por llegar' : 'Isopreno C₅H₈ por llegar', 'monomero', () => q.pos[m.a.findIndex((x) => x.u === n - 1)], () => q.k[n - 1] < 0.4); if (bu) etiq('Único isopreno de este tramo', 'caucho', () => q.pos[dn[1]]);
      return (p, t) => { q.vdw = P.volumen ? 1 : 0; q.anima(p, t); };
    },
  };

  /* ═════════ 3. látex y bala ═════════ (cm) */
  ESC.latex = {
    S: 62, caja: [72, 47], cam: [0.3, 1.34], foco: [21, 50, 0], piso: 0, suelo: '#6f8450', sombra: 2.9,
    armar({ G, M, pieza, etiq }) {
      const X = -27, r = 12.6, cor = K.mat({ map: K.TX.corteza(), roughness: 1, envMapIntensity: 0.2 }), tronco = (q, e) => K.pon(G, new T.LatheGeometry([[2.1, -1], [1.62, 2], [1.28, 7], [1.1, 15], [1.01, 28], [1, 50], [1, 170]].map(([a, b]) => new T.Vector2(a * q, b)), 40), e), tr = pieza('arbol', tronco(r, cor)), dir = (f) => [Math.cos(f), Math.sin(f)];
      tr.position.x = X; for (let i = 0; i < 14; i++) { const q = tronco(9 + az() * 3, cor); q.scale.y = 2; q.position.set(X - 130 + (i % 7) * 62 + az() * 12, 0, -130 - Math.floor(i / 7) * 110); q.castShadow = false; }
      const fa = 0.08 * PI, fb = 0.92 * PI, yc = (f) => 72 + (f - fa) * r * 0.55, pan = K.pon(G, K.geoSup((u, v) => { const f = lerp(fa, fb, u), d = dir(f); return [X + (r + 0.12) * d[0], yc(f) + v * 24, (r + 0.12) * d[1]]; }, 40, 4), K.mat({ color: '#c79d6d', roughness: 0.9, side: T.DoubleSide })); pieza('corte-arbol', pan);
      const gr = pieza('latex', K.tubo(G, Array.from({ length: 24 }, (_, i) => { const f = lerp(fb, fa, i / 23), d = dir(f); return [X + (r + 0.35) * d[0], yc(f) - 0.2, (r + 0.35) * d[1]]; }), 0.5, M.latex, 60)), d0 = dir(fa), en = (q, y) => V(X + (r + q) * d0[0], y, (r + q) * d0[1]);
      K.tubo(G, [en(0.4, 72), en(0.5, 68), en(0.6, 64), en(2.5, 62.4), en(5, 61)], 0.45, M.latex); const pico = K.entre(G, en(0, 62), en(5.4, 60.4), 1, M.alu); pico.scale.x = 1; K.toro(G, r + 0.3, 0.18, M.aceroOsc, X, 55, 0);
      const cu = pieza('taza', K.grupo(G, ...en(6.6, 48).toArray())); K.revol(cu, [[0, 0], [4, 0], [6.2, 8.4], [5.7, 8.4], [3.6, 0.6], [0, 0.6]], K.mat({ color: '#8a4b2d', roughness: 0.7, side: T.DoubleSide }), null); const niv = K.cil(cu, 5.4, 0.2, M.latex, 0, 2, 0, 'y', 5.4), gotas = K.nube(G, 5, K.ESF, M.latex);
      const b = K.grupo(G, 47, 0, 4); K.bloque(b, 88, 4, 40, M.blanco, 0, 30, 0, 1); for (const x of [-38, 38]) for (const z of [-15, 15]) K.cil(b, 1.5, 28, M.aceroOsc, x, 14, z);
      const ban = pieza('coagulo', K.grupo(b, -27, 32, 0)); K.bloque(ban, 26, 6, 30, M.alu, 0, 3, 0, 1); const lec = K.caja(ban, 23.4, 1, 27.4, M.latex, 0, 5.7, 0), laminas = pieza('lamina', K.grupo(b, 2, 32, 0)); for (let i = 0; i < 6; i++) K.bloque(laminas, 22, 1.1, 27, K.fis({ color: ['#e6c78c', '#dcb672', '#d1a458', '#c79143', '#bd8236', '#b4752b'][5 - i], roughness: 0.5, clearcoat: 0.3 }), az() - 0.5, 0.7 + i * 1.25, az() - 0.5, 0.5);
      const bala = pieza('bala', K.grupo(b, 30, 32, 0)); K.bloque(bala, 22, 17, 34, M.crudo, 0, 8.7, 0, 2); K.cartel(bala, 'CAUCHO NATURAL\n25 kg', 8, 0, 9, 17.2, { w: 512, h: 220, t: 62, c: '#3a220a' });
      etiq('Árbol Hevea brasiliensis', 'arbol', V(X, 108, r)); etiq('Corte en espiral', 'corte-arbol', V(X, 84, r)); etiq('Látex: 30 a 40 % de caucho', 'latex', en(5.4, 61)); etiq('Látex coagulado', 'coagulo', ban, () => ban.visible); etiq('Láminas secas', 'lamina', laminas, () => laminas.visible); etiq('Bala comprimida', 'bala', bala, () => bala.visible);
      return (p, t) => {
        for (let i = 0; i < 5; i++) { const f = (t * 0.7 + i * 0.2) % 1, o = en(5.6, 60.4); gotas.pon(i, o.x, o.y - 9 * f * f, o.z, f < 0.02 ? 0 : [0.42, 0.6, 0.42]); } const h = lerp(1.2, 7.4, tramo(p, 0, 0.5)); niv.position.y = h; niv.scale.setScalar(lerp(0.72, 1.02, h / 7.4)); niv.scale.y = 1;
        ban.visible = p > 0.3; lec.scale.y = 0.2 + st(p, 0.32, 0.5) * 0.8; laminas.visible = p > 0.5; laminas.children.forEach((q, i) => { q.visible = p > 0.5 + i * 0.035; }); bala.visible = p > 0.74; const k = st(p, 0.74, 0.86); bala.scale.set(1, lerp(1.7, 1, k), 1);
      };
    },
  };

  /* ═════════ 4. receta y molino de dos rodillos ═════════ (cm) */
  ESC.mezcla = {
    S: 62, caja: [72, 58], cam: [0.42, 1.14], foco: [0, 47, 12], piso: 0, sombra: 1.7,
    armar({ G, P, M, pieza, etiq }) {
      const Y = 72, rr = 14, mk = pieza('molino', K.grupo(G)), marcas = K.mat({ color: '#b3bbc1', metalness: 0.9, roughness: 0.28 });
      K.bloque(mk, 108, 16, 74, M.grafito, 0, 8, 0, 2); for (const s of [-1, 1]) { K.bloque(mk, 11, 58, 66, M.cuerpo, s * 42, 43, 0, 4); K.cil(mk, 15.5, 4, M.rojo, s * 48.6, Y, 14.6, 'x'); K.cil(mk, 15.5, 4, M.rojo, s * 48.6, Y, -14.6, 'x'); K.cil(mk, 2.2, 12, M.acero, s * 42, 74, 34, 'z'); } K.cil(mk, 12, 26, M.grafito, 66, 24, -10, 'x'); K.bloque(mk, 8, 8, 8, M.rojo, 66, 38, -10); K.caja(mk, 74, 1.5, 40, M.alu, 0, 45, 0);
      const ro = [1, -1].map((s) => { const g = K.grupo(G, 0, Y, s * 14.6); K.cil(g, rr, 74, marcas, 0, 0, 0, 'x'); for (let i = 0; i < 4; i++) K.cil(g, 1.2, 74.6, M.aceroOsc, 0, 9 * Math.cos(i * PI / 2), 9 * Math.sin(i * PI / 2), 'x'); return pieza('rodillos', g); });
      const mb = K.mat({ color: '#b9772c', roughness: 0.6, side: T.DoubleSide, map: K.tex(256, 256, (g, w) => { K.fondo(g, w, w, '#fff'); K.motas(g, w, w, 900, 0.35, '#d8d8d8', '#999', 14); }, [2, 1]) }), banda = pieza('mezcla', K.cil(G, rr + 0.75, 52, mb, 0, Y, 14.6, 'x', rr + 0.75, 56, true));
      const rod = pieza('mezcla', K.pon(G, K.geoSup((u, v) => { const a = v * TAU, x = (u - 0.5) * 50, r = (3.9 + 0.8 * Math.sin(u * 21) * Math.sin(a * 2 + u * 9) + 0.5 * Math.sin(u * 47 + a * 3)) * Math.sqrt(Math.max(0.02, 1 - (2 * u - 1) ** 8)); return [x, r * Math.cos(a), r * Math.sin(a)]; }, 70, 26), mb, 0, Y + 9.6, 0));
      const N = 260, pol = K.nube(G, N, new T.IcosahedronGeometry(1, 1), M.polvo), az1 = Array.from({ length: N }, () => [az() * 40 - 20, az(), az() * 5 - 2.5, 0.28 + az() * 0.4]); let tinte = -1;
      /* ingredientes a escala de volumen */
      const q = F.mezcla(P).partes, ing = [['caucho', '#bd7c30', 'caucho'], ['negro', '#16171a', 'cargas'], ['caolin', '#ece9df', 'cargas'], ['zno', '#f7f8f8', 'activadores'], ['estearico', '#f3ecd2', 'activadores'], ['azufre', '#f2c318', 'azufre'], ['acelerante', '#d9cf9c', 'acelerantes']], mesa = K.grupo(G, 0, 0, 58); K.bloque(mesa, 112, 3, 24, M.blanco, 0, 17, 0, 1); for (const x of [-50, 50]) K.bloque(mesa, 4, 16, 20, M.grafito, x, 8, 0, 1); const nom = { caucho: 'Caucho base', negro: 'Negro de humo', caolin: 'Caolín', zno: 'Óxido de zinc', estearico: 'Ácido esteárico', azufre: 'Azufre', acelerante: 'Acelerante' };
      ing.forEach(([k, c, id], i) => { const r = 1.75 * Math.cbrt(q[k] / F.RHO[k]), g = pieza(id, K.grupo(mesa, [-42, -21, -5, 9, 21, 33, 45][i], 18.6, 0)); if (k === 'caucho') K.bloque(g, r * 1.9, r * 1.25, r * 1.5, M.crudo, 0, r * 0.65, 0, 1); else { const rb = Math.max(r * 1.15, 2.6); K.revol(g, [[0, 0], [rb * 0.55, 0], [rb, rb * 0.62], [rb * 0.94, rb * 0.62], [rb * 0.5, 0.25], [0, 0.25]], M.alu, null, 0, TAU, 36); const h = K.pon(g, new T.ConeGeometry(Math.max(r * 1.05, 0.5), Math.max(r * 0.9, 0.5), 30), K.mat({ color: c, roughness: 1 }), 0, r > 2 ? rb * 0.62 : 0.6, 0); h.castShadow = false; } etiq(nom[k] + ' · ' + q[k].toLocaleString('es-CO'), id, () => g.getWorldPosition(V()).add(V(0, 2, 0))); });
      etiq('Rodillos en sentidos opuestos', 'rodillos', V(-30, Y + 12, 20)); etiq('Banda de mezcla', 'mezcla', V(14, Y + 2, 29.5), () => banda.visible); etiq('Caucho entre los rodillos', 'mezcla', V(12, Y + 13, 2), () => !banda.visible);
      const c0 = new T.Color('#bd7c30'), c1 = new T.Color('#1d1e20'), fases = [['#ece9df', 0.2, 0.45], ['#131416', 0.36, 0.7], ['#f2c318', 0.78, 0.93]];
      return (p, t) => {
        const a = t * 1.3; ro[0].rotation.x = a; ro[1].rotation.x = -a * 1.2; banda.rotation.set(a, 0, -PI / 2); banda.rotation.order = 'XYZ'; rod.rotation.x = -t * 2.1; mb.color.lerpColors(c0, c1, st(p, 0.36, 0.72)); const g = st(p, 0.02, 0.16); banda.visible = g > 0.05; rod.scale.set(1, lerp(1.7, 1, g), lerp(1.5, 1, g));
        const f = fases.findIndex((x) => p > x[1] && p < x[2]); if (f >= 0 && f !== tinte) { tinte = f; for (let i = 0; i < N; i++) pol.tinte(i, f === 1 && i % 4 === 0 ? '#ece9df' : fases[f][0]); }
        for (let i = 0; i < N; i++) { const z = az1[i], k = (t * 0.75 + z[1]) % 1; pol.pon(i, z[0], 118 - 34 * (k * 0.4 + k * k * 0.6), z[2] * (1.6 - k), f < 0 ? 0 : z[3]); }
      };
    },
  };

  /* ═════════ 5. extrusora y corte de pellets ═════════ (cm) */
  ESC.extrusion = {
    S: 56, caja: [52, 30], cam: [0.3, 1.2], foco: [22, 51, 0], piso: 0, rehacer: ['dado', 'sobra'], sombra: 1.9,
    armar({ G, P, M, pieza, etiq }) {
      const Y = 60, g = K.grupo(G, 0, Y, 0), cu = K.grupo(g, -45, 0, 0); cu.rotation.z = -PI / 2;                   // Y local → X
      const ba = pieza('cilindro', K.revol(cu, [[5.1, 0], [8.2, 0], [8.2, 66], [5.1, 66]], M.cuerpo, M.corteAcero, 0.06 * PI, PI * 1.4)); const cab = pieza('dado', K.revol(cu, [[5.1, 66], [9.4, 66], [9.4, 72], [4.2, 78], [P.dado / 20, 78], [P.dado / 20, 74], [5.1, 69]], M.aceroOsc, M.corteAcero, 0.06 * PI, PI * 1.4)); for (let i = 0; i < 3; i++) { const b = K.revol(cu, [[8.3, 10 + i * 18], [9.2, 10 + i * 18], [9.2, 20 + i * 18], [8.3, 20 + i * 18]], M.rojo, M.rojo, 0.06 * PI, PI * 1.4); pieza('resistencias', b); }
      const hu = pieza('husillo', K.grupo(g)), vuel = 9.5, sec = [[2.4, -0.45], [4.95, -0.3], [4.95, 0.3], [2.4, 0.45], [2.4, -0.45]]; K.cil(hu, 2.5, 78, M.acero, -15, 0, 0, 'x'); K.pon(hu, K.geoSup((u, v) => { const a = u * vuel * TAU, i = Math.min(3, Math.floor(v * 4)), k = v * 4 - i, r = lerp(sec[i][0], sec[i + 1][0], k), x = lerp(sec[i][1], sec[i + 1][1], k); return [-44 + u * 64 + x, r * Math.cos(a), r * Math.sin(a)]; }, 420, 4), K.mat({ color: '#b3bbc1', metalness: 0.9, roughness: 0.3, side: T.DoubleSide })); pieza('mezcla', K.cil(g, 4.55, 64, M.caucho, -12, 0, 0, 'x'));
      K.bloque(g, 22, 26, 24, M.grafito, -66, -2, 0, 2); K.cil(g, 8, 18, M.cuerpo, -84, 0, 0, 'x'); K.bloque(G, 60, 44, 20, M.cuerpo, -34, 25, -2, 3); const tol = K.grupo(g, -38, 8, 0); K.revol(tol, [[4.4, 0], [5, 0], [11, 14], [10.4, 14]], M.alu, M.alu, 0, TAU, 4).rotation.y = PI / 4; pieza('tolva', tol);
      const tira = K.caja(g, 7, 22, 1.6, M.caucho, -38, 21, 0); pieza('mezcla', tira);
      const rd = P.dado / 20, pe = F.pellet(F.mezcla(P).rho, P.dado, P.sobra), L = pe.largo / 10, x0 = 33, N = 12, pel = K.nube(G, N, new T.CylinderGeometry(rd, rd, L, 24), M.caucho), cordon = pieza('mezcla', K.cil(g, rd, 1, M.caucho, x0, 0, 0, 'x', rd, 24)); pieza('pellet', pel);
      const cuch = pieza('cuchilla', K.grupo(g, x0 + 0.5, 7, 0)); K.cil(cuch, 1.8, 4, M.rojo, 1.4, 0, 0, 'x'); for (const s of [1, -1]) K.caja(cuch, 0.35, 8.8, 2.6, M.acero, 0, s * 5, 0); K.cil(g, 2.6, 9, M.grafito, x0 + 7.5, 7, 0, 'x'); K.bloque(g, 5, 5, 8, M.grafito, x0 + 10, 7, -7);
      const yb = 36, be = K.grupo(G, 62, yb, 0), tb = K.tex(64, 64, (c, w) => { K.fondo(c, w, w, '#4a5057'); c.fillStyle = '#3d4248'; c.fillRect(0, 0, 8, w); }, [12, 1]); K.bloque(be, 60, 1.2, 17, K.mat({ map: tb, roughness: 0.9 }), 0, 0, 0, 0.4); for (const x of [-29, 29]) K.cil(be, 2.4, 17, M.acero, x, -2.2, 0, 'z'); K.bloque(be, 56, 3, 14, M.cuerpo, 0, -3.4, 0, 1); for (const x of [-24, 24]) K.cil(be, 1.4, 32, M.aceroOsc, x, -20, 0); for (const z of [1]) { K.cil(be, 0.8, 46, M.azul, 6, 13, -6, 'x'); } const agua = K.nube(G, 70, K.ESF, M.agua), ag = Array.from({ length: 70 }, () => [az() * 44 - 16, az(), az() * 10 - 5]); pieza('enfriado', agua);
      etiq('Cilindro calefactado', 'cilindro', V(-30, Y + 8.5, 3)); etiq('Husillo', 'husillo', V(-5, Y + 2, 5)); etiq('Dado: orificio de ' + P.dado + ' mm', 'dado', V(x0 - 2, Y - 4, 5)); etiq('Cuchilla giratoria', 'cuchilla', V(x0 + 1, Y + 12, 0)); etiq('Pellet: media bola', 'pellet', V(56, yb + 2, 2)); etiq('Enfriado con agua', 'enfriado', V(70, yb + 12, -5));
      const q = new T.Quaternion().setFromEuler(new T.Euler(0, 0, PI / 2)), q2 = new T.Quaternion();
      return (p, t) => {
        const per = 0.9, f = t / per, frac = f % 1; hu.rotation.x = -t * 2.4; cuch.rotation.x = f * PI; cordon.scale.y = Math.max(0.05, frac * L); cordon.position.x = x0 + frac * L / 2; tb.offset.x = -t * 0.28; tira.position.y = 21 - (t * 3 % 1) * 0.6;
        for (let i = 0; i < N; i++) { const k = Math.floor(f) - i, e = (frac + i) * per; if (k < 0 && t > 0) { pel.pon(i, 0, 0, 0, 0); continue; } const h = Y - yb - 0.6 - rd, tc = Math.sqrt(2 * h / 330), y = e < tc ? Y - 165 * e * e : yb + 0.6 + rd, x = x0 + L / 2 + (e < tc ? 2.5 * e : 2.5 * tc + (e - tc) * 5.6); q2.setFromAxisAngle(V(0, 0, 1), PI / 2 + Math.min(e, tc) * 0.5 * (i ? 0 : 1)); pel.pon(i, x, y, (k * 37 % 7) * 0.5 - 1.5, x > 90 ? 0 : 1, e < tc ? q2 : q); }
        for (let i = 0; i < 70; i++) { const k = (t * 1.6 + ag[i][1]) % 1; agua.pon(i, 62 + ag[i][0], yb + 12.6 - 11.5 * k, -6 + (ag[i][2] + 6) * k * 0.9, [0.14, 0.4, 0.14]); }
      };
    },
  };

  /* ───────── molde partido por el plano z = 0: cara cortada, cara de unión con huecos y cavidades ───────── */
  function moldeInf(g, xs, W, H, D, M, sub = 1) {
    const q = K.grupo(g), s = new T.Shape(); s.moveTo(-W, -H); s.lineTo(W, -H); s.lineTo(W, 0); for (const x of [...xs].reverse()) { s.lineTo(x + R, 0); s.absarc(x, 0, R, 0, -PI, true); } s.lineTo(-W, 0); s.closePath();
    const geo = new T.ShapeGeometry(s, 32), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 14, uv.getY(i) / 14); K.pon(q, geo, M.corteAcero, 0, 0, 0).castShadow = false;
    const u = new T.Shape(); u.moveTo(-W, 0); for (const x of xs) { u.lineTo(x - R, 0); u.absarc(x, 0, R, PI, 0, true); } u.lineTo(W, 0); u.lineTo(W, D); u.lineTo(-W, D); u.closePath(); const ca = K.pon(q, new T.ShapeGeometry(u, 32), M.interior); ca.rotation.x = -PI / 2;
    for (const x of xs) K.pon(q, new T.SphereGeometry(R, 40, 24, PI, PI, PI / 2, PI / 2), M.interior, x, 0, 0);
    for (const x of [-W, W]) { const l = K.pon(q, new T.PlaneGeometry(D, H), M.interior, x, -H / 2, -D / 2); l.rotation.y = PI / 2; } K.pon(q, new T.PlaneGeometry(2 * W, H), M.interior, 0, -H / 2, -D); q.scale.y = sub; return q;
  }
  const placa = (g, W, h, D, y, M, canales) => { const q = K.grupo(g, 0, y, 0); K.caja(q, 2 * W, h, D, M.grafito, 0, 0, -D / 2 - 0.02); const c = []; if (canales) for (let i = 0; i < 6; i++) { const x = -W + (i + 0.5) * W / 3; K.cil(q, 3.4, 0.5, M.aceroOsc, x, 0, 0.1, 'z'); c.push(K.cil(q, 2.5, 0.6, new T.MeshBasicMaterial({ color: '#5a2016' }), x, 0, 0.25, 'z')); } q.canales = c; return q; };
  const caliente = (pls, k) => pls.forEach((p) => p.canales.forEach((c) => c.material.color.setRGB(0.12 + 0.95 * k, 0.03 + 0.2 * k * k, 0.02)));

  /* ═════════ 6. primer moldeo ═════════ (mm, corte por el centro de las cavidades) */
  function perfilFlujo(V0, d) {                                                        // del pellet cilíndrico al casco, a volumen constante
    const yf = F.nivel(V0, d), n = 20, fuera = arco(R, -PI / 2, Math.asin(clamp(yf / R, -1, 1)), n), toca = d - Ri < yf, den = toca ? arco(Ri, Math.asin(clamp((yf - d) / Ri, -1, 1)), -PI / 2, n, d) : Array.from({ length: n + 1 }, (_, i) => [fuera[n][0] * (1 - i / n), yf]);
    const casq = [...fuera, ...den], k = st(d, 10, 27); if (k <= 0) return casq; const rc = 10, yb = -Math.sqrt(R * R - rc * rc) + 0.2, h = V0 / (PI * rc * rc), top = Math.min(yb + h, d - Ri + 0.02), ra = Math.sqrt(V0 / (PI * Math.max(6, top - yb))), rk = Math.min(ra, R * 0.97);
    const cil = [...Array.from({ length: n + 1 }, (_, i) => i < 8 ? [rk * i / 8 * 0.95, yb - (i ? 0 : 0)] : [rk, lerp(yb, top, (i - 8) / (n - 8))]), ...Array.from({ length: n + 1 }, (_, i) => [rk * (1 - i / n), top])]; return casq.map((c, i) => [lerp(c[0], cil[i][0], k), lerp(c[1], cil[i][1], k)]);
  }
  ESC.prensa1 = {
    S: 72, caja: [88, 62], cam: [0.2, 1.34], foco: [0, 3, -10], piso: -78, sombra: 1.8,
    armar({ G, P, M, pieza, etiq }) {
      const xs = [-52, 0, 52], W = 84, D = 56, V0 = F.volPared * 500 * (1 + P.sobra / 100); pieza('molde-cavidad', moldeInf(G, xs, W, 40, D, M)); const p1 = pieza('placas', placa(G, W, 18, D, -49.2, M, true)); K.bloque(G, 190, 18, 74, M.cuerpo, 0, -68, -26, 4);
      const sup = K.grupo(G); pieza('molde-macho', K.caja(sup, 2 * W, 20, D, M.acero, 0, 10.4, -D / 2)); const cs = K.caja(sup, 2 * W, 20, 0.3, M.corteAcero, 0, 10.4, 0.05); cs.castShadow = false; for (let i = 0, u = cs.geometry.attributes.uv; i < u.count; i++) u.setXY(i, u.getX(i) * 12, u.getY(i) * 1.45); const p2 = pieza('placas', placa(sup, W, 18, D, 29.6, M, true)); K.cil(sup, 22, 60, M.acero, 0, 68, -D / 2); pieza('ariete', K.cil(sup, 34, 8, M.rojo, 0, 42.6, -D / 2));
      for (const x of xs) pieza('molde-macho', K.revol(K.grupo(sup, x, 0, 0), [...arco(Ri, -PI / 2, 0, 20), [Ri, 0.5], [0, 0.5]], M.acero, M.corteAcero, ...CORTE)); for (const x of [-3, 3]) { const q = K.grupo(G, x, -R + 0.2, 0); pieza('pasador', K.cil(q, 1.6, 9, M.laton, 0, -4, -0.2)); }
      const cur = K.mat({ color: '#d98a2b', roughness: 0.85, side: T.DoubleSide }), masas = xs.map((x) => pieza('mezcla', K.revol(K.grupo(G, x, 0, 0), perfilFlujo(V0, 30), M.caucho, cur, ...CORTE))), reb = xs.map((x) => { const q = pieza('rebaba', K.revol(K.grupo(G, x, 0, 0), [[R, -0.02], [R + 4, -0.02], [R + 4, 0.36], [R, 0.36]], M.caucho, cur, ...CORTE)); return q; });
      const c0 = new T.Color('#e0912e'), c1 = new T.Color('#54575d'), fl = [-1, 1].map((s) => K.flecha(G, '#c8102e', 1.5));
      etiq('Macho: forma el hueco', 'molde-macho', () => V(52, sup.position.y - 6, 0)); etiq('Cavidad: forma el exterior', 'molde-cavidad', V(-66, -16, 0)); etiq('Pasador: deja el hoyuelo', 'pasador', V(3, -R - 3, 0)); etiq('Placas a ' + P.Tm + ' °C', 'placas', V(70, -49, 0)); etiq('Ariete hidráulico', 'ariete', () => V(20, sup.position.y + 43, 0)); etiq('Rebaba', 'rebaba', V(-52 - R - 3, 0.3, 0), () => reb[0].visible); etiq('Mezcla de caucho', 'mezcla', () => V(-44, masas[0].position.y - 15.8, masas[0].position.z));
      return (p) => {
        const c = st(p, 0.1, 0.3), ab = st(p, 0.88, 1), d = lerp(46, 0, c) + 46 * ab; sup.position.y = d; const a = F.curaCaucho(P.Tm, P.min * tramo(p, 0.3, 0.88)); cur.color.lerpColors(c0, c1, clamp(a)); const entra = 70 * (1 - st(p, 0, 0.07)), cae = 18 * (1 - st(p, 0.06, 0.1)), saca = 13 * st(p, 0.93, 1);   // el pellet pasa entre las dos mitades abiertas y cae en su cavidad
        masas.forEach((m, i) => { m.perfil(p > 0.88 ? perfilCasco() : perfilFlujo(V0, d)); m.position.set(m.position.x, cae + saca, entra); reb[i].visible = d < 0.9 || ab > 0; reb[i].position.y = saca; }); caliente([p1, p2], 0.75 + 0.25 * Math.sin(p * 40)); const k = p > 0.3 && p < 0.88 ? 24 : 0; fl.forEach((f, i) => f.pon(V(i ? 40 : -40, d + 66, 4), V(0, -1, 0), k));
      };
    },
  };

  /* ═════════ 7. azufre: el puente, átomo por átomo ═════════ (Å) */
  ESC.azufre = {
    S: 11, caja: [11.6, 7.6], cam: [0.25, 1.3], foco: [0, 0, 0], micro: true, giro: 0.06, rehacer: ['puente'],
    armar({ G, P, pieza, etiq }) {
      const x = { mono: 1, di: 2, poli: 4 }[P.puente], DC = { 1: 2.79, 2: 3.95, 4: 5.8 }[x], ca = MOL.poliisopreno(5, 'cis'), cand = ca.a.map((a, i) => [i, a]).filter(([i, a]) => a.e === 'C' && a.u > 0 && a.u < 4 && MOL.vecinos({ b: ca.b }, i).filter((v) => ca.a[v[0]].e === 'H').length === 2).sort((a, b) => a[1].p1[1] - b[1].p1[1])[0][0];
      const X0 = ca.a[cand].p1[0], Z0 = ca.a[cand].p1[2], Y = DC / 2 - ca.a[cand].p1[1], mol = { a: [], b: [] }, off = ca.a.length; for (const s of [1, -1]) ca.a.forEach((a) => mol.a.push({ e: a.e, col: s < 0 && a.e === 'C' ? '#8a5526' : undefined, p: [a.p1[0] - X0, s * (a.p1[1] + Y), s * (a.p1[2] - Z0)], padre: a.padre == null ? null : a.padre + (s > 0 ? 0 : off) })); for (const k of [0, off]) ca.b.forEach((b) => mol.b.push([b[0] + k, b[1] + k, b[2]]));
      const A = cand, B = cand + off, s0 = mol.a.length, s8 = MOL.s8(); s8.a.forEach((a) => mol.a.push({ e: 'S', p: a.p })); const bS = mol.b.length; s8.b.forEach((b) => mol.b.push([b[0] + s0, b[1] + s0, 1])); const bA = mol.b.push([A, s0, 0]) - 1, bB = mol.b.push([B, s0 + x - 1, 0]) - 1, fin = MOL.puente(mol.a[A].p, mol.a[B].p, x).map((v) => V(...v));
      /* cada carbono cede el H que apunta al puente */
      const quita = [A, B].map((c) => mol.a.map((a, i) => i).filter((i) => mol.a[i].padre === c).sort((a, b) => MOL.dist(mol.a[a].p, fin[0].toArray()) - MOL.dist(mol.a[b].p, fin[0].toArray()))[0]);
      const q = K.modelo(G, mol), ini = mol.a.map((a) => V(...a.p)), eje = V(0.3, 1, 0.2).normalize(), v = V(); pieza('puentes', q);
      const anillo = (i, t) => v.copy(ini[s0 + i]).applyAxisAngle(V(1, 0, 0), 0.9).applyAxisAngle(eje, t * 0.5), abierta = (i) => { const a = lerp(-2.0, 2.0, i / 7); return V(3.6 * Math.cos(a) - 1.4, 3.9 * Math.sin(a) * 0.9, 2.6 + (i % 2 ? 0.5 : -0.5)); };
      etiq('Cadena de caucho A', 'caucho', () => q.pos[0]); etiq('Cadena de caucho B', 'caucho', () => q.pos[off + 4]); etiq('Corona de azufre S₈', 'azufre', () => q.pos[s0 + 4], () => q.fase < 0.5); etiq({ 1: 'Puente de 1 azufre', 2: 'Puente de 2 azufres', 4: 'Puente de 4 azufres' }[x], 'puentes', () => q.pos[s0], () => q.fase > 0.8);
      return (p, t) => {
        const ll = st(p, 0, 0.28), ab = st(p, 0.28, 0.5), un = st(p, 0.5, 0.78), idos = st(p, 0.55, 0.85); q.fase = p; const tr = 0.1 * (1 - un) + 0.035;
        mol.a.forEach((a, i) => { if (i < s0) q.pos[i].copy(ini[i]).add(v.set(Math.sin(t * 5 + i), Math.sin(t * 4.3 + i * 2), Math.sin(t * 4.7 + i * 3)).multiplyScalar(tr * 0.5)); });
        for (let i = 0; i < 8; i++) { const c = anillo(i, t).clone().add(V(lerp(13, 1.5, ll), lerp(5, 0.4, ll), lerp(3, 4.2, ll))), d = abierta(i); c.lerp(d, ab); if (i < x) c.lerp(fin[i], un); else c.add(V(9, 4.5, 4).multiplyScalar(idos)); q.pos[s0 + i].copy(c); q.esc[s0 + i] = i < x ? 1 : 1 - tramo(idos, 0.75, 1); }
        q.ord[bS + 7] = 1 - ab; if (x < 8) q.ord[bS + x - 1] = 1 - tramo(un, 0, 0.4); for (let i = 0; i < 8; i++) if (i !== 7 && i !== x - 1) q.ord[bS + i] = 1; q.ord[bA] = q.ord[bB] = tramo(un, 0.75, 1); quita.forEach((h, i) => { q.esc[h] = 1 - tramo(un, 0.1, 0.8); q.pos[h].add(v.set(1, i ? -0.4 : 0.4, 2.2).multiplyScalar(un * 1.4)); }); q.refresca();
      };
    },
  };

  /* ═════════ 8. la red: estirar y volver ═════════ */
  ESC.red = {
    S: 13, caja: [19, 8.6], cam: [0.18, 1.32], foco: [0, 0, 0], micro: true, giro: 0.02, rehacer: ['unidades'],
    armar({ G, P, M, E, pieza, etiq }) {
      const nc = 15, L = 44, C = K.cadenas(nc, L, 0.64, [7, 5, 4.4]), col = ['#3d4249', '#6a4a2c', '#59616b', '#85603a', '#4d4038', '#727a83'], cu = pieza('caucho', K.nube(G, nc * L, K.ESF, M.atomo)); C.forEach((c, i) => c.forEach((_, j) => cu.tinte(i * L + j, col[i % 6]))); const com = C.map((c) => c.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / L));
      const cand = []; for (let a = 0; a < nc; a++) for (let b = a + 1; b < nc; b++) for (let i = 1; i < L; i += 2) for (let j = 1; j < L; j += 2) if (C[a][i].distanceTo(C[b][j]) < 1.35) cand.push([a, i, b, j]); cand.sort(() => az() - 0.5); const usa = new Set(), X = []; for (const c of cand) { const k1 = c[0] + ',' + Math.round(c[1] / 3), k2 = c[2] + ',' + Math.round(c[3] / 3); if (usa.has(k1) || usa.has(k2)) continue; usa.add(k1); usa.add(k2); X.push(c); if (X.length >= clamp(Math.round(5200 / P.unidades), 14, 90)) break; }
      const su = pieza('puentes', K.nube(G, X.length * 3, K.ESF, M.atomo, '#f7c600')), mor = [-1, 1].map((s) => { const g = K.grupo(G); K.bloque(g, 0.7, 10.4, 9.4, K.fis({ color: '#dfe5e8', roughness: 0.2, transparent: true, opacity: 0.4, depthWrite: false }), 0, 0, 0, 0.3); return g; }), fl = [-1, 1].map(() => K.flecha(G, '#c8102e', 0.3)), P2 = V(), Q2 = V(), pos = (c, i, l, loc, o) => { const a = 1 / Math.sqrt(l), b = 1 / Math.sqrt(loc), m = com[c], p = C[c][i]; return o.set(m.x * l + (p.x - m.x) * loc, m.y * a + (p.y - m.y) * b, m.z * a + (p.z - m.z) * b); }; let est = 1;
      etiq('Cadenas enredadas', 'caucho', () => pos(2, 20, est, est, V())); if (X.length) etiq('Puentes de azufre', 'puentes', () => pos(X[0][0], X[0][1], est, est, V()), () => P.vulca && E2 > 0.2); etiq('Fuerza', null, () => V(7.4 * est + 1.6, 0, 0), () => est > 1.15, 1); let E2 = 0;
      return (p, t) => {
        const f = st(p, 0, 0.38), sube = st(p, 0.44, 0.66), baja = st(p, 0.74, 0.9); E2 = f; const l = 1 + (P.estira - 1) * (sube - (P.vulca ? baja : baja * 0.25)); est = l; const loc = P.vulca ? l : 1 + (l - 1) * 0.15 * (1 - st(p, 0.6, 0.8)), w = 0.07;
        for (let c = 0; c < nc; c++) for (let i = 0; i < L; i++) { pos(c, i, l, loc, P2); cu.pon(c * L + i, P2.x + w * Math.sin(t * 3 + i + c), P2.y + w * Math.sin(t * 2.6 + i * 1.7 + c * 2), P2.z + w * Math.sin(t * 3.3 + i * 2.1 + c), 0.43); }
        X.forEach((x, k) => { const v = P.vulca ? tramo(f * X.length, k, k + 1.5) : 0; pos(x[0], x[1], l, loc, P2); pos(x[2], x[3], l, loc, Q2); for (let j = 0; j < 3; j++) { const u = (j + 1) / 4; su.pon(k * 3 + j, lerp(P2.x, Q2.x, u), lerp(P2.y, Q2.y, u), lerp(P2.z, Q2.z, u), v * 0.42); } }); E.caja = [7.4 * l + 3.4, 8.2];
        mor.forEach((m, i) => { m.position.x = (i ? 1 : -1) * (7.4 * l + 0.6); m.scale.set(1, 1 / Math.sqrt(l) * 0.98, 1 / Math.sqrt(l) * 0.98); }); const fu = P.vulca ? F.tension(P.unidades, l) * 1.9 : sube > 0 && sube < 1 ? 0.9 : 0; fl.forEach((a, i) => a.pon(V((i ? 1 : -1) * (7.4 * l + 1.1), 0, 0), V(i ? 1 : -1, 0, 0), l > 1.03 ? Math.min(6, 2.4 + fu) : 0));
      };
    },
  };

  /* ═════════ 9. quitar la rebaba y raspar el borde ═════════ (mm) */
  ESC.raspado = {
    S: 46, caja: [56, 42], cam: [0.5, 1.12], foco: [6, 8, 0], piso: -50,
    armar({ G, M, pieza, etiq }) {
      const gi = K.grupo(G), ca = pieza('casco', casco(gi)); K.revol(gi, [[0, -24], [23, -24], [23, -5], [20.4, -5], [20.4, -1], ...arco(20.4, -0.25, -PI / 2, 14)].slice(0, 4).concat([[19.6, -7], [0, -21]]), M.acero, null); pieza('plato', K.cil(gi, 9, 18, M.aceroOsc, 0, -33, 0)); K.bloque(G, 64, 12, 64, M.cuerpo, 0, -45, 0, 4); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; K.bloque(gi, 5, 14, 7, M.rojo, 23.5 * Math.cos(a), -13, 23.5 * Math.sin(a), 1).rotation.y = -a; }
      const ruido = Array.from({ length: 97 }, (_, i) => 3.2 + 1.1 * Math.sin(i * 0.9) * Math.sin(i * 2.3) + az() * 0.9); ruido[96] = ruido[0]; const reb = pieza('rebaba', K.pon(G, K.geoSup((u, v) => { const a = u * TAU, k = Math.round(u * 96), r = R + 0.05 + (v < 0.5 ? v * 2 : 2 - 2 * v) * ruido[k]; return [r * Math.cos(a), v < 0.5 ? 0.35 : 0, r * Math.sin(a)]; }, 96, 2), M.caucho));
      const tr = pieza('troquel', K.grupo(G)); K.pon(tr, new T.CylinderGeometry(20.9, 20.35, 12, 64, 1, true), M.acero, 0, 6, 0); K.cil(tr, 24, 8, M.aceroOsc, 0, 16, 0); K.cil(tr, 8, 30, M.acero, 0, 35, 0);
      const mu = pieza('muela', K.grupo(G)); const ab = K.cil(mu, 24, 11, K.mat({ color: '#9a6a55', roughness: 1, bumpMap: K.TX.grano(), bumpScale: 0.6 }), 0, 0, 0, 'z', 24, 64); K.cil(mu, 7, 12.5, M.acero, 0, 0, 0, 'z'); K.cil(mu, 2.5, 40, M.aceroOsc, 0, 0, -18, 'z'); K.bloque(mu, 22, 22, 26, M.grafito, 0, 0, -42, 3); const marca = K.caja(mu, 3, 12, 11.2, M.grafito, 0, 12, 0);
      const bd = K.pon(G, new T.RingGeometry(Ri, R, 72, 1, 0, 0.01), M.raspado, 0, 0.06, 0); bd.rotation.x = -PI / 2; pieza('borde', bd); const N = 110, pol = K.nube(G, N, new T.IcosahedronGeometry(1, 0), M.polvo, '#2a2b2e'), dz = Array.from({ length: N }, () => [az(), az() - 0.5, az(), az()]); let ult = -1;
      etiq('Casco recién moldeado', 'casco', V(-13, -0.5, 13)); etiq('Plato giratorio', 'plato', V(-14, -15, 17)); etiq('Rebaba', 'rebaba', () => V(-R - 3, reb.position.y, 4), () => reb.visible); etiq('Troquel circular', 'troquel', () => tr.position.clone().add(V(22, 14, 0)), () => tr.position.y < 55); etiq('Muela abrasiva', 'muela', () => mu.position.clone().add(V(14, 12, 5)), () => mu.position.y < 60); etiq('Borde áspero para que agarre el adhesivo', 'borde', V(-17, 0, 6), () => ult > 0.3);
      return (p, t) => {
        const b = st(p, 0.04, 0.2) - st(p, 0.26, 0.4); tr.position.y = lerp(60, -2, b); tr.visible = p < 0.42; const c = tramo(p, 0.2, 0.36); reb.position.set(-c * 14, -c * c * 46, c * 10); reb.rotation.x = c * 0.7; reb.visible = c < 0.98; const e = st(p, 0.4, 0.5), s = st(p, 0.94, 1), tr2 = tramo(p, 0.5, 0.94); mu.position.set(17.7, lerp(70, 24, e) + s * 46, 0); mu.visible = p > 0.39; mu.rotation.z = -t * 9; gi.rotation.y = -tr2 * TAU * 1.02;
        const k = Math.round(tr2 * 72) / 72; if (k !== ult) { ult = k; bd.geometry.dispose(); bd.geometry = new T.RingGeometry(Ri, R, 72, 1, 0, Math.max(0.01, k * TAU)); } bd.visible = k > 0; const act = tr2 > 0 && tr2 < 1; for (let i = 0; i < N; i++) { const d = dz[i], f = (t * 1.5 + d[0]) % 1; pol.pon(i, 17.7 + f * (8 + 26 * d[2]), 0.5 + f * 9 * d[3] - f * f * 26, d[1] * 12 + d[1] * f * 16, act ? 0.22 + d[3] * 0.45 : 0); }
      };
    },
  };

  /* ═════════ 10. adhesivo y cierre ═════════ (mm) */
  ESC.union = {
    S: 78, caja: [92, 62], cam: [0.42, 1.02], foco: [0, 2, 0], piso: -38, sombra: 1.7,
    armar({ G, P, M, pieza, etiq }) {
      const xs = [-48, 0, 48], ban = [1, -1].map((s) => { const g = K.grupo(G), b = pieza('bandejas', K.grupo(g)); K.bloque(b, 156, 5, 50, s > 0 ? M.cuerpo : M.alu, 0, -8, s * 28, 2); for (const x of xs) K.toro(b, 19.2, 1.6, M.rojo, x, -6, s * 28); return g; }); K.cil(G, 2.6, 162, M.acero, 0, -4, 0, 'x'); K.bloque(G, 170, 8, 112, M.grafito, 0, -33, 0, 3); for (const x of [-70, 70]) K.cil(G, 4, 22, M.aceroOsc, x, -21, 28);
      const ad = []; [1, -1].forEach((s, b) => xs.forEach((x) => { const q = K.grupo(ban[b], x, 0, s * 28), c = casco(q, { hoyuelos: b ? 0 : F.BOLAS[P.bola].puntos.length }); pieza(b ? 'casco-liso' : 'casco-puntos', c); const r = K.pon(q, new T.RingGeometry(Ri, R, 64), M.raspado, 0, 0.05, 0); r.rotation.x = -PI / 2; const a = pieza('adhesivo', K.revol(q, [[Ri + 0.4, 0.12], [R - 0.4, 0.12], [R - 0.7, 1], [Ri + 0.7, 1]], M.adhesivo, null)); a.cuerpo.castShadow = false; ad.push([a, b, x]); }));
      const ro = pieza('rodillo', K.grupo(G)); K.cil(ro, 7, 46, M.adhesivo, 0, 7.6, 0, 'z'); K.cil(ro, 1.6, 66, M.acero, 0, 7.6, 0, 'z'); for (const z of [-32, 32]) K.bloque(ro, 4, 26, 3, M.grafito, 0, 18, z, 1); K.bloque(ro, 8, 5, 68, M.rojo, 0, 31, 0, 1.5);
      const N = 70, va = K.nube(G, N, K.ESF, M.vidrio), vz = Array.from({ length: N }, () => [xs[Math.floor(az() * 3)] + (az() - 0.5) * 36, az() < 0.5 ? 28 : -28, az(), az()]);
      etiq('Cascos lisos', 'casco-liso', () => ban[1].localToWorld(V(-48, -12, -28)), () => abre < 0.5); etiq('Cascos con hoyuelos', 'casco-puntos', V(48, -12, 46)); etiq('Bandeja', 'bandejas', V(-74, -8, 50)); etiq('Rodillo con solución de caucho', 'rodillo', () => ro.position.clone().add(V(0, 14, 20)), () => ro.visible); etiq('Adhesivo', 'adhesivo', V(-62, 0.5, 30), () => capa > 0.4 && abre < 0.7); etiq('El disolvente se evapora', 'adhesivo', V(6, 22, 28), () => seca); let abre = 0, capa = 0, seca = false;
      return (p, t) => {
        const tot = 0.62, u = tramo(p, 0, tot) * 3, n = Math.min(2, Math.floor(u)), f = u - n, pasa = tramo(f, 0, 0.5); seca = p < tot + 0.06 && f > 0.5; capa = n + pasa; ro.visible = p < tot; const fila = pasa < 0.5 ? 0 : 1, av = (pasa * 2) % 1; ro.position.set(lerp(-82, 82, pasa >= 1 ? 1 : av), pasa >= 1 ? 8 : 0, fila ? -28 : 28);
        for (const [a, b, x] of ad) { const hecho = n + (pasa >= 1 ? 1 : b < fila || (b === fila && ro.position.x > x) ? 1 : 0); const h = p >= tot ? 3 : hecho; a.visible = h > 0; a.scale.y = Math.max(0.01, h * 0.27); }
        abre = st(p, 0.7, 0.9); ban[1].rotation.x = abre * PI * 0.9985; const s = st(p, 0.93, 1); ban[1].position.y = 0.1; for (let i = 0; i < N; i++) { const z = vz[i], k = (t * 0.45 + z[2]) % 1; va.pon(i, z[0] + Math.sin(k * 6 + i) * 2, 2 + k * 34, z[1] + Math.cos(k * 5 + i) * 3, seca ? (0.6 + z[3] * 1.3) * Math.sin(k * PI) : 0); } return s;
      };
    },
  };

  /* ═════════ 11. segundo moldeo con el aire encerrado ═════════ (mm) */
  ESC.prensa2 = {
    S: 44, caja: [54, 40], cam: [0.2, 1.36], foco: [0, 1, -6], piso: -60, sombra: 1.8,
    armar({ G, P, M, pieza, etiq }) {
      const W = 42, D = 40; pieza('molde-esfera', moldeInf(G, [0], W, 27, D, M)); const p1 = pieza('placas', placa(G, W, 13, D, -33.6, M, true)); K.bloque(G, 106, 18, 60, M.cuerpo, 0, -50, -20, 3); const sup = K.grupo(G); pieza('molde-esfera', moldeInf(sup, [0], W, 27, D, M, -1)); const p2 = pieza('placas', placa(sup, W, 13, D, 33.6, M, true)); K.cil(sup, 13, 40, M.acero, 0, 60, -D / 2);
      const bo = K.grupo(G); pieza('casco-puntos', K.revol(bo, perfilCasco(), M.caucho, M.corteCaucho, ...CORTE)); const ar = K.grupo(bo); ar.rotation.z = PI; pieza('casco-liso', K.revol(ar, perfilCasco(), M.caucho, M.corteCaucho, ...CORTE)); const ju = K.mat({ color: '#e59a28', roughness: 0.7, side: T.DoubleSide }), cos = pieza('costura', K.revol(bo, [[Ri, -0.4], [R + 0.35, -0.4], [R + 0.35, 0.4], [Ri, 0.4]], ju, ju, ...CORTE));
      const ai = pieza('aire', gas(bo, 46, Ri - 1.2, 0.75)), fl = Array.from({ length: 8 }, () => K.flecha(bo, '#1f66d1', 0.42)), c0 = new T.Color('#e59a28'), c1 = new T.Color('#3a3c40');
      etiq('Molde esférico', 'molde-esfera', V(-34, -16, 0)); etiq('Aire encerrado', 'aire', V(5, 5, 0)); etiq('Costura que se vulcaniza', 'costura', () => bo.position.clone().add(V(17.8, 0, 0))); etiq('Placas a ' + P.Tm2 + ' °C', 'placas', V(30, -33, 0)); etiq('Casco con hoyuelos', 'casco-puntos', () => bo.position.clone().add(V(-12, -13, 0))); etiq('Casco liso', 'casco-liso', () => bo.position.clone().add(V(-12, 13, 0)));
      return (p, t, dt) => {
        const ab = 1 - st(p, 0.02, 0.15) + st(p, 0.88, 1), cal = st(p, 0.15, 0.3) * (1 - st(p, 0.88, 1)), Ta = lerp(23, P.Tm2, cal); sup.position.y = ab * 34; bo.position.y = 12 * st(p, 0.92, 1); ju.color.lerpColors(c0, c1, F.curaCaucho(P.Tm2, 15 * tramo(p, 0.15, 0.88))); ai.mueve(dt, 26 * Math.sqrt((Ta + 273) / 296), (v) => v.z < 0.5); caliente([p1, p2], 0.8 + 0.2 * Math.sin(t * 2)); const l = (F.presionAire(Ta) / 101.325 - 1) * 14 + 2.4; fl.forEach((f, i) => { const a = i * TAU / 8 + 0.39, d = V(Math.cos(a), Math.sin(a), 0); f.pon(d.clone().multiplyScalar(Ri - 1.2 - l).setZ(0.4), d, cal > 0.05 ? l : 0); });
      };
    },
  };

  /* ═════════ 12. acabado: pulir, lavar, secar y pintar ═════════ (mm, la cámara sigue la bola) */
  ESC.acabado = {
    S: 58, caja: [60, 44], cam: [0.35, 1.2], foco: [0, 15, 0], piso: -34, cx: 280, rehacer: ['bola'], sombra: 2,
    armar({ G, P, M, E, pieza, etiq }) {
      const b = F.BOLAS[P.bola], X = [0, 150, 300, 450, 560], cinta = K.tex(64, 64, (c, w) => { K.fondo(c, w, w, '#5b6269'); c.fillStyle = '#4a5057'; c.fillRect(0, 0, 10, w); }, [60, 1]); K.bloque(G, 820, 5, 60, K.mat({ map: cinta, roughness: 0.9 }), 260, -23, 0, 1); K.bloque(G, 820, 9, 52, M.cuerpo, 260, -30, 0, 2);
      const g1 = pieza('pulidora', K.grupo(G)), mr = K.mat({ color: '#b5623a', roughness: 1, bumpMap: K.TX.grano(), bumpScale: 0.5 }), ru = [0, 1].map((k) => { const w = K.grupo(g1), e = K.grupo(w); if (k) e.rotation.x = PI / 2; K.cil(e, 19, 15, mr, 0, 0, 0); K.cil(e, 6, 30, M.acero, 0, 14, 0); K.bloque(e, 5, 15.4, 5, M.grafito, 12, 0, 0); K.bloque(w, 30, 22, 24, M.grafito, 0, k ? 0 : 36, k ? -38 : 0, 4); w.e = e; return w; });
      const g2 = pieza('lavado', K.grupo(G, X[1], 0, 0)); K.caja(g2, 92, 54, 66, M.vidrio, 0, 6, 0); K.caja(g2, 90, 46, 64, M.agua, 0, 3, 0); for (const x of [-46, 46]) for (const z of [-33, 33]) K.bloque(g2, 3, 58, 3, M.acero, x, 7, z, 0.6); const bur = K.nube(g2, 50, K.ESF, M.vidrio), bz = Array.from({ length: 50 }, () => [az() * 80 - 40, az() * 56 - 28, az(), az()]);
      const g3 = pieza('secado', K.grupo(G, X[2], 0, 0)); K.revol(K.grupo(g3, 0, 48, 0), [[9, 0], [22, -14], [23.5, -14], [10, 1.5]], M.alu, null); K.cil(g3, 10, 26, M.cuerpo, 0, 62, 0); K.cil(g3, 10.4, 5, M.rojo, 0, 60, 0); const ai = K.nube(g3, 40, K.ESF, M.vidrio), vz = Array.from({ length: 40 }, () => [az() * TAU, az(), az()]);
      const g4 = pieza('marcado', K.grupo(G, X[3], 0, 0)), br = K.grupo(g4); K.bloque(br, 26, 12, 16, M.grafito, 0, 24, 0, 3); b.puntos.forEach((c, i) => { const x = (i - (b.puntos.length - 1) / 2) * 5.8; K.cil(br, 1.7, 13, M.acero, x, 12.5, 0, 'y', 2.4); K.cil(br, 1.6, 2, K.mat({ color: c, roughness: 0.5 }), x, 5.6, 0); }); K.bloque(g4, 10, 74, 10, M.cuerpo, 0, 16, -38, 2); K.bloque(g4, 10, 8, 40, M.cuerpo, 0, 52, -20, 2); K.cil(g4, 3, 26, M.acero, 0, 40, 0);
      const bo = pieza('bola', K.grupo(G)), cue = K.grupo(bo), ma = b.cuerpo ? K.mat({ color: b.cuerpo, roughness: 0.85 }) : M.caucho.clone(); K.esf(cue, R, ma, 0, 0, 0, 56); const cos = pieza('costura', K.toro(cue, R - 0.05, 0.55, ma, 0, 0, 0)), hoy = puntos(cue, R + 0.04, b.puntos.map(() => '#070708')), pin = puntos(cue, R + 0.07, b.puntos); bo.scale.setScalar(b.d);
      etiq('Ruedas de pulido', 'pulidora', () => ru[0].localToWorld(V(17, 0, 8))); etiq('Baño de lavado', 'lavado', V(X[1] + 30, 12, 33)); etiq('Aire tibio', 'secado', V(X[2] + 18, 38, 8)); etiq('Punzones con pintura', 'marcado', () => V(X[3] + 6, br.position.y + 12, 4)); etiq('Costura que desaparece', 'costura', () => bo.position.clone().add(V(-18, 0, 8)), () => cos.visible); etiq('Hoyuelos: ' + b.puntos.length, 'puntos', () => bo.position.clone().add(V(0, 20, 0)), () => bo.position.x > 400);
      E.sigue = () => V(bo.position.x, 0, 0); const vi = [0, 0.24, 0.34, 0.5, 0.6, 0.7, 0.78, 0.92, 1]; const px = (p) => { const s = [0, 0, X[1], X[1], X[2], X[2], X[3], X[3], X[4]]; for (let i = 1; i < 9; i++) if (p <= vi[i]) return lerp(s[i - 1], s[i], st(p, vi[i - 1], vi[i])); return X[4]; };
      return (p, t) => {
        const x = px(p), pu = tramo(p, 0.02, 0.22); bo.position.set(x, 0, 0); { const q = lerp(38.6, 66, st(p, 0.22, 0.27)); ru[0].position.set(0, 0.7 * q, -0.7 * q); ru[0].rotation.x = -PI / 4; ru[1].position.set(0, -2, -q * 1.02 - 9); ru[0].e.rotation.y = t * 7; ru[1].e.rotation.set(PI / 2, 0, 0); ru[1].e.rotateY(-t * 7); } cue.rotation.set(0, 0, 0); if (p < 0.24) cue.rotation.y = t * 4; cue.rotation.z = -(x / (R * b.d)) * (x < X[3] ? 1 : 0); if (x >= X[3] - 60) cue.rotation.z *= 1 - st(x, X[3] - 60, X[3]); cos.visible = pu < 0.97; cos.scale.setScalar(1 - 0.026 * pu); if (!b.cuerpo) ma.color.set(x > X[1] - 30 && p < 0.62 ? '#17181b' : '#232427').lerp(new T.Color('#1f2023'), pu); ma.roughness = p > 0.36 && p < 0.62 ? 0.3 : 0.93;
        const en = p > 0.34 && p < 0.5; for (let i = 0; i < 50; i++) { const z = bz[i], k = (t * 0.6 + z[2]) % 1; bur.pon(i, z[0], -19 + 44 * k, z[1], (0.7 + z[3] * 1.8) * (en ? 1 : 0.35)); } const sc = p > 0.56 && p < 0.72; for (let i = 0; i < 40; i++) { const z = vz[i], k = (t * 1.4 + z[1]) % 1, r = 6 + 14 * k * z[2]; ai.pon(i, r * Math.cos(z[0]), 34 - 44 * k, r * Math.sin(z[0]), sc ? 0.9 : 0); }
        const q = st(p, 0.79, 0.84) - st(p, 0.86, 0.91); br.position.y = lerp(26, 13.9 + (b.d - 1) * R, q) + 0; pin.visible = p > 0.845; hoy.visible = !pin.visible && p > 0.2; cinta.offset.x = -x / 14;
      };
    },
  };

  /* ═════════ 13. ensayos de la federación ═════════ */
  const pantalla = (g, txt, h, x, y, z, o = {}) => { const q = K.grupo(g, x, y, z); let m, ant; q.pon = (s) => { if (s === ant) return; ant = s; if (m) { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); q.remove(m); } m = K.cartel(q, s, h, 0, 0, 0, { f: '#c9d8b4', c: '#1f2a18', w: 320, h: 110, t: 76, ...o }); }; q.pon(txt); return q; };
  K.pantalla = pantalla;
  ESC.ensayos = {
    S: 60, caja: [62, 44], cam: [0.3, 1.36], foco: [0, 0, 0], piso: -40, rehacer: ['ensayo', 'bola'],
    preparar(P) { Object.assign(this, { rebote: { S: 150, caja: [130, 148], cam: [0.12, 1.45], foco: [0, 122, 0], piso: 0 }, rigidez: { S: 50, caja: [60, 46], cam: [0.35, 1.36], foco: [0, 4, 0], piso: -42 }, costura: { S: 60, caja: [66, 40], cam: [0.3, 1.2], foco: [0, 8, 0], piso: -30 }, medidas: { S: 70, caja: [88, 46], cam: [0.22, 1.14], foco: [6, 16, 0], piso: -22 } }[P.ensayo]); },
    armar({ G, P, M, pieza, etiq }) {
      const b = F.BOLAS[P.bola];
      if (P.ensayo === 'rebote') {                                                     // cm; bolas dibujadas 4 veces más grandes
        const tb = K.grupo(G, 0, 0, -16); K.bloque(tb, 112, 290, 5, M.blanco, 0, 146, 0, 2); for (let h = 0; h <= 254; h += 2) { const L = h % 50 === 0 ? 14 : h % 10 === 0 ? 8 : 4; for (const x of [-56, 56]) { const q = K.caja(tb, L, h % 10 ? 0.35 : 0.8, 0.4, M.negro, x - Math.sign(x) * L / 2, h + 8, 2.7); q.castShadow = false; } if (h % 50 === 0) K.cartel(tb, h + ' cm', 11, 0, h + 8, 2.9, { w: 360, t: 78, c: '#4b5259' }); } const l254 = K.caja(tb, 112, 1.4, 0.5, M.rojo, 0, 262, 2.8); K.bloque(G, 190, 7, 90, K.mat({ color: '#a9aca8', roughness: 0.95 }), 0, 0, 0, 1);
        const rb = 8 * b.d, T2 = [23, P.temp], bo = T2.map((_, i) => pieza('bola', ESC.bolaLista(K.grupo(G, i ? 30 : -30, 0, 6), P.bola, 8))), alto = T2.map((x) => 2.54 * F.rebote(P.bola, x) / 100), mar = alto.map((h, i) => { const q = K.caja(G, 40, 1.2, 1, i ? M.rojo : M.azul, i ? 30 : -30, h * 100 + 8, -12); return q; }), norma = i2 => i2, g = F.G;
        const fase = T2.map((x) => { const e = Math.sqrt(F.rebote(P.bola, x) / 100), t0 = Math.sqrt(2 * 2.54 / g); return { e, t0 }; }), tot = 2.6, y = ({ e, t0 }, s) => { if (s < t0) return 2.54 - g * s * s / 2; s -= t0; let v = g * t0 * e; for (let i = 0; i < 12; i++) { const d = 2 * v / g; if (s < d) return v * s - g * s * s / 2; s -= d; v *= e; } return 0; };
        etiq('Caída desde 254 cm', 'ensayo-rebote', V(40, 262, -12)); T2.forEach((x, i) => etiq((i ? P.temp : 23) + ' °C: rebota ' + Math.round(alto[i] * 100) + ' cm', 'ensayo-rebote', V(i ? 46 : -46, alto[i] * 100 + 8, -11), null, i ? 1 : -1)); etiq('Piso de concreto', 'ensayo-rebote', V(80, 4, 40));
        return (p) => bo.forEach((q, i) => { q.parent.position.y = 3.5 + rb + 100 * y(fase[i], tramo(p, 0.06, 1) * tot) + (p < 0.06 ? 0 : 0); const s = tramo(p, 0.06, 1) * tot; q.rotation.z = 0; q.parent.visible = s >= 0; });
      }
      if (P.ensayo === 'rigidez') {
        const pl = [-1, 1].map((s) => { const q = K.grupo(G); K.cil(q, 34, 7, M.acero, 0, s * 3.5, 0); K.cil(q, 10, 40, M.aceroOsc, 0, s * 27, 0); return pieza('ensayo-rigidez', q); }); K.bloque(G, 100, 10, 60, M.cuerpo, 0, -37, 0, 3); for (const x of [-42, 42]) K.cil(G, 3, 110, M.acero, x, 20, -16); const ma = b.cuerpo ? K.mat({ color: b.cuerpo, roughness: 0.85, side: T.DoubleSide }) : M.caucho, bo = pieza('bola', K.pon(G, new T.SphereGeometry(1), ma)); const pa = pantalla(G, '0,0 N', 12, 34, 38, 14); K.bloque(G, 40, 17, 5, M.grafito, 34, 38, 11, 2);
        const perf = (d) => { const h = R - d / 2, a = Math.sqrt(Math.max(0, d / 2 * (1.35 * R))) * 0.82, bu = R + 0.3 * d, pts = []; for (let i = 0; i <= 10; i++) pts.push([a * i / 10, -h]); for (let i = 1; i < 30; i++) { const t = -PI / 2 + PI * i / 30; pts.push([a + (bu - a) * Math.cos(t), h * Math.sin(t)]); } for (let i = 10; i >= 0; i--) pts.push([a * i / 10, h]); return pts; }; let ult = -1; const fl = K.flecha(G, '#c8102e', 1.2);
        etiq('Plato móvil', 'ensayo-rigidez', () => V(26, pl[1].position.y + 4, 14)); etiq('Bola comprimida 16 mm', 'bola', V(-18, 0, 8), () => ult > 14); etiq('Celda de carga', 'ensayo-rigidez', V(53, 38, 14));
        return (p) => { const c = p < 0.6 ? Math.abs(Math.sin(p / 0.6 * PI * 2.5)) : 1 - st(p, 0.9, 1), d = 16 * (p < 0.6 ? c : c); if (Math.abs(d - ult) > 0.05) { ult = d; bo.geometry.dispose(); bo.geometry = new T.LatheGeometry(perf(d).map((q) => new T.Vector2(Math.max(q[0], 1e-4), q[1])), 56); } const h = R - d / 2; pl[0].position.y = -h; pl[1].position.y = h; bo.position.y = 0; const kf = clamp(F.mezcla(P).k, 0.5, 9); pa.pon((kf * d).toLocaleString('es-CO', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' N'); fl.pon(V(-20, h + 34, 0), V(0, -1, 0), 10 + kf * d * 0.22); };
      }
      if (P.ensayo === 'costura') {                                                    // la tira sale curva de la bola y se endereza al halar
        const geo = (s, k) => K.geoSup((u, v) => { const a = v * TAU, c = Math.cos(a), n = Math.sin(a); return [s * u * 30, 2.26 * Math.sign(n) * Math.abs(n) ** 0.35 + 7 * (1 - u) ** 2 * (1 - k), 7.5 * Math.sign(c) * Math.abs(c) ** 0.35]; }, 20, 24);
        const t1 = [-1, 1].map((s) => { const g = K.grupo(G), q = pieza('casco', K.pon(g, geo(s, 0), M.caucho)); pieza('ensayo-costura', g); K.bloque(g, 16, 16, 24, M.aceroOsc, s * 32, 0, 0, 2); for (const z of [-7, 7]) K.cil(g, 2, 20, M.acero, s * 32, 0, z); K.cil(g, 4, 34, M.acero, s * 56, 0, 0, 'x'); return { g, q, s }; }); K.bloque(G, 150, 8, 44, M.cuerpo, 0, -26, 0, 3); for (const x of [-66, 66]) K.bloque(G, 8, 34, 14, M.cuerpo, x, -8, 0, 2);
        const cos = pieza('costura', K.caja(G, 1, 4.3, 14.6, M.adhesivo, 0, 0, 0)), pa = pantalla(G, '0 N', 12, 0, 32, -12), fl = [-1, 1].map(() => K.flecha(G, '#c8102e', 1.2)); K.bloque(G, 40, 17, 5, M.grafito, 0, 32, -15, 2); K.cil(G, 2, 46, M.grafito, 0, 2, -16); let ant = 0;
        etiq('Tira cortada de la bola: 15 mm de ancho', 'casco', () => V(-16, 4, 6)); etiq('Costura pegada', 'costura', () => cos.position.clone().add(V(0, 2, 4))); etiq('Mordazas', 'ensayo-costura', () => V(t1[1].g.position.x + 32, 8, 8)); etiq('Fuerza medida', 'ensayo-costura', V(18, 32, -12));
        return (p) => { const f = Math.min(p / 0.85, 1) * 118, k = suave(f / 40) * 0.92, rota = p > 0.86, e = 0.4 + f * 0.022, r = 9 * st(p, 0.86, 0.91), kr = Math.round(k * 40) / 40; if (kr !== ant) { ant = kr; t1.forEach((o) => { o.q.geometry.dispose(); o.q.geometry = geo(o.s, kr); }); } t1.forEach((o) => { o.g.position.x = o.s * (e + r); }); cos.scale.x = rota ? 0.8 : 2 * e + 0.3; cos.position.set(rota ? -e - r + 0.3 : 0, 7 * (1 - kr), 0); pa.pon(Math.round(f) + ' N'); fl.forEach((a, i) => a.pon(V((i ? 1 : -1) * (74 + e), 0, 0), V(i ? 1 : -1, 0, 0), rota ? 0 : 8 + f * 0.1)); };
      }
      const d = F.BOLA.D * b.d, q1 = K.grupo(G, -46, 0, 0), bo = pieza('bola', ESC.bolaLista(q1, P.bola, 20)); K.cil(q1, 8, 3, M.grafito, 0, -d / 2 - 0.4, 0); K.revol(K.grupo(q1, 0, -d / 2 - 4, 0), [[0, -2], [14, -2], [8, 3], [0, 3]], M.cuerpo, null);
      const ca = pieza('ensayo-medidas', K.grupo(q1, 0, d / 2 + 20, 0)); K.caja(ca, 118, 8, 2.6, M.acero, 26, 0, 0); for (let i = 0; i < 60; i++) { const r = K.caja(ca, 0.25, i % 10 ? 2 : 3.6, 0.2, M.negro, -d / 2 + i * 1.6, 2.6, 1.4); r.castShadow = false; } const man = (x, s) => { const g = K.grupo(ca, x, 0, 0), f = new T.Shape(); f.moveTo(0, 5); f.lineTo(s * 12, 5); f.lineTo(s * 12, -8); f.lineTo(s * 2.4, -d / 2 - 24); f.lineTo(0, -d / 2 - 24); f.closePath(); K.pon(g, new T.ExtrudeGeometry(f, { depth: 3, bevelEnabled: false }), M.acero, 0, 0, -1.5); return g; }; man(-d / 2, -1); const mv = man(d / 2, 1); K.bloque(mv, 34, 15, 5, M.grafito, 18, 0, 1.6, 2); const p1 = pantalla(mv, '40,0 mm', 8, 18, 0, 4.4);
      const q2 = pieza('ensayo-medidas', K.grupo(G, 62, -14, 0)); K.bloque(q2, 62, 12, 46, M.cuerpo, 0, 0, 0, 3); K.cil(q2, 20, 2, M.acero, 0, 8.6, -4); const bb = ESC.bolaLista(q2, P.bola, 20), masa = F.mezcla(P).masaBola; const p2 = pantalla(q2, '0,0 g', 8, 0, 0, 23.6);
      etiq('Calibrador: ' + (d).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' mm', 'ensayo-medidas', V(-30, d / 2 + 24, 4)); etiq('Balanza', 'ensayo-medidas', V(86, -10, 20)); etiq('Bola', 'bola', V(-62, 4, 8));
      return (p) => { const k = st(p, 0, 0.4); mv.position.x = d / 2 + 26 * (1 - k); p1.pon((d + 26 * (1 - k)).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' mm'); const c = st(p, 0.45, 0.75); bb.position.set(0, 9.6 + d / 2 + 46 * (1 - c), -4); p2.pon((masa * st(p, 0.72, 0.86)).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' g'); };
    },
  };

  /* ═════════ 14. la bola terminada, pieza por pieza ═════════ (mm) */
  ESC.bolaPiezas = (G, P, { M, pieza }, x = 0, y = 0, z = 0) => {
    const b = F.BOLAS[P.bola], g = K.grupo(G, x, y, z), ma = b.cuerpo ? K.mat({ color: b.cuerpo, roughness: 0.85, side: T.DoubleSide }) : M.caucho; g.scale.setScalar(b.d);
    const inf = pieza('casco-liso', K.grupo(g)), sup = pieza('casco-puntos', K.grupo(g)); K.revol(inf, perfilCasco(), ma, M.corteCaucho, PI * 0.5, PI * 1.5); const s = K.grupo(sup); s.scale.y = -1; K.revol(s, perfilCasco(), b.cuerpo ? ma.clone() : M.caucho, M.corteCaucho, PI * 0.5, PI * 1.5); const pt = pieza('puntos', K.grupo(sup)), pq = puntos(pt, R + 0.06, b.puntos);
    const ad = [0, 1, 2].map((i) => pieza('adhesivo', K.revol(K.grupo(g), [[Ri + 0.3, -0.14], [R - 0.3, -0.14], [R - 0.3, 0.14], [Ri + 0.3, 0.14]], M.adhesivo, M.adhesivo, PI * 0.5, PI * 1.5))), ai = pieza('aire', gas(g, 40, Ri - 1, 0.7));
    return { g, inf, sup, ai, pt, ad, separa(k, dt) { inf.position.y = -k * 15; sup.position.y = k * 15; ad.forEach((a, i) => { a.position.y = (i - 1) * k * 3.6; a.visible = k > 0.02; }); pt.position.y = k * 10; ai.mueve(dt || 0, 22); } };
  };
  ESC.bola = {
    S: 50, caja: [44, 43], cam: [0.6, 1.2], foco: [0, 3, 0], piso: -44, rehacer: ['bola'], sombra: 1.8, giro: 0.12,
    armar(c) {
      const { G, P, etiq } = c, q = ESC.bolaPiezas(G, P, c), k = F.BOLAS[P.bola].d, en = (g, x, y, z) => () => g.localToWorld(V(x, y, z)); G.userData.q = q;
      etiq('Casco con hoyuelos', 'casco-puntos', en(q.sup, -13, 15, 0)); etiq('Casco liso', 'casco-liso', en(q.inf, -13, -15, 0)); etiq('Tres capas de adhesivo', 'adhesivo', en(q.ad[1], -17.8, 0, 0), () => q.ad[0].visible); etiq('Aire a presión normal', 'aire', en(q.g, 3, 0, 3)); etiq(F.BOLAS[P.bola].puntos.length > 1 ? 'Dos puntos de pintura' : 'Punto de pintura', 'puntos', en(q.pt, 0, R, 0)); etiq('Pared de ' + (4.52 * k).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' mm', 'casco', en(q.inf, 0, -6, 16.8));
      return (p, t, dt) => q.separa(suave(p), dt);
    },
  };

  /* ═════════ 15. seis bolas, seis rebotes ═════════ (cm, bolas dibujadas cinco veces más grandes) */
  ESC.tiposBola = {
    S: 160, caja: [150, 150], cam: [0.1, 1.42], foco: [0, 124, 0], piso: 0, rehacer: ['temp'], sombra: 1.5,
    armar({ G, P, M, pieza, etiq }) {
      const ids = Object.keys(F.BOLAS), X = (i) => (i - 2.5) * 48, g = F.G, t0 = Math.sqrt(2 * 2.54 / g), tot = 2.9; K.bloque(G, 320, 8, 110, K.mat({ color: '#a9aca8', roughness: 0.95 }), 0, 0, 0, 1); const tb = K.grupo(G, 0, 4, -24); K.bloque(tb, 296, 276, 5, M.blanco, 0, 138, 0, 2);
      for (let h = 0; h <= 250; h += 50) { const r = K.caja(tb, 286, 0.8, 0.4, K.mat({ color: '#b9bfc3', roughness: 0.8 }), 0, h, 2.7); r.castShadow = false; } const l = K.caja(tb, 286, 1.8, 0.5, M.rojo, 0, 254, 2.9); l.castShadow = false;
      const B = ids.map((id, i) => { const e = Math.sqrt(F.rebote(id, P.temp) / 100), r = 10 * F.BOLAS[id].d, q = pieza('bola=' + id, K.grupo(G, X(i), 0, 8)), b = ESC.bolaLista(q, id, 10); b.rotation.x = 0.85; const h = 2.54 * e * e, m = K.caja(tb, 36, 2.4, 0.8, K.mat({ color: F.BOLAS[id].puntos[0], roughness: 0.6 }), X(i), h * 100, 3); m.castShadow = false; K.cartel(tb, Math.round(h * 100) + ' cm', 13, X(i), h * 100 + 10, 3.2, { w: 360, t: 92, c: '#23272b' }); etiq(F.BOLAS[id].n, 'bola=' + id, () => V(X(i), r + q.position.y, 8)); return { q, e, r }; });
      etiq('Caída desde 254 cm', 'ensayo-rebote', V(130, 258, -21), null, 1); const y = (e, s) => { if (s < t0) return 2.54 - g * s * s / 2; s -= t0; let v = g * t0 * e; for (let i = 0; i < 14; i++) { const d = 2 * v / g; if (s < d) return v * s - g * s * s / 2; s -= d; v *= e; } return 0; };
      return (p) => B.forEach((b) => { b.q.position.y = 4 + b.r + 100 * y(b.e, tramo(p, 0.05, 1) * tot); });
    },
  };
})(window);
