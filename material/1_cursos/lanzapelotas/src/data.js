/* Una sola fuente de verdad: medidas, cotización, pasos, entrenamientos y fuentes. */
const DIM = {                    // mm
  wheelD: 100, wheelW: 24, gap: 28, motorD: 42, motorL: 66.5, motorHoles: 29,
  plateW: 180, plateH: 300, plateT: 4, baseL: 480, baseW: 220, baseT: 15,
  tubeID: 43.7, tubeOD: 48.3, hopperH: 1000, rotorD: 140, rotorH: 45, pocketD: 44, pocketR: 45, chuteDeg: 30,
};

/* Precios en COP consultados el 29-11-2026.
   src: 'ficha' = página del producto abierta · 'listado' = visto en un resultado de búsqueda · 'estimado' = sin fuente. */
const ML = 'https://listado.mercadolibre.com.co/';
const BOM = [
  // [grupo, elemento, especificación, ref, cant, precio, src, tienda, url, alternativa no comercial/reciclada, opcional]
  ['Propulsión', 'Motor DC 775 rápido, eje 5 mm', '12–24 V, 20 000 rpm a 24 V (≈10 000 a 12 V), rosca M4 a 29 mm', '«Spindle 775 eje D 5 mm»', 2, 89500, 'listado', 'Mercado Libre', ML + '775-motor', 'Motores 550/775 de taladros inalámbricos dañados (quitar la caja reductora)'],
  ['Propulsión', 'Ruedas de scooter 100 × 24 mm (par)', 'Poliuretano 85–88A, núcleo de aluminio', 'Freedare 100 mm', 1, 156000, 'listado', 'Mercado Libre', ML + 'ruedas-de-scooters-de-100-mm', 'Ruedas de un scooter o patineta en desuso (sin grietas ni despegues)'],
  ['Propulsión', 'Buje adaptador eje 5 mm → rueda', 'Aluminio torneado, 2 mitades Ø22 con prisionero M4', 'Plano en la sección Planos', 2, 30000, 'estimado', 'Taller de torno', '', 'Acople hexagonal 5→12 mm (Merkatronix, $14 000) + disco de triplex duro'],
  ['Estructura', 'Lámina de aluminio 4 mm, 180 × 300 mm', 'Placa porta-motores', '—', 1, 35000, 'estimado', 'Distribuidor de aluminio', '', 'Aluminio de avisos o carcasas viejas (mínimo 3 mm)'],
  ['Estructura', 'Triplex 15 mm (fracción de lámina)', 'Base 480 × 220 y refuerzos; la lámina entera cuesta $145 900', 'Arauco 884275', 1, 45000, 'estimado', 'Homecenter', 'https://www.homecenter.com.co/homecenter-co/product/884277/triplex-15mm-122x244-metros/884275/', 'Retal de carpintería o repisa vieja'],
  ['Estructura', 'Ángulos de aluminio y tornillería', 'Ángulo 1" × 3 mm (30 cm), M4/M5 con tuercas autofrenantes, tirafondos', '—', 1, 30000, 'estimado', 'Ferretería', '', 'Tornillos recuperados; las tuercas autofrenantes, nuevas'],
  ['Alimentación', 'Tubo PVC presión 1½" × 1 m', 'Øext 48,3 mm, int ≈43,7 mm: tolva y rampa', 'Pavco 04593', 2, 13900, 'ficha', 'Homecenter', 'https://www.homecenter.com.co/homecenter-co/product/04593/tubo-11-2x1m-presion-21-200-psi/04593/', 'Sobrante de plomería'],
  ['Alimentación', 'Servomotor MG996R', '11 kg·cm a 6 V, piñones metálicos, 180°', 'MOT1006', 1, 31900, 'ficha', 'Electronilab (agotado el día de consulta)', 'https://electronilab.co/tienda/servomotor-mg996r-11kg-4-8-v-tower-pro-pinoneria-metalica/', 'Motor de limpiaparabrisas con final de carrera (requiere cambiar el programa)'],
  ['Alimentación', 'Rotor y carcasa del alimentador', 'Triplex: 3 discos Ø140 × 15 + 2 tapas de 9 mm, sierra copa 44 mm', 'Plano en la sección Planos', 1, 20000, 'estimado', 'Carpintería', '', 'Retal; o imprimir en PETG (≈200 g)'],
  ['Electrónica', 'Arduino Nano V3 compatible + cable', 'ATmega328, 5 V', 'ARD0008', 1, 37300, 'ficha', 'Electronilab', 'https://electronilab.co/tienda/arduino-nano-v3-atmega328-5v-cable-usb/', 'Un Arduino UNO que ya tenga'],
  ['Electrónica', 'Driver BTS7960 43 A', 'Uno por motor', 'DRV-BTS7960', 2, 34600, 'listado', 'Didácticas Electrónicas', 'https://www.didacticaselectronicas.com/shop/drv-bts7960-controlador-motor-puente-h-bts7960-43a-9937', 'Ninguna recomendable'],
  ['Electrónica', 'Regulador XL4015 5 A', 'Ajustado a 5,5 V para el servo y el Nano (pin 5V a 5,0 V: ver paso 10)', 'FUM0038', 2, 9900, 'ficha', 'Electronilab', 'https://electronilab.co/tienda/convertidor-dc-dc-xl4015-buck-reductor-5a/', 'Cargador USB de carro de 2 A o más'],
  ['Electrónica', 'Potenciómetro lineal 10 kΩ', 'Velocidad, efecto, intervalo', 'Electronilab B10K', 3, 1500, 'listado', 'Electronilab', 'https://electronilab.co/tienda/potenciometro-lineal-b-10k-ohm-15mm/', 'De un equipo de sonido viejo (lineal)'],
  ['Electrónica', 'Perilla de aluminio 15 × 17 mm', '', 'I3M0012', 3, 2800, 'listado', 'Electronilab', 'https://electronilab.co/tienda/perilla-metalica-aluminio-para-potenciometro-knob-15x17mm/', 'Reciclada'],
  ['Electrónica', 'Pulsador, zumbador activo 5 V, caja plástica, cables dupont', '', '—', 1, 28000, 'estimado', 'Tienda de electrónica', '', 'Caja de empalmes o recipiente rígido'],
  ['Energía', 'Batería AGM 12 V 12 Ah', '151 × 101 × 98 mm, 3,2 kg', 'Kaise KB12120-F2', 1, 100800, 'ficha', 'Emergente (cotizar)', 'https://www.emergente.com.co/producto/bateria-12v-12ah-agm-kaise', 'Batería de UPS en buen estado (12 V ≥7 Ah, medir antes)'],
  ['Energía', 'Cargador 12 V 2 A para AGM', 'Con corte automático', '—', 1, 50050, 'listado', 'Mercado Libre', ML + 'cargador-bateria-agm', 'Cargador de UPS no sirve suelto: compre uno'],
  ['Energía', 'Paro de emergencia 22 mm con caja (NC)', 'Hongo rojo con enclavamiento', '—', 1, 18000, 'listado', 'Internacional de Eléctricos', 'https://interelectricos.com.co/inicio/362/parada-de-emergencia-22-mm-con-caja?content_only=1', 'No sustituir'],
  ['Energía', 'Relé automotriz 12 V 40 A + base + diodo 1N4007', 'Es quien corta los motores; el paro solo corta su bobina', '—', 1, 15000, 'estimado', 'Autopartes', '', 'Relé de un carro (probado)'],
  ['Energía', 'Portafusible en línea ATC + fusibles 30 A', 'A menos de 15 cm del borne positivo', '—', 1, 15000, 'estimado', 'Autopartes', '', 'No sustituir por alambre'],
  ['Energía', 'Cable 14 AWG (4 m), terminales, pulsador de rearme (NA, momentáneo)', '', '—', 1, 35000, 'estimado', 'Ferretería eléctrica', '', 'Cable de instalación sobrante de calibre suficiente'],
  ['Energía', 'Conector XT60 (par)', '', 'Electronilab XT60', 2, 3900, 'listado', 'Electronilab (agotado)', 'https://electronilab.co/tienda/conector-macho-y-hembra-xt60/', 'Terminales de pala aislados'],
  ['Protección', 'Guarda: policarbonato 3 mm o malla + gafas de squash', 'Cubre las ruedas por todos los lados', '—', 1, 70000, 'estimado', 'Plásticos / tienda deportiva', '', 'Guarda de ventilador metálico; las gafas, nuevas'],
  ['Soporte', 'Trípode de parlante o base lastrada', 'Soporta ≥15 kg, patas abiertas', '—', 1, 90000, 'estimado', 'Tienda de audio', '', 'Trípode viejo, mesa baja o caja lastrada', true],
  ['Soporte', 'Tacómetro óptico', 'Para calibrar las rpm (o pida uno prestado)', '—', 1, 60000, 'estimado', 'Electrónica / ferretería', '', 'Del laboratorio de física', true],
  ['Soporte', 'Pelotas Dunlop doble amarillo', 'Precio por unidad; 20 pelotas', 'Dunlop Pro XX', 20, 30000, 'listado', 'Racket Center', 'https://racketcenter.com.co/categoria/squash/pelotas-squash/', 'Pelotas usadas del club', true],
].map(([grupo, item, spec, ref, qty, price, src, store, url, alt, opt]) => ({ grupo, item, spec, ref, qty, price, src, store, url, alt, opt: !!opt }));

