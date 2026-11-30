# Rozamiento en el plano inclinado · laboratorio virtual 3D

Elaborado por Mg. Manuel Alejandro Obando · Departamento de Física, Universidad del Cauca. Sigue la línea de los laboratorios anteriores (riel de aire, Venturi, metrología), que no se modificaron.

- `dist/Laboratorio_Rozamiento.html`: archivo único para estudiantes (se abre con doble clic, sin conexión).
- `dist/rozamiento-artefacto.html`: el mismo contenido para publicarlo como artefacto.

```bash
node build.js
node test/engine.test.js
```

`build.js` toma Three.js de `../riel/vendor`.

## Qué se mide

1. **μs** con el ángulo crítico: manivela, inclinómetro digital y transportador con plomada.
2. **μk** con dos fotocompuertas: a = (v₂² − v₁²)/2d y la recta a/(g cos θ) contra tan θ.
3. Independencia de la masa, cambio de la cara de apoyo, vuelco del bloque puesto de pie y deslizamiento tras un golpecito entre θk y θc.

3 láminas × 4 caras de contacto, 4 masas, 3 apoyos, 24 bancos. Clave del docente: `rozamiento-unicauca`.

## Qué lo hace real

- El coeficiente varía a lo largo de la tabla y de una colocación a otra.
- La fricción estática crece con el tiempo de reposo.
- La manivela media o rápida sacude el montaje, y sigue girando hasta que el estudiante la detiene.
- El inclinómetro tiene error de cero propio de cada banco y resuelve 0,1°.
- El cronómetro resuelve 0,1 ms; las velocidades son medias sobre la bandera de 5 cm.

## Límites

Los coeficientes son ilustrativos, no medidos sobre materiales reales. El modelo no incluye la variación de μk con la velocidad ni el arrastre del aire, y el vuelco es una condición estática. No hay montaje con polea y masa colgante.

## Validación

`node test/engine.test.js`: 591 pruebas. Un estudiante virtual recorre los 24 bancos y las 12 parejas de superficies y recupera μs (error < 7 %) y μk (error < 8 %); además independencia de la masa, vuelco, cero del inclinómetro y cronómetro. `test/sesion.js` es la sesión de prueba en la página (pegar en la consola).
