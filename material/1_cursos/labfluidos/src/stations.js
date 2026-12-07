/* Las 8 estaciones: mandos, guía y tablas. El dibujo está en escenas.js.
   El banco virtual nunca escribe el dato en el cuaderno: el estudiante lo lee y lo anota. */
const ruido = (st, t, per = 0.7) => { const k = Math.floor(t / per); return Math.round((E.rng(st.sem + k)() - 0.5) * 2.4); };
const azar = (a) => (Math.random() - 0.5) * 2 * a;
/* variación fija de la repetición k (no cambia al redibujar) */
const rep = (s, k, a, canal = 0) => (E.rng(s.sem + k * 7919 + canal * 104729)() - 0.5) * 2 * a;
const filas = (n) => Array.from({ length: n }, (_, i) => [i + 1]);
const NOMBRE_SOL = ['Sólido 1', 'Sólido 2', 'Sólido 3', 'Sólido 4'];
const calVacio = (b) => ({ mw: 0, Tw: b.Tamb, Tc: b.Tamb, Tth: b.Tamb, Te: b.Tamb });
const VEL = [['1', 'Tiempo real'], ['10', '×10'], ['30', '×30'], ['60', '×60']];

/* lectura bruta de la balanza con vaso, líquido y sólido colgado (g) */
function brutoArquimedes(s, b, sol, rhoL) {
  const base = b.vaso + b.agua * rhoL / E.rhoAgua(b.Tamb);
  const extra = s.pos === 'sumergido' ? E.empuje(sol, rhoL) + rep(s, s.k, 0.015, 1) : s.pos === 'fondo' ? sol.m : 0;
  return base + extra;
}