const TOOLS = ['Taladro y brocas 3–8 mm', 'Sierra caladora o serrucho', 'Sierra copa 44 mm y 20 mm', 'Escuadra, metro y calibrador', 'Lima y lija', 'Destornilladores y llaves Allen', 'Cautín, estaño y termoencogible', 'Pinza ponchadora', 'Multímetro', 'Tacómetro óptico', 'Computador con Arduino IDE', 'Celular con cámara lenta (calibración)', 'Torno (solo para los bujes: encargarlo)'];

const PARTS = {                  // id: [capa, nombre, qué hace]
  base: ['estructura', 'Base de triplex 15 mm', 'Reúne todo y baja el centro de masa. 480 × 220 mm.'],
  plate: ['estructura', 'Placa porta-motores', 'Aluminio 4 mm. Los motores se atornillan directo; las ranuras del motor inferior ajustan la separación de 26 a 34 mm.'],
  angles: ['estructura', 'Ángulos de unión', 'Mantienen la placa a escuadra con la base. Si vibra, las pelotas se desvían.'],
  motorT: ['propulsion', 'Motor superior', 'Más rápido que el inferior produce liftado (topspin).'],
  motorB: ['propulsion', 'Motor inferior', 'Más rápido que el superior produce cortado (backspin). Va en ranuras.'],
  hubs: ['propulsion', 'Bujes adaptadores', 'Reemplazan los rodamientos de la rueda y la fijan al eje de 5 mm. Deben quedar centrados.'],
  wheelT: ['propulsion', 'Rueda superior', 'Poliuretano Ø100. Almacena la energía que se entrega a la pelota en unos 8 ms.'],
  wheelB: ['propulsion', 'Rueda inferior', 'Gira en sentido contrario a la superior.'],
  chute: ['alimentacion', 'Rampa PVC a 30°', 'Lleva la pelota centrada hasta el punto de mordida.'],
  feeder: ['alimentacion', 'Carcasa del alimentador', 'Dos tapas: el piso tiene la boca de salida, el techo la entrada de la tolva, desfasadas 90 mm.'],
  rotor: ['alimentacion', 'Rotor dosificador', 'Alojamiento de 44 mm: toma una pelota bajo la tolva y la suelta sobre la rampa. Nunca pasan dos.'],
  servo: ['alimentacion', 'Servo MG996R', 'Gira el rotor 180° y regresa.'],
  hopper: ['alimentacion', 'Tolva tubular', 'Fila única de unas 25 pelotas: sin atascos ni agitador.'],
  box: ['electronica', 'Caja de control', 'Tapa con perillas de velocidad, efecto e intervalo y botón de inicio.'],
  nano: ['electronica', 'Arduino Nano', 'Genera el PWM, mueve el servo y avisa con un pitido antes de cada pelota.'],
  drivers: ['electronica', 'Dos drivers BTS7960', 'Puentes H que regulan cada motor.'],
  buck: ['electronica', 'Reguladores XL4015', 'Uno para el servo y otro para la lógica: así el servo no reinicia el Nano.'],
  battery: ['energia', 'Batería AGM 12 V 12 Ah', 'Sellada, sin red eléctrica dentro de la cancha.'],
  fuse: ['energia', 'Fusible 30 A y relé', 'El fusible protege el cable; el relé corta toda la máquina al pulsar el paro y no vuelve a cerrar sin el botón de rearme.'],
  estop: ['energia', 'Paro de emergencia', 'Hongo rojo al alcance del entrenador.'],
  wires: ['energia', 'Cableado de potencia', 'Cable 14 AWG, corto y sujeto.'],
  guard: ['proteccion', 'Guarda de ruedas', 'Impide tocar las ruedas y contiene fragmentos. Solo quedan abiertas la entrada y la salida.'],
  tripod: ['estructura', 'Trípode y articulación', 'Fija altura e inclinación (−5° a +35°).'],
};

