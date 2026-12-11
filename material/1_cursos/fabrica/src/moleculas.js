/* Constructor de moléculas (Å). Cada molécula es { a: [{ e, p, u }], b: [[i, j, orden]] }. Sin Three.js: se prueba en Node. */
(function (root) {
  'use strict';
  /* Z, masa, enlaces usuales, radio covalente y de Van der Waals (pm), capas de electrones, color */
  const ELEM = {
    H: { n: 'Hidrógeno', Z: 1, A: 1, m: 1.008, v: 1, rc: 31, rw: 110, k: [1], c: '#f5f7f6' },
    C: { n: 'Carbono', Z: 6, A: 12, m: 12.011, v: 4, rc: 76, rw: 170, k: [2, 4], c: '#4a4e54' },
    N: { n: 'Nitrógeno', Z: 7, A: 14, m: 14.007, v: 3, rc: 71, rw: 155, k: [2, 5], c: '#2f5fe0' },
    O: { n: 'Oxígeno', Z: 8, A: 16, m: 15.999, v: 2, rc: 66, rw: 152, k: [2, 6], c: '#dd2c2c' },
    Al: { n: 'Aluminio', Z: 13, A: 27, m: 26.982, v: 3, rc: 121, rw: 184, k: [2, 8, 3], c: '#a9b4bd' },
    Si: { n: 'Silicio', Z: 14, A: 28, m: 28.085, v: 4, rc: 111, rw: 210, k: [2, 8, 4], c: '#c8a071' },
    S: { n: 'Azufre', Z: 16, A: 32, m: 32.06, v: 2, rc: 105, rw: 180, k: [2, 8, 6], c: '#f2c318' },
    Ti: { n: 'Titanio', Z: 22, A: 48, m: 47.867, v: 4, rc: 160, rw: 215, k: [2, 8, 10, 2], c: '#8d97a5' },
    Zn: { n: 'Zinc', Z: 30, A: 64, m: 65.38, v: 2, rc: 122, rw: 139, k: [2, 8, 18, 2], c: '#7d80b0' },
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.sqrt(dot(a, a)), uni = (a) => mul(a, 1 / (len(a) || 1)), dist = (a, b) => len(sub(a, b)), RAD = Math.PI / 180;
  const otro = (u) => uni(cruz(u, Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
  /* Átomo D unido a C: distancia, ángulo B-C-D y diedro A-B-C-D */
  function poner(a, b, c, r, ang, die) {
    const bc = uni(sub(c, b)); let n = cruz(sub(b, a), bc); n = len(n) < 1e-6 ? otro(bc) : uni(n);
    const m = cruz(n, bc), s = Math.sin(ang * RAD), q = [-r * Math.cos(ang * RAD), r * s * Math.cos(die * RAD), r * s * Math.sin(die * RAD)];
    return add(c, add(mul(bc, q[0]), add(mul(m, q[1]), mul(n, q[2]))));
  }
  const nueva = () => ({ a: [], b: [] });
  const at = (m, e, p, u = 0) => m.a.push({ e, p, u }) - 1, en = (m, i, j, o = 1) => { m.b.push([i, j, o]); };
  const vecinos = (m, i) => m.b.filter((b) => (b[0] === i || b[1] === i) && b[2] > 0).map((b) => [b[0] === i ? b[1] : b[0], b[2]]);
  const LH = { C: 1.09, N: 1.01, O: 0.96 };
  /* Completa con hidrógenos las valencias libres de C, N y O respetando la geometría (sp³ tetraédrica, sp² plana) */
  function hidrogenar(m, planos = []) {
    const n0 = m.a.length;
    for (let i = 0; i < n0; i++) {
      const A = m.a[i]; if (!LH[A.e]) continue;
      const v = vecinos(m, i), h = Math.round(ELEM[A.e].v - v.reduce((s, q) => s + q[1], 0)); if (h <= 0) continue;
      const sp2 = v.some((q) => q[1] >= 1.5) || planos.includes(i), u = v.map((q) => uni(sub(m.a[q[0]].p, A.p))), dir = [];
      if (u.length === 3) dir.push(mul(uni(add(u[0], add(u[1], u[2]))), -1));
      else if (u.length === 2) {
        const b = mul(uni(add(u[0], u[1])), -1), n = uni(cruz(u[0], u[1]));
        if (sp2 || h === 1 && A.e === 'N') dir.push(b); else for (const s of [1, -1]) dir.push(add(mul(b, Math.cos(54.75 * RAD)), mul(n, s * Math.sin(54.75 * RAD))));
      } else if (u.length === 1) {
        const j = v[0][0], w = vecinos(m, j).map((q) => q[0]).find((q) => q !== i), ref = w == null ? add(m.a[j].p, otro(u[0])) : m.a[w].p;
        for (const d of sp2 ? [0, 180] : [180, 60, -60]) dir.push(sub(poner(ref, m.a[j].p, A.p, 1, sp2 ? 120 : 109.5, d), A.p));
      }
      for (let k = 0; k < h && k < dir.length; k++) { const q = at(m, 'H', add(A.p, mul(dir[k], LH[A.e])), A.u); m.a[q].padre = i; en(m, i, q); }
    }
    return m;
  }
  const recorta = (m, ok) => { const map = new Map(); const a = m.a.filter((x, i) => ok(x) && map.set(i, map.size)); a.forEach((x) => { if (x.padre != null) x.padre = map.get(x.padre); }); return { a, b: m.b.filter((b) => map.has(b[0]) && map.has(b[1])).map((b) => [map.get(b[0]), map.get(b[1]), b[2]]) }; };
  /* Centra y alinea el eje extremo-extremo con X */
  function alinear(m, i, j) {
    const X = uni(sub(m.a[j].p, m.a[i].p)), c = mul(m.a.reduce((s, x) => add(s, x.p), [0, 0, 0]), 1 / m.a.length);
    let best = null; for (const x of m.a) { const d = sub(x.p, c), q = sub(d, mul(X, dot(d, X))); if (!best || len(q) > len(best)) best = q; }
    const Y = uni(best), Z = cruz(X, Y); for (const x of m.a) { const d = sub(x.p, c); x.p = [dot(d, X), dot(d, Y), dot(d, Z)]; } return m;
  }

  /* Cadena de n eslabones de isopreno. cis = caucho natural, trans = gutapercha.
     Devuelve dos estados con los mismos átomos: 0 = monómeros sueltos (C=C–C=C), 1 = cadena (C–C=C–C). */
  function poliisopreno(n, tipo = 'cis') {
    const m = nueva(), P = []; const S = tipo === 'cis' ? 111 : 112, D = tipo === 'cis' ? 0 : 180, N = n + 2;
    let a = [0, 0, 0], b = [1.54, 0, 0], c = [2.1, 1.4, 0]; P.push(a, b, c);
    for (let k = 0; P.length < 4 * N + 3; k++) {
      const s = k % 2 ? -1 : 1;                                          // a = C3', b = C4', c = C1 → C2, C3, C4, C1
      for (const [r, ang, die] of [[1.51, 112, 180], [1.34, 123, s * S], [1.50, 127, D], [1.54, 112, (tipo === 'cis' ? s : -s) * S]].slice(0, 4)) { const d = poner(a, b, c, r, ang, die); P.push(d); a = b; b = c; c = d; }
    }
    for (let u = 0; u < N; u++) {
      const q = [0, 1, 2, 3].map((k) => at(m, 'C', P[2 + 4 * u + k], u)), [c1, c2, c3, c4] = q;
      const me = at(m, 'C', add(m.a[c2].p, mul(uni(add(uni(sub(m.a[c1].p, m.a[c2].p)), uni(sub(m.a[c3].p, m.a[c2].p)))), -1.5)), u);
      en(m, c1, c2, 1); en(m, c2, c3, 2); en(m, c3, c4, 1); en(m, c2, me, 1); if (u) en(m, c1 - 2, c1, 1);
    }
    hidrogenar(m); const r = recorta(m, (x) => x.u > 0 && x.u < N - 1); r.a.forEach((x) => { x.u--; });
    alinear(r, r.a.findIndex((x) => x.u === 0), r.a.findIndex((x) => x.u === n - 1));
    return monomeros(r, (i, j) => { const [p, q] = [i % 5, j % 5]; return p === 0 && q === 1 || p === 2 && q === 3 ? 2 : 1; }, 5 * n);
  }
  /* Estado «monómero»: mismos carbonos, otro reparto de dobles enlaces e hidrógenos recolocados */
  function monomeros(r, orden, pesados) {
    const m = { a: r.a.slice(0, pesados).map((x) => ({ ...x })), b: r.b.filter((b) => b[0] < pesados && b[1] < pesados && r.a[b[0]].u === r.a[b[1]].u).map((b) => [b[0], b[1], orden(b[0], b[1], b[2])]) };
    hidrogenar(m); r.a.forEach((x, i) => { x.p1 = x.p; x.p0 = x.p; if (i >= pesados) { const mios = m.a.filter((y) => y.padre === x.padre), k = r.a.slice(pesados, i).filter((y) => y.padre === x.padre).length; x.p0 = (mios[k] || x).p; } });
    r.b = r.b.map((b) => { const q = m.b.find((c) => c[0] === b[0] && c[1] === b[1]); return [b[0], b[1], b[2], b[1] >= pesados ? 1 : q ? q[2] : 0]; });   // [i, j, orden final, orden inicial]
    return r;
  }
  /* Caucho butilo: isobutileno con un isopreno intercalado (en la realidad, uno por cada 50 a 100) */
  function butilo(n, donde) {
    const m = nueva(); let a = [0, 0, 0], b = [1.54, 0, 0], c = [2.2, 1.4, 0]; const pesados = [], sig = (r, g, d) => { const p = poner(a, b, c, r, g, d); a = b; b = c; c = p; return p; };
    let ant = null; const N = n + 2;
    for (let u = 0; u < N; u++) {
      const iso = u === donde + 1, c1 = at(m, 'C', sig(1.55, 113, 165), u); if (ant != null) en(m, ant, c1);
      const c2 = at(m, 'C', sig(1.55, 124, iso ? 180 : 165), u); en(m, c1, c2);
      if (iso) { const c3 = at(m, 'C', sig(1.34, 123, 120), u), c4 = at(m, 'C', sig(1.50, 125, 180), u); en(m, c2, c3, 2); en(m, c3, c4); ant = c4; m.a[c2].iso = 1; } else ant = c2;
      pesados.push(c2);
    }
    for (const i of pesados) {
      const v = vecinos(m, i), u = v.map((q) => uni(sub(m.a[q[0]].p, m.a[i].p))); if (u.length < 2) continue; const bi = mul(uni(add(u[0], u[1])), -1), q = uni(cruz(u[0], u[1]));
      for (const s of m.a[i].iso ? [0] : [1, -1]) { const d = s ? add(mul(bi, 0.577), mul(q, 0.816 * s)) : bi; en(m, i, at(m, 'C', add(m.a[i].p, mul(d, 1.53)), m.a[i].u)); }
    }
    hidrogenar(m); const r = recorta(m, (x) => x.u > 0 && x.u < N - 1); r.a.forEach((x) => { x.u--; x.p0 = x.p1 = x.p; }); alinear(r, 0, r.a.findIndex((x) => x.u === n - 1));
    r.a.forEach((x) => { x.p0 = x.p1 = x.p; }); r.b = r.b.map((b) => { const A = r.a[b[0]], B = r.a[b[1]]; return [b[0], b[1], b[2], A.u !== B.u ? 0 : b[2]]; }); return r;
  }
  /* Anillo S₈ en corona: S–S 2,055 Å y 107,8° */
  function s8() { const m = nueva(); for (let i = 0; i < 8; i++) at(m, 'S', [2.348 * Math.cos(i * Math.PI / 4), 2.348 * Math.sin(i * Math.PI / 4), i % 2 ? 0.498 : -0.498]); for (let i = 0; i < 8; i++) en(m, i, (i + 1) % 8); return m; }
  /* Puente de x azufres entre dos puntos: se relaja con resortes de enlace y de ángulo */
  function puente(A, B, x) {
    const p = [A]; for (let i = 1; i <= x; i++) { const k = i / (x + 1); p.push([A[0] + (B[0] - A[0]) * k + (i % 2 ? 0.8 : -0.8), A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k + 1.4 * Math.sin(Math.PI * k) + 0.3 * (i % 3)]); } p.push(B);
    const L = (i) => i === 0 || i === x ? 1.82 : 2.05;
    for (let it = 0; it < 4000; it++) {
      const tira = (i, j, d, k) => { const q = sub(p[j], p[i]), l = len(q), f = mul(q, k * (l - d) / l); if (i > 0 && i <= x) p[i] = add(p[i], f); if (j > 0 && j <= x) p[j] = sub(p[j], f); };
      for (let i = 0; i <= x; i++) tira(i, i + 1, L(i), 0.35);
      for (let i = 0; i < x; i++) tira(i, i + 2, 2 * (L(i) + L(i + 1)) / 2 * Math.sin(52 * RAD), 0.06);
    }
    return p.slice(1, -1);
  }

  /* Poliacrilonitrilo y su transformación en escalera. Estados: m (monómeros), c (cadena), e (escalera). Átomos por eslabón: Cb, Ca, Cn, N, HCb, HCa1, HCa2 */
  function pan(n) {
    const m = nueva(), a1 = 2.553, a2 = 2.425, x0 = (n - 0.5) / 2;
    for (let i = 0; i < n; i++) {
      const X = (k, a) => (i + k - x0) * a, Cb = [X(0, a1), 0.7, 0], Ca = [X(0.5, a1), 1.56, 0], d = [0, -0.577, 0.816], Cn = add(Cb, mul(d, 1.47)), N = add(Cn, mul(d, 1.16));
      const q = [['C', Cb, [X(0, a2), 0.7, 0]], ['C', Ca, [X(0.5, a2), 1.4, 0]], ['C', Cn, [X(0, a2), -0.7, 0]], ['N', N, [X(0.5, a2), -1.4, 0]],
        ['H', add(Cb, [0, -0.629, -0.889]), null], ['H', add(Ca, [0, 0.629, 0.889]), [X(0.5, a2), 2.49, 0]], ['H', add(Ca, [0, 0.629, -0.889]), null]];
      const b = m.a.length; q.forEach(([e, c, r]) => { const k = at(m, e, c, i); m.a[k].c = c; m.a[k].r = r; m.a[k].m = c; });
      /* monómero: CH2=CH–C≡N plano */
      m.a[b + 4].m = add(Cb, mul(uni(add(uni(sub(Cb, Ca)), uni(sub(Cb, Cn)))), 1.09)); const n1 = uni(cruz(sub(Cb, Ca), sub(Cn, Cb)));
      const eje = uni(sub(Ca, Cb)), lat = uni(cruz(n1, eje)); m.a[b + 5].m = add(Ca, add(mul(eje, 0.545), mul(lat, 0.944))); m.a[b + 6].m = add(Ca, add(mul(eje, 0.545), mul(lat, -0.944)));
      /* [i, j, monómero, cadena, escalera] */
      for (const z of [[b, b + 1, 2, 1, 2], [b, b + 2, 1, 1, 1], [b + 2, b + 3, 3, 3, 2], [b, b + 4, 1, 1, 0], [b + 1, b + 5, 1, 1, 1], [b + 1, b + 6, 1, 1, 0]]) m.b.push(z);
      if (i) { m.b.push([b - 6, b, 0, 1, 1]); m.b.push([b - 4, b + 2, 0, 0, 1]); }
    }
    return m;
  }
  /* Lámina de grafeno: filas en zigzag a lo largo de X. C–C 1,42 Å */
  function grafeno(nx, filas) {
    const d = 1.42, a = d * Math.sqrt(3), m = nueva(), id = {};
    for (let f = 0; f < filas; f++) for (let i = 0; i < 2 * nx; i++) { const alto = (i + f) % 2 === 0; id[f + ',' + i] = at(m, 'C', [(i / 2 - (nx - 0.5) / 2) * a, ((filas - 1) / 2 - f) * 1.5 * d + (alto ? d / 4 : -d / 4), 0], f); }
    for (let f = 0; f < filas; f++) for (let i = 0; i < 2 * nx; i++) { if (i) en(m, id[f + ',' + (i - 1)], id[f + ',' + i], 1.33); if (f + 1 < filas && (i + f) % 2 === 1) en(m, id[f + ',' + i], id[(f + 1) + ',' + i], 1.33); }
    return m;
  }

  /* Curado epoxi: el grupo amino de la dicianodiamida abre el anillo epoxi. Estados p0 (antes) y p1 (después), con los mismos átomos */
  function epoxi() {
    const esqueleto = (abierto) => {
      const P = [[-1.4, 0, 0], [0, 0, 0]]; P.push([0.6, 1.25, 0]);                   // C aromático, O, CH2
      P.push(poner(P[0], P[1], P[2], 1.51, 110, 180));                                // CH
      P.push(poner(P[1], P[2], P[3], abierto ? 1.53 : 1.47, abierto ? 111 : 119, 180)); // CH2
      P.push(abierto ? poner(P[1], P[2], P[3], 1.43, 109, 60) : (() => { const a = P[3], b = P[4], c = mul(add(a, b), 0.5), n = uni(cruz(sub(b, a), sub(P[2], a))), t = uni(cruz(n, sub(b, a))); return add(c, add(mul(t, -0.62), mul(n, 1.06))); })());   // O
      return P;
    };
    const arma = (P, ab) => {
      const m = nueva(); ['C', 'O', 'C', 'C', 'C', 'O'].forEach((e, i) => at(m, e, P[i]));
      const A = P[0], dx = uni(sub(P[0], P[1])), lat = [0, 1, 0]; const anillo = [0];                      // fenilo
      for (let k = 1; k < 6; k++) { const t = k * 60 * RAD, c = add(A, mul(dx, 1.4)); anillo.push(at(m, 'C', add(c, add(mul(dx, -1.4 * Math.cos(t)), mul(lat, 1.4 * Math.sin(t)))))); }
      anillo.forEach((q, k) => en(m, q, anillo[(k + 1) % 6], k % 2 ? 1 : 2));
      en(m, 0, 1); en(m, 1, 2); en(m, 2, 3); en(m, 3, 4); en(m, 3, 5); if (!ab) en(m, 4, 5);
      const N1 = ab ? poner(P[2], P[3], P[4], 1.46, 111, 180) : add(P[4], [4.1, 1.6, 0.4]);
      const n1 = at(m, 'N', N1), eje = ab ? null : [1, 0.15, 0], c = at(m, 'C', ab ? poner(P[3], P[4], N1, 1.35, 122, 180) : add(N1, mul(uni(eje), 1.35)));
      const n2 = at(m, 'N', poner(P[4], N1, m.a[c].p, 1.34, 118, 180)), n3 = at(m, 'N', poner(P[4], N1, m.a[c].p, 1.32, 121, 0)), c2 = at(m, 'C', poner(N1, m.a[c].p, m.a[n3].p, 1.33, 119, 180)), n4 = at(m, 'N', poner(m.a[c].p, m.a[n3].p, m.a[c2].p, 1.16, 178, 180));
      if (ab) en(m, 4, n1); en(m, n1, c); en(m, c, n2); en(m, c, n3, 2); en(m, n3, c2); en(m, c2, n4, 3);
      m.a[0].ext = 1; return hidrogenar(m, [n1, n2]);
    };
    const m0 = arma(esqueleto(false), false), m1 = arma(esqueleto(true), true), pes = m0.a.length - m0.a.filter((x) => x.e === 'H').length;
    /* el hidrógeno que sobra en el N pasa al O */
    const hN = m0.a.findIndex((x, i) => i >= pes && x.padre === 11 && m0.a.slice(pes, i).some((y) => y.padre === 11)), usados = new Set();
    m0.a.forEach((x, i) => { x.p0 = x.p; if (i < pes) { x.p1 = m1.a[i].p; return; } const pad = i === hN ? 5 : x.padre, j = m1.a.findIndex((y, k) => k >= pes && y.padre === pad && !usados.has(k)); usados.add(j); x.p1 = m1.a[j].p; });
    m0.b = m0.b.map((b) => { const cierra = b[0] === 4 && b[1] === 5, salta = b[1] === hN; return [b[0], b[1], cierra || salta ? 0 : b[2], b[2]]; }); m0.b.push([4, 11, 1, 0], [5, hN, 1, 0]);
    m0.hN = hN; return m0;
  }
  /* Nailon 6,6: cadenas planas unidas por puentes de hidrógeno N–H···O */
  function nailon(unidades, cadenas) {
    const m = nueva(), e = 1.229, h = 0.43, sep = 4.95, hb = [], T = 'NCCCCCCNcCCCCc', L = 14 * unidades;
    for (let k = 0; k < cadenas; k++) {
      const Y = ((cadenas - 1) / 2 - k) * sep, id = [];
      for (let i = 0; i < L; i++) {
        const t = T[i % 14], s = i % 2 ? -1 : 1, x = (i - k - (L - cadenas) / 2) * e, q = at(m, t === 'N' ? 'N' : 'C', [x, Y + s * h, 0], k); id.push(q); if (i) en(m, id[i - 1], q);
        if (t === 'c') { const o = at(m, 'O', [x, Y + s * (h + 1.23), 0], k); en(m, q, o, 2); m.a[o].i = i - k; }
        if (t === 'N') { const g = at(m, 'H', [x, Y + s * (h + 1.01), 0], k); en(m, q, g); m.a[g].i = i - k; m.a[g].nh = s; }
        if (t === 'C') for (const z of [1, -1]) en(m, q, at(m, 'H', [x, Y + s * (h + 0.63), z * 0.89], k));
      }
    }
    m.a.forEach((x, i) => { if (x.nh) m.a.forEach((y, j) => { if (y.e === 'O' && Math.abs(y.u - x.u) === 1 && dist(x.p, y.p) < 2.4) hb.push([i, j]); }); });
    m.hb = hb; return m;
  }

  const api = { ELEM, poner, hidrogenar, poliisopreno, butilo, s8, puente, pan, grafeno, epoxi, nailon, vecinos, dist, nueva, at, en };
  root.MOL = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
