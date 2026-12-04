// Base de datos privada — Preparación Trabajo de Grado: Guías y Montajes de Laboratorio de Física
// Basada en el cuaderno "Guías y Montajes de Física para los grados 10.° y 11.° en Colombia"
// Autor: Mg. Manuel Alejandro Obando — Departamento de Física, Universidad del Cauca

window.TESIS_GUIAS_DATA = {
    meta: {
        titulo: "Semillero & Trabajo de Grado: Guías y Montajes de Laboratorio de Física",
        subtitulo: "Normativa colombiana, diseño didáctico de guías, construcción de montajes, metrología y defensa ante jurados",
        autor: "Mg. Manuel Alejandro Obando · Departamento de Física · Universidad del Cauca",
        cursoBaseUrl: "/material/1_cursos/guias/dist/index.html",
        actualizacion: "2026"
    },

    documentos: [
        {
            id: "doc-01",
            archivo: "docs/01_Quiz_Normativa_Educativa_MEN_ICFES.docx",
            titulo: "Documento 1 · Normativa Educativa (MEN, DBA, Estándares e ICFES)",
            descripcion: "Compendio de estudio + Quiz de 15 preguntas sobre Ley 115 de 1994, Decreto 1075 de 2015, Lineamientos (1998), Estándares (Guía 7), DBA V.1 (2016) y Saber 11.°, con hoja de respuestas y justificación jurídica.",
            preguntasCount: 15,
            etiqueta: "Normativa Curricular"
        },
        {
            id: "doc-02",
            archivo: "docs/02_Quiz_NTC4595_GTC45_RETIE_Seguridad.docx",
            titulo: "Documento 2 · Infraestructura, Dotación, Seguridad y Residuos",
            descripcion: "Compendio técnico + Quiz de 15 preguntas sobre NTC 4595:2025, Manual de Dotaciones MEN, GTC 45:2012, Decreto 1072, RETIE vigente, IEC 60825-1, mercurio (Minamata/Dec. 419), SGA, Res. 851 de 2022 y Ley 1581 de 2012.",
            preguntasCount: 15,
            etiqueta: "NTC 4595 · GTC 45 · RETIE"
        },
        {
            id: "doc-03",
            archivo: "docs/03_Quiz_Evaluacion_Inclusion_Metrologia_Guias.docx",
            titulo: "Documento 3 · Evaluación, Inclusión, Metrología y Diseño de Guías",
            descripcion: "Compendio + Quiz de 15 preguntas sobre Decreto 1290 (SIEE), Decreto 1421 (DUA/PIAR), investigación didáctica, niveles de indagación 0–3, POE/ISLE/V de Gowin, INFLESZ, VIM, GUM, linealización y NTC 1486.",
            preguntasCount: 15,
            etiqueta: "Didáctica · GUM · DUA"
        },
        {
            id: "doc-04",
            archivo: "docs/04_Quiz_Montajes_Calibracion_Sensores.docx",
            titulo: "Documento 4 · Elaboración de Montajes, Calibración y Sensores",
            descripcion: "Compendio técnico + Quiz de 12 preguntas sobre materiales, rigidez de soportes, piezas reutilizables, poleas, calibración (OIML, agua vs monedas, histéresis, ebullición local), Tracker, phyphox y fotopuertas Arduino/ESP32.",
            preguntasCount: 12,
            etiqueta: "Montajes & Instrumentación"
        },
        {
            id: "doc-05",
            archivo: "docs/05_Dossier_Sustentacion_y_Bibliografia_Obligatoria.docx",
            titulo: "Documento 5 · Dossier de Sustentación y Bibliografía Obligatoria",
            descripcion: "Guía maestra para defender el trabajo de grado: 14 preguntas difíciles de jurado con respuestas modelo argumentadas, estructura de exposición, errores fatales a evitar y biblioteca obligatoria ('sí o sí').",
            preguntasCount: 14,
            etiqueta: "Defensa & Bibliografía"
        }
    ],

    modulosEstudio: [
        {
            id: "mod-norma-educativa",
            numero: "01",
            titulo: "Normativa Educativa Colombiana y Referentes Curriculares",
            capitulosRef: "Capítulo 1 del cuaderno",
            resumen: "Cómo la Ley General de Educación exige el trabajo de laboratorio y cómo se articula desde el PEI hasta la pregunta de Saber 11.°.",
            puntosClave: [
                {
                    norma: "Ley 115 de 1994 (arts. 22, 23, 30, 31, 32, 33, 73 y 77)",
                    detalle: "En básica secundaria (art. 22, lit. d y f) exige comprensión de leyes mediante observación experimental y dimensión práctica/teórica. En media académica (art. 30, lit. b y c) ordena profundizar en ciencias naturales e incorporar la investigación 'tanto de laboratorio como de la realidad nacional'. El art. 23 define Ciencias Naturales y Educación Ambiental como área obligatoria (dentro del 80 % mínimo del plan de estudios). Art. 32–33 habilitan la media técnica con ciencia y técnica avanzadas."
                },
                {
                    norma: "Decreto 1075 de 2015 (Decreto Único Reglamentario)",
                    detalle: "Compila: PEI (sección 2.3.3.1.4), Plan de Estudios (art. 2.3.3.1.6.1, antes Dec. 1860/94, donde se declaran las prácticas por periodo y DBA), SIEE (Dec. 1290/09), calendario de 40 semanas / 30 h semanales / 1200 h anuales mínimo en secundaria y media (Dec. 1850/02), y Fondos de Servicios Educativos (art. 2.3.1.6.3.11) que permiten financiar dotaciones pedagógicas, material didáctico y mantenimiento ligados al PEI."
                },
                {
                    norma: "Lineamientos (1998), Estándares Guía 7 (2004) y DBA V.1 (2016)",
                    detalle: "Tres referentes complementarios (no se reemplazan). Los Estándares de 10.°–11.° tienen 3 columnas: 'Me aproximo al conocimiento como científico(a) natural' (19 acciones de indagación C1–C19), 'Manejo conocimientos propios' (entorno físico F1–F11, CTS T1–T3) y 'Desarrollo compromisos personales y sociales' (S1–S5). Los DBA V.1 incluyen 9.° DBA 1 (prerrequisito cinemática), 10.° DBA 1 (fuerzas/reposo/MRU) y DBA 2 (conservación energía mecánica), y 11.° DBA 1 (sonido y luz), DBA 2 (cargas y magnetismo) y DBA 3 (circuitos resistivos). Fluidos (F6, T1) y térmica (F3) no tienen DBA propio de física, pero sí estándares explícitos."
                },
                {
                    norma: "Prueba Saber 11.° (ICFES, infografía 2025)",
                    detalle: "Evalúa 3 competencias (Uso comprensivo del conocimiento científico, Explicación de fenómenos e Indagación) en 4 componentes (biológico, químico, físico y CTS). Los estándares F7 y F8 (gravitación universal) no admiten experimento escolar directo (requerirían balanza de Cavendish) y se cubren con análisis de datos reales (gravedad por municipio, 3.ª ley de Kepler, PhET)."
                }
            ]
        },
        {
            id: "mod-espacio-seguridad",
            numero: "02",
            titulo: "Infraestructura (NTC 4595:2025), Dotación, Seguridad (GTC 45 / RETIE) y Residuos",
            capitulosRef: "Capítulos 2 y 3 del cuaderno",
            resumen: "Requisitos arquitectónicos, eléctricos, sanitarios, valoración cuantitativa de riesgos, manejo de peligros físicos/químicos y gestión ambiental.",
            puntosClave: [
                {
                    norma: "NTC 4595:2025 (5.ª ed., Ambientes Tipo C) y NTC 6705 / 4596 / 3631",
                    detalle: "El laboratorio de física es ambiente Tipo C (2 a 6 por subgrupo, hasta 40 usuarios). Área mínima para 40 estudiantes: 2,2 m²/est. (física, química o biología) y 2,5 m²/est. (integrado). Regla 5.3.3.2: por cada 10 estudiantes menos de 40 se suman 0,1 m²/est. (para 30 estudiantes: 2,3 m² × 30 = 69 m²). Separación mínima: 1,4 m entre bancos/mesas y 1,2 m entre banco y pared (num. 9.4.7). Iluminación Tabla 16: 500 lx, uniformidad 0,60, IRC 80, UGR ≤ 19. Agua (7.6.3): 1 poceta por cada grupo (2–6 personas) + 1 poceta con ducha de emergencia cercana y cuarto de preparación con ducha y lavaojos. Tomas eléctricas (7.2.1.1.2): con GFCI en mesones/zonas húmedas, en cantidad igual a 1/3 de los estudiantes. Aplica a construcciones nuevas y diagnóstico/adaptación de existentes (NTC 6705)."
                },
                {
                    norma: "Manual de Dotaciones MEN (2015)",
                    detalle: "Define el laboratorio integrado de secundaria para 40 usuarios (10 mesones de 4, 40 butacos, etc.). Mesones deben resistir hasta 120 °C sin deformarse, soportar 150 kg y carecer de filos o puntas. Si no hay laboratorio tipo C (sedes rurales), se trabaja con cajas por equipo, muy baja tensión (≤ 12 V), prácticas de agua en patio, celular con phyphox y enfoque multigrado."
                },
                {
                    norma: "SG-SST (Dec. 1072/2015, Res. 0312/2019), Riesgo Escolar y GTC 45:2012",
                    detalle: "Ley 1523/2012 (art. 42), Dec. 2157/2017, Circular 19/2022 y Res. 006519/2025 del MEN exigen incluir el laboratorio en el Plan Escolar de Gestión del Riesgo. Protección reforzada de menores (Const. art. 44, Ley 1098/2006). GTC 45:2012 calcula NP = ND × NE y NR = NP × NC (Niveles: I 600–4000 no aceptable; II 150–500 no aceptable o aceptable con control específico; III 40–120 mejorable; IV 20 aceptable). Ninguna práctica escolar debe ejecutarse en nivel I o II. Jerarquía de controles (Dec. 1072 art. 2.2.4.6.24): 1. Eliminación, 2. Sustitución, 3. Controles de ingeniería, 4. Controles administrativos/señalización (NTC 4596), 5. EPP."
                },
                {
                    norma: "RETIE vigente, Láseres, Mercurio, SGA, Residuos y Datos Personales",
                    detalle: "RETIE (Res. 40117/2024, mod. Res. 40304/2025 y 40284/2026): muy baja tensión < 25 V AC o < 50 V DC; el cuaderno es más estricto (≤ 12 V y pilas alcalinas con portapilas con fusible 1–2 A; prohibidas celdas de litio 18650 sueltas). IEC 60479-1 explica por qué 120 V supera 70 mA mano a mano. Láseres IEC 60825-1: solo clase 1 o clase 2 (≤ 1 mW, reflejo parpadeo 0,25 s) con proveedor verificado. Mercurio: Ley 1658/2013, Ley 1892/2018 (Minamata), Dec. 419/2021 (prohíbe fabricar/importar termómetros con mercurio) y Dec. 1076/2015 (residuo peligroso, nunca barrer ni aspirar). Químicos menores: SGA Dec. 1496/2018 y Res. 0773/2021. RAEE y pilas: Res. 851 de 2022 MinAmbiente (derogó Res. 1297, 1511 y 1512 de 2010 desde 1/ene/2023). Videos/imágenes de estudiantes: Ley 1581/2012 art. 7 y Dec. 1074/2015 (autorización expresa de acudientes, no enfocar rostros)."
                }
            ]
        },
        {
            id: "mod-evaluacion-guias",
            numero: "03",
            titulo: "Evaluación, Inclusión, Didáctica, Metrología y Elaboración de Guías",
            capitulosRef: "Capítulos 4, 5, 6, 7, 8, 9 y 10 del cuaderno",
            resumen: "Evaluación SIEE e inclusión DUA/PIAR, fundamentos de investigación didáctica, estructura editorial de guías, metrología VIM/GUM y comunicación científica.",
            puntosClave: [
                {
                    norma: "Decreto 1290 de 2009 (SIEE) y Decreto 1421 de 2017 (Inclusión)",
                    detalle: "Dec. 1290: evaluación formativa (art. 3), SIEE institucional (art. 4) y equivalencia obligatoria a escala nacional Superior, Alto, Básico y Bajo (art. 5). Rúbrica de 5 criterios del cuaderno (Planeación y montaje, Medición y registro, Análisis de datos, Explicación y conclusión, Trabajo en equipo y seguridad) + criterio físico propio, con roles rotativos (Coordinación, Montaje y seguridad, Medición, Registro y análisis). Dec. 1421: Diseño Universal para el Aprendizaje (DUA) desde el inicio + Ajustes razonables + PIAR (sonificación en phyphox, marcas táctiles, gráficos en relieve, alarmas visuales de la NTC 4595, mesones accesibles)."
                },
                {
                    norma: "Didáctica de la Física Experimental y Niveles de Indagación",
                    detalle: "Evidencia científica: Hodson (1994), Hofstein & Lunetta (2004), Abrahams & Millar (2008: 'manos a la obra' vs 'mentes a la obra'), López & Tamayo (2012: predominio de recetas en Colombia), Holmes, Wieman & Bonn (2015, 2018: comparar resultados con incertidumbre y volver a medir supera confirmar teoría). Taxonomía de Caamaño (2003): experiencias, experimentos ilustrativos, ejercicios prácticos e investigaciones. Niveles de indagación (Schwab 1962, Herron 1971, Banchi & Bell 2008): 0 Confirmación, 1 Estructurada, 2 Guiada, 3 Abierta (la seguridad NUNCA se abre). Enfoques: POE (White & Gunstone), ECBI (Pequeños Científicos), ISLE (Etkina & Van Heuvelen: observación, prueba, aplicación), V de Gowin (Novak & Gowin)."
                },
                {
                    norma: "Anatomía, Alineación Constructiva y Legibilidad de Guías",
                    detalle: "16 partes de una guía didáctica (desde encabezado con roles hasta referencias). Alineación constructiva (Biggs, 1996): cada objetivo observable tiene actividad, evidencia y criterio en rúbrica. Redacción: un paso = una acción en imperativo, frases < 25 palabras, advertencias de seguridad ANTES del paso, cantidades con unidad y tolerancia. Legibilidad en español: Fernández Huerta (1959) y Szigriszt-Pazos / escala INFLESZ (Barrio-Cantalejo et al., 2008), recomendando INFLESZ ≥ 55 ('normal') para educación media."
                },
                {
                    norma: "Metrología Legal, VIM, GUM, Linealización e Informe",
                    detalle: "SI obligatorio en Colombia: Ley 33/1905, Dec. 1731/1967, Dec. 3464/1980, NTC 1000, INM; redefinición SI 2019 por 7 constantes. VIM (JCGM 200:2012): mensurando, error vs incertidumbre, veracidad vs precisión vs exactitud, resolución, error sistemático, trazabilidad. GUM (JCGM 100:2008): Tipo A (u_A = s/√n), Tipo B rectangular digital (u_B = r/√12 ≈ 0,29 r), combinada u_c = √(u_A²+u_B²), expandida U = k·u_c (k=2 ≈ 95%), propagación y compatibilidad z = |x₁−x₂|/√(u₁²+u₂²) (z≤2 compatible, 2<z≤3 dudoso, z>3 diferencia real). Linealización Y = mX+b, mínimos cuadrados y prueba de residuos (R² alto no prueba linealidad). Bitácora en tinta sin borrar; informe NTC 1486 / NTC 5613 / NTC 4490 / APA 7.ª ed.; Ley 23/1982 derechos de autor; declaración transparente de IA."
                }
            ]
        },
        {
            id: "mod-montajes",
            numero: "04",
            titulo: "Elaboración de Montajes, Calibración e Instrumentación de Bajo Costo",
            capitulosRef: "Capítulos 11, 12 y 13 del cuaderno",
            resumen: "Diseño mecánico de bajo costo, rigor estructural, calibración con patrones accesibles y adquisición digital con phyphox, Tracker y Arduino/ESP32.",
            puntosClave: [
                {
                    norma: "Principios de Montaje, Materiales y Seguridad de Taller",
                    detalle: "Tres principios: rigidez donde el instrumento lo exige, fricción baja donde el modelo la desprecia, y escalas verificadas. Materiales: pino cepillado, MDF 9–15 mm (sellar de humedad), PVC, aluminio U/L, acrílico (n ≈ 1,49), cartón paja/corrugado (sin carga), PLA 3D (se ablanda > 55 °C). Seis piezas reutilizables: soporte universal casero (pino + varilla 3/8\"), riel de rodadura, polea de baja fricción (rodamiento 608 + 2 CD, inercia equivalente ≈ 16 g), escalas impresas con regla de control de 10 cm para detectar escalado de impresora, plomada/nivel, y banderas/pantallas. Deflexión en voladizo: δ = 4FL³/(Ebh³) (poner listón 'de canto' aumenta drásticamente rigidez). Polea real en 2.ª ley: a = (mg − τ_f/r) / (M + m + I/r²). Cada montaje tiene código y hoja de vida."
                },
                {
                    norma: "Calibración e Instrumentos Accesibles",
                    detalle: "Longitud: evitar borde gastado de regla (medir desde 1 cm), conjunto de 500 hojas o 20 vueltas de alambre. Masa: balanzas de 1 g y 0,01 g verificadas con pesas OIML M1/F2 o agua en jeringa (0,998 g/mL a 20 °C); NO usar monedas como patrón (Res. BanRep 2012 admite ±3 % en moneda de $200). Fuerza: resorte calibrado vs banda de caucho (presenta histéresis y no linealidad). Temperatura: dos puntos fijos, hielo (0,0 °C) y ebullición LOCAL (≈ 94 °C en Popayán, ≈ 91,5 °C en Bogotá, ¡nunca calibrar con 100 °C en altura!). Multímetros: categoría IEC 61010-1 y fusible real en borne de corriente."
                },
                {
                    norma: "Video (Tracker), Smartphone (phyphox) y Fotopuertas (Arduino/ESP32)",
                    detalle: "Tracker (Open Source Physics, Brown): 30 fps vs 240 fps; la regla de escala debe estar en el MISMO plano del movimiento para evitar error sistemático por paralaje (10 cm de desfase a 1,5 m introduce ~7 % de error en g). phyphox (RWTH Aachen, Staacks 2018): acelerómetro, giroscopio, magnetómetro (contrastar con IGRF local), barómetro, luz y cronómetro acústico (~ms). Fotopuertas: LED IR 940 nm (220 Ω a 5 V) + fototransistor + interrupciones hardware (attachInterrupt CHANGE + micros(): 4 µs en Uno, 1 µs en ESP32 con GPIO a 3,3 V). Error por diámetro efectivo del haz d: ancho efectivo w + d(1 − 2f); solución: banderas ≥ 5 cm o VALLAS midiendo entre flancos iguales (bajada a bajada)."
                }
            ]
        }
    ],

    quizzes: [
        {
            id: "quiz-1",
            titulo: "Quiz 1 · Normativa Educativa Colombiana (MEN, DBA, Estándares e ICFES)",
            moduloId: "mod-norma-educativa",
            duracionSugerida: "20 min",
            nivel: "Trabajo de Grado — Fundamento Legal y Curricular",
            preguntas: [
                {
                    id: "q1-1",
                    pregunta: "¿Qué artículo de la Ley 115 de 1994 establece explícitamente como objetivo de la educación media académica 'la incorporación de la investigación al proceso cognoscitivo, tanto de laboratorio como de la realidad nacional'?",
                    opciones: [
                        "Artículo 22, literal d",
                        "Artículo 23, parágrafo único",
                        "Artículo 30, literales b y c",
                        "Artículo 77, autonomía escolar"
                    ],
                    correcta: 2,
                    referencia: "Ley 115 de 1994, art. 30, lit. b y c (Capítulo 1)",
                    explicacion: "El artículo 30 de la Ley 115 de 1994 fija los objetivos específicos de la educación media académica (grados 10.° y 11.°), incluyendo expresamente la profundización en ciencias naturales (lit. b) y la incorporación de la investigación de laboratorio (lit. c). El artículo 22 corresponde a básica secundaria (6.° a 9.°)."
                },
                {
                    id: "q1-2",
                    pregunta: "Según el artículo 23 de la Ley 115 de 1994, ¿qué porcentaje mínimo del plan de estudios ocupan los nueve grupos de áreas obligatorias y fundamentales (entre ellas Ciencias Naturales y Educación Ambiental)?",
                    opciones: [
                        "El 60 % del plan de estudios",
                        "Al menos el 80 % del plan de estudios",
                        "El 50 % en media académica y 70 % en técnica",
                        "El 100 % sin margen de autonomía"
                    ],
                    correcta: 1,
                    referencia: "Ley 115 de 1994, art. 23 y art. 31 (Capítulo 1)",
                    explicacion: "Los nueve grupos de áreas obligatorias y fundamentales ocupan al menos el 80 % del plan de estudios. Ciencias Naturales y Educación Ambiental es el primero de esos nueve grupos, y el art. 31 la extiende a la educación media en un nivel más avanzado."
                },
                {
                    id: "q1-3",
                    pregunta: "En el marco del Decreto 1075 de 2015, ¿en qué documento institucional deben declararse las prácticas de laboratorio por grado y periodo junto con sus DBA, metodología y criterios de evaluación?",
                    opciones: [
                        "Únicamente en el manual de convivencia",
                        "En el Plan de Estudios del área (art. 2.3.3.1.6.1)",
                        "En la hoja de vida del rector",
                        "En el certificado de tradición y libertad del predio"
                    ],
                    correcta: 1,
                    referencia: "Decreto 1075 de 2015, art. 2.3.3.1.6.1 (antes Decreto 1860 de 1994)",
                    explicacion: "Al declarar las prácticas con sus DBA en el Plan de Estudios del área (art. 2.3.3.1.6.1 del Dec. 1075/2015), la rúbrica de laboratorio se vincula al SIEE y el trabajo experimental deja de ser opcional o improvisado."
                },
                {
                    id: "q1-4",
                    pregunta: "¿Cuál es la relación correcta entre los Lineamientos Curriculares (1998), los Estándares Básicos de Competencias (2004) y los DBA V.1 (2016)?",
                    opciones: [
                        "Los DBA derogaron por completo los Estándares y los Lineamientos",
                        "Solo los Lineamientos tienen vigencia jurídica; los demás son opcionales",
                        "Son tres referentes sucesivos que no se reemplazan sino que se complementan",
                        "Los Estándares solo aplican a primaria y los DBA solo a universidades"
                    ],
                    correcta: 2,
                    referencia: "MEN: Lineamientos (1998), Guía 7 (2004) y DBA V.1 (2016) (Capítulo 1)",
                    explicacion: "Los Lineamientos fijan el enfoque epistemológico del área; los Estándares organizan las metas por grupos de grados en tres columnas; y los DBA concretan por cada grado aprendizajes estructurantes con evidencias y ejemplos. Se complementan entre sí."
                },
                {
                    id: "q1-5",
                    pregunta: "En los Estándares Básicos de Competencias (Guía 7, 2004) para grados 10.° y 11.°, ¿cuántas acciones concretas de indagación componen la columna 'Me aproximo al conocimiento como científico(a) natural'?",
                    opciones: [
                        "7 acciones (C1 a C7)",
                        "11 acciones (C1 a C11)",
                        "19 acciones (C1 a C19)",
                        "3 acciones generales únicamente"
                    ],
                    correcta: 2,
                    referencia: "MEN, Guía 7 (2004) — Estándares 10.° y 11.° (Capítulo 1)",
                    explicacion: "La columna 'Me aproximo al conocimiento como científico(a) natural' en 10.°–11.° contiene 19 acciones de indagación (codificadas C1 a C19 en el cuaderno), mientras que procesos físicos tiene F1–F11, CTS tiene T1–T3 y compromisos personales/sociales S1–S5."
                },
                {
                    id: "q1-6",
                    pregunta: "¿Qué establece exactamente el DBA 2 de grado 10.° en Ciencias Naturales (V.1, 2016)?",
                    opciones: [
                        "La relación entre corriente, voltaje y resistencia en circuitos mixtos",
                        "La naturaleza ondulatoria del sonido y de la luz",
                        "La conservación de la energía mecánica para cuantificar y explicar choques, péndulo, caída libre y sistema masa-resorte",
                        "La interacción entre cargas eléctricas en reposo y movimiento"
                    ],
                    correcta: 2,
                    referencia: "MEN, DBA Ciencias Naturales V.1 (2016), Grado 10.° DBA 2 (Capítulo 1)",
                    explicacion: "El DBA 2 de 10.° trata la conservación de la energía mecánica (choques, péndulo, caída libre, masa-resorte). El DBA 1 de 10.° aborda fuerzas y MRU/reposo; los DBA 1, 2 y 3 de 11.° cubren ondas/sonido/luz, cargas/magnetismo y circuitos resistivos."
                },
                {
                    id: "q1-7",
                    pregunta: "¿Qué ocurre en los DBA de física de 10.° y 11.° con las prácticas de termodinámica (calorimetría, Joule) y fluidos (Arquímedes, Torricelli)?",
                    opciones: [
                        "Están prohibidas en el currículo colombiano",
                        "No tienen un DBA de física exclusivo en 10.°–11.°, pero responden a estándares explícitos (F3, F6, T1) y temas evaluados en Saber 11.°",
                        "Pertenecen exclusivamente al DBA 3 de grado 11.°",
                        "Solo aplican a grado 6.° de primaria"
                    ],
                    correcta: 1,
                    referencia: "Estándares F3, F6, T1 e ICFES Saber 11.° (Capítulo 1)",
                    explicacion: "Aunque los DBA de física de 10.° y 11.° no dedican un enunciado exclusivo a fluidos o térmica, estos temas están explícitamente en los Estándares Básicos (F3: energía mecánica en térmica; F6: fluidos en reposo y movimiento; T1: aplicaciones de mecánica de fluidos) y en el componente físico de Saber 11.°."
                },
                {
                    id: "q1-8",
                    pregunta: "Según la descripción vigente del ICFES para Ciencias Naturales en la prueba Saber 11.°, ¿cuáles son las tres competencias evaluadas?",
                    opciones: [
                        "Memorización de fórmulas, cálculo vectorial y redacción APA",
                        "Uso comprensivo del conocimiento científico, Explicación de fenómenos e Indagación",
                        "Observación pasiva, tabulación y graficación en Excel",
                        "Física clásica, química orgánica y biología celular"
                    ],
                    correcta: 1,
                    referencia: "ICFES, Infografía Prueba de Ciencias Naturales Saber 11.°, 2025 (Capítulo 1)",
                    explicacion: "Las tres competencias del ICFES en Ciencias Naturales son: 1) Uso comprensivo del conocimiento científico, 2) Explicación de fenómenos y 3) Indagación, evaluadas sobre cuatro componentes (biológico, químico, físico y CTS)."
                },
                {
                    id: "q1-9",
                    pregunta: "En un laboratorio escolar colombiano, ¿cómo se cubren los estándares de gravitación universal (F7 y F8) de 10.° y 11.°, dado que una balanza de torsión de Cavendish está fuera del alcance escolar?",
                    opciones: [
                        "Omitiéndolos del plan de área porque no tienen práctica física",
                        "Mediante análisis de datos reales (variación de g por municipio, 3.ª ley de Kepler) y simulaciones como PhET con guía de indagación",
                        "Pidiendo a los estudiantes que memoricen el valor de G sin contexto",
                        "Midiendo la atracción gravitacional entre dos esferas de icopor con una regla"
                    ],
                    correcta: 1,
                    referencia: "Capítulo 1: 'Lo que el laboratorio no cubre y cómo completarlo'",
                    explicacion: "F7 y F8 no admiten experimento escolar directo, por lo que se cubren rigurosamente con datos reales (g en municipios colombianos por latitud y altura, o radios y periodos orbitales para linealizar T² vs r³) y simulaciones PhET ('Gravity Force Lab') bajo el mismo formato de guía de indagación."
                },
                {
                    id: "q1-10",
                    pregunta: "¿Qué artículo del Decreto 1075 de 2015 habilita a los establecimientos educativos oficiales a invertir recursos de los Fondos de Servicios Educativos en dotaciones pedagógicas, material didáctico y mantenimiento?",
                    opciones: [
                        "Artículo 2.3.1.6.3.11",
                        "Artículo 1.1.1.1",
                        "Artículo 44 constitucional",
                        "Resolución 851 de 2022"
                    ],
                    correcta: 0,
                    referencia: "Decreto 1075 de 2015, art. 2.3.1.6.3.11 (Capítulo 2)",
                    explicacion: "El art. 2.3.1.6.3.11 del Decreto 1075 de 2015 autoriza gastar recursos del Fondo de Servicios Educativos en dotaciones pedagógicas (mobiliario, textos, material didáctico y audiovisual) y su mantenimiento, siempre que guarden relación estricta con el PEI."
                },
                {
                    id: "q1-11",
                    pregunta: "¿Cuál es el calendario académico mínimo e intensidad horaria anual para secundaria y media compilados en el Decreto 1075 de 2015 (antes Decreto 1850 de 2002)?",
                    opciones: [
                        "32 semanas y 800 horas anuales",
                        "40 semanas de trabajo académico, 30 horas semanales y mínimo 1200 horas anuales",
                        "45 semanas y 1500 horas anuales",
                        "36 semanas y 1000 horas anuales"
                    ],
                    correcta: 1,
                    referencia: "Decreto 1075 de 2015 / Decreto 1850 de 2002 (Capítulo 1)",
                    explicacion: "La norma fija 40 semanas lectivas, 30 horas semanales y 1200 horas anuales mínimas en secundaria y media. Con este calendario se diseña el planeador anual de prácticas de laboratorio."
                },
                {
                    id: "q1-12",
                    pregunta: "¿Por qué un estudiante de trabajo de grado debe incluir las especialidades de Media Técnica (arts. 32 y 33 de la Ley 115 de 1994) en su marco referencial cuando diseña montajes elaborados con Arduino o sensores?",
                    opciones: [
                        "Porque la media técnica prohíbe las ciencias básicas",
                        "Porque exige incorporar 'lo más avanzado de la ciencia y de la técnica', donde encajan los montajes instrumentados y la adquisición digital",
                        "Porque la media técnica solo dura un semestre",
                        "Porque exonera de cumplir normas de seguridad"
                    ],
                    correcta: 1,
                    referencia: "Ley 115 de 1994, arts. 32 y 33 (Capítulo 1)",
                    explicacion: "La media técnica conserva las áreas fundamentales e incorpora formación técnica avanzada (electricidad, electrónica, mecánica, informática), haciendo pertinentes los montajes elaborados con fotopuertas y microcontroladores."
                },
                {
                    id: "q1-13",
                    pregunta: "¿Qué DBA de grado 9.° sirve como prerrequisito directo para las prácticas de cinemática en grado 10.° según el mapa curricular del cuaderno?",
                    opciones: [
                        "9.° DBA 4 sobre genética molecular",
                        "9.° DBA 1: comprensión de que el movimiento en un marco inercial se describe con gráficos y expresiones matemáticas",
                        "9.° DBA 2 sobre reacciones ácido-base",
                        "No existe ningún DBA de física antes de 10.°"
                    ],
                    correcta: 1,
                    referencia: "MEN, DBA Ciencias Naturales V.1 (2016), Grado 9.° DBA 1 (Capítulo 1)",
                    explicacion: "El DBA 1 de 9.° establece la descripción gráfica y matemática del movimiento en un marco de referencia inercial, siendo prerrequisito directo para movimiento acelerado en riel y caída libre en 10.°."
                },
                {
                    id: "q1-14",
                    pregunta: "¿Qué estándar de 10.° y 11.° (compromisos personales y sociales) justifica integrar el manejo de pilas usadas, vidrio y RAEE dentro de la propia guía de laboratorio?",
                    opciones: [
                        "F1 sobre leyes de Newton",
                        "S5: 'Diseño y aplico estrategias para el manejo de basuras en mi colegio' (articulado con el PRAE del Decreto 1743 de 1994)",
                        "C1 sobre observar fenómenos",
                        "T2 sobre telecomunicaciones"
                    ],
                    correcta: 1,
                    referencia: "Estándares S5 y Decreto 1743 de 1994 (Capítulos 1 y 3)",
                    explicacion: "La gestión selectiva de residuos generados en el laboratorio de física permite cumplir de forma práctica el estándar S5 y vincularse con el Proyecto Ambiental Escolar (PRAE)."
                },
                {
                    id: "q1-15",
                    pregunta: "En una sustentación, si un jurado pregunta: '¿Qué diferencia aporta vincular una pregunta tipo Saber 11.° al cierre de cada guía experimental?', la respuesta mejor fundamentada es:",
                    opciones: [
                        "Sirve únicamente para rellenar espacio al final de la hoja",
                        "Permite verificar la transferencia de la competencia científica (uso comprensivo, explicación o indagación) desde la experiencia práctica hacia una situación escrita tipo examen de Estado",
                        "Reemplaza la necesidad de hacer el montaje experimental",
                        "Obliga a calificar el laboratorio con notas del ICFES"
                    ],
                    correcta: 1,
                    referencia: "Capítulos 1 y 4 — Alineación con competencias ICFES",
                    explicacion: "La pregunta final tipo Saber 11.° actúa como instrumento de transferencia: comprueba si el aprendizaje construido manipulando datos y montajes se transfiere a la interpretación escrita de situaciones científicas."
                }
            ]
        },
        {
            id: "quiz-2",
            titulo: "Quiz 2 · Infraestructura (NTC 4595:2025), Seguridad (GTC 45 / RETIE) y Residuos",
            moduloId: "mod-espacio-seguridad",
            duracionSugerida: "20 min",
            nivel: "Norma Técnica Colombiana y Gestión del Riesgo",
            preguntas: [
                {
                    id: "q2-1",
                    pregunta: "Según la NTC 4595:2025 (5.ª edición), ¿a qué tipo de ambiente pedagógico pertenece el laboratorio de física y cuál es su área mínima por estudiante para un grupo de 40 alumnos?",
                    opciones: [
                        "Ambiente tipo A con 1,6 m² por estudiante",
                        "Ambiente tipo C con 2,2 m² por estudiante (y 2,5 m² si es laboratorio integrado)",
                        "Ambiente tipo B con 1,8 m² por estudiante",
                        "Ambiente tipo D con 3,5 m² por estudiante"
                    ],
                    correcta: 1,
                    referencia: "ICONTEC, NTC 4595:2025, Tabla 8 (Capítulo 2)",
                    explicacion: "Los laboratorios de ciencias son ambientes Tipo C (trabajo de 2 a 6 personas en grupo y hasta 40 usuarios). La Tabla 8 exige 2,2 m²/estudiante para laboratorio de física (2,5 m² si es integrado física-química-biología)."
                },
                {
                    id: "q2-2",
                    pregunta: "De acuerdo con el numeral 5.3.3.2 de la NTC 4595:2025, si un laboratorio de física se diseña para 30 estudiantes (en lugar de 40), ¿cuál debe ser el área mínima por estudiante y el área total?",
                    opciones: [
                        "2,2 m²/est. → 66 m²",
                        "2,3 m²/est. → 69 m² (aumenta 0,1 m² por cada 10 estudiantes menos)",
                        "2,0 m²/est. → 60 m²",
                        "2,5 m²/est. → 75 m²"
                    ],
                    correcta: 1,
                    referencia: "NTC 4595:2025, numeral 5.3.3.2 (Capítulo 2)",
                    explicacion: "Cuando la capacidad es menor a 40 estudiantes, el área por estudiante aumenta en 0,1 m² por cada 10 estudiantes menos: 2,2 + 0,1 = 2,3 m²/est., lo que para 30 estudiantes da 69 m²."
                },
                {
                    id: "q2-3",
                    pregunta: "¿Qué distancias mínimas de circulación y qué requisitos de iluminación exige la NTC 4595:2025 para laboratorios (ambientes tipo C)?",
                    opciones: [
                        "0,8 m entre mesas y 200 lx",
                        "Al menos 1,4 m entre bancos/mesas y 1,2 m entre banco y pared; iluminancia media de 500 lx, uniformidad 0,60, IRC 80 y UGR ≤ 19",
                        "1,0 m entre mesas y 300 lx sin control de deslumbramiento",
                        "2,5 m entre mesas y 1000 lx"
                    ],
                    correcta: 1,
                    referencia: "NTC 4595:2025, numeral 9.4.7 y Tabla 16 (Capítulo 2)",
                    explicacion: "El numeral 9.4.7 exige 1,4 m entre bancos de trabajo y 1,2 m entre banco y pared (garantizando también accesibilidad para silla de ruedas). La Tabla 16 fija 500 lx, uniformidad 0,60, IRC 80 y UGR ≤ 19 controlable."
                },
                {
                    id: "q2-4",
                    pregunta: "En cuanto a instalaciones eléctricas e hidráulicas en ambientes tipo C, ¿qué exige la NTC 4595:2025?",
                    opciones: [
                        "Un solo tomacorriente común en la pared del docente y un balde con agua",
                        "Tomas con protección diferencial GFCI en mesones/áreas húmedas equivalentes a 1/3 de la capacidad de estudiantes, y una poceta por cada grupo (2–6) más poceta con ducha de emergencia cercana",
                        "Tomas de 220 V en cada silla sin protección diferencial",
                        "No exige puntos de agua en laboratorios de física"
                    ],
                    correcta: 1,
                    referencia: "NTC 4595:2025, numerales 7.2, 7.2.1.1.2 y 7.6.3 (Capítulo 2)",
                    explicacion: "Para 36 o 40 estudiantes se requieren tomas con GFCI equivalentes a la tercera parte de los usuarios en mesones y áreas húmedas (bajo RETIE/RETILAP), además de una poceta por grupo y ducha de emergencia/lavaojos en cuarto de preparación."
                },
                {
                    id: "q2-5",
                    pregunta: "¿Cuál es el alcance legal de la NTC 4595:2025 frente a colegios antiguos ya construidos?",
                    opciones: [
                        "Ordena demoler inmediatamente todo colegio que no cumpla 2,2 m²/est.",
                        "Aplica obligatoriamente al planeamiento y diseño de instalaciones NUEVAS, y sirve como referencia técnica para evaluar y adaptar las existentes en el marco de la NTC 6705",
                        "Solo aplica a universidades privadas",
                        "Es una norma de diseño de software educativo"
                    ],
                    correcta: 1,
                    referencia: "NTC 4595:2025, numeral 1.1 y NTC 6705 (Capítulo 2)",
                    explicacion: "El numeral 1.1 precisa que es para planeamiento y diseño de nuevas instalaciones escolares y sirve para diagnosticar y priorizar adaptaciones en sedes existentes (NTC 6705), por ejemplo ajustando aforo por sesión y distribución."
                },
                {
                    id: "q2-6",
                    pregunta: "Según el Manual de Dotaciones del MEN (2015), ¿qué resistencia térmica y de carga deben cumplir las superficies de los mesones del laboratorio integrado?",
                    opciones: [
                        "Resistir 60 °C y soportar 40 kg",
                        "Resistir hasta 120 °C sin deformarse, soportar 150 kg y no tener filos ni puntas",
                        "Resistir 400 °C y soportar 500 kg",
                        "Ser de vidrio templado de 3 mm"
                    ],
                    correcta: 1,
                    referencia: "MEN, Manual de Dotaciones (2015) (Capítulo 2)",
                    explicacion: "Las fichas técnicas del Manual de Dotaciones (diciembre 2015) exigen resistencia hasta 120 °C sin deformación, capacidad de carga de 150 kg y ausencia de filos o puntas."
                },
                {
                    id: "q2-7",
                    pregunta: "En la metodología de la GTC 45:2012, ¿cómo se calcula el Nivel de Riesgo (NR) y cuáles son los niveles de aceptabilidad?",
                    opciones: [
                        "NR = ND + NE + NC; todos los niveles menores a 500 son aceptables",
                        "NP = ND × NE y NR = NP × NC; Nivel I (600–4000) no aceptable, II (150–500) no aceptable o aceptable con control específico, III (40–120) mejorable, IV (20) aceptable",
                        "NR = NC / NP; solo el Nivel I es aceptable",
                        "La GTC 45 no usa fórmulas numéricas"
                    ],
                    correcta: 1,
                    referencia: "ICONTEC, GTC 45:2012 (Capítulo 3)",
                    explicacion: "El Nivel de Probabilidad es NP = ND × NE y el Nivel de Riesgo NR = NP × NC. Ninguna práctica escolar en el cuaderno debe permanecer en Nivel I o II: si en una sede sube a esos niveles, se corrige antes de hacer la práctica."
                },
                {
                    id: "q2-8",
                    pregunta: "Según la jerarquía de controles del Decreto 1072 de 2015 (art. 2.2.4.6.24) y la GTC 45, si retiras los termómetros de mercurio para reemplazarlos por termómetros digitales, ¿qué niveles de control aplicaste?",
                    opciones: [
                        "Exclusivamente Elemento de Protección Personal (EPP)",
                        "Eliminación (retirar el mercurio) y Sustitución (usar digital en lugar de vidrio/mercurio), los dos niveles más eficaces",
                        "Control administrativo únicamente",
                        "Control de exposición temporal"
                    ],
                    correcta: 1,
                    referencia: "Decreto 1072 de 2015, art. 2.2.4.6.24 y GTC 45 (Capítulo 3)",
                    explicacion: "La jerarquía de mayor a menor eficacia es: 1. Eliminación, 2. Sustitución, 3. Controles de ingeniería, 4. Controles administrativos/señalización (NTC 4596), 5. EPP."
                },
                {
                    id: "q2-9",
                    pregunta: "¿Qué define el RETIE vigente (Res. 40117 de 2024, modificada en 2025 y 2026) como 'muy baja tensión', y cuál es la regla aún más estricta del cuaderno para prácticas de estudiantes?",
                    opciones: [
                        "RETIE < 120 V AC; cuaderno ≤ 50 V",
                        "RETIE < 25 V en AC o < 50 V en DC; el cuaderno restringe las prácticas estudiantiles a pilas o fuentes certificadas ≤ 12 V (y pilas alcalinas con fusible 1–2 A)",
                        "RETIE < 220 V AC; cuaderno ≤ 110 V",
                        "El RETIE no define límites de muy baja tensión"
                    ],
                    correcta: 1,
                    referencia: "MinMinas, RETIE vigente y IEC 60479-1 (Capítulo 3)",
                    explicacion: "El RETIE fija muy baja tensión por debajo de 25 V AC / 50 V DC. Por precaución escolar (y según IEC 60479-1 sobre impedancia corporal y peligro de 120 V > 70 mA), todas las prácticas de estudiantes operan a ≤ 12 V, prohibiendo celdas de litio 18650 sueltas por riesgo de incendio en cortocircuito."
                },
                {
                    id: "q2-10",
                    pregunta: "Según la norma IEC 60825-1 aplicada a prácticas de óptica escolar, ¿qué clases de láser están permitidas y con qué potencia máxima?",
                    opciones: [
                        "Clase 3B hasta 500 mW porque se ven mejor en el salón",
                        "Solo Clase 1 o Clase 2 (luz visible hasta 1 mW, protegida por el reflejo de parpadeo ~0,25 s) de proveedor verificado, siempre por debajo de la altura de los ojos y hacia pantalla mate",
                        "Clase 4 con gafas oscuras comunes",
                        "Cualquier puntero verde comprado sin etiqueta"
                    ],
                    correcta: 1,
                    referencia: "IEC 60825-1 (Capítulo 3)",
                    explicacion: "Muchos punteros sin etiqueta exceden decenas de milivatios (Clase 3R/3B) y dañan la retina. Solo se aceptan Clase 1 o Clase 2 (≤ 1 mW) verificados, con buena luz ambiente para mantener la pupila contraída y retirando objetos reflectantes."
                },
                {
                    id: "q2-11",
                    pregunta: "¿Qué normas colombianas regulan la eliminación del mercurio (termómetros/barómetros) y cómo debe procederse si se rompe un termómetro de mercurio antiguo?",
                    opciones: [
                        "Barrerlo con escoba, aspirarlo y botarlo a la caneca verde",
                        "Leyes 1658/2013 y 1892/2018 (Minamata), Dec. 419/2021 y Dec. 1076/2015: evacuar, ventilar, NO usar escoba ni aspiradora, recoger con tarjeta/cinta en frasco hermético rotulado y entregarlo a gestor autorizado de residuos peligrosos",
                        "Echarlo por el desagüe de la poceta con abundante agua",
                        "Guardarlo en un cajón de madera sin etiqueta"
                    ],
                    correcta: 1,
                    referencia: "Leyes 1658/2013, 1892/2018, Decretos 419/2021 y 1076/2015 (Capítulo 3)",
                    explicacion: "Barrer o aspirar dispersa y vaporiza el mercurio. El Decreto 419 de 2021 prohibió fabricar, importar y exportar productos con mercurio añadido, y el Dec. 1076 de 2015 regula los residuos peligrosos."
                },
                {
                    id: "q2-12",
                    pregunta: "¿Qué resolución del Ministerio de Ambiente reorganizó desde el 1 de enero de 2023 los sistemas de recolección selectiva de RAEE, pilas y acumuladores, derogando las antiguas Resoluciones 1297, 1511 y 1512 de 2010?",
                    opciones: [
                        "Resolución 0312 de 2019",
                        "Resolución 851 de 2022",
                        "Resolución 0773 de 2021",
                        "Circular 19 de 2022"
                    ],
                    correcta: 1,
                    referencia: "MinAmbiente, Resolución 851 de 2022 (Capítulo 3)",
                    explicacion: "Es un error frecuente en tesis citar las Resoluciones 1297, 1511 o 1512 de 2010: todas fueron derogadas el 1 de enero de 2023 por la Resolución 851 de 2022 (pilas en subcategoría 3.11 y luminarias en 3.4)."
                },
                {
                    id: "q2-13",
                    pregunta: "Si una práctica requiere videoanálisis (ej. Tracker con caída libre), ¿qué exige la Ley 1581 de 2012 (art. 7) y el Decreto 1074 de 2015 respecto a las imágenes de estudiantes?",
                    opciones: [
                        "Se pueden subir libremente a YouTube sin permiso si es para una tarea",
                        "Prohíbe tratar datos de menores sin autorización previa, expresa e informada del representante legal; en clase se encuadra solo el montaje sin rostros y se borran tras analizarlos",
                        "Solo aplica si los estudiantes son mayores de 18 años",
                        "Basta con pedir permiso verbal el primer día del año"
                    ],
                    correcta: 1,
                    referencia: "Ley 1581 de 2012, art. 7 y Decreto 1074 de 2015 (Capítulo 3)",
                    explicacion: "El rostro y la imagen de un menor son datos personales sensibles. Se debe encuadrar únicamente el montaje y borrar el video tras el análisis; cualquier difusión pública requiere autorización escrita de los acudientes."
                },
                {
                    id: "q2-14",
                    pregunta: "¿Qué normas exigen que el laboratorio de física forme parte del Plan Escolar de Gestión del Riesgo de Desastres?",
                    opciones: [
                        "Ley 1523 de 2012 (art. 42), Decreto 2157 de 2017, Circular 19 de 2022 y Resolución 006519 de 2025 del MEN",
                        "Únicamente el reglamento interno de biblioteca",
                        "La Ley 33 de 1905",
                        "El Código de Comercio"
                    ],
                    correcta: 0,
                    referencia: "Ley 1523/2012, Dec. 2157/2017, Circ. 19/2022 y Res. 006519/2025 MEN (Capítulo 3)",
                    explicacion: "Estas normas obligan a identificar peligros, rutas de evacuación y planes institucionales de gestión integral del riesgo escolar, incorporando los riesgos del laboratorio."
                },
                {
                    id: "q2-15",
                    pregunta: "¿Qué exige el Decreto 1496 de 2018 y la Resolución 0773 de 2021 cuando en física se usan productos químicos menores como alcohol antiséptico, glicerina o pegantes con solvente?",
                    opciones: [
                        "Reenvasarlos en botellas de gaseosa sin rótulo para ahorrar espacio",
                        "Aplicar el Sistema Globalmente Armonizado (SGA): conservar etiquetas con pictogramas, mantener disponibles las Fichas de Datos de Seguridad (FDS) y almacenar lejos de fuentes de calor",
                        "No aplica ningún requisito porque son de uso escolar",
                        "Usar exclusivamente ácidos concentrados"
                    ],
                    correcta: 1,
                    referencia: "Decreto 1496 de 2018 y Resolución 0773 de 2021 (Capítulo 3)",
                    explicacion: "Colombia adoptó el SGA mediante el Decreto 1496 de 2018 y la Res. 0773 de 2021 obliga a conservar etiquetas con pictogramas y tener las FDS disponibles en el lugar de trabajo."
                }
            ]
        },
        {
            id: "quiz-3",
            titulo: "Quiz 3 · Evaluación, Inclusión, Didáctica, Metrología y Diseño de Guías",
            moduloId: "mod-evaluacion-guias",
            duracionSugerida: "20 min",
            nivel: "Didáctica Experimental, Evaluación y Metrología",
            preguntas: [
                {
                    id: "q3-1",
                    pregunta: "Según el Decreto 1290 de 2009 (compilado en el Decreto 1075 de 2015), ¿qué debe garantizar toda rúbrica de evaluación de laboratorio en un colegio colombiano?",
                    opciones: [
                        "Calificar únicamente la ortografía del informe final",
                        "Enmarcarse en el SIEE institucional (art. 4), tener propósito formativo (art. 3) y declarar su equivalencia con la escala nacional: Superior, Alto, Básico y Bajo (art. 5)",
                        "Usar obligatoriamente escala de 0 a 100 sin equivalencias",
                        "Excluir procesos de autoevaluación estudiantil"
                    ],
                    correcta: 1,
                    referencia: "Decreto 1290 de 2009, arts. 3, 4 y 5 (Capítulo 4)",
                    explicacion: "El Decreto 1290 otorga autonomía para definir la escala numérica del SIEE, pero exige equivalencia explícita con la escala nacional (Superior, Alto, Básico, Bajo) e integración con autoevaluación y coevaluación."
                },
                {
                    id: "q3-2",
                    pregunta: "En el marco del Decreto 1421 de 2017 sobre educación inclusiva, ¿en qué se diferencian el DUA y el PIAR dentro del laboratorio de física?",
                    opciones: [
                        "Son sinónimos exactos",
                        "El DUA diseña la guía y el espacio desde el inicio para todos (múltiples formatos y formas de expresión), mientras que el PIAR registra los ajustes razonables individuales cuando el DUA no basta para un estudiante concreto",
                        "El PIAR reemplaza la seguridad del laboratorio y el DUA es solo para primaria",
                        "El DUA prohíbe usar simulaciones o sensores"
                    ],
                    correcta: 1,
                    referencia: "Decreto 1421 de 2017 y CAST UDL Guidelines (Capítulo 4)",
                    explicacion: "El DUA busca accesibilidad universal desde el diseño (ej. guías digitales legibles, pasillos de 1,4 m, pasos claros); cuando se requieren apoyos específicos adicionales (ej. sonificación con phyphox, gráficos en relieve, intérprete LSC, metas adaptadas), se documentan como ajustes razonables en el PIAR."
                },
                {
                    id: "q3-3",
                    pregunta: "¿Qué concluyeron Abrahams y Millar (2008) al observar 25 clases de ciencias y qué resumieron con la distinción 'manos a la obra' vs 'mentes a la obra'?",
                    opciones: [
                        "Que los experimentos están obsoletos y deben eliminarse",
                        "Que el trabajo práctico tradicional logra que los estudiantes manipulen objetos según la receta, pero falla en lograr que piensen y conecten los datos con las ideas científicas",
                        "Que los estudiantes aprenden mejor sin guías escritas",
                        "Que el laboratorio solo sirve para motivar emocionalmente"
                    ],
                    correcta: 1,
                    referencia: "Abrahams y Millar (2008); Hodson (1994); Holmes y Wieman (2018) (Capítulo 5)",
                    explicacion: "Los estudiantes suelen ejecutar pasos mecánicamente ('hands-on') sin comprender el modelo ni tomar decisiones basadas en datos ('minds-on'). Holmes y Wieman (2015, 2018) mostraron que comparar resultados con incertidumbre y mejorar el experimento sí desarrolla pensamiento crítico."
                },
                {
                    id: "q3-4",
                    pregunta: "En la clasificación de niveles de indagación de Banchi y Bell (2008) basada en Schwab y Herron, ¿qué distingue al Nivel 2 (Guiada) del Nivel 1 (Estructurada) y qué elemento NUNCA se deja abierto?",
                    opciones: [
                        "En el Nivel 2 el estudiante diseña el procedimiento a partir de la pregunta del docente; la tabla de seguridad NUNCA se deja abierta y se entrega siempre",
                        "En el Nivel 2 el estudiante inventa también la pregunta sin guía docente",
                        "En el Nivel 1 el docente no da el procedimiento",
                        "En el Nivel 3 se omite la seguridad para fomentar la autonomía"
                    ],
                    correcta: 0,
                    referencia: "Banchi y Bell (2008); Capítulo 5",
                    explicacion: "Nivel 0 (Confirmación): pregunta, procedimiento y resultado conocidos. Nivel 1 (Estructurada): pregunta y procedimiento dados, resultado desconocido. Nivel 2 (Guiada): pregunta dada, el estudiante diseña el procedimiento. Nivel 3 (Abierta): el estudiante formula incluso la pregunta. La seguridad es obligatoria en todos."
                },
                {
                    id: "q3-5",
                    pregunta: "¿Qué diferencia las secuencias didácticas POE, V de Gowin e ISLE en la elaboración de guías?",
                    opciones: [
                        "POE (White & Gunstone) hace explícitas ideas previas con Predigo-Observo-Explico; V de Gowin (Novak & Gowin) conecta lo conceptual con lo metodológico; ISLE (Etkina & Van Heuvelen) encadena experimentos de observación, prueba y aplicación",
                        "Las tres son normas técnicas de ICONTEC para mesones",
                        "Son programas de software para graficar datos",
                        "Solo aplican a laboratorios de química orgánica"
                    ],
                    correcta: 0,
                    referencia: "Capítulos 5 y 6 (White & Gunstone, Novak & Gowin, Etkina & Van Heuvelen)",
                    explicacion: "Cada enfoque responde a un momento didáctico: POE activa concepciones previas antes de medir; la V de Gowin estructura informes breves conectando teoría y método; ISLE replica el ciclo de construcción de modelos científicos."
                },
                {
                    id: "q3-6",
                    pregunta: "Según la 'alineación constructiva' de Biggs (1996) aplicada a la anatomía de una guía de laboratorio, ¿qué relación debe existir entre sus componentes?",
                    opciones: [
                        "Los objetivos usan verbos generales como 'conocer' y la rúbrica evalúa solo la portada",
                        "Cada objetivo (con verbo observable) debe corresponder a una actividad explícita, generar una evidencia tangible y tener un criterio coherente en la rúbrica",
                        "La rúbrica debe mantenerse oculta hasta después de calificar",
                        "Los referentes curriculares reemplazan los objetivos"
                    ],
                    correcta: 1,
                    referencia: "J. Biggs (1996) y Etkina et al. (2006) (Capítulos 4 y 6)",
                    explicacion: "Si un objetivo no tiene evidencia ni criterio en la rúbrica, sobra o falta una actividad; y si la rúbrica evalúa algo no trabajado en la guía, resulta injusta."
                },
                {
                    id: "q3-7",
                    pregunta: "Para verificar la claridad de lectura en español del procedimiento de una guía dirigida a educación media (grados 10.° y 11.°), ¿qué escala de legibilidad recomienda el cuaderno y cuál es su umbral mínimo?",
                    opciones: [
                        "Escala INFLESZ (Szigriszt-Pazos / Barrio-Cantalejo) por encima de 55 ('normal'), además de frases < 25 palabras, un paso por acción en imperativo y advertencias antes del paso",
                        "Índice de refracción > 1,5",
                        "Escala Richter > 4",
                        "Redactar todo en voz pasiva inglesa sin unidades"
                    ],
                    correcta: 0,
                    referencia: "Fernández Huerta (1959) e INFLESZ (Barrio-Cantalejo et al., 2008) (Capítulo 6)",
                    explicacion: "La mayoría de dudas en el laboratorio son problemas de redacción. Se recomiendan frases < 25 palabras, un verbo en imperativo por acción, advertencias de seguridad antes del paso al que aplican e INFLESZ ≥ 55."
                },
                {
                    id: "q3-8",
                    pregunta: "¿Qué normas respaldan la obligatoriedad del Sistema Internacional (SI) en Colombia y cuál es la notación correcta según la NTC 1000?",
                    opciones: [
                        "Ley 33 de 1905, Decretos 1731/1967 y 3464/1980, y NTC 1000; los símbolos no llevan punto ni plural y llevan espacio tras el número (ej. '5 m', '25 °C', '101 325 Pa')",
                        "Es opcional y se recomienda escribir '5 mts.', '20 segs' y '25°C'",
                        "Solo rige el sistema inglés en ingeniería",
                        "Las unidades compuestas se escriben con doble barra como 'm/s/s'"
                    ],
                    correcta: 0,
                    referencia: "Ley 33/1905, Dec. 1731/1967, Dec. 3464/1980, NTC 1000 y BIPM 2019 (Capítulo 8)",
                    explicacion: "Los símbolos del SI son invariantes (sin 's' de plural ni punto final), requieren espacio entre cifra y símbolo (incluyendo °C y %), y respetan mayúsculas/minúsculas (km vs Km, mA vs MA)."
                },
                {
                    id: "q3-9",
                    pregunta: "Según el Vocabulario Internacional de Metrología (VIM, JCGM 200:2012), ¿cuál es la diferencia entre 'error de medida' e 'incertidumbre de medida'?",
                    opciones: [
                        "Son exactamente lo mismo y se calculan como porcentaje de error escolar",
                        "El error es la diferencia respecto al valor de referencia (casi nunca se conoce exactamente); la incertidumbre caracteriza la dispersión de valores atribuibles al mensurando y siempre se estima",
                        "La incertidumbre solo existe si el estudiante se equivoca al leer",
                        "El error sistemático desaparece repitiendo 100 veces la misma medida"
                    ],
                    correcta: 1,
                    referencia: "JCGM 200:2012 (VIM) y Buffler et al. (2001) (Capítulo 8)",
                    explicacion: "En un experimento real el valor verdadero no se conoce; se estima la incertidumbre (paradigma de conjunto, Buffler et al.). Además, repetir mediciones reduce la incertidumbre aleatoria (Tipo A), pero nunca elimina un error sistemático."
                },
                {
                    id: "q3-10",
                    pregunta: "Según la GUM (JCGM 100:2008), si un cronómetro o regla digital tiene resolución r y se asume una distribución rectangular en ±r/2, ¿cuál es su incertidumbre estándar Tipo B?",
                    opciones: [
                        "u_B = r",
                        "u_B = r / √12 ≈ 0,29 r",
                        "u_B = r / 2",
                        "u_B = s / √n"
                    ],
                    correcta: 1,
                    referencia: "JCGM 100:2008 (GUM) (Capítulo 8)",
                    explicacion: "Para una distribución rectangular de semiancho a = r/2, u_B = a/√3 = r/(2√3) = r/√12 ≈ 0,29 r. Luego se combina en cuadratura u_c = √(u_A² + u_B²) y para ~95 % de confianza se expande con k = 2 (U = 2 u_c)."
                },
                {
                    id: "q3-11",
                    pregunta: "En lugar de usar el 'porcentaje de error', ¿qué criterio cuantitativo recomienda la GUM y Holmes, Wieman y Bonn (2015) para comparar dos resultados (x₁ ± u₁ y x₂ ± u₂)?",
                    opciones: [
                        "La diferencia normalizada z = |x₁ − x₂| / √(u₁² + u₂²): compatible si z ≤ 2, dudoso entre 2 y 3, diferencia real si z > 3",
                        "Verificar si R² es mayor a 0,95",
                        "Dividir x₁ entre x₂ y multiplicar por 100",
                        "Aceptar cualquier resultado si el estudiante lo justifica con 'hubo errores humanos'"
                    ],
                    correcta: 0,
                    referencia: "Holmes, Wieman y Bonn (2015); Capítulo 8",
                    explicacion: "El porcentaje de error ignora el tamaño de la incertidumbre. Un resultado incompatible (z > 3) no es un fracaso: obliga a investigar errores sistemáticos o límites del modelo, cumpliendo el estándar C15."
                },
                {
                    id: "q3-12",
                    pregunta: "En el cálculo de densidad de un cilindro ρ = 4m/(πd²h), ¿qué variable conviene medir con el instrumento de mayor resolución (pie de rey en lugar de regla) y por qué?",
                    opciones: [
                        "La masa m porque es más pesada",
                        "El diámetro d, porque aparece al cuadrado y su contribución relativa (2·u_d/d) pesa el doble en la propagación de incertidumbre",
                        "La altura h porque es más larga",
                        "Ninguna; la incertidumbre no depende de los exponentes"
                    ],
                    correcta: 1,
                    referencia: "J. R. Taylor (1997) y Capítulo 8",
                    explicacion: "Por propagación de errores en productos/potencias, (u_ρ/ρ)² = (u_m/m)² + (2 u_d/d)² + (u_h/h)². Usar regla de 1 mm para d hace dominar la incertidumbre total."
                },
                {
                    id: "q3-13",
                    pregunta: "Al linealizar un modelo físico y ajustar por mínimos cuadrados, ¿por qué obtener R² = 0,99 NO demuestra por sí solo que el modelo lineal es correcto?",
                    opciones: [
                        "Porque R² solo sirve para gráficos circulares",
                        "Porque datos claramente curvos (ej. T vs L del péndulo) pueden dar R² ≈ 0,99; la verdadera prueba está en que los residuos y_i − (mx_i + b) se distribuyan al azar alrededor de cero y no formen un arco",
                        "Porque R² siempre debe ser negativo",
                        "Porque Excel no calcula pendientes correctamente"
                    ],
                    correcta: 1,
                    referencia: "Taylor cap. 8; Bevington y Robinson; Capítulo 9",
                    explicacion: "El análisis de residuos revela desviaciones sistemáticas del modelo (arcos o tendencias) que R² oculta fácilmente en rangos pequeños."
                },
                {
                    id: "q3-14",
                    pregunta: "¿Qué distingue a la bitácora de laboratorio frente al informe científico final (NTC 1486 / APA / IEEE)?",
                    opciones: [
                        "En la bitácora se corrigen los datos con corrector líquido para que coincidan con el libro",
                        "La bitácora se registra en tinta, con fecha, sin borrar ni arrancar hojas (tachando con una línea si hay error) y evidencia el estándar 'sin alteración alguna'; el informe sintetiza IMRyD y compara con literatura",
                        "El informe copia el procedimiento en imperativo de la guía",
                        "La bitácora se redacta después de entregar el informe"
                    ],
                    correcta: 1,
                    referencia: "Estándar C7, NTC 1486 / 5613 / 4490, Ley 23 de 1982 (Capítulo 10)",
                    explicacion: "La integridad experimental prohíbe inventar o maquillar datos. Además, si se permite IA generativa en la redacción del informe, debe declararse su uso y verificación."
                },
                {
                    id: "q3-15",
                    pregunta: "En la práctica de péndulo simple (T = 2π√(L/g)), si se grafica L en el eje horizontal y T² en el eje vertical, ¿qué magnitud física representa la pendiente m de la recta?",
                    opciones: [
                        "g / (4π²)",
                        "4π² / g",
                        "2π √g",
                        "El tiempo de reacción del cronometrista"
                    ],
                    correcta: 1,
                    referencia: "Capítulo 9 — Tabla de linealizaciones",
                    explicacion: "Elevando al cuadrado: T² = (4π²/g)·L. Con X = L y Y = T², la pendiente es m = 4π²/g, de donde g = 4π²/m y su incertidumbre se propaga desde u_m."
                }
            ]
        },
        {
            id: "quiz-4",
            titulo: "Quiz 4 · Elaboración de Montajes, Calibración y Adquisición de Datos",
            moduloId: "mod-montajes",
            duracionSugerida: "15 min",
            nivel: "Ingeniería Didáctica e Instrumentación Escolar",
            preguntas: [
                {
                    id: "q4-1",
                    pregunta: "¿Cuáles son los tres principios constructivos que permiten que un montaje casero mida con rigor comparable al de un equipo comercial?",
                    opciones: [
                        "Pintura llamativa, piezas pegadas con cinta y bajo peso",
                        "Rigidez donde el instrumento lo exige, fricción baja donde el modelo la desprecia y escalas verificadas",
                        "Usar exclusivamente aluminio anodizado y sensores de $2000 USD",
                        "Evitar cualquier calibración previa"
                    ],
                    correcta: 1,
                    referencia: "Capítulo 11 — Taller: materiales y técnicas de montaje",
                    explicacion: "Si un soporte se flexiona absorbe energía (altera el periodo); si una polea tiene fricción o alta inercia falsea a; y si una impresora escala una regla en 9,7 cm por 10 cm introduce un 3 % de error sistemático."
                },
                {
                    id: "q4-2",
                    pregunta: "Según la ecuación de deflexión en voladizo δ = 4FL³ / (E b h³), ¿qué ocurre si un listón de soporte de 20 mm × 40 mm se coloca 'de canto' (h = 40 mm) en vez de plano (h = 20 mm)?",
                    opciones: [
                        "La flecha δ aumenta al doble",
                        "La flecha δ se reduce a la cuarta parte (2³ vs 1³ en el denominador, compensado por b: el cociente bh³ crece por 4)",
                        "No cambia nada porque el área transversal es la misma",
                        "El módulo de elasticidad E se vuelve cero"
                    ],
                    correcta: 1,
                    referencia: "Beer, Johnston y DeWolf, Mecánica de materiales (Capítulo 11)",
                    explicacion: "Como la altura h en la dirección de la carga entra al cubo (h³), girar un perfil rectangular 'de canto' reduce drásticamente la flexión bajo la misma carga."
                },
                {
                    id: "q4-3",
                    pregunta: "Al construir una polea casera de baja fricción con un rodamiento 608 y dos CD, ¿cómo entran el momento de inercia I y el torque de fricción τ_f en la aceleración de una máquina de Atwood / segunda ley?",
                    opciones: [
                        "a = mg / M",
                        "a = (mg − τ_f/r) / (M + m + I/r²)",
                        "a = (mg + τ_f) / (M − m)",
                        "La polea nunca afecta la aceleración si el hilo no pesa"
                    ],
                    correcta: 1,
                    referencia: "Capítulo 11 — El costo de una mala polea",
                    explicacion: "La inercia rotacional de la polea añade una masa efectiva I/r² al denominador (≈ 16 g para dos CD con rodamiento 608) y el roce de eje resta τ_f/r a la fuerza motriz; un carrete sobre un clavo introduce un error sistemático enorme."
                },
                {
                    id: "q4-4",
                    pregunta: "¿Por qué una impresora común requiere incluir una 'regla de control de 10 cm' al imprimir transportadores o escalas en cartulina?",
                    opciones: [
                        "Para gastar menos tinta",
                        "Porque las impresoras y visores PDF suelen reescalar automáticamente al ajustar a márgenes ('Fit to page'), introduciendo errores sistemáticos de escala de varios porcientos",
                        "Porque la cartulina encoge un 50 % al secarse",
                        "Solo por estética"
                    ],
                    correcta: 1,
                    referencia: "Capítulo 11 — Seis piezas básicas reutilizables",
                    explicacion: "Verificar la regla patrón de 10 cm con un flexómetro detecta de inmediato si el factor de escala salió en 9,7 cm (3 % de error) para corregir la impresión o el cálculo."
                },
                {
                    id: "q4-5",
                    pregunta: "¿Por qué NO se deben usar monedas colombianas (por ejemplo, de $200) como pesas patrón para calibrar balanzas de laboratorio?",
                    opciones: [
                        "Porque están prohibidas en los colegios",
                        "Porque la Resolución del Banco de la República de 2012 admite tolerancias de fabricación de ±3 % en su masa (4,61 g ± 3 %), además del desgaste; conviene usar pesas OIML M1/F2 o agua medida con jeringa (0,998 g/mL a 20 °C)",
                        "Porque las monedas cambian su masa por magnetismo",
                        "Porque pesan exactamente 100 g"
                    ],
                    correcta: 1,
                    referencia: "OIML R 111-1 y Res. BanRep 2012 (Capítulo 12)",
                    explicacion: "Las pesas OIML M1/F2 son económicas y trazables; como alternativa de aula, el agua en jeringa graduada ofrece incertidumbre del orden de ~1 %."
                },
                {
                    id: "q4-6",
                    pregunta: "¿Por qué una banda de caucho sirve para experiencias cualitativas de fuerza, pero NO como dinamómetro calibrado de medición?",
                    opciones: [
                        "Porque es invisible en el salón",
                        "Porque su respuesta es no lineal y presenta histéresis (la curva de descarga queda por encima de la de carga, dando lecturas distintas para la misma fuerza)",
                        "Porque la ley de Hooke prohíbe los polímeros",
                        "Porque se oxida en dos minutos"
                    ],
                    correcta: 1,
                    referencia: "Capítulo 12 — Fuerza y calibración de dinamómetros",
                    explicacion: "Un resorte metálico dentro de su límite elástico coincide en carga y descarga con residuos pequeños; una banda de caucho muestra histéresis marcada y deriva."
                },
                {
                    id: "q4-7",
                    pregunta: "Si calibras un termómetro digital DS18B20 en Popayán o Bogotá usando agua hirviendo y fijas ese punto como 100,0 °C, ¿qué error sistemático introduces?",
                    opciones: [
                        "Ninguno, el agua siempre hierve a 100 °C en cualquier ciudad",
                        "Un error de varios grados (~6 °C en Popayán donde hierve a ~94 °C, y ~8,5 °C en Bogotá donde hierve a ~91,5 °C) por menor presión atmosférica",
                        "Un error de 0,01 °C despreciable",
                        "El termómetro deja de encender"
                    ],
                    correcta: 1,
                    referencia: "Capítulo 12 — Temperatura y Apéndice A de municipios",
                    explicacion: "El punto de ebullición depende de la presión atmosférica local. Siempre debe calibrarse con hielo fundente (0,0 °C) y la temperatura de ebullición local calculada para el municipio."
                },
                {
                    id: "q4-8",
                    pregunta: "En análisis de video con Tracker, si grabas una caída libre pero colocas la regla de referencia 10 cm más cerca de la cámara que el objeto (a 1,5 m de distancia), ¿qué ocurre?",
                    opciones: [
                        "El error se cancela al promediar 10 caídas",
                        "Todas las longitudes medidas salen ~7 % menores y el valor calculado de g sale sistemáticamente bajo por error de paralaje",
                        "Aumenta la velocidad de cuadros por segundo",
                        "Solo afecta la masa del objeto"
                    ],
                    correcta: 1,
                    referencia: "D. Brown y A. J. Cox (2009); Capítulo 12",
                    explicacion: "En videoanálisis, la escala de referencia debe ubicarse exactamente en el mismo plano del movimiento para evitar sesgos geométricos por perspectiva/paralaje."
                },
                {
                    id: "q4-9",
                    pregunta: "Al medir corriente con un multímetro (clasificado bajo IEC 61010-1), ¿cuál es el error de conexión más peligroso para el equipo y cómo se evita?",
                    opciones: [
                        "Medir voltaje en paralelo con una pila de 1,5 V",
                        "Conectar el amperímetro en paralelo directamente a una pila o fuente (creando un cortocircuito que quema el fusible o el equipo); siempre se conecta en serie abriendo el circuito",
                        "Medir resistencia con el circuito desconectado",
                        "Usar cables con caimanes aislados"
                    ],
                    correcta: 1,
                    referencia: "IEC 61010-1 (Capítulo 12)",
                    explicacion: "Un amperímetro tiene resistencia interna muy baja; conectarlo en paralelo equivale a un cortocircuito. Por eso también se recomiendan multímetros con fusible real en el borne de corriente."
                },
                {
                    id: "q4-10",
                    pregunta: "En una fotopuerta con LED infrarrojo (940 nm) y fototransistor conectada a un Arduino Uno vs un ESP32, ¿qué precaución eléctrica y de temporización se requiere?",
                    opciones: [
                        "Conectar directamente a 120 V AC y usar delay(1000)",
                        "Usar interrupciones hardware (attachInterrupt con CHANGE) y micros() (4 µs en Uno, 1 µs en ESP32); en ESP32 la resistencia pull-up va a 3,3 V y NO a 5 V porque sus GPIO son de 3,3 V",
                        "Leer en un bucle con Serial.println dentro de la interrupción",
                        "No necesita resistencia limitadora en el LED IR"
                    ],
                    correcta: 1,
                    referencia: "Organtini (2021) y documentación Arduino (Capítulo 13)",
                    explicacion: "Las entradas del ESP32 no toleran 5 V directamente. Las interrupciones con micros() garantizan precisión de microsegundos sin bloquear el procesador."
                },
                {
                    id: "q4-11",
                    pregunta: "En una fotopuerta cuyo haz tiene diámetro efectivo d y cambia de estado a una fracción f de bloqueo, ¿por qué medir con una 'valla' entre flancos iguales (bajada-bajada) es superior a medir una bandera estrecha (bloqueo-desbloqueo)?",
                    opciones: [
                        "Porque la valla elimina la gravedad",
                        "Porque en bandera única el ancho efectivo es w + d(1 − 2f) (introduciendo ~10 % de error en banderas de 1 cm), mientras que entre flancos iguales consecutivos de una valla el efecto del ancho del haz se cancela",
                        "Porque los flancos iguales no usan reloj",
                        "Porque la bandera estrecha no bloquea el infrarrojo"
                    ],
                    correcta: 1,
                    referencia: "Capítulo 13 — Banderas, vallas y el ancho del haz",
                    explicacion: "Como el umbral real f del fototransistor no suele conocerse con exactitud, medir entre flancos idénticos (bajada a bajada) en una valla de paso s conocido anula el sesgo del diámetro del haz."
                },
                {
                    id: "q4-12",
                    pregunta: "¿Qué precaución exige la norma del cuaderno respecto al material de impresión 3D (PLA) y la alimentación de microcontroladores en montajes escolares?",
                    opciones: [
                        "El PLA resiste agua hirviendo a 100 °C sin deformarse",
                        "El PLA se ablanda por encima de 55 °C (no sirve en calorimetría) y los microcontroladores se alimentan por USB o cargador certificado (5 V), nunca directo a la red y evitando cortos en protoboard",
                        "Los microcontroladores deben alimentarse con baterías de litio sin módulo BMS",
                        "El PLA es conductor eléctrico de alta tensión"
                    ],
                    correcta: 1,
                    referencia: "Capítulos 11 y 13",
                    explicacion: "La temperatura de transición vítrea del PLA ronda los 55–60 °C, por lo que se deforma en piezas calientes. En electrónica se mantiene la regla estricta de muy baja tensión protegida."
                }
            ]
        }
    ],

    preguntasDefensa: [
        {
            id: "def-01",
            categoria: "Normativa",
            pregunta: "¿Por qué su trabajo de grado cita la Ley 115 de 1994, el Decreto 1075 de 2015, los Estándares (2004) y los DBA (2016) si ya existen los libros de texto escolares?",
            respuestaModelo: "Porque en Colombia el trabajo experimental en física de 10.° y 11.° no es un complemento opcional sino un mandato legal (Ley 115, arts. 22, 23, 30 y 31). El Decreto 1075 de 2015 exige concretarlo en el Plan de Estudios y en el SIEE. Además, los Lineamientos, los Estándares Guía 7 (con sus 19 acciones de indagación C1–C19) y los DBA V.1 (2016) son referentes complementarios que, junto con las competencias de Saber 11.° del ICFES, permiten que cada guía se inserte formalmente en la planeación institucional y hasta justifique inversión con Fondos de Servicios Educativos (art. 2.3.1.6.3.11).",
            evitar: "Decir 'solo los pusimos como relleno del marco legal' o confundir que los DBA derogaron los Estándares."
        },
        {
            id: "def-02",
            categoria: "Infraestructura",
            pregunta: "Muchos colegios públicos en el Cauca o zonas rurales no cumplen la NTC 4595:2025. ¿Acaso sus guías no se pueden aplicar allí?",
            respuestaModelo: "Sí se pueden aplicar, precisamente porque entendemos el alcance del numeral 1.1 de la NTC 4595:2025: es obligatoria para el diseño de instalaciones NUEVAS y funciona como herramienta de diagnóstico y adaptación en edificaciones existentes (NTC 6705). Cuando no existe un ambiente Tipo C (2,2 m²/est., 1,4 m entre mesas, tomas GFCI, 500 lx), nuestras guías contemplan el protocolo alternativo: cajas plásticas por equipo, restricción estricta a muy baja tensión (≤ 12 V con pilas), prácticas de fluidos en patio, y adquisición con celular (phyphox) o montajes de bajo costo.",
            evitar: "Responder que la NTC 4595 prohíbe hacer experimentos si el salón mide menos de 69 m²."
        },
        {
            id: "def-03",
            categoria: "Seguridad",
            pregunta: "¿Cómo garantizan que los montajes con electricidad, láseres, resortes o calor son seguros para menores de edad?",
            respuestaModelo: "Cada práctica incorpora su valoración cuantitativa de peligros con la matriz GTC 45:2012 (NP = ND × NE; NR = NP × NC) articulada al SG-SST (Decreto 1072/2015) y a la gestión del riesgo escolar (Ley 1523/2012, Res. 006519/2025 MEN). Aplicamos la jerarquía de controles del art. 2.2.4.6.24: eliminamos termómetros de mercurio (Ley 1892/2018 y Dec. 419/2021) y red de 120 V; sustituimos por fuentes ≤ 12 V (más estricto que el límite RETIE de 25 V AC / 50 V DC), pilas alcalinas con portapilas con fusible 1–2 A y láseres verificados Clase 1/2 ≤ 1 mW (IEC 60825-1); ninguna práctica permanece en Nivel I o II.",
            evitar: "Decir que la seguridad se resuelve solo entregando gafas o poniendo un párrafo al final de la guía."
        },
        {
            id: "def-04",
            categoria: "Residuos y Datos",
            pregunta: "¿Qué normas ambientales y de protección de datos tuvieron en cuenta al diseñar guías con pilas y videoanálisis (Tracker)?",
            respuestaModelo: "Para residuos de pilas y aparatos eléctricos/electrónicos aplicamos la Resolución 851 de 2022 del MinAmbiente (vigente desde 2023, que derogó las Res. 1297, 1511 y 1512 de 2010), exigiendo aislar bornes y entregar a puntos posconsumo, articulado al PRAE (Decreto 1743/1994) y estándar S5. Para videoanálisis aplicamos la Ley 1581 de 2012 (art. 7) y Decreto 1074 de 2015: los videos se encuadran solo sobre el montaje sin mostrar rostros de menores, se borran tras analizarse y toda publicación requiere autorización escrita de acudientes.",
            evitar: "Citar las resoluciones derogadas de 2010 o decir que grabar a estudiantes en clase no requiere permiso si es con celular del profe."
        },
        {
            id: "def-05",
            categoria: "Didáctica",
            pregunta: "¿Por qué sus guías no son simples 'recetas paso a paso' y cómo evitan el problema descrito por Abrahams y Millar o Holmes y Wieman?",
            respuestaModelo: "La literatura (Hodson 1994; Abrahams & Millar 2008; López & Tamayo 2012; Holmes & Wieman 2018) demuestra que las guías tipo receta mantienen ocupadas las manos pero no la mente, y que 'comprobar una ley' no mejora el aprendizaje conceptual. Por eso implementamos progresión en los 4 niveles de indagación (Banchi & Bell 2008: 0 Confirmación a 3 Abierta), predicción justificada antes de medir (POE de White & Gunstone), enfoque ISLE (Etkina & Van Heuvelen), alineación constructiva (Biggs 1996) y comparación cuantitativa con incertidumbre en vez de confirmar valores de libro.",
            evitar: "Confundir indagación abierta con dejar al estudiante sin guía de seguridad."
        },
        {
            id: "def-06",
            categoria: "Evaluación e Inclusión",
            pregunta: "¿Cómo evalúan el laboratorio según la ley colombiana y cómo garantizan la inclusión de estudiantes con discapacidad?",
            respuestaModelo: "Bajo el Decreto 1290 de 2009, las guías integran una rúbrica de 5 criterios observables alineada a la escala nacional (Superior, Alto, Básico, Bajo) y al SIEE, junto con roles rotativos y bitácora sin alteración de datos. En inclusión (Decreto 1421 de 2017), aplicamos Diseño Universal para el Aprendizaje (DUA) en el formato de la guía y espacio (pasillos 1,4 m, pasos cortos, legibilidad INFLESZ ≥ 55) y definimos ajustes razonables para el PIAR como sonificación de datos en phyphox, gráficos en relieve, alarmas visuales (NTC 4595) o multímetros con voz.",
            evitar: "Decir que un estudiante con discapacidad visual o motora simplemente 'observa' o queda exento de la práctica."
        },
        {
            id: "def-07",
            categoria: "Metrología",
            pregunta: "¿Por qué reemplazan el tradicional 'porcentaje de error' escolar por incertidumbre Tipo A/B y parámetro z de compatibilidad?",
            respuestaModelo: "Porque en metrología (VIM JCGM 200:2012 y GUM JCGM 100:2008) el valor verdadero casi nunca se conoce, y el porcentaje de error no indica si una discrepancia es estadísticamente significativa frente a la resolución de los instrumentos. Calculamos incertidumbre Tipo A (s/√n), Tipo B rectangular (r/√12), propagación cuadrática, incertidumbre expandida U = 2 u_c, y compatibilidad z = |x₁−x₂|/√(u₁²+u₂²). Como demostraron Holmes, Wieman y Bonn (2015), cuando z > 3 el estudiante no 'fracasa': investiga errores sistemáticos o límites del modelo (estándar C15).",
            evitar: "Decir que 'si z > 3 la práctica quedó mala porque hubo errores humanos'."
        },
        {
            id: "def-08",
            categoria: "Análisis de Datos",
            pregunta: "Si un estudiante ajusta unos datos lineales y obtiene R² = 0,992, ¿ya demostró que el modelo físico lineal es válido?",
            respuestaModelo: "No. Como advierten Taylor y Bevington, datos claramente curvos (por ejemplo graficar T contra L en un péndulo sobre un rango acotado) pueden arrojar R² > 0,99. La validación real exige graficar y analizar los residuos y_i − (mx_i + b): solo si los residuos se distribuyen aleatoriamente alrededor de cero sin formar un arco o tendencia sistemática se sustenta el modelo linealizado.",
            evitar: "Afirmar que R² cercano a 1 prueba linealidad física."
        },
        {
            id: "def-09",
            categoria: "Montajes y Calibración",
            pregunta: "¿Cómo aseguran que un montaje casero de bajo costo no introduzca errores sistemáticos ocultos que invaliden la física?",
            respuestaModelo: "Aplicamos tres controles de ingeniería didáctica: 1) Rigidez estructural evaluada (δ = 4FL³/(Ebh³)) para evitar flexión de soportes; 2) Modelado o reducción de fricción e inercia parásitas (polea con rodamiento 608 cuya inercia equivalente ≈ 16 g se conoce, o vallas en fotopuerta entre flancos iguales que anulan el diámetro del haz w + d(1−2f)); y 3) Calibración contra referencias válidas (pesas OIML o agua en vez de monedas con ±3 %, resortes en lugar de bandas con histéresis, ebullición local en vez de 100 °C, regla de escala en el mismo plano en Tracker y regla de control de 10 cm en impresiones).",
            evitar: "Decir que como es de bajo costo no importa si tiene un 15 % de error."
        },
        {
            id: "def-10",
            categoria: "Simulaciones y Validación",
            pregunta: "¿Qué papel cumplen los bancos virtuales frente al montaje real y cómo validaron los modelos matemáticos de su plataforma?",
            respuestaModelo: "Los bancos virtuales no sustituyen la medición real ni la incertidumbre física; sirven para preparar la sesión, visualizar el efecto de un error antes de cometerlo y ofrecer datos con ruido instrumental realista cuando falta equipo. Además, los modelos físicos y metrológicos están contrastados numéricamente contra referencias científicas estándar (SciPy, CoolProp e IGRF-14 para el campo magnético municipal) mediante baterías automatizadas de verificación.",
            evitar: "Presentar la simulación virtual como reemplazo total del laboratorio experimental."
        },
        {
            id: "def-11",
            categoria: "Redacción y Ética",
            pregunta: "¿Qué criterios editoriales y éticos garantizan la calidad de las guías y de los informes estudiantiles?",
            respuestaModelo: "Cada guía sigue una estructura de 16 partes verificada con lista de chequeo, lenguaje claro (imperativo, < 25 palabras por frase, legibilidad INFLESZ ≥ 55) y citación conforme a NTC 1486 / NTC 5613 / APA 7.ª ed. y Ley 23 de 1982. En ética de datos, distinguimos bitácora en tinta sin alteración (estándar C7) del informe final, prohibimos maquillar resultados y exigimos declaración explícita cuando se emplea inteligencia artificial generativa como apoyo de redacción.",
            evitar: "Mezclar normas APA e ICONTEC sin criterio o permitir que la IA genere datos experimentales."
        },
        {
            id: "def-12",
            categoria: "Adquisición Digital",
            pregunta: "¿Por qué usar fotopuertas con Arduino/ESP32 o phyphox en lugar de un cronómetro de mano, y qué error específico corrige la programación por interrupciones?",
            respuestaModelo: "El tiempo de reacción humano introduce ~0,05–0,1 s de dispersión y sesgo por pulsación; en un evento rápido como caída libre de 1 m (~0,45 s), un cronómetro manual es inaceptable. Una fotopuerta con interrupción hardware (attachInterrupt en flanco CHANGE) y micros() alcanza resolución de 4 µs en Arduino Uno y 1 µs en ESP32 (cuidando lógica de 3,3 V), eliminando además la latencia del bucle loop() y del puerto serie.",
            evitar: "Usar millis() o polling con delay() para eventos de milisegundos."
        },
        {
            id: "def-13",
            categoria: "Metrología Local",
            pregunta: "¿Por qué el cuaderno exige seleccionar el municipio colombiano (por ejemplo Popayán vs Bogotá vs Cartagena) antes de ensayar o calibrar?",
            respuestaModelo: "Porque las constantes ambientales locales cambian significativamente en Colombia por latitud y altitud: la gravedad local g (péndulo, caída libre), la presión atmosférica y la temperatura de ebullición del agua (~94 °C en Popayán, ~91,5 °C en Bogotá, ~99,9 °C en la costa —clave para calibrar termómetros—) y el vector del campo magnético terrestre según el modelo IGRF-14 (para calibrar el magnetómetro del celular y la brújula de tangentes).",
            evitar: "Usar g = 9,81 m/s² o T_eb = 100 °C indiscriminadamente en todo el país."
        },
        {
            id: "def-14",
            categoria: "Impacto y Transferencia",
            pregunta: "Si un docente de un colegio oficial quiere usar este material mañana, ¿cómo pasa de este proyecto a la implementación real en su institución?",
            respuestaModelo: "La herramienta permite: 1) Ubicar la práctica en la brújula curricular (DBA, estándares, Saber 11.°) y en el planeador de 40 semanas; 2) Diagnosticar su salón con el dimensionador NTC 4595:2025 y validar costos para solicitar compra por Fondos de Servicios Educativos; 3) Construir o calibrar los montajes reutilizables; y 4) Exportar directamente la guía del estudiante en Word (.docx) ya ajustada al nivel de indagación del grupo, con esquema, rúbrica SIEE y tabla de seguridad GTC 45.",
            evitar: "Responder solo en abstracto sin mostrar el flujo operativo concreto de la plataforma."
        }
    ],

    checklistDefensa: [
        "Dominar de memoria la ruta normativa completa: Ley 115 (arts. 22, 23, 30, 31, 32, 33) → Decreto 1075 (PEI, Plan de Estudios, SIEE, FSE art. 2.3.1.6.3.11) → Lineamientos (1998) / Estándares Guía 7 (2004) / DBA V.1 (2016) → Saber 11.° (ICFES).",
        "Diferenciar con cifras exactas los requisitos de la NTC 4595:2025 (Tipo C, 2,2/2,5 m², +0,1 m² por cada 10 menos de 40, 1,4 m entre bancos, 1,2 m a pared, 500 lx, UGR ≤ 19, GFCI = 1/3 estudiantes, pocetas + ducha emergencia) y su alcance frente a colegios existentes (NTC 6705).",
        "Explicar la fórmula de la GTC 45:2012 (NP = ND × NE, NR = NP × NC) y los 5 niveles de la jerarquía de controles (Decreto 1072/2015 art. 2.2.4.6.24).",
        "Tener claras las normas vigentes vs derogadas: RETIE actual (Res. 40117/2024 y mod. 2025/2026) y Res. 851 de 2022 para RAEE/pilas (NO citar 1297/1511/1512 de 2010).",
        "Saber justificar por qué las prácticas trabajan a ≤ 12 V (más estricto que RETIE), con portapilas con fusible, láseres IEC 60825-1 Clase 1/2 (≤ 1 mW), cero mercurio (Ley 1892/2018 y Dec. 419/2021) y protección de imagen de menores (Ley 1581/2012 art. 7).",
        "Explicar la evaluación bajo Decreto 1290 (escala nacional) y la inclusión bajo Decreto 1421 (DUA vs Ajustes Razonables vs PIAR).",
        "Defender el enfoque didáctico citando a Hodson, Abrahams & Millar, Holmes & Wieman, Banchi & Bell (niveles 0–3), POE, ISLE, V de Gowin, Biggs e INFLESZ.",
        "Demostrar en tablero o diapositiva el cálculo de incertidumbre (Tipo A s/√n, Tipo B r/√12, u_c, U = 2 u_c, compatibilidad z) y el análisis de residuos en mínimos cuadrados.",
        "Llevar al menos un montaje real calibrado o demostrar en vivo cómo se genera la guía en Word (.docx) y cómo opera el banco virtual.",
        "Leer los textos obligatorios de la biblioteca antes de la sustentación, especialmente Taylor (1997), NRC America's Lab Report (2006), NTC 4595:2025, GTC 45:2012, VIM y GUM."
    ],

    bibliografia: [
        {
            id: "bib-01",
            categoria: "Normativa Colombiana",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "Ley 115 de 1994 (arts. 22, 23, 30, 31, 32, 33, 73 y 77) y Decreto 1075 de 2015",
            autor: "Congreso de la República & Ministerio de Educación Nacional (MEN)",
            anio: "1994 / 2015",
            porQueLeer: "Es la columna vertebral legal del trabajo de grado. Justifica por qué el laboratorio es obligatorio en media académica y técnica, cómo entra al PEI/Plan de Estudios y cómo se financia con Fondos de Servicios Educativos (art. 2.3.1.6.3.11)."
        },
        {
            id: "bib-02",
            categoria: "Normativa Colombiana",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "Estándares Básicos de Competencias en Ciencias Naturales (Guía 7) y Derechos Básicos de Aprendizaje (DBA V.1)",
            autor: "MEN & Universidad de Antioquia",
            anio: "2004 / 2016",
            porQueLeer: "Permite codificar cada guía y práctica con los estándares exactos (C1–C19, F1–F11, T1–T3, S1–S5) y los DBA de 9.°, 10.° y 11.°, además de alinearlas con las tres competencias de la Prueba Saber 11.° (ICFES, 2025)."
        },
        {
            id: "bib-03",
            categoria: "Infraestructura y Seguridad",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "NTC 4595:2025 — Planeamiento y diseño para instalaciones y ambientes escolares (5.ª ed.) & Manual de Dotaciones MEN (2015)",
            autor: "ICONTEC & MEN",
            anio: "2025 / 2015",
            porQueLeer: "Define los requisitos de un ambiente Tipo C (2,2/2,5 m² por estudiante, 1,4 m entre mesas, GFCI, pocetas, 500 lx, UGR ≤ 19) y los estándares físicos de mesones y dotación mínima."
        },
        {
            id: "bib-04",
            categoria: "Infraestructura y Seguridad",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "GTC 45:2012 — Guía para la identificación de los peligros y valoración de los riesgos (y Decreto 1072 de 2015)",
            autor: "ICONTEC & Ministerio del Trabajo",
            anio: "2012 / 2015",
            porQueLeer: "Imprescindible para elaborar y defender la matriz de riesgos de cada guía (NP, NR, niveles I–IV) y la jerarquía de 5 controles (art. 2.2.4.6.24)."
        },
        {
            id: "bib-05",
            categoria: "Infraestructura y Seguridad",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "RETIE vigente (Res. 40117/2024 y mod. 2025/2026), IEC 60479-1, IEC 60825-1, Ley 1892/2018 (Minamata), Res. 851/2022 y Ley 1581/2012",
            autor: "MinMinas, IEC, MinAmbiente & Congreso de Colombia",
            anio: "2012–2026",
            porQueLeer: "Soporte técnico-jurídico para muy baja tensión (≤ 12 V), seguridad láser (Clase 1/2 ≤ 1 mW), eliminación de mercurio, disposición actual de pilas/RAEE y privacidad de menores en videoanálisis."
        },
        {
            id: "bib-06",
            categoria: "Evaluación e Inclusión",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "Decreto 1290 de 2009 (Evaluación SIEE) y Decreto 1421 de 2017 (Inclusión DUA / PIAR) + CAST UDL Guidelines",
            autor: "MEN & CAST",
            anio: "2009 / 2017",
            porQueLeer: "Indispensables para defender cómo se evalúa con rúbricas equivalentes a la escala nacional y cómo se garantiza el acceso real de estudiantes con discapacidad en el laboratorio."
        },
        {
            id: "bib-07",
            categoria: "Metrología y Errores",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "An Introduction to Error Analysis: The Study of Uncertainties in Physical Measurements (2.ª ed.)",
            autor: "John R. Taylor",
            anio: "1997",
            porQueLeer: "El libro de referencia mundial en física experimental para pregrado y educación media avanzada. Explica propagación de incertidumbres, mínimos cuadrados (cap. 8), residuos y comparación cuantitativa sin jerga innecesaria."
        },
        {
            id: "bib-08",
            categoria: "Metrología y Errores",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "GUM (JCGM 100:2008) y VIM (JCGM 200:2012) + NTC 1000 / Folleto del SI (BIPM 9.ª ed.)",
            autor: "BIPM / JCGM / ICONTEC",
            anio: "2008 / 2012 / 2019",
            porQueLeer: "Fijan el vocabulario riguroso (mensurando, veracidad, precisión, exactitud, incertidumbre Tipo A y Tipo B, cobertura k=2) y la escritura correcta del Sistema Internacional."
        },
        {
            id: "bib-09",
            categoria: "Metrología y Errores",
            prioridad: "RECOMENDADO CLAVE",
            titulo: "Data Reduction and Error Analysis for the Physical Sciences (3.ª ed.)",
            autor: "Philip R. Bevington & D. Keith Robinson",
            anio: "2003",
            porQueLeer: "Profundiza en ajuste de curvas, mínimos cuadrados ponderados, chi-cuadrado y validación estadística de modelos físicos."
        },
        {
            id: "bib-10",
            categoria: "Didáctica Experimental",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "America's Lab Report: Investigations in High School Science",
            autor: "National Research Council (NRC)",
            anio: "2006",
            porQueLeer: "Define los 7 propósitos de los laboratorios escolares y sintetiza la evidencia sobre qué funciona y qué fracasa en la enseñanza secundaria."
        },
        {
            id: "bib-11",
            categoria: "Didáctica Experimental",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "Artículos seminales: Hodson (1994), Abrahams & Millar (2008), López Rúa & Tamayo Alzate (2012) y Holmes & Wieman (2015, 2018)",
            autor: "D. Hodson; I. Abrahams & R. Millar; A. M. López & Ó. E. Tamayo; N. G. Holmes & C. E. Wieman",
            anio: "1994–2018",
            porQueLeer: "Son las citas exactas para criticar las 'guías receta' (especialmente López y Tamayo en contexto colombiano), diferenciar 'manos a la obra' de 'mentes a la obra' y sustentar rúbricas basadas en habilidades e incertidumbre."
        },
        {
            id: "bib-12",
            categoria: "Didáctica Experimental",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "Niveles de indagación y enfoques: Banchi & Bell (2008), Caamaño (2003), White & Gunstone (1992), Novak & Gowin (1984) y Etkina & Van Heuvelen (2006, 2007)",
            autor: "Varios autores clave en Physics Education Research (PER)",
            anio: "1984–2008",
            porQueLeer: "Fundamentan los 4 niveles de indagación (0–3), los 4 tipos de trabajo práctico, la hoja POE, la V de Gowin y el sistema ISLE."
        },
        {
            id: "bib-13",
            categoria: "Diseño de Guías",
            prioridad: "RECOMENDADO CLAVE",
            titulo: "Alineación constructiva (Biggs, 1996) y Legibilidad en español: Fernández Huerta (1959) e INFLESZ (Barrio-Cantalejo et al., 2008)",
            autor: "J. Biggs; J. Fernández Huerta; I. M. Barrio-Cantalejo et al.",
            anio: "1959 / 1996 / 2008",
            porQueLeer: "Permiten demostrar objetivamente que la guía está alineada (objetivo-actividad-evidencia-criterio) y que su redacción tiene nivel de legibilidad adecuado para estudiantes de 10.° y 11.°."
        },
        {
            id: "bib-14",
            categoria: "Montajes e Instrumentación",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "Physics Experiments with Arduino and Smartphones",
            autor: "Giovanni Organtini",
            anio: "2021 (Springer)",
            porQueLeer: "Guía de referencia para diseñar montajes de física experimental con microcontroladores Arduino, fotopuertas, adquisición por puerto serie y sensores de teléfono inteligente."
        },
        {
            id: "bib-15",
            categoria: "Montajes e Instrumentación",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "phyphox (Staacks et al., 2018, Physics Education) & Videoanálisis Tracker (Brown & Cox, 2009, The Physics Teacher)",
            autor: "S. Staacks et al.; D. Brown & A. J. Cox",
            anio: "2009 / 2018",
            porQueLeer: "Sustentan científicamente el uso del smartphone y del análisis de video libre como instrumentos cuantitativos de laboratorio escolar, incluyendo calibración y control de paralaje."
        },
        {
            id: "bib-16",
            categoria: "Montajes e Instrumentación",
            prioridad: "RECOMENDADO CLAVE",
            titulo: "Mecánica de materiales (capítulo de deflexión de vigas) y OIML R 111-1 / IEC 61010-1",
            autor: "F. P. Beer, E. R. Johnston & J. T. DeWolf; OIML; IEC",
            anio: "Ed. vigente",
            porQueLeer: "Da sustento ingenieril al cálculo de rigidez de soportes caseros (δ = 4FL³/(Ebh³)), calibración de masas de clase M1/F2 y seguridad eléctrica de multímetros."
        },
        {
            id: "bib-17",
            categoria: "Redacción y Citación",
            prioridad: "OBLIGATORIO SÍ O SÍ",
            titulo: "NTC 1486, NTC 5613, NTC 4490 (ICONTEC), Manual APA (7.ª ed.) y Ley 23 de 1982 (Derechos de Autor)",
            autor: "ICONTEC, APA & Congreso de Colombia",
            anio: "1982–2020",
            porQueLeer: "Regulan la presentación formal del trabajo de grado en universidades colombianas, la citación de fuentes electrónicas e impresas y el respeto a los derechos de autor."
        }
    ]
};