const STEPS = [
  ['Reunir y verificar', [], 'Compre y revise todo antes de cortar. Mida el eje, la rosca y la separación de agujeros de SUS motores y el ancho de SUS ruedas: los planos suponen 5 mm, M4 a 29 mm y 24 mm.', 'Cada motor gira libre y suena parejo alimentado 2 s con la batería (con fusible).'],
  ['Cortar la base', ['base'], 'Corte el triplex a 480 × 220 mm. Marque el eje central a lo largo y las posiciones del plano de la base. Lije y selle.', 'Diagonales iguales (±2 mm).'],
  ['Taladrar la placa de motores', ['plate'], 'Imprima o trace el plano a escala 1:1. Marque con punzón, haga guías de 3 mm y luego el diámetro final. Las ranuras del motor inferior se hacen con dos agujeros y lima.', 'Centros de motor a 128 mm; los dos sobre la misma vertical.'],
  ['Montar la placa en la base', ['angles'], 'Dos ángulos, uno a cada lado de la placa, con tuercas autofrenantes.', 'Escuadra a 90° en los dos sentidos.'],
  ['Montar los motores', ['motorT', 'motorB'], 'Dos tornillos M4 × 8 por motor (no más largos: tocan el bobinado). Apriete el superior; deje el inferior apenas apretado en el centro de la ranura.', 'Los ejes quedan paralelos: mida entre puntas y en la raíz.'],
  ['Bujes y ruedas', ['hubs', 'wheelT', 'wheelB'], 'Extraiga los rodamientos, monte las dos mitades del buje, pase el tornillo y apriete el prisionero contra la cara plana del eje, con fijador de roscas. Deslice el motor inferior hasta que un calibre de 28 mm pase justo entre las ruedas.', 'Girando a mano, el borde no se mueve más de 0,5 mm. Si vibra, rehaga el buje antes de seguir.'],
  ['Rampa de entrada', ['chute'], 'Corte el PVC y fíjelo con dos abrazaderas sobre soportes de triplex, a 30°, apuntando al centro de la separación y a 5 mm de las ruedas.', 'Una pelota soltada arriba rueda y toca las dos ruedas a la vez.'],
  ['Alimentador', ['feeder', 'rotor', 'servo'], 'Pegue los 3 discos, perfore el alojamiento a 45 mm del centro, monte el rotor sobre el brazo del servo y encierre entre las dos tapas con separadores de 47 mm.', 'Moviendo a mano 180° la pelota cae sola y no pasa una segunda.'],
  ['Tolva', ['hopper'], 'Encaje 1 m de PVC en la tapa superior y asegúrelo con una abrazadera a un listón vertical.', '25 pelotas bajan sin trabarse.'],
  ['Electrónica de control', ['box', 'nano', 'drivers', 'buck'], 'ANTES de conectar nada a los reguladores, ajústelos con multímetro: 5,5 V para el servo y 5,0 V para el pin 5V del Nano. Fije los módulos sobre separadores y cablee según el diagrama.', 'Voltajes medidos y GND común entre batería, drivers, reguladores y Nano.'],
  ['Potencia y paro', ['battery', 'fuse', 'estop', 'wires'], 'Batería → fusible 30 A → borne 30 del relé. Borne 87 → drivers y reguladores. Enclavamiento: el pulsador de rearme (desde el fusible) y el borne 87 se unen, pasan por el paro NC y alimentan la bobina (diodo en paralelo, banda al positivo). Conecte la batería al final.', 'Con el paro pulsado todo queda sin voltaje. Al soltar el paro NADA debe encender hasta pulsar rearme. Pruébelo antes de montar las ruedas en marcha.'],
  ['Programar y probar sin pelotas', [], 'Cargue lanzadora.ino. Con las ruedas libres y nadie en el plano de giro, pulse inicio con velocidad al mínimo. La superficie que mira a la pelota debe avanzar hacia la salida en AMBAS ruedas; si una va al revés, invierta sus dos cables.', 'Arranque en rampa, sin vibración, motores tibios (no calientes) tras 2 minutos.'],
  ['Cerrar con la guarda', ['guard'], 'Monte la guarda dejando 10 mm de holgura con las ruedas. Sin guarda no se lanza.', 'Un dedo no alcanza las ruedas desde ningún lado, excepto la boca de salida (nunca meter la mano).'],
  ['Trípode e inclinación', ['tripod'], 'Atornille una bisagra o rótula bajo el centro de masa, con perno y mariposa para fijar el ángulo. Ponga un transportador con plomada.', 'Empujando la tolva, el conjunto no se vuelca; si se mueve, lastre las patas.'],
  ['Calibrar y estrenar', [], 'Desde detrás de la máquina, con gafas, lance primero a baja velocidad. Siga la sección Calibración y anote la tabla de perillas.', '10 lanzamientos seguidos caen en un círculo de 1 m.'],
];

