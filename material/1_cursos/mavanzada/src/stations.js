/* Las 8 estaciones: mandos, guía y tablas. El dibujo está en escenas.js.
   El banco virtual nunca escribe el dato en el cuaderno: el estudiante lo lee y lo anota. */
const ruido = (st, t, per = 0.7) => { const k = Math.floor(t / per); return Math.round((E.rng(st.sem + k)() - 0.5) * 2.4); };
const azar = (a) => (Math.random() - 0.5) * 2 * a;

/* ángulo de un péndulo amortiguado */
const angulo = (osc, t) => osc ? osc.th0 * Math.exp(-(t - osc.t0) / osc.tau) * Math.cos(2 * Math.PI * (t - osc.t0) / osc.T) : 0;

const filas = (n) => Array.from({ length: n }, (_, i) => [i + 1]);

const STATIONS = [
/* ================= 1 ================= */
{
  id: 'simple', grupo: 'Mecánica', titulo: 'Péndulo simple', crono: true,
  objetivos: ['Encontrar la relación entre el periodo y la longitud de un péndulo.', 'Concluir sobre la relación entre el periodo y la amplitud angular.', 'Determinar la gravedad en Popayán.', 'Comprobar el periodo de un péndulo con una esfera de radio R.'],
  pasos: ['Con la esfera pequeña fije l = 200 cm. Verifique en la lupa la longitud pivote–centro de la esfera.', 'Suelte con amplitud menor de 8° y mida el tiempo de 5 oscilaciones, tres veces.', 'Disminuya l de 10 en 10 cm hasta 100 cm.', 'Repita todo con la esfera grande y mida su diámetro con el calibrador.', 'Extra: con l fija, repita con amplitudes de 5°, 15°, 30° y 45°.'],
  analisis: ['Linealice T contra l, obtenga g y sus errores absoluto y relativo.', 'Para la esfera grande grafique T²l contra l² y compruebe T²l = 1,6π²R²/g + (4π²/g)·l². Obtenga g y R.', 'Compare la confiabilidad de ambos procedimientos.', 'Compare g con la fórmula internacional: g = 978,0495(1 + 0,005289 sen²θ − 0,0000073 sen²2θ) cm/s², con la latitud de Popayán.'],
  tablas: [
    { id: 't1', titulo: 'Tabla 1 · Esfera pequeña', cols: ['l (cm)', 'T1 (s)', 'T2 (s)', 'T3 (s)', 'T̄ (s)', 'T = T̄/n (s)'], filas: Array.from({ length: 11 }, () => []) },
    { id: 't2', titulo: 'Tabla 2 · Esfera grande (anote R)', cols: ['l (cm)', 'T1 (s)', 'T2 (s)', 'T3 (s)', 'T̄ (s)', 'T = T̄/n (s)'], filas: Array.from({ length: 11 }, () => []) },
    { id: 'amp', titulo: 'Tabla 3 · Efecto de la amplitud', cols: ['Amplitud (°)', 'l (cm)', 't de n osc. (s)', 'n', 'T (s)'], filas: Array.from({ length: 4 }, () => []) },
  ],
  notas: ['Diámetro y radio R de las esferas', 'Conclusiones'],
  mandos: [
    { id: 'esfera', label: 'Esfera', type: 'select', options: [['pequeña', 'Pequeña'], ['grande', 'Grande']], reset: 1 },
    { id: 'l', label: 'Longitud a ajustar (cm)', type: 'range', min: 50, max: 200, step: 1, reset: 1 },
    { id: 'amp', label: 'Amplitud de salida (°)', type: 'range', min: 2, max: 45, step: 1 },
    { type: 'button', label: 'Soltar', primary: 1, on: (s, b, t) => { const l = s.l / 100 + b.dl + s.ajuste, R = b.esferas[s.esfera].D / 2000, th = (s.amp + azar(0.3)) * Math.PI / 180; s.osc = { t0: t, th0: th, T: E.periodoSimple(l, R, th) * (1 + azar(0.0004)), tau: s.esfera === 'grande' ? 500 : 280 }; } },
    { type: 'button', label: 'Detener', on: (s) => { s.osc = null; } },
  ],
  init: () => ({ esfera: 'pequeña', l: 200, amp: 6, ajuste: azar(0.0015), osc: null }),
  cambio: (s) => { s.ajuste = azar(0.0015); s.osc = null; },
  docente: (b) => [`g = ${E.G_POPAYAN} m/s²`, `Radios: pequeña ${(b.esferas.pequeña.D / 20).toFixed(3)} cm, grande ${(b.esferas.grande.D / 20).toFixed(3)} cm`, `T(l=100 cm, 6°) pequeña = ${E.periodoSimple(1, b.esferas.pequeña.D / 2000, 0.105).toFixed(4)} s`],
},
/* ================= 2 ================= */
{
  id: 'fisico', grupo: 'Mecánica', titulo: 'Péndulo físico', crono: true,
  objetivos: ['Estudiar el periodo de un péndulo físico en función de sus dimensiones y su masa, en forma analítica y gráfica.'],
  pasos: ['Mida largo, ancho y masa de la barra y el diámetro de los orificios.', 'Ubique el centro de masa (mitad de la barra) y calcule I con el teorema de ejes paralelos.', 'Suspenda del primer orificio. Mida 5 veces el tiempo de 10 oscilaciones (amplitud pequeña).', 'Repita para todos los orificios, midiendo en la lupa la distancia L del orificio al centro de masa.', 'Pruebe los orificios del otro lado del centro y el orificio central.'],
  analisis: ['Grafique T contra L en escala lineal. ¿Qué concluye? ¿Respecto a qué línea son simétricas las curvas?', '¿Cuál es el periodo cuando L = 0? ¿Qué L da el periodo mínimo?', 'Grafique T²L contra L², concluya y determine g.'],
  tablas: [
    { id: 't1', titulo: 'Tiempos de 10 oscilaciones', cols: ['Obs.', 'L (cm)', 't1 (s)', 't2 (s)', 't3 (s)', 't4 (s)', 't5 (s)'], filas: filas(10) },
    { id: 't2', titulo: 'Tabla de la guía', cols: ['Obs.', 'L (cm)', 'L² (cm²)', 'T (s)', 'T²L (s²·cm)'], filas: filas(10) },
    { id: 'sim', titulo: 'Orificios del otro lado (simetría)', cols: ['Obs.', 'L (cm)', 't de 10 osc. (s)', 'T (s)'], filas: filas(10) },
  ],
  notas: ['Largo, ancho, masa de la barra y diámetro de los orificios', 'Cálculo del momento de inercia', 'Conclusiones'],
  mandos: [
    { id: 'h', label: 'Orificio de suspensión', type: 'select', options: E.AGUJEROS.map((d, i) => [String(i), d === 0 ? 'Central (11)' : d > 0 ? `A${i + 1}` : `B${21 - i}`]), reset: 1 },
    { id: 'amp', label: 'Amplitud de salida (°)', type: 'range', min: 2, max: 20, step: 1 },
    { type: 'button', label: 'Soltar', primary: 1, on: (s, b, t) => { const d = E.AGUJEROS[+s.h] / 100, th = (s.amp + azar(0.3)) * Math.PI / 180; s.osc = d === 0 ? null : { t0: t, th0: th, T: E.periodoFisico(b.barra.largo / 100, b.barra.ancho / 100, d, th) * (1 + azar(0.0006)), tau: 90 + 600 * Math.abs(d) }; s.neutro = d === 0; } },
    { type: 'button', label: 'Detener', on: (s) => { s.osc = null; s.neutro = false; } },
  ],
  init: () => ({ h: '0', amp: 6, osc: null, neutro: false }),
  cambio: (s) => { s.osc = null; s.neutro = false; },
  docente: (b) => [`a = ${b.barra.largo.toFixed(2)} cm, b = ${b.barra.ancho.toFixed(2)} cm, M = ${b.barra.m.toFixed(1)} g, g = ${E.G_POPAYAN}`, `Periodo mínimo en L = ${Math.sqrt((b.barra.largo ** 2 + b.barra.ancho ** 2) / 12).toFixed(2)} cm`],
},
/* ================= 3 ================= */
{
  id: 'torsion', grupo: 'Mecánica', titulo: 'Péndulo de torsión', crono: true,
  objetivos: ['Reconocer torque, momento de inercia, módulo de elasticidad y fuerza restauradora.', 'Determinar la constante de torsión por el método estático y el dinámico.', 'Determinar el módulo de rigidez.'],
  pasos: ['Escoja una varilla. Mida su longitud y su diámetro (micrómetro).', 'Estático: anote el cero del transportador, cuelgue 8 pesos distintos del borde del disco y mida el ángulo de cada uno.', 'Dinámico: coloque las dos masas iguales a la distancia a del eje, gire y suelte. Mida 5 veces el tiempo de 5 oscilaciones.', 'Repita con las masas a la distancia b.', 'Repita para los tres materiales.'],
  analisis: ['Grafique τ contra φ (en radianes); la pendiente es K. Verifique unidades y calcule G = 2lK/(πr⁴).', 'Con I = I₀ + 2ma² e I = I₀ + 2mb², demuestre que K = 8π²m(a² − b²)/(Ta² − Tb²).', 'Calcule K dinámico, compárelo con el estático y estime el error de cada método.'],
  tablas: ['aluminio', 'hierro', 'cobre'].flatMap((m) => [
    { id: 'e' + m, titulo: `Tabla estática · ${m}`, cols: ['Masa colgada (g)', 'F (N)', 'φ (°)', 'τ = F·R (N·m)'], filas: Array.from({ length: 8 }, () => []) },
    { id: 'd' + m, titulo: `Tabla dinámica · ${m} (t de 5 oscilaciones)`, cols: ['Distancia (cm)', 't1 (s)', 't2 (s)', 't3 (s)', 't4 (s)', 't5 (s)', 'T (s)'], filas: [[], []] },
  ]),
  notas: ['Longitud, diámetro de cada varilla, radio del disco y masa m', 'K y G de cada material', 'Conclusiones'],
  mandos: [
    { id: 'mat', label: 'Varilla', type: 'select', options: [['aluminio', 'Aluminio'], ['hierro', 'Hierro'], ['cobre', 'Cobre']], reset: 1 },
    { id: 'modo', label: 'Método', type: 'select', options: [['estatico', 'Estático (pesas)'], ['dinamico', 'Dinámico (oscilación)']], reset: 1 },
    { id: 'peso', label: 'Pesa colgada (g)', type: 'range', min: 0, max: 200, step: 10, si: (s) => s.modo === 'estatico' },
    { id: 'x', label: 'Distancia de las masas al eje (cm)', type: 'range', min: 4, max: 20, step: 1, si: (s) => s.modo === 'dinamico', reset: 1 },
    { type: 'button', label: 'Girar y soltar', primary: 1, si: (s) => s.modo === 'dinamico', on: (s, b, t) => { const T = b.torsion, m = T.mat[s.mat], K = E.constanteK(m.G, m.d, T.l / 100); s.osc = { t0: t, th0: 0.7, T: E.periodoTorsion(K, T.I0, T.m / 1000, s.x / 100) * (1 + azar(0.0008)), tau: 180 }; } },
    { type: 'button', label: 'Detener', si: (s) => s.modo === 'dinamico', on: (s) => { s.osc = null; } },
  ],
  init: () => ({ mat: 'aluminio', modo: 'estatico', peso: 0, x: 18, osc: null, phi: 0 }),
  cambio: (s) => { s.osc = null; },
  docente: (b) => Object.entries(b.torsion.mat).map(([k, m]) => `${k}: d = ${m.d.toFixed(3)} mm, G = ${(m.G / 1e9).toFixed(1)} GPa, K = ${E.constanteK(m.G, m.d, b.torsion.l / 100).toFixed(4)} N·m/rad`).concat(`l = ${b.torsion.l.toFixed(2)} cm, R = ${b.torsion.R.toFixed(2)} cm, m = ${b.torsion.m.toFixed(1)} g, cero = ${b.torsion.cero}°`),
},
/* ================= 4 ================= */
{
  id: 'cuerda', grupo: 'Mecánica', titulo: 'Ondas estacionarias en una cuerda',
  objetivos: ['Observar las ondas mecánicas en una cuerda.', 'Medir frecuencias de oscilación.', 'Obtener ondas estacionarias cambiando tensión, longitud y frecuencia.'],
  pasos: ['Fije la longitud L y la masa colgante.', 'Varíe la frecuencia del generador hasta que la amplitud sea máxima: modos n = 1 a 5 (o 6).', 'Verifique cada frecuencia con el estroboscopio: apague la luz del salón y busque la mayor frecuencia de destello que deja una sola cuerda quieta.', 'Mida con la regla la posición de dos nodos consecutivos (cursor) para obtener λ.', 'Repita cambiando L (cada 20–30 cm) y la masa colgante (cada 50 g).'],
  analisis: ['A frecuencia constante, si cambia la tensión, ¿qué pasa con la rapidez? Explique.', 'A tensión constante, si cambia la frecuencia, ¿qué pasa con el número de segmentos?', 'A tensión constante, si cambia la frecuencia, ¿qué pasa con la rapidez?', 'Determine los errores entre las frecuencias del generador, las del estroboscopio y las teóricas fₙ = (n/2L)·√(T/μ).'],
  tablas: [
    { id: 't1', titulo: 'Tabla de la guía (anote L y masa)', cols: ['n', 'fₙ generador (Hz)', 'f estroboscopio (Hz)', 'λₙ (m)', 'v = λₙfₙ (m/s)'], filas: filas(6) },
    { id: 'tl', titulo: 'Variando la longitud (masa fija)', cols: ['L (cm)', 'n', 'fₙ (Hz)', 'λₙ (m)', 'v (m/s)'], filas: Array.from({ length: 10 }, () => []) },
    { id: 'tt', titulo: 'Variando la tensión (L fija)', cols: ['Masa (g)', 'n', 'fₙ (Hz)', 'λₙ (m)', 'v (m/s)'], filas: Array.from({ length: 10 }, () => []) },
  ],
  notas: ['L, masa colgante y densidad lineal (si la mide)', 'Respuestas del análisis'],
  mandos: [
    { id: 'f', label: 'Generador: frecuencia (Hz)', type: 'range', min: 5, max: 200, step: 0.1, fino: 1 },
    { id: 'L', label: 'Longitud vibrador–polea (cm)', type: 'range', min: 60, max: 160, step: 10 },
    { id: 'masa', label: 'Masa colgante (g)', type: 'range', min: 50, max: 500, step: 10 },
    { id: 'luz', label: 'Iluminación', type: 'select', options: [['salon', 'Luz del salón'], ['estrobo', 'Solo estroboscopio']] },
    { id: 'fs', label: 'Estroboscopio: destellos (Hz)', type: 'range', min: 5, max: 200, step: 0.1, fino: 1, si: (s) => s.luz === 'estrobo' },
    { id: 'cursor', label: 'Cursor sobre la regla (cm desde la polea)', type: 'range', min: 0, max: 160, step: 0.1, fino: 1 },
  ],
  init: () => ({ f: 15, L: 120, masa: 200, luz: 'salon', fs: 40, cursor: 0 }),
  docente: (b) => [`μ = ${(b.mu * 1000).toFixed(3)} g/m`, `f₁ (L=120 cm, 200 g) = ${E.fModo(1, 1.2 + b.polea, 200, b.mu).toFixed(2)} Hz`, `v (200 g) = ${E.velocidad(200, b.mu).toFixed(2)} m/s`],
},
/* ================= 5 ================= */
{
  id: 'mediciones', grupo: 'Electricidad', titulo: 'Mediciones eléctricas: serie, paralelo y mixto',
  objetivos: ['Aplicar técnicas adecuadas para medir voltaje, corriente y resistencia.', 'Comprobar las leyes de Kirchhoff.', 'Reconocer fuentes de error.', 'Describir corrientes, tensiones y potencias en circuitos resistivos.'],
  pasos: ['Lea el código de colores y mida cada resistencia con el óhmetro (fuente apagada, resistencia suelta).', 'Calcule antes los valores teóricos de V, I y P.', 'Serie: fuente a 12 V. Mida V total, I total, y V e I de cada resistencia.', 'Repita en paralelo y en mixto (R1 en serie con R2 ∥ R3).', 'El voltímetro va en paralelo y el amperímetro en serie. Un amperímetro en paralelo quema el fusible.'],
  analisis: ['Demuestre las leyes de Kirchhoff con los datos de los tres circuitos.', 'Demuestre que la suma de potencias de cada circuito es cero.', 'En el circuito mixto demuestre las reglas del divisor de voltaje y de corriente.', 'Conclusiones.'],
  tablas: [
    { id: 't1', titulo: 'Tabla 1 · Resistencias', cols: ['Resistencia', 'Valor teórico (kΩ)', 'Valor experimental (kΩ)', '% error'], filas: [['R1'], ['R2'], ['R3']] },
    { id: 'tot', titulo: 'Totales', cols: ['Circuito', 'V total (V)', 'I total (mA)'], filas: [['Serie'], ['Paralelo'], ['Mixto']] },
    ...['Tabla 2 · Serie', 'Tabla 3 · Paralelo', 'Tabla 4 · Mixto'].map((titulo, i) => ({ id: 'c' + i, titulo, cols: ['Resist.', 'V teór. (V)', 'V exp.', '% err', 'I teór. (mA)', 'I exp.', '% err', 'P teór. (mW)', 'P exp.', '% err'], filas: [['R1'], ['R2'], ['R3']] })),
  ],
  notas: ['Dibujos de conexión de voltímetro y amperímetro (descríbalos)', 'Conclusiones'],
  mandos: [
    { id: 'topo', label: 'Montaje', type: 'select', options: [['serie', 'Serie'], ['paralelo', 'Paralelo'], ['mixto', 'Mixto']] },
    { id: 'on', label: 'Fuente', type: 'select', options: [['no', 'Apagada'], ['si', 'Encendida']] },
    { id: 'vf', label: 'Perilla de la fuente (V)', type: 'range', min: 0, max: 15, step: 0.05, fino: 1 },
    { id: 'modo', label: 'Multímetro', type: 'select', options: [['V', 'Voltímetro (en paralelo)'], ['mA', 'Amperímetro en serie'], ['mAp', 'Amperímetro en paralelo'], ['ohm', 'Óhmetro (resistencia suelta)']] },
    { id: 'punto', label: 'Puntas en', type: 'select', options: [['fuente', 'Fuente / total'], ['R1', 'R1'], ['R2', 'R2'], ['R3', 'R3']] },
    { type: 'button', label: 'Cambiar fusible', si: (s) => s.fusible, on: (s) => { s.fusible = false; s.on = 'no'; } },
  ],
  init: () => ({ topo: 'serie', on: 'no', vf: 0, modo: 'V', punto: 'fuente', fusible: false }),
  docente: (b) => ['R1, R2, R3 = ' + ['R1', 'R2', 'R3'].map((k) => b.R[k].toFixed(0)).join(', ') + ' Ω', ...['serie', 'paralelo', 'mixto'].map((tp) => `${tp} a 12 V: I total = ${E.medirCircuito(tp, b.R, 12, 'mA', 'fuente').valor.toFixed(3)} mA`)],
},
/* ================= 6 ================= */
{
  id: 'ohm', grupo: 'Electricidad', titulo: 'Ley de Ohm',
  objetivos: ['Verificar la dependencia del voltaje con la corriente y la resistencia en un circuito serie.', 'Comprobar la ley de Ohm.'],
  pasos: ['Con el potenciómetro desconectado, ajústelo con el óhmetro a R_XY = 1 kΩ.', 'Conéctelo, con S1 abierto y la fuente en mínimo.', 'Cierre S1 y ajuste la fuente hasta que V_AB (voltímetro) sea cada valor de la tabla; mida I y calcule V_AB/I.', 'Deduzca la ecuación, calcule la corriente para los valores de prueba y luego mídala.', 'Abra S1, apague la fuente y repita con 2 kΩ, 3 kΩ y 4 kΩ.'],
  analisis: ['Para cada tabla grafique V contra I, ajuste una recta e interprete la pendiente.', '¿En qué consiste el comportamiento óhmico de los elementos utilizados?'],
  tablas: [[1, [2, 4, 6, 8], [5.5, 9.0]], [2, [4, 6, 8, 10], [6, 12]], [3, [6, 8, 10, 12], [7, 13.5]], [4, [8, 10, 12, 14], [8, 14.5]]].flatMap(([R, V, P]) => [
    { id: 'm' + R, titulo: `Tabla ${R} · R_XY = ${R} kΩ`, cols: ['V_AB (V)', 'I (mA)', 'V_AB / I (kΩ)'], filas: V.map((v) => [v]) },
    { id: 'p' + R, titulo: `Tabla ${R} · Prueba de la ecuación`, cols: ['V_AB (V)', 'I calculada (mA)', 'I medida (mA)'], filas: P.map((v) => [v]) },
  ]),
  notas: ['Ecuación que relaciona V, I y R (V/I = … para cada R)', 'Conclusiones'],
  mandos: [
    { id: 'conex', label: 'Potenciómetro', type: 'select', options: [['fuera', 'Desconectado (óhmetro en X–Y)'], ['dentro', 'Conectado entre A y B']] },
    { id: 'giro', label: 'Eje del potenciómetro (vueltas, %)', type: 'range', min: 0, max: 100, step: 0.1, fino: 1 },
    { id: 's1', label: 'Interruptor S1', type: 'select', options: [['abierto', 'Abierto'], ['cerrado', 'Cerrado']] },
    { id: 'vf', label: 'Perilla de la fuente (V)', type: 'range', min: 0, max: 15, step: 0.01, fino: 1 },
  ],
  init: () => ({ conex: 'fuera', giro: 50, s1: 'abierto', vf: 0 }),
  docente: (b) => [`Potenciómetro total = ${b.R.pot.toFixed(0)} Ω, resistencia de protección = ${b.R.Rp.toFixed(1)} Ω`, `Error del voltímetro ${(b.dmm.v * 100).toFixed(2)} %, amperímetro ${(b.dmm.i * 100).toFixed(2)} %`, 'La pendiente de V_AB contra I debe dar R_XY (kΩ si I está en mA).'],
},
/* ================= 7 ================= */
{
  id: 'imanes', grupo: 'Electricidad', titulo: 'Fuerza magnética: estudio de imanes',
  objetivos: ['Identificar los polos de un imán.', 'Estudiar cómo interactúan los polos.', 'Medir la fuerza entre dos imanes al variar su separación.'],
  pasos: ['Con la brújula determine el norte magnético terrestre.', 'Cuelgue el imán de anillo, gírelo y espere: la cara que mira al norte es su polo N. Repita para el segundo anillo.', 'Acerque un anillo caracterizado al colgado por polos opuestos y por polos iguales. Concluya.', 'Identifique los polos del imán de barra. Acerque los imanes a la brújula.', 'En el vástago, mida la masa del imán superior y su separación; agregue una a una las 8 arandelas.'],
  analisis: ['Calcule la fuerza magnética como el peso de lo que flota en cada separación.', 'Grafique F contra la separación, explique el comportamiento y concluya.'],
  tablas: [
    { id: 'polos', titulo: 'Polos e interacción', cols: ['Ensayo', 'Observación'], filas: [['Anillo 1: cara que apunta al N (A o B)'], ['Anillo 2: cara que apunta al N (A o B)'], ['Polos opuestos enfrentados'], ['Polos iguales enfrentados'], ['Imán de barra: color del polo N'], ['Anillo frente a la brújula']] },
    { id: 't1', titulo: 'Tabla 1 · Fuerza magnética', cols: ['Condición', 'Masa en levitación (g)', 'Separación (cm)', 'Fuerza magnética (N)'], filas: ['Solo imán', ...Array.from({ length: 8 }, (_, i) => `+ arandela ${i + 1}`)].map((x) => [x]) },
  ],
  notas: ['Masa del imán y de cada arandela', 'Conclusiones'],
  mandos: [
    { id: 'ens', label: 'Ensayo', type: 'select', options: [['colgar', 'Imán colgado del hilo'], ['acercar', 'Acercar un segundo imán'], ['brujula', 'Imán frente a la brújula'], ['fuerza', 'Vástago y arandelas']], reset: 1 },
    { id: 'iman', label: 'Imán', type: 'select', options: [['1', 'Anillo 1'], ['2', 'Anillo 2'], ['barra', 'Barra']], si: (s) => s.ens === 'colgar' || s.ens === 'brujula', reset: 1 },
    { id: 'cara', label: 'Cara que acerco (anillo 2)', type: 'select', options: [['A', 'Cara A'], ['B', 'Cara B'], ['no', 'Alejarlo']], si: (s) => s.ens === 'acercar' },
    { id: 'cara1', label: 'Cara del anillo colgado que queda al frente', type: 'select', options: [['A', 'Cara A'], ['B', 'Cara B']], si: (s) => s.ens === 'acercar' },
    { id: 'extremo', label: 'Extremo que acerco a la brújula', type: 'select', options: [['A', 'Cara A / extremo rojo'], ['B', 'Cara B / extremo azul']], si: (s) => s.ens === 'brujula' },
    { id: 'pos', label: 'Posición del imán alrededor de la brújula (°)', type: 'range', min: 0, max: 360, step: 5, si: (s) => s.ens === 'brujula' },
    { type: 'button', label: 'Dar un giro suave', primary: 1, si: (s) => s.ens === 'colgar', on: (s) => { s.w = 3 + Math.random() * 3; } },
    { id: 'n', label: 'Arandelas sobre el imán', type: 'range', min: 0, max: 8, step: 1, si: (s) => s.ens === 'fuerza' },
    { id: 'pesar', label: 'En la balanza', type: 'select', options: [['0', 'Imán superior'], ...Array.from({ length: 8 }, (_, i) => [String(i + 1), `Arandela ${i + 1}`])], si: (s) => s.ens === 'fuerza' },
    { type: 'button', label: 'Golpecito al vástago', si: (s) => s.ens === 'fuerza', on: (s) => { s.pega = azar(0.15); s.v = 60; } },
  ],
  init: () => ({ ens: 'colgar', iman: '1', cara: 'no', cara1: 'A', extremo: 'A', pos: 90, n: 0, pesar: '0', th: 1, w: 0, d: 25, v: 0, pega: 0.8, nAnt: 0, sw: 0 }),
  cambio: (s) => { s.th = Math.random() * 6; s.w = 2; },
  docente: (b) => [`Cara N: anillo 1 = ${b.iman.caraN}, anillo 2 = ${b.iman.caraN2}; polo N de la barra = ${b.iman.barraN}`, `Imán ${b.iman.m.toFixed(2)} g; arandelas ${b.iman.arandelas.map((x) => x.toFixed(2)).join(', ')} g`, `Separación ideal: solo imán ${(E.separacion(b.iman.m, b.iman.C) / 10).toFixed(2)} cm; con 8 arandelas ${(E.separacion(b.iman.m + b.iman.arandelas.reduce((a, x) => a + x, 0), b.iman.C) / 10).toFixed(2)} cm (F ∝ (d + 1,5 cm)⁻⁴)`],
},
/* ================= 8 ================= */
{
  id: 'trafo', grupo: 'Electricidad', titulo: 'Transformadores',
  objetivos: ['Comprobar las aplicaciones de la ley de Faraday.', 'Identificar las relaciones entre las variables eléctricas de un transformador.', 'Observar sus aplicaciones.'],
  pasos: ['Variac apagado y en cero. Monte dos bobinas del mismo número de vueltas, con los núcleos alineados.', 'Núcleo de aire: suba hasta ≈9 Vrms en el primario y mida V2 a 0,5; 1; 1,5; 2 y 2,5 cm.', 'Repita con el núcleo recto de hierro.', 'Repita con el núcleo en U y con el núcleo cerrado.', 'Con la mejor configuración, monte cinco pares de bobinas distintas a 9 Vrms (Tabla 2).'],
  analisis: ['Compare G1 = N2/N1 con G2 = V2/V1 en cada transformador.', '¿Qué utilidad tienen los núcleos ferromagnéticos?', '¿Qué tipos de transformadores manejó?', '¿Cuál es el principio básico de operación?'],
  tablas: [
    { id: 't1', titulo: 'Tabla 1 · Bobinas con igual número de vueltas', cols: ['Montaje', 'N1', 'N2', 'N2/N1', 'Distancia (cm)', 'V1 rms (V)', 'V2 rms (V)', 'V2/V1'], filas: [...['Aire', 'Hierro recto'].flatMap((m) => ['0,5', '1', '1,5', '2', '2,5'].map((d) => [m, null, null, null, d])), ['Hierro en U', null, null, null, '—'], ['Hierro cerrado', null, null, null, '—']] },
    { id: 't2', titulo: 'Tabla 2 · Distinto número de vueltas', cols: ['Combinación', 'N1', 'N2', 'N2/N1', 'V1 rms (V)', 'V2 rms (V)'], filas: filas(5) },
  ],
  notas: ['Respuestas del análisis', 'Conclusiones'],
  mandos: [
    { id: 'on', label: 'Variac', type: 'select', options: [['no', 'Apagado'], ['si', 'Encendido']] },
    { id: 'vf', label: 'Perilla del variac (V)', type: 'range', min: 0, max: 12, step: 0.05, fino: 1 },
    { id: 'N1', label: 'Bobina primaria (vueltas)', type: 'select', options: E.BOBINAS.map((n) => [String(n), String(n)]) },
    { id: 'N2', label: 'Bobina secundaria (vueltas)', type: 'select', options: E.BOBINAS.map((n) => [String(n), String(n)]) },
    { id: 'nuc', label: 'Núcleo', type: 'select', options: Object.entries(E.NUCLEOS) },
    { id: 'd', label: 'Separación entre bobinas (cm)', type: 'range', min: 0.5, max: 2.5, step: 0.5, si: (s) => s.nuc === 'aire' || s.nuc === 'recto' },
  ],
  init: () => ({ on: 'no', vf: 0, N1: '400', N2: '400', nuc: 'aire', d: 0.5 }),
  docente: (b) => [`400/400 a 9 V: aire 0,5 cm = ${E.vSecundario(9, 400, 400, 'aire', 0.5, b.k).toFixed(2)} V; recto 0,5 cm = ${E.vSecundario(9, 400, 400, 'recto', 0.5, b.k).toFixed(2)} V; U = ${E.vSecundario(9, 400, 400, 'u', 0, b.k).toFixed(2)} V; cerrado = ${E.vSecundario(9, 400, 400, 'cerrado', 0, b.k).toFixed(2)} V`, 'La mejor configuración es el núcleo cerrado: V2/V1 ≈ 0,95 · N2/N1.'],
},
];