const STATIONS = [
/* ================= 1 ================= */
{
  id: 'solidos', grupo: 'Fluidos', titulo: 'Densidad de sólidos: tres métodos',
  objetivos: ['Determinar la densidad de sólidos regulares por tres métodos: geométrico, de la probeta y por el principio de Arquímedes.', 'Obtener la relación entre el empuje y el volumen de un cuerpo sumergido.'],
  pasos: ['Geométrico: mida cada dimensión del sólido 5 veces con el pie de rey («Medir otra vez» cambia el lugar de la medida) y anote la masa de la balanza.', 'Probeta: sirva agua, lea el volumen inicial en el fondo del menisco, sumerja el sólido y lea el volumen final. Repita 6 veces vaciando y sirviendo de nuevo.', 'Arquímedes: con el sólido colgado fuera del agua, tare la balanza. Sumérjalo sin tocar el vaso y anote la lectura. Repita 6 veces.', 'Pruebe también dejar caer el sólido al fondo del vaso y observe la balanza.', 'Repita para los cuatro sólidos. Use g de Popayán = 9,7765 m/s².'],
  analisis: ['Calcule la densidad de cada sólido por los tres métodos, con su incertidumbre.', 'Compare con tablas para identificar el material y calcule el % de error de cada método.', '¿Qué método es más eficiente? Explique con las incertidumbres.', 'Haga el diagrama de fuerzas del método de Arquímedes. ¿Qué registra la balanza cuando el cuerpo está sumergido? ¿Y cuando cae al fondo?'],
  tablas: [
    { id: 'm', titulo: 'Tabla 1 · Masas', cols: ['Sólido', 'Forma', 'm (g)'], filas: NOMBRE_SOL.map((x) => [x]) },
    ...NOMBRE_SOL.map((x, i) => ({ id: 'g' + i, titulo: `Tabla ${i + 2} · Geométrico · ${x}`, cols: ['Lectura', 'Dimensión 1 (mm)', 'Dimensión 2 (mm)', 'Dimensión 3 (mm)'], filas: filas(5) })),
    { id: 'p', titulo: 'Tabla 6 · Probeta', cols: ['Lectura', 'S1 V₀ (mL)', 'S1 V_f (mL)', 'S2 V₀', 'S2 V_f', 'S3 V₀', 'S3 V_f', 'S4 V₀', 'S4 V_f'], filas: filas(6) },
    { id: 'a', titulo: 'Tabla 7 · Arquímedes (lectura de la balanza tarada)', cols: ['Lectura', 'Sólido 1 (g)', 'Sólido 2 (g)', 'Sólido 3 (g)', 'Sólido 4 (g)'], filas: filas(6) },
    { id: 'r', titulo: 'Tabla 8 · Resultados', cols: ['Sólido', 'ρ geométrico (g/cm³)', 'ρ probeta (g/cm³)', 'ρ Arquímedes (g/cm³)', 'Material', 'ρ tabla', '% error'], filas: NOMBRE_SOL.map((x) => [x]) },
  ],
  notas: ['Temperatura y densidad del agua usadas', 'Respuestas del análisis y conclusiones'],
  mandos: [
    { id: 'sol', label: 'Sólido', type: 'select', options: NOMBRE_SOL.map((x, i) => [String(i), x]), reset: 1 },
    { id: 'metodo', label: 'Método', type: 'select', options: [['geo', 'Geométrico (pie de rey y balanza)'], ['prob', 'Probeta'], ['arq', 'Principio de Arquímedes']], reset: 1 },
    { type: 'button', label: 'Medir otra vez', primary: 1, si: (s) => s.metodo === 'geo', on: (s) => { s.k++; } },
    { id: 'v0', label: 'Agua a servir (mL aprox.)', type: 'range', min: 100, max: 180, step: 5, si: (s) => s.metodo === 'prob', reset: 1 },
    { id: 'dentro', label: 'Sólido', type: 'select', options: [['no', 'Fuera de la probeta'], ['si', 'Sumergido en la probeta']], si: (s) => s.metodo === 'prob' },
    { type: 'button', label: 'Vaciar y servir de nuevo', si: (s) => s.metodo === 'prob', on: (s) => { s.k++; s.dentro = 'no'; } },
    { id: 'pos', label: 'Posición del sólido', type: 'select', options: [['fuera', 'Colgado fuera del agua'], ['sumergido', 'Sumergido, sin tocar el vaso'], ['fondo', 'Hilo suelto: en el fondo']], si: (s) => s.metodo === 'arq' },
    { type: 'button', label: 'Tarar la balanza', si: (s) => s.metodo === 'arq', on: (s, b) => { s.tara = brutoArquimedes(s, b, b.solidos[+s.sol], E.rhoAgua(b.Tamb)); } },
    { type: 'button', label: 'Sacar, secar y repetir', si: (s) => s.metodo === 'arq', on: (s) => { s.k++; s.pos = 'fuera'; } },
  ],
  init: () => ({ sol: '0', metodo: 'geo', k: 0, v0: 150, dentro: 'no', pos: 'fuera', tara: 0, y: 0 }),
  cambio: (s) => { s.dentro = 'no'; s.pos = 'fuera'; s.tara = 0; s.k++; },
  docente: (b) => b.solidos.map((x, i) => `${NOMBRE_SOL[i]}: ${x.forma} de ${x.mat}, ρ = ${x.rho.toFixed(3)} g/cm³, V = ${x.V.toFixed(3)} cm³, m = ${x.m.toFixed(2)} g, medidas ${x.dim.map((d) => d.toFixed(2)).join(' × ')} mm`).concat(`Agua a ${b.Tamb.toFixed(1)} °C: ρ = ${E.rhoAgua(b.Tamb).toFixed(5)} g/cm³`),
},
/* ================= 2 ================= */
{
  id: 'liquidos', grupo: 'Fluidos', titulo: 'Densidad de líquidos por Arquímedes',
  objetivos: ['Determinar la densidad de varios líquidos con el principio de Arquímedes.'],
  pasos: ['Escoja un sólido. Con el vaso de agua sobre la balanza y el sólido colgado fuera, tare.', 'Sumerja el sólido completamente, sin tocar el vaso, y anote la lectura. Repita 6 veces, tarando antes de cada inmersión.', 'Cambie al líquido A y repita: tare, sumerja, lea. Luego B y C.', 'Si el sólido flota en algún líquido, observe qué marca la balanza y escoja otro sólido.'],
  analisis: ['Con el agua determine el volumen del sólido: V = m_agua desalojada / ρ_agua.', 'Con ese volumen calcule la densidad de cada líquido problema.', 'Compare con tablas para identificar cada líquido y calcule el % de error.', 'Haga el diagrama de fuerzas. ¿Qué registra la balanza cuando se sumerge el cuerpo?'],
  tablas: [
    { id: 'v', titulo: 'Tabla 1 · Volumen del sólido en agua', cols: ['Lectura', 'Lectura de la balanza (g)'], filas: filas(6) },
    { id: 'l', titulo: 'Tabla 2 · Líquidos problema', cols: ['Lectura', 'Líquido A (g)', 'Líquido B (g)', 'Líquido C (g)'], filas: filas(6) },
    { id: 'r', titulo: 'Tabla 3 · Resultados', cols: ['Líquido', 'ρ medida (g/cm³)', 'Sustancia', 'ρ tabla (g/cm³)', '% error'], filas: [['A'], ['B'], ['C']] },
  ],
  notas: ['Sólido usado, temperatura del agua y volumen obtenido', 'Respuestas del análisis y conclusiones'],
  mandos: [
    { id: 'sol', label: 'Sólido elegido', type: 'select', options: NOMBRE_SOL.map((x, i) => [String(i), x]), reset: 1 },
    { id: 'liq', label: 'Líquido en el vaso', type: 'select', options: [['agua', 'Agua de grifo'], ['0', 'Líquido A'], ['1', 'Líquido B'], ['2', 'Líquido C']], reset: 1 },
    { id: 'pos', label: 'Posición del sólido', type: 'select', options: [['fuera', 'Colgado fuera del líquido'], ['sumergido', 'Sumergido, sin tocar el vaso'], ['fondo', 'Hilo suelto: en el fondo']] },
    { type: 'button', label: 'Tarar la balanza', primary: 1, on: (s, b) => { s.tara = brutoArquimedes(s, b, b.solidos[+s.sol], rhoLiq(s, b)); } },
    { type: 'button', label: 'Sacar, secar y repetir', on: (s) => { s.k++; s.pos = 'fuera'; } },
  ],
  init: () => ({ sol: '2', liq: 'agua', pos: 'fuera', tara: 0, k: 0, y: 0 }),
  cambio: (s) => { s.pos = 'fuera'; s.tara = 0; s.k++; },
  docente: (b) => b.liquidos.map((l, i) => `Líquido ${'ABC'[i]}: ${l.nom}, ρ = ${l.rho.toFixed(4)} g/cm³`).concat(b.solidos.map((x, i) => `${NOMBRE_SOL[i]}: V = ${x.V.toFixed(3)} cm³, ρ = ${x.rho.toFixed(3)} g/cm³`)),
},
/* ================= 3 ================= */
{
  id: 'tension', grupo: 'Fluidos', titulo: 'Tensión superficial por capilaridad',
  objetivos: ['Determinar la tensión superficial del agua a temperatura ambiente con la ley de Jurin.'],
  pasos: ['Pese el capilar limpio y seco en la balanza analítica.', 'Con guantes y la jeringa, llénelo con una columna continua de mercurio. Mida la longitud de la columna con la regla (lea los dos extremos) y pese el capilar con mercurio.', 'Vacíe el mercurio y entréguelo al auxiliar. Repita para los tres capilares.', 'Tome la temperatura del agua. Pegue la regla al capilar con el cero en el extremo inferior.', 'Sumerja el capilar en el agua, sáquelo tapando el extremo superior y mida la columna. Cinco lecturas por capilar.'],
  analisis: ['Calcule el radio interno de cada capilar: r = √(m_Hg / (ρ_Hg π L)).', 'Calcule γ = ρgrh / (2 cos θ) suponiendo θ = 0° (vidrio limpio).', 'Compare con el valor de tablas a la temperatura del agua. ¿Hay diferencias? ¿Por qué?'],
  tablas: [
    { id: 'hg', titulo: 'Tabla 1 · Radio con mercurio', cols: ['Capilar', 'm vacío (g)', 'm con Hg (g)', 'm Hg (g)', 'Extremo izq. (mm)', 'Extremo der. (mm)', 'L Hg (mm)', 'r (mm)'], filas: [[1], [2], [3]] },
    { id: 'h', titulo: 'Tabla 2 · Altura de la columna de agua', cols: ['Lectura', 'h capilar 1 (mm)', 'h capilar 2 (mm)', 'h capilar 3 (mm)'], filas: filas(5) },
    { id: 'r', titulo: 'Tabla 3 · Resultados', cols: ['Capilar', 'r (mm)', 'h̄ (mm)', 'γ (N/m)', 'γ tabla (N/m)', '% error'], filas: [[1], [2], [3]] },
  ],
  notas: ['Temperatura del agua, densidades del agua y del mercurio usadas', 'Conclusiones'],
  mandos: [
    { id: 'cap', label: 'Capilar', type: 'select', options: [['0', 'Capilar 1'], ['1', 'Capilar 2'], ['2', 'Capilar 3']], reset: 1 },
    { id: 'etapa', label: 'Etapa', type: 'select', options: [['hg', 'Pesar y llenar con mercurio'], ['agua', 'Capilar en agua']], reset: 1 },
    { type: 'button', label: 'Llenar con la jeringa', primary: 1, si: (s) => s.etapa === 'hg' && s.L == null, on: (s) => { s.L = 25 + Math.random() * 30; s.x0 = 3 + Math.random() * 12; } },
    { type: 'button', label: 'Vaciar el mercurio', si: (s) => s.etapa === 'hg' && s.L != null, on: (s) => { s.L = null; } },
    { type: 'button', label: 'Sumergir y extraer tapando', primary: 1, si: (s) => s.etapa === 'agua', on: (s) => { s.k++; s.fuera = 0.01; } },
    { type: 'button', label: 'Volver a sumergir', si: (s) => s.etapa === 'agua' && s.fuera, on: (s) => { s.fuera = 0; } },
  ],
  init: () => ({ cap: '0', etapa: 'hg', L: null, x0: 5, k: 0, fuera: 0 }),
  cambio: (s) => { s.L = null; s.fuera = 0; },
  docente: (b) => b.capilares.map((c, i) => `Capilar ${i + 1}: r = ${c.r.toFixed(4)} mm, m vacío = ${c.mv.toFixed(4)} g, ángulo de contacto real ${c.theta.toFixed(1)}°, h = ${E.jurin(E.gammaAgua(b.Tamb), c.theta, E.rhoAgua(b.Tamb), c.r).toFixed(1)} mm`).concat(`Agua a ${b.Tamb.toFixed(1)} °C: γ = ${(E.gammaAgua(b.Tamb) * 1000).toFixed(2)} mN/m; ρ_Hg = ${E.rhoHg(b.Tamb).toFixed(3)} g/cm³`, 'Un ángulo de contacto mayor que cero (capilar algo sucio) da γ menor que el de tablas.'),
},
/* ================= 4 ================= */
{
  id: 'viscosidad', grupo: 'Fluidos', titulo: 'Viscosidad por la ley de Stokes', crono: true,
  objetivos: ['Determinar el coeficiente de viscosidad η de dos líquidos con la ley de Stokes.'],
  pasos: ['Mida el diámetro interno de cada tubo con el pie de rey. Coloque las dos marcas y mida la distancia entre ellas.', 'Lea la densidad de cada líquido con el densímetro y su temperatura.', 'Mida el diámetro de cada balín 5 veces con el micrómetro y su masa en la balanza analítica.', 'Suelte el balín por el agujero del tapón y cronometre el paso entre las dos marcas (mire de frente, a la altura de cada marca).', 'Recoja el balín con el imán. Use 5 balines en cada tubo.'],
  analisis: ['¿Qué influencia tiene la velocidad límite? ¿Por qué la primera marca no debe estar en la superficie?', 'Calcule η = 2r²g(ρ_s − ρ_l) / (9v(1 + 2,4 r/R)) para cada balín y promedie.', '¿De qué líquidos se trata? Compare con tablas a la temperatura medida y calcule el % de error.', 'Verifique que el número de Reynolds es pequeño.'],
  tablas: [
    { id: 'b', titulo: 'Tabla 1 · Balines', cols: ['Balín', 'd1 (mm)', 'd2 (mm)', 'd3 (mm)', 'd4 (mm)', 'd5 (mm)', 'm (g)'], filas: filas(10) },
    { id: 't', titulo: 'Tabla 2 · Tiempos de caída', cols: ['Balín', 'Tubo', 'Distancia (cm)', 't (s)', 'v (cm/s)', 'η (Pa·s)'], filas: filas(10) },
    { id: 'l', titulo: 'Tabla 3 · Líquidos', cols: ['Tubo', 'D interno (mm)', 'ρ densímetro (g/cm³)', 'T (°C)', 'η promedio (Pa·s)', 'Líquido', '% error'], filas: [[1], [2]] },
  ],
  notas: ['Densidad del acero de los balines (m/V)', 'Respuestas del análisis y conclusiones'],
  mandos: [
    { id: 'tubo', label: 'Tubo', type: 'select', options: [['0', 'Tubo 1'], ['1', 'Tubo 2']], reset: 1 },
    { id: 'bal', label: 'Balín', type: 'select', options: Array.from({ length: 10 }, (_, i) => [String(i), 'Balín ' + (i + 1)]), reset: 1 },
    { type: 'button', label: 'Soltar el balín', primary: 1, on: (s, b, t) => { const tb = b.tubos[+s.tubo]; s.caida = { tubo: +s.tubo, t0: t, v: E.vLimite(b.balines[+s.bal], b.rhoAcero, tb) * (1 + azar(0.004)) }; } },
    { type: 'button', label: 'Recoger con el imán', on: (s) => { s.caida = null; } },
    { type: 'button', label: 'Medir el balín otra vez', on: (s) => { s.k++; } },
    { id: 'm1', label: 'Marca superior (cm bajo la superficie)', type: 'range', min: 2, max: 40, step: 1 },
    { id: 'm2', label: 'Marca inferior (cm bajo la superficie)', type: 'range', min: 45, max: 90, step: 1 },
  ],
  init: () => ({ tubo: '0', bal: '0', caida: null, k: 0, m1: 20, m2: 70 }),
  cambio: (s) => { s.caida = null; },
  docente: (b) => b.tubos.map((t, i) => `Tubo ${i + 1}: ${t.nom}, η = ${t.eta.toFixed(3)} Pa·s a ${b.Tamb.toFixed(1)} °C, ρ = ${t.rho.toFixed(4)} g/cm³, D = ${t.D.toFixed(2)} mm, v (balín 1) = ${E.vLimite(b.balines[0], b.rhoAcero, t).toFixed(3)} cm/s`).concat(`Acero ρ = ${b.rhoAcero.toFixed(3)} g/cm³; balines ${b.balines.map((d) => d.toFixed(3)).join(', ')} mm`, 'La corrección de Ladenburg de la guía queda ≈1 % por encima de la de Faxén usada en la simulación.'),
},
/* ================= 5 ================= */
{
  id: 'young', grupo: 'Elasticidad y calor', titulo: 'Ley de Hooke y módulo de elasticidad',
  objetivos: ['Estudiar experimentalmente el comportamiento de elementos elásticos.', 'Comparar resortes y bandas elásticas con el sistema muscular.', 'Determinar el módulo de elasticidad.'],
  pasos: ['Mida la longitud L₀ del resorte colgado del dinamómetro, sin pesas.', 'Mida con el calibrador el diámetro del alambre y calcule su sección S.', 'Cuelgue pesas de distinta masa (unas 5, sin pasar el límite elástico). Para cada una anote L y la fuerza del dinamómetro.', 'Repita con el otro resorte y con la banda elástica.', 'Con la banda: cargue de 0 a 300 g y descargue de 300 g a 0, anotando L de subida y de bajada.'],
  analisis: ['Calcule ΔL = L − L₀ y x = ΔL/L₀ para cada masa.', 'Calcule K = F/ΔL para cada pesa y por mínimos cuadrados con la gráfica de F contra ΔL.', 'Calcule el esfuerzo F/S y el módulo E = (F/S)/(ΔL/L₀).', '¿La ley de Hooke es una ley o una definición? Compare resorte y banda: ¿cuál es lineal?, ¿hay histéresis?'],
  tablas: [
    { id: 't1', titulo: 'Tabla 1 · Resorte 1', cols: ['Masa (g)', 'L₀ (cm)', 'L (cm)', 'ΔL (cm)', 'x = ΔL/L₀', 'F (N)', 'K (N/m)'], filas: Array.from({ length: 6 }, () => []) },
    { id: 't2', titulo: 'Tabla 2 · Resorte 2', cols: ['Masa (g)', 'L₀ (cm)', 'L (cm)', 'ΔL (cm)', 'x = ΔL/L₀', 'F (N)', 'K (N/m)'], filas: Array.from({ length: 6 }, () => []) },
    { id: 't3', titulo: 'Tabla 3 · Banda elástica: carga y descarga', cols: ['Masa (g)', 'F (N)', 'L subiendo (cm)', 'L bajando (cm)'], filas: Array.from({ length: 7 }, () => []) },
  ],
  notas: ['Diámetro del alambre y sección S de cada resorte; ancho y espesor de la banda', 'K y E de cada elemento', 'Respuestas del cuestionario'],
  mandos: [
    { id: 'el', label: 'Elemento', type: 'select', options: [['res1', 'Resorte 1 (espiras juntas)'], ['res2', 'Resorte 2 (espiras abiertas)'], ['banda', 'Banda elástica']], reset: 1 },
    { id: 'masa', label: 'Masa colgada (g)', type: 'range', min: 0, max: 300, step: 10 },
    { type: 'button', label: 'Cambiar por uno nuevo', si: (s) => s.set > 0.05, on: (s) => { s.set = 0; } },
  ],
  init: () => ({ el: 'res1', masa: 0, set: 0, cmax: 0, prev: 0, sube: true, L: null, vL: 0 }),
  cambio: (s) => { s.masa = 0; s.set = 0; s.cmax = 0; s.prev = 0; s.L = null; },
  docente: (b) => { const r = b.resortes; return [`Resorte 1: k = ${r.res1.k.toFixed(2)} N/m, tensión inicial ${r.res1.F0.toFixed(2)} N, L₀ = ${r.res1.L0.toFixed(1)} mm, d = ${r.res1.d.toFixed(3)} mm, D = ${r.res1.D.toFixed(2)} mm, N = 100, masa ${r.res1.ms.toFixed(1)} g`, `Resorte 2: k = ${r.res2.k.toFixed(2)} N/m, L₀ = ${r.res2.L0.toFixed(1)} mm, d = ${r.res2.d.toFixed(3)} mm, D = ${r.res2.D.toFixed(2)} mm, N = 60, límite elástico ${r.res2.lim.toFixed(2)} N`, `Banda: E = ${(r.banda.Ey / 1e6).toFixed(2)} MPa (neo-Hooke), sección ${r.banda.a.toFixed(2)} × ${r.banda.e.toFixed(2)} mm, L₀ = ${r.banda.L0.toFixed(1)} mm`, 'En un resorte el alambre trabaja a torsión: el material lo describe G = 8kND³/d⁴, no la E de la guía.']; },
},
/* ================= 6 ================= */
{
  id: 'dilatacion', grupo: 'Elasticidad y calor', titulo: 'Dilatación lineal',
  objetivos: ['Determinar el coeficiente medio de dilatación lineal α de varillas metálicas.'],
  pasos: ['Mida la longitud L₀ de la varilla (del tornillo fijo a la punta del comparador) y la temperatura ambiente.', 'Monte la varilla y ponga el comparador en cero.', 'Encienda la estufa. Cuando salga vapor por la manguera de escape espere 5 minutos.', 'Mida la temperatura del vapor a la salida y lea la dilatación en el comparador (cuente las vueltas completas: 1 vuelta = 1 mm).', 'Repita con las otras varillas.'],
  analisis: ['Calcule α = ΔL / (L₀ ΔT) para cada varilla.', 'Identifique el material de cada varilla.', 'Compare con el valor de tablas y calcule el % de error. ¿Por qué el agua no hierve a 100 °C en Popayán?'],
  tablas: [
    { id: 't1', titulo: 'Tabla 1 · Coeficientes de dilatación', cols: ['Varilla', 'L₀ (mm)', 'T₀ (°C)', 'T vapor (°C)', 'ΔT (°C)', 'ΔL (mm)', 'α (°C⁻¹)', 'Material', '% error'], filas: [[1], [2], [3]] },
    { id: 't2', titulo: 'Tabla 2 · Calentamiento de una varilla (opcional)', cols: ['t (min)', 'T vapor (°C)', 'ΔL (mm)'], filas: Array.from({ length: 10 }, () => []) },
  ],
  notas: ['Temperatura de ebullición observada en Popayán', 'Conclusiones'],
  mandos: [
    { id: 'var', label: 'Varilla', type: 'select', options: [['0', 'Varilla 1'], ['1', 'Varilla 2'], ['2', 'Varilla 3']], reset: 1 },
    { id: 'estufa', label: 'Estufa', type: 'select', options: [['no', 'Apagada'], ['si', 'Encendida']] },
    { id: 'vel', label: 'Velocidad del tiempo', type: 'select', options: VEL },
    { type: 'button', label: 'Poner el comparador en cero', on: (s, b) => { s.cero = -E.dilatacion(b.varillas[+s.var], s.z.Tvar, b.Tamb); } },
  ],
  init: () => ({ var: '0', estufa: 'no', vel: '1', tl: 0, z: null, cero: 0 }),
  cambio: (s) => { if (s.z) s.z.Tvar = s.z.Tamb0; s.cero = azar(0.3); },
  docente: (b) => b.varillas.map((v, i) => `Varilla ${i + 1}: ${v.mat}, α = ${(v.alfa * 1e6).toFixed(2)}×10⁻⁶ °C⁻¹, L₀ = ${v.L0.toFixed(1)} mm, ΔL esperado = ${E.dilatacion(v, b.Teb - 0.15, b.Tamb).toFixed(3)} mm`).concat(`T ambiente ${b.Tamb.toFixed(1)} °C; ebullición a ${b.kPa.toFixed(1)} kPa: ${b.Teb.toFixed(2)} °C; error del termómetro ${b.termo.toFixed(2)} °C`),
},
/* ================= 7 ================= */
{
  id: 'calorimetro', grupo: 'Elasticidad y calor', titulo: 'Capacidad calorífica de un calorímetro',
  objetivos: ['Determinar la capacidad calorífica del calorímetro y sus accesorios por el método de mezclas.'],
  pasos: ['Pese el calorímetro vacío con tapa, agitador y termómetro.', 'Vierta agua fría (menos de la mitad), agite, espere y lea su temperatura. Pese calorímetro + agua fría.', 'Lea la temperatura del agua que hierve en el calentador.', 'Vierta rápido el agua caliente (más que la fría), tape y agite. Lea la temperatura máxima de la mezcla y pese de nuevo.', 'Vacíe, seque y repita el procedimiento.'],
  analisis: ['Escriba el balance: m_c c (T_c − T_e) = (m_f c + C)(T_e − T_f).', 'Despeje C (cal/°C) y el calor específico del calorímetro c_cal = C/m_cal.', '¿Qué errores hacen que C salga mayor o menor? Este resultado se usa en la práctica siguiente.'],
  tablas: [
    { id: 't1', titulo: 'Tabla 1 · Método de mezclas', cols: ['Ensayo', 'm cal (g)', 'm cal + fría (g)', 'm fría (g)', 'T fría (°C)', 'T caliente (°C)', 'm total (g)', 'm caliente (g)', 'T equilibrio (°C)'], filas: [[1], [2], [3]] },
    { id: 't2', titulo: 'Tabla 2 · Resultados', cols: ['Ensayo', 'C (cal/°C)', 'c cal (cal/g·°C)'], filas: [[1], [2], [3]] },
  ],
  notas: ['C promedio con su incertidumbre', 'Conclusiones'],
  mandos: [
    { id: 'fria', label: 'Agua fría a verter (g aprox.)', type: 'range', min: 60, max: 140, step: 5, si: (s) => s.etapa === 0 },
    { type: 'button', label: 'Verter agua fría', primary: 1, si: (s) => s.etapa === 0, on: (s, b) => { E.verter(s.z = s.z || calVacio(b), s.fria + azar(4), b.Tgrifo); s.etapa = 1; } },
    { id: 'cal', label: 'Agua caliente a verter (g aprox.)', type: 'range', min: 100, max: 220, step: 5, si: (s) => s.etapa === 1 },
    { type: 'button', label: 'Verter agua caliente y tapar', primary: 1, si: (s) => s.etapa === 1, on: (s, b) => { E.verter(s.z = s.z || calVacio(b), s.cal + azar(5), b.Teb - 0.4 - Math.random()); s.etapa = 2; s.chorro = 1; } },
    { id: 'agita', label: 'Agitador', type: 'select', options: [['si', 'Agitando'], ['no', 'Quieto']] },
    { type: 'button', label: 'Vaciar y secar', si: (s) => s.etapa > 0, on: (s, b) => { s.z = calVacio(b); s.z.Tc += azar(0.5); s.etapa = 0; } },
  ],
  init: () => ({ fria: 100, cal: 150, agita: 'si', etapa: 0, z: null, chorro: 0 }),
  docente: (b) => [`m cal = ${b.cal.m.toFixed(2)} g, C = ${b.cal.C.toFixed(2)} cal/°C, c cal = ${(b.cal.C / b.cal.m).toFixed(3)} cal/g·°C`, `Agua del grifo ${b.Tgrifo.toFixed(1)} °C; agua hirviendo ${b.Teb.toFixed(2)} °C; pérdidas ${b.cal.kl.toFixed(3)} cal/s·°C`, 'Al verter se pierden 0,4–1,4 °C: el método da C algo mayor que el real.'],
},
/* ================= 8 ================= */
{
  id: 'joule', grupo: 'Elasticidad y calor', titulo: 'Equivalente mecánico del calor',
  objetivos: ['Hallar el factor de conversión entre la caloría y el julio.', 'Aplicar un método eléctrico para encontrarlo.'],
  pasos: ['Use la capacidad calorífica C del calorímetro de la práctica anterior (es el mismo equipo).', 'Pese el calorímetro vacío, vierta agua fría y pese de nuevo. Lea la temperatura inicial.', 'Conecte la fuente: el cronómetro del laboratorio arranca. Agite suavemente todo el tiempo.', 'Cada 2 minutos anote V e I. A los 20 minutos desconecte y lea la temperatura final (espere el máximo).'],
  analisis: ['Calcule V̄ e Ī y la energía eléctrica W = V̄ Ī t.', 'Calcule el calor Q = (m_a c_a + C)(T_f − T_i) y J = W/Q.', 'Exprese J con su cota de error y compárelo con 4,186 J/cal. ¿Por qué sale mayor?'],
  tablas: [
    { id: 'vi', titulo: 'Tabla 1 · Lecturas cada 2 minutos', cols: ['t (min)', 'V (V)', 'I (A)'], filas: Array.from({ length: 11 }, (_, i) => [i * 2]) },
    { id: 'r', titulo: 'Tabla 2 · Resultado', cols: ['Ensayo', 'm cal (g)', 'm cal + agua (g)', 'm agua (g)', 'T inicial (°C)', 'T final (°C)', 'V̄ (V)', 'Ī (A)', 't (s)', 'J (J/cal)'], filas: [[1], [2]] },
  ],
  notas: ['C usada (de la práctica anterior)', 'Cálculo del error de J y conclusiones'],
  mandos: [
    { id: 'agua', label: 'Agua a verter (g aprox.)', type: 'range', min: 150, max: 250, step: 5, si: (s) => s.etapa === 0 },
    { type: 'button', label: 'Verter agua fría', primary: 1, si: (s) => s.etapa === 0, on: (s, b) => { E.verter(s.z = s.z || calVacio(b), s.agua + azar(4), b.Tgrifo); s.etapa = 1; } },
    { id: 'on', label: 'Fuente de c.a.', type: 'select', options: [['no', 'Desconectada'], ['si', 'Conectada']], si: (s) => s.etapa > 0 },
    { id: 'vf', label: 'Perilla de la fuente (V)', type: 'range', min: 0, max: 8, step: 0.1, si: (s) => s.etapa > 0 },
    { id: 'agita', label: 'Agitador', type: 'select', options: [['si', 'Agitando'], ['no', 'Quieto']], si: (s) => s.etapa > 0 },
    { id: 'vel', label: 'Velocidad del tiempo', type: 'select', options: VEL },
    { type: 'button', label: 'Cronómetro a cero', si: (s) => s.on === 'no', on: (s) => { s.tl = 0; } },
    { type: 'button', label: 'Vaciar y secar', si: (s) => s.etapa > 0 && s.on === 'no', on: (s, b) => { s.z = calVacio(b); s.etapa = 0; s.tl = 0; } },
  ],
  init: () => ({ agua: 200, etapa: 0, on: 'no', vf: 6, agita: 'si', vel: '1', tl: 0, z: null, W: 0 }),
  docente: (b) => [`C = ${b.cal.C.toFixed(2)} cal/°C (la misma de la práctica 7), m cal = ${b.cal.m.toFixed(2)} g`, `R = ${b.R0.toFixed(3)} Ω a 20 °C; a 6 V: P ≈ ${(36 / b.R0).toFixed(1)} W`, 'Con agitación y 20 min el J medido sale 1–5 % sobre 4,186 J/cal por las pérdidas al ambiente.'],
},
];
const rhoLiq = (s, b) => s.liq === 'agua' ? E.rhoAgua(b.Tamb) : b.liquidos[+s.liq].rho;
