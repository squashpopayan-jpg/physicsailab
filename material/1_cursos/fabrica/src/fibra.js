/* Escenas 3D de la raqueta a escala pequeña: precursor, fibra de carbono, preimpregnado, epoxi y cuerda. */
(function (root) {
  'use strict';
  const K = root.KIT, F = root.FAB, MOL = root.MOL, ESC = root.ESC, { T, V, TAU, st, tramo, az, lerp, clamp, suave } = K, PI = Math.PI;

  /* ═════════ acrilonitrilo → PAN ═════════ (Å) */
  ESC.pan = {
    S: 12, caja: [10.4, 6.6], cam: [0, 1.25], foco: [0, 0.3, 0], micro: true, giro: 0.05,
    armar({ G, pieza, etiq }) {
      const n = 6, q = pieza('precursor', ESC.polimeriza(G, MOL.pan(n), n, { p0: 'm', p1: 'c', o0: 2, o1: 3, sep: 4.5 }));
      etiq('Grupo nitrilo C≡N', 'precursor', () => q.pos[17]); etiq('Esqueleto de carbono', 'precursor', () => q.pos[8]); etiq('Acrilonitrilo por llegar', 'monomero-an', () => q.pos[7 * (n - 1)], () => q.k[n - 1] < 0.4);
      return (p, t) => q.anima(p, t);
    },
  };

  /* ═════════ estabilización: la cadena se cierra en escalera y pierde hidrógeno como agua ═════════ (Å) */
  ESC.escalera = {
    S: 12, caja: [9.8, 6.8], cam: [0.3, 1.2], foco: [0, 0.5, 0.6], micro: true, giro: 0.05,
    armar({ G, pieza, etiq }) {
      const n = 6, m = MOL.pan(n), O = m.a.length; m.a.forEach((x) => { x.p = x.c; }); for (let i = 0; i < n; i++) m.a.push({ e: 'O', p: [0, 0, 0], u: i });
      const bo = m.b.length; for (let i = 0; i < n; i += 2) m.b.push([O + i, O + i + 1, 2]); for (let i = 0; i < n; i++) m.b.push([O + i, 7 * i + 4, 0], [O + i, 7 * i + 6, 0]);
      const q = K.modelo(G, m), c = m.a.map((x) => V(...(x.c || [0, 0, 0]))), r = m.a.map((x) => x.r && V(...x.r)), v = V(), w = V(), o = Array.from({ length: n }, () => V()); pieza('escalera', q); let fase = 0;
      const Z = (p, u) => st(p, 0.04 + u * 0.05, 0.14 + u * 0.05), t0 = (u) => 0.46 + u * 0.045;
      etiq('Anillos de seis átomos', 'escalera', () => v.copy(q.pos[7]).add(q.pos[17]).multiplyScalar(0.5).clone(), () => fase > 0.22); etiq('Grupo nitrilo por cerrar', 'escalera', () => q.pos[7 * 5 + 3].clone(), () => fase < 0.3); etiq('Oxígeno del aire', 'gases', () => q.pos[O + 5].clone(), () => fase > 0.3 && fase < 0.66); etiq('Agua que sale', 'gases', () => q.pos[O + 1].clone(), () => fase > 0.62 && fase < 0.9);
      return (p, t) => {
        fase = p; const d = []; for (let u = 0; u < n; u++) { const a = st(p, t0(u) - 0.2, t0(u)), l = st(p, t0(u) + 0.08, t0(u) + 0.34), par = u - (u % 2), x = (u - 2.5) * 2.43; d[u] = st(p, t0(u), t0(u) + 0.08); o[u].set((par - 2) * 3 + (u % 2 ? 0.6 : -0.6), 7.2 + 0.3 * Math.sin(t + par), 2.5); o[u].lerp(w.set(x + 0.6, 1.6, 2.5), a).lerp(w.set(x * 1.3 + 1, 8.6, 5), l); }
        m.a.forEach((x, i) => {
          const u = x.u, h = i % 7; if (i >= O) { q.pos[i].copy(o[u]); return; } const z = Z(p, u);
          if (r[i]) { q.pos[i].lerpVectors(c[i], r[i], z); return; } const host = 7 * u + (h === 4 ? 0 : 1); v.copy(c[i]).sub(c[host]).add(w.lerpVectors(c[host], r[host], z)); const s = h === 4 ? -1 : 1; q.pos[i].lerpVectors(v, w.set(o[u].x + 0.76 * s, o[u].y + 0.59, o[u].z), d[u]);
        });
        m.b.forEach((b, i) => { if (i >= bo) return; const u = m.a[b[1]].u, z = Z(p, u), h = [b[0] % 7, b[1] % 7]; q.ord[i] = h[0] === 2 && h[1] === 3 ? lerp(3, 2, z) : b[3] === 0 ? z : h[0] === 0 && h[1] === 1 && m.a[b[0]].u === u ? 1 + d[u] : b[4] === 0 ? 1 - d[u] : b[3]; });
        for (let i = 0; i < n / 2; i++) q.ord[bo + i] = 2 * (1 - st(p, t0(2 * i) - 0.2, t0(2 * i) - 0.08)); for (let i = 0; i < n; i++) q.ord[bo + n / 2 + 2 * i] = q.ord[bo + n / 2 + 2 * i + 1] = tramo(d[i], 0.7, 1); q.refresca();
      };
    },
  };

  /* ═════════ carbonización: cuatro escaleras se funden en una lámina y sale el nitrógeno ═════════ (Å) */
  ESC.carbon = {
    S: 22, caja: [13.4, 11.4], cam: [0.55, 1.12], foco: [0, 0, 0], micro: true, giro: 0.05, rehacer: ['fibra'],
    armar({ G, P, pieza, etiq }) {
      const n = 8, e = MOL.pan(n), g = MOL.grafeno(n, 6), mol = { a: [], b: [] }, ini = [], fin = [], clave = new Map(), une = (i, j, o0, o1) => { const k = i < j ? i + ',' + j : j + ',' + i, b = clave.get(k); if (b) b[3] = o1; else { const q = [i, j, o0, o1]; clave.set(k, q); mol.b.push(q); } };
      for (let l = 0; l < 4; l++) { const map = {}; e.a.forEach((x, i) => { if (!x.r) return; map[i] = mol.a.length; mol.a.push({ e: x.e, u: x.u, l }); ini.push(V(x.r[0], x.r[1] + (1.5 - l) * 5.7, 0)); }); e.b.forEach((b) => { if (b[4] > 0 && map[b[0]] != null && map[b[1]] != null) une(map[b[0]], map[b[1]], b[4], 0); }); }
      const sitio = []; for (let u = 0; u < n; u++) {                                  // cada columna tiene 12 carbonos antes y 12 sitios después
        const A = mol.a.map((x, i) => i).filter((i) => mol.a[i].e === 'C' && mol.a[i].u === u).sort((i, j) => ini[j].y - ini[i].y), B = g.a.map((x, i) => i).filter((i) => Math.floor((i % (2 * n)) / 2) === u).sort((i, j) => g.a[j].p[1] - g.a[i].p[1]); A.forEach((i, k) => { fin[i] = V(...g.a[B[k]].p); sitio[B[k]] = i; });
        const N = mol.a.map((x, i) => i).filter((i) => mol.a[i].e === 'N' && mol.a[i].u === u); for (let k = 0; k < 4; k += 2) { const c = V((u - 3.5) * 3.4 + az() * 2, 5 - k * 5 + az() * 4, 11 + az() * 5), d = V(az() - 0.5, az() - 0.5, az() - 0.5).normalize().multiplyScalar(0.55); fin[N[k]] = c.clone().add(d); fin[N[k + 1]] = c.clone().sub(d); une(N[k], N[k + 1], 0, 3); }
      }
      for (let l = 0; l < 4; l++) for (let u = 0; u < n; u += 2) { const H = [0, 1].map((k) => mol.a.findIndex((x) => x.e === 'H' && x.l === l && x.u === u + k)), c = V((u - 3) * 4 + az() * 2, (1.5 - l) * 6 + az() * 3, -10 - az() * 6); fin[H[0]] = c.clone().add(V(0.37, 0, 0)); fin[H[1]] = c.clone().add(V(-0.37, 0, 0)); une(H[0], H[1], 0, 1); }
      g.b.forEach((b) => une(sitio[b[0]], sitio[b[1]], 0, 1.33)); mol.a.forEach((x, i) => { x.p = ini[i].toArray(); });
      const q = pieza('laminas', K.modelo(G, mol)), or = F.FIBRAS[P.fibra].orden, des = 1 - or, dz = lerp(3.53, 3.42, or), hojas = [-2, -1, 1, 2].map((z) => { const h = pieza('laminas', K.grupo(G)); K.modelo(h, { b: g.b, a: g.a.map((x) => ({ ...x, col: z % 2 ? '#98a2aa' : '#4a4e54' })) }); h.z = z; h.giro = [(az() - 0.5) * 0.28 * des, (az() - 0.5) * 0.28 * des, (az() - 0.5) * 1.1 * des]; h.corre = [(z % 2 ? 1.23 : 0) + (az() - 0.5) * 5 * des, (z % 2 ? 0.71 : 0) + (az() - 0.5) * 5 * des]; return h; }); let fase = 0; const nN = mol.a.findIndex((x) => x.e === 'N' && x.u === 6), nH = mol.a.findIndex((x) => x.e === 'H' && x.u === 2 && x.l === 2);
      etiq('Escaleras de la etapa anterior', 'escalera', () => q.pos[0].clone(), () => fase < 0.2); etiq('Nitrógeno que se va', 'gases', () => q.pos[nN].clone(), () => fase > 0.3 && fase < 0.6); etiq('Hidrógeno que se va', 'gases', () => q.pos[nH].clone(), () => fase > 0.3 && fase < 0.6); etiq('Lámina de anillos de carbono', 'laminas', () => G.localToWorld(V(6, 4.6, 0)), () => fase > 0.55); etiq('Separación: ' + (dz / 10).toLocaleString('es-CO', { minimumFractionDigits: 3 }) + ' nm', 'laminas', () => hojas[2].localToWorld(V(-8, -4, 0)), () => fase > 0.9);
      return (p, t) => {
        fase = p; const ac = st(p, 0, 0.16), lej = st(p, 0.6, 0.72); mol.a.forEach((x, i) => { const C = x.e === 'C', k = C ? st(p, 0.2, 0.52) : st(p, 0.16 + (x.u % 4) * 0.03, 0.5 + (x.u % 4) * 0.03), ten = 0.07 * Math.sin(t * 9 + i * 1.7) * tramo(p, 0, 0.1) * (1 - tramo(p, 0.5, 0.7)); q.pos[i].copy(ini[i]); q.pos[i].y *= lerp(1.16, 1, ac); q.pos[i].lerp(fin[i], k); q.pos[i].z += ten; if (!C) { q.pos[i].z += Math.sign(fin[i].z) * 12 * lej; q.esc[i] = 1 - tramo(lej, 0.6, 1); } });
        mol.b.forEach((b, i) => { const k = tramo(p, 0.2, 0.52); q.ord[i] = k < 0.5 ? b[2] * (1 - (b[3] ? 0 : k * 2)) : b[2] && b[3] ? lerp(b[2], b[3], k) : b[3] * (2 * k - 1); }); q.refresca();
        const s = st(p, 0.66, 0.95); G.rotation.y = -0.78 * s; hojas.forEach((h) => { h.visible = s > 0.01; h.position.set(h.corre[0] * s, h.corre[1] * s, h.z * (dz + (1 - s) * 16)); h.rotation.set(...h.giro.map((a) => a * s)); });
      };
    },
  };

  /* ═════════ línea de hornos ═════════ (cm, esquema acortado) */
  const tablaCurva = (pts, n, ten = 0.12) => { const c = new T.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'catmullrom', ten); c.arcLengthDivisions = 900; return { L: c.getLength(), p: c.getSpacedPoints(n) }; };
  ESC.hornos = {
    S: 92, caja: [112, 44], cam: [0.14, 1.2], foco: [5, 33, 0], piso: 0, sombra: 1.7, rehacer: ['fibra'],
    armar({ G, P, M, E, pieza, etiq }) {
      const alto = F.FIBRAS[P.fibra].E > 300, rod = (g, x, y) => { const q = pieza('rodillos-guia', K.cil(g, 3, 20, M.acero, x, y, 0, 'z')); K.cil(g, 1, 26, M.aceroOsc, x, y, 0, 'z'); return q; }, rr = [];
      const fi = pieza('fileta', K.grupo(G, -98, 0, 0)), cerca = V(); K.bloque(fi, 26, 62, 2, M.grafito, 0, 31, -12, 1); E.sigue = () => cerca; for (let i = 0; i < 6; i++) { const x = i % 2 ? 6.5 : -6.5, y = 12 + Math.floor(i / 2) * 19, b = K.grupo(fi, x, y, 0); K.cil(b, 6.6, 17, M.blanco, 0, 0, 0, 'z'); K.cil(b, 2, 22, M.laton, 0, 0, 0, 'z'); rr.push(b); }
      const ox = pieza('horno-oxidacion', K.grupo(G, -53, 0, 0)), amb = K.mat({ color: '#8a5a22', roughness: 0.9, emissive: '#a04a08', emissiveIntensity: 0.5 }); K.bloque(ox, 46, 54, 3, M.cuerpo, 0, 36, -15, 1); K.caja(ox, 42, 48, 0.6, amb, 0, 36, -13); for (const y of [10.5, 61.5]) K.bloque(ox, 46, 4, 30, M.cuerpo, 0, y, 0, 1.4); for (const x of [-22, 22]) for (const [y, h] of [[16, 8], [32, 6], [44, 6], [57, 8]]) K.bloque(ox, 3, h, 30, M.cuerpo, x, y, 0, 1); for (const x of [-18, 18]) for (const z of [-11, 11]) K.cil(ox, 1.6, 9, M.grafito, x, 4.5, z); K.cil(ox, 4, 12, M.alu, 8, 69, -4);
      const horno = (id, x, L, col, em) => { const g = pieza(id, K.grupo(G, x, 26, 0)), q = K.grupo(g); q.rotation.z = -PI / 2; K.revol(q, [[6, -L / 2], [12, -L / 2], [12, L / 2], [6, L / 2]], M.cuerpo, K.mat({ color: '#d9cdb8', roughness: 1, side: T.DoubleSide }), 0.02 * PI, PI * 1.48); K.revol(q, [[5.6, -L / 2 - 1], [6.2, -L / 2 - 1], [6.2, L / 2 + 1], [5.6, L / 2 + 1]], K.mat({ color: col, roughness: 0.8, emissive: em, emissiveIntensity: 1, side: T.DoubleSide }), null, 0.02 * PI, PI * 1.48); for (const s of [-1, 1]) { K.bloque(g, 4, 15, 20, M.grafito, s * L * 0.36, -18.5, 0, 1); } return g; };
      const hc = horno('horno-carbon', 1, 46, '#5a1208', '#e0360c'); for (const x of [-14, 14]) { K.cil(hc, 1.1, 14, M.azul, x, 17, 0); } if (alto) horno('horno-grafito', 41, 20, '#ffd9a0', '#ffb04a');
      const cuba = (id, x, w, col) => { const g = pieza(id, K.grupo(G, x, 12, 0)); K.caja(g, w, 1.5, 22, M.acero, 0, -6, 0); for (const z of [-11, 11]) K.caja(g, w, 13, 0.8, M.vidrio, 0, 0, z); for (const s of [-1, 1]) K.caja(g, 0.8, 13, 22, M.acero, s * w / 2, 0, 0); K.caja(g, w - 1, 9, 21, K.fis({ color: col, transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false }), 0, -1, 0); for (const s of [-1, 1]) K.cil(g, 1.2, 12, M.grafito, s * w * 0.36, -12, 0); }; cuba('bano-superficie', 63, 17, '#4b9fd8'); cuba('apresto', 85, 13, '#e0b24a');
      const bo = pieza('bobina', K.grupo(G, 107, 30, 0)); K.cil(bo, 8.4, 17, M.carbono, 0, 0, 0, 'z'); K.cil(bo, 2.4, 24, M.laton, 0, 0, 0, 'z'); for (const z of [-13, 13]) K.bloque(G, 8, 36, 2, M.grafito, 107, 18, z, 1); rr.push(bo);
      const C = tablaCurva([[-89, 50, 0], [-79, 51, 0], [-28, 51, 0], [-23, 45, 0], [-28, 38.5, 0], [-78, 38.5, 0], [-83, 32, 0], [-78, 26, 0], [-28, 26, 0], [0, 26, 0], [50, 26, 0], [57, 13, 0], [69, 13, 0], [75, 26, 0], [80, 12, 0], [90, 12, 0], [96, 24, 0], [101, 36, 0]], 420), zonas = [[-26, 45], [-81, 32], [57, 16], [69, 16], [80, 15], [90, 15]].map(([x, y]) => rod(G, x, y)), N = 330, cinta = pieza('mecha', K.nube(G, N, new T.BoxGeometry(1, 1, 1), M.liso)), dir = V(), X0 = V(1, 0, 0), q = new T.Quaternion(), col = new T.Color(), pal = [[0, '#f7f5ec'], [0.1, '#f7f5ec'], [0.2, '#f0cf70'], [0.35, '#a7661f'], [0.5, '#3a2415'], [0.56, '#1d1d1f'], [1, '#17181a']].map(([a, c]) => [a, new T.Color(c)]), color = (f) => { let i = 0; while (i < pal.length - 2 && f > pal[i + 1][0]) i++; return col.lerpColors(pal[i][1], pal[i + 1][1], tramo(f, pal[i][0], pal[i + 1][0])); };
      const marca = pieza('mecha', K.esf(G, 2.5, M.amarillo, 0, 0, 0, 24)), en = (f) => C.p[Math.min(420, Math.max(0, Math.round(f * 420)))];
      etiq('Bobinas de PAN', 'fileta', V(-98, 60, 12)); etiq('Estabilización: 200 a 300 °C en aire', 'horno-oxidacion', V(-60, 62, 14)); etiq('Carbonización: 1000 a 1600 °C en nitrógeno', 'horno-carbon', V(4, 37, 4)); if (alto) etiq('Grafitización: 2500 a 3000 °C', 'horno-grafito', V(41, 38, 4)); etiq('Baño de superficie', 'bano-superficie', V(63, 10, 11)); etiq('Apresto', 'apresto', V(86, 10, 11)); etiq('Bobina de fibra de carbono', 'bobina', V(107, 38, 9)); etiq('Sigue este trozo', 'mecha', () => marca.position);
      return (p, t) => {
        const av = (t * 3.5 / C.L) % 1; for (let i = 0; i < N; i++) { const f = (i / N + av) % 1, a = en(f), b = en(Math.min(1, f + 0.004)), c = en(Math.max(0, f - 0.004)); dir.subVectors(b, c).normalize(); q.setFromUnitVectors(X0, dir); cinta.pon(i, a.x, a.y, 0, [C.L / N * 1.5, 0.5, 11], q); color(f); if (Math.floor(i / 5) % 2) col.multiplyScalar(0.8); cinta.setColorAt(i, col); } cinta.instanceColor.needsUpdate = true;
        const m = en(lerp(0.01, 0.99, p)), z = st(p, 0, 0.09) * (1 - st(p, 0.93, 1)); marca.position.set(m.x, m.y + 2.4, 3); E.caja = [lerp(112, 58, z), lerp(44, 39, z)]; cerca.x = (clamp(m.x, -72, 78) - 5) * z; rr.forEach((b) => { b.rotation.z = -t * 0.5; }); zonas.forEach((z) => { z.rotation.y = t; });
      };
    },
  };
  ESC.zonaHorno = (p, alto) => p < 0.03 ? ['Fibra blanca', 25, 'aire'] : p < 0.53 ? ['Estabilización', 200 + 100 * tramo(p, 0.03, 0.53), 'aire'] : p < 0.685 ? ['Carbonización', 300 + 1150 * Math.sin(PI * tramo(p, 0.53, 0.685)), 'nitrógeno'] : alto && p < 0.76 ? ['Grafitización', 300 + 2500 * Math.sin(PI * tramo(p, 0.685, 0.76)), 'gas inerte'] : p < 0.76 ? ['Enfriado', 25, 'aire'] : p < 0.85 ? ['Baño de superficie', 25, 'líquido con corriente eléctrica'] : p < 0.94 ? ['Apresto', 25, 'líquido'] : ['Bobinado', 25, 'aire'];

  /* ═════════ filamento, cabello y mecha ═════════ (µm) */
  ESC.filamento = {
    S: 130, cam: [0.62, 1.16], micro: true, rehacer: ['miles'], sombra: 1.8,
    preparar(P) { const R = 3.94 * Math.sqrt(P.miles * 25); this.caja = [150, 90 + R]; this.foco = [0, 32 - R, 0]; },   // encuadra el cabello arriba y la mecha completa abajo
    armar({ G, P, M, pieza, etiq }) {
      const Lg = 250, pelo = K.mat({ color: '#8a5a38', roughness: 0.7, map: K.tex(512, 256, (g, w, h) => { K.fondo(g, w, h, '#fff'); for (let i = 0; i < 46; i++) { const x = i * w / 46; g.strokeStyle = 'rgba(70,35,15,.75)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + 6 * Math.sin(TAU * 4 * y / h + i * 1.7) + 4 * Math.sin(TAU * 2 * y / h + i), y); g.stroke(); } }, [1, 1]) });
      pelo.map.rotation = PI / 2; pieza('cabello', K.cil(G, 35, Lg, pelo, 0, 62, -34, 'x', 35, 48, true)); pieza('cabello', K.cil(G, 34.7, Lg, K.mat({ color: '#9c6a45', roughness: 0.8 }), 0, 62, -34, 'x', 34.7, 48)); const carb = K.fis({ color: '#ffffff', roughness: 0.35, metalness: 0.35, clearcoat: 0.3, bumpMap: K.tex(8, 64, (g, w, h) => { for (let y = 0; y < h; y++) { g.fillStyle = az() < 0.5 ? '#555' : '#bbb'; g.fillRect(0, y, w, 1); } }, [1, 1], true), bumpScale: 0.15 }); carb.bumpMap.rotation = PI / 2;
      const cil = new T.CylinderGeometry(1, 1, 1, 14), uno = pieza('filamento', K.nube(G, 1, cil, carb, '#2b2e32')), Q = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), PI / 2), N = P.miles * 25, pts = []; uno.pon(0, 0, 6, 34, [3.5, Lg, 3.5], Q);
      for (let a = -40; a <= 40; a++) for (let b = -40; b <= 40; b++) pts.push([7.5 * (a + b / 2), 7.5 * 0.866 * b]); pts.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); const R = Math.hypot(...pts[N]), ha = pieza('mecha', K.nube(G, N, cil, carb)), y0 = -12 - R; for (let i = 0; i < N; i++) { pts[i][2] = (az() - 0.5) * 16; pts[i][0] += (az() - 0.5); ha.tinte(i, ['#26292d', '#34383d', '#1f2124'][i % 3]); }
      etiq('Cabello humano: unos 70 µm', 'cabello', V(-70, 92, -20)); etiq('Un filamento de carbono: 7 µm', 'filamento', V(60, 8, 36)); etiq('Mecha de ' + P.miles + 'K: se dibuja 1 de cada 40', 'mecha', V(70, y0, 34), () => llega); let llega = false;
      return (p, t) => { llega = p > 0.15; for (let i = 0; i < N; i++) { const k = st(p * 1.15, i / N * 0.95, i / N * 0.95 + 0.16), [z, y, x] = pts[i]; ha.pon(i, x + (1 - k) * 340, y0 + y + (1 - k) * 40 * Math.sin(i), 20 + z + (1 - k) * 50 * Math.cos(i * 1.7), k > 0.001 ? [3.5, Lg, 3.5] : 0, Q); } };
    },
  };

  /* ═════════ preimpregnado: máquina (cm) o corte ampliado (µm) ═════════ */
  ESC.prepreg = {
    rehacer: ['vistaPre', 'wr', 'fibra'],
    preparar(P) { Object.assign(this, P.vistaPre === 'corte' ? { S: 110, caja: [128, 84], cam: [0.42, 1.2], foco: [0, 0, 0], micro: true, sombra: 1.6 } : { S: 90, caja: [94, 43], cam: [0.24, 1.2], foco: [0, 35, 0], piso: 0, micro: false, sombra: 1.7 }); },
    armar({ G, P, M, pieza, etiq }) {
      if (P.vistaPre === 'corte') {
        const Vf = F.volFibra(P.wr / 100, P.fibra), h = F.espesorCapa(100, P.wr / 100, P.fibra) * 1000, W = 210, D = 130, a = 7 * Math.sqrt(0.9069 / Vf), pts = []; for (let j = 0; (j + 0.5) * a * 0.866 < h; j++) for (let i = 0; i * a < W; i++) { const x = -W / 2 + a * (i + 0.5 + (j % 2) / 2) + (az() - 0.5) * (a - 7) * 0.9, y = -h / 2 + (j + 0.5) * a * 0.866 + (az() - 0.5) * (a - 7) * 0.9; if (x < W / 2 - 3.6 && Math.abs(y) < h / 2 - 3.3) pts.push([x, y]); }
        const cf = K.fis({ color: '#ffffff', roughness: 0.4, metalness: 0.3, clearcoat: 0.3 }), fb = pieza('filamento', K.nube(G, pts.length, new T.CylinderGeometry(3.5, 3.5, 1, 18), cf)), Q = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), PI / 2), L = pts.map(() => D + 6 + az() * 34); pts.forEach(([x, y], i) => { fb.pon(i, x, y, -D / 2 + L[i] / 2, [1, L[i], 1], Q); fb.tinte(i, ['#2a2d31', '#383c41', '#212327'][i % 3]); });
        const re = pieza('resina', K.caja(G, W, h, D, K.fis({ color: '#e0a234', roughness: 0.12, transparent: true, opacity: 0.5, clearcoat: 1, depthWrite: false }), 0, 0, 0)), pa = pieza('papel', K.caja(G, W + 14, 5, D + 10, M.blanco, 0, -h / 2 - 3, 0)); re.renderOrder = 2;
        etiq('Filamentos de 7 µm', 'filamento', V(-40, 10, D / 2 + 14)); etiq('Resina entre los filamentos', 'resina', V(70, h / 2, 10)); etiq('Papel antiadherente', 'papel', V(60, -h / 2 - 3, D / 2 + 4)); etiq('Espesor: ' + (h / 1000).toLocaleString('es-CO', { maximumFractionDigits: 3 }) + ' mm', 'prepreg', V(W / 2, 0, D / 2));
        return (p) => { const k = st(p, 0, 0.8); re.scale.y = Math.max(0.02, k); re.position.y = -h / 2 * (1 - k); };
      }
      const Y = 34, Z = 30, cr = pieza('fileta', K.grupo(G, -84, 0, 0)), bob = []; K.bloque(cr, 24, 66, 2, M.grafito, 0, 34, -19, 1); for (let i = 0; i < 12; i++) { const b = K.grupo(cr, i % 2 ? 6 : -6, 11 + Math.floor(i / 4) * 21, i % 4 < 2 ? -8.5 : 8.5); K.cil(b, 6, 13, M.carbono, 0, 0, 0, 'z'); K.cil(b, 1.6, 16, M.laton, 0, 0, 0, 'z'); bob.push(b); }
      const pe = pieza('peine', K.grupo(G, -52, Y, 0)); K.bloque(pe, 2, 2, 38, M.acero, 0, -5, 0); K.bloque(pe, 2, 2, 38, M.acero, 0, 5, 0); for (let i = 0; i <= 12; i++) K.cil(pe, 0.35, 10, M.acero, 0, 0, -16 + i * 32 / 12); for (const z of [-18, 18]) K.cil(pe, 1.2, Y, M.aceroOsc, 0, -Y / 2, z);
      bob.forEach((b, i) => { const a = V(-84 + b.position.x + 4, b.position.y + 4, b.position.z), c = V(-52, Y, -14.6 + i * 29.3 / 11); K.entre(G, a, c, 0.32, M.carbono, 6); K.entre(G, c, V(-30, Y, c.z), 0.32, M.carbono, 6); });
      const raya = K.tex(256, 64, (g, w, h) => { K.fondo(g, w, h, '#2a2c30'); for (let i = 0; i < 34; i++) { g.fillStyle = `rgba(${az() < 0.5 ? '90,96,104' : '12,13,15'},${0.25 + az() * 0.4})`; g.fillRect(0, az() * h, w, 1 + az() * 2); } g.fillStyle = 'rgba(247,198,0,.9)'; g.fillRect(0, 0, 7, 6); }, [6, 1]), seco = K.mat({ map: raya, roughness: 0.75 }), mojado = K.fis({ map: raya, roughness: 0.18, clearcoat: 1 }), res = K.fis({ color: '#e8b04a', roughness: 0.15, transparent: true, opacity: 0.72, side: T.DoubleSide }), pap = K.mat({ color: '#f5f3ea', roughness: 0.8, side: T.DoubleSide });
      pieza('mecha', K.caja(G, 24, 0.4, Z, seco, -18, Y, 0)); pieza('prepreg', K.caja(G, 84, 0.55, Z, mojado, 36, Y, 0)); const rollo = (id, x, y, r, m, s = 1) => { const g = pieza(id, K.grupo(G, x, y, 0)); K.cil(g, r, Z + 2, m, 0, 0, 0, 'z'); K.cil(g, 1.8, Z + 12, M.acero, 0, 0, 0, 'z'); K.bloque(g, r * 0.6, 0.8, Z + 2.4, M.grafito, r * 0.6, 0, 0, 0.2); g.s = s; return g; }, ru = [];
      ru.push(rollo('pelicula', -26, 63, 8.5, res, 1), rollo('pelicula', -26, 9, 8.5, pap, -1), rollo('papel', 62, 63, 6, pap, 1), rollo('prepreg', 88, 33 - 9, 10.5, M.carbono, 1)); for (const x of [-2, 18]) for (const s of [1, -1]) ru.push(rollo('rodillos-calientes', x, Y + s * 6.5, 6, K.mat({ color: '#c9583a', metalness: 0.6, roughness: 0.35, emissive: '#8a2000', emissiveIntensity: 0.35 }), s)); const film = (a, b, m) => { const q = K.entre(G, V(a[0], a[1], 0), V(b[0], b[1], 0), 1, m, 4); q.geometry.dispose(); q.geometry = new T.BoxGeometry(0.4, Math.hypot(a[0] - b[0], a[1] - b[1]), Z); return q; }; pieza('pelicula', film([-18.5, 60], [-2.4, Y + 0.8], res)); pieza('pelicula', film([-18.5, 12], [-2.4, Y - 0.8], res)); pieza('papel', film([18, Y + 0.9], [56.5, 61], pap));
      pieza('placa-fria', K.bloque(G, 20, 4, Z + 4, K.mat({ color: '#6fa9cf', metalness: 0.6, roughness: 0.35 }), 42, Y - 2.6, 0, 0.8)); for (const x of [-26, 8, 42, 88]) K.bloque(G, 5, x === 88 ? 30 : 72, 2, M.cuerpo, x, x === 88 ? 15 : 36, -21, 0.5); K.bloque(G, 128, 3, 44, M.grafito, 30, 1.5, 0, 1);
      etiq('Bobinas de fibra', 'fileta', V(-84, 62, 19)); etiq('Peine que reparte las mechas', 'peine', V(-52, Y + 5, 19)); etiq('Película de resina', 'pelicula', V(-26, 68, 16)); etiq('Rodillos calientes', 'rodillos-calientes', V(8, Y + 9, 16)); etiq('Papel que se retira', 'papel', V(62, 68, 14)); etiq('Placa fría', 'placa-fria', V(44, Y - 4, 17)); etiq('Rollo de preimpregnado', 'prepreg', V(92, 31, 16));
      return (p, t) => { raya.offset.x = -t * 0.22; ru.forEach((r) => { r.rotation.z = -r.s * t * 0.9; }); bob.forEach((b) => { b.rotation.z = -t * 0.6; }); };
    },
  };

  /* ═════════ epoxi: el endurecedor abre el anillo ═════════ (Å) */
  ESC.epoxi = {
    S: 9, caja: [8.8, 5.6], cam: [0.1, 1.32], foco: [2.5, 1.6, 0], micro: true, giro: 0.04,
    armar({ G, pieza, etiq }) {
      const m = MOL.epoxi(), q = pieza('resina', K.modelo(G, m)), A = m.a.map((x) => [V(...x.p0), V(...x.p1)]), N1 = 11, cO = V(), v = V(); let fase = 0; m.b.forEach((b, i) => { q.ord[i] = b[3]; }); const dic = m.a.findIndex((x, i) => i > 11 && x.e === 'N');
      etiq('Anillo epoxi: tres átomos en tensión', 'resina', () => q.pos[5].clone(), () => fase < 0.45); etiq('Grupo amino del endurecedor', 'endurecedor', () => q.pos[N1].clone(), () => fase < 0.62); etiq('Nuevo enlace C–N', 'red-epoxi', () => cO.copy(q.pos[4]).add(q.pos[N1]).multiplyScalar(0.5).clone(), () => fase > 0.62); etiq('Grupo –OH que queda', 'red-epoxi', () => q.pos[5].clone(), () => fase > 0.7); etiq('El resto de la molécula de resina', 'resina', () => q.pos[0].clone()); etiq('Resto del endurecedor', 'endurecedor', () => q.pos[dic + 1].clone(), () => fase > 0.62);
      return (p, t) => {
        fase = p; const ac = st(p, 0.04, 0.42), ab = st(p, 0.38, 0.64), h = st(p, 0.55, 0.78), tiem = 0.05 * (1 - 0.6 * ab);
        m.a.forEach((x, i) => { v.copy(A[i][0]); if ((x.padre ?? i) >= N1) v.add(cO.set(2.2 * (1 - ac), 1.5 * (1 - ac), 0)); q.pos[i].copy(v).lerp(A[i][1], i === m.hN ? h * 0.5 + ab * 0.5 : ab); q.pos[i].x += tiem * Math.sin(t * 6 + i); q.pos[i].y += tiem * Math.sin(t * 5.2 + i * 1.9); });
        m.b.forEach((b, i) => { const k = b[0] === 5 || b[1] === m.hN ? tramo(h, 0.35, 0.75) : tramo(ab, 0.3, 0.8); q.ord[i] = lerp(b[3], b[2], k); }); q.refresca();
      };
    },
  };

  /* ═════════ red de epoxi y punto de gel ═════════ (grano grueso sobre una red de cuatro brazos) */
  ESC.redEpoxi = {
    S: 15, caja: [13, 9.6], cam: [0.5, 1.15], foco: [0, 0, 0], micro: true, giro: 0.06, rehacer: ['Te', 'te'],
    armar({ G, P, M, pieza, etiq }) {
      const nd = [], id = new Map(), U = 3.3, cx = [6, 4, 4], base = [[0, 0, 0], [0, 2, 2], [2, 0, 2], [2, 2, 0], [1, 1, 1], [1, 3, 3], [3, 1, 3], [3, 3, 1]]; for (let i = 0; i < cx[0]; i++) for (let j = 0; j < cx[1]; j++) for (let k = 0; k < cx[2]; k++) base.forEach((b, w) => { const c = [4 * i + b[0], 4 * j + b[1], 4 * k + b[2]]; id.set(c.join(), nd.length); nd.push({ c, a: w < 4, p: V(...c.map((x, q) => (x / 4 - cx[q] / 2 + 0.12) * U + (az() - 0.5) * 0.42)) }); });
      const en = []; nd.forEach((o, i) => { if (o.a) for (const d of [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]) { const j = id.get(o.c.map((x, q) => x + d[q]).join()); if (j != null) en.push({ i, j, u: [az(), az()], d: V(az() - 0.5, az() - 0.5, az() - 0.5).normalize() }); } });
      const no = pieza('endurecedor', K.nube(G, nd.length, K.ESF, M.atomo, '#2f5fe0')), va = pieza('resina', K.nube(G, en.length, K.VAR, M.liso)), af = F.curaEpoxi(P.Te, P.te), padre = nd.map((_, i) => i), raiz = (i) => { while (padre[i] !== i) i = padre[i] = padre[padre[i]]; return i; }, q = new T.Quaternion(), d = V(), Y = V(0, 1, 0), m = V(); let ant = -1, gr = 0; G.userData.mayor = () => gr;
      etiq('Endurecedor: hasta cuatro brazos', 'endurecedor', () => nd[40].p); etiq('Resina: dos extremos que reaccionan', 'resina', () => nd[en[300].i].p.clone().add(nd[en[300].j].p).multiplyScalar(0.5)); etiq('La molécula más grande, en rojo', 'red-epoxi', () => nd[Math.max(0, padre.findIndex((_, i) => raiz(i) === may))].p, () => gr > 0.3); let may = 0;
      return (p, t) => {
        const a = F.curaEpoxi(P.Te, P.te * p), f = Math.round(a * 400); if (f !== ant) {
          ant = f; padre.forEach((_, i) => { padre[i] = i; }); for (const e of en) { e.n = (e.u[0] < a) + (e.u[1] < a); if (e.n === 2) padre[raiz(e.i)] = raiz(e.j); } const c = {}; nd.forEach((_, i) => { const r = raiz(i); c[r] = (c[r] || 0) + 1; }); may = +Object.keys(c).reduce((x, y) => c[y] > c[x] ? y : x); gr = c[may] / nd.length; nd.forEach((_, i) => no.tinte(i, raiz(i) === may && c[may] > 12 ? '#c8102e' : '#2f5fe0')); en.forEach((e, i) => va.tinte(i, e.n === 2 && raiz(e.i) === may && c[may] > 12 ? '#ef5a3a' : e.n ? '#e2b25a' : '#cfc7b2'));
        }
        nd.forEach((o, i) => no.pon(i, o.p.x, o.p.y, o.p.z, 0.2)); en.forEach((e, i) => { const A = nd[e.i].p, B = nd[e.j].p; d.subVectors(B, A); const L = d.length(); m.addVectors(A, B).multiplyScalar(0.5); if (e.n < 2) { const w = e.n ? 0.55 : 1; d.normalize().addScaledVector(e.d, w * 0.9).normalize(); m.addScaledVector(e.d, 0.3 * w + 0.05 * Math.sin(t * 2 + i)); } else d.normalize(); q.setFromUnitVectors(Y, d); va.pon(i, m.x, m.y, m.z, [0.075, L * (e.n === 2 ? 1 : 0.72), 0.075], q); });
      };
    },
  };

  /* ═════════ la cuerda por dentro: cadenas de nailon (Å) o estructura (mm ×100) ═════════ */
  ESC.cuerda = {
    S: 120, caja: [150, 78], cam: [0.5, 1.15], foco: [0, 0, 0], micro: true, rehacer: ['vistaCuerda', 'cuerda', 'calibre'],
    preparar(P) { Object.assign(this, P.vistaCuerda === 'cadenas' ? { S: 16, caja: [17, 9.4], cam: [0.2, 1.25], giro: 0.04 } : { S: 130, caja: [168, 92], cam: [0.55, 1.14], giro: 0 }); },
    armar({ G, P, M, pieza, etiq }) {
      if (P.vistaCuerda === 'cadenas') {
        const m = MOL.nailon(2, 4), q = pieza('cuerda', K.modelo(G, m)), ini = m.a.map((x) => V(...x.p)), N = 7, pu = pieza('puente-h', K.nube(G, m.hb.length * N, K.ESF, M.atomo, '#c8102e')), v = V(), hb = m.hb[Math.floor(m.hb.length / 2)];
        etiq('Puente de hidrógeno', 'puente-h', () => q.pos[hb[0]].clone().add(q.pos[hb[1]]).multiplyScalar(0.5), () => jun > 0.9); etiq('Grupo amida: N–H y C=O', 'cuerda', () => q.pos[hb[1]].clone()); etiq('Cadena de nailon 6,6', 'cuerda', () => q.pos[2].clone()); let jun = 0;
        return (p, t) => { jun = st(p, 0.05, 0.6); m.a.forEach((x, i) => { const s = (x.u - 1.5) * 3.4 * (1 - jun); q.pos[i].copy(ini[i]); q.pos[i].y -= s; q.pos[i].x += (x.u % 2 ? 1 : -1) * 3.2 * (1 - jun); q.pos[i].z += 0.06 * Math.sin(t * 4 + i) + (1 - jun) * 0.8 * Math.sin(ini[i].x * 0.5 + x.u * 2); }); q.refresca(); const k = tramo(p, 0.6, 0.8); m.hb.forEach(([a, b], i) => { for (let j = 0; j < N; j++) { v.lerpVectors(q.pos[a], q.pos[b], 0.22 + 0.5 * j / (N - 1)); pu.pon(i * N + j, v.x, v.y, v.z, 0.085 * k); } }); };
      }
      const R = P.calibre * 50, L = 300, X = (x) => x - L / 2, Q = new T.Quaternion(), ny = K.fis({ color: '#ffffff', roughness: 0.3, clearcoat: 0.6 }), cil = new T.CylinderGeometry(1, 1, 1, 12), X1 = V(0, 1, 0), tipo = P.cuerda;
      /* hilos trenzados: nh hilos en anillos, con torsión, entre x0 y x1 */
      const hilos = (id, pts, r, x0, x1, paso, col, ns = 46) => { const nb = pieza(id, K.nube(G, pts.length * ns, cil, ny)), a = V(), b = V(), h = (x1 - x0) / ns; pts.forEach(([rr, f], i) => { for (let s = 0; s < ns; s++) { const x = x0 + s * h, w = (x) => f + x / paso * TAU; a.set(x, rr * Math.cos(w(x)), rr * Math.sin(w(x))); b.set(x + h * 1.04, rr * Math.cos(w(x + h * 1.04)), rr * Math.sin(w(x + h * 1.04))); const l = a.distanceTo(b); Q.setFromUnitVectors(X1, b.clone().sub(a).normalize()); nb.pon(i * ns + s, X((a.x + b.x) / 2), (a.y + b.y) / 2, (a.z + b.z) / 2, [r, l, r], Q); nb.tinte(i * ns + s, typeof col === 'function' ? col(i) : col); } }); return nb; };
      const cara = (s, C, f) => { const t = K.tex(512, 512, (g, w) => { const e = w / 2 / R; K.fondo(g, w, w, f); C.forEach(([y, z, r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2 - s * z * e, w / 2 - y * e, r * e, 0, TAU); g.fill(); g.strokeStyle = 'rgba(95,70,30,.55)'; g.lineWidth = 3; g.stroke(); }); }); K.pon(G, new T.CircleGeometry(R, 48), K.mat({ map: t, roughness: 0.5 }), s * (L / 2 + 0.4), 0, 0).rotation.y = s * PI / 2; };   // cara plana del corte con cada hilo dibujado
      const gruesos = (id, pts, r, x0, paso, col) => { const g = pieza(id, K.grupo(G)), cl = [new T.Plane(V(-1, 0, 0), L / 2), new T.Plane(V(1, 0, 0), L / 2)], a0 = x0 ? x0 : -30, en = ([rr, f], x) => { const w = f + x / paso * TAU; return [X(x), rr * Math.cos(w), rr * Math.sin(w)]; }; pts.forEach((q, i) => { const m = K.fis({ color: col(i), roughness: 0.3, clearcoat: 0.6, clippingPlanes: cl }), c = Array.from({ length: 41 }, (_, s) => en(q, lerp(a0, L + 30, s / 40))); K.tubo(g, c, r, m, 120, 14); if (x0) K.pon(g, new T.CircleGeometry(r, 16), m, ...c[0]).rotation.y = -PI / 2; }); return (x) => pts.map((q, i) => [...en(q, x).slice(1), r, col(i)]); };
      const anillos = (Rm, r) => { const o = []; for (let k = 0; k * 2.1 * r <= Rm - r; k++) { const c = k ? Math.floor(TAU * k * 2.1 * r / (2.1 * r)) : 1; for (let i = 0; i < c; i++) o.push([k * 2.1 * r, i / c * TAU + k]); } return o; }, capa = (id, r, x0, x1, m) => pieza(id, K.cil(G, r, x1 - x0, m, X((x0 + x1) / 2), 0, 0, 'x', r, 64, true)), funda = K.fis({ color: '#f4efdc', roughness: 0.18, clearcoat: 1, side: T.DoubleSide }), pu = K.fis({ color: '#e9b95a', roughness: 0.2, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide });
      if (tipo === 'multi') { hilos('filamentos-nailon', anillos(R * 0.9, 3.1), 3, 0, 300, 420, (i) => ['#fbfaf4', '#ece7d6', '#f5f1e4'][i % 3], 22); capa('poliuretano', R * 0.94, 78, 300, pu); capa('recubrimiento', R, 165, 300, funda); etiq('Filamentos muy finos de nailon', 'filamentos-nailon', V(X(30), 10, R * 0.8)); etiq('Poliuretano que los une', 'poliuretano', V(X(120), R * 0.8, 10)); }
      else if (tipo === 'nucleo') { pieza('nucleo-cuerda', K.cil(G, R * 0.62, 300, K.fis({ color: '#f8f6ec', roughness: 0.25, clearcoat: 0.8 }), 0, 0, 0, 'x', R * 0.62, 48)); const h = gruesos('filamentos-nailon', Array.from({ length: 16 }, (_, i) => [R * 0.77, i / 16 * TAU]), R * 0.15, 70, 210, (i) => i % 4 ? '#efe9d6' : '#d8bd78'); cara(1, [[0, 0, R * 0.62, '#f8f6ec'], ...h(L)], '#f4efdc'); capa('recubrimiento', R, 175, 300, funda); etiq('Núcleo macizo de nailon', 'nucleo-cuerda', V(X(30), 0, R * 0.62)); etiq('Hilos enrollados', 'filamentos-nailon', V(X(120), R * 0.8, 10)); }
      else if (tipo === 'mono') { pieza('nucleo-cuerda', K.cil(G, R * 0.96, 300, K.fis({ color: '#f3e7a6', roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.92 }), 0, 0, 0, 'x', R * 0.96, 64)); capa('recubrimiento', R, 175, 300, funda); etiq('Un solo filamento grueso', 'nucleo-cuerda', V(X(60), R * 0.7, R * 0.7)); }
      else if (tipo === 'tripa') { const h = gruesos('filamentos-nailon', Array.from({ length: 7 }, (_, i) => i ? [R * 0.6, i / 6 * TAU] : [0, 0]), R * 0.37, 0, 260, (i) => ['#e6cf9a', '#d9be84', '#efdcb0'][i % 3]); cara(1, h(L), '#ecd9a8'); cara(-1, h(0), '#ecd9a8'); capa('recubrimiento', R * 1.02, 190, 300, K.fis({ color: '#ecd9a8', roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.75, side: T.DoubleSide })); etiq('Cintas de colágeno retorcidas', 'filamentos-nailon', V(X(60), R * 0.8, 10)); }
      etiq('Recubrimiento liso', 'recubrimiento', V(X(250), R * 0.72, R * 0.7)); etiq('Calibre: ' + P.calibre.toLocaleString('es-CO', { minimumFractionDigits: 2 }) + ' mm', 'cuerda', V(X(300), 0, 0)); return (p) => { G.rotation.x = p * PI * 1.2; };
    },
  };
})(window);
