/* node build.js → dist/index.html: un solo archivo, sirve sin conexión y es el mismo que se publica. Three.js se toma de ../riel/vendor. */
const fs = require('fs'), path = require('path'), src = (p) => fs.readFileSync(path.join(__dirname, p), 'utf8');
const js = [src('../riel/vendor/three.min.js'), ...['motor', 'moleculas', 'kit', 'bola', 'fibra', 'raqueta', 'datos_bola', 'datos_raqueta', 'app'].map((f) => src(`src/${f}.js`))];
for (const t of js) if (/<\/script/i.test(t)) throw new Error('El código contiene </script> literal.');
const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fábrica de squash</title>
<meta name="claude:search" content="Simulación 3D interactiva de cómo se fabrican una bola y una raqueta de squash, desde los átomos hasta el producto terminado. Se recorren dos líneas de producción paso a paso, se gira la escena, se tocan las piezas para leer qué son y qué tipos hay, y se cambian controles como presión, temperatura o forma. Incluye un catálogo de piezas con buscador. Se ve como un taller claro con detalles rojos; también: vista explosionada, proceso industrial, caucho, fibra de carbono.">
<meta name="description" content="Simulación 3D de la fabricación de una bola y una raqueta de squash, desde los átomos hasta el producto terminado, con todas las piezas y sus tipos.">
<meta name="author" content="Mg. Manuel Alejandro Obando · Departamento de Física, Universidad del Cauca">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..900&display=swap" media="print" onload="this.media='all'">
<style>${src('src/styles.css')}</style></head>
<body>${src('src/shell.html')}${js.map((t) => `<script>${t}</script>`).join('\n')}</body></html>`;
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
console.log('dist/index.html', (html.length / 1024).toFixed(0), 'KB');
