def sub(p, a, b):
    t = open(p, encoding='utf8').read()
    assert a in t, (p, a)
    open(p, 'w', encoding='utf8', newline='').write(t.replace(a, b, 1))

sub('src/core/35-draw.js', "      cd.text(v, m, EM.fix(Math.abs(N[k]) < 1e-9 ? 0 : N[k], o.dec === undefined ? 1 : o.dec), { size: 11, mono: true });\n    });\n",
    "      cd.tag(v, m, EM.fix(Math.abs(N[k]) < 1e-9 ? 0 : N[k], o.dec === undefined ? 1 : o.dec));\n    });\n")
sub('src/core/35-draw.js', "  /* Armadura: colorea",
    """  /* Cifra sobre fondo opaco, legible encima de una barra gruesa */
  cd.tag = function (v, p, str) {
    const ctx = v.ctx, q = v.P(p), w = EM.textWidth(ctx, str, { size: 11, mono: true }) + 6;
    ctx.save();
    ctx.fillStyle = EM.col('--surface');
    ctx.fillRect(q[0] - w / 2, q[1] - 8, w, 15);
    ctx.restore();
    cd.text(v, p, str, { size: 11, mono: true, halo: false });
  };
  /* Armadura: colorea""")
sub('src/chapters/15-armaduras3d.js', "cd.text(v, [nodes[i][0] + (nodes[j][0] - nodes[i][0]) * t, nodes[i][1] + (nodes[j][1] - nodes[i][1]) * t], EM.fix(K.N[k], 2), { size: 11, mono: true });",
    "cd.tag(v, [nodes[i][0] + (nodes[j][0] - nodes[i][0]) * t, nodes[i][1] + (nodes[j][1] - nodes[i][1]) * t], EM.fix(K.N[k], 2));")
sub('src/chapters/14-secciones.js', "cd.text(v, m, EM.fix(J.N[i], 1), { size: 12, mono: true, weight: 700, align: 'left' });", "cd.tag(v, [m[0] + 0.5, m[1]], EM.fix(J.N[i], 1));")
sub('src/chapters/25-friccion.js', "{ x0: -1.8, x1: 1.8, y0: -0.4, y1: 2.2 }", "{ x0: -1.8, x1: 1.8, y0: -1, y1: 2.2 }")
sub('src/chapters/25-friccion.js', "{ x0: -1.4, x1: 6, y0: -0.8, y1: 5.4 }", "{ x0: -1.4, x1: 6, y0: -1.8, y1: 5.4 }")
sub('src/chapters/22-internas.js', "cd.force(bot, [p.x, q.V > 0 ? 0.65 : -0.65], [0, -q.V > 0 ? 1.3 : -1.3], 1, { color: '--c3', label: 'V' });",
    "cd.force(bot, [p.x + 0.45, q.V > 0 ? 0.55 : -0.55], [0, q.V > 0 ? -1.1 : 1.1], 1, { color: '--c3', label: 'V' });")
sub('src/chapters/21-mohr.js', "'I_uv frente a I'", "'I_{uv} frente a I'")
sub('src/chapters/07-eje.js', "cd.text(v, [-0.38, y - s2 * k], EM.fix(s2, 2) + ' MPa'", "cd.text(v, [-0.42, -0.26], EM.fix(s2, 2) + ' MPa'")
sub('src/chapters/07-eje.js', "cd.text(v, [0.38, y - s1 * k], EM.fix(s1, 2) + ' MPa'", "cd.text(v, [0.42, -0.26], EM.fix(s1, 2) + ' MPa'")
sub('src/chapters/08-equivalentes.js', "v = cd.view(cv, { x0: -4, x1: 4, y0: -2.4, y1: 2.4 });", "v = cd.view(cv, { x0: -5, x1: 5, y0: -3.2, y1: 3.8 });")
sub('src/chapters/24-cables.html', "<li>Un arco semicircular delgado no puede contener la línea de presiones de su propio peso: necesita espesor.</li>",
    "<li>Adelgace el arco: la línea de presiones deja primero el tercio central (aparecerían tracciones) y luego se sale del espesor.</li>")
