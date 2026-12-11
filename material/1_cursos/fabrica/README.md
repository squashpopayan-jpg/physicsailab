# Fábrica de squash

Simulación 3D de cómo se fabrican una bola y una raqueta de squash, desde los átomos hasta el producto terminado. Elaborada por Mg. Manuel Alejandro Obando, Departamento de Física, Universidad del Cauca.

- Bola: 15 pasos. Raqueta: 24 pasos.
- 145 elementos con 507 tipos descritos, reunidos en un catálogo con buscador.
- Un solo archivo, `dist/index.html`. Funciona sin conexión; sin internet solo cambia la letra.
- Publicada, privada, en https://claude.ai/artifact/8LUKLtQh5a4nt2z85sLcTN. Para actualizarla se publica `dist/index.html` en ese mismo enlace.

## Compilar y probar

```
node build.js           # src/ → dist/index.html
node test/pruebas.js    # 645 pruebas del motor físico y de las moléculas
node test/auditoria.js  # abre la página en Chrome y recorre todos los pasos, piezas y controles
```

`build.js` toma Three.js de `../riel/vendor/three.min.js`.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/motor.js` | Física y medidas: mezcla, curados, rebote, rigidez, laminado, geometría del marco, masas y balance |
| `src/moleculas.js` | Átomos y moléculas con distancias y ángulos reales |
| `src/kit.js` | Escenario 3D: luces, cámara, materiales, rótulos y piezas comunes |
| `src/bola.js` | Escenas de la bola |
| `src/fibra.js` | Escenas de la fibra, la resina y la cuerda |
| `src/raqueta.js` | Escenas del marco, el armado y la raqueta terminada |
| `src/datos_bola.js`, `src/datos_raqueta.js` | Textos, controles, resultados, elementos y tipos, fuentes |
| `src/app.js`, `src/shell.html`, `src/styles.css` | Interfaz |

Para cambiar un texto o agregar un tipo basta con editar los dos archivos de datos. Cada elemento es `[nombre, qué es, [[tipo, descripción, 'parámetro=valor' opcional]]]`; el tercer dato convierte el tipo en un botón que cambia el modelo.

## Qué es dato y qué es modelo

- Las normas, las propiedades de las fibras y las condiciones de moldeo vienen de las fuentes enlazadas al final del catálogo.
- La receta de la bola es de estudio: cumple la norma, pero no es la de ningún fabricante.
- El rebote según la mezcla y la velocidad de los curados son modelos ajustados a esos datos.
- Las masas de espuma, cinta, ojales y pintura son valores típicos.
- Las máquinas están simplificadas y las líneas de producción, acortadas.
