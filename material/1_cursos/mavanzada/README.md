# Laboratorio virtual · Mecánica Avanzada

Las 8 prácticas de las guías de `Lab. Mecánica Avanzada` en un solo archivo: péndulo simple, péndulo físico, torsión, cuerda vibrante, mediciones eléctricas, ley de Ohm, imanes y transformadores. Elaborado por Mg. Manuel Alejandro Obando · Departamento de Física, Universidad del Cauca.

- `dist/Laboratorio_Mecanica_Avanzada.html`: para estudiantes, sin conexión.
- `src/engine.js` física y 24 bancos; `src/stations.js` mandos, guía y tablas; `src/escenas.js` dibujo de los montajes; `src/teoria.js` teoría y diagramas; `src/app.js` cuaderno, gráfica de datos (solo puntos), CSV, cronómetro, docente.
- `node build.js` · `node test/engine.test.js` · `node tools/shot.js`
- Clave del docente: `mecanica-unicauca` (visible en el código fuente).

## Supuestos (cambiar en `src/engine.js` si el equipo real es otro)

Los valores del equipo (dimensiones, masas, materiales, μ, acoplamiento de bobinas, ley F(d) de los imanes) son representativos, no medidos en el laboratorio de Unicauca. El transformador y los imanes usan modelos empíricos simplificados. g = 9,7765 m/s².