const DRILLS = [               // calculados con flight(), pelota a 35 °C y 1760 m
  { n: 'Drive paralelo (derecha)', x: 3.2, z: 5.5, y: .8, az: 8, el: 17, v: 20, spin: 0, d: 'Máquina en la T. La pelota va al frontis y vuelve recta por la derecha hasta el cuadro de saque. Sesión: 3 series de 20.' },
  { n: 'Volea', x: 3.2, z: 6.5, y: 1.0, az: 22, el: 16, v: 21, spin: -8, d: 'Intercepte antes del bote. Intervalo corto (3–4 s).' },
  { n: 'Dejada: llegar adelante', x: 3.2, z: 5.0, y: .8, az: 16, el: 14, v: 12, spin: -15, d: 'Salga desde la T, devuelva y recupere la T.' },
  { n: 'Globo al fondo izquierdo', x: 3.2, z: 4.5, y: .8, az: 34, el: 32, v: 23, spin: 0, d: 'Practique la salida de pared trasera y el revés alto.' },
  { n: 'Boast', x: 4.5, z: 6.5, y: .8, az: 46, el: 12, v: 22, spin: 0, d: 'Lectura del boast y desplazamiento al ángulo delantero contrario.' },
  { n: 'Alimentación directa al fondo', x: 3.2, z: 2.0, y: .8, az: 158, el: 0, v: 16, spin: 0, d: 'Máquina adelante, tirando hacia atrás; bota en la esquina trasera derecha. Nadie delante de la boca: el jugador espera en la esquina, de lado.' },
];

