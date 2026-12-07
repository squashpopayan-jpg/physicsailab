# Laboratorio virtual · Fluidos, elasticidad y calor

Las 8 guías de `Laboratorios Unicauca/Laboratorio de Fluidos` en un solo archivo: densidad de sólidos (geométrico, probeta, Arquímedes), densidad de líquidos, tensión superficial (capilares y mercurio), viscosidad (Stokes), ley de Hooke y módulo de elasticidad, dilatación lineal, capacidad calorífica del calorímetro y equivalente mecánico del calor. Elaborado por Mg. Manuel Alejandro Obando · Departamento de Física, Universidad del Cauca.

- `dist/Laboratorio_Fluidos.html`: para estudiantes, sin conexión (copia en la carpeta de las guías; volver a copiar tras recompilar).
- `src/engine.js` física y 24 bancos; `src/stations.js` mandos, guía y tablas; `src/escenas.js` montajes e instrumentos; `src/teoria.js` teoría y diagramas; `src/app.js` cuaderno, gráfica (solo puntos), CSV, cronómetro, docente.
- `node build.js` · `node test/engine.test.js` (2765 comprobaciones) · `node tools/shot.js`
- Clave del docente: `fluidos-unicauca` (visible en el código fuente).

## Supuestos (cambiar en `src/engine.js` si el equipo real es otro)

Valores representativos, no medidos en el laboratorio de Unicauca: dimensiones y materiales de los sólidos, líquidos problema, radios de los capilares, viscosidades (glicerina con 0–2,5 % de agua, aceite de ricino), resortes (acero G = 79,3 GPa), banda de caucho (neo-Hooke con histéresis), varillas, calorímetro (C ≈ 30 cal/°C) y resistencia (3 Ω). g = 9,7765 m/s²; presión ≈ 82 kPa, el agua hierve ≈ 94 °C en Popayán. Las pérdidas de calor y el enfriamiento al verter están modelados, por eso C y J salen algo por encima del valor real, como en el laboratorio.
