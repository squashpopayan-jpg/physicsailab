# Lanzadora de squash

Manual de construcción de una lanzapelotas de dos ruedas: anatomía 3D, simuladores (mordida, motores, cancha),
planos, paso a paso, electrónica, programa y cotización en Colombia (consulta 29-11-2026).

- Abrir: `dist/Manual_Lanzadora_Squash.html` (sin conexión; solo las fuentes tipográficas vienen de internet).
- Cotización para Excel: `dist/cotizacion.csv`.
- Compilar: `node build.js` · Pruebas: `node test/physics.test.js` · Vista: `lanzapelotas` en `.claude/launch.json` (puerto 8861).
- Firmware: `firmware/lanzadora/lanzadora.ino` (Arduino Nano, librería Servo).

No se ha construido ni probado en hardware. Parámetros supuestos: ver la sección «Fuentes y supuestos» del manual.
