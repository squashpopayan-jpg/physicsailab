# Estática — estado y flujo

Pedido 2026-11-29: «Crear un curso sobre ESTATICA, con la misma rigurosidad de cursos anteriores. Con el mismo formato y simulaciones. Buscar referentes validados y con argumentos».
Arquitectura de ConCode/control (namespace EM, build.js, tools/shot.js, probe.js, MathJax); vista 3D de ConCode/materiales. Acento verde azulado #0F6E66, icono «bridge».

## Estado
Completo: portada + 29 capítulos + apéndices A (formulario), B (validación), C (referentes comentados). 68 simulaciones.
339/339 pruebas: 185 SciPy/NumPy/Shapely, 21 SymPy, 13 literatura, 39 identidades, 81 cifras del texto (estas últimas usan la propia biblioteca: detectan erratas, no son referencia independiente).

## Biblioteca
src/core/30-stat.js (EM.st, sin DOM: equilibrio, armaduras, áreas, vigas, cables, hidrostática, fricción, energía) · src/core/35-draw.js (EM.cd).

## Flujo
python tests/referencias.py → node tests/validar.js → node build.js → node tools/shot.js check <ids> → node tools/sheet.js [--mobile] → python tools/mont.py.
Publicar dist/estatica.html (copia para estudiantes: dist/Curso-de-Estatica.html).

## Pendiente / límites
- Sin ensayos físicos; no probado en un celular real.
- Números de capítulo de Beer, Hibbeler y Meriam sin cotejar con los libros (el apéndice C lo dice).
- NSR-10: se menciona sin coeficientes.
