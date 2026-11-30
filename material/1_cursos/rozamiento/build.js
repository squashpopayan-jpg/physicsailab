/* node build.js → dist/Laboratorio_Rozamiento.html (un solo archivo, sin conexión)
                   dist/rozamiento-artefacto.html (fragmento para publicar como artefacto)
   Three.js se toma de ../riel/vendor; la hoja base src/styles.css es copia de la del riel. */
const fs = require('fs'), path = require('path');
const src = (p) => fs.readFileSync(path.join(__dirname, p), 'utf8');
const css = src('src/styles.css') + src('src/extra.css');
const three = src('../riel/vendor/three.min.js');
const js = ['src/engine.js', 'src/scene.js', 'src/app.js'].map(src).join('\n');
for (const t of [three, js]) if (/<\/script/i.test(t)) throw new Error('El código contiene </script> literal.');
const head = '<title>Rozamiento en plano inclinado</title>' +
  '<meta name="claude:viewport-fit-sides" content="cover">' +
  '<meta name="description" content="Laboratorio virtual 3D de rozamiento estático y cinético en un plano inclinado, con inclinómetro, transportador, fotocompuertas y cuaderno de datos.">' +
  '<meta name="author" content="Mg. Manuel Alejandro Obando · Departamento de Física, Universidad del Cauca">' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Public+Sans:wght@400;500;600;700&family=Saira+Condensed:wght@500;600;700&display=swap">' +
  `<style>${css}</style>`;
const body = src('src/shell.html') + `<script>${three}</script><script>${js}</script>`;
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
const full = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${head}</head><body>${body}</body></html>`;
fs.writeFileSync(path.join(__dirname, 'dist', 'Laboratorio_Rozamiento.html'), full);
fs.writeFileSync(path.join(__dirname, 'dist', 'rozamiento-artefacto.html'), head + body);
console.log('Listo:', (full.length / 1024).toFixed(0), 'KB');
