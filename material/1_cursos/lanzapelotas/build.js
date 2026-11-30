/* node build.js → dist/Manual_Lanzadora_Squash.html (un archivo, sin conexión)
                   dist/lanzadora-artefacto.html · dist/cotizacion.csv
   Three.js se toma de ../riel/vendor. */
const fs = require('fs'), path = require('path');
const src = (p) => fs.readFileSync(path.join(__dirname, p), 'utf8');
const three = src('../riel/vendor/three.min.js');
const firmware = 'const FIRMWARE = ' + JSON.stringify(src('firmware/lanzadora/lanzadora.ino').replace(/\r/g, '')).replace(/</g, '\\u003c') + ';';
const js = [firmware, ...['src/physics.js', 'src/data.js', 'src/model3d.js', 'src/app.js'].map(src)].join('\n');
for (const t of [three, js]) if (/<\/script/i.test(t)) throw new Error('El código contiene </script> literal.');
const head = '<title>Lanzadora de Squash</title><meta name="claude:viewport-fit-sides" content="cover">' +
  '<meta name="author" content="Mg. Manuel Alejandro Obando · Departamento de Física, Universidad del Cauca">' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600&family=IBM+Plex+Mono:wght@500;600&display=swap">' +
  `<style>${src('src/styles.css')}</style>`;
const body = src('src/shell.html') + `<script>${three}</script><script>${js}</script>`;
const dist = path.join(__dirname, 'dist');
fs.mkdirSync(dist, { recursive: true });
const full = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${head}</head><body>${body}</body></html>`;
fs.writeFileSync(path.join(dist, 'Manual_Lanzadora_Squash.html'), full);
fs.writeFileSync(path.join(dist, 'lanzadora-artefacto.html'), head + body);
const { BOM } = require('./src/data.js');
const csv = ['Grupo;Elemento;Especificación;Referencia;Cantidad;Unitario COP;Subtotal COP;Fuente;Tienda;Enlace;Alternativa;Opcional',
  ...BOM.map((r) => [r.grupo, r.item, r.spec, r.ref, r.qty, r.price, r.qty * r.price, r.src, r.store, r.url, r.alt, r.opt ? 'sí' : ''].map((v) => String(v).replace(/;/g, ',')).join(';'))];
fs.writeFileSync(path.join(dist, 'cotizacion.csv'), '﻿' + csv.join('\r\n'));
console.log('Listo:', (full.length / 1024).toFixed(0), 'KB');
