# Transductores — estado y flujo

Pedido 2026-11-29: «Crear un curso completo, riguroso, con fundamento y simulaciones sobre transductores».
Arquitectura de ConCode/estatica (namespace EM, build.js, tools/shot.js, probe.js, sheet.js, MathJax). Acento ciruela #8A2F6B.

## Estado
Completo: portada + 31 capítulos (8 partes) + apéndices A (formulario), B (validación), C (referentes). 58 simulaciones + 1 en portada.
Archivos por parte: src/chapters/0N-pN.html/.js (varios <template> por archivo).

## Biblioteca
src/core/30-trans.js (EM.tr, sin DOM). Coeficientes de termopar: inversos leídos de its90.nist.gov (2026-11-29);
directos de memoria (la página los muestra redondeados), verificados contra puntos de tabla NIST y por ida y vuelta con los inversos.

## Flujo
python tests/referencias.py → node tests/validar.js → node build.js → node tools/shot.js check → node tools/sheet.js [--mobile] → python tools/mont.py.
Publicar dist/transductores.html (copia para estudiantes: dist/Curso-de-Transductores.html; necesita internet por MathJax y fuentes).

## Límites
- Sin ensayos físicos; las prácticas del cap. 31 no se han montado; no probado en un celular real.
- Tipos E, N, R, S, B de termopar no implementados; J directo solo hasta 760 °C.
- Modelos pedagógicos: LVDT, bobina-blanco, NDIR, I_s del fotodiodo.
- Libros y normas citados sin cotejar edición ni páginas.
