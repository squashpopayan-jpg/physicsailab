/* node build.js → dist/Laboratorio_Mecanica_Avanzada.html (sin conexión) y dist/mavanzada-artefacto.html */
const fs = require('fs'), path = require('path');
const src = (p) => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
const js = ['engine.js', 'stations.js', 'escenas.js', 'teoria.js', 'app.js'].map(src).join('\n');
if (/<\/script/i.test(js)) throw new Error('El código contiene </script> literal.');
const head = '<title>Laboratorio de Mecánica Avanzada</title>' +
  '<meta name="description" content="Ocho prácticas virtuales: péndulos, torsión, cuerda vibrante, mediciones eléctricas, ley de Ohm, imanes y transformadores, con cuaderno de datos.">' +
  '<meta name="author" content="Mg. Manuel Alejandro Obando · Departamento de Física, Universidad del Cauca">' +
  `<style>${src('styles.css')}</style>`;
const body = src('shell.html') + `<script>${js}</script>`;
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'Laboratorio_Mecanica_Avanzada.html'), `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${head}</head><body>${body}</body></html>`);
fs.writeFileSync(path.join(__dirname, 'dist', 'mavanzada-artefacto.html'), head + body);
console.log('Listo');