const SOURCES = [
  ['WSF, Specifications for Squash Balls (feb. 2013, ed. 2015): diámetro, masa, rigidez y resiliencia. Leído.', 'https://www.klubben.no/media/multicase/documents/wsf_ball-specifications.pdf'],
  ['Notas de construcción de una lanzadora de squash (GitHub gist de teju85): ruedas 75 mm, motores sin escobillas, disco dosificador. Leído.', 'https://gist.github.com/teju85/da2a24255009a9c14538a6a26bc0587b'],
  ['Dimensiones de la cancha: largo 9750, ancho 6400, chapa 480 mm (confirmadas en búsqueda). Las líneas 4570, 1780, 5440 y 2130 mm son las de la especificación WSF citada de memoria: verifíquelas.', 'https://cits.wa.gov.au/sport-and-recreation/sports-dimensions-guide/squash'],
  ['Berencsi y Kossa (2021), Periodica Polytechnica Mech. Eng. 65(4): la restitución de la pelota sube con la temperatura. Solo resumen de búsqueda (la página no abrió).', 'https://pp.bme.hu/me/article/download/18381/9200'],
  ['Análisis de lanzadores de dos volantes (Chief Delphi / MBHS, 2026): condición de no deslizamiento. Visto en búsqueda.', 'https://robot.mbhs.edu/media/whitepapers/2026/flywheel-calculations-latest.pdf'],
  ['Máquinas comerciales: VEKEDA S336A (US$1692), Hit Trainer (£2699,99), Siboasi T336 (US$2554). Páginas de vendedores.', 'https://vekedasports.com/2026-squash-ball-machine-comparison-vekeda-s336a-vs-hit-trainer-vs-squash-cannon-vs-stingray/'],
  ['Máquina de bolas de squash (Wikipedia): conviene calentar las pelotas.', 'https://www.wikipedia.com/wiki/Squash_ball_machine'],
  ['Aerodinámica de pelotas (referencia general no consultada hoy): R. D. Mehta, Annu. Rev. Fluid Mech. 17, 151 (1985). CD = 0,45 y el modelo de Magnus son supuestos, no medidas en pelotas de squash.', ''],
];

if (typeof module !== 'undefined') module.exports = { DIM, BOM, TOOLS, PARTS, STEPS, DRILLS, SOURCES };
