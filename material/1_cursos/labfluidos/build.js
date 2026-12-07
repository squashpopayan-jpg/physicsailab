/* node build.js → dist/Laboratorio_Fluidos.html (sin conexión) y dist/labfluidos-artefacto.html */
const fs = require('fs'), path = require('path');
const src = (p) => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
const js = ['engine.js', 'stations.js', 'escenas.js', 'teoria.js', 'app.js'].map(src).join('\n');
if (/<\/script/i.test(js)) throw new Error('El código contiene </script> literal.');
const head = '<title>Laboratorio de Fluidos</title>' +
  '<meta name="description" content="Ocho prácticas virtuales: densidad de sólidos y líquidos, tensión superficial, viscosidad, ley de Hooke, dilatación, calorímetro y equivalente mecánico del calor, con cuaderno de datos.">' +
  '<meta name="author" content="Mg. Manuel Alejandro Obando · Departamento de Física, Universidad del Cauca">' +
  `<style>${src('styles.css')}</style>`;
const body = src('shell.html') + `<script>${js}</script>`;
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'Laboratorio_Fluidos.html'), `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${head}</head><body>${body}</body></html>`);
fs.writeFileSync(path.join(__dirname, 'dist', 'labfluidos-artefacto.html'), head + body);
console.log('Listo');
